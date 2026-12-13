"""Check the public file list and optionally create a new, reproducible ZIP."""

import argparse
import os
import hashlib
import json
import re
import sys
import zipfile
from pathlib import Path

from validate_catalog import validate, validate_art, validate_svg

ROOT = Path(__file__).resolve().parents[1]
FIXED = set("""
.gitignore .github/workflows/pages.yml .github/workflows/download.yml
README.md README.en.md NOTICE.md docs/catalog.md docs/preview.jpg docs/studio.png
serve.py scripts/release.py scripts/validate_catalog.py
tests/test_catalog.py tests/test_serve.py tests/test_release.py
site/index.html site/names.json site/palace.css site/gallery.css site/app.js site/studio.js
site/i18n.js site/orbit.js site/venus-scene.mjs site/data/catalog.json
site/media/crest.svg site/media/palace-couture.webp site/media/venus-atelier-orbit.webp
site/media/venus-clouds.webp site/vendor/three.LICENSE.txt
site/vendor/three.core.min.js site/vendor/three.module.min.js
""".split())

# Limit checks to indicators. Never print a matching value.
INDICATORS = {
    "private key": r"-----BEGIN (?:[A-Z0-9]+ )*PRIVATE KEY-----",
    "credential": r"\b(?:sk-[A-Za-z0-9_-]{18,}|gh[pousr]_[A-Za-z0-9]{26,}|github_pat_\w{25,}|AKIA[A-Z0-9]{16}|AIza[\w-]{32,})",
    "bearer": r"(?i)\bbearer\s+[a-z0-9._-]{16,}",
    "inline secret": r"""(?i)(?:password|api[_-]?key|client[_-]?secret|access[_-]?token)["']?\s*[:=]\s*["'][^"'\s]{6,}""",
    "user directory": r"(?i)(?:/(?:Users|Volumes|home)/[^\s/]+/|[a-z]:\\Users\\[\w.-]+\\)",
    "authenticated URL": r"(?i)\b[a-z]+://[^\s:/]+:[^\s@]+@",
}


def check_text(name, text):
    for label, pattern in INDICATORS.items():
        if re.search(pattern, text):
            raise ValueError(f"{label} detected in {name}")
    if name.startswith("site/"):
        clean = text.replace("http://www.w3.org/2000/svg", "")
        if name == "site/index.html":
            welcome = '<a class="home-invite" href="https://cangtian.ai/" target="_blank" rel="noopener noreferrer">'
            clean = clean.replace(welcome, "<a>", 1)
        clean = clean.replace("http://www.w3.org/1999/xhtml", "")
        if re.search(r"(?i)(?:https?|wss?|file)://|(?:src|href)\s*=\s*['\"]/|url\(['\"]?/", clean):
            raise ValueError(f"Unexpected non-relative URL in {name}")


def files(root):
    """Never add an unrecognised file to a release, even if it is gitignored."""
    def walk():
        for base, dirs, files_here in os.walk(root):
            if Path(base) == root and ".git" in dirs:
                dirs.remove(".git")
            for entry in dirs + files_here:
                yield Path(base) / entry

    for path in walk():
        rel = path.relative_to(root)
        name = rel.as_posix()
        if path.is_symlink():
            raise ValueError(f"Symbolic link not allowed: {name}")
        if path.is_dir():
            continue
        if not path.is_file() or path.stat().st_nlink != 1:
            raise ValueError(f"Unexpected file type or hard link: {name}")
        if (not name.startswith("site/") and "__pycache__" in rel.parts
                and path.suffix == ".pyc"):
            continue
        if name not in FIXED and not name.startswith("site/art/"):
            raise ValueError(f"Review this unlisted file outside the release directory: {name}")
        yield name


def check_names(site):
    """Check the translation table against the published entries."""
    table = json.loads((site / "names.json").read_text(encoding="utf-8"))
    items = json.loads((site / "data/catalog.json").read_text(encoding="utf-8"))["items"]
    allowed = {
        "names": {row["tags"][0] for row in items if row["tags"]},
        "factions": {row["collection"]["en"] for row in items},
        "styles": {row["style"]["zh"] for row in items}
    }
    if not isinstance(table, dict) or table.keys() != allowed.keys():
        raise ValueError("Unexpected translation sections")
    for section, keys in allowed.items():
        entries = table[section]
        if not isinstance(entries, dict) or not entries.keys() <= keys:
            raise ValueError(f"Unlisted {section} in translation table")
        for translations in entries.values():
            if not isinstance(translations, list) or len(translations) not in (2, 3):
                raise ValueError(f"Expected two or three translations for {section}")
            if not all(isinstance(v, str) and v.strip() and v.isprintable()
                       and not re.search(r"[<>]|://", v) for v in translations):
                raise ValueError(f"Invalid text in {section}")


def check(root):
    public = set(files(root))
    missing = FIXED - public
    if missing:
        raise ValueError(f"Missing file: {min(missing)}")
    count, images = validate(root / "site")
    check_names(root / "site")
    for name in sorted(public):
        path = root / name
        if name.startswith("site/art/"):
            continue  # Already checked in validate()
        if path.suffix in {".png", ".webp", ".jpg", ".jpeg"}:
            validate_art(path, name)
        else:
            check_text(name, path.read_text(encoding="utf-8"))
    validate_svg((root / "site/media/crest.svg").read_bytes(), "crest.svg")
    print(f"Checked {len(public)} files, {count} outfits and {images} catalogue images")
    return sorted(public)


def archive(root, names, target):
    root = root.resolve()
    target = target.resolve()
    if target.suffix != ".zip" or root in target.parents:
        raise ValueError("Choose a new .zip file outside this repository")
    with zipfile.ZipFile(target, "x") as out:
        for name in names:
            entry = zipfile.ZipInfo("qiguang-palace/" + name)
            entry.create_system = 3
            entry.external_attr = 0o100644 << 16
            out.writestr(entry, (root / name).read_bytes(), compress_type=zipfile.ZIP_DEFLATED)
    return hashlib.sha256(target.read_bytes()).hexdigest()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--zip", type=Path)
    args = parser.parse_args()
    try:
        approved = check(ROOT)
        if args.zip:
            print(archive(ROOT, approved, args.zip), args.zip.name)
    except (ValueError, OSError) as exc:
        sys.exit(f"Public release check failed: {exc}")
