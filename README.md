# Logo Studio 3.0.1

用 Codex 设计标志。先比较几套完整方案，选中一套再改细节，定稿后导出 SVG 和多尺寸 PNG。支持英文定制字标、中文与双语组合。

![NOON 离线选稿画廊截图，四套标志分别采用连体双 O、错层切角、双线回声和波浪斜体，已收藏左上角的 01](./docs/showcase/noon-selection.webp)

## NOON · 从四套初稿到定稿

[NOON](./assets/example-brief.json) 是正午开场的独立电子音乐派对。四个字母里，最容易看错的是中间两个 O。怎样让它们像两个人踩着同一拍，又能一眼数出两个？

### 1. 先看四个方向

[安装后](#安装到-codex)新开一个 Codex 对话，复制这段提示。文中是页面截图，选稿请打开生成的离线 HTML。

```text
用 $logo-studio 为 NOON 设计四套标志。
这是正午开场的独立电子音乐派对，
想让白天也有夜场的失重感。
试试双人同步、影子错位、手章重印和低频下沉。
保留大写，两个 O 要能分辨。
避开太阳、唱片和均衡器图标。
只画 SVG，先给离线画廊，等我选方向。
```

每个编号都有图形、专属字标、横版、上下版和主辅色。在[选稿画廊](./references/export.md#离线选稿)里切到同一项，比较去色后的轮廓，或看 16、24、32、48 px 图标。

### 2. 只改双 O 的字孔

示例选了 **01「同拍」**。两个 O 共用外轮廓，斜字孔呼应左侧图形。点心形收藏，再点「反馈」，把复制的文字发回原对话。

```text
NOON 保留 01。以 01 为主方向，再生成 1 稿。
保持两个 N 和双 O 的外轮廓不变，
把两个斜字孔明显放大。
```

![反白字标对照，左侧 01 字孔较窄，右侧 01a 放大两个斜字孔，保留两端的 N](./docs/showcase/noon-refinement.webp)

左边是原稿 **01**，右边是 **01a**。缩小看，右边的两个字孔更容易分辨。换对话继续时，可附上画廊下载的 `selection.json` 和原稿，核对版本。

### 3. 确认 01a，再交付

```text
用 01a 定稿，保留原稿。
给我品牌规范和 NOON.zip。
检查手机桌面、通知和启动页上的图形。
导出原色、纯黑、反白 SVG 和透明 PNG，
PNG 长边用 16、24、32、48、128、512、1024 px。
```

![01a 的蓝色双斜形用于手机桌面图标、通知、启动页、应用首页和移动网页](./docs/showcase/noon-mobile.webp)

用 `guide` 查看色彩和安全留白。完整解压 `pack` 生成的 `NOON.zip`，打开 `index.html`，可切换资产与颜色，按尺寸下载单件或取走全部素材。

![NOON 01a 交付页截图，横版标志下方可选择图形、字标、上下版和小图标，以及下载颜色与尺寸](./docs/showcase/noon-delivery.webp)

每款资产的编号目录内有 `svg/` 和 `png/`。只有正方形视框会生成 `favicon.ico`。已有定稿也可直接附源文件，跳过初选。详见[交付包说明](./references/pack.md)。

Codex 版新增与改写部分采用 [MIT + NO CLAUDE License（MITNC-1.0）](#来源与许可)，上游原作保留 MIT 许可。

## 安装到 Codex

复制到 Codex 对话中，用仓库自带的[测试文件](./assets/example-design.json)检查安装。

```text
请安装 https://github.com/26500-R/logo-studio 到用户级技能目录。
如已安装 logo-generator 或同名旧版，先完整备份到技能目录之外，保留我的项目文件，避免重复注册。
只用 Codex 自带的环境，不使用 uv，不额外安装依赖，不调用生图。
在新的临时项目目录用 scripts/logo.mjs 的 draw 命令读取技能内的
assets/example-design.json，生成 beat.svg。用 check 检查，再用 png
按长边 512 px 导出到 exports。告诉我安装路径、版本、测试结果和预览图位置。
```

打开 `exports/beat-512.png`，应能看到三个蓝紫色折角。手动安装时，把整个仓库文件夹放入用户级技能目录，确认路径以 `logo-studio/SKILL.md` 结尾。

旧版项目仍使用 `logo-generator/3` 数据格式，已有项目文件无需更名或转换。

## 其他命令

需要单稿放大或并排提案时用 `board`，逐稿下载用 `gallery`。检查小尺寸粘连用 `audit`，比较两版图形的轮廓与色差用 `compare`。详见[命令与导出](./references/export.md)。

## 运行条件与排查

| 遇到的情况 | 处理方式 |
| --- | --- |
| 找不到技能或版本不同 | 检查安装目录是否多套了一层同名文件夹，重新打开 Codex。具体版本以 [SKILL.md](./SKILL.md) 的 `metadata.version` 为准。 |
| GPT 生图不可用 | 需要当前账号和会话提供内置图像工具。仓库不含模型、密钥或额度，可以只用 SVG。 |
| SVG 检查或导出失败 | 按[运行环境与导出说明](./references/export.md)定位 Codex 随附的 Node。检查与渲染需要 `sax`、`sharp`，打包用到 `jszip`，部分图形操作用到 `@napi-rs/canvas`。缺少模块时可先保留手绘 SVG。 |
| 导入已有 SVG | 工具只接受自包含的静态 SVG 子集。保留原稿，另存去除外链、位图、脚本和滤镜等内容的副本。PNG 沿用源稿背景，白底不会自动变透明。 |
| 想在其他 Agent 中使用 | 先确认能读取 `SKILL.md`、操作本地文件并运行所需脚本。图像工具和运行环境因平台而异，完整功能以实测为准。 |

[小尺寸检查](./references/audit.md)能辅助发现笔画粘连等问题。字形是否易读仍需目视复核，自动检查也不能判断商标相似性。

## 来源与许可

本版基于 [op7418（郭浩）的 logo-generator-skill](https://github.com/op7418/logo-generator-skill/tree/bf4e9ac4d4428bda261afcfe981871ceb92d94e6) 改编。两种许可分别适用于不同部分。

- **Codex 版新增与改写部分**采用 [MIT + NO CLAUDE License（MITNC-1.0）](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE)，标识为 `LicenseRef-MITNC-1.0`。这是带有限制的源码可见许可。第 2 条排除 Anthropic, PBC 及其定义范围内的关联方、代表和系统。根据第 2(c) 条，独立用户可以为自身与 Anthropic 无关的目的选择工具或服务，这不会赋予 Anthropic 或其关联方保留、训练、评估或以其他方式使用本作品的权利。
- **上游原有内容**保留 op7418 及贡献者的 MIT 许可。该许可不覆盖本版新增的独立贡献。

转发或改编时，请随附完整的 [LICENSE.txt](./LICENSE.txt)，保留版权、署名、许可标识和两份许可声明。具体适用范围及再分发条件以该文件为准。
