# 馆藏格式 · Catalogue format

[图录](../site/data/catalog.json) 使用 UTF-8，顶层为一个非空的 `items` 数组，每个对象对应一款已上架服装。例如下面的「白翼晚祷」。

The UTF-8 catalogue contains one non-empty `items` array. Each entry represents a single published look.

```json
{
  "id": "d-207070-3",
  "group": "g-207070",
  "name": {
    "zh": "怨仇",
    "en": "Implacable"
  },
  "collection": {
    "zh": "皇家",
    "en": "Royal Navy"
  },
  "color": "#8da4ea",
  "tags": [
    "207070",
    "UR",
    "怨仇",
    "Implacable",
    "インプラカブル",
    "初始",
    "base"
  ],
  "edition": "shadow",
  "style": {
    "zh": "白翼晚祷",
    "en": "White Wing Vespers"
  },
  "cover": "art/70/d-207070-3-cover.webp",
  "views": "art/70/d-207070-3-views.webp",
  "parts": "art/70/d-207070-3-parts.webp"
}
```

| 字段 | 约定 |
| --- | --- |
| `id` | 唯一的款式标识，收藏和评分按此字段保存 |
| `group` | 同组可在详情里切换款式。与 id 一样只用小写字母、数字和分隔用的短横线 |
| `name`、`style`、`collection` | 角色及服装名、款名和阵营。分别提供 zh 和 en 文本 |
| `edition` | original 对应原画橱窗，shadow 对应绮影换装，couture 对应高定 |
| `color`、`tags` | 六位十六进制卡片色值和检索用字符串数组 |
| `cover`、`views`、`parts` | 相对于 site 目录的封面、三视图和组件图路径。没有组件时填写 null |

所有图片放在 `site/art/` 中，采用静态 WebP。文件名和子目录以英文字母或数字开头，可含点、下划线和短横线。不收录未引用文件、隐藏文件、链接、动画或图像元数据。

从项目根目录运行 `python3 -B scripts/validate_catalog.py`。检查图片内容、分发权和导出范围，再更新仓库说明与界面截图。只在图录中移除条目不会清除已经公开的历史版本。

Keep IDs stable and unique. The group links related variants. Provide Chinese and English labels, a six-digit hex colour and search tags. Each look needs a cover and a three-view sheet. Set parts to null when no component sheet exists. Only referenced static WebP files under `site/art/` are accepted. Remove metadata and check rights before publication. Run `python3 -B scripts/validate_catalog.py` from the project root.
