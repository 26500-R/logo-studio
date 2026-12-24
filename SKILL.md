---
name: logo-generator
license: "LicenseRef-MITNC-1.0 for Codex-specific contributions, MIT for upstream material. See LICENSE.txt."
description: "为品牌探索原创 Logo、英文定制字标、实验字体与中英组合，精修或重绘 SVG，制作可比较的创意提案、图标与品牌资产。Use for logo design, custom wordmarks, lettering, monograms, concept boards and vector handoff."
metadata:
  version: "3.0.1"
---

# Logo Generator 3.0 · Creative Studio

把力气放在第一眼。默认偏年轻、当代、有意外感，优先从真实动作、使用者与英文拼写里找到只能属于这个品牌的一笔。用用户的语言。用户明确的行业、风格、拼写、方案数和交付范围优先。

## 先决定做到哪一步

- **新设计、开放探索**　按 [创意研究与选稿](references/exploration.md) 做能看的视觉草图。给图优先，解释简短。常规 4–6 条，快看 3 条。方向之间改变核心造型和构图，别给保守商业风预留席位。只展示最值得选的方向，指出首选及风险。首轮结束就停在选方向，等用户反馈。此时不展开转曲、精描、成套配色、完整报告、品牌规范、批量导出或打包。
- **选中与深化**　“喜欢 B”只锁定方向，围绕 B 改动。记录保留、改变、不要再出现的细节。用户只要换色就保留路径。反馈笼统时先沿一个关键变量试两种有实质差异的幅度。全否时换创意来源。展示局部对照，再等用户定稿。按需使用 [项目记录](references/project.md)，只在当前项目延续偏好。
- **定稿、已有原稿、明确要求一次做完**　用户已选定、明确委托代选并做完，或单独要一个具体文件、修订、检查、转换、导出时，直接完成请求。保留源文件，交付相应范围。不要强制多轮确认或为了流程加做提案。
- **首轮用什么画**　开放探索优先让 GPT 发散造型，同时让 SVG 独立起稿，合在一起选。按 [混合探索](references/exploration.md#混合探索) 分配方向，方案总数不翻倍。沿用用户明确的模式和额度限制。只要 SVG、要求离线或不生图时直接画矢量。只要 GPT 提案板时只交该板。混合探索与生成式任务按 [内置生图](references/gpt-image.md) 执行，先复用符合本轮需求的已有稿。若只给参考图，先观察并区分保留项与可变项。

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
| 创意草图、展示 | [letter](references/lettering-tool.md) · [draw](references/geometry.md) · [board / gallery](references/export.md) |
| 扁平参考图的分层路径、热力图、取色 | [trace / compare / palette](references/vectorization.md) |
| 文字转曲、路径检查、保守清理 | [outline / inspect / clean](references/finish.md) |
| 静态检查、小图粘连与轮廓对比 | [check](references/export.md) · [audit](references/audit.md) |
| 组合、小尺寸、规范与交付 | [png / guide](references/export.md) · [pack](references/pack.md) |

完成后只给用户当前阶段要看的图、文件和关键取舍。明确哪些是构思、哪些已验证、哪些仍需复核。
