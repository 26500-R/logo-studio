// Optional Chrome integration test. Pass a generated three-mark preview directory.
// Run with playwright-core available locally or on NODE_PATH.
import {createRequire} from 'node:module';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import assert from 'node:assert/strict';

const {chromium} = createRequire(import.meta.url)('playwright-core');
const browser = await chromium.launch({channel:'chrome'});
try {
  for (const [file, tabs] of [['board.html','#catalogueList'], ['delivery/index.html','#heroSwitcher']]) {
    const page = await browser.newPage({viewport:{width:390,height:844}, hasTouch:true, isMobile:true});
    page.setDefaultTimeout(3000);
    await page.goto(pathToFileURL(resolve(process.argv[2],file)).href);
    const client = await page.context().newCDPSession(page);
    const send = (type,x,y) => client.send('Input.dispatchTouchEvent',{
      type, touchPoints:type === 'touchEnd' ? [] : [{x,y}]
    });
    const selected = () => page.locator(tabs+' button').evaluateAll(bs =>
      bs.findIndex(b => b.getAttribute('aria-pressed') === 'true'));
    const tap = async selector => {
      const box = await page.locator(selector).boundingBox();
      assert.ok(box,selector);
      await send('touchStart',box.x+box.width/2,box.y+box.height/2);
      await send('touchEnd');
    };
    await page.evaluate(() => {
      window.taps = 0;
      document.addEventListener('click', () => window.taps++, true);
    });
    for (let i=0; i<8; i++) {
      const before = await selected();
      const direction = i%2 ? -1 : 1;
      const after = (before+direction+3)%3;
      const other = (before-direction+3)%3;
      const count = await page.evaluate(() => window.taps);
      await send('touchStart',195+direction*85,180);
      for (const offset of (i%4 < 2 ? [-85] : [55,20,-20,-85]))
        await send('touchMove',195+direction*offset,180);
      await send('touchEnd');
      assert.equal(await selected(),after);
      assert.equal(await page.locator('.lightbox.is-open').count(),0);
      // Alternate immediate taps on a different tab and on the artwork.
      if (i%4 === 0 || i%4 === 3) {
        await tap(tabs+' button:nth-child('+(other+1)+')');
        assert.equal(await selected(),other);
        assert.equal(await page.evaluate(() => window.taps),count+1);
      }
      await tap('#heroLogoFrame');
      await page.waitForSelector('.lightbox.is-open');
      await tap('#lbFullscreen');
      await page.waitForFunction(() => !!document.fullscreenElement);
      await tap('#lbClose');
      await page.waitForFunction(() => !document.fullscreenElement && !document.querySelector('.lightbox.is-open'));
      assert.equal(await page.evaluate(() => window.taps), count + (i%4 === 0 || i%4 === 3 ? 4 : 3));
    }
    console.log(file,'8 swipes, taps and fullscreen cycles passed');
    await page.close();
  }
} finally { await browser.close(); }
