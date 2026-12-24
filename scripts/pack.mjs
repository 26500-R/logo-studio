// Packaging is entirely in memory. The CLI decides whether a destination may be written.
import {dependency, parseSvgBytes} from './svg.mjs';
import {
  esc as escape, STUDIO_CSS, STUDIO_CLIENT_JS,
  renderTopbar, renderToolboxDrawer, renderLightbox
} from './studio-ui.mjs';
const pad = n => String(n).padStart(2,'0');
const inks = {original: null, black: '#000000', white: '#FFFFFF'};
const names = {original:'原色', black:'单色黑', white:'反白'};
const paintNames = new Set(['fill','stroke','color','stop-color']);
const iconSizes = [16,32,48,256];

function dimensions(view, edge) {
  const [, , w, h] = view;
  return [w,h].map(n => Math.max(1, Math.round(edge * (n / Math.max(w,h)))));
}

function openTag(tag, attributes) {
  const attrs = Object.entries(attributes).map(([k,v]) => ' ' + k + '="' + escape(v) + '"');
  return '<' + tag.name + attrs.join('') + (tag.isSelfClosing ? '/>' : '>');
}

// Change presentation attributes only, never path data, text, IDs or the original bytes.
// Preserve masks and paints with intrinsic alpha via a separate SVG alpha mask.
async function inspect(mark, sharp) {
  const xml = mark.bytes.toString('utf8');
  const parser = dependency('sax').parser(true,{xmlns:true,strictEntities:true});
  const tags=[], ids=new Set(), colors=new Set(), palette=new Map(), unknown=[];
  let excluded = 0, needsMask = false;
  parser.onopentag = node => {
    if (node.local === 'mask') needsMask = true;
    if (excluded || ['mask','clipPath'].includes(node.local)) excluded++;
    const attrs = Object.fromEntries(Object.values(node.attributes).map(a=>[a.name,a.value]));
    if (attrs.id) ids.add(attrs.id);
    const paints=[];
    for (const [key,value] of Object.entries(attrs)) {
      if (!paintNames.has(key) || excluded) continue;
      const v=value.trim();
      if (/^(?:none|transparent|currentColor|inherit)$|^url\s*\(/i.test(v)) continue;
      paints.push(key);
      colors.add(v);
    }
    if (!tags.length || paints.length || node.local === 'stop') {
      tags.push({name:node.name,local:node.local,isSelfClosing:node.isSelfClosing,
        attrs,paints,start:parser.startTagPosition-1,end:parser.position});
    }
  };
  parser.onclosetag = () => { if (excluded) excluded--; };
  parser.write(xml).close();
  for (const color of colors) {
    let rgba;
    try {
      rgba=await sharp({create:{width:1,height:1,channels:4,background:color}}).raw().toBuffer();
    } catch {
      unknown.push(color);
      needsMask=true;
      continue;
    }
    if (rgba[3] !== 255) needsMask=true;
    if (rgba[3] === 0) continue;
    const hex='#'+rgba.subarray(0,rgba[3]===255 ? 3 : 4).toString('hex').toUpperCase();
    palette.set(hex,{hex,rgba:[...rgba]});
  }

  function flat(ink) {
    const parts=[];
    let pos=0;
    for (const tag of tags) {
      const a={...tag.attrs};
      for (const k of tag.paints) a[k]=ink;
      if (tag===tags[0]) {
        if (!a.fill || /^inherit$/i.test(a.fill)) a.fill=ink;
        a.color=ink;
      }
      if (tag.local==='stop' && !a['stop-color']) a['stop-color']=ink;
      parts.push(xml.slice(pos,tag.start),openTag(tag,a));
      pos=tag.end;
    }
    return Buffer.from(parts.join('')+xml.slice(pos));
  }

  function masked(ink) {
    const root=tags[0], [x,y,w,h]=mark.view;
    let id='logo-alpha';
    while (ids.has(id)) id+='x';
    const box=' x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"';
    const nested=openTag(root,{...root.attrs,x,y,width:w,height:h})+xml.slice(root.end);
    return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" viewBox="'+mark.view.join(' ')+'">'+
      '<title>'+escape(mark.title)+'</title><desc>'+escape(mark.desc)+'</desc>'+
      '<defs><mask id="'+id+'" mask-type="alpha" maskUnits="userSpaceOnUse"'+box+'>'+nested+
      '</mask></defs><rect'+box+' fill="'+ink+'" mask="url(#'+id+')"/></svg>');
  }

  // A declared colour may behave differently across renderers. Verify the actual
  // silhouettes, including alpha, before describing either variant as usable.
  const [w,h]=dimensions(mark.view,256);
  const raw=art=>sharp(art.atSize(w,h),{failOn:'error'}).ensureAlpha().raw().toBuffer();
  const original=await raw(mark), variants={original:mark};
  const valid=async build=>{
    for (const [key,level] of [['black',0],['white',255]]) {
      const art=parseSvgBytes(build(inks[key]),key+'.svg');
      const out=await raw(art);
      if (out.length!==original.length) return false;
      for (let i=0;i<out.length;i+=4) {
        if (Math.abs(out[i+3]-original[i+3])>2) return false;
        if (out[i+3]>8) for (let c=0;c<3;c++) if (Math.abs(out[i+c]-level)>2) return false;
      }
      variants[key]=art;
    }
    return true;
  };
  if (!needsMask && !(await valid(flat))) needsMask=true;
  if (needsMask && !(await valid(masked))) {
    throw Error(mark.name+': unable to preserve opacity in monochrome. Supply a simplified transparent mark.');
  }
  let coverage=0, brightness=0;
  for (let i=0;i<original.length;i+=4) {
    const a=original[i+3];
    coverage+=a;
    brightness+=a*(0.21*original[i]+0.72*original[i+1]+0.07*original[i+2]);
  }
  const opaque=coverage===255*w*h, lightInk=brightness>coverage*170;
  return {palette:[...palette.values()],unknown,needsMask,opaque,lightInk,variants};
}

// A standards-based ICO directory with PNG frames. 0 encodes 256 pixels.
function favicon(frames) {
  const header=Buffer.alloc(6+16*frames.length);
  header.writeUInt16LE(1,2);
  header.writeUInt16LE(frames.length,4);
  let offset=header.length;
  frames.forEach((image,i)=>{
    const p=6+i*16;
    header[p]=header[p+1]=iconSizes[i]%256;
    header.writeUInt16LE(1,p+4);
    header.writeUInt16LE(32,p+6);
    header.writeUInt32LE(image.length,p+8);
    header.writeUInt32LE(offset,p+12);
    offset+=image.length;
  });
  return Buffer.concat([header,...frames]);
}

function proof(title, entries) {
  const first = entries[0];
  const isCompact = e => e.viewBox[2] / e.viewBox[3] < 1.5;
  const kindLabel = e => {
    const r = e.viewBox[2] / e.viewBox[3];
    return r > 1.35 ? '横版 · Wordmark' : r < 0.9 ? '竖版 · Vertical' : '方形 · Emblem';
  };
  const palette = [];
  const seenHex = new Set();
  for (const entry of entries) {
    for (const c of entry.colors) {
      if (!seenHex.has(c.hex)) {
        seenHex.add(c.hex);
        palette.push({...c, source: entry.title});
      }
    }
  }

  // Pick best candidates for application mockups: prefer square/compact for App Icon if available
  const iconEntry = entries.find(e => e.viewBox[2] === e.viewBox[3]) || entries.find(isCompact) || first;
  const wideEntry = entries.find(e => !isCompact(e)) || first;

  const clientEntries = entries.map(e => ({
    number: e.number,
    folder: e.folder,
    title: e.title,
    description: e.description || '品牌视觉识别核心矢量资产，支持原色、单色黑与反白多媒介输出。',
    viewBox: e.viewBox,
    kindLabel: kindLabel(e),
    isCompact: isCompact(e),
    lightInk: e.lightInk,
    favicon: e.favicon,
    notes: e.notes,
    svg: {
      original: e.folder + '/svg/original.svg',
      black: e.folder + '/svg/black.svg',
      white: e.folder + '/svg/white.svg'
    },
    pngs: e.files
      .filter(f => f.path.endsWith('.png'))
      .map(f => ({path: f.path, variant: f.variant, width: f.width, height: f.height}))
  }));

  const deliveryRows = entries.map(entry => {
    const svgLinks = Object.keys(inks).map(key =>
      `<a class="text-action" href="${entry.folder}/svg/${key}.svg" download>${names[key]} SVG</a>`
    ).join('');
    const pngLinks = entry.files
      .filter(f => f.variant === 'original' && f.path.endsWith('.png'))
      .map(f => `<a class="text-action" href="${f.path}" download>${f.width}×${f.height}</a>`)
      .join('');
    const icoLink = entry.favicon
      ? `<a class="text-action" href="${entry.folder}/favicon.ico" download>favicon.ico</a>`
      : '';
    const notesHtml = entry.notes.length
      ? `<div style="width:100%;font-size:12px;color:var(--warn-ink);margin-top:4px;">${entry.notes.map(n => escape(n)).join(' · ')}</div>`
      : '';
    return `
      <div class="delivery-row">
        <div>
          <span class="delivery-label"><span class="mono" style="opacity:.6;margin-right:8px;">${entry.number}</span>${escape(entry.title)}</span>
          <span class="delivery-sub">${escape(kindLabel(entry))}</span>
        </div>
        <div class="delivery-actions">${svgLinks}${pngLinks}${icoLink}</div>
        ${notesHtml}
      </div>
    `;
  }).join('');

  const body = `
    ${renderTopbar({
      brand: title,
      links: [
        {href: '#hero', label: '主标'},
        {href: '#lockups', label: '体系'},
        ...(palette.length ? [{href: '#chromatic', label: '色彩'}] : []),
        {href: '#applications', label: '应用'},
        {href: '#delivery', label: '交付'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="hero" data-bg="${first.lightInk ? 'dark' : 'light'}">
        <div class="wrap hero-stage">
          <div class="hero-logo-frame ${isCompact(first) ? 'is-compact-ratio' : ''}" id="heroLogoFrame" role="button" tabindex="0" aria-label="放大查看主标">
            <img id="heroLogoImg" src="${first.folder}/svg/original.svg" alt="${escape(first.title)}">
            <div class="guides-layer" aria-hidden="true"><div class="guides-h"></div></div>
          </div>
        </div>
        <div class="wrap hero-foot">
          <div class="hero-lead-row">
            <p class="hero-lead" id="heroLead">${escape(clientEntries[0].description)}</p>
            <span class="hero-caption-note" id="heroCaptionNote">${first.number} / ${escape(first.title)}</span>
          </div>
          <div class="catalogue-bar">
            <div class="catalogue-list" id="heroSwitcher" role="tablist" aria-label="交付资产切换"></div>
            <div class="delivery-actions">
              <a class="text-action" id="heroSvgDl" href="${first.folder}/svg/original.svg" download>下载原稿 SVG</a>
              <a class="text-action" href="colors.css" download>colors.css</a>
            </div>
          </div>
        </div>
      </section>

      <section class="spread-section" id="lockups">
        <div class="wrap spread-grid">
          <div class="darkroom-plate" id="spreadPlate" data-bg="dark">
            <div class="darkroom-plate-head">
              <span id="plateAssetNum">ASSET ${first.number}</span>
              <div style="display:flex;gap:14px;">
                <button type="button" class="text-action" data-plate-ink="white" style="color:inherit;">反白</button>
                <button type="button" class="text-action" data-plate-ink="original" style="color:inherit;">原色</button>
                <button type="button" class="text-action" data-plate-ink="black" style="color:inherit;">单色黑</button>
              </div>
            </div>
            <div class="darkroom-plate-stage" id="plateLogoStage" role="button" tabindex="0" aria-label="在灯箱中查看当前资产">
              <img id="plateLogoImg" src="${first.folder}/svg/white.svg" alt="${escape(first.title)}">
            </div>
            <div class="darkroom-plate-foot">
              <span id="plateTitle">${escape(first.title)}</span>
              <span id="plateVariantLabel" class="mono">WHITE VARIANT</span>
            </div>
          </div>

          <div class="editorial-col">
            <div>
              <div class="kicker">Brand Architecture · 交付资产体系</div>
              <h2 class="editorial-title">${escape(title)}<br>矢量与多媒介规范</h2>
              <p class="editorial-copy" id="spreadDesc">${escape(clientEntries[0].description)}</p>
            </div>
            <div class="lockup-index" id="lockupIndex" role="tablist" aria-label="资产目录"></div>
          </div>
        </div>
      </section>

      ${palette.length ? `
      <section class="chromatic-section" id="chromatic">
        <div class="wrap chromatic-head">
          <div>
            <div class="kicker">Chromatic Immersion · 品牌色彩系统</div>
            <h2>标准色值与变量</h2>
          </div>
          <span class="chromatic-hint">点击任意色带静默复制色值与 CSS 变量</span>
        </div>
        <div class="color-bands" id="colorBands"></div>
      </section>` : ''}

      <section class="apps-section" id="applications">
        <div class="wrap">
          <div class="apps-intro">
            <div>
              <div class="kicker">Applications &amp; Clear Space · 真实媒介与留白</div>
              <h2>跨媒介比例与最小尺度校验</h2>
            </div>
            <p>所有交付版本在深底唱片封套、浅底网页导航、应用图标与棉纸名片上保持一致的几何张力，四周建议保留至少四分之一短边的安全留白。</p>
          </div>
          <div class="apps-spread">
            <div class="vinyl-plate">
              <div class="vinyl-meta-top">
                <span>${escape(title)} · EDITION</span>
                <span class="mono">ARCHIVE 01</span>
              </div>
              <div class="vinyl-center">
                <img src="${first.folder}/svg/${first.lightInk ? 'original' : 'white'}.svg" alt="${escape(first.title)}">
              </div>
              <div class="vinyl-meta-bottom">
                <span>${escape(first.title)}</span>
                <span class="mono">${escape(kindLabel(first))}</span>
              </div>
            </div>

            <div class="apps-right-stack">
              <div class="specimen-block">
                <div class="specimen-label"><span>网页导航栏</span><span class="mono">HEADER</span></div>
                <div class="mock-webnav">
                  <div class="mock-webnav-logo">
                    <img src="${wideEntry.folder}/svg/${wideEntry.lightInk ? 'black' : 'original'}.svg" alt="${escape(wideEntry.title)}">
                  </div>
                  <div class="mock-webnav-links">
                    <span>Overview</span><span>Works</span><span>Archive</span>
                  </div>
                </div>
              </div>

              <div class="specimen-block">
                <div class="specimen-label"><span>桌面图标与棉纸名片</span><span>实体触感</span></div>
                <div class="mock-devices-row">
                  <div class="app-icon-tile">
                    <img src="${iconEntry.folder}/svg/${iconEntry.lightInk ? 'original' : 'white'}.svg" alt="${escape(iconEntry.title)}">
                  </div>
                  <div class="cotton-card">
                    <div class="cotton-card-info">${escape(title)}<br>OFFICIAL BRAND ARCHIVE</div>
                    <div class="cotton-card-logo">
                      <img src="${first.folder}/svg/${first.lightInk ? 'black' : 'original'}.svg" alt="${escape(first.title)}">
                    </div>
                  </div>
                </div>
              </div>

              <div class="specimen-block">
                <div class="specimen-label"><span>安全留白与极小尺度清晰度</span><span class="mono">48 / 24 / 16 px</span></div>
                <div class="clearspace-diagram">
                  <div class="clearspace-box">
                    <img src="${first.folder}/svg/${first.lightInk ? 'black' : 'original'}.svg" alt="${escape(first.title)}">
                  </div>
                  <div class="optical-scale-row">
                    ${[48, 24, 16].map(s => `
                      <div class="optical-sample">
                        <img src="${iconEntry.folder}/svg/${iconEntry.lightInk ? 'black' : 'original'}.svg" width="${s}" height="${s}" style="object-fit:contain;" alt="${s}px">
                        <span>${s} px</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="colophon-section" id="delivery">
        <div class="wrap colophon-grid">
          <div>
            <div class="kicker">Colophon · 资产交付目录</div>
            <h2 class="colophon-title">离线无损资产清单</h2>
            <p class="colophon-note">PNG 沿用原稿透明度，反白版本置于暗房预览。请在实际投放尺寸复核自动单色版的细节。</p>
          </div>
          <div class="delivery-table">
            ${deliveryRows}
            <div class="delivery-row">
              <div><span class="delivery-label">品牌色彩变量表</span><span class="delivery-sub">CSS Custom Properties</span></div>
              <div class="delivery-actions">
                <a class="text-action" href="colors.css" download>下载 colors.css</a>
                <a class="text-action" href="manifest.json" download>manifest.json</a>
              </div>
            </div>
          </div>
        </div>
        <div class="wrap colophon-foot">
          <span>${escape(title)} · 交付门户 (${entries.length} 份源稿)</span>
          <span class="mono">GALLERY MONOGRAPH · PACKED ARCHIVE</span>
        </div>
      </section>
    </main>
    ${renderToolboxDrawer({
      hasInk: true,
      hasGuides: true,
      hasCssDownload: true,
      specsTitle: '当前资产参数',
      shortcuts: [
        ['切换资产', '← / →'],
        ['画布底色', 'B'],
        ['原色/黑白', 'I'],
        ['参考线', 'G'],
        ['全屏灯箱', 'F'],
        ['工具箱', 'T'],
        ['打印/PDF', 'P']
      ]
    })}
    ${renderLightbox({hasInk: true})}
  `;

  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} · 标志交付画册</title>
<style>${STUDIO_CSS}</style>
</head>
<body>
${body}
<script>
(() => {
  "use strict";
  const ENTRIES = ${JSON.stringify(clientEntries).replaceAll('<', '\\u003c')};
  const PALETTE = ${JSON.stringify(palette.map(c => ({hex: c.hex, rgba: c.rgba, token: c.token, source: c.source}))).replaceAll('<', '\\u003c')};
  const state = {
    idx: 0,
    plateInk: ENTRIES[0].lightInk ? "original" : "white",
    bg: ENTRIES[0].lightInk ? "dark" : "light",
    bgManual: false,
    ink: "original",
    guides: false,
    drawerOpen: false,
    lbOpen: false,
    lbBg: "dark",
    lbInk: "original",
    lbZoom: 1
  };

  ${STUDIO_CLIENT_JS}

  function effectiveBg(entry) {
    if (state.bgManual) return state.bg;
    if (state.ink === "white") return "dark";
    if (state.ink === "black") return "light";
    return entry.lightInk ? "dark" : "light";
  }

  function isLightRgb(rgba) {
    return (0.2126 * rgba[0] + 0.7152 * rgba[1] + 0.0722 * rgba[2]) > 152;
  }

  function renderAll() {
    const entry = ENTRIES[state.idx];
    state.bg = effectiveBg(entry);
    const hero = $("#hero");
    hero.dataset.bg = state.bg;
    hero.classList.toggle("show-guides", state.guides);

    const frame = $("#heroLogoFrame");
    frame.classList.toggle("is-compact-ratio", entry.isCompact);
    $("#heroLogoImg").src = entry.svg[state.ink];
    $("#heroLogoImg").alt = entry.title;
    $("#heroLead").textContent = entry.description;
    $("#heroCaptionNote").textContent = entry.number + " / " + entry.title;
    $("#heroSvgDl").href = entry.svg[state.ink];

    $("#heroSwitcher").innerHTML = ENTRIES.map((e, i) => \`
      <button type="button" class="cat-item \${state.idx === i ? "is-active" : ""}" data-entry-idx="\${i}" role="tab" aria-selected="\${state.idx === i}">
        <span class="cat-num">\${e.number}</span><span>\${e.title}</span>
      </button>
    \`).join("");

    // Section 2 darkroom spread
    const plate = $("#spreadPlate");
    plate.dataset.bg = state.plateInk === "black" ? "light" : "dark";
    $("#plateAssetNum").textContent = "ASSET " + entry.number;
    $("#plateLogoImg").src = entry.svg[state.plateInk];
    $("#plateTitle").textContent = entry.title;
    $("#plateVariantLabel").textContent = state.plateInk.toUpperCase() + " VARIANT";
    $("#spreadDesc").textContent = entry.description;

    $("#lockupIndex").innerHTML = ENTRIES.map((e, i) => \`
      <button type="button" class="lockup-row \${state.idx === i ? "is-active" : ""}" data-entry-idx="\${i}" role="tab" aria-selected="\${state.idx === i}">
        <span class="lockup-row-left">
          <span class="lockup-row-num">\${e.number}</span>
          <span class="lockup-row-title">\${e.title}</span>
        </span>
        <span class="lockup-row-sub">\${e.kindLabel}</span>
      </button>
    \`).join("");

    $("#drawerSpecList").innerHTML = \`
      <div class="spec-item"><span>当前资产</span><strong>\${entry.number} \${entry.title}</strong></div>
      <div class="spec-item"><span>ViewBox</span><strong>\${entry.viewBox.join(" ")}</strong></div>
      <div class="spec-item"><span>网站图标</span><strong>\${entry.favicon ? "包含 favicon.ico" : "非方形"}</strong></div>
    \`;

    $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
    $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
    $("#btnGuides").setAttribute("aria-pressed", String(state.guides));
  }

  if (PALETTE.length && $("#colorBands")) {
    $("#colorBands").innerHTML = PALETTE.map((c, i) => {
      const text = isLightRgb(c.rgba) ? "#111110" : "#F5F3EE";
      return \`
        <button type="button" class="color-band" data-color-idx="\${i}" style="background:\${c.hex};color:\${text};border-top:1px solid rgba(17,17,16,0.08);">
          <div class="color-band-inner">
            <span class="color-band-name">\${c.source} · \${c.token}</span>
            <span class="color-band-spec">\${c.hex}</span>
            <span class="color-band-spec">RGB(\${c.rgba.slice(0, 3).join(", ")})</span>
            <span class="color-band-feedback">COPY</span>
          </div>
        </button>
      \`;
    }).join("");
  }

  function setDrawer(open) {
    state.drawerOpen = open;
    $("#studioDrawer").classList.toggle("is-open", open);
    $("#studioDrawer").setAttribute("aria-hidden", String(!open));
    $("#drawerBackdrop").classList.toggle("is-open", open);
    $("#btnOpenToolbox").setAttribute("aria-expanded", String(open));
  }

  function openLightbox(inkOverride, bgOverride) {
    state.lbOpen = true;
    state.lbBg = bgOverride || state.bg;
    state.lbInk = inkOverride || state.ink;
    state.lbZoom = 1;
    renderLightbox();
    $("#lightbox").classList.add("is-open");
    $("#lightbox").setAttribute("aria-hidden", "false");
  }

  function closeLightbox() {
    state.lbOpen = false;
    $("#lightbox").classList.remove("is-open");
    $("#lightbox").setAttribute("aria-hidden", "true");
  }

  function renderLightbox() {
    const entry = ENTRIES[state.idx];
    $("#lightbox").dataset.bg = state.lbBg;
    $("#lbTitle").textContent = entry.number + " · " + entry.title;
    $("#lbCaption").textContent = entry.description;
    const inner = $("#lbStageInner");
    inner.innerHTML = '<img src="' + entry.svg[state.lbInk] + '" alt="' + entry.title + '">';
    inner.style.transform = "scale(" + state.lbZoom + ")";
    $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
  }

  document.addEventListener("click", e => {
    const entryBtn = e.target.closest("[data-entry-idx]");
    if (entryBtn) { state.idx = Number(entryBtn.dataset.entryIdx); renderAll(); return; }

    const plateBtn = e.target.closest("[data-plate-ink]");
    if (plateBtn) { state.plateInk = plateBtn.dataset.plateInk; renderAll(); return; }

    const band = e.target.closest("[data-color-idx]");
    if (band) {
      const c = PALETTE[Number(band.dataset.colorIdx)];
      copyText(c.hex + " / rgb(" + c.rgba.slice(0, 3).join(", ") + ") / var(" + c.token + ")", c.hex).then(ok => {
        if (!ok) return;
        band.classList.add("is-copied");
        const fb = band.querySelector(".color-band-feedback");
        fb.textContent = "COPIED";
        setTimeout(() => { band.classList.remove("is-copied"); fb.textContent = "COPY"; }, 1200);
      });
      return;
    }

    if (e.target.closest("#btnDownloadCss")) {
      const a = document.createElement("a");
      a.href = "colors.css";
      a.download = "colors.css";
      a.click();
      showToast("已下载 colors.css");
      return;
    }

    const bgOpt = e.target.closest("#bgControls [data-bg]");
    if (bgOpt) { state.bgManual = true; state.bg = bgOpt.dataset.bg; renderAll(); return; }

    const inkOpt = e.target.closest("#inkControls [data-ink]");
    if (inkOpt) { state.ink = inkOpt.dataset.ink; state.bgManual = false; renderAll(); return; }
  });

  $("#heroLogoFrame").addEventListener("click", () => openLightbox());
  $("#plateLogoStage").addEventListener("click", () => openLightbox(state.plateInk, state.plateInk === "black" ? "light" : "dark"));
  $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
  $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
  $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
  $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; renderAll(); });
  $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(); });
  $("#btnPrint").addEventListener("click", () => { setDrawer(false); window.print(); });
  $("#lbClose").addEventListener("click", closeLightbox);
  $("#lbBgBtn").addEventListener("click", () => { state.lbBg = cycleBg(state.lbBg); renderLightbox(); });
  $("#lbInkBtn").addEventListener("click", () => { state.lbInk = cycleInk(state.lbInk); renderLightbox(); });
  $("#lbZoomIn").addEventListener("click", () => { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); });
  $("#lbZoomOut").addEventListener("click", () => { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); });

  document.addEventListener("keydown", e => {
    if (e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
    const k = e.key.toLowerCase();
    if (e.key === "Escape") {
      if (state.lbOpen) return closeLightbox();
      if (state.drawerOpen) return setDrawer(false);
    }
    if (state.lbOpen) {
      if (k === "b") { state.lbBg = cycleBg(state.lbBg); renderLightbox(); }
      if (k === "i") { state.lbInk = cycleInk(state.lbInk); renderLightbox(); }
      if (k === "+" || k === "=") { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); }
      if (k === "-") { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); }
      return;
    }
    if (e.key === "ArrowRight") { state.idx = (state.idx + 1) % ENTRIES.length; renderAll(); }
    else if (e.key === "ArrowLeft") { state.idx = (state.idx - 1 + ENTRIES.length) % ENTRIES.length; renderAll(); }
    else if (k === "b") { state.bgManual = true; state.bg = cycleBg(state.bg); renderAll(); }
    else if (k === "i") { state.ink = cycleInk(state.ink); state.bgManual = false; renderAll(); }
    else if (k === "g") { state.guides = !state.guides; renderAll(); }
    else if (k === "f") { openLightbox(); }
    else if (k === "t") { setDrawer(!state.drawerOpen); }
    else if (k === "p") { e.preventDefault(); window.print(); }
  });

  renderAll();
})();
</script>
</body>
</html>`;
}

export async function pack(marks,{sizes,title}={}) {
  const JSZip=dependency('jszip'), sharp=dependency('sharp'), zip=new JSZip();
  const edges=[...new Set((Array.isArray(sizes)?sizes:String(sizes??'16,32,128,512,1024').split(',')).map(Number))];
  if (!marks.length || !edges.length || edges.some(n=>!Number.isInteger(n)||n<1||n>4096))
    throw Error('Supply one or more marks and valid PNG sizes from 1 to 4096');
  title=title?.trim() || marks[0].title;
  const entries=[], css=[':root {'];
  for (const [index,mark] of marks.entries()) {
    const number=pad(index+1);
    const stem=mark.name.slice(0,-4).normalize('NFC').replace(/[^\p{L}\p{N}_-]+/gu,'-');
    const base=stem.startsWith(number+'-') ? stem.slice(number.length+1) : stem;
    const folder=number+'-'+([...base].slice(0,36).join('')||'logo');
    const {palette,unknown,needsMask,opaque,lightInk,variants}=await inspect(mark,sharp);
    const colors=palette.map((c,i)=>({...c,token:'--logo-'+number+'-color-'+pad(i+1)}));
    for (const c of colors) css.push('  '+c.token+': '+c.hex+';');
    const files=[], notes=[...mark.warnings];
    if (opaque) notes.push('源稿覆盖整个画布，纯色版可能只剩底板，请另备无底标志。');
    if (needsMask) notes.push('黑白版使用 SVG alpha 蒙版，请核对导入目标软件后的透明度。');
    if (unknown.length) notes.push('部分颜色未提取，详见 manifest.json。');
    if (!colors.length) notes.push('无可提取的显式颜色，请核对 SVG 的默认填色或继承色。');
    const add=(name,bytes,details)=>{
      const path=folder+'/'+name;
      files.push({path,bytes:bytes.length,...details});
      zip.file(path,bytes,{compression:path.endsWith('.svg')?'DEFLATE':'STORE'});
    };
    const square=mark.view[2]===mark.view[3], frames=new Map();
    for (const [key,art] of Object.entries(variants)) {
      const original=key==='original';
      add('svg/'+key+'.svg',art.bytes,{
        variant:key,usage:original?'原始可编辑源稿':key==='black'?'浅底单色矢量':'深底反白矢量'});
      const render=async edge=>{
        const [w,h]=dimensions(mark.view,edge);
        const svg=art.atSize(w,h);
        const {data,info}=await sharp(svg,{failOn:'error'}).ensureAlpha().png().toBuffer({resolveWithObject:true});
        if (info.width!==w || info.height!==h) throw Error('Unexpected PNG dimensions for '+mark.name);
        return data;
      };
      for (const edge of edges) {
        const [width,height]=dimensions(mark.view,edge);
        const png=await render(edge);
        add('png/'+key+'-'+edge+'.png',png,{variant:key,width,height,usage:names[key]+'屏幕位图'});
        if (original && square && iconSizes.includes(edge)) frames.set(edge,png);
      }
      if (original && square) {
        for (const edge of iconSizes) if (!frames.has(edge)) frames.set(edge,await render(edge));
        add('favicon.ico',favicon(iconSizes.map(n=>frames.get(n))),{
          variant:key,usage:'网站图标',sizes:iconSizes});
      }
    }
    entries.push({number,folder,source:mark.name,title:mark.title,description:mark.desc,viewBox:mark.view,
      favicon:square,lightInk,colors,unresolvedColors:unknown,notes,files});
  }
  css.push('}','');
  zip.file('colors.css',css.join('\n'));
  zip.file('index.html',proof(title,entries));
  zip.file('manifest.json',JSON.stringify({title,pngLongEdges:edges,marks:entries},null,2)+'\n');
  return zip.generateAsync({type:'nodebuffer',compression:'DEFLATE',compressionOptions:{level:6},platform:'DOS'});
}
