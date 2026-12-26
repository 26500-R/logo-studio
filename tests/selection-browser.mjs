// Optional Chrome regression against the ORBIT fixtures. Pass the preview directory.
import {createRequire} from 'node:module';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {writeFileSync,existsSync,readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const {chromium}=createRequire(import.meta.url)('playwright-core');
const root=process.argv[2];
const browser=await chromium.launch({channel:'chrome'});
try {
  for(const width of [1440,390]) {
    const mobile=width===390;
    const page=await browser.newPage({locale:'zh-CN',offline:true,viewport:{width,height:mobile?844:900},isMobile:mobile,hasTouch:mobile});
    const errors=[];
    page.on('pageerror',e=>errors.push(e.message));
    page.setDefaultTimeout(3000);
    const open=async (name,n)=>{
      await page.goto(pathToFileURL(join(root,name+'.html')).href);
      assert.equal(await page.locator('article').count(),n);
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth && [...document.images].every(i=>!i.src||i.naturalWidth)));
    };
    const snap=(name,fullPage=false)=>page.screenshot({path:join(root,'screenshots',name+'-'+width+'.png'),fullPage});
    const click=name=>page.getByRole('button',{name,exact:true})[mobile?'tap':'click']();
    await open('one',1);
    assert.ok(await page.locator('#compare').isDisabled());
    await open('all',24);
    await snap('all',true);
    await open('index',12);
    await snap('index');
    if(!mobile)assert.ok(await page.locator('footer').evaluateAll(rows=>rows.every(el=>el.getBoundingClientRect().bottom<=innerHeight)));
    if(mobile)await page.evaluate(()=>Object.defineProperty(window,'localStorage',{get(){throw Error('disabled')}}));
    await click('放大 01 ORBIT / eclipse');
    await snap('zoom');
    await click('关闭');
    for(const id of ['01','03','07'])await click('收藏 '+id);
    await click('收藏 01');
    await click('收藏 2');
    assert.equal(await page.locator('article:visible').count(),2);
    await click('放大 03 ORBIT / parallax');
    if(mobile){
      const client=await page.context().newCDPSession(page);
      for(const x of [300,230,140,80,0]) await client.send('Input.dispatchTouchEvent',{
        type:x===300?'touchStart':x?'touchMove':'touchEnd',touchPoints:x?[{x,y:335}]:[]});
    } else await page.keyboard.press('ArrowRight');
    await page.locator('#zoom strong').getByText('07').waitFor();
    await page.keyboard.press('ArrowLeft');
    assert.equal(await page.locator('#zoom strong').textContent(),'03');
    await page.keyboard.press('Escape');
    await click('收藏 2');
    await click('对比');
    for(const id of ['01','03','07'])await page.getByRole('checkbox',{name:'对比 '+id}).check();
    await click('对比 3');
    assert.equal(await page.locator('article:visible').count(),3);
    await click('深底'); await click('黑白');
    await snap('compare');
    await click('全部');
    await click('反馈');
    await page.evaluate(mobile=>Object.defineProperty(navigator,'clipboard',{value:mobile?undefined:{writeText:async text=>window.result=text}}),mobile);
    const copied=()=>mobile?page.getByLabel('手动复制').inputValue():page.evaluate(()=>window.result);
    await click('复制反馈');
    assert.equal(await copied(),'ORBIT 保留 03、07。');
    await page.getByLabel('主方向').selectOption('07');
    await page.getByLabel('衍生数量').fill('2');
    await page.getByLabel('备注').fill('保留四角轮廓，比较加宽与断开');
    await click('复制反馈');
    assert.equal(await copied(),'ORBIT 保留 03、07。以 07 为主方向，再生成 2 稿。保留四角轮廓，比较加宽与断开。');
    if(mobile)assert.ok(await page.getByLabel('手动复制').evaluate(el=>el.selectionStart===0&&el.selectionEnd===el.value.length));
    await snap('feedback');
    const transfer=page.waitForEvent('download');
    await click('下载 JSON');
    const saved=await transfer;
    assert.equal(saved.suggestedFilename(),'selection.json');
    const result=readFileSync(await saved.path(),'utf8');
    const data=JSON.parse(result);
    assert.deepEqual(data.selected.map(x=>x.id),['03','07']);
    assert.equal(data.primary,'07');
    assert.equal(data.count,2);
    assert.equal(data.note,'保留四角轮廓，比较加宽与断开');
    const file=join(root,'selection.json');
    if(!existsSync(file))writeFileSync(file,result,{flag:'wx'});
    assert.equal(readFileSync(file,'utf8'),result);
    await page.reload();
    assert.equal(await page.locator('article .heart[aria-pressed=true]').count(),mobile?0:2);
    assert.ok(await page.evaluate(()=>!JSON.stringify(localStorage).includes('保留四角')));
    if(existsSync(join(root,'refine.html'))){
      await open('refine',4);
      assert.equal(await page.locator('article .heart[aria-pressed=true]').count(),0);
      await snap('refine');
      await click('收藏 07a');
      await click('反馈');
      await page.evaluate(()=>Object.defineProperty(navigator,'clipboard',{value:undefined}));
      await click('复制反馈');
      assert.equal(await page.getByLabel('手动复制').inputValue(),'ORBIT 保留 07a。');
      await click('关闭');
      await click('收藏 07a');
      await click('图标');
      await snap('icon');
      await click('32 px');
      assert.equal((await page.locator('article img').first().boundingBox()).width,32);
      await page.goto(pathToFileURL(join(root,'delivery/index.html')).href);
      await snap('delivery');
      const download=page.waitForEvent('download');
      await page.getByRole('link',{name:'下载 SVG'}).first().click();
      assert.deepEqual(readFileSync(await (await download).path()),readFileSync(join(root,'source/07a-zenith-wide.svg')));
    }
    assert.deepEqual(errors,[]);
    console.log(width,'passed');
  }
} finally { await browser.close(); }
