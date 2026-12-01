"""Loopback HTTP checks with an unconfigured provider. Never calls a paid API."""
import importlib.util
import json
from pathlib import Path
import tempfile
import threading
import unittest
from http.server import ThreadingHTTPServer
from urllib import request, error

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('fitcheck_http_server', ROOT / 'server.py')
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)


class HTTPTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.temp = tempfile.TemporaryDirectory()
        cls.service = S.PreviewService(ROOT, cls.temp.name, editor=S.OpenAIEditor(''))
        handler = S.make_handler(cls.service)
        handler.log_message = lambda *args: None
        cls.server = ThreadingHTTPServer(('127.0.0.1', 0), handler)
        cls.thread = threading.Thread(target=cls.server.serve_forever, daemon=True)
        cls.thread.start()
        cls.base = 'http://127.0.0.1:' + str(cls.server.server_port)

    @classmethod
    def tearDownClass(cls):
        cls.server.shutdown()
        cls.server.server_close()
        cls.thread.join()
        cls.temp.cleanup()

    def get(self, path, headers=None, data=None):
        req = request.Request(self.base + path, headers=headers or {}, data=data)
        try:
            response = request.urlopen(req)
        except error.HTTPError as exc:
            response = exc
        return response.code, response.headers, response.read()

    def test_status_reports_missing_configuration_without_exposing_secrets(self):
        code, headers, body = self.get('/api/tryon/status')
        self.assertEqual(code, 200)
        self.assertEqual(json.loads(body), {'enabled': False, 'remaining': 5, 'dailyLimit': 5})
        self.assertIn('HttpOnly', headers['Set-Cookie'])
        self.assertNotIn('api_key', body.decode())

    def test_static_site_loads_but_private_files_and_directory_listings_are_blocked(self):
        self.assertEqual(self.get('/index.html')[0], 200)
        for path in ['/.env', '/.git/config', '/.fitcheck/usage.sqlite3', '/server.py', '/assets/']:
            self.assertEqual(self.get(path)[0], 404, path)

    def test_app_manifest_icons_and_worker_are_served_safely(self):
        code, headers, body = self.get('/manifest.webmanifest')
        self.assertEqual(code, 200)
        self.assertIn('application/manifest+json', headers['Content-Type'])
        manifest = json.loads(body)
        self.assertEqual(manifest['display'], 'standalone')
        for icon in manifest['icons']:
            self.assertEqual(self.get('/' + icon['src'])[0], 200)
        code, headers, body = self.get('/sw.js')
        self.assertEqual(code, 200)
        self.assertIn('no-cache', headers['Cache-Control'])
        for private in ['/.env.local', '/output/pdf/backlog-evidence.json', '/.fitcheck/usage.sqlite3']:
            self.assertEqual(self.get(private)[0], 404)

    def test_cross_origin_and_form_posts_are_rejected(self):
        self.assertEqual(self.get('/api/tryon/render', {'Origin': 'https://untrusted.example', 'Content-Type': 'application/json'}, b'{}')[0], 403)
        self.assertEqual(self.get('/api/tryon/render', {'Content-Type': 'application/x-www-form-urlencoded'}, b'consent=true')[0], 415)

    def test_no_key_returns_actionable_error_and_keeps_allowance(self):
        code, _, body = self.get('/api/tryon/render', {'Content-Type': 'application/json'}, b'{}')
        self.assertEqual(code, 503)
        self.assertIn('not connected', json.loads(body)['error'])
        self.assertEqual(json.loads(body)['remaining'], 5)


if __name__ == '__main__':
    unittest.main()
