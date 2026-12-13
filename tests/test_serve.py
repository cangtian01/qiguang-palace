"""Offline tests. Only the loopback server is real, HTTPS is replaced in setUp."""

import base64
import io
import json
import secrets
import tempfile
import threading
import unittest
from contextlib import redirect_stderr
from http.client import HTTPConnection
from pathlib import Path
from unittest.mock import Mock, patch

import serve


# One transparent pixel.
PNG = base64.b64decode(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUB"
    "AScY42YAAAAASUVORK5CYII="
)


def mock_png(data=PNG):
    encoded = base64.b64encode(data).decode("ascii")
    response = Mock(status=200)
    response.read.return_value = json.dumps({"data": [{"b64_json": encoded}]}).encode()
    return response


class PreviewTests(unittest.TestCase):
    def setUp(self):
        remote = patch("serve.HTTPSConnection")
        self.https = remote.start()
        self.addCleanup(remote.stop)
        self.connection = self.https.return_value
        files = tempfile.TemporaryDirectory()
        self.addCleanup(files.cleanup)
        self.parent = Path(files.name)
        self.site = self.parent / "site"
        self.site.mkdir()
        (self.site / "index.html").write_text("home")
        self.server = serve.PreviewServer(0, site=self.site)
        self.addCleanup(self.server.server_close)
        self.host, self.port = self.server.server_address
        self.origin = f"http://{self.host}:{self.port}"
        thread = threading.Thread(target=self.server.serve_forever, args=(0.02,), daemon=True)
        thread.start()
        self.addCleanup(thread.join)
        self.addCleanup(self.server.shutdown)

    def request(self, url, method="GET", body=None, headers=None):
        client = HTTPConnection(self.host, self.port, timeout=5)
        try:
            client.request(method, url, body, headers or {})
            response = client.getresponse()
            data = response.read()
            if data and response.getheader("Content-Type") == "application/json":
                data = json.loads(data)
            return response.status, data
        finally:
            client.close()

    def post(self, data=PNG, **headers):
        defaults = {"Origin": self.origin, "Content-Type": "image/png"}
        return self.request("/api/studio", "POST", data, {**defaults, **headers})

    def enable(self):
        # Never read credentials from the developer's environment.
        self.server.studio = serve.Studio(secrets.token_hex(12), serve.DEFAULT_MODEL)

    def test_explicit_configuration(self):
        with patch("serve.os.getenv") as getenv:
            self.assertIsNone(serve.configured_studio(False))
            getenv.assert_not_called()
            getenv.return_value = " "
            self.assertIsNone(serve.configured_studio(True))
            getenv.side_effect = [secrets.token_hex(8), "image-model"]
            self.assertEqual(serve.configured_studio(True).model, "image-model")
        self.assertEqual(self.request("/api/status"), (200, {"studio": False}))
        self.assertEqual(self.post(), (403, {"error": "disabled"}))
        self.https.assert_not_called()

    def test_preview(self):
        self.assertEqual(self.host, "127.0.0.1")
        self.assertEqual(self.request("/"), (200, b"home"))
        self.assertEqual(self.request("/index.html?v=1", "HEAD"), (200, b""))
        folder = self.site / "art"
        folder.mkdir()
        (folder / "book-01.svg").write_text("<svg/>")
        self.assertEqual(self.request("/art/book-01.svg"), (200, b"<svg/>"))
        self.assertEqual(self.request("/art/")[0], 404)
        self.https.assert_not_called()

    def test_restricted_paths(self):
        (self.parent / "private.json").write_text("{}")
        (self.site / ".hidden.json").write_text("{}")
        (self.site / "config.ini").write_text("internal")
        for url in ("/../private.json", "/%2e%2e/private.json", "/.hidden.json",
                    "/config.ini", "/api/studio", "/missing.png", "/index.html%00"):
            with self.subTest(url=url):
                self.assertEqual(self.request(url)[0], 404)

    def test_symlinks(self):
        if not hasattr(serve.os, "symlink"):
            self.skipTest("Symlinks not supported")
        target = self.parent / "private.json"
        target.write_text("{}")
        try:
            (self.site / "link.json").symlink_to(target)
            (self.site / "nested").symlink_to(self.parent, target_is_directory=True)
        except OSError:
            self.skipTest("Cannot create a symlink here")
        for url in ("/link.json", "/nested/private.json"):
            self.assertEqual(self.request(url)[0], 404)
        with self.assertRaises(ValueError):
            serve.PreviewServer(0, site=self.site / "nested")

    def test_forbidden_origins(self):
        self.enable()
        self.assertEqual(self.request("/", headers={"Host": "other.invalid"})[0], 403)
        self.assertEqual(self.request("/api/studio", "POST", PNG)[0], 403)
        self.assertEqual(self.post(Host="other.invalid")[0], 403)
        self.assertEqual(self.post(Origin="null")[0], 403)
        self.assertEqual(self.post(Origin="http://other.invalid")[0], 403)
        self.assertEqual(self.post(**{"Sec-Fetch-Site": "cross-site"})[0], 403)
        self.https.assert_not_called()

    def test_busy_and_invalid_inputs(self):
        self.enable()
        with self.server.studio.lock:
            self.assertEqual(self.post(), (429, {"error": "busy"}))
        size = str(serve.UPLOAD_LIMIT + 1)
        self.assertEqual(self.post(**{"Content-Length": size}), (413, {"error": "too_large"}))
        self.assertEqual(self.post(**{"Transfer-Encoding": "chunked"})[0], 400)
        self.assertEqual(self.post(**{"Content-Type": "image/jpeg"})[0], 400)
        self.assertEqual(self.post(b"<svg/>"), (400, {"error": "invalid_image"}))
        self.https.assert_not_called()

    def test_metadata_never_reaches_network(self):
        self.enable()
        refused = (400, {"error": "metadata"})
        for kind in (b"eXIf", b"iTXt", b"tEXt", b"zTXt", b"tIME"):
            chunk = b"\x00\x00\x00\x01" + kind + b"A" + bytes(4)
            self.assertEqual(self.post(PNG[:-12] + chunk + PNG[-12:]), refused)
        for marker in (b"\xe1", b"\xed", b"\xfe"):
            jpg = b"\xff\xd8\xff\xe0\x00\x02\xff" + marker + b"\x00\x03A\xff\xd9"
            self.assertEqual(self.post(jpg, **{"Content-Type": "image/jpeg"}), refused)
        for kind in (b"EXIF", b"XMP ", b"IPTC"):
            body = b"WEBPVP8L\x01\x00\x00\x00A\x00" + kind + bytes(4)
            webp = b"RIFF" + len(body).to_bytes(4, "little") + body
            self.assertEqual(self.post(webp, **{"Content-Type": "image/webp"}), refused)
        self.assertEqual(self.post(PNG[:33] + bytes(2) + PNG[33:]),
                         (400, {"error": "invalid_image"}))
        self.https.assert_not_called()

    def test_clean_containers(self):
        jpg = b"\xff\xd8\xff\xe0\x00\x02\xff\xda\x00\x02A\xff\x00B\xff\xd9"
        self.assertFalse(serve.has_metadata(jpg, "image/jpeg"))
        body = b"WEBPVP8L\x01\x00\x00\x00A\x00"
        webp = b"RIFF" + len(body).to_bytes(4, "little") + body
        self.assertFalse(serve.has_metadata(webp, "image/webp"))
        self.assertFalse(serve.has_metadata(PNG, "image/png"))

    def test_partial_failure_keeps_completed_image(self):
        self.enable()
        self.connection.getresponse.side_effect = [mock_png(), TimeoutError()]
        self.assertEqual(self.post(), (200, {
            "views": "data:image/png;base64," + base64.b64encode(PNG).decode("ascii"),
            "parts": None,
            "error": "parts_failed",
        }))
        self.assertEqual(self.https.call_count, 2)

    def test_two_edits_in_order(self):
        self.enable()
        self.assertEqual(self.request("/api/status"), (200, {"studio": True}))
        # Different envelope bytes distinguish the first output from the upload.
        views = PNG[:16] + b"view" + PNG[16:]
        self.connection.getresponse.side_effect = [mock_png(views), mock_png()]
        status, result = self.post()
        self.assertEqual(status, 200)
        prefix = "data:image/png;base64,"
        self.assertEqual(result, {
            "views": prefix + base64.b64encode(views).decode("ascii"),
            "parts": prefix + base64.b64encode(PNG).decode("ascii"),
        })
        self.assertEqual(self.https.call_count, 2)
        for call in self.https.call_args_list:
            self.assertEqual(call.args[0], "api.openai.com")
        first, second = self.connection.request.call_args_list
        for call, source in [(first, result["parts"]), (second, result["views"])]:
            self.assertEqual(call.args[:2], ("POST", "/v1/images/edits"))
            body = json.loads(call.args[2])
            self.assertEqual(body["images"], [{"image_url": source}])
            self.assertEqual(body["output_format"], "png")
            self.assertNotIn(self.server.studio.key, str(body))
        self.assertEqual(self.connection.close.call_count, 2)
        self.assertEqual(list(self.site.iterdir()), [self.site / "index.html"])

    def test_failure_is_generic_and_does_not_retry(self):
        self.enable()
        redirect = Mock(status=307)
        self.connection.getresponse.side_effect = [
            redirect, TimeoutError(self.server.studio.key), mock_png(b"bad")
        ]
        errors = io.StringIO()
        with redirect_stderr(errors):
            for _ in range(3):
                self.assertEqual(self.post(), (502, {"error": "generation_failed"}))
        self.assertEqual(errors.getvalue(), "")
        self.assertEqual(self.https.call_count, 3)
        redirect.read.assert_not_called()


if __name__ == "__main__":
    unittest.main()
