// Standalone, static SVG production helpers. Never alter source files.
import {dependency, parseSvgBytes} from './svg.mjs';

const esc=s=>String(s).replaceAll('&','&amp;').replaceAll('"','&quot;').replaceAll('<','&lt;').replaceAll('>','&gt;');
const attrs=o=>Object.entries(o).map(([k,v])=>' '+k+'="'+esc(v)+'"').join('');
const fail=message=>{throw Error(message)};
const same=(a,b)=>a[0]===b[0]&&a[1]===b[1];
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const cross=(a,b)=>a[0]*b[1]-a[1]*b[0];
const round=x=>Math.round(x*100)/100;

// Read positions only in an SVG already checked by parseLogo. Splice changed elements
// into their original locations to keep other layers, metadata and formatting intact.
function elements(xml){
  const parser=dependency('sax').parser(true,{xmlns:true,strictEntities:true});
  const stack=[], paths=[], texts=[];
  parser.onopentag=node=>{
    const parent=stack.at(-1);
    if(parent)parent.nested=true;
    const local=Object.fromEntries(Object.entries(node.attributes).map(([k,a])=>[k,a.value]));
    const effective={...parent?.effective,...local};
    const tag={name:node.name,kind:node.local,start:parser.startTagPosition-1,head:parser.position,
      nested:false,local,effective,text:'',label:local.id||parent?.label||null,
      protected:parent?.protected||local['data-protect']==='true'};
    stack.push(tag);
    if(tag.kind==='path')paths.push(tag);
    if(tag.kind==='text')texts.push(tag);
  };
  parser.ontext=parser.oncdata=v=>{const t=stack.at(-1);if(t?.kind==='text')t.text+=v};
  parser.onclosetag=()=>{stack.pop().end=parser.position};
  parser.write(xml).close();
  return {paths,texts};
}
function patched(xml,changes){
  let i=0;const parts=[];
  for(const {from,to,value} of changes){
    if(from<i||xml[from]!=='<'||xml[to-1]!=='>')fail('Could not isolate SVG layer safely');
    parts.push(xml.slice(i,from),value);i=to;
  }
  return parts.join('')+xml.slice(i);
}

// Normalize implicit repeats, relative endpoints and smooth controls. Count anchors
// separately from controls. An explicit final anchor equal to the start still counts.
function commands(d,budget){
  const number=/[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?/iy;
  const separator=/[\x20\t\r\n]*/y;
  let i=0, point=[0,0], first=point, cmd='', prev, contour=-1;
  const out=[];
  function ws(){separator.lastIndex=i;separator.exec(d);i=separator.lastIndex}
  function read(flag=false,allowComma=true){
    ws();if(allowComma&&d[i]===','){i++;ws()}
    if(flag){if(!/[01]/.test(d[i]||''))fail('Invalid SVG arc flag');return +d[i++]}
    number.lastIndex=i; const token=number.exec(d);
    if(!token||!Number.isFinite(+token[0])||Math.abs(+token[0])>1e10)fail('Invalid or excessive path coordinate at '+i);
    i=number.lastIndex;return +token[0];
  }
  for(;;){
    ws();if(i===d.length)break;
    const explicit=/[a-z]/i.test(d[i]);
    if(explicit)cmd=d[i++];
    if(!cmd)fail('Expected SVG path command at '+i);
    let op=cmd.toUpperCase();
    if(!Object.hasOwn({M:2,L:2,H:1,V:1,C:6,Q:4,S:4,T:2,A:7,Z:0},op))fail('Unknown path command '+cmd);
    if(--budget.nodes<0)fail('Split the artwork into fewer than 100000 path commands per inspection');
    const start=point, rel=op!==cmd, ox=rel?point[0]:0, oy=rel?point[1]:0;
    const xy=(comma=true)=>[read(false,comma)+ox,read()+oy];
    const reflect=type=>prev?.op===type?[2*point[0]-prev.controls.at(-1)[0],2*point[1]-prev.controls.at(-1)[1]]:point;
    let controls=[],arc=[];
    if(op==='M'){first=point=xy(!explicit);contour++;cmd=rel?'l':'L'}
    else if(op==='H'){point=[read(false,!explicit)+ox,point[1]];op='L'}
    else if(op==='V'){point=[point[0],read(false,!explicit)+oy];op='L'}
    else if(op==='Z'){point=first;cmd=''}
    else{
      if(op==='A')arc=[read(false,!explicit),read(),read(),read(true),read(true)];
      else if(op==='Q')controls=[xy(!explicit)];
      else if(op==='C')controls=[xy(!explicit),xy()];
      else if(op==='S'){controls=[reflect('C'),xy(!explicit)];op='C'}
      else if(op==='T'){controls=[reflect('Q')];op='Q'}
      point=xy(!explicit||arc.length!==0||controls.length!==0&&cmd.toUpperCase()!=='T');
    }
    if(![...point,...controls.flat()].every(v=>Number.isFinite(v)&&Math.abs(v)<=1e12))fail('Coordinates outside inspection range');
    prev={op,start,point,controls,arc,contour,index:out.length};
    out.push(prev);
  }
  return out;
}
function serialize(cmds){
  return cmds.map(({op,point,arc,controls})=>op+(op==='Z'?'':[...arc,...controls.flat(),...point].join(' '))).join('');
}

// SVG endpoint arc -> centre representation for sampled intersection tests.
function arcPoints({start:a,point:b,arc:[rx,ry,angle,large,clockwise]}){
  if(!rx||!ry||same(a,b))return [b];
  rx=Math.abs(rx);ry=Math.abs(ry);
  const rad=angle*Math.PI/180,c=Math.cos(rad),s=Math.sin(rad);
  const [dx,dy]=sub(a,b).map(x=>x/2);
  const x=c*dx+s*dy, y=-s*dx+c*dy;
  const scale=Math.max(1,Math.hypot(x/rx,y/ry));
  rx*=scale;ry*=scale;
  const h=(x/rx)**2+(y/ry)**2;
  const f=(large===clockwise?-1:1)*Math.sqrt(Math.max(0,(1-h)/h));
  const cx=f*(rx/ry)*y,cy=-f*(ry/rx)*x;
  const alpha=Math.atan2((y-cy)/ry,(x-cx)/rx);
  let delta=Math.atan2((-y-cy)/ry,(-x-cx)/rx)-alpha;
  if(clockwise&&delta<0)delta+=Math.PI*2;
  if(!clockwise&&delta>0)delta-=Math.PI*2;
  const steps=Math.max(3,Math.ceil(Math.abs(delta)*16/Math.PI));
  if(!Number.isFinite(steps))fail('Degenerate arc, check path geometry');
  return Array.from({length:steps},(_,i)=>{
    if(i===steps-1)return b;
    const t=alpha+delta*(i+1)/steps, u=cx+rx*Math.cos(t),v=cy+ry*Math.sin(t);
    return [c*u-s*v+(a[0]+b[0])/2,s*u+c*v+(a[1]+b[1])/2];
  });
}
function samples(cmd){
  if(cmd.op==='A')return arcPoints(cmd);
  const {start:a,point:b,controls:[p,q]}=cmd;
  if(!p)return [b];
  return Array.from({length:12},(_,i)=>{
    const t=(i+1)/12,u=1-t;
    return [0,1].map(k=>q?u**3*a[k]+3*u*u*t*p[k]+3*u*t*t*q[k]+t**3*b[k]:
                                u*u*a[k]+2*u*t*p[k]+t*t*b[k]);
  });
}
function crossings(cmds,budget){
  const edges=[],hits=[],seen=new Set();
  for(const cmd of cmds){
    if(cmd.op==='M')continue;
    let a=cmd.start;
    if(budget.edges<32)return {hits,limited:true};
    for(const b of samples(cmd)){
      if(!same(a,b)){
        edges.push({a,b,i:cmd.index,l:Math.min(a[0],b[0]),r:Math.max(a[0],b[0]),t:Math.min(a[1],b[1]),d:Math.max(a[1],b[1])});
        budget.edges--;
      }
      a=b;
    }
  }
  edges.sort((a,b)=>a.l-b.l);
  for(let i=0;i<edges.length;i++){
    const e=edges[i];
    for(let j=i+1;j<edges.length&&edges[j].l<=e.r;j++){
      if(--budget.pairs<0)return {hits,limited:true};
      const h=edges[j];if(h.t>e.d||h.d<e.t)continue;
      const u=sub(e.b,e.a),v=sub(h.b,h.a),den=cross(u,v);if(!den)continue;
      const w=sub(h.a,e.a),a=cross(w,v)/den,b=cross(w,u)/den;
      // Count a junction at a sample point only if that point is interior to the curve.
      const interior=(t,k)=>t>1e-8&&t<1-1e-8 || Math.abs(t)<1e-8&&!same(k.a,cmds[k.i].start);
      if(!interior(a,e)||!interior(b,h))continue;
      const k=[e.i,h.i].sort((a,b)=>a-b).join('/');
      if(seen.has(k))continue;
      seen.add(k);
      hits.push({commands:[e.i,h.i],at:[round(e.a[0]+a*u[0]),round(e.a[1]+a*u[1])]});
      if(hits.length>=40)return {hits,limited:true};
    }
  }
  return {hits,limited:false};
}

function tangent(cmd,arrival){
  const {controls,point,start}=cmd;
  const p=arrival?point:start;
  const pts=arrival?[...controls].reverse().concat([start]):[...controls,point];
  const target=pts.find(q=>!same(q,p));
  return !target?null:arrival?sub(p,target):sub(target,p);
}
function analyse(tag,cmds,budget,inspect){
  const findings=[], kept=[];
  let anchors=0,controls=0,closed=0,subpaths=0,zero=0,straight=0,corners=0,curveJoins=0,first,last;
  const canClean=!tag.protected&&(tag.effective.stroke??'none')==='none'
    &&!Object.keys(tag.effective).some(k=>/^(?:marker|pathLength|vector-effect)/.test(k));
  function note(code,cmd,extra={}){
    if(findings.length<50)findings.push({code,command:cmd.index,at:cmd.point.map(round),...extra});
  }
  function join(left,right){
    if(!left||!right||left===right||left.arc.length||right.arc.length)return;
    const u=tangent(left,true),v=tangent(right,false);
    if(!u||!v)return;
    const angle=Math.atan2(Math.abs(cross(u,v)),dot(u,v))*180/Math.PI;
    if(angle>=55){corners++;return}
    if(angle>=8&&(left.controls.length||right.controls.length)){
      curveJoins++;note('tangent-change',left,{degrees:round(angle),severity:'review'});
    }
  }
  for(const cmd of cmds){
    if(cmd.op!=='Z')anchors++;
    controls+=cmd.controls.length;
    if(cmd.op==='M'){subpaths++;first=last=null}
    else {
      if(cmd.op==='Z')closed++;
      if(!same(cmd.start,cmd.point)||cmd.controls.length){
        first??=cmd;join(last,cmd);last=cmd;
      }
      if(cmd.op==='Z'){join(last,first);first=last=null}
    }
    if(cmd.op==='L'){
      if(same(cmd.start,cmd.point)){
        zero++;note('zero-line',cmd,{severity:'info'});continue;
      }
      const prev=kept.at(-1);
      if(prev?.op==='L'){
        const u=sub(prev.point,prev.start),v=sub(cmd.point,prev.point);
        if(cross(u,v)===0&&dot(u,v)>0){
          straight++;note('straight-anchor',prev,{severity:'info'});
          kept.pop();kept.push({...cmd,start:prev.start});continue;
        }
      }
    }
    kept.push(cmd);
  }
  const {hits,limited}=inspect?crossings(cmds,budget):{hits:[],limited:false};
  for(const h of hits)findings.push({...h,code:'possible-crossing',severity:'review'});
  if(limited)findings.push({code:'partial-crossing-scan',severity:'review'});
  return {
    summary:{id:tag.local.id||null,layer:tag.label,anchors,controls,subpaths,closeCommands:closed,corners,curveJoins,
      zeroLines:zero,redundantStraightAnchors:straight,possibleCrossings:hits.length,partial:limited,
      protected:!!tag.protected,eligibleForCleanup:canClean,findings},
    change:canClean&&(zero||straight)&&kept.some(cmd=>cmd.op!=='M'&&cmd.op!=='Z')?
      {from:tag.start,to:tag.head,value:'<'+tag.name+attrs({...tag.local,d:serialize(kept)})+(tag.end===tag.head?'/>':'>')}:null
  };
}
function length(v,def){
  if(v===undefined)return def;
  if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:px)?$/.test(v)||Math.abs(parseFloat(v))>1e6)fail('Expected one numeric SVG length or px value: '+v);
  return parseFloat(v);
}
const fontKeys=['font-weight','font-size','font-style','font-family','letter-spacing','text-anchor'];
function lettering(tag){
  if(tag.nested||tag.name!=='text'||tag.text.length>512)fail('Outline supports plain, single-run <text> only (up to 512 characters)');
  const a=tag.effective;
  if(Object.keys(a).some(k=>k.startsWith('font-')&&!fontKeys.includes(k)||
      /^(font|word-spacing|textLength|lengthAdjust|text-decoration|alignment-baseline|dominant-baseline|baseline-shift|writing-mode|rotate|direction|unicode-bidi|kerning|xml:space)$/.test(k)))fail('Simplify text attributes before outlining');
  const text=tag.text.replace(/[\r\n\t ]+/g,' ').trim();
  if(!text)fail('Empty text layer');
  const {GlobalFonts,createCanvas,SvgExportFlag}=dependency('@napi-rs/canvas');
  const family=a['font-family']?.split(',')[0].trim().replace(/^(['"])(.*)\1$/,'$2');
  if(!family||!GlobalFonts.has(family)||/["\\]/.test(family))fail('Set font-family to an available local font first: '+(family||'(unspecified)'));
  const anchor=a['text-anchor']||'start', style=a['font-style']||'normal';
  const rawWeight=a['font-weight']||'normal',weight=rawWeight==='bold'?700:rawWeight==='normal'?400:Number(rawWeight);
  const size=length(a['font-size'],16),spacing=a['letter-spacing']==='normal'?0:length(a['letter-spacing'],0);
  if(!['normal','italic'].includes(style)||![100,200,300,400,500,600,700,800,900].includes(weight)
     ||!['start','middle','end'].includes(anchor)||size<=0||size>4096)fail('Unsupported font size, weight, style or anchor');
  const x=length(tag.local.x,0)+length(tag.local.dx,0),y=length(tag.local.y,0)+length(tag.local.dy,0);
  const factor=anchor==='middle'?0.5:anchor==='end'?1:0;
  const canvas=createCanvas(512,512,SvgExportFlag.ConvertTextToPaths);
  const ctx=canvas.getContext('2d');
  ctx.font=style+' '+weight+' '+size+'px "'+family+'"';
  ctx.letterSpacing=spacing+'px';
  ctx.textAlign=anchor==='middle'?'center':anchor;
  ctx.fillText(text,x+spacing*factor,y);
  const raw=canvas.getContent().toString();
  const segments=[...raw.matchAll(/<path\b[^>]*\sd="([^"]+)"/g)].map(match=>match[1]);
  if(!segments.length||/<(?:text|image|use)\b|transform=/.test(raw))fail('Font did not resolve to plain paths. Draw the lettering manually.');
  const keep=Object.fromEntries(Object.entries(tag.local).filter(([k])=>![...fontKeys,'x','y','dx','dy'].includes(k)));
  const d=segments.join(' ');
  // Check the isolated run too. A small word on a large solid plate must not pass
  // a whole-page silhouette comparison just because the plate is unchanged.
  const width=Math.max(size,ctx.measureText(text).width);
  const view=[x-factor*width-size,y-size*1.6,width+size*2,size*2.4];
  const isolated=inner=>parseSvgBytes(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+view.join(' ')+'">'+inner+'</svg>'));
  const form=Object.fromEntries(fontKeys.filter(k=>a[k]!==undefined).map(k=>[k,a[k]]));
  return {from:tag.start,to:tag.end,value:'<path'+attrs({...keep,d})+'/>',
    live:isolated('<text'+attrs({...form,x,y})+'>'+esc(text)+'</text>'),
    ink:isolated('<path d="'+esc(d)+'"/>')};
}
async function render(mark,side){
  const sharp=dependency('sharp');
  const [, ,w,h]=mark.view,scale=side/Math.max(w,h);
  const bytes=mark.atSize(Math.max(1,Math.round(w*scale)),Math.max(1,Math.round(h*scale)));
  return sharp(bytes).toColourspace('srgb').ensureAlpha().raw().toBuffer();
}
async function verify(mark,xml,outline){
  const candidate=parseSvgBytes(Buffer.from(xml));
  if(outline&&candidate.warnings.some(w=>w.startsWith('Live text')))fail('Text remains in outline');
  for(const side of (outline?[512,1536]:[96,512,1536])){
    const a=await render(mark,side), b=await render(candidate,side);
    if(outline&&!a.some((v,i)=>i%4===3&&v))fail('No visible text to verify');
    if(a.equals(b))continue;
    if(!outline)fail('Cleanup changed the rendering. Preserve the original.');
    let overlap=0,union=0,delta=0;
    for(let i=0;i<a.length;i+=4){
      const aa=a[i+3],bb=b[i+3];
      overlap+=Math.min(aa,bb);union+=Math.max(aa,bb);
      delta+=Math.abs(aa-bb);
      for(let j=i;j<i+3;j++)delta+=Math.abs(a[j]*aa-b[j]*bb)/765;
    }
    if(!union||overlap/union<.84||delta/union>.25)
      fail('Outline differs from the source at '+side+'px. Verify font and kerning or draw the letterforms manually.');
  }
  return xml;
}

export async function finish(mark,{action}={}){
  const xml=new TextDecoder('utf-8',{fatal:true}).decode(mark.bytes);
  const {texts,paths}=elements(xml);
  if(action==='outline'){
    if(!texts.length)fail('No live text to outline');
    if(texts.length>64||texts.reduce((s,t)=>s+t.text.length,0)>2048)fail('Outline a shorter wordmark');
    const changes=[];
    let size=0;
    for(const tag of texts){
      const {live,ink,...edit}=lettering(tag);
      size+=Buffer.byteLength(edit.value);
      if(size>4*1024*1024)fail('Split oversized text into separate logos');
      await verify(live,ink.bytes.toString(),true);
      changes.push(edit);
    }
    return verify(mark,patched(xml,changes),true);
  }
  if(!['inspect','clean'].includes(action))fail('Unknown finishing operation');
  const budget={nodes:100000,edges:180000,pairs:1800000};
  const reports=paths.map(tag=>analyse(tag,commands(tag.local.d,budget),budget,action==='inspect'));
  if(action==='clean'){
    const edits=reports.map(r=>r.change).filter(Boolean);
    if(!edits.length)return mark.bytes;
    return verify(mark,patched(xml,edits),false);
  }
  const records=reports.map(r=>r.summary);
  const totals={paths:paths.length,liveText:texts.length};
  for(const key of ['anchors','controls','subpaths','closeCommands','corners','curveJoins','zeroLines','redundantStraightAnchors','possibleCrossings'])
    totals[key]=records.reduce((v,x)=>v+x[key],0);
  return JSON.stringify({name:mark.name,totals,partial:records.some(r=>r.partial),warnings:mark.warnings,
    limits:['Authored path data only, including defs, in local coordinates. No expansion of primitives, use or transforms.',
      'Anchors count explicit moves and drawn endpoints, including repeated endpoints. Z and control points are separate.',
      'Sampled crossings within the same path only. Tangencies, overlapping spans, implicit fill closures and tight loops may be missed.',
      'Tangent turns of 8 to under 55 degrees beside a Bezier are review hints. Sharper corners and arcs are not smoothed.',
      'Up to 50 join/redundancy findings and 40 crossing pairs per path. Check partial and inspect visually.'],
    paths:records},null,2)+'\n';
}

