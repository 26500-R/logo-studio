// Image analysis stays local. Only approved static SVG and decoded, single-frame bitmaps.
import {readFileSync,statSync} from 'node:fs';
import {basename,extname} from 'node:path';
import {dependency,parseLogo,parseSvgBytes} from './svg.mjs';

const maxSide=1536;
const round=(n,d=3)=>Number(n.toFixed(d));
const hex=c=>'#'+c.map(n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();
const json=x=>JSON.stringify(x,null,2)+'\n';
const escape=s=>String(s).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const norm=(a,b)=>(a[0]-b[0])**2+(a[1]-b[1])**2+(a[2]-b[2])**2;

async function inspect(file,allowSvg=true) {
  const ext=extname(file).toLowerCase();
  if (allowSvg&&ext==='.svg') {
    const mark=parseLogo(file);
    return {file,mark,w:mark.view[2],h:mark.view[3]};
  }
  const format=({'.png':'png','.webp':'webp','.jpg':'jpeg','.jpeg':'jpeg'})[ext];
  if (!format) throw Error('Expected PNG, JPEG, WebP'+(allowSvg?' or static SVG':''));
  if (statSync(file).size>32*1024*1024) throw Error('Bitmap exceeds 32 MiB');
  const buf=readFileSync(file);
  // Check the signature before handing the buffer to a multi-format decoder.
  if (!(format==='png'&&buf.subarray(0,8).toString('hex')==='89504e470d0a1a0a'||
      format==='jpeg'&&buf.subarray(0,3).toString('hex')==='ffd8ff'||
      format==='webp'&&buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,12)==='WEBP'))
    throw Error('Bitmap signature does not match file extension');
  const image=dependency('sharp')(buf,{limitInputPixels:25000000,failOn:'error'});
  const m=await image.metadata();
  if (m.format!==format||m.pages>1||!m.width||!m.height) throw Error('Use a single-frame bitmap');
  const swap=m.orientation>=5&&m.orientation<=8;
  return {file,image,w:swap?m.height:m.width,h:swap?m.width:m.height};
}
const dims=({w,h},side)=>[w,h].map(n=>Math.max(1,Math.round(n/Math.max(w,h)*side)));
const sideOf=s=>s.mark?1024:Math.min(maxSide,Math.max(s.w,s.h));

async function raster(s,side=sideOf(s)) {
  const [w,h]=dims(s,side);
  const image=s.mark?dependency('sharp')(s.mark.atSize(w,h),{failOn:'error'}):
    s.image.rotate().resize(w,h,{fit:'fill'});
  const {data:p,info}=await image.toColourspace('srgb').ensureAlpha().raw().toBuffer({resolveWithObject:true});
  if (info.width!==w||info.height!==h||info.channels!==4) throw Error('Unexpected render dimensions');
  return {w,h,p};
}

// Five-bit color bins bound the cost of weighted Lloyd iterations.
// Keep original channel means in each bucket to preserve flat original colors.
function colorsOf({p},count,threshold) {
  const limit=count??5;
  if (!Number.isInteger(limit)||limit<1||limit>8) throw Error('Use --colors 1 to 8');
  const bins=new Array(32768),key=i=>(p[i]>>3)<<10|(p[i+1]>>3)<<5|(p[i+2]>>3);
  let total=0;
  for(let i=0;i<p.length;i+=4) {
    const weight=p[i+3];
    if (weight<threshold) continue;
    const b=bins[key(i)]??={sum:[0,0,0],mass:0};
    b.mass+=weight;total+=weight;
    for(let c=0;c<3;c++) b.sum[c]+=weight*p[i+c];
  }
  if (!total) throw Error('No pixels at or above alpha '+threshold);
  const samples=bins.filter(Boolean).sort((a,b)=>b.mass-a.mass);
  for(const b of samples) b.mean=b.sum.map(v=>v/b.mass);
  const centers=[samples[0].mean];
  for(let k=1;k<limit;k++) {
    let best=0,selected;
    for(const b of samples) {
      b.d=Math.min(b.d??Infinity,norm(b.mean,centers[k-1]));
      if (b.d<24*24||b.mass<total*.0004) continue;
      const value=Math.sqrt(b.mass)*b.d;
      if (value>best) {selected=b;best=value}
    }
    if (!selected) break;
    centers.push(selected.mean);
  }
  const groups=centers.map((mean,id)=>({mean,id}));
  for(let pass=0;pass<12;pass++) {
    for(const g of groups) {g.sum=[0,0,0];g.mass=0}
    let changed=false;
    for(const b of samples) {
      let nearest,dist=Infinity;
      for(const g of groups) {
        const d=norm(g.mean,b.mean);
        if(d<dist) {dist=d;nearest=g}
      }
      if (b.group!==nearest) changed=true;
      b.group=nearest;
      nearest.mass+=b.mass;
      for(let c=0;c<3;c++) nearest.sum[c]+=b.sum[c];
    }
    if(!changed) break;
    for(const g of groups) if(g.mass) g.mean=g.sum.map(x=>x/g.mass);
  }
  const palette=groups.filter(g=>g.mass).sort((a,b)=>b.mass-a.mass).map((g,i)=>{
    g.id=i+1;
    const rgb=g.mean.map(Math.round);
    return {hex:hex(rgb),rgb,coveragePct:round(100*g.mass/total)};
  });
  return {palette,label:i=>p[i*4+3]<threshold?0:bins[key(i*4)].group.id};
}
function swatch(item) {
  const [r,g,b]=item.rgb.map(v=>v/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4);
  const y=.2126*r+.7152*g+.0722*b;
  const l=Math.cbrt(.4122214708*r+.5363325363*g+.0514459929*b);
  const m=Math.cbrt(.2119034982*r+.6806995451*g+.1073969566*b);
  const s=Math.cbrt(.0883024619*r+.2817188376*g+.6299787005*b);
  const L=.2104542553*l+.793617785*m-.0040720468*s;
  const A=1.9779984951*l-2.428592205*m+.4505937099*s;
  const B=.0259040371*l+.7827717662*m-.808675766*s;
  const C=Math.hypot(A,B),hue=C<.0001?0:(Math.atan2(B,A)*180/Math.PI+360)%360;
  return {...item,oklch:'oklch('+round(100*L,2)+'% '+round(C,4)+' '+round(hue,2)+')',
    contrastOnBlack:round((y+.05)/.05,2),contrastOnWhite:round(1.05/(y+.05),2)};
}
export async function palette(file,{colors}={}) {
  const image=await raster(await inspect(file));
  const swatches=colorsOf(image,colors,1).palette.map(swatch);
  return json({source:basename(file),width:image.w,height:image.h,colors:swatches,
    css:':root { '+swatches.map((c,i)=>'--ink-'+(i+1)+': '+c.hex+';').join(' ')+' }'});
}

// Trace directed lattice edges with ink on the right. At diagonal contact, turn
// right first so the polygons touch at one vertex rather than crossing.
function boundaries(labels,w,h,id,work) {
  const stride=w+1,edges=new Uint8Array(stride*(h+1));
  const step=[1,stride,-1,-stride];
  function add(i,d) {
    if(++work.edges>180000) throw Error('Too many edges for a flat mark. Reduce input detail or colors.');
    edges[i]|=1<<d;
  }
  for(let i=0;i<labels.length;i++) {
    if (labels[i]!==id) continue;
    const x=i%w,v=i+Math.floor(i/w);
    if(labels[i-w]!==id) add(v,0);
    if(x===w-1||labels[i+1]!==id) add(v+1,1);
    if(labels[i+w]!==id) add(v+stride+1,2);
    if(!x||labels[i-1]!==id) add(v+stride,3);
  }
  const loops=[];
  for(let start=0;start<edges.length;start++) while(edges[start]) {
    if (++work.rings>4096) throw Error('Too many regions. Use a flat-color image or fewer colors.');
    let v=start,d=0;
    while(!(edges[v]&(1<<d))) d++;
    const points=[];
    do {
      edges[v]&=~(1<<d);
      v+=step[d];
      if(v===start) {points.push([v%stride,Math.floor(v/stride)]);break}
      const prev=d;
      d=[(d+1)%4,d,(d+3)%4].find(k=>edges[v]&(1<<k));
      if(d===undefined) throw Error('Open boundary');
      if(d!==prev) points.push([v%stride,Math.floor(v/stride)]);
    } while(v!==start);
    loops.push(points);
  }
  return loops;
}
const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
function simplify(pts,tolerance,work) {
  if(!tolerance||pts.length<=4) return pts;
  const n=pts.length;
  let far=0;
  for(let i=1;i<n;i++) if(distance(pts[i],pts[0])>distance(pts[far],pts[0])) far=i;
  const keep=new Uint8Array(n),stack=[[0,far],[far,n]];
  keep[0]=keep[far]=1;
  while(stack.length) {
    const [a,b]=stack.pop();
    if ((work.checks+=b-a)>12000000) throw Error('Contour too complex. Reduce input resolution.');
    const [x,y]=pts[a], dx=pts[b%n][0]-x,dy=pts[b%n][1]-y;
    const dd=(dx*dx+dy*dy)||1;
    let best=tolerance*tolerance,idx=-1;
    for(let i=a+1;i<b;i++) {
      const u=pts[i][0]-x,v=pts[i][1]-y;
      const t=Math.max(0,Math.min(1,(u*dx+v*dy)/dd));
      const d=(u-t*dx)**2+(v-t*dy)**2;
      if(d>best) {idx=i;best=d}
    }
    if(idx!==-1) {keep[idx]=1;stack.push([a,idx],[idx,b])}
  }
  const result=pts.filter((p,i)=>keep[i]);
  return result.length<3?pts:result;
}
function pathData(pts,smooth) {
  const n=pts.length;
  if(!smooth||n<5) return 'M'+pts.join('L')+'Z';
  // Trim only gentle corners. Quadratic handles stay on the polygon legs;
  // hard corners and narrow notches retain their exact vertex.
  const arcs=pts.map((p,i)=>{
    const prev=pts[(i+n-1)%n],next=pts[(i+1)%n],a=distance(p,prev),b=distance(p,next);
    const cos=((p[0]-prev[0])*(next[0]-p[0])+(p[1]-prev[1])*(next[1]-p[1]))/(a*b);
    const trim=Math.min(a*.47,b*.47,16);
    const offset=(q,f)=>p.map((v,k)=>round(v+(q[k]-v)*f,2));
    return cos>.65 && trim>=.5 ? offset(prev,trim/a)+'Q'+p+' '+offset(next,trim/b) : p.join(',');
  });
  return 'M'+arcs.join('L')+'Z';
}
export async function trace(file,{colors=3,tolerance=.85,smooth=false}={}) {
  if(!Number.isFinite(tolerance)||tolerance<0||tolerance>8) throw Error('Use --tolerance 0 to 8');
  const source=await inspect(file,false);
  const img=await raster(source),{w,h}=img;
  const {palette,label}=colorsOf(img,colors,128);
  const labels=new Uint8Array(w*h);
  for(let i=0;i<labels.length;i++) labels[i]=label(i);
  const work={rings:0,edges:0,checks:0};
  const paths=palette.map(({hex},i)=>{
    const contours=boundaries(labels,w,h,i+1,work).map(pts=>pathData(simplify(pts,tolerance,work),smooth));
    return '  <path id="ink-'+(i+1)+'" fill="'+hex+'" fill-rule="evenodd" d="'+contours.join('')+'"/>';
  });
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+w+' '+h+'">\n'+
    '  <title>Flat color study</title>\n  <desc>Alpha cutoff 128. '+work.rings+' contours in '+paths.length+' color layers.</desc>\n'+paths.join('\n')+'\n</svg>\n';
  parseSvgBytes(Buffer.from(svg));
  return svg;
}

function align(image,w,h) {
  const x=Math.floor((w-image.w)/2), y=Math.floor((h-image.h)/2);
  if(image.w===w&&image.h===h) return image.p;
  const out=Buffer.alloc(w*h*4);
  for(let row=0;row<image.h;row++) image.p.copy(out,((row+y)*w+x)*4,row*image.w*4,(row+1)*image.w*4);
  return out;
}
function holes(rgba,w,h) {
  const seen=new Uint8Array(w*h),stack=new Uint32Array(w*h);
  let count=0,n=0;
  function add(i) {
    if(!seen[i]&&rgba[4*i+3]<128) {stack[n++]=i;seen[i]=1}
  }
  for(let j=0;j<seen.length;j++) {
    add(j);
    if(!n) continue;
    let outside=false;
    while(n) {
      const i=stack[--n],x=i%w;
      if(i<w||i>=w*(h-1)||!x||x===w-1) outside=true;
      if(i>=w) add(i-w);
      if(i<w*(h-1)) add(i+w);
      if(x) add(i-1);
      if(x<w-1) add(i+1);
    }
    if(!outside) count++;
  }
  return count;
}
function colorRegions(a,b) {
  // Group by the reference colors only. A shifted pixel and a recolored pixel
  // are different outcomes, even when total silhouette overlap is unchanged.
  const {palette,label}=colorsOf({p:a},5,128);
  const result=palette.map(({hex})=>({hex,pixels:0,missing:0,changed:0}));
  for(let i=0;i<a.length;i+=4) {
    if(a[i+3]<128) continue;
    const region=result[label(i/4)-1];
    region.pixels++;
    if(b[i+3]<128) region.missing++;
    else if(rgbChange(a,b,i)>=16) region.changed++;
  }
  return result;
}
function rgbChange(a,b,i) {
  return (Math.abs(a[i]-b[i])+Math.abs(a[i+1]-b[i+1])+Math.abs(a[i+2]-b[i+2]))/3;
}
export async function compare(file1,file2,{format='html'}={}) {
  if(!['html','json'].includes(format)) throw Error('Compare supports html or json');
  const sources=await Promise.all([inspect(file1),inspect(file2)]);
  const rasters=sources.filter(s=>!s.mark);
  const side=rasters.length?Math.max(...rasters.map(sideOf)):1024;
  const imgs=await Promise.all(sources.map(s=>raster(s,side)));
  const w=Math.max(...imgs.map(im=>im.w)),h=Math.max(...imgs.map(im=>im.h));
  const [a,b]=imgs.map(im=>align(im,w,h));
  const heat=Buffer.alloc(w*h*4);
  let intersection=0,union=0,missing=0,extra=0,delta=0,changed=0,alpha=0;
  for(let i=0;i<heat.length;i+=4) {
    const aa=a[i+3],ba=b[i+3],u=aa>=128,v=ba>=128;
    if(!u&&!v) continue;
    union++;
    alpha+=Math.abs(aa-ba);
    if(u&&v) {
      intersection++;
      const d=rgbChange(a,b,i);
      delta+=d;
      if(d>=16) changed++;
      const mix=Math.min(1,d/65);
      heat[i]=Math.round(40+215*mix);heat[i+1]=Math.round(38+164*mix);heat[i+2]=52;
    } else if(u) {
      missing++;heat[i]=255;heat[i+1]=65;heat[i+2]=100;
    } else {
      extra++;heat[i]=3;heat[i+1]=205;heat[i+2]=239;
    }
    heat[i+3]=255;
  }
  if (!union) throw Error('Both inputs have empty silhouettes at alpha 128');
  const raw={width:w,height:h,channels:4};
  async function png(bytes) {
    return 'data:image/png;base64,'+(await dependency('sharp')(bytes,{raw}).png().toBuffer()).toString('base64');
  }
  const info=(s,buf)=>({name:basename(s.file),width:s.w,height:s.h,holes:holes(buf,w,h)});
  const report={reference:info(sources[0],a),candidate:info(sources[1],b),
    width:w,height:h,alphaThreshold:128,intersection,union,missing,extra,
    iouPct:round(100*intersection/union),meanAlphaChange:round(alpha/union),
    meanRgbChange:intersection?round(delta/intersection):null,changedColorPixels:changed,
    regions:missing+intersection?colorRegions(a,b):[],heatmap:await png(heat)};
  if(format==='json') return json(report);
  const panels=[['01 / 原图',await png(a),file1],['02 / 候选',await png(b),file2],['03 / 差异',report.heatmap,'']];
  return '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">'+
    '<title>轮廓与色差</title><style>body{margin:4vw;font:16px/1.7 system-ui,sans-serif;color:#171622;background:#f4f2ea}header{font-size:13px;font-weight:700}h1{font-size:clamp(34px,6vw,104px);letter-spacing:-.04em;line-height:1.1;margin:.3em 0}.panels{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(280px,100%),1fr));gap:12px}figure{margin:0}img{width:100%;aspect-ratio:1;object-fit:contain;background:repeating-conic-gradient(#eee 0 25%,white 0 50%) 0/16px 16px}figcaption{overflow-wrap:anywhere}i{display:inline-block;width:.8em;height:.8em;margin-right:.4em}small{display:block;max-width:68em}b{font-weight:700;margin-right:1em}</style>'+
    '<header>LOGO GENERATOR 3.0　 /　 COMPARE　 /　 '+w+' × '+h+'</header><h1>'+report.iouPct+'% 轮廓重合</h1>'+
    '<p><b>封闭孔洞 '+report.reference.holes+' → '+report.candidate.holes+'</b><b>重合区平均 RGB 通道差 '+(report.meanRgbChange??'无重合区')+'</b><b>显著变色 '+changed+' px</b></p><div class="panels">'+
    panels.map(([label,url,f])=>'<figure><img src="'+url+'" alt="'+label+'"><figcaption><b>'+label+'</b>'+escape(basename(f))+'</figcaption></figure>').join('')+
    '</div><p><i style="background:#ff4164"></i>缺失 '+missing+' px　<i style="background:#03cdef"></i>新增 '+extra+' px　<i style="background:#ffc934"></i>越黄，重合区颜色差异越大</p>'+
    report.regions.map(c=>'<div><i style="background:'+c.hex+'"></i><b>'+c.hex+'</b>'+c.pixels+' px　缺失 '+c.missing+'　显著变色 '+c.changed+'</div>').join('')+
    '<p><small>按长边等比缩放，居中补透明边。原有留白保留，未自动配准。透明度通道达到 128 计入轮廓，平均 RGB 通道差达到 16 计作显著变色。按原图主色分区。不透明底板会掩盖形状差异。请复查字形、接缝与刻意留出的不规则。</small></p></html>\n';
}

