// Optional integration test. Use the same bundled Node and Chrome as gallery-digital.mjs.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync, readFileSync, writeFileSync, mkdirSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {dirname, join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';
import {dependency} from '../scripts/svg.mjs';

const {chromium}=createRequire(import.meta.url)('playwright-core');
const cli=fileURLToPath(new URL('../scripts/logo.mjs',import.meta.url));
const dir=mkdtempSync(join(tmpdir(),'logo-studio-languages-'));
const marks=['01-rise.svg','02-dawn.svg'];
for (const [i,file] of marks.entries()) {
  writeFileSync(join(dir,file),'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">'+
    '<title>NOON / '+(i?'Dawn':'Rise')+'</title><path fill="#3040BB" fill-rule="evenodd" d="M0 0H90V90H0Z M12 10H'+
    (14+25*i)+'V80H12Z"/></svg>');
}
const run=(cmd,out,...args)=>execFileSync(process.execPath,[cli,cmd,...marks,'--out',out,...args],{
  cwd:dir, stdio:['ignore','pipe','pipe']
});
const modes=['select','audit','compare','board','gallery','guide'];
for (const cmd of modes) run(cmd,cmd+'.html',...(['audit','compare'].includes(cmd)?[]:['--title','NOON']));
for (const lang of ['zh','en','ja']) run('select',lang+'.html','--lang',lang,'--title','NOON');
run('pack','marks.zip','--sizes','32,128','--title','NOON');
const archive=await dependency('jszip').loadAsync(readFileSync(join(dir,'marks.zip')));
for (const item of Object.values(archive.files)) {
  if (item.dir) continue;
  const dest=join(dir,'delivery',item.name);
  mkdirSync(dirname(dest),{recursive:true});
  writeFileSync(dest,await item.async('nodebuffer'));
}

const browser=await chromium.launch({channel:'chrome'});
try {
  for (const [locale,width] of [['zh-TW',390],['en-US',1440],['fr-FR',320]]) {
    const page=await browser.newPage({locale,viewport:{width,height:900},offline:true,reducedMotion:'reduce'});
    page.setDefaultTimeout(4000);
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',req=>{if (/^https?:/.test(req.url())) errors.push(req.url());});
    const open=name=>page.goto(pathToFileURL(join(dir,name+'.html')).href);
    const lang=()=>page.getAttribute('html','lang');
    const toggle=()=>page.locator('#languageToggle').click();
    const initial=locale==='zh-TW'?'zh-CN':'en';
    for (const mode of [...modes,'delivery/index']) {
      await open(mode);
      assert.equal(await lang(),initial,mode);
      for (const expected of [initial,initial==='en'?'zh-CN':'en',initial]) {
        if (await lang()!==expected) await toggle();
        assert.equal(await lang(),expected,mode);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,mode);
        if (expected==='en') {
          const ui=await page.evaluate(()=>{
            const text=[document.title];
            for (const el of document.querySelectorAll('body *:not(script,style)')) {
              if (el.closest('#languageToggle')) continue;
              for (const n of el.childNodes) if (n.nodeType===3) text.push(n.data);
              for (const key of ['title','aria-label','alt','placeholder']) text.push(el.getAttribute(key));
            }
            return text.filter(v=>v && /\p{Script=Han}/u.test(v));
          });
          assert.deepEqual(ui,[],mode);
        }
      }
    }
    await page.locator('#sceneAsset').selectOption('1');
    await page.locator('#variant').selectOption('white');
    await page.locator('#pngSize').selectOption('128');
    await page.locator('[data-scene="mobile"]').click();
    await page.locator('[data-system="Android"]').click();
    await toggle();
    for (const [id,value] of [['sceneAsset','1'],['variant','white'],['pngSize','128']])
      assert.equal(await page.locator('#'+id).inputValue(),value);
    assert.equal(await page.locator('[data-system="Android"]').getAttribute('aria-pressed'),'true');
    const [download]=await Promise.all([page.waitForEvent('download'), page.locator('#heroPngDl').click()]);
    const path=await page.locator('#heroPngDl').getAttribute('href');
    assert.match(path,/white-128\.png$/);
    assert.deepEqual(readFileSync(await download.path()),readFileSync(join(dir,'delivery',path)));
    for (const explicit of ['zh','ja','en']) {
      await open(explicit);
      assert.equal(await lang(),explicit==='zh'?'zh-CN':'en');
    }
    await page.getByRole('button',{name:'Favorite 01',exact:true}).click();
    await page.locator('#send').click();
    await page.getByLabel('Primary direction').selectOption('01');
    await page.getByLabel('Variations').fill('2');
    await page.getByLabel('Notes').fill('Keep the curve');
    await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
    await page.locator('#copy').click();
    assert.equal(await page.getByLabel('Copy manually').inputValue(),
      'For NOON, keep 01. Use 01 as the primary direction. Create 2 variations. Keep the curve.');
    await page.keyboard.press('Escape');
    await toggle();
    await page.locator('#send').click();
    assert.equal(await page.getByLabel('备注').inputValue(),'Keep the curve');
    assert.equal(await page.getByLabel('主方向').inputValue(),'01');
    assert.deepEqual(errors,[]);
    await page.close();
    console.log(locale,width,'offline locale and state passed');
  }
} finally { await browser.close(); }
