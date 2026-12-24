# 参数化绘图与构造线

需要精确相交、阵列、调整曲率或反复出图时，用 [geometry.mjs](../scripts/geometry.mjs)。简单轮廓可以直接手写 SVG。以 [错拍的 JSON 源稿](../assets/example-design.json) 为例，同一块斜切胶带横排三次，转角留出空拍。先把 JSON 复制到项目，再改它的坐标、颜色和 `repeat`。用 [Codex 随附的 Node](export.md) 执行以下命令。

```sh
node "<skill>/scripts/logo.mjs" draw design.json --out mark.svg
node "<skill>/scripts/logo.mjs" draw design.json --out construction.svg --guides
```

构造图中，蓝灰线是模块网格，蓝线是中轴和分度线，橙线是黄金分割与参考圆，青线标出构图依据。黄金分割的位置是边长的约 38.2% 和 61.8%。参考圆与分度线以画板中心为原点。构造层只用于校核，不随正式标志交付，除非用户需要。

## JSON 约定

输入只接受列出的字段。坐标写为 `[x,y]`，原点在左上，向右、向下为正。旋转单位是度，正角顺时针。示例的 `sun` 可以替换为这个开孔的日环，输出保留透明孔。

```json
{
  "id": "sun",
  "type": "difference",
  "parts": [
    {"type":"circle","center":[60,60],"r":13},
    {"type":"circle","center":[60,60],"r":6}
  ],
  "fill": "#FF6C36"
}
```

- 根对象必填 `title`、`layers`。可选 `desc`、`width`、`height`（各默认 96，范围 1–8192）、`color`（十六进制）、`precision`（路径小数位数 1–6，默认 3）、`offset`（全图平移）。
- `grid` 可写 `{"columns":12,"rows":12,"golden":true,"rings":[13,22,51],"spokes":3}`。参考线不会自动吸附或改动图案。
- 每层必填 `id`、`type` 与下表参数。用唯一英文字母起首的 ID，后面可含数字、连字符和下划线。每层得到独立的顶层 `g`。层序从底到顶。
- 图层可设 `fill`（默认 `currentColor`）、`stroke`（默认 `none`）、`strokeWidth`、`opacity`（0–1）、`offset`、`repeat`。颜色支持 `#RGB`、`#RRGGBB`、`currentColor`、`none`。开放曲线通常指定 `"fill":"none","stroke":"currentColor","strokeWidth":6`。

| type | 形状参数 |
| --- | --- |
| `circle` | `center`、半径 `r` |
| `rect` | 左上角 `at`、`width`、`height`，可选圆角半径 `radius` 或沿边切距 `chamfer` |
| `polygon` | `points` 顶点数组，自动封闭，圆角和倒角同上。相邻切口相撞时按统一比例缩小 |
| `polyline` | `points`，可选 `tolerance` 控制折线简化的最大偏差，默认不简化 |
| `curve` | `points` 为曲线经过的点，可选 `closed` 和 `tension`（0–1，默认 1，值越小手柄越短）。急转弯时检查过冲 |
| `path` | `d` 为 SVG 路径数据，支持相对坐标和圆弧。复杂轮廓可直接手写 SVG |
| `union`、`difference`、`intersection` | `parts` 放两个上述基本形状，只写形状参数和 `type`。分别计算并集、前者减后者、交集。按封闭填充区域计算，在结果上设描边。产生真正的复合路径，保留 JSON 以便继续修改操作数 |

每层最多 128 份，计数包含原件。以下三个 `repeat` 分别表示每次向右移 12、绕直线 x=48 左右翻转并保留原件、从 15° 起绕给定中心均匀旋转。上下镜像用 `"axis":"y"`。旋转省略中心时使用画板中心，指定 `angle` 可覆盖每步的默认角度 `360/count`。层平移作用于整组阵列。

```json
{"type":"linear","count":4,"step":[12,0]}
```
```json
{"type":"mirror","axis":"x","at":48}
```
```json
{"type":"rotate","count":6,"center":[48,48],"start":15}
```

## 在项目脚本中计算几何

把技能绝对路径作为脚本的第一个参数传入。下面的两个半径为 30 的圆相交于 `[48,72]` 和 `[48,24]`，将交点直接用作贝塞尔锚点。

```js
import {pathToFileURL} from 'node:url';
import {join} from 'node:path';
import {writeFileSync} from 'node:fs';
const g = await import(pathToFileURL(join(process.argv[2],'scripts/geometry.mjs')));
const [lower,upper] = g.circleCircle([30,48],30,[66,48],30);
const svg = g.drawDesign({title:'梭',layers:[
  {id:'lens',type:'curve',closed:true,points:[upper,[60,48],lower,[36,48]]}
]});
writeFileSync('lens.svg',svg,{flag:'wx'});
```

| 导出函数 | 返回值与注意事项 |
| --- | --- |
| `circleCircle(a,r,b,s)`、`lineCircle(a,b,center,r,{segment:true})` | 点数组。相离返回空数组，相切返回一个点，重合圆报错。省略 `segment` 时按无限直线求交，沿 a 到 b 排序 |
| `smoothBezier(points,{closed,tension,precision})`、`cornerPath(points,{radius,chamfer,precision})` | 分别返回平滑三次贝塞尔、具有相切圆弧或直切角的多边形路径数据 |
| `pathBoolean(d1,d2,op,precision=3)` | 返回 `d`，手写时须配 `fill-rule="evenodd"`。两个输入按非零绕组填充，空结果返回空串。只在布尔运算时加载随附的 Canvas 模块。圆弧可能转换为多段曲线 |
| `simplify(points,tolerance)`、`roundPath(d,precision)` | 分别返回保留端点的简化折线和规整后的路径字符串。后者按命令分组，不会把弧线标志位并入坐标。相对坐标的舍入误差会累积，简化前后要叠图检查 |
| `repeatTransforms(repeat,origin,precision)`、`gridLines(width,height,grid)`、`PHI` | SVG 变换字符串数组、构造线及参考圆半径、黄金比例常数 |
| `opticalOffset(alpha,w,h,{width,height,strength})` | 输入渲染图的单通道 8 位 alpha 缓冲区和像素宽高。传入画板 `width`、`height` 后返回画板单位的 `{center,offset}`。可用 `strength:0.5` 先试一半的重心偏移 |
| `drawDesign(spec,{guides:false})` | 返回可独立打开的 SVG 字符串。参数只接收结构化数据，不执行表达式 |

重心助手计算透明度加权的墨量中心。用无背景、无构造线的图测量，给原 `offset` 加上建议位移，再看实际使用尺寸。它无法判断颜色明度、笔势方向或字形错觉，保留视觉上更平衡的一版。
