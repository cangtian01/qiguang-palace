# 绮光宫 · Venus Atelier

**[在线体验绮光宫 →](https://cangtian01.github.io/qiguang-palace/)**　·　**[下载最新版 ZIP ↓](https://github.com/cangtian01/qiguang-palace/releases/latest/download/qiguang-palace.zip)**

[繁體中文](https://cangtian01.github.io/qiguang-palace/?lang=zh-Hant) · [English](https://cangtian01.github.io/qiguang-palace/?lang=en) · [日本語](https://cangtian01.github.io/qiguang-palace/?lang=ja)

欢迎来我的主页 [cangtian.ai](https://cangtian.ai/) 玩玩，逛逛绮光宫之外的其他应用。

[English README](README.en.md) · [图录格式](docs/catalog.md) · [素材与许可](NOTICE.md)

按角色、服装名或阵营浏览绮光宫的 **3,986 款已上架服装**。打开一件服装，查看正、侧、背三视图，通过款式菜单对照同组的不同剪裁。

[![绮光宫首页与馆藏](docs/preview.jpg)](https://cangtian01.github.io/qiguang-palace/)

## 馆藏 · 2026 年 12 月 13 日

| 分类 | 三视图 | 另有组件图 |
| --- | ---: | ---: |
| 原画橱窗 | 426 | 426 |
| 绮影换装 | 2,883 | 460 |
| 高定 | 677 | 677 |
| **合计** | **3,986** | **1,563** |

这些成品对应 2,522 个原画编号，按关联款归为 2,505 组。2,423 款早期作品仅有三视图。馆藏使用网页展示尺寸的 WebP 图片，随仓库提供封面及现有展图。本站为非官方服装设计图鉴，展图包含 AI 辅助创作和对不可见细节的设计推演。

## 在本机打开

下载并解压[最新版 ZIP](https://github.com/cangtian01/qiguang-palace/releases/latest/download/qiguang-palace.zip)，进入 `qiguang-palace` 目录。

在项目根目录运行以下命令。需要 Python 3.9 或更新版本，无需安装第三方包、注册或填写密钥。

```sh
python3 serve.py
```

打开 [本地绮光宫](http://127.0.0.1:8000/)。端口占用时可运行 `python3 serve.py --port 0`，使用终端显示的地址。按 `Ctrl+C` 退出。请通过 HTTP 打开页面，让浏览器能够加载模块和图录。

- 试试搜索“怨仇”或“伊404”，也可以按阵营和款式筛选。点击服装即可左右翻页，按 Esc 返回。
- 切换「原画橱窗」「绮影换装」「高定」，点击三视图或组件图可放大，图片支持单独下载。
- 收藏和评分按套装记录。再次点击相同星数可清除评分。语言偏好、收藏和评分只保存在当前浏览器的本地存储，清除该站点数据可重置。
- 界面支持简体中文、繁体中文、英语和日语。可用多种语言搜索角色、服装与款名。部分名称为本项目译名。

## 绮衡试用

<img src="docs/studio.png" alt="绮影换装双图示例" width="320">

默认试用和静态部署可在 460 款绮影换装中选择作品，同时预览三视图和组件图。预览没有文件上传入口，不调用模型。

**可选的本地生图会产生外部请求，可能计费。** 请通过本机的密钥管理工具向进程提供 `QIGUANG_API_KEY`，不要写入源码、网页、截图、仓库或命令行参数。服务只读取进程环境，不加载配置文件。可用 `QIGUANG_IMAGE_MODEL` 指定兼容的图片模型，默认值见 [serve.py](serve.py)。

```sh
python3 serve.py --studio
```

1. 在本机试用窗口选择一张有使用权的服装参考图。支持 PNG、JPEG、WebP，最大 6 MiB。请先去除个人信息和照片元数据。服务会拒绝带常见元数据标记的文件，无法判断画面里是否有隐私。
2. 勾选同意并点击生成后，本地服务将原图发送至 [OpenAI 图片编辑接口](https://developers.openai.com/api/reference/resources/images/methods/edit/)，再用生成的三视图请求同款组件图。两次请求依次执行，不自动重试。
3. 结果请及时下载。组件图失败时仍可保存已返回的三视图。本地服务不将参考图或结果写入文件，不保存请求日志。关闭窗口会清除页面预览，已经发出的请求仍可能计费。上游对数据的处理遵循所用服务的规则。

本地服务仅监听 IPv4 回环地址，适合单机预览。请勿通过反向代理、隧道或公网端口共享带有个人密钥的试用服务。

## 维护馆藏

繁中、日文及部分英文译名在 [names.json](site/names.json) 中维护。依次填写繁中名、日文名和可选的英文名。作品名以首个检索标签中的原画编号索引，款名以简体名索引，阵营以英文名索引。

按[图录格式](docs/catalog.md)编辑 `site/data/catalog.json` 并将已获授权的图片放入 `site/art/`。站点不需要数据库。发布前检查图片内容、分发权、元数据、提交记录和变更清单，再运行以下命令。

```sh
python3 -B scripts/validate_catalog.py
python3 -B -m unittest discover -s tests
python3 -B scripts/release.py
python3 -B scripts/release.py --zip ../qiguang-palace.zip
```

检查器验证图录、站点文件清单和常见凭据特征。它不能识别所有敏感信息或确认授权。新增项目文件后请先人工审阅，再更新 [发布清单](scripts/release.py)。打包只接受仓库外尚不存在的 ZIP 路径，不收录 Git 历史。

首页的下载链接始终取自 GitHub 标为 Latest 的正式版。可在发布前直接附上 `qiguang-palace.zip`。若附件名为 `qiguang-palace-<标签>.zip`，[下载工作流](.github/workflows/download.yml) 会在正式版发布后校验 SHA-256，添加固定文件名的副本并保留原包。

## 发布静态演示

可将 `site/` 的内容部署到静态服务器的根目录或项目子路径。站点自带 Three.js 和图片，无需构建。

仓库内附[手动发布工作流](.github/workflows/pages.yml)。将独立项目放入自己的 GitHub 仓库后，在 **Settings → Pages** 选择 **GitHub Actions**，再到 **Actions → Preview on GitHub Pages** 手动运行。工作流执行检查和离线测试，只上传 `site/`。它不需要模型密钥，普通推送不会触发发布。配置说明见 [GitHub Pages 文档](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)。

首页的金星可以拖动旋转，缺少 WebGL 时显示静态图。此版本独立运行，未接入用户账户、评论、统计、共享评分、管理后台或小程序。项目自有代码与素材的授权范围见 [NOTICE.md](NOTICE.md)。
