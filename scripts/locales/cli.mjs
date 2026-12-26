// CLI diagnostics use English as their source. Keep paths and system errors intact.
import {sourceWarnings} from './pack.mjs';

const zh = {
  ...Object.fromEntries(Object.entries(sourceWarnings).map(([zh,en])=>[en,zh])),
  'Expected an .svg file':'请选择 .svg 文件。',
  'Logo exceeds 4 MiB':'SVG 超过 4 MiB。',
  'Duplicate attribute ':'属性重复。 ',
  'DOCTYPE is not supported':'不支持 DOCTYPE 声明。',
  'Processing instructions are not supported':'不支持 XML 处理指令。',
  'Use UTF-8 encoding':'请使用 UTF-8 编码。',
  'One unprefixed svg root with xmlns="http://www.w3.org/2000/svg" required':'请使用单个无前缀的 svg 根元素并声明 SVG 命名空间。',
  'viewBox needs four numbers with positive width and height':'viewBox 需要四个数字，宽和高均须大于零。',
  'Invalid root ':'SVG 根元素的属性无效。 ',
  'Unsupported element ':'不支持此元素。 ',
  'Simplify deeply nested or oversized artwork':'请简化图形或减少嵌套层数。',
  'Empty, spaced or duplicate id: ':'标识符为空、包含空格或重复。 ',
  'Only local #id references are allowed':'仅支持文件内的 #id 引用。',
  'Use a local url(#id) reference':'请使用文件内的 url(#id) 引用。',
  'External or escaped value in ':'属性包含外部引用或转义值。 ',
  'Missing path or initial moveto':'路径为空或缺少初始移动命令。',
  'Unresolved reference #':'找不到引用的标识符 #',
  'No drawable artwork outside definitions':'定义区域之外没有可绘制的图形。',
  'Expected PNG, JPEG, WebP or static SVG':'请提供 PNG、JPEG、WebP 或静态 SVG 文件。',
  'Bitmap exceeds 32 MiB':'位图超过 32 MiB。',
  'Bitmap signature does not match file extension':'位图格式与扩展名不一致。',
  'Use a single-frame bitmap':'请选择单帧位图。',
  'Unexpected render dimensions':'渲染尺寸与预期不符。',
  'Unexpected PNG dimensions for ':'PNG 尺寸与预期不符。 ',
  'Render is empty. Check path data, bounds, opacity and paint.':'渲染结果为空，请检查路径、边界、透明度和填色。',
  'Expected a JSON input up to 4 MiB':'请输入不超过 4 MiB 的 JSON 文件。',
  'Output already exists: ':'输出文件已存在，请换用新路径。 ',
  'Use integer sizes from 1 to 4096 (up to 32)':'尺寸须为 1 至 4096 的整数，最多指定 32 个。',
  'Use audit sizes below 512':'检查尺寸须小于 512 px。',
  'Use one brand and one input type per selection':'同一次选稿须使用同一品牌和同一类输入。',
  'Missing artwork':'缺少设计稿。',
  'Use unique numbered sources: 01-name.svg, 02-name.svg, 02a-detail.svg':'请使用唯一的方案编号，例如 01-name.svg、02-name.svg 和 02a-detail.svg。',
  'Invalid selection':'选稿反馈无效，请检查收藏和主方向。',
  'Brand mismatch':'品牌名称与原稿不一致。',
  'Missing or changed original: ':'原稿缺失或已更改。 ',
  'Unrelated variation: ':'该衍生稿与入围方案无关。 ',
  'Use 1–24 marks per presentation':'每份提案支持 1 至 24 份设计稿。',
  'Supply one or more marks and valid PNG sizes from 1 to 4096':'请提供至少一份设计稿，PNG 尺寸须在 1 至 4096 之间。',
  'No visible pixels at 512 px':'512 px 下没有可见像素。',
  'Both inputs have empty silhouettes at alpha 128':'两幅图在透明度阈值 128 下均无有效轮廓。',
  'Expected numbered logo-identity/1 manifest with brand and title':'请提供带编号、品牌和标题的 logo-identity/1 清单。',
  'Supply distinct primary and secondary HEX colors':'请为主色和辅色指定不同的十六进制色值。',
  'Missing or invalid ':'缺少文件或文件无效。 ',
  'Outline lettering in ':'请先将文字转曲。 ',
  'Provide four different assets for ':'请提供四份不同的素材。 ',
  'Use --out ':'请用 --out 指定文件格式。 ',
  'Unexpected option for ':'命令收到不支持的参数。 ',
  'unable to preserve opacity in monochrome. Supply a simplified transparent mark.':'单色版无法保留透明度，请提供简化的透明背景图形。'
};

export function diagnostic(message, lang) {
  if (lang !== 'zh') return message;
  const prefix = message.match(/^.*?\.(?:svg|json|png|jpg|webp): /i)?.[0] || '';
  const reason = message.slice(prefix.length);
  const attr = reason.match(/^Unsupported attribute (.+) \(use static presentation attributes\)$/);
  if (attr) return prefix+'不支持 '+attr[1]+'，请使用静态表现属性。';
  const arity = reason.match(/^(\w+) expects (\d+) input\(s\)$/);
  if (arity) return arity[1]+' 需要 '+arity[2]+' 个输入。';
  const key = Object.keys(zh).find(k => reason === k || /[ #]$/.test(k) && reason.startsWith(k));
  return key ? prefix + zh[key] + reason.slice(key.length) : message;
}
