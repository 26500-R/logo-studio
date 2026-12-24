import {readFileSync, statSync} from 'node:fs';
import {basename, extname} from 'node:path';
import {createRequire} from 'node:module';

// Resolve from the Codex Node executable, never from the submitted SVG's folder.
const runtime = createRequire(process.execPath);
export function dependency(name) {
  try { return runtime(name); }
  catch (error) {
    throw new Error('Cannot load ' + name + ' from ' + process.execPath +
      '. Use the bundled Codex Node runtime (references/export.md). ' + error.message);
  }
}

// Intentionally narrow: self-contained static logo artwork, not arbitrary web SVG.
const svgNS = 'http://www.w3.org/2000/svg';
const tags = new Set(('svg g title desc defs use symbol path rect circle ellipse line polygon polyline ' +
  'linearGradient radialGradient stop clipPath mask pattern text tspan textPath').split(' '));
const hiddenDefs = new Set('defs clipPath mask pattern symbol'.split(' '));
const drawable = new Set('use path rect circle ellipse line polygon polyline text'.split(' '));
const reference = /^url\(\s*(['"]?)#([^'")\s]+)\1\s*\)$/i;
const fail = message => { throw new Error(message); };

export function parseLogo(file) {
  if (extname(file).toLowerCase() !== '.svg') fail('Expected an .svg file');
  if (statSync(file).size > 4 * 1024 * 1024) fail('Logo exceeds 4 MiB');
  return parseSvgBytes(readFileSync(file),file);
}

export function parseSvgBytes(bytes, file='logo.svg') {
  if (bytes.length > 4*1024*1024) fail('Logo exceeds 4 MiB');
  if (!Buffer.isBuffer(bytes)) bytes=Buffer.from(bytes);
  const xml = new TextDecoder('utf-8', {fatal:true}).decode(bytes);
  const parser = dependency('sax').parser(true, {xmlns:true, strictEntities:true});
  const ids = new Set(), refs = new Set(), stack = [], warnings = new Set();
  const label = {title:'', desc:''};
  let view, atSize, objects = 0, count = 0;
  const names=new Set();
  parser.onopentagstart=()=>names.clear();
  parser.onattribute=a=>{
    const name=a.uri ? a.uri+'|'+a.local : a.name;
    if(names.has(name)) fail('Duplicate attribute '+a.name);
    names.add(name);
  };
  parser.ondoctype = () => fail('DOCTYPE is not supported');
  parser.onprocessinginstruction = ({name, body}) => {
    if (name !== 'xml' || count) fail('Processing instructions are not supported');
    if (/encoding\s*=/i.test(body) && !/encoding\s*=\s*['"]utf-?8['"]/i.test(body))
      fail('Use UTF-8 encoding');
  };
  parser.onopentag = node => {
    const tag = node.local;
    const attr = key => node.attributes[key]?.value;
    if (!stack.length) {
      if (count || tag !== 'svg' || node.prefix || node.uri !== svgNS) fail('One unprefixed svg root with xmlns="' + svgNS + '" required');
      const tokens = (attr('viewBox') || '').trim().split(/\s*,\s*|\s+/);
      view = tokens.map(t => /^[+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(t) ? Number(t) : NaN);
      if (view.length !== 4 || !view.every(Number.isFinite) || view[2] <= 0 || view[3] <= 0)
        fail('viewBox needs four numbers with positive width and height');
      for (const key of ['width','height']) {
        const value=attr(key)?.trim();
        if (value!==undefined && value!=='auto' &&
          (!/^\+?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?(?:px|pt|pc|in|cm|mm|em|ex|rem|%)?$/i.test(value)
          || !(parseFloat(value)>0) || !Number.isFinite(parseFloat(value)))) fail('Invalid root '+key);
      }
      const w=attr('width'),h=attr('height');
      if (w && h && /^[.\d]+(px)?$/.test(w) && /^[.\d]+(px)?$/.test(h)
        && Math.abs((parseFloat(w)/parseFloat(h))/(view[2]/view[3])-1)>.01)
        warnings.add('Intrinsic ratio differs from viewBox. Exports use the viewBox ratio.');
      // Set the viewport before rasterization to avoid upscaling an icon-sized bitmap.
      // Keep the original byte stream intact for SVG download and editing.
      const body = xml.slice(parser.position);
      const attrs = Object.values(node.attributes)
        .filter(a => !['width','height'].includes(a.name))
        .map(a => a.name + '="' + a.value.replaceAll('&','&amp;').replaceAll('<','&lt;')
          .replaceAll('"','&quot;') + '"').join(' ');
      atSize = (w,h) => Buffer.from('<' + node.name + ' ' + attrs + ' width="' + w +
        '" height="' + h + '">' + body);
    }
    if (node.uri !== svgNS || !tags.has(tag)) fail('Unsupported element <' + node.name + '>');
    if (++count > 20000 || stack.length > 80) fail('Simplify deeply nested or oversized artwork');
    for (const a of Object.values(node.attributes)) {
      const key = a.local.toLowerCase(), v = a.value.trim();
      if (a.uri === 'http://www.w3.org/2000/xmlns/') continue;
      if (/^on/.test(key) || ['style','src','base','filter','cursor'].includes(key))
        fail('Unsupported attribute ' + a.name + ' (use static presentation attributes)');
      if (key === 'id') {
        if (!v || /\s/.test(a.value) || ids.has(v)) fail('Empty, spaced or duplicate id: ' + v);
        ids.add(v);
      }
      if (key === 'href') {
        if (!/^#[^\s#]+$/.test(v)) fail('Only local #id references are allowed');
        refs.add(v.slice(1));
      }
      if (/url\s*\(/i.test(v)) {
        const m = reference.exec(v);
        if (!m) fail('Use a local url(#id) reference');
        refs.add(m[2]);
      }
      if (/\\|\/\*|(?:javascript|data|file|https?):/i.test(v)) fail('External or escaped value in ' + a.name);
    }
    if (tag === 'path' && !/^\s*[Mm][\s\d+.-]/.test(attr('d') || '')) fail('Missing path or initial moveto');
    if (tag === 'text') warnings.add('Live text depends on installed fonts');
    if (drawable.has(tag) && !stack.some(t => hiddenDefs.has(t))) objects++;
    stack.push(tag);
  };
  const capture = value => {
    const key = stack.at(-1);
    if (stack.length === 2 && (key === 'title' || key === 'desc')) label[key] += value;
  };
  parser.ontext = capture;
  parser.oncdata = capture;
  parser.onclosetag = () => stack.pop();
  parser.write(xml).close();
  for (const ref of refs) if (!ids.has(ref)) fail('Unresolved reference #' + ref);
  if (!objects) fail('No drawable artwork outside definitions');
  if (!label.title.trim()) warnings.add('Consider adding a title');
  return {name:basename(file), title:label.title.trim() || basename(file,extname(file)),
    desc:label.desc.trim(), view, bytes, atSize, warnings:[...warnings]};
}
