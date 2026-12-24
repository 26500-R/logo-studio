# 在 Codex 中检查与导出

## 定位运行环境

使用 Codex 随附的 Node 和内置模块 `sax`、`sharp`。打包按需使用 `jszip`，布尔运算按需使用 `@napi-rs/canvas`。不安装第三方依赖。从本次项目执行，命令中的 `<skill>` 替换为当前 SKILL.md 所在目录。Windows 桌面版的 PowerShell 示例：

```powershell
$homeRuntime = Join-Path $HOME '.cache/codex-runtimes/codex-primary-runtime'
$pointer = Join-Path $homeRuntime 'selected-framework'
if (Test-Path -LiteralPath $pointer) { $homeRuntime = (Get-Content -LiteralPath $pointer -Raw).Trim() }
$node = Join-Path $homeRuntime 'dependencies/node/bin/node.exe'
$tool = Join-Path '<skill>' 'scripts/logo.mjs'
& $node $tool check .\mark.svg
& $node $tool png .\mark.svg --sizes 16,32,512,1024 --out .\exports
& $node $tool board .\A.svg .\B.svg --title "NOON" --out concepts.html
```

macOS 或 Linux 可尝试 `~/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin/node`。若环境提供了单独的运行时位置，以实际路径为准。无需网络、API 密钥、包管理器或 Python。若此环境缺少这些模块，继续手写 SVG，用已有的本地渲染工具核对，明确未完成的导出。

## 输入和输出

- `check` 检查 UTF-8 XML、SVG 命名空间、视框、重复 ID、丢失的本地引用、空白渲染和边缘。输出四个数为按长边 256 px 渲染时，左、上、右、下的透明边距。碰边仅提示，不自动修改。检查不覆盖所有 SVG 语法，需目视确认。
- 工具接受静态矢量子集。使用几何图元、路径、分组、渐变、局部引用、裁切或蒙版。支持 `text`，其显示取决于本地字体。指定 `fill`、`stroke` 等表现属性。外链、位图、样式表、内联 style、脚本、动画、滤镜及 DTD 不适用。对不兼容的稿件保留原件，按需求另存简化版本。
- `png` 为每个输入按长边像素输出 `文件名-尺寸.png`，短边随 viewBox 等比取整。默认 1024，可选 1 至 4096。背景和透明度沿用源图，源图有底板时要先单独绘制透明版。为保护已有成稿，换目录或换版本名再导出。

## 展示与交付

```sh
node "<skill>/scripts/logo.mjs" board A.svg B.svg C.svg --out board.png --mono
node "<skill>/scripts/logo.mjs" board A.svg B.svg C.svg --out board.html --title NOON
node "<skill>/scripts/logo.mjs" gallery A.svg B.svg --title NOON --out preview.html
node "<skill>/scripts/logo.mjs" guide word.svg symbol.svg --title NOON --out guide.html
node "<skill>/scripts/logo.mjs" guide word.svg symbol.svg --title NOON --out guide.pdf
node "<skill>/scripts/logo.mjs" audit word.svg --sizes 80,120,240 --out check.html
```

- `board` 1–24 份独立文件按输入顺序编号。PNG 是对比图。HTML 单页只读，折叠说明、轮廓对照和试读。用 title 放短标题，desc 写清可见变化和最可能的误读。使用 --title 指定品牌名或中性标题，首屏不放推荐结论。源稿统一留白，先看图再解释。深浅底随图形亮度自动选择，混色图需目视复核。--mono 以单色为第一屏。
- `gallery` 按需附每款 SVG 和预览 PNG 下载，原 SVG 字节不变。可用 --motion 在页尾给首款加一幅可选动态背景，需 WebGL 支持。静态预览不依赖 WebGL。绘制、尺寸检查和成稿不得依赖动态效果。
- `guide` 可生成轻量使用页或 PDF 速查，每个标志使用一个页面。分别展示名称、说明、长宽、留白建议、用色样本及测试尺度等。PDF 使用内置画布，包含渲染预览，源稿另交 SVG。HTML 用于对比。说明限制在一个短句。PDF 不是可编辑的设计源稿。完整手册另按用户提供的标准补充。无可用 PDF 运行能力就提供可打印 HTML。
- `board` 与 `guide` 的缩放预览用于初选，精确测试用 audit。在 100% 缩放下复查。HTML 离线浏览，不引入第三方脚本。使用 `@napi-rs/canvas` 的命令均从 Codex 随附 Node 解析模块。

## 响应式制作

用户需要时，先确立一到两个不能丢的识别点，然后分别绘制全名、紧凑组合、单字或独立小图。横版看 240、120、80 px，正方形看 48、32、24、16 px。小图用较大的内孔、减少切口、增加关键间距、校正边缘留白。复杂手写必要时取一个专属字对或一笔，保留原字形的力度。每个版单独试读，按实际媒介建议最小宽度，不按图形数机械给分。

按使用位置以不同文件名标注，方形视框才自动输出 ICO。按需用 [颜色和差异](vectorization.md) 验证，按 [交付说明](pack.md) 生成 ZIP。色值、透明稿、反白稿、品牌规范分别说明。
