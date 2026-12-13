# Venus Atelier · 绮光宫

**[Explore the live gallery →](https://cangtian01.github.io/qiguang-palace/?lang=en)**　·　**[Download latest ZIP ↓](https://github.com/cangtian01/qiguang-palace/releases/latest/download/qiguang-palace.zip)**

[简体中文](https://cangtian01.github.io/qiguang-palace/?lang=zh-Hans) · [繁體中文](https://cangtian01.github.io/qiguang-palace/?lang=zh-Hant) · [日本語](https://cangtian01.github.io/qiguang-palace/?lang=ja)

You’re welcome to visit my homepage at [cangtian.ai](https://cangtian.ai/) and try my other apps.

[简体中文 README](README.md) · [Catalogue format](docs/catalog.md) · [Notices](NOTICE.md)

Browse **3,986 published outfits** in 2,505 groups, covering 2,522 reference IDs. Compare cuts and inspect each look from the front, side and back. The interactive Venus scene has a still image fallback.

[![Venus Atelier and the published collection](docs/preview.jpg)](https://cangtian01.github.io/qiguang-palace/?lang=en)

## Collection · 13 December 2026

| Section | Three-view sheets | Also have components |
| --- | ---: | ---: |
| Originals | 426 | 426 |
| Redesigns | 2,883 | 460 |
| Couture | 677 | 677 |
| **Total** | **3,986** | **1,563** |

The 2,423 earlier designs have three views only. All available sheets and covers are included as web-sized WebP files. This unofficial fashion gallery includes AI-assisted work and interpretations of details hidden in the reference art.

## Preview locally

Download and extract the [latest ZIP](https://github.com/cangtian01/qiguang-palace/releases/latest/download/qiguang-palace.zip), then open the `qiguang-palace` directory.

Run the following in the project directory with Python 3.9 or newer. No packages, accounts or API credentials are required.

```sh
python3 serve.py
```

Open [the local gallery](http://127.0.0.1:8000/). If the port is busy, use `python3 serve.py --port 0` and open the printed URL. Press Ctrl+C to quit. Use HTTP so that the browser can load JavaScript modules and the catalogue.

Select **English** from the globe menu. Search for *Implacable* or *207070*, filter by faction and open a look. Use the style menu to compare related outfits. Click a sheet to enlarge it. Use the arrow keys to move between looks and Esc to close. Favourites, ratings and language are stored in this browser only. Click the current star rating to clear it.

The interface supports Simplified Chinese, Traditional Chinese, English and Japanese. Search across all four languages. Some names are editorial translations.

## Try Qiheng

By default the studio displays 460 locally bundled redesigns with component sheets. It accepts no uploads and makes no AI calls in the static version.

**Optional local generation may incur charges.** Supply `QIGUANG_API_KEY` through a local secret manager, in the process environment only. Never put credentials in the repository or web client. Use `QIGUANG_IMAGE_MODEL` to override the default image model in [serve.py](serve.py).

```sh
python3 serve.py --studio
```

Choose a PNG, JPEG or WebP garment reference up to 6 MiB that you have permission to use. Remove personal details and image metadata first. The server checks for common metadata markers but cannot assess the contents of the picture.

After explicit consent, the server sends the original image to the [OpenAI image edit endpoint](https://developers.openai.com/api/reference/resources/images/methods/edit/) to generate a three-view sheet. It then sends that sheet for a matching component breakdown. Both requests may be billed even if the window closes. There are no automatic retries. Save the first sheet if the second call fails. Download results before closing. The local preview server does not save inputs, outputs or request logs. The upstream service has its own data policies.

Keep this single-user server on loopback. Do not expose it through a proxy or tunnel. The project contains no account system, live ratings, analytics, admin console or mini program.

## Customise and publish

[names.json](site/names.json) stores Traditional Chinese, Japanese and optional English labels. Look up titles by the first search tag (reference ID), styles by Simplified Chinese name and factions by English name.

Replace `site/data/catalog.json` and `site/art/` following the [catalogue guide](docs/catalog.md). Review all rights, metadata, staged files and Git history before publishing. The checks detect some credential patterns and unexpected files. They cannot guarantee privacy or licensing.

```sh
python3 -B scripts/validate_catalog.py
python3 -B -m unittest discover -s tests
python3 -B scripts/release.py
python3 -B scripts/release.py --zip ../qiguang-palace.zip
```

Choose a new archive path outside the repository. Review new files before changing the allowlist. The ZIP excludes Git history.

The download link tracks the release marked Latest on GitHub. Attach `qiguang-palace.zip` before publishing for immediate availability. If you attach `qiguang-palace-<tag>.zip`, the [download workflow](.github/workflows/download.yml) checks its SHA-256 digest and adds a copy under the stable name after publication. The original stays available.

Serve the contents of `site/` at a domain root or project subpath. For GitHub Pages, select **Settings → Pages → GitHub Actions**, then manually run **Actions → Preview on GitHub Pages**. Only the static site is deployed. No model credentials are needed. See [GitHub Pages documentation](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) and [the manual workflow](.github/workflows/pages.yml).
