"""Local FitCheck server with a server-side, whole-outfit image-editing adapter.
Run: OPENAI_API_KEY=<set in your environment> python3 server.py
No key is required to browse the closet or see prepared sample looks.
"""
import argparse
import base64
import binascii
from collections import OrderedDict
from concurrent.futures import Future
from datetime import datetime, timezone
import hashlib
import hmac
from http.cookies import SimpleCookie, CookieError
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
import json
import mimetypes
import os
from pathlib import Path
import re
import secrets
import sqlite3
import struct
import threading
from urllib import error, request
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parent
CATEGORIES = ('Bottoms', 'Tops', 'Dresses', 'Layers', 'Shoes')
MAX_BODY = 16 * 1024 * 1024
PROMPT_VERSION = 'whole-outfit-v1'


class PreviewError(Exception):
    def __init__(self, message, status=400):
        super().__init__(message)
        self.status = status


def image_data(content, mime):
    if not content or len(content) > 8 * 1024 * 1024:
        raise PreviewError('Choose an image smaller than 8 MB.')
    signatures = {'image/png': content.startswith(b'\x89PNG\r\n\x1a\n'),
                  'image/jpeg': content.startswith(b'\xff\xd8\xff'),
                  'image/webp': content[:4] == b'RIFF' and content[8:12] == b'WEBP'}
    if not signatures.get(mime):
        raise PreviewError('Use a PNG, JPG or WebP image.')
    return 'data:' + mime + ';base64,' + base64.b64encode(content).decode('ascii')


def uploaded_image(value):
    if not isinstance(value, str) or len(value) > 12 * 1024 * 1024:
        raise PreviewError('The garment image is too large.')
    match = re.fullmatch(r'data:(image/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=\r\n]+)', value)
    if not match:
        raise PreviewError('Upload garment images directly; external image URLs are not accepted.')
    try:
        return image_data(base64.b64decode(match[2], validate=True), match[1])
    except (binascii.Error, ValueError):
        raise PreviewError('This image could not be decoded.')


def bundled_image(root, path, folder):
    if not isinstance(path, str) or not path.startswith(folder + '/'):
        raise PreviewError('This image is not in the model or garment library.')
    target = (root / path).resolve()
    allowed = (root / folder).resolve()
    if allowed not in target.parents or target.suffix.lower() not in ('.png', '.jpg', '.jpeg', '.webp'):
        raise PreviewError('Choose an available library image.')
    try:
        return image_data(target.read_bytes(), mimetypes.guess_type(str(target))[0])
    except OSError:
        raise PreviewError('A library image could not be loaded.')


def load_models(root):
    # models.js intentionally contains a JSON array shared with the browser.
    source = (root / 'models.js').read_text()
    match = re.search(r'const models = (\[.*?\]);', source, re.S)
    if not match:
        raise PreviewError('The model library could not be loaded.', 503)
    return {model['id']: model for model in json.loads(match[1])}


def prepare_outfit(root, payload):
    if not isinstance(payload, dict) or payload.get('consent') is not True:
        raise PreviewError('Confirm that the selected model and garments can be sent to OpenAI.')
    model = load_models(root).get(payload.get('modelId'))
    if not model:
        raise PreviewError('Choose an available library model.')
    if model['image'].endswith('.svg'):
        model_image = uploaded_image(payload.get('rasterizedModel'))
        if not model_image.startswith('data:image/png;'):
            raise PreviewError('The model illustration must be rasterized as PNG.')
    else:
        model_image = bundled_image(root, model['image'], 'assets/models')
    garments = payload.get('garments')
    if not isinstance(garments, list) or not 1 <= len(garments) <= 5:
        raise PreviewError('Choose between one and five garments.')
    result, ids, categories = [], set(), set()
    for item in garments:
        if not isinstance(item, dict) or not isinstance(item.get('id'), str) or not re.fullmatch(r'[\w-]{1,100}', item['id']):
            raise PreviewError('A garment has an invalid ID.')
        category = item.get('category')
        if item['id'] in ids or category not in CATEGORIES or category in categories:
            raise PreviewError('Choose one garment per clothing category.')
        ids.add(item['id'])
        categories.add(category)
        value = item.get('image')
        image = bundled_image(root, value, 'assets/demo') if isinstance(value, str) and value.startswith('assets/demo/') else uploaded_image(value)
        result.append({'id': item['id'], 'category': category, 'image': image})
    if 'Dresses' in categories and categories.intersection(('Tops', 'Bottoms')):
        raise PreviewError('Choose a dress or separates, rather than both.')
    result.sort(key=lambda item: CATEGORIES.index(item['category']))
    return {'modelId': model['id'], 'modelImage': model_image, 'garments': result}


def edit_prompt(outfit):
    manifest = '\n'.join('Image %d: %s.' % (index + 2, item['category']) for index, item in enumerate(outfit['garments']))
    return (
        'Image 1 is the full-body model to edit. The remaining images are clothing references:\n' + manifest + '\n'
        'Create ONE coherent full-body styling photograph of this SAME model wearing ALL the supplied garments together. '
        'Preserve the exact face, hair, skin tone, body shape, height proportions, neutral pose, hands, camera, lighting and framing of image 1. '
        'Keep the complete head and both feet visible at the same positions. Do not shrink, widen or stretch the body to fit the clothes. '
        'Replace the fitted base clothing in the covered areas with the selected clothes, preserving each item’s color, cut, pattern and details. '
        'Fit jeans/trousers at the waist and crotch with two distinct legs following the model’s actual stance; hems meet the shoes. '
        'Align shirts and outerwear to the shoulders and arms. Show jackets OVER tops, with natural openings, collars and sleeve occlusion. '
        'Dresses replace tops and bottoms. Render a matching shoe on each foot when footwear is supplied. '
        'Use natural fabric drape, folds, seams, shadows and anatomical occlusion for every category, not floating or pasted rectangles. '
        'Do not add unselected garments, alter the model identity, display reference cutouts, add text, or create a collage. '
        'Return a portrait image at the same 8:13 aspect ratio as the model. This is a visual styling illustration, not a physical size prediction.'
    )


class OpenAIEditor:
    def __init__(self, api_key='', model='gpt-image-2.5-sunburst', transport=None):
        self.api_key, self.model = api_key, model
        self.transport = transport or self.send

    @staticmethod
    def send(payload, api_key):
        req = request.Request('https://api.openai.com/v1/images/edits',
                              data=json.dumps(payload).encode(),
                              headers={'Authorization': 'Bearer ' + api_key, 'Content-Type': 'application/json'})
        try:
            with request.urlopen(req, timeout=240) as response:
                content = response.read(40 * 1024 * 1024 + 1)
                if len(content) > 40 * 1024 * 1024:
                    raise PreviewError('The generated preview was too large. Please retry.', 502)
                return json.loads(content)
        except error.HTTPError as exc:
            if exc.code == 429:
                raise PreviewError('The image provider is at its request limit. Please retry later.', 429)
            raise PreviewError('The image provider could not generate this outfit. Check server API access and retry.', 502)
        except (error.URLError, TimeoutError, ValueError):
            raise PreviewError('The image provider did not respond. Your collage is unchanged; please retry.', 502)

    def render(self, outfit, user):
        if not self.api_key:
            raise PreviewError('Generated try-on is not connected yet. Your collage and prepared sample looks remain available.', 503)
        payload = {'model': self.model, 'prompt': edit_prompt(outfit),
                   'images': [{'image_url': outfit['modelImage']}] + [{'image_url': item['image']} for item in outfit['garments']],
                   'size': '1024x1664', 'quality': 'medium', 'output_format': 'png', 'n': 1,
                   'background': 'opaque', 'safety_identifier': hashlib.sha256(user.encode()).hexdigest()}
        result = self.transport(payload, self.api_key)
        try:
            encoded = result['data'][0]['b64_json']
            image = base64.b64decode(encoded, validate=True)
            if not image.startswith(b'\x89PNG\r\n\x1a\n') or image[12:16] != b'IHDR':
                raise ValueError('Invalid PNG')
            width, height = struct.unpack('>II', image[16:24])
            if (width, height) != (1024, 1664):
                raise ValueError('Unexpected framing')
            return image_data(image, 'image/png')
        except (KeyError, IndexError, TypeError, ValueError, binascii.Error, struct.error):
            raise PreviewError('The provider returned an invalid or differently framed image. Please retry.', 502)


class PreviewService:
    def __init__(self, root=ROOT, state_dir=None, editor=None, daily_limit=5, global_limit=20, clock=None):
        if type(daily_limit) is not int or type(global_limit) is not int or min(daily_limit, global_limit) < 1:
            raise ValueError('Preview limits must be positive whole numbers.')
        self.root = Path(root)
        self.state_dir = Path(state_dir or self.root / '.fitcheck')
        self.state_dir.mkdir(parents=True, exist_ok=True)
        self.db = self.state_dir / 'usage.sqlite3'
        self.editor = editor or OpenAIEditor(os.getenv('OPENAI_API_KEY', ''), os.getenv('OPENAI_IMAGE_MODEL', 'gpt-image-2.5-sunburst'))
        self.daily_limit, self.global_limit = daily_limit, global_limit
        self.clock = clock or (lambda: datetime.now(timezone.utc).date().isoformat())
        self.lock, self.cache, self.pending = threading.Lock(), OrderedDict(), {}
        with sqlite3.connect(self.db) as conn:
            conn.execute('CREATE TABLE IF NOT EXISTS usage (day TEXT, user TEXT, count INTEGER, PRIMARY KEY(day,user))')
            conn.execute('CREATE TABLE IF NOT EXISTS settings (name TEXT PRIMARY KEY, value TEXT)')
            conn.execute('INSERT OR IGNORE INTO settings VALUES (?,?)', ('cookie_secret', secrets.token_hex(32)))
            self.secret = conn.execute('SELECT value FROM settings WHERE name=?', ('cookie_secret',)).fetchone()[0].encode()
        os.chmod(self.db, 0o600)

    def cookie(self, raw):
        cookies = SimpleCookie()
        try:
            cookies.load(raw or '')
            value = cookies.get('fitcheck-preview')
            user, signature = value.value.split('.') if value else ('', '')
            valid = re.fullmatch(r'[a-f0-9]{32}', user) and hmac.compare_digest(signature, hmac.new(self.secret, user.encode(), 'sha256').hexdigest())
        except (ValueError, KeyError, CookieError):
            valid = False
        if not valid:
            user = secrets.token_hex(16)
        signature = hmac.new(self.secret, user.encode(), 'sha256').hexdigest()
        return user, 'fitcheck-preview=%s.%s; HttpOnly; SameSite=Strict; Path=/; Max-Age=31536000' % (user, signature)

    def remaining(self, user):
        with sqlite3.connect(self.db) as conn:
            row = conn.execute('SELECT count FROM usage WHERE day=? AND user=?', (self.clock(), user)).fetchone()
            return max(0, self.daily_limit - (row[0] if row else 0))

    def reserve(self, user):
        with sqlite3.connect(self.db, isolation_level=None) as conn:
            conn.execute('BEGIN IMMEDIATE')
            day = self.clock()
            total = conn.execute('SELECT COALESCE(SUM(count),0) FROM usage WHERE day=?', (day,)).fetchone()[0]
            row = conn.execute('SELECT count FROM usage WHERE day=? AND user=?', (day, user)).fetchone()
            if total >= self.global_limit or (row and row[0] >= self.daily_limit):
                conn.rollback()
                raise PreviewError('Daily generated-preview limit reached. Your collage and sample looks remain available.', 429)
            conn.execute('INSERT INTO usage VALUES (?,?,1) ON CONFLICT(day,user) DO UPDATE SET count=count+1', (day, user))
            conn.commit()

    def render(self, payload, user):
        # Missing credentials never trigger a network call or consume the daily allowance.
        if not self.editor.api_key:
            raise PreviewError('Generated try-on is not connected yet. Your collage and prepared sample looks remain available.', 503)
        outfit = prepare_outfit(self.root, payload)
        digest = hashlib.sha256(json.dumps([PROMPT_VERSION, self.editor.model, outfit], sort_keys=True).encode()).hexdigest()
        key = (user, digest)
        with self.lock:
            if key in self.cache:
                self.cache.move_to_end(key)
                return self.cache[key]
            future = self.pending.get(key)
            owner = future is None
            if owner:
                future = self.pending[key] = Future()
        if not owner:
            return future.result()
        try:
            self.reserve(user)
            image = self.editor.render(outfit, user)
            with self.lock:
                self.cache[key] = image
                while len(self.cache) > 20:
                    self.cache.popitem(last=False)
            future.set_result(image)
            return image
        except Exception as exc:
            future.set_exception(exc)
            # Mark exception as observed even if no concurrent caller awaited this future.
            future.exception()
            raise
        finally:
            with self.lock:
                self.pending.pop(key, None)


def make_handler(service):
    class Handler(SimpleHTTPRequestHandler):
        extensions_map = {**SimpleHTTPRequestHandler.extensions_map, '.webmanifest': 'application/manifest+json'}

        def end_headers(self):
            if urlsplit(self.path).path.endswith('/sw.js'):
                self.send_header('Cache-Control', 'no-cache')
            super().end_headers()

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(service.root), **kwargs)

        def valid_host(self):
            host = urlsplit('http://' + self.headers.get('Host', '')).hostname
            return host in ('127.0.0.1', 'localhost', '::1')

        def identity(self):
            return service.cookie(self.headers.get('Cookie'))

        def respond(self, status, payload, cookie=None):
            content = json.dumps(payload).encode()
            self.send_response(status)
            self.send_header('Content-Type', 'application/json')
            self.send_header('Content-Length', str(len(content)))
            self.send_header('Cache-Control', 'no-store')
            if cookie:
                self.send_header('Set-Cookie', cookie)
            self.end_headers()
            self.wfile.write(content)

        def do_GET(self):
            if not self.valid_host():
                return self.respond(403, {'error': 'This preview server accepts local browser requests only.'})
            path = unquote(urlsplit(self.path).path)
            if path == '/api/tryon/status':
                user, cookie = self.identity()
                return self.respond(200, {'enabled': bool(service.editor.api_key), 'remaining': service.remaining(user), 'dailyLimit': service.daily_limit}, cookie)
            target = (service.root / path.lstrip('/')).resolve()
            if any(part.startswith('.') for part in Path(path).parts if part != '/') or not (target == service.root or service.root in target.parents) or (target.is_file() and target.suffix.lower() not in ('.html', '.css', '.js', '.png', '.jpg', '.jpeg', '.webp', '.svg', '.ico', '.webmanifest')):
                return self.respond(404, {'error': 'Not found.'})
            if target.is_dir() and not (target / 'index.html').is_file():
                return self.respond(404, {'error': 'Not found.'})
            super().do_GET()

        def do_HEAD(self):
            # Avoid exposing directories/private files through HEAD's alternate static path.
            self.respond(405, {'error': 'Use GET for the local preview.'})

        def do_POST(self):
            if not self.valid_host() or urlsplit(self.path).path != '/api/tryon/render':
                return self.respond(404, {'error': 'Not found.'})
            origin = self.headers.get('Origin')
            if origin and origin != 'http://' + self.headers.get('Host'):
                return self.respond(403, {'error': 'Use the preview from the same local origin.'})
            if self.headers.get('Content-Type', '').split(';')[0] != 'application/json':
                return self.respond(415, {'error': 'Send an outfit as JSON.'})
            user, cookie = self.identity()
            try:
                length = int(self.headers.get('Content-Length', '0'))
                if length <= 0 or length > MAX_BODY:
                    raise PreviewError('The outfit request is too large.', 413)
                self.connection.settimeout(30)
                payload = json.loads(self.rfile.read(length))
                image = service.render(payload, user)
                self.respond(200, {'imageUrl': image, 'remaining': service.remaining(user)}, cookie)
            except PreviewError as exc:
                self.respond(exc.status, {'error': str(exc), 'remaining': service.remaining(user)}, cookie)
            except (ValueError, TypeError):
                self.respond(400, {'error': 'This outfit request is invalid.'}, cookie)
            except Exception:
                self.respond(500, {'error': 'The preview could not be generated. Your collage is unchanged.'}, cookie)

    return Handler


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--port', type=int, default=8000)
    parser.add_argument('--daily-limit', type=int, default=50, help='Generated attempts per browser per UTC day (default: 50)')
    parser.add_argument('--global-limit', type=int, default=100, help='Generated attempts across all browsers per UTC day (default: 100)')
    args = parser.parse_args()
    if min(args.daily_limit, args.global_limit) < 1:
        parser.error('Preview limits must be positive whole numbers.')
    service = PreviewService(daily_limit=args.daily_limit, global_limit=args.global_limit)
    print('FitCheck: http://127.0.0.1:%d — generated try-on %s' % (args.port, 'connected' if service.editor.api_key else 'not configured (no API calls)'), flush=True)
    ThreadingHTTPServer(('127.0.0.1', args.port), make_handler(service)).serve_forever()
