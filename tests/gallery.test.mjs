import test from 'node:test';
import assert from 'node:assert/strict';
import {dependency, parseSvgBytes} from '../scripts/svg.mjs';
import {pack} from '../scripts/pack.mjs';
import {artworkLabels} from '../scripts/studio-ui.mjs';
import {present} from '../scripts/proof.mjs';

const source = Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 50"><path fill="#203070" fill-rule="evenodd" d="M0 0H50V50H0Z M10 10H40V40H10Z"/><path fill="#cc5511" d="M60 0H100V50H60Z"/></svg>');
const mark = parseSvgBytes(source, '03-mark.svg');

test('HTML preserves proposal numbers and renders white ink over transparent counters', async () => {
  const html = await present([mark, parseSvgBytes(source, '01-other.svg')], {
    title:'Test', format:'html', mode:'board'
  });
  assert.ok(html.includes('03 / 01 (100%)'));
  const items = JSON.parse(html.match(/const ITEMS = (.+);/)[1]);
  assert.equal(items[0].exportName, '03-mark.svg');
  const sharp = dependency('sharp');
  const white = Buffer.from(items[0].whiteSrc.split(',')[1], 'base64');
  const pixels = await sharp(white).resize(100,50).raw().toBuffer();
  assert.deepEqual([...pixels.subarray(0,4)], [255,255,255,255]);
  assert.equal(pixels[4*(25*100+25)+3],0);
});

test('offline archive contains every declared variant at the requested sizes', async () => {
  const JSZip = dependency('jszip');
  const portal = await JSZip.loadAsync(await pack([mark],{sizes:[32,128]}));
  const bundle = await JSZip.loadAsync(await portal.file('assets.zip').async('nodebuffer'));
  const manifest = JSON.parse(await bundle.file('manifest.json').async('string'));
  const entry = manifest.marks[0];
  assert.equal(entry.number, '01');
  assert.equal(entry.proposal, '03');
  assert.equal(entry.files.length,9);
  assert.deepEqual(await bundle.file(entry.folder+'/svg/original.svg').async('nodebuffer'),source);
  const html = await portal.file('index.html').async('string');
  const downloads = JSON.parse(html.match(/const downloads = (.+);/)[1]);
  for (const {path} of entry.files) {
    const actual = await bundle.file(path).async('nodebuffer');
    assert.deepEqual(actual, await portal.file(path).async('nodebuffer'));
    assert.equal(downloads[path], actual.toString('base64'));
  }
});

test('display labels follow source numbers across package order and never infer missing IDs', () => {
  const items = [
    {name:'01-symbol.svg',title:'Example / 图形'},
    {name:'wide.svg',title:'横排'},
    {name:'03-combo.svg',title:'组合'}
  ];
  const packed = [items[2],items[0],items[1]].map(({name,title},i) =>
    ({source:name,title,number:'0'+(i+1)}));
  assert.deepEqual(artworkLabels('Example',items),['01 图形','横排','03 组合']);
  assert.deepEqual(artworkLabels('Example',packed),['03 组合','01 图形','横排']);
  assert.deepEqual(artworkLabels('Example',[items[1],items[1]]),['横排 · 资产 01','横排 · 资产 02']);
});
