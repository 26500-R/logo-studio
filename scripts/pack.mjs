// Packaging is entirely in memory. The CLI decides whether a destination may be written.
import {dependency, parseSvgBytes} from './svg.mjs';

const escape = s => String(s).replaceAll('&','&amp;').replaceAll('<','&lt;')
  .replaceAll('>','&gt;').replaceAll('"','&quot;');
const pad = n => String(n).padStart(2,'0');
const inks = {original: null, black: '#000000', white: '#FFFFFF'};
const names = {original:'原色', black:'单色黑', white:'反白'};
const paintNames = new Set(['fill','stroke','color','stop-color']);
const iconSizes = [16,32,48,256];

function dimensions(view, edge) {
  const [, , w, h] = view;
  return [w,h].map(n => Math.max(1, Math.round(edge * (n / Math.max(w,h)))));
}

function openTag(tag, attributes) {
  const attrs = Object.entries(attributes).map(([k,v]) => ' ' + k + '="' + escape(v) + '"');
  return '<' + tag.name + attrs.join('') + (tag.isSelfClosing ? '/>' : '>');
}

// Change presentation attributes only, never path data, text, IDs or the original bytes.
// Preserve masks and paints with intrinsic alpha via a separate SVG alpha mask.
async function inspect(mark, sharp) {
  const xml = mark.bytes.toString('utf8');
  const parser = dependency('sax').parser(true,{xmlns:true,strictEntities:true});
  const tags=[], ids=new Set(), colors=new Set(), palette=new Map(), unknown=[];
  let excluded = 0, needsMask = false;
  parser.onopentag = node => {
    if (node.local === 'mask') needsMask = true;
    if (excluded || ['mask','clipPath'].includes(node.local)) excluded++;
    const attrs = Object.fromEntries(Object.values(node.attributes).map(a=>[a.name,a.value]));
    if (attrs.id) ids.add(attrs.id);
    const paints=[];
    for (const [key,value] of Object.entries(attrs)) {
      if (!paintNames.has(key) || excluded) continue;
      const v=value.trim();
      if (/^(?:none|transparent|currentColor|inherit)$|^url\s*\(/i.test(v)) continue;
      paints.push(key);
      colors.add(v);
    }
    if (!tags.length || paints.length || node.local === 'stop') {
      tags.push({name:node.name,local:node.local,isSelfClosing:node.isSelfClosing,
        attrs,paints,start:parser.startTagPosition-1,end:parser.position});
    }
  };
  parser.onclosetag = () => { if (excluded) excluded--; };
  parser.write(xml).close();
  for (const color of colors) {
    let rgba;
    try {
      rgba=await sharp({create:{width:1,height:1,channels:4,background:color}}).raw().toBuffer();
    } catch {
      unknown.push(color);
      needsMask=true;
      continue;
    }
    if (rgba[3] !== 255) needsMask=true;
    if (rgba[3] === 0) continue;
    const hex='#'+rgba.subarray(0,rgba[3]===255 ? 3 : 4).toString('hex').toUpperCase();
    palette.set(hex,{hex,rgba:[...rgba]});
  }

  function flat(ink) {
    const parts=[];
    let pos=0;
    for (const tag of tags) {
      const a={...tag.attrs};
      for (const k of tag.paints) a[k]=ink;
      if (tag===tags[0]) {
        if (!a.fill || /^inherit$/i.test(a.fill)) a.fill=ink;
        a.color=ink;
      }
      if (tag.local==='stop' && !a['stop-color']) a['stop-color']=ink;
      parts.push(xml.slice(pos,tag.start),openTag(tag,a));
      pos=tag.end;
    }
    return Buffer.from(parts.join('')+xml.slice(pos));
  }

  function masked(ink) {
    const root=tags[0], [x,y,w,h]=mark.view;
    let id='logo-alpha';
    while (ids.has(id)) id+='x';
    const box=' x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"';
    const nested=openTag(root,{...root.attrs,x,y,width:w,height:h})+xml.slice(root.end);
    return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+mark.view.join(' ')+'">'+
      '<title>'+escape(mark.title)+'</title><desc>'+escape(mark.desc)+'</desc>'+
      '<defs><mask id="'+id+'" mask-type="alpha" maskUnits="userSpaceOnUse"'+box+'>'+nested+
      '</mask></defs><rect'+box+' fill="'+ink+'" mask="url(#'+id+')"/></svg>');
  }

  // A declared colour may behave differently across renderers. Verify the actual
  // silhouettes, including alpha, before describing either variant as usable.
  const [w,h]=dimensions(mark.view,256);
  const raw=art=>sharp(art.atSize(w,h),{failOn:'error'}).ensureAlpha().raw().toBuffer();
  const original=await raw(mark), variants={original:mark};
  const valid=async build=>{
    for (const [key,level] of [['black',0],['white',255]]) {
      const art=parseSvgBytes(build(inks[key]),key+'.svg');
      const out=await raw(art);
      if (out.length!==original.length) return false;
      for (let i=0;i<out.length;i+=4) {
        if (Math.abs(out[i+3]-original[i+3])>2) return false;
        if (out[i+3]>8) for (let c=0;c<3;c++) if (Math.abs(out[i+c]-level)>2) return false;
      }
      variants[key]=art;
    }
    return true;
  };
  if (!needsMask && !(await valid(flat))) needsMask=true;
  if (needsMask && !(await valid(masked))) {
    throw Error(mark.name+': unable to preserve opacity in monochrome. Supply a simplified transparent mark.');
  }
  let coverage=0, brightness=0;
  for (let i=0;i<original.length;i+=4) {
    const a=original[i+3];
    coverage+=a;
    brightness+=a*(0.21*original[i]+0.72*original[i+1]+0.07*original[i+2]);
  }
  const opaque=coverage===255*w*h, lightInk=brightness>coverage*170;
  return {palette:[...palette.values()],unknown,needsMask,opaque,lightInk,variants};
}

// A standards-based ICO directory with PNG frames. 0 encodes 256 pixels.
function favicon(frames) {
  const header=Buffer.alloc(6+16*frames.length);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(frames.length,4);
  let offset=header.length;
  frames.forEach((image,i)=>{
    const p=6+i*16;
    header[p]=header[p+1]=iconSizes[i]%256;
    header.writeUInt16LE(1,p+4);
    header.writeUInt16LE(32,p+6);
    header.writeUInt32LE(image.length,p+8);
    header.writeUInt32LE(offset,p+12);
    offset+=image.length;
  });
  return Buffer.concat([header,...frames]);
}

function proof(title, entries) {
  const sections=entries.map(entry=>{
    const {folder,number,colors}=entry;
    const views=Object.keys(inks).map(key=>{
      const path=folder+'/svg/'+key+'.svg';
      const tone=key==='white' || (key==='original' && entry.lightInk) ? ' dark' : '';
      return '<figure><a class="proof'+tone+'" href="'+path+'"><img alt="'+names[key]+'" src="'+path+'"></a>'+
        '<figcaption><a href="'+path+'" download>'+names[key]+' SVG</a>　'+entry.files
          .filter(f=>f.variant===key && f.path.endsWith('.png'))
          .map(f=>'<a href="'+f.path+'" download>'+f.width+'×'+f.height+'</a>').join('　')+'</figcaption></figure>';
    }).join('');
    const swatches=colors.map(({hex,rgba,token})=>
      '<li><i style="background:'+hex+'"></i><div><b>'+hex+'</b><br>RGB '+rgba.slice(0,3).join(' · ')+
      (rgba[3]===255?'':'　A '+rgba[3]+'/255')+'<br>'+token+'</div></li>').join('');
    return '<section><h2><span>'+number+'</span>'+escape(entry.title)+'</h2><p>'+escape(entry.description)+'</p>'+
      '<div class="row">'+views+'</div><ul>'+swatches+'</ul>'+
      (entry.favicon ? '<p><a href="'+folder+'/favicon.ico" download>网站图标　16 / 32 / 48 / 256 px</a></p>' : '')+
      entry.notes.map(n=>'<p>'+escape(n)+'</p>').join('')+'</section>';
  }).join('');
  return `<!doctype html>
<html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · 标志交付</title><style>
*{box-sizing:border-box}body{margin:auto;max-width:1140px;padding:4vw 5vw;color:#1f302f;background:#f5f4ef;font:15px/1.6 system-ui,sans-serif;overflow-wrap:anywhere}
h1,h2,p,figure{margin:0}h1{font-size:clamp(30px,5vw,58px);line-height:1.2;letter-spacing:-.025em}h2{font-size:23px}
h2 span,footer,header{font:12px/1.6 ui-monospace,monospace;letter-spacing:.1em;color:#566663}header{margin-bottom:16px}h2 span{margin-right:16px}
p{margin-top:8px;color:#475755}section{margin:36px 0;border-top:1px solid #cbd2cd;padding-top:24px}
.row{margin-top:24px;display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:14px}
.proof{aspect-ratio:4/3;display:grid;place-items:center;background:white;grid-template:100%/100%}.dark{background:#1c2729}
img{width:68%;height:58%;object-fit:contain;display:block}figcaption{font-size:13px;margin:10px 0}
a{color:inherit;text-underline-offset:3px;text-decoration-color:#98aaa3;display:inline-block}a:hover{color:#00775e}
ul{display:flex;gap:18px 28px;flex-wrap:wrap;list-style:none;margin:16px 0;padding:0}
li{display:flex;gap:12px;align-items:center;font:12px/1.6 ui-monospace,monospace}i{width:54px;height:54px;border-radius:50%;border:1px solid #0001}b{font-size:14px}
@media(max-width:670px){.row{grid-template-columns:1fr}}
@media print{section{break-inside:avoid}*{print-color-adjust:exact;-webkit-print-color-adjust:exact}}
</style></head><body>
<header>标志交付　/　${entries.length} 份源稿</header><h1>${escape(title)}</h1>
<p>点击图形查看 SVG，点击尺寸下载 PNG。下方列出源稿中声明的颜色。<a href="colors.css" download>下载 CSS 色值</a></p>
${sections}
<footer>PNG 沿用原稿透明度。反白图置于深底预览。请在实际尺寸检查自动单色版的细节。</footer>
</body></html>`;
}

export async function pack(marks,{sizes,title}={}) {
  const JSZip=dependency('jszip'), sharp=dependency('sharp'), zip=new JSZip();
  const edges=[...new Set((Array.isArray(sizes)?sizes:String(sizes??'16,32,128,512,1024').split(',')).map(Number))];
  if (!marks.length || !edges.length || edges.some(n=>!Number.isInteger(n)||n<1||n>4096))
    throw Error('Supply one or more marks and valid PNG sizes from 1 to 4096');
  title=title?.trim() || marks[0].title;
  const entries=[], css=[':root {'];
  for (const [index,mark] of marks.entries()) {
    const number=pad(index+1);
    const stem=mark.name.slice(0,-4).normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu,'-');
    const base=stem.startsWith(number+'-') ? stem.slice(number.length+1) : stem;
    const folder=number+'-'+([...base].slice(0,36).join('')||'logo');
    const {palette,unknown,needsMask,opaque,lightInk,variants}=await inspect(mark,sharp);
    const colors=palette.map((c,i)=>({...c,token:'--logo-'+number+'-color-'+pad(i+1)}));
    for (const c of colors) css.push('  '+c.token+': '+c.hex+';');
    const files=[], notes=[...mark.warnings];
    if (opaque) notes.push('源稿覆盖整个画布，纯色版可能只剩底板，请另备无底标志。');
    if (needsMask) notes.push('黑白版使用 SVG alpha 蒙版，请核对导入目标软件后的透明度。');
    if (unknown.length) notes.push('部分颜色未提取，详见 manifest.json。');
    if (!colors.length) notes.push('无可提取的显式颜色，请核对 SVG 的默认填色或继承色。');
    const add=(name,bytes,details)=>{
      const path=folder+'/'+name;
      files.push({path,bytes:bytes.length,...details});
      zip.file(path,bytes,{compression:path.endsWith('.svg')?'DEFLATE':'STORE'});
    };
    const square=mark.view[2]===mark.view[3], frames=new Map();
    for (const [key,art] of Object.entries(variants)) {
      const original=key==='original';
      add('svg/'+key+'.svg',art.bytes,{
        variant:key,usage:original?'原始可编辑源稿':key==='black'?'浅底单色矢量':'深底反白矢量'});
      const render=async edge=>{
        const [w,h]=dimensions(mark.view,edge);
        const svg=art.atSize(w,h);
        const {data,info}=await sharp(svg,{failOn:'error'}).ensureAlpha().png().toBuffer({resolveWithObject:true});
        if (info.width!==w || info.height!==h) throw Error('Unexpected PNG dimensions for '+mark.name);
        return data;
      };
      for (const edge of edges) {
        const [width,height]=dimensions(mark.view,edge);
        const png=await render(edge);
        add('png/'+key+'-'+edge+'.png',png,{variant:key,width,height,usage:names[key]+'屏幕位图'});
        if (original && square && iconSizes.includes(edge)) frames.set(edge,png);
      }
      if (original && square) {
        for (const edge of iconSizes) if (!frames.has(edge)) frames.set(edge,await render(edge));
        add('favicon.ico',favicon(iconSizes.map(n=>frames.get(n))),{
          variant:key,usage:'网站图标',sizes:iconSizes});
      }
    }
    entries.push({number,folder,source:mark.name,title:mark.title,description:mark.desc,viewBox:mark.view,
      favicon:square,lightInk,colors,unresolvedColors:unknown,notes,files});
  }
  css.push('}','');
  zip.file('colors.css',css.join('\n'));
  zip.file('index.html',proof(title,entries));
  zip.file('manifest.json',JSON.stringify({title,pngLongEdges:edges,marks:entries},null,2)+'\n');
  return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6},platform:'DOS'});
}
