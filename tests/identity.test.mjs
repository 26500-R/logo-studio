import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtempSync,readFileSync,writeFileSync,readdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {identity} from '../scripts/identity.mjs';
import {selection} from '../scripts/selection.mjs';
import {dependency,parseLogo} from '../scripts/svg.mjs';

const dir=mkdtempSync(join(tmpdir(),'orbit-'));
execFileSync(process.execPath,[fileURLToPath(new URL('./orbit-identities.mjs',import.meta.url)),dir]);
const file=id=>join(dir,id+'-orbit.json');
const spec=id=>JSON.parse(readFileSync(file(id)));
const load=id=>identity(file(id),spec(id),parseLogo);

test('twelve sets have distinct monochrome symbols and lettering, transparent margins and brand colors',async()=>{
  const sharp=dependency('sharp');
  const forms=new Set();
  const ids=readdirSync(dir).filter(n=>/^\d\d-.*json$/.test(n));
  assert.equal(ids.length,12);
  for(const name of ids){
    const mark=await load(name.slice(0,2));
    for(const c of mark.colors)assert.ok(mark.parts.horizontal.bytes.includes(c));
    for(const [role,part] of Object.entries(mark.parts)){
      const [, ,w,h]=part.view;
      const {data,info}=await sharp(part.atSize(Math.round(320*w/h),320)).ensureAlpha().extractChannel('alpha').raw().toBuffer({resolveWithObject:true});
      assert.ok(data.some(a=>a>200));
      assert.ok(!data.some((a,i)=>a&&(i<info.width||i>=data.length-info.width||i%info.width===0||i%info.width===info.width-1)),name+role);
      if(role==='symbol'||role==='word') forms.add(data.toString('base64'));
    }
  }
  assert.equal(forms.size,24);
});
test('source verification includes each component, not just the manifest',async()=>{
  const mark=await load('07');
  const html=selection([mark],{});
  const selected=JSON.parse(html.match(/id="sources">(.+?)<\/script>/)[1]);
  const feedback={schema:'logo-selection/1',brand:'ORBIT',selected,primary:'07'};
  assert.match(selection([mark,await load('07a')],{feedback}),/data-id="07a"/);
  const word=join(dir,mark.sources.word.file);
  writeFileSync(word,Buffer.concat([readFileSync(word),Buffer.from(' ')]));
  const changed=await load('07');
  assert.throws(()=>selection([changed],{feedback}),/changed original/);
  const input=spec('03');
  delete input.assets.word;
  await assert.rejects(identity(file('03'),input,parseLogo),/word/);
  input.assets.word='../03-word.svg';
  await assert.rejects(identity(file('03'),input,parseLogo),/word/);
  assert.throws(()=>selection([mark,mark.parts.word],{}),/input type/);
});
