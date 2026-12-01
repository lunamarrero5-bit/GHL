"""Offline backend tests. No real credentials, paid calls or network transport."""
import base64
from concurrent.futures import ThreadPoolExecutor
import importlib.util
from pathlib import Path
import struct
import tempfile
import threading
import unittest
import zlib

ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('fitcheck_server', ROOT / 'server.py')
S = importlib.util.module_from_spec(spec)
spec.loader.exec_module(S)


def png(width=1, height=1):
    def chunk(tag, data):
        return struct.pack('>I', len(data)) + tag + data + struct.pack('>I', zlib.crc32(tag + data) & 0xffffffff)
    return (b'\x89PNG\r\n\x1a\n' + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 6, 0, 0, 0))
            + chunk(b'IDAT', zlib.compress((b'\0' + b'\0\0\0\0' * width) * height)) + chunk(b'IEND', b''))


UPLOAD = 'data:image/png;base64,' + base64.b64encode(png()).decode()
OUTPUT = base64.b64encode(png(1024, 1664)).decode()


def payload(categories=('Bottoms', 'Tops', 'Layers', 'Shoes')):
    return {'modelId': 'studio-balanced', 'consent': True,
            'garments': [{'id': category.lower(), 'category': category, 'image': UPLOAD} for category in categories]}


class ServerTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.requests = []
        self.editor = S.OpenAIEditor('unit-test', transport=self.transport)

    def transport(self, data, key):
        self.requests.append(data)
        return {'data': [{'b64_json': OUTPUT}]}

    def service(self, **kwargs):
        return S.PreviewService(ROOT, Path(self.temp.name), editor=self.editor, **kwargs)

    def test_expanded_allowance_preserves_usage_and_enforces_new_ceiling(self):
        previous = self.service()
        for _ in range(5):
            previous.reserve('u')
        expanded = self.service(daily_limit=50, global_limit=100)
        self.assertEqual(expanded.remaining('u'), 45)
        for _ in range(45):
            expanded.reserve('u')
        with self.assertRaises(S.PreviewError):
            expanded.reserve('u')
        self.assertEqual(expanded.remaining('u'), 0)

    def test_invalid_limits_are_rejected(self):
        for limits in ({'daily_limit': 0}, {'global_limit': -1}, {'daily_limit': 1.5}):
            with self.assertRaises(ValueError):
                self.service(**limits)

    def test_all_five_categories_are_sent_as_images_and_labeled_references(self):
        for category in S.CATEGORIES:
            outfit = S.prepare_outfit(ROOT, payload((category,)))
            self.editor.render(outfit, 'test-user')
            sent = self.requests[-1]
            self.assertEqual(len(sent['images']), 2)
            self.assertIn('Image 2: ' + category, sent['prompt'])
            self.assertEqual(sent['size'], '1024x1664')
            self.assertNotIn('input_fidelity', sent)

    def test_complete_outfit_is_one_edit_with_model_first_and_jacket_and_shoes(self):
        result = self.service().render(payload(), 'test-user')
        self.assertTrue(result.startswith('data:image/png;base64,'))
        sent = self.requests[0]
        self.assertEqual(len(sent['images']), 5)
        self.assertIn('Image 1 is the full-body model', sent['prompt'])
        self.assertIn('Layers', sent['prompt'])
        self.assertIn('Shoes', sent['prompt'])
        self.assertIn('Do not shrink, widen or stretch', sent['prompt'])
        self.assertIn('OVER tops', sent['prompt'])
        self.assertNotIn('unit-test', str(sent))

    def test_order_stable_cache_and_category_or_image_changes_invalidate(self):
        service = self.service()
        first = payload()
        a = service.render(first, 'u')
        first['garments'].reverse()
        self.assertEqual(service.render(first, 'u'), a)
        self.assertEqual(len(self.requests), 1)
        changed = payload(('Dresses', 'Layers', 'Shoes'))
        service.render(changed, 'u')
        self.assertEqual(len(self.requests), 2)
        self.assertEqual(service.remaining('u'), 3)

    def test_concurrent_same_request_calls_provider_once(self):
        started, release = threading.Event(), threading.Event()
        def blocking(data, key):
            self.requests.append(data)
            started.set()
            release.wait(3)
            return {'data': [{'b64_json': OUTPUT}]}
        self.editor.transport = blocking
        service = self.service()
        with ThreadPoolExecutor(2) as pool:
            first = pool.submit(service.render, payload(), 'u')
            self.assertTrue(started.wait(2))
            second = pool.submit(service.render, payload(), 'u')
            release.set()
            self.assertEqual(first.result(), second.result())
        self.assertEqual(len(self.requests), 1)

    def test_missing_key_does_not_call_provider_or_consume_budget(self):
        self.editor.api_key = ''
        service = self.service()
        with self.assertRaisesRegex(S.PreviewError, 'not connected'):
            service.render(payload(), 'u')
        self.assertEqual(self.requests, [])
        self.assertEqual(service.remaining('u'), 5)

    def test_cookie_signature_survives_server_restart_and_rejects_tampering(self):
        first = self.service()
        user, cookie = first.cookie(None)
        second = self.service()
        self.assertEqual(second.cookie(cookie)[0], user)
        self.assertNotEqual(second.cookie('fitcheck-preview=' + user + '.wrong')[0], user)
        self.assertIn('HttpOnly', cookie)
        self.assertIn('SameSite=Strict', cookie)

    def test_daily_limits_survive_restart_failures_count_and_global_cap_applies(self):
        def fail(data, key):
            raise S.PreviewError('Provider unavailable', 502)
        self.editor.transport = fail
        for _ in range(2):
            with self.assertRaisesRegex(S.PreviewError, 'unavailable'):
                self.service(daily_limit=2, global_limit=2).render(payload(), 'u')
        with self.assertRaisesRegex(S.PreviewError, 'Daily'):
            self.service(daily_limit=2, global_limit=2).render(payload(), 'u')
        with self.assertRaisesRegex(S.PreviewError, 'Daily'):
            self.service(daily_limit=2, global_limit=2).render(payload(), 'another-browser')
        self.assertEqual(self.service().remaining('u'), 3)

    def test_daily_allowance_resets_and_cache_stays_scoped_to_browser(self):
        day = ['2026-11-10']
        service = self.service(clock=lambda: day[0])
        service.render(payload(), 'u')
        service.render(payload(), 'other')
        self.assertEqual(len(self.requests), 2)
        day[0] = '2026-11-11'
        self.assertEqual(service.remaining('u'), 5)

    def test_all_images_and_consent_validate_before_network(self):
        bad = []
        value = payload(); value['consent'] = False; bad.append(value)
        value = payload(); value['modelId'] = '../.env'; bad.append(value)
        value = payload(); value['garments'][0]['image'] = 'https://example.com/private'; bad.append(value)
        value = payload(); value['garments'][0]['image'] = 'assets/demo/../../.env'; bad.append(value)
        value = payload(); value['garments'][0]['image'] = 'data:image/png;base64,not-png'; bad.append(value)
        bad.append(payload(('Tops', 'Tops')))
        bad.append(payload(('Dresses', 'Bottoms')))
        bad.append({'modelId': 'studio-balanced', 'consent': True, 'garments': []})
        service = self.service()
        for value in bad:
            with self.assertRaises(S.PreviewError):
                service.render(value, 'u')
        self.assertEqual(len(self.requests), 0)
        self.assertEqual(service.remaining('u'), 5)

    def test_placeholder_model_can_be_rasterized_without_user_photo(self):
        value = payload(('Tops',))
        value['modelId'] = 'slim-light-long'
        value['rasterizedModel'] = UPLOAD
        self.assertEqual(S.prepare_outfit(ROOT, value)['modelImage'], UPLOAD)

    def test_malformed_or_wrong_framed_provider_image_fails_without_caching(self):
        service = self.service()
        for result in [{}, {'data': []}, {'data': [{'b64_json': base64.b64encode(png(100, 100)).decode()}]}]:
            self.editor.transport = lambda data, key, result=result: result
            with self.assertRaisesRegex(S.PreviewError, 'invalid or differently framed'):
                service.render(payload(), 'u')
        self.assertEqual(len(service.cache), 0)


if __name__ == '__main__':
    unittest.main()
