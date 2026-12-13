"""Exercise the publication checks with disposable, synthetic catalogues."""

import json
import tempfile
import unittest
import zlib
from pathlib import Path

from scripts.validate_catalog import validate, validate_art, validate_svg

SVG = '<svg xmlns="http://www.w3.org/2000/svg">{}</svg>'


def png_chunk(kind, payload):
    return (len(payload).to_bytes(4, "big") + kind + payload +
            zlib.crc32(kind + payload).to_bytes(4, "big"))


def chunk(tag, payload):
    return tag + len(payload).to_bytes(4, "little") + payload + bytes(len(payload) % 2)


def webp(*chunks):
    content = b"WEBP" + b"".join(chunks)
    return b"RIFF" + len(content).to_bytes(4, "little") + content


# Synthetic chunk headers, not pixel-decoding fixtures.
VP8 = b"\x30\x00\x00\x9d\x01\x2a\x01\x00\x01\x00"
FRAME = chunk(b"VP8 ", VP8)


class CatalogueTests(unittest.TestCase):
    def setUp(self):
        temp = tempfile.TemporaryDirectory()
        self.addCleanup(temp.cleanup)
        self.site = Path(temp.name)
        (self.site / "data").mkdir()
        (self.site / "art/001").mkdir(parents=True)
        self.catalog = self.site / "data/catalog.json"
        self.item = {
            "id": "d-100-1", "group": "g-100",
            "name": {"zh": "晨", "en": "Dawn"},
            "collection": {"zh": "日", "en": "Day"},
            "style": {"zh": "绮影换装", "en": "Redesign"},
            "tags": ["red"], "color": "#aa0011", "edition": "shadow",
            "cover": "art/001/front.webp", "views": "art/001/views.webp", "parts": None,
        }
        self.image = self.site / self.item["views"]
        for role in ("cover", "views"):
            (self.site / self.item[role]).write_bytes(webp(FRAME))
        self.save(self.item)

    def save(self, *items):
        self.catalog.write_text(json.dumps({"items": items}), encoding="utf-8")

    def test_local_assets_and_optional_parts(self):
        self.assertEqual(validate(self.site), (1, 2))
        parts = "art/001/parts.webp"
        (self.site / parts).write_bytes(webp(chunk(b"VP8L", b"\x2f" + bytes(4))))
        for edition in ("original", "shadow", "couture"):
            self.save(self.item, {**self.item, "id": "d-100-2", "edition": edition, "parts": parts})
            self.assertEqual(validate(self.site), (2, 3))

    def test_duplicate_and_invalid_values(self):
        self.save(self.item, self.item)
        with self.assertRaisesRegex(ValueError, "Duplicate"):
            validate(self.site)
        for key, value in [
            ("id", "../abc"), ("group", "G 1"), ("tags", [" "]), ("name", {"en": "Dawn"}),
            ("color", "#123"), ("collection", []), ("extra", "unknown"), ("style", {}),
            ("edition", "retired"), ("cover", None), ("views", None), ("parts", ""),
        ]:
            with self.subTest(key=key), self.assertRaises(ValueError):
                self.save({**self.item, key: value})
                validate(self.site)
        del self.item["parts"]
        self.save(self.item)
        with self.assertRaises(ValueError):
            validate(self.site)

    def test_paths(self):
        for path in ("art/../look.webp", "art/%2e%2e/look.webp", "/art/look.webp",
                     "//example.invalid/look.webp", "art/.look.webp", "art/look.webp?x",
                     "art/bad.html", "art/missing.webp", r"art\look.webp",
                     "art/look.svg", "art/look.jpg", "art/look.png"):
            with self.subTest(path=path), self.assertRaises(ValueError):
                self.save({**self.item, "views": path})
                validate(self.site)

    def test_unlisted_and_hidden_files(self):
        for name in ("art/unused.webp", "art/.hidden", "data/notes.txt"):
            extra = self.site / name
            extra.touch()
            with self.subTest(name=name), self.assertRaises(ValueError):
                validate(self.site)
            extra.unlink()

    def test_link_instead_of_file(self):
        target = self.site / "other.webp"
        self.image.rename(target)
        try:
            self.image.symlink_to(target)
        except OSError:
            self.skipTest("Symbolic links unavailable on this system")
        with self.assertRaises(ValueError):
            validate(self.site)

    def test_crest_svg(self):
        validate_svg(SVG.format('<path id="p" d="M0 0h4"/><use href="#p"/>').encode(), "crest.svg")
        for content in (
            "<script/>", "<foreignObject/>", '<g onload="alert(1)"/>',
            '<use href="//example.invalid/a.svg"/>', '<use href="data:,x"/>',
            '<path fill="url(//example.invalid/p)"/>', '<g style="fill:red"/>',
            '<g xml:base="//example.invalid/"/>', '<use href="#missing"/>',
            "<metadata/>", "<!-- remove me -->", "<!DOCTYPE svg>",
            '<?xml-stylesheet href="style.css"?>',
        ):
            with self.subTest(content=content), self.assertRaises(ValueError):
                validate_svg(SVG.format(content).encode(), "crest.svg")

    def test_metadata_at_chunk_boundaries_only(self):
        self.image.write_bytes(webp(chunk(b"VP8 ", VP8 + b"EXIF XMP ")))
        self.assertEqual(validate(self.site), (1, 2))
        extended = chunk(b"VP8X", b"\x10" + bytes(9))
        alpha = chunk(b"ALPH", b"\x00EXIF")
        self.image.write_bytes(webp(extended, alpha, FRAME))
        self.assertEqual(validate(self.site), (1, 2))
        for tag in (b"EXIF", b"XMP ", b"ICCP", b"IPTC"):
            self.image.write_bytes(webp(extended, alpha, FRAME, chunk(tag, b"note")))
            with self.subTest(tag=tag), self.assertRaisesRegex(ValueError, "metadata"):
                validate(self.site)
        for flag in (0x04, 0x08, 0x20):
            self.image.write_bytes(webp(chunk(b"VP8X", bytes([flag]) + bytes(9)), FRAME))
            with self.subTest(flag=flag), self.assertRaisesRegex(ValueError, "metadata"):
                validate(self.site)

    def test_truncated_and_animated_images(self):
        for data in (webp(), webp(FRAME)[:-1], webp(FRAME[:-1]), webp(FRAME, FRAME),
                     webp(chunk(b"VP8L", b"\x2f" + bytes(4))[:-1]),
                     webp(chunk(b"VP8X", b"\x02" + bytes(9)), FRAME),
                     webp(chunk(b"ANIM", bytes(6)), FRAME),
                     webp(FRAME, chunk(b"NOTE", b"private"))):
            self.image.write_bytes(data)
            with self.subTest(data=data), self.assertRaises(ValueError):
                validate(self.site)

    def test_raster_signatures_and_metadata(self):
        for ext in ("webp", "jpg", "jpeg", "png"):
            picture = self.site / ("preview." + ext)
            picture.write_bytes(b"missing signature")
            with self.subTest(extension=ext), self.assertRaisesRegex(ValueError, "signature"):
                validate_art(picture, picture.name)
        header = b"\x89PNG\r\n\x1a\n" + png_chunk(b"IHDR", b"\0\0\0\1" * 2 + b"\x08\0\0\0\0")
        body = png_chunk(b"IDAT", zlib.compress(b"\0\0")) + png_chunk(b"IEND", b"")
        picture.write_bytes(header + body)
        validate_art(picture, picture.name)
        picture.write_bytes(header + png_chunk(b"tEXt", b"Note\0remove me") + body)
        with self.assertRaisesRegex(ValueError, "metadata"):
            validate_art(picture, picture.name)
