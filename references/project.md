# 首轮提案与后续反馈

仅在需要分析名称、比较多轮或保存进度时记录项目。一次性简单请求可以直接手画。命令用 [Codex 随附 Node](export.md)。按需运行其中一行。每次另存当前项目的新文件，用户资料不进入技能目录。

```sh
node "<skill>/scripts/logo.mjs" method list
node "<skill>/scripts/logo.mjs" method repeat,view,body
node "<skill>/scripts/logo.mjs" explore brief.json --out brand.json
node "<skill>/scripts/logo.mjs" project brand.json decision.json --out brand-v2.json
```

从 [示例 brief](../assets/example-brief.json) 取结构。name 与 brief 是原始名称和已知背景。kind 取 wordmark、bilingual、symbol。cues 填本项目特有的工具、身体反应、词义、场地等观察句。count 取 1–24，默认 6。keep 和 avoid 为限制。方法编号从 method list 选，methods 按顺序优先，exclude 排除。结果含重复字位置（从 1 开始）、相邻组合、内孔、断点、易误读提示、分路候选与 prompts。启发式生成只做准备，不会发出请求，不代表已完成视觉草图。检查语言、具体性和限制，重写与项目不相符的内容。

路线 A–X 为项目内部代号。在项目记录里固定 A ↔ 01、B ↔ 02 等文件映射，勿按后续排序重新编号。画廊的 logo-selection/1 JSON 传给 select --feedback，不能直接当作 project 的 decision.json。确定首轮方向时，可在项目副本中把 routes 对应项的 title、cue、draw、risk 和 prompt 改为实际构思。每个文件夹只放一个项目，使用 01-name.svg 等相对路径。保留上轮快照，后续根据用户点名的版本或最新的有效版本读取。修改原文记在 note，当前决定优先，keep 与 avoid 为这一轮有效限制。不要把某轮否决自动推广到其他项目。

混合首轮按展示顺序给每个方向一个稳定编号。在 note 中标出各格和文件的对应关系，例如“独立 SVG 为 A 和 B，GPT 原板按阅读顺序 C–F”。同一张板在 files 中记一次。若仅复用上轮图片，本轮 imageCalls 为 0，方向数与调用数分开记录。

decision.json 示例

```json
{"action":"select","id":"B","note":"保留 B 的字形，换掉偏甜的颜色","keep":["B 的轮廓和字距"],"avoid":["粉紫配色"],"files":["concept-B.svg"],"imageCalls":0}
```

| action | 何时记录 |
| --- | --- |
| present | 探索阶段已给出草图，files 记录提案板及相对文件名。此时停在选稿。 |
| select | 用户选择 A–X 之一，锁定 active。换方向要重新 select。 |
| refine | 仅改 active。保留认可部分，深化后等定稿。 |
| approve | 明确定稿或用户授权直接完成。可直接指定 id。修改前应保留选择依据。 |
| deliver | 已确认方向的实际交付文件。 |
| restart | 本轮全否，用 note 标记原因，可带新 cues。旧路线保留到 rejected，另选没用过的方法。方法用尽后重新写一份 brief，保留历史档案。 |

历史记录含版本、上轮版本号、实际文件清单和反馈。imageCalls 只填本轮实际图像工具调用数，含失败次数，未调用填 0。生成时用 prompt 存实发文本，避免写入密钥和无关个人信息。代码不推断费用、不自动存图、不向外发送任何信息。状态只帮助恢复上下文，不能取代对话里的真实授权。
