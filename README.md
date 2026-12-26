<h1 align="center">Logo Studio</h1>

<p align="center">在 Codex 中比较标志方案、精修字形，导出 SVG 和多尺寸 PNG。</p>

<p align="center">
  <a href="./SKILL.md"><img src="https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/badges/codex.svg" alt="Codex Skill"></a>
  <a href="./SKILL.md"><img src="https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/badges/version.svg" alt="技能版本 3.0.1"></a>
  <a href="./LICENSE"><img src="https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/badges/license.svg" alt="Codex 版新增与改写部分适用 MITNC-1.0，上游原作适用 MIT"></a>
</p>

<p align="center">
  中文 · <a href="./README.en.md">English</a> &nbsp; | &nbsp; <a href="#安装">安装</a> · <a href="#noon-案例">NOON 案例</a>
</p>

![NOON 选稿画廊。01 连体双 O 已收藏，02 字形向中心收拢，03 四瓣印记呼应双 O 的菱形内孔，04 的笑脸搭配手绘字标，两个 O 略微下沉。](https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/showcase/noon-selection.webp)

## 安装

在 Codex 中使用以下提示安装 [Logo Studio](https://github.com/26500-R/logo-studio)，完成后新建对话调用 `$logo-studio`。

```text
从 GitHub 安装以下用户级技能。
26500-R/logo-studio
仅使用 Codex 随附环境。
如已有 logo-generator 或
logo-studio，先将旧版完整备份
到技能目录之外，保留项目文件，
避免重复注册。
```

<details>
<summary>安装验证与兼容性</summary>

- 确认路径以 `logo-studio/SKILL.md` 结尾，版本见 [SKILL.md](./SKILL.md) 的 `metadata.version`。旧项目沿用 `logo-generator/3` 格式，无需转换。
- 在临时目录中通过 `scripts/logo.mjs` 的 `draw` 命令将 [BEAT 测试文件](./assets/example-design.json) 转为 `beat.svg`，运行 `check`，再用 `png --sizes 512 --out exports` 导出。预期结果为 `exports/beat-512.png` 中的三个蓝紫色折角。
- 使用 [Codex 随附的 Node](./references/export.md)。检查和渲染依赖 `sax`、`sharp`，打包使用 `jszip`，部分图形操作需要 `@napi-rs/canvas`。纯 SVG 流程无需生图权限。其他智能体需支持本地文件和脚本执行。

</details>

生成的 HTML 页面默认跟随对话语言。可指定中文或英文，也可在页面用 **中 / EN** 离线切换。

## NOON 案例

### 创意探索

[NOON 简报](./assets/example-brief.json)的核心约束是保留大写拼写，让相邻的两个 O 在小尺寸下仍可区分。

```text
用 $logo-studio 为 NOON
设计四套标志。
这是正午开场的独立电子音乐派对。
分别探索双人同步、正午短影、
手章叠印和低频下沉四个方向。
以粗笔手绘第 04 案的字标。
保留大写，确保两个 O 清晰可辨。
避开太阳、唱片和均衡器图标。
仅用 SVG，先生成离线选稿画廊。
```

每套方案包含图形、定制字标、横版与上下版组合、主辅色。在[选稿画廊](./references/export.md#离线选稿)中切换纯黑和反白，比较轮廓，并检查 16、24、32、48 px 图标。

### 方案深化

**01「同拍」** 的两个 O 共用外轮廓，倾斜的字孔与左侧图形呼应。收藏 01，通过「反馈」将修改要求发回原对话。

```text
以 NOON 01 为基础生成一版衍生稿。
保留两端的 N 和双 O 的外轮廓，
明显放大两个倾斜的字孔。
```

![反白字标对照，左侧 01 字孔较窄，右侧 01a 放大两个斜字孔，保留两端的 N](https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/showcase/noon-refinement.webp)

左侧为原稿 **01**，右侧为 **01a**。放大的字孔让两个 O 在小尺寸下更易分辨。跨对话继续时，附上原稿和画廊下载的 `selection.json` 以核对版本。

### 定稿交付

```text
确认 01a 为定稿，保留原稿。
检查手机桌面、通知和启动页。
生成品牌规范与 NOON.zip。
导出原色、纯黑和反白版本，
提供 SVG 和透明 PNG。
PNG 长边为 16、24、32、48、
128、512、1024 px。
```

![01a 的蓝色双斜形用于手机桌面图标、通知、启动页、应用首页和移动网页](https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/showcase/noon-mobile.webp)

用 `guide` 核对配色和安全留白。完整解压 `pack` 生成的 `NOON.zip`，打开 `index.html` 查看数字应用，按资产、颜色和尺寸下载文件。

![NOON 01a 交付页截图，横版标志下方可选择图形、字标、上下版和小图标，以及下载颜色与尺寸](https://cdn.jsdelivr.net/gh/26500-R/logo-studio@main/docs/showcase/noon-delivery.webp)

[交付包](./references/pack.md)按资产编号组织 `svg/` 和 `png/`，仅正方形视框生成 `favicon.ico`。已有定稿可直接提交源文件，跳过选稿。

<details>
<summary>其他命令与文件要求</summary>

- [展示与导出](./references/export.md)支持单稿与并排提案（`board`）、逐稿下载（`gallery`）和轮廓与色差对照（`compare`）。[小尺寸检查](./references/audit.md)（`audit`）可提示笔画粘连，仍需人工复核可读性，无法判断商标相似性。
- 导入自包含的静态 SVG。保留原稿，在副本中移除外链、位图、脚本和滤镜。PNG 保留源稿背景，白底不会自动转为透明。

</details>

## 来源与许可

本项目基于 [op7418/logo-generator-skill](https://github.com/op7418/logo-generator-skill) 改编。两种许可分别适用于不同部分。

- **Codex 版新增与改写部分**采用 [MIT + NO CLAUDE License（MITNC-1.0）](https://github.com/the-shop/mitnc/blob/main/versions/MITNC-1.0/LICENSE)，标识为 `LicenseRef-MITNC-1.0`。这是带有限制的源码可见许可。第 2 条排除 Anthropic, PBC 及其定义范围内的关联方、代表和系统。根据第 2(c) 条，独立用户可以为自身与 Anthropic 无关的目的选择工具或服务，这不会赋予 Anthropic 或其关联方保留、训练、评估或以其他方式使用本作品的权利。
- **上游原有内容**保留 op7418 及贡献者的 MIT 许可。该许可不覆盖本版新增的独立贡献。

转发或改编时，请随附完整的 [LICENSE](./LICENSE)，保留版权、署名、许可标识和两份许可声明。具体适用范围及再分发条件以该文件为准。
