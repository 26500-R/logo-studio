// Pass a three-asset preview directory. Optional integration test using Chrome and playwright-core.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

const {chromium} = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({channel:'chrome'});
const root = resolve(process.argv[2]);
try {
  for (const width of [390,1440]) {
    const page = await browser.newPage({locale:'zh-CN',viewport:{width,height:width===390?844:900}, offline:true, reducedMotion:'reduce'});
    page.setDefaultTimeout(3500);
    const errors = [];
    page.on('pageerror', e=>errors.push(e.message));
    await page.addInitScript(() => {
      Object.defineProperty(navigator,'clipboard',{value:{writeText:async text=>window.copied=text}});
    });
    const button = name => page.getByRole('button',{name,exact:true});
    const open = async file => {
      await page.goto(pathToFileURL(resolve(root,file)).href);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    };
    await open('board.html');
    const choices = page.getByRole('group',{name:'方案'}).getByRole('button');
    await choices.nth(2).click();
    await button('并排对比').click();
    assert.equal(await choices.nth(2).getAttribute('aria-pressed'),'true');
    await choices.nth(1).click();
    assert.equal(await page.getByRole('button',{name:/^放大 /}).count(),3);
    await choices.first().click();
    assert.equal(await page.getByRole('button',{name:/^放大 /}).count(),2);
    await button('总览').click();
    await page.getByRole('button',{name:/^选择 /}).last().click();
    await button('放大查看当前标志方案').click();
    await button('全屏').click();
    await page.waitForFunction(()=>!!document.fullscreenElement);
    await button('关闭 (Esc)').click();
    await page.waitForFunction(()=>!document.fullscreenElement);
    const names = await choices.allTextContents();
    assert.ok(names.every(label => /^\d{2} /.test(label)));
    const note = await page.locator('#workDescription').textContent();
    assert.equal(await page.locator('.hero-wall .hero-lead').count(),0);
    await open('delivery/index.html');
    const assets = page.getByRole('group',{name:'交付资产切换'}).getByRole('button');
    const pick = page.getByRole('combobox',{name:'预览资产'});
    const manifest = JSON.parse(await readFile(resolve(root,'delivery/manifest.json'),'utf8'));
    for (const [i,entry] of manifest.marks.entries()) {
      const label = names.find(name=>name.startsWith(entry.proposal+' '));
      assert.ok(label);
      assert.equal((await assets.nth(i).textContent()).trim(),label);
      assert.equal(await pick.locator('option').nth(i).textContent(),label);
      await assets.nth(i).click();
      assert.equal(await pick.inputValue(),String(i));
      const svg = page.getByRole('link',{name:'下载 SVG',exact:true});
      assert.equal(await svg.getAttribute('href'),entry.folder+'/svg/original.svg');
      const [file] = await Promise.all([page.waitForEvent('download'),svg.click()]);
      assert.deepEqual(await readFile(await file.path()),await readFile(resolve(root,entry.source)));
    }
    await pick.selectOption({label:names[2]});
    await button('工具').click();
    assert.ok(note && await page.locator('#workDescription').textContent()===note);
    await page.keyboard.press('Escape');
    for (const [scene,systems] of [['电脑',['Windows','macOS']],['手机',['Android','iOS']]]) {
      await button(scene).click();
      const panel = page.getByRole('region',{name:scene});
      for (const system of systems) {
        await button(system).click();
        assert.equal(await panel.getAttribute('data-os'),system);
        if (scene==='电脑') {
          assert.equal(await panel.locator('.dock').isVisible(),system==='macOS');
          assert.equal(await panel.locator('.taskbar').isVisible(),system==='Windows');
        } else {
          assert.equal(await panel.locator('.launcher img').count(),1);
          const radius = await panel.locator('.launcher .app-tile').evaluate(el=>getComputedStyle(el).borderRadius);
          assert.equal(radius,system==='iOS'?'24%':'50%');
        }
      }
    }
    const group = page.getByRole('group',{name:'界面外观'});
    for (const scene of ['电脑','手机','互联网']) {
      await button(scene).click();
      for (const theme of ['深色','浅色']) {
        await group.getByRole('button',{name:theme}).click();
        for (let i=0; i<3; i++) {
          await page.getByRole('combobox',{name:'预览资产'}).selectOption(String(i));
          const src = await page.locator('#heroLogoImg').getAttribute('src');
          const images = page.getByRole('region',{name:scene}).getByRole('img');
          assert.ok(await images.count());
          assert.ok(await images.evaluateAll(async (all,src) => {
            await Promise.all(all.map(img=>img.decode()));
            return all.every(img=>img.src.includes(src.split('/')[0]+'/') && img.width && img.height && getComputedStyle(img).objectFit==='contain');
          },src));
          assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
        }
      }
    }
    for (const name of [/^复制 #/,/^复制 rgb/,/^复制 var/]) {
      const copy = page.getByRole('button',{name}).first();
      await copy.click();
      assert.equal(await page.evaluate(()=>window.copied),await copy.textContent());
    }
    for (const variant of ['original','black','white']) {
      await page.getByRole('combobox',{name:'下载颜色'}).selectOption(variant);
      await page.getByRole('combobox',{name:'PNG 像素尺寸'}).selectOption('512');
      for (const name of ['下载 SVG','下载 PNG']) {
        const link = page.getByRole('link',{name,exact:true});
        const path = await link.getAttribute('href');
        assert.ok(path.includes('/'+variant));
        const [download] = await Promise.all([page.waitForEvent('download'),link.click()]);
        assert.deepEqual(await readFile(await download.path()),await readFile(resolve(root,'delivery',path)));
      }
    }
    await open('compare.html');
    await button('深色').click();
    await page.getByRole('slider').press('ArrowRight');
    assert.equal(await page.getByRole('slider').inputValue(),'51');
    await open('audit.html');
    await page.getByText('仅看需复核',{exact:false}).first().click();
    assert.equal(await page.getByRole('radio',{name:/仅看需复核/}).isChecked(),true);
    assert.deepEqual(errors,[]);
    console.log(width,'offline controls, scenes and downloads passed');
    await page.close();
  }
} finally { await browser.close(); }
