"""Validate the public catalogue and its local artwork using Python 3.9+."""

import json
import re
import sys
from pathlib import Path
from xml.etree import ElementTree as ET

SITE = Path(__file__).resolve().parents[1] / "site"
NAME = r"[A-Za-z0-9][A-Za-z0-9._-]*"
ART_PATH = re.compile(rf"art/(?:{NAME}/)*{NAME}\.webp")
SVG = "{http://www.w3.org/2000/svg}"
SHAPES = set("""
    svg g defs use symbol title desc text tspan path rect circle ellipse line
    polygon polyline clipPath mask pattern linearGradient radialGradient stop
    filter feGaussianBlur feOffset feFlood feComposite feMerge feMergeNode
    feColorMatrix feBlend feDropShadow feTurbulence feDisplacementMap
""".split())


def require(condition, message):
    if not condition:
        raise ValueError(message)


def unique_object(pairs):
    obj = dict(pairs)
    require(len(obj) == len(pairs), "Duplicate JSON key")
    return obj


def fields(obj, names, where):
    require(isinstance(obj, dict) and set(obj) == set(names.split()),
            f"{where} expects exactly these fields: {names}")


def label(value):
    return isinstance(value, str) and value.strip() and value.isprintable()


def catalogue_paths(items):
    require(isinstance(items, list) and items, "Expected a non-empty items array")
    ids = set()
    paths = set()
    for i, item in enumerate(items):
        where = f"items[{i}]"
        fields(item, "id group name collection color tags edition style cover views parts", where)
        for field in ("id", "group"):
            value = item[field]
            require(label(value) and re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", value),
                    f"Invalid {where}.{field}")
        key = item["id"]
        require(key not in ids, f"Duplicate {where}.id")
        ids.add(key)
        for field in ("name", "collection", "style"):
            fields(item[field], "zh en", f"{where}.{field}")
            require(all(map(label, item[field].values())), f"Invalid {where}.{field}")
        color = item["color"]
        require(label(color) and re.fullmatch(r"#[0-9a-fA-F]{6}", color),
                f"Invalid {where}.color")
        tags = item["tags"]
        require(isinstance(tags, list) and all(map(label, tags)), f"Invalid {where}.tags")
        require(item["edition"] in ("original", "shadow", "couture"),
                f"Invalid {where}.edition")
        for role in ("cover", "views", "parts"):
            path = item[role]
            if role == "parts" and path is None:
                continue
            require(label(path) and ART_PATH.fullmatch(path),
                    f"Invalid local WebP path in {where}.{role}")
            paths.add(path)
    return paths


def validate_svg(data, name):
    """Only static geometry, presentation attributes and local fragments."""
    text = data.decode("utf-8-sig")
    text = re.sub(r"^\s*<\?xml\s[^?]*\?>", "", text)
    require(not re.search(r"<\?|<!--|<!DOCTYPE|<!ENTITY|\x00", text, re.I),
            f"{name} contains a comment, declaration or processing instruction")
    try:
        root = ET.fromstring(text)
    except ET.ParseError as error:
        raise ValueError(f"{name} is invalid XML: {error}") from error
    require(root.tag == SVG + "svg", f"{name} needs an SVG root with its namespace")
    ids, references = set(), set()
    for elem in root.iter():
        tag = elem.tag.removeprefix(SVG)
        require(elem.tag.startswith(SVG) and tag in SHAPES,
                f"{name} contains an unsupported SVG element: {tag}")
        for key, value in elem.attrib.items():
            attr = key.rsplit("}", 1)[-1].lower()
            require(not attr.startswith("on") and attr not in {"style", "base", "src"},
                    f"{name} contains a forbidden attribute: {attr}")
            if attr == "id":
                require(value not in ids, f"{name} contains a duplicate id")
                ids.add(value)
            if attr == "href" or re.search(r"url\s*\(", value, re.I):
                fragment = r"#([A-Za-z0-9_.-]+)"
                pattern = fragment if attr == "href" else rf"url\({fragment}\)"
                match = re.fullmatch(pattern, value)
                require(match,
                        f"{name} only allows local fragment references")
                references.add(match[1])
            require(not any(token in value for token in ("\\", "/*", "://", "data:", "@import")),
                    f"{name} contains embedded or external data")
    require(references <= ids, f"{name} has a broken SVG reference")


def validate_webp(data, name):
    """Inspect RIFF chunk boundaries, never metadata-like bytes in compressed pixels."""
    invalid = f"{name} has an invalid WebP signature or structure"
    require(data[:4] == b"RIFF" and data[8:12] == b"WEBP" and
            int.from_bytes(data[4:8], "little") == len(data) - 8, invalid)
    chunks = []
    pos = 12
    while pos < len(data):
        require(pos + 8 <= len(data), invalid)
        tag = data[pos:pos + 4]
        size = int.from_bytes(data[pos + 4:pos + 8], "little")
        start, end = pos + 8, pos + 8 + size
        require(size > 0 and end <= len(data), invalid)
        if size % 2:
            require(end < len(data) and data[end] == 0, invalid)
        pos = end + size % 2
        require(tag not in (b"EXIF", b"XMP ", b"ICCP", b"IPTC"),
                f"Remove metadata from {name}")
        require(tag in (b"VP8X", b"ALPH", b"VP8 ", b"VP8L") and len(chunks) < 3,
                f"{name} must be a static WebP without extra chunks")
        chunks.append(tag)
        if tag == b"VP8X":
            require(size == 10 and data[start + 1:start + 4] == bytes(3), invalid)
            flags = data[start]
            require(not flags & 0x2C, f"Remove metadata flags from {name}")
            require(flags in (0, 0x10), invalid)  # Optional alpha, no animation.
        elif tag == b"VP8 ":
            require(size >= 10 and not data[start] & 1 and
                    data[start + 3:start + 6] == b"\x9d\x01\x2a", invalid)
        elif tag == b"VP8L":
            require(size >= 5 and data[start] == 0x2F and data[start + 4] < 32, invalid)
    require(chunks in ([b"VP8 "], [b"VP8L"], [b"VP8X", b"VP8 "],
                       [b"VP8X", b"VP8L"], [b"VP8X", b"ALPH", b"VP8 "]), invalid)


def validate_art(path, name):
    # Lightweight signature and privacy checks. Render images for visual review too.
    data = path.read_bytes()
    if path.suffix == ".svg":
        validate_svg(data, name)
        return
    if path.suffix == ".png":
        valid = data.startswith(b"\x89PNG\r\n\x1a\n\0\0\0\rIHDR") and data.endswith(b"IEND\xaeB\x60\x82")
        metadata = (b"eXIf", b"iTXt", b"zTXt", b"tEXt", b"tIME")
    elif path.suffix == ".webp":
        validate_webp(data, name)
        return
    else:
        valid = data.startswith(b"\xff\xd8\xff") and data.endswith(b"\xff\xd9")
        metadata = (b"\xff\xe1", b"\xff\xed", b"\xff\xfe")
    require(valid, f"{name} has an invalid image signature")
    require(not any(marker in data for marker in metadata), f"Remove metadata from {name}")


def inventory(directory):
    for path in directory.iterdir():
        require(not path.is_symlink() and re.fullmatch(NAME, path.name),
                f"Unexpected hidden file, link or filename: {path.name!r}")
        if path.is_dir():
            yield from inventory(path)
        else:
            require(path.is_file() and path.stat().st_nlink == 1,
                    f"Unexpected link or file type: {path.name!r}")
            yield path


def validate(site=SITE):
    for directory in (site, site / "data", site / "art"):
        require(not directory.is_symlink() and directory.is_dir(),
                f"Expected a local directory: {directory.name}")
    catalog = site / "data/catalog.json"
    require(list(inventory(site / "data")) == [catalog], "Expected only data/catalog.json")
    doc = json.loads(catalog.read_text(encoding="utf-8"), object_pairs_hook=unique_object)
    fields(doc, "items", "catalog")
    expected = catalogue_paths(doc["items"])
    files = {p.relative_to(site).as_posix(): p for p in inventory(site / "art")}
    for name in sorted(expected):
        require(name in files, f"Missing image: {name}")
        validate_art(files[name], name)
    extra = files.keys() - expected
    if extra:
        raise ValueError(f"Unreferenced file in public artwork: {min(extra)}")
    return len(doc["items"]), len(expected)


if __name__ == "__main__":
    try:
        count, images = validate()
    except (ValueError, OSError) as exc:
        sys.exit(f"Catalogue check failed: {exc}")
    print(f"Catalogue OK: {count} items, {images} image files.")
