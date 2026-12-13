"""Regression tests using only temporary directories and fabricated strings."""
import sys
import tempfile
import unittest
import zipfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from release import archive, check_text, files


class ReleaseTests(unittest.TestCase):
    def setUp(self):
        directory = tempfile.TemporaryDirectory()
        self.addCleanup(directory.cleanup)
        self.base = Path(directory.name)
        self.root = self.base / "repo"
        self.root.mkdir()
        (self.root / "README.md").write_text("demo")

    def test_unlisted(self):
        for name in (".env", "private.db", "notes.txt", "backup.zip"):
            with self.subTest(name=name):
                path = self.root / name
                path.touch()
                with self.assertRaises(ValueError):
                    list(files(self.root))
                path.unlink()

    def test_patterns(self):
        for sample in ["sk-" + "0"*25, "Bearer " + "x"*20,
                       "pass" + "word=" + repr("x"*12), "https://example.invalid/"]:
            with self.assertRaises(ValueError):
                check_text("site/test.js", sample)

    def test_link(self):
        (self.root / "serve.py").symlink_to(self.root / "README.md")
        with self.assertRaises(ValueError):
            list(files(self.root))

    def test_no_history(self):
        (self.root / ".git").mkdir()
        (self.root / ".git" / "config").write_text("local")
        names = list(files(self.root))
        self.assertEqual(names, ["README.md"])
        target = self.base / "public.zip"
        archive(self.root, names, target)
        with zipfile.ZipFile(target) as package:
            self.assertEqual(package.namelist(), ["qiguang-palace/README.md"])
        with self.assertRaises(FileExistsError):
            archive(self.root, names, target)
        with self.assertRaises(ValueError):
            archive(self.root, names, self.root / "local.zip")
