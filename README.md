# Logo Studio 3.0.1

用 Codex 为品牌设计 Logo，从几款黑白草图里选方向，定稿后拿到可编辑的 SVG 和多尺寸 PNG。擅长英文定制字标、实验字体和图形标志，也支持中文与双语组合。

![NOON 荧光黄字标，两个 O 连成一体，保留两个向右倾斜的字孔](./docs/showcase/noon.webp)

**NOON · 定制字标**　为正午开场的电子音乐派对设计。两个 O 共用轮廓，字孔朝同一侧倾斜，像两个人踩着同一拍起舞。

**BEAT / 错拍 · 图形标志**　同一个折角重复三次，错开的切口留出空拍。

**先看创意，再决定精修哪一款。** 可以只用 SVG 比较构字方式，也可以像上面的 NOON 一样，用 GPT 生图探索字形。

## 初选与深化

新设计默认先给一份可离线打开的 [选稿画廊](references/export.md#离线选稿)。每个编号包含独立图形、定制矢量字标、横版、上下版和主辅色。全局切换原色、纯黑、反白和四档小图标。常规 4–6 个独立方向，数量按简报调整。收藏后点反馈，复制短句给 AI，或下载 selection.json 供原稿核验，第二轮对照原稿与衍生稿，确认后再生成规范和数字应用交付包。

用随附 Node 在项目根目录运行以下示例。ORBIT 是虚构观测站，提供 12 套设计与 07a 深化稿。tests/orbit.mjs 保留 24 个单 SVG 的兼容测试。

```sh
node tests/orbit-identities.mjs orbit
node scripts/logo.mjs select orbit/01-orbit.json orbit/02-orbit.json orbit/03-orbit.json orbit/04-orbit.json --title ORBIT --out orbit/index.html
```

## HTML 展示与交付体验（Gallery Monograph）

`board`、`gallery`、`guide`、`pack`、`audit` 与 `compare` 六大离线 HTML 模块采用统一的「美术馆画册（Gallery Monograph）」视觉体系，零外部 CDN 与在线字体，双击 `file://` 即可完整运行并支持 `@media print` 白底 PDF 打印：

![提案展墙首屏](./docs/showcase/gallery-board-hero.webp)

**沉浸式提案展墙（`board` / `gallery` / `guide`）**　标志随画幅比例居中显示。提案页可用缩略图选稿，按 V 总览、C 对比，按左右键或在图上横滑切换。点标志或按 F 进入灯箱，支持浏览器全屏、缩放和 Esc 退出。

<p align="center">
  <img src="./docs/showcase/gallery-board-compare.webp" width="49%" alt="中英文多方案无框并排对比">
  <img src="./docs/showcase/gallery-pack-spread.webp" width="49%" alt="品牌交付门户暗房跨页与反白变体">
</p>

**无框并排对比与品牌交付门户（`board` / `pack`）**　进入对比时保留当前方案，可选 2–3 稿。提案页只导出单件原色文件。将选中的编号 SVG 交给 pack，解压后打开 index.html，可按颜色和尺寸下载文件，也可下载全部素材 ZIP。点击色带上的 HEX、RGB 或变量名分别复制。电脑、手机和互联网场景可切换资产与深浅模式，全部离线绘制。

<p align="center">
  <img src="./docs/showcase/gallery-audit.webp" width="49%" alt="光学尺度与细节检视报告">
  <img src="./docs/showcase/gallery-compare.webp" width="49%" alt="轮廓重合度与 RGB 差异热力图对照">
</p>

**光学尺度检视与轮廓差异对照（`audit` / `compare`）**　`audit` 在严格 CSP 下提供浅/深/灰底色切换、告警筛选与像素级放大检视；`compare` 提供大字 IoU 重合度指标、三联展墙对照与叠加透明度滑杆。

Codex 版新增与改写部分采用 [MIT + NO CLAUDE License（MITNC-1.0）](#来源与许可)，上游原作保留 MIT 许可。

## 安装到 Codex

复制到 Codex 对话中，安装并试画仓库自带的 [BEAT / 错拍](./assets/example-design.json) 图形标志。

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

## 第一次使用

安装后新开一个 Codex 对话。下面的例子取自 [NOON 品牌简报](./assets/example-brief.json)，只用 SVG，不消耗生图额度。换成自己的品牌时，保留准确的大小写，写清使用场景和想避开的元素。

```text
用 $logo-studio 为正午开场的独立电子音乐派对 NOON 设计英文标志。
主要用在演出海报上。画 3 款黑白 SVG，分别尝试两个 O 共用轮廓、
上下错位、像没干的入场手章一样留下重影。四个字母都要读得清。
避开太阳、唱片和均衡器图标。不要调用生图。
把三款排在一张按 A、B、C 编号的提案板上，推荐一款，等我选定再精修。
```

想同时看 GPT 和 SVG 的创意，可以单独使用下面这段提示。

```text
用 $logo-studio 为正午开场的电子音乐派对 NOON 设计英文标志，避开太阳和唱片图标。
首轮共 6 款。GPT 只生成一张四格黑白提案板，另画 2 款独立原创 SVG。
统一编号，等我选定再精修。只调用一次生图，失败也不要重试。
```

一张四格板可以用一次生图请求探索四个方向。实际用量由账号和工具决定。GPT 生成的文字可能拼错，选稿时请逐字核对。

### 选稿、精修和交付

假设你选中了 B，可以在同一对话中继续。

```text
选 B。保持两个 N 不变，只调整两个 O 的内孔，做一版略微放大、一版明显放大。
把原稿和两版修改稿放在一起，按 80 px 宽对比可读性。
```

确认后再要求交付。已有定稿时，也可以直接附上源文件，跳过提案。

```text
用我确认的版本定稿，保留原稿。把字形转成独立路径，检查透明背景和小尺寸下的间隙。
打包为 NOON.zip，包含原色、黑色和反白 SVG，以及长边 32、512、1024 px 的 PNG。
```

完整解压后，打开 `index.html` 预览和下载。每款标志各有一个编号目录，内含 `svg/` 和 `png/`。只有正方形视框会生成 `favicon.ico`。详见[交付包说明](./references/pack.md)。

## 运行条件与排查

| 遇到的情况 | 处理方式 |
| --- | --- |
| 找不到技能或版本不同 | 检查安装目录是否多套了一层同名文件夹，重新打开 Codex。界面显示 3.0，具体版本以 [SKILL.md](./SKILL.md) 的 `metadata.version` 为准。 |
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
