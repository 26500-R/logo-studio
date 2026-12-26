# 内置 GPT 生图与参考图

开放探索按 [混合探索](exploration.md#混合探索) 先分配构图。需要新的 GPT 概念稿、位图变体或生成式改稿时，遵守当前会话内置 image_gen 的工具说明并实际调用。首轮混合探索默认只请求一张多格板，提示词只包含分给 GPT 的方向。已有可沿用的提案、仅需 SVG、项目整理、转曲、导出或本地探索时不调用。不得安装包、查找密钥或请求其他图像服务。

- **创意单稿**　把 [研究卡](project.md) 的 prompt 发展为当前品牌的明确画法。描述可见动作、受力位置、比例、拼写与不能变的特征。透明单标要求真实透明背景；构思板采用不透明中性底。不得以工作室名、当红品牌或“高级现代”代替设计指令。
- **图文组合**　提示词注明横版中图形的视觉高度与字标相当或略高，重心对齐。出图后按[图文组合的视觉高度](exploration.md#图文组合的视觉高度)逐格复核，转绘时再看一次。
- **一张提案板**　适用于用户接受单张多格构图的早期筛选。一次请求一个作品，写清网格、每个格子的独立想法、等视觉重量、无编号和无多余文字。板内可能混图或拼错，先核验，再由展示层标号。若用户要多张独立图片，逐张调用并记录实际次数。额度取决于当前工具，不能保证一次成功或固定价格。
- **参考与局部改图**　先观察用户提供的参考，区分希望保留的目标与仅作情绪借鉴的来源。当地文件路径的图片先用 view_image 看清；已有矢量稿需要图片参考时先按需导出 PNG。按工具说明用正确图片引用，先锁定拼写、姿态和不动的部件，再只改要求的位置。不要为了“像某家工作室”直接复用其标志。
- **执行后**　查看返回图片，逐字回读，核查格子数、透明度、轮廓、最可能的误读和限制。按任务把正式结果放进项目，保留原件，记录提示词与实际次数。失败或错字要说明，别反复抽图。优先局部矢量更正，只有用户要求生成式再试时才发下一次请求。工具不可用就说明并继续可行的 SVG 任务。
- **选中后**　选中原创 SVG 就沿原路径深化。选中 GPT 的一格就只针对该格手绘需要的字形与孔洞，必要时 [扁平描图及差异复核](vectorization.md)。不要描整张提案板，不得把 PNG 嵌入 SVG 充当路径。指定一次完成时直接执行。

示例，单张创意板。根据语言、媒介与拼写要求改写。

```text
One flat contact sheet of four independent hand-drawn wordmarks, 2 by 2 on plain ivory. The only text in each cell is “NOON” (N O O N). Maintain equal optical size and generous gutters.
Top left: two adjacent O counters lean toward each other as if strangers just began to move in sync. Preserve both openings.
Top right: severe midday foreshortening, stems flaring toward the viewer, counters still separate.
Bottom left: one imperfect handwritten stamp, pressure marks confined to the inside corners.
Bottom right: bass pressure sinks the two central letters into a single shallow trough. Keep the Ns upright.
Black ink, no titles, captions, scenery, generic suns, records or sound bars.
```
