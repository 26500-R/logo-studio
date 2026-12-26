import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {normalizeLanguage, translator} from '../scripts/i18n.mjs';
import {diagnostic} from '../scripts/locales/cli.mjs';
import {dependency, parseSvgBytes} from '../scripts/svg.mjs';
import {audit, auditHtml} from '../scripts/audit.mjs';
import {pack} from '../scripts/pack.mjs';
import {selection} from '../scripts/selection.mjs';

const svg = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><title>收藏</title><path fill="#3457de" d="M0 0H52V60H0Z"/></svg>');
const mark = parseSvgBytes(svg,'01-original.svg');

test('language tags, fallback, format arguments and diagnostics', () => {
  assert.equal(normalizeLanguage(),'auto');
  for (const tag of ['zh', 'zh_CN','zh-Hant-TW']) assert.equal(normalizeLanguage(tag),'zh');
  for (const tag of ['en-US','fr','ja-JP','ko']) assert.equal(normalizeLanguage(tag),'en');
  assert.throws(()=>normalizeLanguage('</script>'),/--lang/);
  assert.equal(translator('en',{'收藏 {0}':'Favorite {0}'})('收藏 {0}','A$&{1}'),'Favorite A$&{1}');
  assert.equal(diagnostic('01-original.svg: Consider adding a title','zh'),'01-original.svg: 建议添加标题。');
  assert.equal(diagnostic('Brand mismatch','en'),'Brand mismatch');
});

test('language changes keep user labels, source metadata and selection keys intact', () => {
  const pages = ['zh','en'].map(lang=>selection([mark], {lang,title:'收藏'}));
  for (const html of pages) {
    assert.ok(html.includes('<h1>收藏</h1>'));
    assert.equal(html.match(/id="languageToggle"/g).length,1);
    assert.equal(html.match(/<\/script>/g).length,2);
  }
  for (const pattern of [/id="sources">(.+?)<\/script>/, /logo-selection:([a-f0-9]{64})/]) {
    assert.equal(pages[0].match(pattern)[1], pages[1].match(pattern)[1]);
  }
});

test('audit descriptions follow the requested language, leaving measurements intact',async()=>{
  const reports=await Promise.all(['en','zh'].map(lang=>audit([mark],[16,32],lang)));
  const [en,zh]=reports.map(report=>report.marks[0]);
  assert.deepEqual(en.metrics,zh.metrics);
  assert.deepEqual(en.findings.map(f=>f.code),zh.findings.map(f=>f.code));
  assert.ok(en.findings.length);
  assert.doesNotMatch(JSON.stringify(en.findings),/\p{Script=Han}/u);
  assert.match(zh.findings[0].label,/\p{Script=Han}/u);
  const html=auditHtml(reports[0],'en');
  const js=html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const hash=createHash('sha256').update(js.replace(/\r\n?/g,'\n')).digest('base64');
  assert.ok(html.includes("script-src 'sha256-"+hash+"'"));
});

test('delivery translates manifest usage, preserving file paths and source bytes',async()=>{
  const results=[];
  for (const lang of ['zh-CN','en','auto']) {
    const zip=await dependency('jszip').loadAsync(await pack([mark],{lang,sizes:[32]}));
    const raw=await zip.file('manifest.json').async('string');
    const inner=await dependency('jszip').loadAsync(await zip.file('assets.zip').async('nodebuffer'));
    assert.equal(raw,await inner.file('manifest.json').async('string'));
    const [entry]=JSON.parse(raw).marks;
    assert.equal(entry.title,'收藏');
    assert.deepEqual(await inner.file(entry.folder+'/svg/original.svg').async('nodebuffer'),svg);
    assert.equal(entry.files[0].usage, lang==='zh-CN'?'原始可编辑源稿':'Editable source');
    results.push(entry.files.map(f=>f.path));
  }
  assert.deepEqual(results[0],results[1]);
  assert.deepEqual(results[1],results[2]);
});
