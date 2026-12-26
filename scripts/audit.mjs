import {localize, languageButton, normalizeLanguage, translator} from './i18n.mjs';
import messages from './locales/audit.mjs';
import {dependency} from './svg.mjs';
import {TOKENS_CSS} from './studio-ui.mjs';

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

// Store alternate wording outside the exported JSON schema.
const alternatives = new WeakMap();
export function translatedFinding(note,lang) {
  return alternatives.get(note)?.[lang] ?? note;
}

function findings(mark,metrics,small,base,lang) {
  const notes = [];
  const add = (code,label,detail,action,rows=[]) => {
    const format = locale => {
      const t = translator(locale,messages);
      return {code,label:t(label),detail:typeof detail === 'function' ? detail(t,locale) : t(detail),
        action:t(action),sizes:rows.map(s=>s.side)};
    };
    const versions = {zh:format('zh'), en:format('en')};
    const note = lang === 'zh' ? versions.zh : versions.en;
    alternatives.set(note,versions);
    notes.push(note);
  };
  const change = (code,label,key,select,action) => {
    const rows = small.filter(select);
    if (!rows.length) return;
    const noun = key==='holes' ? '封闭孔洞' : '独立墨面';
    add(code,label,t=>t(noun)+' · '+[base,...rows].map(s=>s.side+' px → '+s[key]).join(' / '),action,rows);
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
  if (fine.length) add('fine','局部笔画偏细',t=>t('细线占比估计为 {0}，包括部分尖角。',fine.map(s=>s.side+' px → '+s.fineInkPct+'%').join(' / ')),'检查最细的笔画和尖端。横排字标可在小尺寸换用独立图标。',fine);
  const {margins,centerOffsetPct,internalEdges,peakAlpha} = metrics;
  if (internalEdges>=Math.max(4,Math.ceil(Math.min(base.width,base.height)*.03)))
    add('color','转单色后色块可能合并',t=>t('检测到 {0} 对相邻像素在相近不透明度下有明显色差。',internalEdges),
      '对照单色预览。如关键边界消失，可挖出透明间隙，或为单色版单独绘制轮廓。');
  else if (metrics.colorSpan>=48)
    add('tones','单色版会失去色彩层次','墨面中有明显的色彩变化，统一墨色后会消失。',
      '对照单色预览，确认不靠颜色也能辨认各部分。');
  if (margins.some((m,i)=>m/(i%2 ? base.height : base.width)<.02))
    add('edge',margins.includes(0) ? '墨面碰到画布边缘' : '边缘留白较少',
      t=>t('左、上、右、下留白分别为 {0} px。',margins.join(' / ')),'放大查看描边端点和尖角。有意满版的底板可保留。');
  if (centerOffsetPct.some(v=>Math.abs(v)>=8))
    add('center','墨面重心偏离画布中心',(t,locale)=>t('{0}。按不透明度加权，未计入色彩和语义。',offsetLabel(centerOffsetPct,locale)),
      '放回目标容器观察平衡。若需要居中，先微调留白，再看实尺寸图。');
  if (peakAlpha<128) add('opacity','整体较透明',t=>t('512 px 图中最大不透明度为 {0}%。',round(100*peakAlpha/255)),
    '在实际背景下核对对比度。半透明叠色会影响孔洞和笔画估计。');
  if (mark.warnings.some(s=>/live text|font/i.test(s))) add('font','字标依赖字体',
    'SVG 含文字元素，其他设备可能替换字体。','核对字距和字形。保留可编辑文字稿，跨设备交付时另存转曲版。');
  return notes;
}

function offsetLabel([x,y],lang) {
  const t=translator(lang,messages);
  const pos=(n,dir)=>lang==='zh' ? dir+' '+Math.abs(n)+'%' : Math.abs(n)+'% '+t(dir);
  return [pos(x,x<0?'左移':x>0?'右移':'水平'),pos(y,y<0?'上移':y>0?'下移':'垂直')].join(' / ');
}
function overlap(a,b) {
  let intersection=0, union=0;
  for (let i=0; i<a.length; i++) {
    intersection+=Math.min(a[i],b[i]);
    union+=Math.max(a[i],b[i]);
  }
  return union ? round(intersection/union*100) : null;
}

export async function audit(marks,sizes=defaultSizes,lang='zh') {
  lang = normalizeLanguage(lang);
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
      const notes = findings(mark,metrics,small,master.stats,lang);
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
const pic = (url,alt,ui=true) => '<img '+(ui?'data-i18n-attrs="alt" ':'')+'alt="'+esc(alt)+'" src="'+esc(url)+'">';
const pct = n => n===null ? '—' : n+'%';

function markPanel(mark,i,copy) {
  const pair=(zh,en)=>{ copy[zh]=en; return zh; };
  const offset=metrics=>pair(offsetLabel(metrics,'zh'),offsetLabel(metrics,'en'));
  const {samples,metrics,findings} = mark;
  const base = samples.at(-1), small = samples.slice(0,-1);
  const stage = (src,label,dark=false) =>
    `<figure><div class="stage${dark?' is-dark':''}">${pic(src,label)}</div><figcaption data-i18n>${label}</figcaption></figure>`;
  const zoom = small.map(s=>`<figure><div class="stage">${pic(s.png,pair(s.side+' px 放大图',s.side+' px detail'))}</div>
    <figcaption>${s.width} × ${s.height} px</figcaption></figure>`).join('');
  const rows = small.map(s=>`<tr><th scope="row">${s.width}×${s.height}</th>
    <td><div class="pair"><span>${pic(s.png,'浅底')}</span><span class="is-dark">${pic(s.png,'深底')}</span></div></td>
    <td>${s.components}</td><td>${s.holes}</td><td>${pct(s.fineInkPct)}</td></tr>`).join('');
  const notes = findings.map(f=>{
    const zh=translatedFinding(f,'zh'), en=translatedFinding(f,'en');
    const text=k=>esc(pair(zh[k],en[k]));
    return `<li><h4 data-i18n>${text('label')}${f.sizes.length ? '<small>'+f.sizes.join(' / ')+' px</small>' : ''}</h4>
    <p data-i18n>${text('detail')}</p><p class="action" data-i18n>${text('action')}</p></li>`;
  }).join('');
  return `<article id="mark-${i}" class="audit-article${findings.length ? ' has-findings' : ''}">
    <div class="article-head">
      <div><span class="mono idx-num">${idx(i)}</span><h2>${esc(mark.title)}</h2></div>
      <span class="mono muted-meta">${esc(mark.name)} · <span data-i18n>${findings.length ? pair(findings.length+' 项复核','Flagged · '+findings.length) : '无异常提示'}</span></span>
    </div>
    <div class="grid">${stage(base.png,'原色 · 浅底')}${stage(base.png,'原色 · 深底',true)}${stage(mark.monoPng,'单色 · 保留透明度')}</div>
    <div class="metrics">
      <div><span><b data-i18n>参照图</b> · ${base.width} × ${base.height} px</span><strong data-i18n>${pair(base.components+' 块墨面 · '+base.holes+' 个孔洞','Shapes '+base.components+' · Holes '+base.holes)}</strong></div>
      <div><span data-i18n>留白 · 左 / 上 / 右 / 下</span><strong>${metrics.margins.join(' / ')} px</strong></div>
      <div><span data-i18n>墨面重心 · 相对画布</span><strong data-i18n>${offset(metrics.centerOffsetPct)}</strong></div>
    </div>
    <section class="analysis"><div><h3 data-i18n>实尺寸对照</h3>
      <div class="table-wrap"><table><thead><tr><th data-i18n>像素</th><th data-i18n>浅 / 深</th><th data-i18n>墨面</th><th data-i18n>孔洞</th><th data-i18n>细线</th></tr></thead>
      <tbody>${rows}</tbody></table></div>
      <details open><summary data-i18n>像素级放大检视</summary><div class="zoom">${zoom}</div></details></div>
      <div><h3 data-i18n>建议复核 <small>${findings.length}</small></h3>${notes?'<ul>'+notes+'</ul>':'<p class="muted-note" data-i18n>未发现异常</p>'}</div>
    </section></article>`;
}

function comparePanel(marks,comparisons) {
  if (!comparisons.length) return '';
  const link = i=>`<a href="#mark-${i}">${idx(i)}　${esc(marks[i].title)}</a>`;
  return `<section class="compare">
  <h2 data-i18n>轮廓重叠程度</h2>

  <div class="table-wrap"><table><thead><tr><th data-i18n>方案</th><th data-i18n>对照</th><th data-i18n>交并比</th><th data-i18n>观察</th></tr></thead>
  <tbody>${comparisons.map(c=>`<tr><td>${link(c.left)}</td><td>${link(c.right)}</td>
    <td class="mono">${pct(c.iouPct)}</td><td>${c.similar?'<strong data-i18n>轮廓相近</strong>':'—'}</td></tr>`).join('')}</tbody></table></div>
  <p class="muted-note" data-i18n>该比较仅涵盖本次输入，无法判断商标近似性或原创性。</p></section>`;
}

const styles = TOKENS_CSS + `
.audit-head{display:flex;align-items:baseline;justify-content:space-between}
.audit-article,.compare{overflow-wrap:anywhere}
.audit-hero{padding-block:clamp(32px,5vw,64px);border-bottom:1px solid var(--hairline)}
.audit-hero h1{margin:0 0 12px;font-family:var(--font-display);font-size:clamp(26px,3.6vw,44px);font-weight:500;letter-spacing:-.025em;line-height:1.15}
.lead-p{margin:0;color:var(--muted);max-width:62ch}
.hero-showcase{margin-top:28px;background:var(--white);border:1px solid var(--hairline);padding:clamp(20px,4vw,44px);display:flex;align-items:center;justify-content:center;min-height:clamp(160px,24vh,260px)}
.hero-showcase img{max-width:min(100%,460px);max-height:180px;width:auto;height:auto;object-fit:contain;display:block}
.controls-bar{display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:16px;padding-block:16px;border-bottom:1px solid var(--hairline);font-size:13px}
.ctrl-group{display:flex;align-items:center;gap:14px;flex-wrap:wrap}
.ctrl-label{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted)}
.ctrl-opt{cursor:pointer;color:var(--muted);padding-bottom:2px;border-bottom:1px solid transparent}
.ctrl-opt:hover{color:var(--ink)}
.sr-radio{position:absolute;opacity:0;pointer-events:none}
#bg-light:checked ~ .controls-bar label[for="bg-light"],
#bg-dark:checked ~ .controls-bar label[for="bg-dark"],
#bg-gray:checked ~ .controls-bar label[for="bg-gray"],
#flt-all:checked ~ .controls-bar label[for="flt-all"],
#flt-warn:checked ~ .controls-bar label[for="flt-warn"]{color:var(--ink);font-weight:600;border-bottom-color:var(--ink)}
#bg-dark:checked ~ .audit-hero .hero-showcase,
#bg-dark:checked ~ .audit-article .stage:not(.is-dark),
#bg-dark:checked ~ .audit-article .zoom .stage{background:var(--darkroom);border-color:var(--darkroom-hairline)}
#bg-gray:checked ~ .audit-hero .hero-showcase,
#bg-gray:checked ~ .audit-article .stage:not(.is-dark),
#bg-gray:checked ~ .audit-article .zoom .stage{background:var(--neutral-stage)}
#flt-warn:checked ~ .audit-article:not(.has-findings){display:none}
.audit-article,.compare,footer{padding-block:clamp(32px,5vw,56px);border-bottom:1px solid var(--hairline)}
.article-head{display:flex;justify-content:space-between;align-items:baseline;flex-wrap:wrap;gap:12px;margin-bottom:20px}
.article-head>div{display:flex;align-items:baseline;gap:12px}
.idx-num{font-size:12px;color:var(--muted)}
.muted-meta,.muted-note{font-size:12px;color:var(--muted)}
h2{margin:0;font-family:var(--font-display);font-size:clamp(20px,2.2vw,28px);font-weight:500;letter-spacing:-.02em}
h3{margin:0 0 14px;font-size:15px;font-weight:500}
h4{margin:0 0 4px;font-size:14px;font-weight:500}
small{color:var(--warn-ink);font-family:var(--font-mono);font-size:12px;padding-left:6px}
.grid,.metrics,.zoom{display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))}
.stage,.pair span{display:grid;place-items:center;background:var(--white);border:1px solid var(--hairline)}
.stage{height:clamp(120px,18vw,200px);padding:20px}
.stage img{display:block;max-width:100%;max-height:100%;width:auto;height:auto;object-fit:contain}
.is-dark{background:var(--darkroom)!important;border-color:var(--darkroom-hairline)!important}
figcaption{text-align:center;margin-top:8px;font-size:12px;color:var(--muted)}
figure{margin:0}
.metrics{margin:20px 0 28px;padding:18px 0;border-top:1px solid var(--hairline);border-bottom:1px solid var(--hairline)}
.metrics span{display:block;font-size:12px;color:var(--muted);margin-bottom:4px}
.metrics strong{font-family:var(--font-mono);font-size:14px;font-weight:500}
.analysis{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:clamp(24px,4vw,56px)}
.table-wrap{width:100%;overflow-x:auto}
table{border-collapse:collapse;width:100%;font-size:13px}
th,td{text-align:center;border-bottom:1px solid var(--hairline);padding:10px 4px}
thead th{font-size:11px;letter-spacing:.04em;color:var(--muted);font-weight:500}
tr>*:first-child{text-align:left;font-family:var(--font-mono);font-size:12px}
.pair{display:flex;gap:4px;justify-content:center}
.pair span{width:46px;height:46px;padding:4px}
.pair img{max-width:100%;max-height:100%;object-fit:contain}
summary{cursor:pointer;font-size:13px;color:var(--muted);padding-top:14px}
summary:hover{color:var(--ink)}
.zoom{margin-top:12px;grid-template-columns:repeat(2,minmax(0,1fr))}
.zoom .stage{padding:12px;height:132px}
.zoom img{image-rendering:pixelated}
ul{list-style:none;padding:0;margin:0}
li{border-left:2px solid var(--warn-ink);padding-left:14px;margin-bottom:18px}
li p{margin:3px 0;font-size:13px;color:var(--muted)}
.action{color:var(--ink)}
strong{font-weight:600}
.compare table{margin:16px 0}
.compare .mono,.analysis th[scope=row],.analysis td{white-space:nowrap}
.compare th:nth-child(3),.compare td:nth-child(3){padding-inline:6px}
@media(max-width:520px){.compare th:last-child{width:23%}}
footer{border-bottom:0}
footer h3{font-size:14px;margin-bottom:10px}
footer p{margin:6px 0;font-size:12px;color:var(--muted);max-width:74ch}
@media(max-width:860px){.analysis{grid-template-columns:1fr}.grid,.metrics{grid-template-columns:1fr}}
@media(max-width:520px){
  .pair span{width:34px;height:34px}
  th,td{padding:8px 2px;font-size:11px}
  .table-wrap .pair{gap:2px}.pair span{width:28px;height:28px;padding:2px}
  .zoom{grid-template-columns:1fr 1fr}
}
@media print{
  @page{margin:14mm 16mm}
  body{background:#fff!important;print-color-adjust:exact;-webkit-print-color-adjust:exact}
  .controls-bar{display:none}
  .audit-article{break-inside:avoid}
}
`;

export function auditHtml(report,lang='auto') {
  const copy={...messages};
  const {marks,comparisons} = report;
  const lead = marks[0];
  return localize(`<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src data:; script-src LOCALE_HASH">
<title data-i18n>光学尺度与细节检视</title><style>${styles}</style></head>
<body>

<main class="wrap">
<input class="sr-radio" type="radio" name="audit-bg" id="bg-light" checked>
<input class="sr-radio" type="radio" name="audit-bg" id="bg-dark">
<input class="sr-radio" type="radio" name="audit-bg" id="bg-gray">
<input class="sr-radio" type="radio" name="audit-flt" id="flt-all" checked>
<input class="sr-radio" type="radio" name="audit-flt" id="flt-warn">
<section class="audit-hero">

  <div class="audit-head"><h1 data-i18n>标志检查</h1>${languageButton}</div>

  ${lead ? `<div class="hero-showcase">${pic(lead.samples.at(-1).png, lead.title,false)}</div>` : ''}
</section>
<div class="controls-bar">
  <div class="ctrl-group">
    <span class="ctrl-label" data-i18n>画布底色</span>
    <label class="ctrl-opt" for="bg-light" data-i18n>浅色</label>
    <label class="ctrl-opt" for="bg-dark" data-i18n>深色</label>
    <label class="ctrl-opt" for="bg-gray" data-i18n>灰色</label>
  </div>
  <div class="ctrl-group">
    <span class="ctrl-label" data-i18n>筛选</span>
    <label class="ctrl-opt" for="flt-all"><span data-i18n>全部</span> (${marks.length})</label>
    <label class="ctrl-opt" for="flt-warn"><span data-i18n>仅看需复核</span> (${marks.filter(m => m.findings.length > 0).length})</label>
  </div>
</div>
${comparePanel(marks,comparisons)}${marks.map((mark,i)=>markPanel(mark,i,copy)).join('')}
<footer><details><summary data-i18n>计算方法</summary>
<p data-i18n>每张样本均从原始矢量独立渲染。以参照图最高不透明度的一半为阈值，相邻或对角相接的像素视为同一块墨面，四向不通外部的空白计为孔洞。</p>
<p data-i18n>细线占比估计缩小后局部宽度不足 1 px 的墨面比例（尖角亦计入）；重心仅按不透明度加权；单色预览统一墨色并保留原有透明度。提示项用于辅助定位复核细节，刻意的不对称与满版底色请结合实际用途判断。</p>
</details></footer></main><script></script></body></html>`, {lang,messages:copy});
}
