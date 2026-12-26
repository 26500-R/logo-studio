import {createRequire} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {readFileSync,existsSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const browser=await chromium.launch({channel:'chrome'});
const dir=process.argv[2];
try {
  for(const width of [1440,390]){
    const mobile=width===390;
    const p=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width,height:mobile?844:900},hasTouch:mobile,isMobile:mobile});
    p.setDefaultTimeout(3500);
    p.on('pageerror',e=>{throw e});
    const open=file=>p.goto(pathToFileURL(join(dir,file)).href);
    const shot=(name,fullPage=false)=>p.screenshot({path:join(dir,'screenshots',name+'-'+width+'.png'),fullPage});
    const hit=name=>p.getByRole('button',{name,exact:true})[mobile?'tap':'click']();
    await p.addInitScript(()=>Object.defineProperty(navigator,'clipboard',{value:{writeText:async t=>window.copied=t}}));
    await open('index.html');
    await shot('index');
    if(!mobile)assert.ok(await p.locator('footer').evaluateAll(a=>a.every(el=>el.getBoundingClientRect().bottom<=innerHeight)));
    await p.reload();
    assert.equal(await p.locator('article').count(),12);
    for(const view of ['symbol','word','stacked','icon','horizontal']){
      await p.locator('#view').selectOption(view);
      await shot(view,view==='icon');
      for(const tone of ['black','white','color']){
        await p.locator('#tone').selectOption(tone);
        if(view==='icon' && tone!=='color')await shot('icon-'+tone,true);
        assert.ok(await p.evaluate(async()=>{
          await Promise.all([...document.images].map(i=>i.decode()));
          return document.documentElement.scrollWidth===innerWidth && [...document.images].every(i=>i.width>0&&i.height>0);
        }));
      }
      if(view==='icon')assert.deepEqual(await p.locator('article:first-child img').evaluateAll(a=>a.map(i=>i.width)),[16,24,32,48]);
    }
    for(const id of ['03','07'])await hit('收藏 '+id);
    await hit('对比');
    for(const id of ['03','07'])await p.getByLabel('对比 '+id).check();
    await hit('对比 2');
    await p.locator('#tone').selectOption('white');
    await shot('compare');
    for(const mode of ['horizontal','word','symbol','horizontal']){
      await p.locator('#view').selectOption(mode);
      const boxes=await p.locator('article:visible').evaluateAll(a=>a.map(el=>el.getBoundingClientRect().toJSON()));
      assert.equal(boxes.length,2);
      assert.equal(boxes[0].width,boxes[1].width);
      assert.equal(boxes[0].top!==boxes[1].top,mobile && mode!=='symbol');
      assert.ok(boxes[1].bottom<=(mobile?844:900));
      if(mode==='word')await shot('compare-word');
    }
    await p.locator('#tone').selectOption('black');
    await shot('black');
    await p.locator('#tone').selectOption('color');
    await hit('放大 07 光阑');
    await shot('detail');
    await hit('复制 #6842BC');
    assert.equal(await p.evaluate(()=>window.copied),'#6842BC');
    if(mobile){
      const c=await p.context().newCDPSession(p);
      for(const x of [80,150,210,290,0])await c.send('Input.dispatchTouchEvent',{
        type:x===80?'touchStart':x?'touchMove':'touchEnd',touchPoints:x?[{x,y:125}]:[]});
    }else await p.keyboard.press('ArrowLeft');
    assert.equal(await p.locator('#zoom strong').textContent(),'03 · 双星');
    await hit('关闭');
    await hit('反馈');
    await p.getByLabel('主方向').selectOption('07');
    await p.getByLabel('衍生数量').fill('1');
    await p.getByLabel('备注').fill('拉开光阑叶片和字标间距');
    await hit('复制反馈');
    assert.equal(await p.evaluate(()=>window.copied),'ORBIT 保留 03、07。以 07 为主方向，再生成 1 稿。拉开光阑叶片和字标间距。');
    const transfer=p.waitForEvent('download');
    await hit('下载 JSON');
    const file=await transfer;
    const data=JSON.parse(readFileSync(await file.path(),'utf8'));
    assert.equal(data.selected[1].sources.word.file,'07-word.svg');
    await file.saveAs(join(dir,'selection.json'));
    if(existsSync(join(dir,'refine.html'))){
      await open('refine.html');
      await shot('refine');
      await p.locator('#view').selectOption('icon');
      for(const tone of ['color','black','white']){
        await p.locator('#tone').selectOption(tone);
        await shot('refine-icon-'+tone);
      }
      const icons=await p.locator('article[data-id="07a"] img').evaluateAll(a=>a.map(i=>i.src.split(',')[1]));
      assert.equal(icons.length,4);
      for(const icon of icons)assert.deepEqual(Buffer.from(icon,'base64'),readFileSync(join(dir,'source/07a-icon.svg')));
      assert.deepEqual(await p.locator('article').evaluateAll(a=>a.map(c=>c.dataset.id)),['03','07','07a']);
      await open('delivery/index.html');
      await shot('delivery');
      const [svg]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name:'下载 SVG',exact:true}).click()]);
      assert.deepEqual(readFileSync(await svg.path()),readFileSync(join(dir,'source/07a-horizontal.svg')));
      await hit('07a 光阑 · 小图标');
      const [icon]=await Promise.all([p.waitForEvent('download'),p.getByRole('link',{name:'下载 SVG',exact:true}).click()]);
      assert.deepEqual(readFileSync(await icon.path()),readFileSync(join(dir,'source/07a-icon.svg')));
      for(const variant of ['original','black','white']){
        await p.getByLabel('下载颜色').selectOption(variant);
        for(const size of [16,24,32,48]){
          await p.getByLabel('PNG 像素尺寸').selectOption(String(size));
          const link=p.getByRole('link',{name:'下载 PNG',exact:true});
          assert.equal(await link.getAttribute('href'),'05-07a-icon/png/'+variant+'-'+size+'.png');
          if(size!==(mobile?24:48))continue;
          const [png]=await Promise.all([p.waitForEvent('download'),link.click()]);
          const bytes=readFileSync(await png.path());
          assert.deepEqual(bytes,readFileSync(join(dir,'delivery/05-07a-icon/png',variant+'-'+size+'.png')));
          assert.equal(bytes.readUInt32BE(16),size);
          assert.equal(bytes.readUInt32BE(20),size);
        }
      }
    }
    console.log(width,'passed');
  }
} finally {await browser.close()}
