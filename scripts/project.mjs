// Research cards are local prompts for drawing. No file here can call a model or start a job.
import {readFileSync} from 'node:fs';
const catalog=JSON.parse(readFileSync(new URL('../assets/methods.json', import.meta.url),'utf8'));
const deck=new Map(catalog.map(card=>[card.id,card]));
const err=s=>{throw Error(s)};
function line(s,label,max=1000){
  if(typeof s!=='string'||!s.trim()||s.length>max||/[\u0000-\u0008]/u.test(s))err('Invalid '+label);
  return s.trim();
}
const lines=(a,k)=>a===undefined?[]:Array.isArray(a)&&a.length<=64?a.map(s=>line(s,k)):err('Expected list '+k);
function choice(v,options){if(!options.includes(v))err('Expected one of '+options.join(', '));return v}
export function method(key){
  if(key==='list')return catalog.map(({id,title,name})=>({id,title,name}));
  return key.split(',').map(x=>deck.get(x.trim())||err('Unknown approach '+x));
}
export function analyze(word){
  const chars=Array.from(line(word,'word',120));
  const latin=/[a-z]/i.test(word),han=/\p{Script=Han}/u.test(word);
  const repeats=new Map(),pairs=[],counters=[],ambiguity=[];
  let score=-1,focus='';
  chars.forEach((glyph,i)=>{
    if(/[\s\p{P}]/u.test(glyph))return;
    if(!repeats.has(glyph))repeats.set(glyph,[]);
    repeats.get(glyph).push(i+1);
    if(/[ABDOPQRabdegopq0689]/.test(glyph))counters.push({glyph,at:i+1});
    if(i===0||/\s/u.test(chars[i-1]))return;
    const pair=chars[i-1]+glyph,tests=[];
    if(chars[i-1]===glyph)tests.push('保留重复次数，试共笔或不等间距');
    if(/[VWXYAKRNZ]/i.test(pair))tests.push('把斜边旁的楔形空白做成接缝');
    if(/[tTfFEL]/.test(pair))tests.push('比较横画共用与主动断开');
    if(/[OQCGoeocS]/.test(pair))tests.push('把弧线外侧的空白让给邻字');
    if(/rn|cl|vv|[iIl1]{2}|[il]t|gr/.test(pair)){
      tests.push('先分开看两个字，再检查连写是否变成另一个字');
      ambiguity.push({pair,at:i});
    }
    if(tests.length>score){focus=pair;score=tests.length}
    pairs.push({pair,at:i,tests});
  });
  return {writing:latin&&han?'bilingual':han?'han':latin?'latin':'other',length:chars.length,
    repeats:[...repeats].filter(([,loc])=>loc.length>1).map(([glyph,at])=>({glyph,at})),
    counters,pairs,ambiguity,focus,breaks:chars.flatMap((c,i)=>/[\s\-_/&.]/.test(c)?[i+1]:[])};
}
const shapeActions={
 view:'从主体脚下望过去，只保留离眼睛最近与最远的两道轮廓。',
 repeat:'把一个小单元连续吸向一个空心，中心保留一个反方向切口。',
 join:'试着让两个动作共用一条边，删掉外框。',
 bind:'同一根线经过两件事情，第一次穿过时留白，第二次盖住。',
 face:'只用负形做表情，拿掉眼睛仍要有姿态。',constraint:'只用一种宽度的纸条折返构成剪影，特意保留一个异形孔洞。',
 split:'同一个剪影在上下两半给出两个读法。',cut:'把现场的一种角度重复到轮廓和孔洞。',
 tool:'把工具末端放大到只剩外沿和开口。',contrast:'两个相反动作用一个共边形体承载。',turn:'沿一次真实的转向画出两条等距轮廓。',rhythm:'把动作重拍放在最长一段停顿之后。'
};
const symbolIdeas={
  motion:'把明显受力点画成一次拉伸，保持另一端平稳。',trace:'只画动作结束后留下的印记。',hand:'用真实笔势画不规则的剪影，保留突然停顿的拐点。',
  gesture:'想象手掌的动作留下图形，选最难忘的一个折返。',fold:'让一条纸带在半空翻面，轮廓兼作开口。',process:'把物理加工的缺口变成外轮廓的转折。',
  aperture:'用镂空边界反转明暗，让光影成为图形。',tension:'把尖硬外壳和柔软内轮廓置于同一剪影中。',density:'将密度压向一侧，让另一侧留出放大的孔洞。',
  scale:'在变化的三个时刻中挑一个表达尺度的轮廓。',body:'把身体感受转成局部轮廓的呼吸或压缩。',fragment:'让一小段边缘向外分解，主体保持完整。'
};
function priorities(x,a){
  const flags=(x.name+' '+x.brief+' '+x.cues.join(' ')).toLowerCase();
  const extra=[];
  if(a.repeats.length&&x.kind!=='symbol')extra.push('repeat');
  if(a.ambiguity.length&&x.kind!=='symbol')extra.push('join');
  if(/水|海|运动|潜|diving|sport|surf|run|swim|danc|ski/.test(flags))extra.push('body','motion','tool');
  if(/音|乐|声|派对|club|dj|sound|beat|music|radio/.test(flags))extra.push('rhythm','body','hand');
  if(/吃|喝|餐|酒|食|cafe|bar|food|soda|wine|taste/.test(flags))extra.push('trace','gesture','motion');
  if(/展|文|出版|印|print|magazine|paper|press|book/.test(flags))extra.push('process','contrast','fold');
  if(/film|video|image|影|光|镜/.test(flags))extra.push('view','aperture','cut');
  if(a.breaks.length&&x.kind!=='symbol')extra.push('split');
  if(a.length<=4&&x.kind!=='symbol')extra.push('bind','constraint');
  // Rotate the fallback families by spelling. Brief cues come first.
  const pool=['tension','constraint','view','hand','motion','body','contrast','tool','gesture','join','cut','process','aperture','rhythm','turn','density','scale','fold'];
  const start=[...x.name].reduce((n,ch)=>(n*31+ch.codePointAt(0))%pool.length,0);
  return [...new Set([...x.methods,...extra,...pool.slice(start),...pool.slice(0,start),...deck.keys()])];
}
function propose(x,a,avoid=[]){
  let picks=priorities(x,a).filter(id=>!avoid.includes(id)&&!x.exclude.includes(id));
  const routes=[],seen=new Set();
  const families={join:'pair',bind:'pair',fold:'build',constraint:'build',density:'force',tension:'force',scale:'space',view:'space',hand:'pen',gesture:'pen',cut:'source',tool:'source'};
  for(const strict of [true,false])for(const id of picks){
    if(routes.length>=x.count)break;
    const fam=families[id]||id;
    if(strict&&seen.has(fam)&&!x.methods.includes(id)||routes.some(r=>r.method===id))continue;
    seen.add(fam);
    const {title,watch,action,prompt}=deck.get(id);
    const idea=x.cues[routes.length%x.cues.length]||x.brief;
    const pair=a.focus||x.name;
    let draw=action,detail='';
    if(x.kind==='symbol')draw=shapeActions[id]||symbolIdeas[id]||action;
    else if(a.writing==='han')detail='先保住关键部件和字序，优先试「'+pair+'」的字内空白。';
    else if(id==='repeat'&&a.repeats.length)detail='先试 '+a.repeats[0].glyph+'，位置 '+a.repeats[0].at.join(' / ')+'。';
    else if(['join','bind','tension','cut','turn'].includes(id))detail='试 '+pair+' 这一处。';
    else if(id==='rhythm')detail='朗读 '+x.name+'，先放大重读音节。';
    else if(id==='constraint'&&a.counters.length)detail='关注 '+a.counters.map(c=>c.glyph).slice(0,4).join('、')+' 的内孔。';
    const symbol=x.kind==='symbol';
    if(!symbol&&id==='repeat'&&!a.repeats.length)draw='找到两个字中类似的笔画，建立重复节奏。';
    if(!symbol&&a.length===1)detail='单字独立成形，试内部接笔和空白。';
    const safety=x.keep.length?' Preserve: '+x.keep.join(', ')+'.':'';
    const scope=symbol?'Single symbol. No text or letters. '+draw:
      (a.writing==='latin'?'Custom lettering':'Draw all characters faithfully')+', exact text '+JSON.stringify(x.name)+'. '+
      (a.writing==='latin'&&a.length>1&&!(id==='repeat'&&!a.repeats.length)?prompt:draw)+' '+detail;
    routes.push({id:String.fromCharCode(65+routes.length),method:id,title,cue:idea,
      draw:draw+detail,risk:symbol?'缩小时保留关键轮廓与开口，检查其他读法。':watch,
      prompt:scope+' Context: '+x.brief+(idea===x.brief?'':' | Cue: '+idea)+'.'+safety+' Flat artwork, minimal surroundings. '+(x.avoid.length?'Avoid: '+x.avoid.join(', '):'')});
  }
  if(routes.length<x.count)err('Not enough unused methods. Reduce count or adjust exclude.');
  return routes;
}
function lockupReview(brief){
  return brief?.kind==='symbol'?'':'逐案复核图文的视觉高度与重心。横版图形默认看起来与字标等高或略高。';
}
export function explore(input){
  const name=line(input.name,'name',120),brief=line(input.brief,'brief'),analysis=analyze(name);
  const kind=choice(input.kind??'wordmark',['wordmark','symbol','bilingual']);
  const count=input.count??6;
  if(!Number.isInteger(count)||count<1||count>24)err('Use 1–24 directions');
  const methods=lines(input.methods,'methods'),exclude=lines(input.exclude,'exclude');
  for(const key of [...methods,...exclude])if(!deck.has(key))err('Unknown method '+key);
  if(methods.some(id=>exclude.includes(id)))err('Requested and excluded the same method');
  const x={name,brief,kind,count,methods,exclude,cues:lines(input.cues,'cues'),avoid:lines(input.avoid,'avoid'),keep:lines(input.keep,'keep')};
  const routes=propose(x,analysis);
  const plan=kind==='symbol'?'逐案设计图形，按路线编号保存 SVG。':
    '逐案设计图形、专属字标、横版和上下版。'+lockupReview(x)+'按路线编号保存整套清单。';
  return {schema:'logo-generator/3',brief:x,analysis,routes,stage:'explore',active:null,
    revision:1,history:[],rejected:[],imageCalls:0,next:plan+'用 select 生成离线初选页，等待选择。'};
}
const ids=/^[A-X]$/;
export function revise(p,event){
  if(p.schema!=='logo-generator/3'||!Array.isArray(p.history)||!Array.isArray(p.routes)||!Array.isArray(p.rejected)||
    !Number.isSafeInteger(p.revision)||p.history.length!==p.revision-1||!Number.isSafeInteger(p.imageCalls))err('Expected a version 3 project');
  choice(p.stage,['explore','refine','approved','delivered']);
  const action=choice(event.action,['present','select','refine','approve','restart','deliver']);
  const paths=lines(event.files,'files');
  if(paths.some(s=>/^(\/|\\)|:|(^|[\\/])\.\.([\\/]|$)/.test(s)))err('Use relative project paths');
  const note=line(event.note,'original feedback or production note',2400),keep=lines(event.keep,'keep'),avoid=lines(event.avoid,'avoid');
  const n=event.imageCalls??0;
  if(!Number.isSafeInteger(n)||n<0||n>100)err('Supply actual nonnegative call count');
  const parent=p.revision,from=p.stage;
  const id=event.id??p.active;
  const review=lockupReview(p.brief);
  if(id!==null&&(typeof id!=='string'||!ids.test(id)||!p.routes.some(r=>r.id===id)))err('Unknown route');
  if(action==='select'||action==='approve'){
    if(!id)err('Select a route');
    if(action==='approve'&&p.active&&id!==p.active)err('Select the other route before approval');
    p.active=id;p.stage=action==='select'?'refine':'approved';
    p.next=action==='select'?'只深化 '+id+'，保留指定特征。'+review+'等待定稿。':
      '只制作确认的 '+id+' 和要求的格式。'+review;
  } else if(action==='refine'){
    if(!p.active||id!==p.active)err('Refine only the selected route');
    p.stage='refine';p.next='核对单项修改。'+review+'等待定稿。';
  } else if(action==='deliver'){
    if(from!=='approved'||id!==p.active||!id)err('No matching approved route');
    p.stage='delivered';p.next='已交付，继续修改时另存版本';
  } else if(action==='present'){
    if(from!=='explore'||id)err('Use present during exploration');
    p.next='停在选稿，等待反馈';
  } else {
    p.rejected.push({revision:parent,reason:note,routes:p.routes});
    const blocked=p.rejected.flatMap(g=>g.routes.map(r=>r.method));
    if(event.cues)p.brief.cues=lines(event.cues,'cues');
    p.routes=propose(p.brief,p.analysis,blocked);
    p.active=null;p.stage='explore';p.next='换构思，先看新草图。'+review;
  }
  if(action==='restart'&&event.id)err('Restart requires a new set, omit id');
  p.imageCalls+=n;p.revision++;
  p.history.push({parent,revision:p.revision,from,stage:p.stage,action,id,note,keep,avoid,files:paths,imageCalls:n,
    ...(event.prompt?{prompt:line(event.prompt,'prompt',8000)}:{})});
  return p;
}

