import {readFileSync} from 'node:fs';
import {dependency} from './svg.mjs';
import {audit} from './audit.mjs';

const escape=v=>String(v).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const data=png=>'data:image/png;base64,'+png.toString('base64');
const asset=n=>readFileSync(new URL('../assets/'+n,import.meta.url),'utf8');
const id=i=>i<26?'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i]:String(i+1);
const papers=['#f6f5ee','#171719'];
const inks=['#191919','#ffffff'];
const hex=n=>Math.round(n).toString(16).padStart(2,'0');
const label=(m)=>m.view[2]/m.view[3]>1.35?'宽标':'图形';
function dims(m,w,h){
  const [, ,x,y]=m.view,f=Math.min(w/x,h/y);
  return [Math.max(1,Math.round(x*f)),Math.max(1,Math.round(y*f))];
}
async function render(m,W,H){
  const sharp=dependency('sharp');
  const [width,height]=dims(m,W,H);
  const raster=sharp(m.atSize(width,height),{failOn:'error'}).ensureAlpha().toColourspace('srgb');
  const pixels=await raster.clone().raw().toBuffer();
  let l=0,total=0;const histogram=new Map(), mono=Buffer.from(pixels);
  for(let i=0;i<pixels.length;i+=4){
    if(!pixels[i+3])continue;
    const [r,g,b,a]=pixels.subarray(i,i+4);
    l+=(.2126*r+.7152*g+.0722*b)*a;total+=a;
    mono[i]=mono[i+1]=mono[i+2]=21;
    if(a>=200){const key=r*65536+g*256+b;if(histogram.has(key)||histogram.size<2048)histogram.set(key,(histogram.get(key)||0)+1)}
  }
  const tone=l/total>152?1:0;
  const colors=[...histogram].sort((a,b)=>b[1]-a[1]).reduce((out,entry)=>{
    const v=entry[0];
    if(out.length<4&&!out.some(([a])=>Math.hypot((v>>16)-(a>>16),(v>>8&255)-(a>>8&255),(v&255)-(a&255))<22))out.push(entry);
    return out;
  },[]).map(([v])=>'#'+hex(v>>16)+hex(v>>8&255)+hex(v&255));
  return {width,height,tone,colors,png:await raster.png().toBuffer(),mono:await sharp(mono,{raw:{width,height,channels:4}}).png().toBuffer()};
}
function layout(marks){
  const wide=marks.filter(m=>m.view[2]/m.view[3]>2.25).length>marks.length/2;
  const n=marks.length;
  const cols=n===1||(n===3&&marks.some(m=>m.view[2]/m.view[3]>1.35))?1:n===3?3:n===2||n===4||wide?2:3;
  return {cols,w:cols===1?1520:cols===2?870:594,h:wide?340:510};
}
async function sheet(marks,baked,mono){
  const sharp=dependency('sharp'),{cols,w,h}=layout(marks),rows=Math.ceil(marks.length/cols);
  const jobs=[];
  baked.forEach((art,i)=>{
    const row=Math.floor(i/cols),span=Math.min(cols,marks.length-row*cols);
    const x=Math.round((i%cols+(cols-span)/2)*w),y=row*h,j=mono?0:art.tone;
    jobs.push({left:x,top:y,input:Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w-1}" height="${h-1}" fill="${papers[j]}"/><text x="22" y="34" font-family="Arial,sans-serif" font-size="20" font-weight="bold" fill="${inks[j]}">(${id(i)})</text></svg>`)});
    jobs.push({left:x+Math.round((w-art.width)/2),top:y+Math.round((h-art.height)/2),input:mono?art.mono:art.png});
  });
  return sharp({create:{width:cols*w,height:rows*h,channels:3,background:marks.length%cols?'#f6f5ee':'#989793'}}).composite(jobs).png().toBuffer();
}
const blurb='只比较轮廓与节奏，确认喜欢哪一处再展开说明。';
function proofs(mark,art){
  const [,,w,h]=mark.view,sizes=w/h>1.35?[240,120,80]:[48,32,24,16];
  return sizes.map(s=>{const [x,y]=dims(mark,s,s);return `<figure><img alt="" width="${x}" height="${y}" src="${data(art.png)}"><figcaption>${x} × ${y}</figcaption></figure>`}).join('');
}
function overview(marks,art,title,mono,isGuide){
  const {cols}=layout(marks);
  const group=(mono)=>`<div class="grid" style="--columns:${cols}">${art.map((a,i)=>`<figure class="cell t${mono?0:a.tone} ${cols===1?'long':''}"><b>(${id(i)})</b><img alt="方向 ${id(i)}" src="${data(mono?a.mono:a.png)}"></figure>`).join('')}</div>`;
  return `<div class="bar"><strong>${isGuide?'IDENTITY / 03':'TYPE & MARK / 03'}</strong><span>${String(art.length).padStart(2,'0')}  /  ${isGuide?'ASSETS':'STUDIES'}</span></div><header><h1>${escape(title)}</h1><p>${isGuide?'按使用位置选择版本。以原始 SVG 作为制作依据。':blurb}</p></header>${group(mono)}
  <details><summary>${mono?'对照原色':'黑白轮廓对照'}　＋</summary>${group(!mono)}<p>黑白预览按透明度合并颜色。带实心底板的图会失去内部层次。</p></details>`;
}
function notes(marks,art,isGuide,report){
  return marks.map((m,i)=>{
    const a=art[i],b=report.marks[i],warn=b.findings.map(f=>f.label).slice(0,3);
    const role=m.view[2]/m.view[3]>1.35?'整词优先看阅读顺序、相邻字母和最窄的孔。':'先看独立剪影，再检查间隙和拐角。';
    return `<article><h2>${id(i)}　${escape(m.title)}</h2><p>${escape(m.desc||role)}</p>
    <div class="strip t${a.tone}">${proofs(m,a)}</div>
    ${isGuide?`<p>${label(m)} · viewBox ${m.view.join(' ')}。预览按等比缩放，图下数字是测试尺寸，实际最小尺寸经投放验证后再定。</p>
    <div class="samples">${a.colors.map(c=>`<span><i style="background:${c}"></i>${c.toUpperCase()}</span>`).join('')}</div>
    <p>以上为高覆盖度像素的常见屏幕颜色。渐变或透明色另核对源稿。不要用近似字形替代定制轮廓。</p>`:''}
    ${warn.length?`<p class="warn">复核　${escape(warn.join(' / '))}</p>`:''}</article>`;
  }).join('');
}
async function pdf(marks,art,title){
  const {PDFDocument,loadImage}=dependency('@napi-rs/canvas'), doc=new PDFDocument();
  for(const [i,m] of marks.entries()){
    const a=art[i],c=doc.beginPage(900,650);
    const text=(s,x,y,size,color='#181818')=>{c.fillStyle=color;c.font=size+'px "Arial", "Microsoft YaHei", sans-serif';c.fillText(String(s),x,y,800)};
    c.fillStyle='#f5f5ef';c.fillRect(0,0,900,650);
    text('IDENTITY    /    '+id(i)+'    /    '+m.name,42,48,15);
    text(title===m.title?title:title+'    /    '+m.title,42,99,32);
    c.fillStyle=papers[a.tone];c.fillRect(42,130,816,316);
    const [w,h]=dims(m,716,247);c.drawImage(await loadImage(a.png),450-w/2,288-h/2,w,h);
    text((m.desc||'').slice(0,88),42,474,15);
    a.colors.forEach((color,j)=>{c.fillStyle=color;c.fillRect(42+j*185,500,37,37);text(color.toUpperCase(),92+j*185,526,16)});
    text('sRGB samples   /   '+label(m)+'   /   '+(label(m)==='宽标'?'240 · 120 · 80':'48 · 32 · 24 · 16')+' px 试读，最小宽度按场景核定',42,577,16);
    text('保持长宽比。起始留白建议为短边的 1/4，按载体校正。勿加描边、拉伸或替换字形。',42,608,15);
    doc.endPage();
  }
  return doc.close();
}
export async function present(marks,{title,format,mode,mono=false,motion=false}){
  if(!marks.length||marks.length>24)throw Error('Use 1–24 marks per presentation');
  const {w,h}=layout(marks), art=[];
  for(const m of marks)art.push(await render(m,...(format==='png'?[w*.80,h*.66]:[1480,680])));
  if(format==='png')return sheet(marks,art,mono);
  if(format==='pdf')return pdf(marks,art,title);
  const guide=mode==='guide';
  const html=overview(marks,art,title,mono,guide);
  let extra='';
  if(mode==='gallery'){
    const entries=marks.map(m=>({title:m.title,desc:m.desc,name:m.name,src:'data:image/svg+xml;base64,'+m.bytes.toString('base64')}));
    const data=JSON.stringify({title,entries}).replaceAll('<','\\u003c');
    extra=`<script type="application/json" id="gallery">${data}</script>`+
      marks.map((m,i)=>`<article><h2>${id(i)}　${escape(m.title)}</h2><p>${escape(m.desc)}</p><a href="${entries[i].src}" download="${escape(m.name)}">SVG ↓</a>　<a download="${escape(m.name.slice(0,-4))}.png" href="${'data:image/png;base64,'+art[i].png.toString('base64')}">PNG ↓</a></article>`).join('');
    if(motion)extra+=`<div class="optional"><canvas></canvas><img alt="A" src="${'data:image/png;base64,'+art[0].png.toString('base64')}"></div><script>${asset('motion.js')}\nwindow.logoMotion(document.querySelector('canvas'),'corner')</script>`;
  } else {
    const report=await audit(marks,marks.every(x=>label(x)==='宽标')?[80,120,240]:undefined);
    const same=report.comparisons.filter(c=>c.iouPct>=85);
    const info=same.map(c=>id(c.left)+' / '+id(c.right)+'　'+c.iouPct+'%').join('，');
    const detail=notes(marks,art,guide,report);
    extra=`<details ${guide?'open':''}><summary>${guide?'版本、色样与尺寸':'查看构思与尺寸试读'}　＋</summary>
      ${info?`<p class="warn">轮廓相近　${escape(info)}。请确认有无同一方向下的变化稿。重合率只比较当前输入。</p>`:''}
      ${detail}</details>`;
    if(guide)extra+=`<article><h2>组合与留白</h2><p>从标志可见短边的四分之一开始试留白，相邻元素密集时适当加大。保持原比例，不拉伸、不加描边。优先用专门的小尺寸符号替代缩小的长字标。深底、浅底和反白版分开检查。以上为试用建议，实际使用以审定版本为准。</p></article>`;
  }
  return asset('proof.html').replace(/@@(TITLE|CONTENT)@@/g,(_,key)=>key==='TITLE'?escape(title):html+extra)+
    '\n<!--\n'+readFileSync(new URL('../LICENSE.txt',import.meta.url),'utf8')+'-->\n';
}

