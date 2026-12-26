---
name: logo-studio
license: "LicenseRef-MITNC-1.0 for Codex-specific contributions, MIT for upstream material. See LICENSE."
description: "为品牌探索原创 Logo、英文定制字标、实验字体与中英组合，精修或重绘 SVG，制作可比较的创意提案、图标与品牌资产。Use for logo design, custom wordmarks, lettering, monograms, concept boards and vector handoff."
metadata:
  version: "3.0.1"
---

# Logo Studio

把力气放在第一眼。默认偏年轻、当代、有意外感，优先从真实动作、使用者与英文拼写里找到只能属于这个品牌的一笔。用用户的语言。用户明确的行业、风格、拼写、方案数和交付范围优先。

**输出语言**　生成 `select`、`board`、`gallery`、`guide`、`pack`、`audit` 或 `compare` 时，按用户指定的展示语言传 `--lang zh` 或 `--lang en`。未指定时跟随对话，中文用 `zh`，英文及其他语言用 `en`。不要从品牌拼写推断。新写的方案名、SVG 标题和说明与展示语言一致，保留用户原文及已有源稿。各轮沿用同一设置，用户另有要求时调整。仅在需要跟随查看者浏览器时使用 `--lang auto`。详见[离线语言设置](references/export.md#界面语言)。

**图文组合必检**　初稿展示前、每次深化后和交付前，逐案[复核图文组合的视觉高度](references/exploration.md#图文组合的视觉高度)。横版默认让图形看起来与字标等高或略高，重心对齐，避免字标压过图形。上下版单独校正比例与留白。用户指定的主次关系优先。仅委托图形或字标时无需补做组合。

## 先决定做到哪一步

- **新设计、多方向初稿**　按 [创意研究与选稿](references/exploration.md) 独立起稿，按简报和指定数量筛选。未指定时常规 4–6 稿、快看 3 稿。逐对检查母题、剪影、构图和负形。仅换色、字重、方向、图标与字标拆合的算同一稿。首轮每个编号是一整套视觉方向。逐案画图形与专属矢量字标，以二者独立构造横版和上下版，确定实际主辅色与小图标。按 [整套方案](references/exploration.md#整套方案) 逐案验证并保存编号 JSON 和 SVG，默认用 [select](references/export.md#离线选稿) 生成一份可双击的 HTML，先给画廊链接，保留原稿供下一轮读取。逐案对照原图，在 16、24、32、48 px 实看彩色、纯黑和深底反白。简化后须保留关键切口、内孔和笔画节奏，若退化成普通轮廓就重画小图原件并复核交付文件。看过桌面和手机首屏再交给用户选择。首轮不附规范、完整样机或资产包。
- **入围与深化**　优先读用户粘贴的自然语言反馈。按当前项目、品牌、上次发出的画廊和轮次定位文件，读 HTML 内 id="sources" 的清单，逐一核对编号（保留前导零及字母）、清单及 sources 下全部资产的相对文件名和本地原稿 SHA-256。不同轮次同名同号且上下文无法区分时，请用户指明轮次或附上画廊下载的 selection.json，不猜最新文件，不要求编辑 JSON。原件不符先找回对应版本。收藏不代表定稿，不擅自决定主方向或数量。保留入围清单和全部原件，新编号继承未改的字标、组合和色板，重建受影响的资产。围绕选中的母题分别试字腔、图形比例、组合或颜色，按反馈只改指定部分。未指定幅度可先试两档，全否时另起方向。有下载的 selection.json 时用 select --feedback selection.json 自动校验，否则核对后直接用 select 将原稿与带后缀的新稿并排，复核小尺寸。仅按需预览局部数字场景，等用户确认。按需保存 [项目记录](references/project.md)。
- **定稿、已有原稿、明确要求一次做完**　用户明确定稿、明确委托代选并做完，或单独要一个具体文件、修订、检查、转换、导出时，直接完成请求。保留源文件，交付相应范围。完整交付用 guide 和 pack 生成规范、数字样机与文件包。不要强制多轮确认或为了流程加做提案。
- **首轮用什么画**　默认用 SVG 画整套方案。明确只要图标、字标或已有单文件时按请求缩减范围。用户指定混合媒介时分别起稿。按 [混合探索](references/exploration.md#混合探索) 分配方向，方案总数不翻倍。沿用用户明确的模式和额度限制。只要 SVG、要求离线或不生图时直接画矢量。只要 GPT 提案板时只交该板。混合探索与生成式任务按 [内置生图](references/gpt-image.md) 执行，先复用符合本轮需求的已有稿。若只给参考图，先观察并区分保留项与可变项。

## 设计方法

1. 先读项目里已有的品牌资料，核对名称、大小写、使用位置和明显禁忌。只追问会改变作品的缺口。不要擅自发明英文名、口号或品牌历史。
2. 英文名优先读 [定制字标](references/wordmark.md)。看完整拼写，再找字对、字腔、重复、重音、错读点。常规形与实验形都要有明确动作。中文、双语或纯图形按同页相应分支。先想能被画出的形状，再决定调色。克制也可以有个性。
3. 选几个相关的研究方法，不把某位设计师或热门字体当成出图配方。避免默认套用山水圆章、抽象小人、轨道首字母、科技渐变、金色衬线。荧光、星芒、液态、故障同样需要创意理由。做原创新构图，别复刻案例的标志。
4. 能直接手绘就按 [SVG 构图](references/design-patterns.md) 画独立路径。几何布尔和重复阵列用 [参数制图](references/geometry.md)。全大写快速试形可用 [三个原创拉丁字形骨架](references/lettering-tool.md)，须针对本词重画关键部位。避免把三个预设当三条创意。
5. 先渲染看图，遮住设计说明检查轮廓，逐字核对。用黑白对照、实际使用宽度与脱离场景后的效果判断取舍。保留刻意的异形孔洞、毛边、偏心和笔迹。指出最易被误读的地方。自动指标不能判断审美、真实记忆率或外部商标相似性。

## 按需执行

在项目内用 [Codex 随附 Node](references/export.md) 执行 `<skill>/scripts/logo.mjs`。无安装步骤。不要在技能目录写项目文件。只读取当前任务需要的文档和卡片。

| 任务 | 命令及用法 |
| --- | --- |
| 研究卡、构思提示、版本、反馈 | [method / explore / project](references/project.md) |
| 创意草图、展示 | [letter](references/lettering-tool.md) · [draw](references/geometry.md) · [select / board / gallery](references/export.md) |
| 扁平参考图的分层路径、热力图、取色 | [trace / compare / palette](references/vectorization.md) |
| 文字转曲、路径检查、保守清理 | [outline / inspect / clean](references/finish.md) |
| 静态检查、小图粘连与轮廓对比 | [check](references/export.md) · [audit](references/audit.md) |
| 组合、小尺寸、规范与交付 | [png / guide](references/export.md) · [pack](references/pack.md) |

完成后只给用户当前阶段要看的图、文件和关键取舍。明确哪些是构思、哪些已验证、哪些仍需复核。
