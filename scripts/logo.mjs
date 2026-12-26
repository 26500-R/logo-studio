#!/usr/bin/env node
import {readFileSync, mkdirSync, existsSync, writeFileSync, statSync} from 'node:fs';
import {parseArgs} from 'node:util';
import {dirname, extname, join, resolve} from 'node:path';
import {normalizeLanguage} from './i18n.mjs';
import {diagnostic} from './locales/cli.mjs';
import {parseLogo, parseSvgBytes, dependency} from './svg.mjs';

let language = 'auto';
const usage = [
  'Logo Studio 3.0 · Codex bundled Node',
  '  method list|join,hand,...   (print research cards, no network)',
  '  explore brief.json --out brand.json',
  '  project brand.json event.json --out next.json',
  '  letter type.json --out word.svg',
  '  select 01-a.json [02-b.json ...] --out index.html [--mono] [--feedback selection.json]',
  '  select 01-a.svg [02-b.svg ...] --out index.html [--title NAME] [--mono] [--feedback selection.json]',
  '  board a.svg [b.svg ...] --out concepts.html|.png [--title NAME] [--mono]',
  '  guide a.svg [b.svg ...] --out guide.html|.pdf [--title NAME]',
  '  trace input.png --out study.svg [--colors 3] [--tolerance 0.85] [--smooth]',
  '  compare a.png b.svg --out delta.html|.json',
  '  palette mark.svg|image.png --out colors.json [--colors 4]',
  '  inspect mark.svg --out paths.json',
  '  outline|clean mark.svg --out copy.svg',
  '  draw design.json --out mark.svg [--guides]',
  '  audit a.svg [b.svg ...] --out report.html|.json [--sizes 80,120,240]',
  '  check a.svg [b.svg ...]',
  '  gallery a.svg [b.svg ...] --out gallery.html [--title NAME] [--motion]',
  '  png a.svg [b.svg ...] --out DIR [--sizes 16,32,512,1024]',
  '  pack a.svg [b.svg ...] --out files.zip [--title NAME] [--sizes 32,512]',
  '  --lang zh|en|auto    (select, board, guide, gallery, audit, compare, pack)',
  'Pass a new output path for each version. PNG sizes are long-edge pixels.'
].join('\n');

function dimensions(mark, side) {
  const [, , w, h] = mark.view;
  return [w,h].map(v => Math.max(1, Math.round(side * (v / Math.max(w,h)))));
}

function render(mark, side) {
  return dependency('sharp')(mark.atSize(...dimensions(mark,side)), {failOn:'error'});
}
async function check(file,mark=parseLogo(file)) {
  const {data,info:{width:w,height:h}} = await render(mark,256)
    .ensureAlpha().extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
  let l=w, t=h, r=-1, b=-1;
  for (let i=0; i<data.length; i++) {
    if (data[i] === 0) continue;
    const x=i%w, y=Math.floor(i/w);
    l=Math.min(l,x); r=Math.max(r,x); t=Math.min(t,y); b=Math.max(b,y);
  }
  if (r < 0) throw Error('Render is empty. Check path data, bounds, opacity and paint.');
  mark.scale=Math.min(1.22,0.9/Math.max((r-l+1)/w,(b-t+1)/h));
  const margins = [l,t,w-r-1,h-b-1];
  if (margins.includes(0)) mark.warnings.push('Touches an edge. Inspect for clipping.');
  console.log('OK ' + file + ' | ' + w + '×' + h + (language === 'zh' ? ' | 左/上/右/下留白 ' : ' | margins L/T/R/B ') + margins.join('/'));
  mark.warnings.forEach(msg => console.warn('  ' + diagnostic(msg,language)));
  return mark;
}


function json(file){
  if(extname(file).toLowerCase()!=='.json'||statSync(file).size>4*1024*1024)
    throw Error('Expected a JSON input up to 4 MiB');
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(readFileSync(file)));
}
const serialize=v=>JSON.stringify(v,null,2)+'\n';
function save(dest,buf){
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,buf,{flag:'wx'});
  console.log((language === 'zh' ? '已保存 ' : 'Saved ')+resolve(dest));
}
async function run(){
  const options={out:{type:'string',short:'o'},help:{type:'boolean',short:'h'}};
  for(const key of ['lang','feedback','title','sizes','colors','tolerance'])options[key]={type:'string'};
  for(const key of ['mono','motion','guides','smooth'])options[key]={type:'boolean'};
  const {positionals:[cmd,...files],values:o}=parseArgs({allowPositionals:true,options});
  if (o.lang !== undefined) language = o.lang = normalizeLanguage(o.lang);
  if(o.help)return console.log(usage);
  const rules={
    method:[1,[]],explore:[1,['json']],project:[2,['json']],letter:[1,['svg']],
    select:[0,['html'],'title','mono','feedback'],
    board:[0,['html','png'],'title','mono'],guide:[0,['html','pdf'],'title'],
    trace:[1,['svg'],'colors','tolerance','smooth'],compare:[2,['json','html']],
    palette:[1,['json'],'colors'],inspect:[1,['json']],outline:[1,['svg']],clean:[1,['svg']],
    draw:[1,['svg'],'guides'],audit:[0,['html','json'],'sizes'],check:[0,[]],
    gallery:[0,['html'],'title','motion'],png:[0,['*'],'sizes'],pack:[0,['zip'],'sizes','title']
  };
  if(!Object.hasOwn(rules,cmd)||!files.length)throw Error(usage);
  const [arity,exts,...keys]=rules[cmd];
  if(arity&&arity!==files.length)throw Error(cmd+' expects '+arity+' input(s)');
  if(exts.length)keys.push('out');
  if(['select','board','guide','gallery','audit','compare','pack'].includes(cmd))keys.push('lang');
  if(Object.keys(o).some(k=>!keys.includes(k)))throw Error('Unexpected option for '+cmd+'\n'+usage);
  const format=extname(o.out||'').slice(1).toLowerCase();
  if(exts.length&&(!o.out||(!exts.includes('*')&&!exts.includes(format))))throw Error('Use --out '+exts.join(' or '));
  if(o.out&&cmd!=='png'&&existsSync(o.out))throw Error('Output already exists: '+o.out);
  const sizes=o.sizes===undefined?undefined:[...new Set(o.sizes.split(',').map(Number))];
  if(sizes&&(sizes.length>32||sizes.some(n=>!Number.isInteger(n)||n<1||n>4096)))throw Error('Use integer sizes from 1 to 4096 (up to 32)');
  if(cmd==='audit'&&sizes?.some(n=>n>=512))throw Error('Use audit sizes below 512');
  for(const opt of ['colors','tolerance'])if(o[opt]!==undefined){
    const v=Number(o[opt]);if(!Number.isFinite(v)||!o[opt].trim())throw Error('Invalid '+opt);
    o[opt]=v;
  }
  const [f,g]=files;
  if(['method','explore','project'].includes(cmd)){
    const {method,explore,revise}=await import('./project.mjs');
    if(cmd==='method')return process.stdout.write(serialize(method(f)));
    const result=cmd==='explore'?explore(json(f)):revise(json(f),json(g));
    console.log(result.stage+' / '+result.next);
    return save(o.out,serialize(result));
  }
  if(['letter','trace','draw','clean','outline','inspect','palette','compare'].includes(cmd)){
    let result;
    if(cmd==='letter')result=(await import('./lettering.mjs')).letter(json(f));
    else if(cmd==='draw')result=(await import('./geometry.mjs')).drawDesign(json(f),{guides:!!o.guides});
    else if(['clean','outline','inspect'].includes(cmd)){
      const {finish}=await import('./finish.mjs');
      result=await finish(await check(f),{action:cmd,format});
    }else{
      const mod=await import('./raster.mjs');
      result=cmd==='compare'?await mod.compare(f,g,{format, lang:language}):await mod[cmd](f,o);
    }
    if(format==='svg')await check(o.out,parseSvgBytes(Buffer.from(result),o.out));
    if(format==='json')JSON.parse(result);
    return save(o.out,result);
  }
  const marks=[];
  for(const file of files){
    try{
      if(cmd==='select' && extname(file).toLowerCase()==='.json'){
        const {identity}=await import('./identity.mjs');
        marks.push(await identity(file,json(file),check));
      }else marks.push(await check(file));
    }
    catch(e){throw Error(file+': '+e.message)}
  }
  if(cmd==='select'){
    const {selection}=await import('./selection.mjs');
    return save(o.out,selection(marks,{...o,feedback:o.feedback?json(o.feedback):undefined}));
  }
  const title=o.title||marks[0].title;
  if(cmd==='check')return;
  if(cmd==='audit'){
    const {audit,auditHtml}=await import('./audit.mjs');
    const report=await audit(marks,sizes,language);
    return save(o.out,format==='html'?auditHtml(report,language):serialize(report));
  }
  if(cmd==='pack')return save(o.out,await (await import('./pack.mjs')).pack(marks,{sizes,title,lang:language}));
  if(cmd!=='png')return save(o.out,await (await import('./proof.mjs')).present(marks,{...o,format,mode:cmd,title}));
  const jobs=new Map(),names=new Set();
  for(const mark of marks)for(const size of sizes??[1024]){
    const path=resolve(join(o.out,mark.name.slice(0,-4)+'-'+size+'.png'));
    const key=process.platform==='win32'?path.toLowerCase():path;
    if(existsSync(path)||names.has(key))throw Error('Output already exists or name collides: '+path);
    names.add(key);jobs.set(path,()=>render(mark,size).png().toBuffer());
  }
  for(const [path,build] of jobs)save(path,await build());
}
run().catch(e=>{console.error(diagnostic(e.message,language));process.exitCode=1});

