import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {selection} from '../scripts/selection.mjs';
import {explore,revise} from '../scripts/project.mjs';

const original={name:'07-zenith.svg',title:'</script>',bytes:Buffer.from('original')};
const child={...original,name:'07a-wide.svg'};
const feedback={
  schema:'logo-selection/1',brand:'ORBIT',primary:'07',
  selected:[{id:'07',file:original.name,sha256:createHash('sha256').update(original.bytes).digest('hex')}]
};
test('numbered originals survive reordering and data is escaped',()=>{
  const html=selection([child,original],{feedback});
  assert.match(html,/data-id="07a"/);
  assert.match(html,/data-id="07"/);
  assert.equal(html.match(/<\/script>/g).length,2);
  assert.doesNotMatch(html,/assets.zip|applications|下载 (SVG|PNG|ZIP)/);
});
test('reject ambiguous or unrelated sources and stale feedback',()=>{
  assert.throws(()=>selection([original,original],{}),/unique/);
  assert.throws(()=>selection([{...original,name:'logo.svg'}],{}),/unique/);
  assert.throws(()=>selection([child],{feedback}),/Missing/);
  assert.throws(()=>selection([{...original,bytes:Buffer.from('edited')}],{feedback}),/changed/);
  assert.throws(()=>selection([original,{...child,name:'08a-other.svg'}],{feedback}),/Unrelated/);
  assert.throws(()=>selection([original],{feedback:{...feedback,primary:'01'}}),/Invalid/);
});
test('project retains default six routes and accepts a requested 24',()=>{
  const brief={name:'ORBIT',brief:'observatory'};
  assert.equal(explore(brief).routes.length,6);
  const project=explore({...brief,count:24});
  assert.equal(project.routes.length,24);
  assert.equal(revise(project,{action:'select',id:'X',note:'24'}).active,'X');
});

test('optical review follows design stages without adding lettering to symbol briefs',()=>{
  for(const kind of ['wordmark','bilingual','symbol']){
    const project=explore({name:'NOON',brief:'midday event',kind,count:2});
    const check=()=>assert.equal(project.next.includes('视觉高度'),kind!=='symbol');
    check();
    if(kind==='symbol')assert.doesNotMatch(project.next,/字标|横版|上下版/);
    for(const action of ['restart','select','refine','approve']){
      revise(project,{action,note:action,id:action==='select'?'B':undefined});
      check();
    }
    revise(project,{action:'deliver',note:'done'});
    assert.equal(project.stage,'delivered');
    assert.doesNotMatch(project.next,/视觉高度/);
  }
});
