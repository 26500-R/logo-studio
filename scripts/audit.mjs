import {dependency} from './svg.mjs';

const referenceSize = 512, defaultSizes = [16,24,32,48];
const round = n => Math.round(n * 10) / 10;
const dataUri = png => 'data:image/png;base64,' + png.toString('base64');

// Each size is drawn from vectors, matching the PNG exporter, not a thumbnail of the master.
async function sample(mark, side, threshold) {
  const sharp = dependency('sharp');
  const [, , w, h] = mark.view;
  const [width,height] = [w,h].map(n => Math.max(1, Math.round(side * (n/Math.max(w,h)))));
  const raw = {width, height, channels:4};
  const rgba = await sharp(mark.atSize(width,height), {failOn:'error'})
    .toColourspace('srgb').ensureAlpha().raw().toBuffer();
  let peak = 0;
  for (let i=3; i<rgba.length; i+=4) peak = Math.max(peak, rgba[i]);
  threshold ??= Math.max(1, Math.ceil(peak/2));
  const mask = new Uint8Array(width*height);
  for (let i=0; i<mask.length; i++) mask[i] = Number(rgba[4*i+3] >= threshold);
  const png = dataUri(await sharp(rgba,{raw}).png().toBuffer());
  const stats = {side,width,height,png, ...topology(mask,width,height)};
  return {stats,rgba,raw,mask,threshold,peak};
}

// Foreground uses 8-connectivity, surrounding space uses 4-connectivity.
function topology(mask,w,h) {
  const seen = new Uint8Array(mask.length), stack = new Int32Array(mask.length);
  let components = 0, holes = 0;
  for (let start=0; start<mask.length; start++) {
    if (seen[start]) continue;
    const ink = mask[start];
    seen[start] = 1;
    stack[0] = start;
    let length = 1, outside = false;
    while (length) {
      const i = stack[--length], x = i%w, y = Math.floor(i/w);
      if (!x || !y || x===w-1 || y===h-1) outside = true;
      for (let a=-1; a<=1; a++) for (let b=-1; b<=1; b++) {
        if ((!ink && a && b) || x+a<0 || x+a>=w || y+b<0 || y+b>=h) continue;
        const j = i+b*w+a;
        if (mask[j] === ink && !seen[j]) {
          stack[length++] = j;
          seen[j] = 1;
        }
      }
    }
    if (ink) components++;
    else if (!outside) holes++;
  }
  return {components,holes};
}

// Shortest ink run through a pixel on four axes. A proxy for hairlines,
// intentionally sensitive to pointed tips. It does not recover SVG stroke-width.
function fineInk(mask,w,h,sizes) {
  const shortest = new Float32Array(mask.length).fill(Infinity);
  for (const [dx,dy] of [[1,0],[0,1],[1,1],[-1,1]]) {
    const step = dx+dy*w, scale = Math.hypot(dx,dy);
    for (let i=0; i<mask.length; i++) {
      if (!mask[i]) continue;
      const x=i%w, y=Math.floor(i/w);
      if (x-dx>=0 && x-dx<w && y>=dy && mask[i-step]) continue;
      const end = Math.min(dx===1 ? w-x : dx===-1 ? x+1 : Infinity, dy ? h-y : Infinity);
      let n=1;
      while (n<end && mask[i+n*step]) n++;
      for (let k=0,j=i; k<n; k++,j+=step) shortest[j] = Math.min(shortest[j],n*scale);
    }
  }
  const ink = mask.reduce((a,b) => a+b,0);
  return sizes.map(side => {
    let count = 0;
    for (const v of shortest) if (v*side < referenceSize) count++;
    return ink ? round(100*count/ink) : null;
  });
}

async function inspect(master) {
  const {rgba,raw,mask,peak,threshold} = master;
  const {width:w,height:h} = raw, sharp = dependency('sharp');
  const black = Buffer.alloc(rgba.length);
  const colors = Array.from({length:3},()=>new Uint32Array(256));
  const solid = Math.max(32,peak*.8);
  let left=w, top=h, right=-1, bottom=-1, sx=0, sy=0, mass=0, internalEdges=0, pixels=0;
  const colorEdges = (i,j) => {
    if (rgba[j+3]<solid || Math.abs(rgba[i+3]-rgba[j+3])>16) return 0;
    return Number([0,1,2].some(c => Math.abs(rgba[i+c]-rgba[j+c])>=48));
  };
  for (let p=0; p<mask.length; p++) {
    const i=4*p, a=rgba[i+3];
    if (!a) continue;
    black[i+3] = a;
    const x=p%w, y=Math.floor(p/w);
    left=Math.min(left,x); right=Math.max(right,x);
    top=Math.min(top,y); bottom=Math.max(bottom,y);
    sx+=(x+.5)*a; sy+=(y+.5)*a; mass+=a;
    if (a<solid) continue;
    pixels++;
    for (let c=0;c<3;c++) colors[c][rgba[i+c]]++;
    if (x) internalEdges+=colorEdges(i,i-4);
    if (y) internalEdges+=colorEdges(i,i-4*w);
  }
  if (!mass) throw Error('No visible pixels at 512 px');
  function span(channel) {
    let lo=0, hi=255, left=pixels*.02, right=pixels*.02;
    while (lo<255 && channel[lo]<=left) left-=channel[lo++];
    while (hi>0 && channel[hi]<=right) right-=channel[hi--];
    return Math.max(0,hi-lo);
  }
  const metrics = {
    alphaThreshold:threshold, peakAlpha:peak, internalEdges,colorSpan:Math.max(...colors.map(span)),
    margins:[left,top,w-1-right,h-1-bottom],
    centerOffsetPct:[round((sx/mass/w-.5)*100),round((sy/mass/h-.5)*100)]
  };
  const monoPng = dataUri(await sharp(black,{raw}).png().toBuffer());
  // Strip transparent margins, keep proportions and center within a square.
  const silhouette = await sharp(Buffer.from(mask.map(v=>v*255)), {raw:{width:w,height:h,channels:1}})
    .extract({left,top,width:right-left+1,height:bottom-top+1})
    .resize(96,96,{fit:'contain',background:'black'}).greyscale().raw().toBuffer();
  return {metrics,monoPng,silhouette};
}

function findings(mark,metrics,small,base) {
  const notes = [];
  const add = (code,label,detail,action,rows=[]) =>
    notes.push({code,label,detail,action,sizes:rows.map(s=>s.side)});
  const change = (code,label,key,select,action) => {
    const rows = small.filter(select);
    if (!rows.length) return;
    const noun = key==='holes' ? '封闭孔洞' : '独立墨面';
    add(code,label,'512 px 时有 '+base[key]+' 个'+noun+'。'+rows.map(s=>s.side+' px 时有 '+s[key]+' 个').join('，')+'。',action,rows);
  };
  const empty = small.filter(s=>!s.components);
  if (empty.length) add('faint','轮廓过淡','这些尺寸没有像素达到参照图最高不透明度的一半。',
    '先看实尺寸图。若难辨认，可增大主体、加粗线条或使用图标版。',empty);
  change('hole-loss','孔洞可能闭合或向外断开','holes',s=>s.components && s.holes<base.holes,
    '放大内孔，并检查围住内孔的笔画是否连续。');
  change('hole-gain','开放的缝隙可能被封住','holes',s=>s.holes>base.holes,
    '检查相邻端点和开口，必要时扩大缺口。');
  change('merge','可能粘连或丢失细节','components',s=>s.components && s.components<base.components,
    '检查细点是否消失、相邻笔画是否连在一起。可增大点径或扩大间距。');
  change('break','细笔画可能断开','components',s=>s.components>base.components,
    '检查连接处，略加粗细线，或为小图标简化转折。');
  const fine = small.filter(s=>s.fineInkPct>=8);
  if (fine.length) add('fine','局部笔画偏细',fine.map(s=>s.side+' px 下约 '+s.fineInkPct+'%').join('，')+
    ' 的墨面估计窄于 1 px，尖角也可能计入。','检查最细的笔画和尖端。横排字标可在小尺寸换用独立图标。',fine);
  const {margins,centerOffsetPct,internalEdges,peakAlpha} = metrics;
  if (internalEdges>=Math.max(4,Math.ceil(Math.min(base.width,base.height)*.03)))
    add('color','转单色后色块可能合并','检测到 '+internalEdges+' 对相邻像素在相近不透明度下有明显色差。',
      '对照单色预览。如关键边界消失，可挖出透明间隙，或为单色版单独绘制轮廓。');
  else if (metrics.colorSpan>=48)
    add('tones','单色版会失去色彩层次','墨面中有明显的色彩变化，统一墨色后会消失。',
      '对照单色预览，确认不靠颜色也能辨认各部分。');
  if (margins.some((m,i)=>m/(i%2 ? base.height : base.width)<.02))
    add('edge',margins.includes(0) ? '墨面碰到画布边缘' : '边缘留白较少',
      '左、上、右、下留白分别为 '+margins.join('、')+' px。','放大查看描边端点和尖角。有意满版的底板可保留。');
  if (centerOffsetPct.some(v=>Math.abs(v)>=8))
    add('center','墨面重心偏离画布中心',offsetLabel(centerOffsetPct)+'。按不透明度加权，未计入色彩和语义。',
      '放回目标容器观察平衡。若需要居中，先微调留白，再看实尺寸图。');
  if (peakAlpha<128) add('opacity','整体较透明','512 px 图中最大不透明度为 '+round(100*peakAlpha/255)+'%。',
    '在实际背景下核对对比度。半透明叠色会影响孔洞和笔画估计。');
  if (mark.warnings.some(s=>/live text|font/i.test(s))) add('font','字标依赖字体',
    'SVG 含文字元素，其他设备可能替换字体。','核对字距和字形。保留可编辑文字稿，跨设备交付时另存转曲版。');
  return notes;
}

function offsetLabel([x,y]) {
  return [(x<0?'左移 ':x>0?'右移 ':'水平 ')+Math.abs(x)+'%',(y<0?'上移 ':y>0?'下移 ':'垂直 ')+Math.abs(y)+'%'].join('，');
}
function overlap(a,b) {
  let intersection=0, union=0;
  for (let i=0; i<a.length; i++) {
    intersection+=Math.min(a[i],b[i]);
    union+=Math.max(a[i],b[i]);
  }
  return union ? round(intersection/union*100) : null;
}

export async function audit(marks,sizes=defaultSizes) {
  const results = [], comparisons = [], shapes = [];
  for (const mark of marks) {
    try {
      const master = await sample(mark,referenceSize);
      const {metrics,monoPng,silhouette} = await inspect(master);
      const ratios = fineInk(master.mask,master.raw.width,master.raw.height,sizes);
      const small = [];
      for (const [i,side] of sizes.entries()) {
        const {stats} = await sample(mark,side,master.threshold);
        small.push({...stats,fineInkPct:ratios[i]});
      }
      const notes = findings(mark,metrics,small,master.stats);
      results.push({name:mark.name,title:mark.title,samples:[...small,master.stats],monoPng,metrics,findings:notes});
      shapes.push(silhouette);
    } catch (e) { throw Error(mark.name+': '+e.message); }
  }
  for (let right=1; right<shapes.length; right++) for (let left=0; left<right; left++) {
    const iouPct = overlap(shapes[left],shapes[right]);
    comparisons.push({left,right,iouPct,similar:iouPct!==null && iouPct>=85});
  }
  comparisons.sort((a,b)=>(b.iouPct??-1)-(a.iouPct??-1));
  return {referenceSize,sizes:[...sizes],marks:results,comparisons};
}

const esc = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
  .replaceAll('"','&quot;').replaceAll("'","&#39;");
const idx = i => String(i+1).padStart(2,'0');
const pic = (url,alt) => '<img alt="'+esc(alt)+'" src="'+esc(url)+'">';
const pct = n => n===null ? '—' : n+'%';

function markPanel(mark,i) {
  const {samples,metrics,findings} = mark;
  const base = samples.at(-1), small = samples.slice(0,-1);
  const stage = (src,label,dark=false) =>
    `<figure><div class="stage${dark?' dark':''}">${pic(src,label)}</div><figcaption>${label}</figcaption></figure>`;
  const zoom = small.map(s=>`<figure><div class="stage">${pic(s.png,s.side+' px 放大图')}</div>
    <figcaption>${s.width} × ${s.height} px</figcaption></figure>`).join('');
  const rows = small.map(s=>`<tr><th scope="row">${s.width} × ${s.height}</th>
    <td><div class="pair"><span>${pic(s.png,'浅底')}</span><span class="dark">${pic(s.png,'深底')}</span></div></td>
    <td>${s.components}</td><td>${s.holes}</td><td>${pct(s.fineInkPct)}</td></tr>`).join('');
  const notes = findings.map(f=>`<li><h4>${esc(f.label)} ${f.sizes.length ? '<small>'+f.sizes.join(' / ')+' px</small>' : ''}</h4>
    <p>${esc(f.detail)}</p><p class="action">${esc(f.action)}</p></li>`).join('');
  return `<article id="mark-${i}"><header><span class="number">${idx(i)}</span><div>
    <h2>${esc(mark.title)}</h2><code>${esc(mark.name)}</code></div></header>
    <div class="grid">${stage(base.png,'原色 · 浅底')}${stage(base.png,'原色 · 深底')}${stage(mark.monoPng,'单色 · 保留透明度')}</div>
    <div class="metrics">
      <div>参照图 · ${base.width} × ${base.height} px<b>${base.components} 块墨面　${base.holes} 个孔洞</b></div>
      <div>留白 · 左 / 上 / 右 / 下<b>${metrics.margins.join(' / ')} px</b></div>
      <div>墨面重心 · 相对画布中心<b>${offsetLabel(metrics.centerOffsetPct)}</b></div>
    </div>
    <section class="analysis"><div><h3>实尺寸检查</h3>
      <div class="scroll"><table><thead><tr><th>像素</th><th>浅底 / 深底</th><th>墨面</th><th>孔洞</th><th>细线占比</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <details><summary>放大查看像素边缘</summary><div class="zoom">${zoom}</div></details></div>
      <div><h3>建议复核 <small>${findings.length} 项</small></h3>${notes?'<ul>'+notes+'</ul>':'<p>未触发提示。请在实际载体上确认图形辨识度和字距。</p>'}</div>
    </section></article>`;
}

function comparePanel(marks,comparisons) {
  if (!comparisons.length) return '';
  const link = i=>`<a href="#mark-${i}">${idx(i)}　${esc(marks[i].title)}</a>`;
  return `<section class="compare"><h2>轮廓重叠程度</h2>
  <p>去除透明外边距后，将轮廓等比居中，计算相交面积占合并面积的比例。值越大，外形越接近。相同底板、配色版本或同一字标都可能提高比例。</p>
  <div class="scroll"><table><thead><tr><th>方案</th><th>对照</th><th>交并比</th><th>观察</th></tr></thead>
  <tbody>${comparisons.map(c=>`<tr><td>${link(c.left)}</td><td>${link(c.right)}</td>
    <td>${pct(c.iouPct)}</td><td>${c.similar?'<strong>轮廓相近</strong>':'—'}</td></tr>`).join('')}</tbody></table></div>
  <p>若想拉开方向差异，可优先调整外轮廓、开口与负空间。该比较只涵盖本次输入，无法判断商标近似性或原创性。</p></section>`;
}

const styles = `
*{box-sizing:border-box}
body{margin:0;background:#f7f6f0;color:#112f33;font:15px/1.6 system-ui,"Microsoft YaHei",sans-serif;font-variant-numeric:tabular-nums}
main{max-width:1120px;margin:auto;padding:48px 32px;overflow-wrap:anywhere}
h1,h2,h3,h4,p,figure,ul{margin:0}
h1{font-size:clamp(30px,5vw,50px);letter-spacing:-.04em;font-weight:700}
h2{font-size:24px;line-height:1.3} h3{font-size:18px;margin-bottom:14px} h4{font-size:15px}
p,code,figcaption{color:#506461} p{margin:7px 0;font-size:14px}
code,figcaption,small{font-size:13px} small{color:#8f411e;font-weight:600;padding-left:8px}
.kicker{letter-spacing:.16em;color:#006b65;font-size:12px;font-weight:750}
article,.compare,footer{border-top:2px solid #174345;padding:24px 0 32px;margin-top:24px}
header{display:flex;align-items:center;gap:16px;margin-bottom:20px}
.number{font-size:18px;color:white;background:#076965;text-align:center;line-height:46px;min-width:46px;border-radius:50%}
.grid,.metrics,.zoom{display:grid;gap:10px;grid-template-columns:repeat(3,minmax(0,1fr))}
.stage,.pair span{display:grid;place-items:center;background:white}
.stage{grid-template:minmax(0,1fr)/minmax(0,1fr);border-radius:8px;height:clamp(112px,18vw,210px);padding:20px}
.stage img{display:block;width:100%;height:100%;min-height:0;object-fit:contain}
.dark{background:#112f33!important}figcaption{text-align:center;margin-top:6px}
.metrics{margin:20px 0 26px;padding:20px;background:#e4eeea;border-radius:8px;font-size:13px;color:#385851}
.metrics b{display:block;color:#0b4446;font-size:15px}
.analysis{display:grid;grid-template-columns:1fr 1fr;gap:clamp(20px,4vw,48px)}
.analysis>div{min-width:0}
.scroll{overflow:auto}table{border-collapse:collapse;min-width:375px;width:100%;font-size:14px}
th,td{text-align:center;border-bottom:1px solid #d7dfd9;padding:7px 3px}
thead th{font-size:13px;color:#456462;font-weight:550}tr>*:first-child{text-align:left}
.pair{display:flex;gap:4px;justify-content:center}.pair span{width:60px;height:60px;border-radius:5px}
summary,a{cursor:pointer;color:#006863;text-underline-offset:4px}
details{margin-top:16px} .zoom{margin-top:10px;grid-template-columns:repeat(2,minmax(0,1fr))}
.zoom .stage{padding:12px;height:146px}.zoom img{image-rendering:pixelated}
ul{list-style:none;padding:0}li{border-left:3px solid #cc682d;padding:0 0 0 14px;margin-bottom:20px}
li p{margin:2px 0}.action{color:#036762}strong{color:#9c461b}.compare table{margin:18px 0}
footer{border-color:#b7c8c0;border-width:1px}footer p{font-size:13px}
@media(max-width:830px){.analysis{grid-template-columns:1fr}main{padding:28px 18px}.stage{padding:12px}}
@media(max-width:610px){.metrics{grid-template-columns:1fr}.grid{gap:5px}.grid .stage{padding:6px;height:96px}
figcaption{font-size:12px}.compare table{table-layout:fixed}.compare td,.compare th{text-align:left}}
@media print{body{background:white;print-color-adjust:exact}main{padding:0}.scroll{overflow:visible}
.grid,li,tr,.metrics,header{break-inside:avoid}h2,h3,header{break-after:avoid}details{display:none}article{break-before:page}
article:first-of-type{break-before:auto}}
`;

export function auditHtml(report) {
  const {marks,comparisons} = report;
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:">
<title>标志检查报告</title><style>${styles}</style></head>
<body><main><div class="kicker">LOGO GENERATOR　/　${marks.length} 个文件</div>
<h1>标志检查报告</h1><p>先看实尺寸，再对照 512 px 参照图确认孔洞、笔画和单色边界。小图按原始像素显示，建议浏览器缩放保持 100%。</p>
${comparePanel(marks,comparisons)}${marks.map(markPanel).join('')}
<footer><h3>如何解读</h3>
<p>每张图从 SVG 独立渲染。以参照图最高不透明度的一半为阈值，相邻或对角相接的像素视为同一块墨面。四向不通外部的空白计为孔洞。抗锯齿、透明叠色和内置背景会影响计数。</p>
<p>细线占比估计缩小后局部宽度不足 1 px 的墨面比例。取横、竖和两条斜向截线中最短者，尖角也会计入。重心仅按不透明度加权。单色预览统一墨色，保留原来的不透明度。</p>
<p>提示用于定位需要目视复核的细节。细线占比达到 8%、重心单轴偏移达到 8%、边距不足 2% 或轮廓交并比达到 85% 时会提示。刻意的不对称、满版底色和超小字标请结合用途判断。</p>
</footer></main></body></html>`;
}
