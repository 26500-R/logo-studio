import {readFileSync} from 'node:fs';
import {dependency} from './svg.mjs';
import {audit, translatedFinding} from './audit.mjs';
import {localize, translator} from './i18n.mjs';
import messages from './locales/studio.mjs';
import {
  esc, proposalId, artworkLabels, STUDIO_CSS, STUDIO_CLIENT_JS,
  renderTopbar, renderToolboxDrawer, renderLightbox
} from './studio-ui.mjs';

const dataUri = (mime, buf) => `data:${mime};base64,${buf.toString('base64')}`;
const asset = n => readFileSync(new URL('../assets/' + n, import.meta.url), 'utf8');
const id = i => i < 26 ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'[i] : String(i + 1);
const pad = n => String(n + 1).padStart(2, '0');
const papers = ['#F5F3EE', '#0E0E0D'];
const inks = ['#111110', '#F5F3EE'];
const hex = n => Math.round(n).toString(16).padStart(2, '0');
const label = m => m.view[2] / m.view[3] > 1.35 ? '宽标' : '图形';

function dims(m, w, h) {
  const [, , x, y] = m.view, f = Math.min(w / x, h / y);
  return [Math.max(1, Math.round(x * f)), Math.max(1, Math.round(y * f))];
}

async function render(m, W, H, html = false) {
  const sharp = dependency('sharp');
  const [width, height] = dims(m, W, H);
  const raster = sharp(m.atSize(width, height), {failOn: 'error'}).ensureAlpha().toColourspace('srgb');
  const pixels = await raster.clone().raw().toBuffer();
  let l = 0, total = 0;
  const histogram = new Map();
  const mono = Buffer.from(pixels);
  const white = Buffer.from(pixels);
  for (let i = 0; i < pixels.length; i += 4) {
    if (!pixels[i + 3]) continue;
    const [r, g, b, a] = pixels.subarray(i, i + 4);
    l += (0.2126 * r + 0.7152 * g + 0.0722 * b) * a;
    total += a;
    mono[i] = mono[i + 1] = mono[i + 2] = html ? 0 : 17;
    white[i] = html ? 255 : 245;
    white[i + 1] = html ? 255 : 243;
    white[i + 2] = html ? 255 : 238;
    if (a >= 200) {
      const key = r * 65536 + g * 256 + b;
      if (histogram.has(key) || histogram.size < 2048) histogram.set(key, (histogram.get(key) || 0) + 1);
    }
  }
  const tone = total && (l / total > 152) ? 1 : 0;
  const colors = [...histogram].sort((a, b) => b[1] - a[1]).reduce((out, entry) => {
    const v = entry[0];
    if (out.length < 4 && !out.some(([a]) => Math.hypot((v >> 16) - (a >> 16), (v >> 8 & 255) - (a >> 8 & 255), (v & 255) - (a & 255)) < 22)) out.push(entry);
    return out;
  }, []).map(([v]) => ('#' + hex(v >> 16) + hex(v >> 8 & 255) + hex(v & 255)).toUpperCase());

  return {
    width, height, tone, colors,
    png: await raster.png().toBuffer(),
    mono: await sharp(mono, {raw: {width, height, channels: 4}}).png().toBuffer(),
    white: await sharp(white, {raw: {width, height, channels: 4}}).png().toBuffer()
  };
}

function layout(marks) {
  const wide = marks.filter(m => m.view[2] / m.view[3] > 2.25).length > marks.length / 2;
  const n = marks.length;
  const cols = n === 1 || (n === 3 && marks.some(m => m.view[2] / m.view[3] > 1.35)) ? 1 : n === 3 ? 3 : n === 2 || n === 4 || wide ? 2 : 3;
  return {cols, w: cols === 1 ? 1520 : cols === 2 ? 870 : 594, h: wide ? 340 : 510};
}

async function sheet(marks, baked, mono) {
  const sharp = dependency('sharp'), {cols, w, h} = layout(marks), rows = Math.ceil(marks.length / cols);
  const jobs = [];
  baked.forEach((art, i) => {
    const row = Math.floor(i / cols), span = Math.min(cols, marks.length - row * cols);
    const x = Math.round((i % cols + (cols - span) / 2) * w), y = row * h, j = mono ? 0 : art.tone;
    jobs.push({
      left: x, top: y,
      input: Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}"><rect width="${w - 1}" height="${h - 1}" fill="${papers[j]}"/><text x="22" y="34" font-family="Arial,sans-serif" font-size="20" font-weight="bold" fill="${inks[j]}">(${id(i)})</text></svg>`)
    });
    jobs.push({left: x + Math.round((w - art.width) / 2), top: y + Math.round((h - art.height) / 2), input: mono ? art.mono : art.png});
  });
  return sharp({create: {width: cols * w, height: rows * h, channels: 3, background: marks.length % cols ? '#F5F3EE' : '#989793'}}).composite(jobs).png().toBuffer();
}

async function pdf(marks, art, title, lang) {
  const t = translator(lang, messages);
  const {PDFDocument, loadImage} = dependency('@napi-rs/canvas'), doc = new PDFDocument();
  for (const [i, m] of marks.entries()) {
    const a = art[i], c = doc.beginPage(900, 650);
    const text = (s, x, y, size, color = '#111110') => {
      c.fillStyle = color;
      c.font = size + 'px "Arial", "Microsoft YaHei", sans-serif';
      c.fillText(String(s), x, y, 800);
    };
    c.fillStyle = '#F5F3EE'; c.fillRect(0, 0, 900, 650);
    text(t('标志规范').toUpperCase() + '    /    ' + id(i) + '    /    ' + m.name, 42, 48, 15);
    text(title === m.title ? title : title + '    /    ' + m.title, 42, 99, 32);
    c.fillStyle = papers[a.tone]; c.fillRect(42, 130, 816, 316);
    const [w, h] = dims(m, 716, 247);
    c.drawImage(await loadImage(a.png), 450 - w / 2, 288 - h / 2, w, h);
    text((m.desc || '').slice(0, 88), 42, 474, 15);
    a.colors.forEach((color, j) => {
      c.fillStyle = color; c.fillRect(42 + j * 185, 500, 37, 37);
      text(color.toUpperCase(), 92 + j * 185, 526, 16);
    });
    text(t('sRGB 色样') + '   /   ' + t(label(m)) + '   /   ' + (label(m) === '宽标' ? '240 · 120 · 80' : '48 · 32 · 24 · 16') + ' px ' + t('试读，最小宽度按场景核定'), 42, 577, 16);
    text(t('保持长宽比。起始留白建议为短边的 1/4，按载体校正。勿加描边、拉伸或替换字形。'), 42, 608, 15);
    doc.endPage();
  }
  return doc.close();
}

function buildItemsPayload(marks, art, report, title) {
  const labels = artworkLabels(title, marks);
  const englishLabels = artworkLabels(title, marks, messages['资产']);
  // Numbered source files keep proposal IDs even in a reordered or partial set.
  const prefixes = marks.map(m => proposalId(m.name));
  const numbered = prefixes.every(Boolean) && new Set(prefixes).size === marks.length;
  return marks.map((m, i) => {
    const num = numbered ? prefixes[i] : pad(i);
    const a = art[i];
    const [,, vw, vh] = m.view;
    const isWide = vw / vh > 1.35;
    const testSizes = isWide ? [240, 120, 80] : [48, 32, 24, 16];
    const scaleItems = testSizes.map(s => {
      const [w, h] = dims(m, s, s);
      return {side: s, w, h};
    });
    const findings = report ? report.marks[i].findings.slice(0, 4).map(f =>
      Object.fromEntries(['zh', 'en'].map(lang => {
        const {label, detail} = translatedFinding(f, lang);
        return [lang, {label, detail}];
      }))) : [];
    const ratioStr = (vw / vh) >= 1
      ? `${+(vw / vh).toFixed(2)} : 1`
      : `1 : ${+(vh / vw).toFixed(2)}`;
    return {
      idx: i,
      num, label: labels[i], proposal: prefixes[i],
      labelEn: labels[i] !== englishLabels[i] ? englishLabels[i] : undefined,
      exportName: m.name.startsWith(num+"-") ? m.name : num+"-"+m.name,
      id: id(i),
      name: m.name,
      stem: m.name.replace(/\.svg$/i, ''),
      title: m.title,
      desc: m.desc || '',
      kind: isWide ? '宽标' : '图形',
      isCompact: vw / vh < 1.5,
      viewBox: m.view,
      ratio: ratioStr,
      minScreen: isWide ? '80 px' : '16 px',
      tone: a.tone,
      colors: a.colors,
      scaleItems,
      findings,
      svgSrc: dataUri('image/svg+xml', m.bytes),
      pngSrc: dataUri('image/png', a.png),
      blackSrc: dataUri('image/png', a.mono),
      whiteSrc: dataUri('image/png', a.white)
    };
  });
}

// Update generated labels without replacing source titles, the active artwork or form state.
const presentationClient = `
  ${STUDIO_CLIENT_JS}
  const labelFor = item => window.logoLocale.lang === "en" && item.labelEn || item.label;
  function bindLanguage(render) {
    function refresh() {
      $$("[data-art-label]").forEach(el => el.textContent = labelFor(ITEMS[el.dataset.artLabel]));
      render();
      if (state.lbOpen) renderLightbox();
    }
    onChange(refresh);
    refresh();
  }
`;

function renderBoardHtml(title, items, similarities, mono) {
  const extraCss = `
    .optical-section { padding-block: clamp(44px, 6vw, 80px); border-bottom: 1px solid var(--hairline); }
    .optical-head { display: flex; justify-content: space-between; align-items: baseline; gap: 20px; flex-wrap: wrap; margin-bottom: 28px; }
    .optical-head h2 { margin: 0; font-family: var(--font-display); font-size: clamp(20px, 2vw, 28px); font-weight: 500; letter-spacing: -0.02em; }
    .optical-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(20px, 3vw, 48px); }
    .optical-card { padding: 24px; border: 1px solid var(--hairline); display: flex; flex-direction: column; gap: 18px; }
    .optical-card.is-dark { background: var(--darkroom); color: var(--darkroom-ink); border-color: var(--darkroom-hairline); }
    .optical-strip { display: flex; align-items: flex-end; gap: clamp(16px, 2.5vw, 32px); flex-wrap: wrap; min-height: 84px; }
    .optical-item { display: flex; flex-direction: column; align-items: center; gap: 8px; }
    .optical-item img { display: block; object-fit: contain; }
    .optical-item span { font-family: var(--font-mono); font-size: 11px; opacity: 0.68; }
    .findings-bar { margin-top: 24px; padding-top: 18px; border-top: 1px solid var(--hairline); display: flex; flex-wrap: wrap; gap: 12px 28px; font-size: 13px; color: var(--muted); }
    .finding-tag { color: var(--warn-ink); font-weight: 500; margin-right: 6px; }
    @media (max-width: 820px) { .optical-grid { grid-template-columns: minmax(0, 1fr); } .optical-card { padding: clamp(10px, 4vw, 24px); } }
  `;

  const reference = item => item.proposal || (item.labelEn
    ? `<span data-art-label="${item.idx}">${esc(item.label)}</span>`
    : esc(item.label));
  const pairs = similarities.map(c =>
    `${reference(items[c.left])} / ${reference(items[c.right])} (${c.iouPct}%)`);
  const simBanner = pairs.length
    ? `<div class="findings-bar"><span class="finding-tag" data-i18n>轮廓相近复核</span><span>${pairs.join(' · ')}</span></div>`
    : '';

  const body = `
    ${renderTopbar({
      brand: title,
      links: [
        {href: '#proposals', label: '提案'},
        {href: '#optical', label: '尺度'},
        {href: '#colophon', label: '页内导出'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="proposals" data-bg="light">
        <div class="wrap hero-stage">
          <button type="button" class="hero-logo-frame" id="heroLogoFrame" data-i18n-attrs="aria-label" aria-label="放大查看当前标志方案">
            <img id="heroLogoImg" alt="">
            <span class="guides-layer" aria-hidden="true"><span class="guides-h"></span></span>
          </button>
          <div class="compare-wall" id="compareWall" data-i18n-attrs="aria-label" aria-label="并排对比展墙"></div>
          <div class="overview-wall" id="overviewWall" data-i18n-attrs="aria-label" aria-label="多方案总览"></div>
        </div>
        <div class="wrap hero-foot">
          <div class="catalogue-bar">
            <div class="catalogue-list" id="catalogueList" role="group" data-i18n-attrs="aria-label" aria-label="方案"></div>
            <div class="compare-controls">

              <button type="button" class="cat-item" id="btnModeOverview" aria-pressed="false" data-i18n>总览</button>
              <button type="button" class="cat-item" id="btnToggleCompare" aria-pressed="false" data-i18n>并排对比</button>
            </div>
          </div>
        </div>
      </section>

      <section class="optical-section" id="optical">
        <div class="wrap">
          <div class="optical-head">
            <div>

              <h2 id="opticalTitle"></h2>
            </div>

          </div>
          <div class="optical-grid" id="opticalGrid"></div>
          <div id="findingsMount"></div>
          ${simBanner}
        </div>
      </section>

      <section class="colophon-section" id="colophon">
        <div class="wrap colophon-grid">
          <div>

            <h2 class="colophon-title" data-i18n>原色导出</h2>

          </div>
          <div class="delivery-table" id="deliveryTable"></div>
        </div>
      </section>
    </main>
    ${renderToolboxDrawer({
      hasInk: true,
      hasGuides: true,
      hasCssDownload: false,
      specsTitle: '当前提案参数',
      shortcuts: [
        ['切换方案', '← / →'],
        ['直达方案', '1 – 9'],
        ['总览模式', 'V'],
        ['并排对比', 'C'],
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

  const script = `
    const ITEMS = ${JSON.stringify(items).replaceAll('<', '\\u003c')};
    const state = {
      idx: 0,
      mode: "single", // single | overview | compare
      compareIds: ITEMS.length >= 2 ? [ITEMS[0].id, ITEMS[1].id] : [ITEMS[0].id],
      bg: ITEMS[0].tone === 1 && !${mono ? 'true' : 'false'} ? "dark" : "light",
      bgManual: false,
      ink: ${mono ? '"black"' : '"original"'},
      guides: false,
      drawerOpen: false,
      lbOpen: false,
      lbIdx: 0,
      lbBg: "dark",
      lbInk: "original",
      lbZoom: 1
    };

    ${presentationClient}

    function srcFor(item, ink) {
      if (ink === "black") return item.blackSrc;
      if (ink === "white") return item.whiteSrc;
      return item.svgSrc;
    }

    function effectiveBg(item) {
      if (state.bgManual) return state.bg;
      if (state.ink === "white") return "dark";
      if (state.ink === "black") return "light";
      return item.tone === 1 ? "dark" : "light";
    }

    function toggleCompare() {
      if (state.mode === "compare") state.mode = "single";
      else {
        const current = ITEMS[state.idx].id;
        if (!state.compareIds.includes(current))
          state.compareIds = [current, ...state.compareIds.slice(0, state.compareIds.length - 1)];
        state.mode = "compare";
      }
    }

    function renderHero() {
      const item = ITEMS[state.idx];
      const bg = effectiveBg(item);
      state.bg = bg;
      const hero = $("#proposals");
      hero.dataset.bg = bg;
      hero.classList.toggle("show-guides", state.guides);

      const frame = $("#heroLogoFrame");
      const cmpWall = $("#compareWall");
      const ovWall = $("#overviewWall");

      frame.classList.toggle("is-compact-ratio", item.isCompact);

      const comparing = state.mode === "compare";
      const overview = state.mode === "overview";
      const multiple = comparing || overview;
      cmpWall.classList.toggle("is-active", comparing);
      ovWall.classList.toggle("is-active", overview);
      if (!comparing) cmpWall.replaceChildren();
      if (!overview) ovWall.replaceChildren();
      frame.style.display = multiple ? "none" : "flex";

      showDescription(item.desc);
      if (multiple) {
        const wall = comparing ? cmpWall : ovWall;
        const selection = comparing ? ITEMS.filter(c => state.compareIds.includes(c.id)) : ITEMS;
        wall.classList.toggle("is-three", selection.length >= 3);
        wall.replaceChildren(...selection.map(c => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "compare-plate";
          button.dataset[comparing ? "openLb" : "selectSingle"] = c.idx;
          button.setAttribute("aria-label", t(comparing ? "放大 {0}" : "选择 {0}", labelFor(c)));
          const stage = document.createElement("span");
          stage.className = "compare-plate-stage";
          const img = new Image();
          const inverse = !state.bgManual && state.ink === "original" && !!c.tone !== (bg === "dark");
          img.src = srcFor(c, inverse ? (c.tone ? "black" : "white") : state.ink);
          img.alt = c.title;
          stage.append(img);
          const caption = document.createElement("span");
          caption.className = "compare-plate-title";
          caption.textContent = comparing ? c.title : labelFor(c);
          button.append(stage, caption);
          return button;
        }));
      } else {
        $("#heroLogoImg").src = srcFor(item, state.ink);
        $("#heroLogoImg").alt = item.title;
      }

      const list = $("#catalogueList");
      list.hidden = overview;
      list.classList.toggle("comparing", comparing);
      if (!list.children.length) {
        ITEMS.forEach(c => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "cat-item";
          button.dataset.conceptIdx = c.idx;
          const thumbnail = new Image();
          thumbnail.alt = "";
          button.append(thumbnail, labelFor(c));
          list.append(button);
        });
      }
      ITEMS.forEach(c => {
        const button = list.children[c.idx];
        const selected = comparing ? state.compareIds.includes(c.id) : state.idx === c.idx;
        button.setAttribute("aria-label", labelFor(c));
        button.lastChild.textContent = comparing && c.proposal ? c.proposal : labelFor(c);
        button.firstChild.src = bg === "dark" ? c.whiteSrc : c.blackSrc;
        button.classList.toggle("is-active", selected);
        button.setAttribute("aria-pressed", String(selected));
        button.disabled = comparing && selected && state.compareIds.length === 2;
      });

      $("#btnModeOverview").hidden = ITEMS.length < 2;
      $("#btnModeOverview").classList.toggle("is-active", state.mode === "overview");
      $("#btnModeOverview").setAttribute("aria-pressed", String(state.mode === "overview"));
      $("#btnToggleCompare").style.display = ITEMS.length >= 2 ? "" : "none";
      $("#btnToggleCompare").classList.toggle("is-active", state.mode === "compare");
      $("#btnToggleCompare").setAttribute("aria-pressed", String(state.mode === "compare"));

      $("#drawerSpecList").innerHTML = \`
        <div class="spec-item"><span>\${t("当前提案")}</span><strong>\${escHtml(labelFor(item))}</strong></div>
        <div class="spec-item"><span>\${t("画幅比例")}</span><strong>\${item.ratio}</strong></div>
        <div class="spec-item"><span>ViewBox</span><strong>\${item.viewBox.join(" ")}</strong></div>
        <div class="spec-item"><span>\${t("建议最小尺度")}</span><strong>\${item.minScreen}</strong></div>
      \`;

      renderOptical(item);
      syncDrawer();
    }

    function renderOptical(item) {
      $("#opticalTitle").textContent = labelFor(item);
      const stripHtml = (dark) => item.scaleItems.map(s => \`
        <div class="optical-item">
          <img src="\${dark ? item.whiteSrc : item.tone ? item.blackSrc : item.svgSrc}" width="\${s.w}" height="\${s.h}" alt="\${s.w}×\${s.h}">
          <span>\${s.w}×\${s.h}</span>
        </div>
      \`).join("");
      $("#opticalGrid").innerHTML = \`
        <div class="optical-card">

          <div class="kicker">\${t("浅底")}</div>
          <div class="optical-strip">\${stripHtml(false)}</div>
        </div>
        <div class="optical-card is-dark">
          <div class="kicker" style="color:var(--darkroom-muted);">\${t("反白")}</div>
          <div class="optical-strip">\${stripHtml(true)}</div>
        </div>
      \`;
      $("#findingsMount").innerHTML = item.findings.length
        ? '<div class="findings-bar">' + item.findings.map(note => note[window.logoLocale.lang]).map(f => '<span><span class="finding-tag">' + f.label + '</span>' + f.detail + '</span>').join('') + '</div>'
        : '';
    }

    function renderDelivery() {
      $("#deliveryTable").innerHTML = ITEMS.map((item, i) => \`
        <div class="delivery-row">
          <div>
            <span class="delivery-label">\${escHtml(labelFor(item))}</span>
            <span class="delivery-sub">\${t(item.kind)}</span>
          </div>
          <div class="delivery-actions">
            <a class="text-action" href="\${item.svgSrc}" download="\${escHtml(item.exportName)}">SVG</a>
            <button type="button" class="text-action" data-dl-png="\${i}" data-edge="512">512px PNG</button>
            <button type="button" class="text-action" data-dl-png="\${i}" data-edge="1024">1024px PNG</button>
          </div>
        </div>
      \`).join("");
    }

    function setDrawer(open) {
      state.drawerOpen = open;
      $("#studioDrawer").classList.toggle("is-open", open);
      $("#studioDrawer").setAttribute("aria-hidden", String(!open));
      $("#drawerBackdrop").classList.toggle("is-open", open);
      $("#btnOpenToolbox").setAttribute("aria-expanded", String(open));
    }

    function syncDrawer() {
      $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
      $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
      $("#btnGuides").setAttribute("aria-pressed", String(state.guides));
    }

    function openLightbox(idx) {
      const item = ITEMS[idx];
      state.lbOpen = true;
      state.lbIdx = idx;
      state.lbBg = state.bgManual ? state.bg : preferredBg(item, state.ink);
      state.lbInk = state.ink;
      state.lbZoom = 1;
      renderLightbox();
      $("#lightbox").classList.add("is-open");
      $("#lightbox").setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
      closeFullscreen();
      state.lbOpen = false;
      $("#lightbox").classList.remove("is-open");
      $("#lightbox").setAttribute("aria-hidden", "true");
    }

    function renderLightbox() {
      const item = ITEMS[state.lbIdx];
      const lb = $("#lightbox");
      lb.dataset.bg = state.lbBg;
      $("#lbTitle").textContent = labelFor(item);
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + escHtml(item.title) + '">';
      inner.style.transform = "scale(" + state.lbZoom + ")";
      $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
    }

    document.addEventListener("click", e => {
      const cat = e.target.closest("[data-concept-idx]");
      if (cat && state.mode !== "compare") { state.mode = "single"; state.idx = Number(cat.dataset.conceptIdx); renderHero(); return; }

      const selSingle = e.target.closest("[data-select-single]");
      if (selSingle) { state.mode = "single"; state.idx = Number(selSingle.dataset.selectSingle); renderHero(); return; }

      const openLb = e.target.closest("[data-open-lb]");
      if (openLb) { openLightbox(Number(openLb.dataset.openLb)); return; }

      if (cat) {
        const cid = ITEMS[Number(cat.dataset.conceptIdx)].id;
        if (state.compareIds.includes(cid)) {
          state.compareIds = state.compareIds.filter(x => x !== cid);
        } else {
          state.compareIds = [...state.compareIds.slice(-2), cid];
        }
        if (!state.compareIds.includes(ITEMS[state.idx].id)) state.idx = ITEMS.findIndex(c => c.id === state.compareIds[0]);
        renderHero();
        return;
      }

      const dlPng = e.target.closest("[data-dl-png]");
      if (dlPng) {
        const item = ITEMS[Number(dlPng.dataset.dlPng)];
        const edge = Number(dlPng.dataset.edge);
        downloadDataUriPng(item.svgSrc, item.viewBox, edge, item.exportName.slice(0,-4) + "-" + edge + ".png");
        return;
      }

      const bgOpt = e.target.closest("#bgControls [data-bg]");
      if (bgOpt) { state.bgManual = true; state.bg = bgOpt.dataset.bg; renderHero(); return; }

      const inkOpt = e.target.closest("#inkControls [data-ink]");
      if (inkOpt) { state.ink = inkOpt.dataset.ink; state.bgManual = false; renderHero(); return; }
    });

    $("#btnModeOverview").addEventListener("click", () => {
      state.mode = state.mode === "overview" ? "single" : "overview";
      renderHero();
    });
    $("#btnToggleCompare").addEventListener("click", () => {
      toggleCompare();
      renderHero();
    });
    $("#heroLogoFrame").addEventListener("click", () => openLightbox(state.idx));
    $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
    $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
    $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
    $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; renderHero(); });
    $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(state.idx); });
    $("#btnPrint").addEventListener("click", () => { setDrawer(false); window.print(); });
    $("#lbClose").addEventListener("click", closeLightbox);
    $("#lbBgBtn").addEventListener("click", () => { state.lbBg = cycleBg(state.lbBg); renderLightbox(); });
    $("#lbInkBtn").addEventListener("click", () => { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); });
    $("#lbZoomIn").addEventListener("click", () => { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); });
    $("#lbZoomOut").addEventListener("click", () => { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); });

    document.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "SELECT" || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (e.key === "Escape") {
        if (state.lbOpen) return closeLightbox();
        if (state.drawerOpen) return setDrawer(false);
        if (state.mode !== "single") { state.mode = "single"; return renderHero(); }
      }
      if (state.lbOpen) {
        if (stepLightbox(e, state, ITEMS, "lbIdx")) return;
        if (k === "b") { state.lbBg = cycleBg(state.lbBg); renderLightbox(); }
        if (k === "i") { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); }
        if (k === "+" || k === "=") { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); }
        if (k === "-") { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); }
        return;
      }
      if (e.key === "ArrowRight") { state.mode = "single"; state.idx = (state.idx + 1) % ITEMS.length; renderHero(); }
      else if (e.key === "ArrowLeft") { state.mode = "single"; state.idx = (state.idx - 1 + ITEMS.length) % ITEMS.length; renderHero(); }
      else if (/^[1-9]$/.test(e.key)) {
        const index = ITEMS.findIndex(item => Number(item.num) === Number(e.key));
        if (index >= 0) { state.mode = "single"; state.idx = index; renderHero(); }
      }
      else if (k === "v" && ITEMS.length > 1) { state.mode = state.mode === "overview" ? "single" : "overview"; renderHero(); }
      else if (k === "c" && ITEMS.length >= 2) { toggleCompare(); renderHero(); }
      else if (k === "b") { state.bgManual = true; state.bg = cycleBg(state.bg); renderHero(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); state.bgManual = false; renderHero(); }
      else if (k === "g") { state.guides = !state.guides; renderHero(); }
      else if (k === "f") { openLightbox(state.idx); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    bindLanguage(() => {
      renderHero();
      renderDelivery();
    });
  `;

  return wrapDocument(title, extraCss, body, script);
}

function renderGalleryHtml(title, items, motion) {
  const entries = items.map(m => ({title: m.title, desc: m.desc, name: m.name, src: m.svgSrc}));
  const jsonData = JSON.stringify({title, entries}).replaceAll('<', '\\u003c');
  const first = items[0];

  const extraCss = `
    .gallery-stream { padding-block: clamp(48px, 7vw, 96px); border-bottom: 1px solid var(--hairline); }
    .gallery-plate-row { display: grid; grid-template-columns: minmax(0, 1.35fr) minmax(0, 1fr); gap: clamp(28px, 5vw, 72px); align-items: center; padding-block: clamp(32px, 5vw, 64px); border-top: 1px solid var(--hairline); }
    .gallery-plate-row:first-child { border-top: 0; padding-top: 0; }
    .gallery-stage { min-height: clamp(220px, 32vw, 380px); display: flex; align-items: center; justify-content: center; padding: clamp(24px, 4vw, 48px); cursor: zoom-in; background: var(--white); border: 1px solid var(--hairline); }
    .gallery-stage.is-dark { background: var(--darkroom); border-color: var(--darkroom-hairline); }
    .gallery-stage img { max-width: 82%; max-height: 240px; width: auto; height: auto; object-fit: contain; }
    .gallery-meta h2 { margin: 0 0 12px; font-family: var(--font-display); font-size: clamp(22px, 2.2vw, 30px); font-weight: 500; letter-spacing: -0.02em; }
    .gallery-meta p { margin: 0 0 20px; color: var(--muted); max-width: 44ch; }
    .gallery-actions { display: flex; gap: 16px; flex-wrap: wrap; }
    .motion-stage { position: relative; height: clamp(240px, 38vh, 360px); display: grid; place-items: center; overflow: hidden; border-bottom: 1px solid var(--hairline); background: var(--darkroom); }
    .motion-stage canvas { position: absolute; inset: 0; width: 100%; height: 100%; }
    .motion-stage img { position: relative; z-index: 1; max-width: 60%; max-height: 55%; object-fit: contain; }
    @media (max-width: 860px) { .gallery-plate-row { grid-template-columns: 1fr; } }
  `;

  const platesHtml = items.slice(1).map(item => `
    <article class="gallery-plate-row">
      <button type="button" class="gallery-stage ${item.tone === 1 ? 'is-dark' : ''}" data-open-lb="${item.idx}" aria-label="放大查看 ${esc(item.title)}">
        <img src="${item.svgSrc}" alt="${esc(item.title)}">
      </button>
      <div class="gallery-meta">
        <h2 data-art-label="${item.idx}">${esc(item.label)}</h2>
        <p>${esc(item.desc)}</p>
        <div class="gallery-actions">
          <a class="text-action" href="${item.svgSrc}" download="${esc(item.exportName)}">SVG ↓</a>
          <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="512">512px PNG ↓</button>
          <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px PNG ↓</button>
        </div>
      </div>
    </article>
  `).join('');

  const motionHtml = motion ? `
    <section class="motion-stage no-print" data-i18n-attrs="aria-label" aria-label="动态背景预览">
      <canvas></canvas>
      <img alt="${esc(first.title)}" src="${first.pngSrc}">
    </section>
  ` : '';

  const body = `
    ${renderTopbar({
      brand: title,
      links: [
        {href: '#hero', label: '展墙'},
        ...(items.length > 1 ? [{href: '#works', label: '画册'}] : []),
        {href: '#colophon', label: '下载'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="hero" data-bg="${first.tone === 1 ? 'dark' : 'light'}">
        <div class="wrap hero-stage">
          <button type="button" class="hero-logo-frame ${first.isCompact ? 'is-compact-ratio' : ''}" id="heroLogoFrame" data-open-lb="0" aria-label="放大查看 ${esc(first.title)}">
            <img id="heroLogoImg" src="${first.svgSrc}" alt="${esc(first.title)}">
            <span class="guides-layer" aria-hidden="true"><span class="guides-h"></span></span>
          </button>
        </div>
        <div class="wrap hero-foot">
          <div class="catalogue-bar">

            <span class="hero-caption-note"></span>
            <div class="delivery-actions">
              <a class="text-action" href="${first.svgSrc}" download="${esc(first.exportName)}">SVG ↓</a>
              <button type="button" class="text-action" data-dl-png="0" data-edge="512">512px PNG ↓</button>
              <button type="button" class="text-action" data-dl-png="0" data-edge="1024">1024px PNG ↓</button>
            </div>
          </div>
        </div>
      </section>

      ${items.length > 1 ? `<section class="gallery-stream" id="works"><div class="wrap">${platesHtml}</div></section>` : ''}
      ${motionHtml}

      <section class="colophon-section" id="colophon">
        <div class="wrap colophon-grid">
          <div>

            <h2 class="colophon-title" data-i18n>导出</h2>

          </div>
          <div class="delivery-table">
            ${items.map(item => `
              <div class="delivery-row">
                <div>
                  <span class="delivery-label" data-art-label="${item.idx}">${esc(item.label)}</span>
                  <span class="delivery-sub" data-i18n>${esc(item.kind)}</span>
                </div>
                <div class="delivery-actions">
                  <a class="text-action" href="${item.svgSrc}" download="${esc(item.exportName)}">SVG ↓</a>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="512">512px</button>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px</button>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="2048">2048px</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
      </section>
    </main>
    <script type="application/json" id="gallery">${jsonData}</script>
    ${renderToolboxDrawer({
      hasInk: true,
      hasGuides: true,
      hasCssDownload: false,
      specsTitle: '主作品参数',
      shortcuts: [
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

  const motionJs = motion ? `${asset('motion.js')}\nif (!matchMedia("(prefers-reduced-motion: reduce)").matches) window.logoMotion(document.querySelector('.motion-stage canvas'),'corner');` : '';
  const script = `
    const ITEMS = ${JSON.stringify(items).replaceAll('<', '\\u003c')};
    const state = {
      idx: 0,
      bg: ITEMS[0].tone === 1 ? "dark" : "light",
      ink: "original",
      guides: false,
      drawerOpen: false,
      lbOpen: false,
      lbIdx: 0,
      lbBg: "dark",
      lbInk: "original",
      lbZoom: 1
    };

    ${presentationClient}

    function srcFor(item, ink) {
      if (ink === "black") return item.blackSrc;
      if (ink === "white") return item.whiteSrc;
      return item.svgSrc;
    }

    function syncView() {
      const hero = $("#hero");
      hero.dataset.bg = state.bg;
      hero.classList.toggle("show-guides", state.guides);
      const item = ITEMS[state.idx];
      $("#heroLogoImg").src = srcFor(item, state.ink);
      $("#heroLogoImg").alt = item.title;
      $("#heroLogoFrame").dataset.openLb = item.idx;
      $("#heroLogoFrame").setAttribute("aria-label", t("放大查看 {0}", item.title));
      $("#heroLogoFrame").classList.toggle("is-compact-ratio", item.isCompact);
      showDescription(item.desc);
      $(".hero-caption-note").textContent = labelFor(item);
      $(".hero-foot a[download]").href = item.svgSrc;
      $(".hero-foot a[download]").download = item.exportName;
      document.querySelectorAll(".hero-foot [data-dl-png]").forEach(b => b.dataset.dlPng = item.idx);
      $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
      $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
      $("#btnGuides").setAttribute("aria-pressed", String(state.guides));

      $("#drawerSpecList").innerHTML = \`
        <div class="spec-item"><span>\${t("作品数量")}</span><strong>\${t("{0} 件", ITEMS.length)}</strong></div>
        <div class="spec-item"><span>\${t("主作比例")}</span><strong>\${ITEMS[0].ratio}</strong></div>
        <div class="spec-item"><span>ViewBox</span><strong>\${ITEMS[0].viewBox.join(" ")}</strong></div>
      \`;
    }

    function setDrawer(open) {
      state.drawerOpen = open;
      $("#studioDrawer").classList.toggle("is-open", open);
      $("#studioDrawer").setAttribute("aria-hidden", String(!open));
      $("#drawerBackdrop").classList.toggle("is-open", open);
      $("#btnOpenToolbox").setAttribute("aria-expanded", String(open));
    }

    function openLightbox(idx) {
      state.lbOpen = true;
      state.lbIdx = idx;
      state.lbBg = preferredBg(ITEMS[idx], state.ink);
      state.lbInk = state.ink;
      state.lbZoom = 1;
      renderLightbox();
      $("#lightbox").classList.add("is-open");
      $("#lightbox").setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
      closeFullscreen();
      state.lbOpen = false;
      $("#lightbox").classList.remove("is-open");
      $("#lightbox").setAttribute("aria-hidden", "true");
    }

    function renderLightbox() {
      const item = ITEMS[state.lbIdx];
      $("#lightbox").dataset.bg = state.lbBg;
      $("#lbTitle").textContent = labelFor(item);
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + escHtml(item.title) + '">';
      inner.style.transform = "scale(" + state.lbZoom + ")";
      $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
    }

    document.addEventListener("click", e => {
      const lbBtn = e.target.closest("[data-open-lb]");
      if (lbBtn) { openLightbox(Number(lbBtn.dataset.openLb)); return; }

      const dlPng = e.target.closest("[data-dl-png]");
      if (dlPng) {
        const item = ITEMS[Number(dlPng.dataset.dlPng)];
        const edge = Number(dlPng.dataset.edge);
        downloadDataUriPng(item.svgSrc, item.viewBox, edge, item.exportName.slice(0,-4) + "-" + edge + ".png");
        return;
      }

      const bgOpt = e.target.closest("#bgControls [data-bg]");
      if (bgOpt) { state.bg = bgOpt.dataset.bg; syncView(); return; }

      const inkOpt = e.target.closest("#inkControls [data-ink]");
      if (inkOpt) { state.ink = inkOpt.dataset.ink; state.bg = preferredBg(ITEMS[state.idx], state.ink); syncView(); return; }
    });

    $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
    $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
    $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
    $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; syncView(); });
    $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(state.idx); });
    $("#btnPrint").addEventListener("click", () => { setDrawer(false); window.print(); });
    $("#lbClose").addEventListener("click", closeLightbox);
    $("#lbBgBtn").addEventListener("click", () => { state.lbBg = cycleBg(state.lbBg); renderLightbox(); });
    $("#lbInkBtn").addEventListener("click", () => { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); });
    $("#lbZoomIn").addEventListener("click", () => { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); });
    $("#lbZoomOut").addEventListener("click", () => { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); });

    document.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "SELECT" || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (e.key === "Escape") {
        if (state.lbOpen) return closeLightbox();
        if (state.drawerOpen) return setDrawer(false);
      }
      if (state.lbOpen) {
        if (stepLightbox(e, state, ITEMS, "lbIdx")) return;
        if (k === "b") { state.lbBg = cycleBg(state.lbBg); renderLightbox(); }
        if (k === "i") { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); }
        if (k === "+" || k === "=") { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); }
        if (k === "-") { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); }
        return;
      }
      if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
        state.idx = (state.idx + (e.key === "ArrowRight" ? 1 : -1) + ITEMS.length) % ITEMS.length;
        state.bg = preferredBg(ITEMS[state.idx], state.ink);
        syncView();
      }
      else if (k === "b") { state.bg = cycleBg(state.bg); syncView(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); state.bg = preferredBg(ITEMS[state.idx], state.ink); syncView(); }
      else if (k === "g") { state.guides = !state.guides; syncView(); }
      else if (k === "f") { openLightbox(state.idx); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    bindLanguage(() => {
      $$(".gallery-stage").forEach(button =>
        button.setAttribute("aria-label", t("放大查看 {0}", ITEMS[button.dataset.openLb].title)));
      syncView();
    });
    ${motionJs}
  `;

  return wrapDocument(title, extraCss, body, script);
}

function renderGuideHtml(title, items) {
  const first = items[0];
  const palette = [];
  const seen = new Set();
  items.forEach((item, i) => {
    item.colors.forEach((c, j) => {
      if (!seen.has(c)) {
        seen.add(c);
        palette.push({hex: c, token: `--logo-${pad(i)}-color-${String(j + 1).padStart(2, '0')}`, source: item.title});
      }
    });
  });

  const extraCss = `
    .guide-rules { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: clamp(24px, 4vw, 56px); align-items: center; }
    .guide-rules-copy h3 { margin: 0 0 12px; font-family: var(--font-display); font-size: 20px; font-weight: 500; }
    .guide-rules-copy p { margin: 0 0 12px; color: var(--muted); max-width: 48ch; }
    .plate-toggle { display: inline-flex; gap: 14px; }
    @media (max-width: 860px) { .guide-rules { grid-template-columns: 1fr; } }
  `;

  const body = `
    ${renderTopbar({
      brand: title,
      links: [
        {href: '#hero', label: '主标'},
        {href: '#spread', label: '对照'},
        ...(palette.length ? [{href: '#chromatic', label: '色彩'}] : []),
        {href: '#clearspace', label: '留白'},
        {href: '#colophon', label: '导出'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="hero" data-bg="${first.tone === 1 ? 'dark' : 'light'}">
        <div class="wrap hero-stage">
          <button type="button" class="hero-logo-frame ${first.isCompact ? 'is-compact-ratio' : ''}" id="heroLogoFrame" data-i18n-attrs="aria-label" aria-label="放大查看主标">
            <img id="heroLogoImg" src="${first.svgSrc}" alt="${esc(first.title)}">
            <span class="guides-layer" aria-hidden="true"><span class="guides-h"></span></span>
          </button>
        </div>
        <div class="wrap hero-foot">
          <div class="catalogue-bar">

            <span class="hero-caption-note"></span>
            <button type="button" class="text-action" id="heroPrintBtn" data-i18n>打印 / 导出 PDF</button>
          </div>
        </div>
      </section>

      <section class="spread-section" id="spread">
        <div class="wrap spread-grid">
          <div class="darkroom-plate" id="spreadPlate" data-bg="dark">
            <div class="darkroom-plate-head">
              <span id="plateNum">${esc(first.label)}</span>
              <div class="plate-toggle">
                <button type="button" class="text-action" data-plate-mode="dark" style="color:inherit;" data-i18n>暗房</button>
                <button type="button" class="text-action" data-plate-mode="light" style="color:inherit;" data-i18n>亮房</button>
              </div>
            </div>
            <button type="button" class="darkroom-plate-stage" id="plateLogoStage" data-i18n-attrs="aria-label" aria-label="放大查看当前资产">
              <img id="plateLogoImg" src="${first.whiteSrc}" alt="${esc(first.title)}">
            </button>
            <div class="darkroom-plate-foot">
              <span id="plateMeta" class="mono">${first.viewBox.join(' ')}</span>
            </div>
          </div>

          <div class="editorial-col">
            <div>

              <h2 class="editorial-title">${esc(title)}<br><span data-i18n>组合</span></h2>
              <p class="editorial-copy" id="spreadDesc">${esc(first.desc)}</p>
              <div class="optical-scale-row" id="guideScaleRow" style="margin-top:20px;"></div>
            </div>
            <div class="lockup-index" id="lockupIndex" role="group" data-i18n-attrs="aria-label" aria-label="资产目录"></div>
          </div>
        </div>
      </section>

      ${palette.length ? `
      <section class="chromatic-section" id="chromatic">
        <div class="wrap chromatic-head">
          <div>

            <h2 data-i18n>颜色</h2>
          </div>

        </div>
        <div class="color-bands" id="colorBands"></div>
      </section>` : ''}

      <section class="apps-section" id="clearspace">
        <div class="wrap guide-rules">
          <div class="guide-rules-copy">

            <h3 data-i18n>安全留白　¼ 短边</h3>
          </div>
          <div class="clearspace-diagram" style="justify-content:center;">
            <div class="clearspace-box" id="clearspaceBox">
              <img src="${first.svgSrc}" alt="${esc(first.title)}">
            </div>
          </div>
        </div>
      </section>

      <section class="colophon-section" id="colophon">
        <div class="wrap colophon-grid">
          <div>

            <h2 class="colophon-title" data-i18n>导出</h2>

          </div>
          <div class="delivery-table">
            ${items.map(item => `
              <div class="delivery-row">
                <div>
                  <span class="delivery-label" data-art-label="${item.idx}">${esc(item.label)}</span>
                  <span class="delivery-sub" data-i18n>${esc(item.kind)}</span>
                </div>
                <div class="delivery-actions">
                  <a class="text-action" href="${item.svgSrc}" download="${esc(item.exportName)}">SVG ↓</a>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px PNG ↓</button>
                </div>
              </div>
            `).join('')}
            ${palette.length ? `
              <div class="delivery-row">
                <div><span class="delivery-label" data-i18n>品牌色彩变量表</span><span class="delivery-sub" data-i18n>CSS 自定义属性</span></div>
                <div class="delivery-actions"><button type="button" class="text-action" id="colophonCssBtn" data-i18n>下载 colors.css</button></div>
              </div>` : ''}
          </div>
        </div>
      </section>
    </main>
    ${renderToolboxDrawer({
      hasInk: true,
      hasGuides: true,
      hasCssDownload: palette.length > 0,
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

  const script = `
    const ITEMS = ${JSON.stringify(items).replaceAll('<', '\\u003c')};
    const PALETTE = ${JSON.stringify(palette).replaceAll('<', '\\u003c')};
    const state = {
      idx: 0,
      plateMode: "dark",
      bg: ITEMS[0].tone === 1 ? "dark" : "light",
      ink: "original",
      guides: false,
      drawerOpen: false,
      lbOpen: false,
      lbBg: "dark",
      lbInk: "original",
      lbZoom: 1
    };

    ${presentationClient}

    function srcFor(item, ink) {
      if (ink === "black") return item.blackSrc;
      if (ink === "white") return item.whiteSrc;
      return item.svgSrc;
    }

    function renderAll() {
      const item = ITEMS[state.idx];
      const hero = $("#hero");
      hero.dataset.bg = state.bg;
      hero.classList.toggle("show-guides", state.guides);
      $("#heroLogoImg").src = srcFor(item, state.ink);
      $("#heroLogoImg").alt = item.title;
      $("#heroLogoFrame").classList.toggle("is-compact-ratio", item.isCompact);
      showDescription(item.desc);
      $(".hero-caption-note").textContent = labelFor(item);
      measureClearspace($("#clearspaceBox img"), item.viewBox, item.tone ? item.blackSrc : item.svgSrc, item.title);

      const plate = $("#spreadPlate");
      document.querySelectorAll("[data-plate-mode]").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.plateMode === state.plateMode)));
      plate.dataset.bg = state.plateMode;
      $("#plateNum").textContent = labelFor(item);
      $("#plateMeta").textContent = item.viewBox.join(" ");
      $("#spreadDesc").textContent = item.desc;
      $("#plateLogoImg").alt = item.title;
      $("#plateLogoImg").src = state.plateMode === "dark"
        ? item.whiteSrc
        : (item.tone === 1 ? item.blackSrc : item.svgSrc);

      $("#guideScaleRow").innerHTML = item.scaleItems.map(s => \`
        <div class="optical-sample">
          <img src="\${item.tone ? item.blackSrc : item.svgSrc}" width="\${s.w}" height="\${s.h}" alt="\${s.w}×\${s.h}">
          <span>\${s.side} px</span>
        </div>
      \`).join("");

      $("#lockupIndex").innerHTML = ITEMS.map((it, i) => \`
        <button type="button" class="lockup-row \${state.idx === i ? "is-active" : ""}" data-asset-idx="\${i}" aria-pressed="\${state.idx === i}">
          <span class="lockup-row-left">
            <span class="lockup-row-title">\${escHtml(labelFor(it))}</span>
          </span>
          <span class="lockup-row-sub">\${t(it.kind)}</span>
        </button>
      \`).join("");

      $("#drawerSpecList").innerHTML = \`
        <div class="spec-item"><span>\${t("当前资产")}</span><strong>\${escHtml(labelFor(item))}</strong></div>
        <div class="spec-item"><span>\${t("画幅比例")}</span><strong>\${item.ratio}</strong></div>
        <div class="spec-item"><span>ViewBox</span><strong>\${item.viewBox.join(" ")}</strong></div>
        <div class="spec-item"><span>\${t("建议最小尺度")}</span><strong>\${item.minScreen}</strong></div>
      \`;

      $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
      $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
      $("#btnGuides").setAttribute("aria-pressed", String(state.guides));
    }

    renderPalette(PALETTE);

    function downloadColorsCss() {
      const lines = [":root {"];
      PALETTE.forEach(c => lines.push("  " + c.token + ": " + c.hex + ";"));
      lines.push("}", "");
      triggerDownload(new Blob([lines.join("\\n")], {type: "text/css;charset=utf-8"}), "colors.css", t("已下载 colors.css"));
    }

    function setDrawer(open) {
      state.drawerOpen = open;
      $("#studioDrawer").classList.toggle("is-open", open);
      $("#studioDrawer").setAttribute("aria-hidden", String(!open));
      $("#drawerBackdrop").classList.toggle("is-open", open);
      $("#btnOpenToolbox").setAttribute("aria-expanded", String(open));
    }

    function openLightbox(idx) {
      state.lbOpen = true;
      state.lbBg = state.bg;
      state.lbInk = state.ink;
      state.lbZoom = 1;
      state.idx = idx;
      renderLightbox();
      $("#lightbox").classList.add("is-open");
      $("#lightbox").setAttribute("aria-hidden", "false");
    }

    function closeLightbox() {
      closeFullscreen();
      state.lbOpen = false;
      $("#lightbox").classList.remove("is-open");
      $("#lightbox").setAttribute("aria-hidden", "true");
    }

    function renderLightbox() {
      const item = ITEMS[state.idx];
      $("#lightbox").dataset.bg = state.lbBg;
      $("#lbTitle").textContent = labelFor(item);
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + escHtml(item.title) + '">';
      inner.style.transform = "scale(" + state.lbZoom + ")";
      $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
    }

    document.addEventListener("click", e => {
      const assetBtn = e.target.closest("[data-asset-idx]");
      if (assetBtn) { state.idx = Number(assetBtn.dataset.assetIdx); state.bg = preferredBg(ITEMS[state.idx], state.ink); renderAll(); return; }

      const plateBtn = e.target.closest("[data-plate-mode]");
      if (plateBtn) { state.plateMode = plateBtn.dataset.plateMode; renderAll(); return; }

      const dlPng = e.target.closest("[data-dl-png]");
      if (dlPng) {
        const item = ITEMS[Number(dlPng.dataset.dlPng)];
        downloadDataUriPng(srcFor(item, state.ink), item.viewBox, Number(dlPng.dataset.edge), item.stem + "-1024.png");
        return;
      }

      if (e.target.closest("#colophonCssBtn") || e.target.closest("#btnDownloadCss")) { downloadColorsCss(); return; }

      const bgOpt = e.target.closest("#bgControls [data-bg]");
      if (bgOpt) { state.bg = bgOpt.dataset.bg; renderAll(); return; }

      const inkOpt = e.target.closest("#inkControls [data-ink]");
      if (inkOpt) { state.ink = inkOpt.dataset.ink; state.bg = preferredBg(ITEMS[state.idx], state.ink); renderAll(); return; }
    });

    $("#heroLogoFrame").addEventListener("click", () => openLightbox(state.idx));
    $("#plateLogoStage").addEventListener("click", () => { openLightbox(state.idx); state.lbBg = state.plateMode; state.lbInk = state.plateMode === "dark" ? "white" : ITEMS[state.idx].tone ? "black" : "original"; renderLightbox(); });
    $("#heroPrintBtn").addEventListener("click", () => window.print());
    $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
    $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
    $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
    $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; renderAll(); });
    $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(state.idx); });
    $("#btnPrint").addEventListener("click", () => { setDrawer(false); window.print(); });
    $("#lbClose").addEventListener("click", closeLightbox);
    $("#lbBgBtn").addEventListener("click", () => { state.lbBg = cycleBg(state.lbBg); renderLightbox(); });
    $("#lbInkBtn").addEventListener("click", () => { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); });
    $("#lbZoomIn").addEventListener("click", () => { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); });
    $("#lbZoomOut").addEventListener("click", () => { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); });

    document.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === "SELECT" || e.target.tagName === "INPUT" || e.target.tagName === "TEXTAREA") return;
      const k = e.key.toLowerCase();
      if (e.key === "Escape") {
        if (state.lbOpen) return closeLightbox();
        if (state.drawerOpen) return setDrawer(false);
      }
      if (state.lbOpen) {
        if (stepLightbox(e, state, ITEMS, "idx", renderAll)) return;
        if (k === "b") { state.lbBg = cycleBg(state.lbBg); renderLightbox(); }
        if (k === "i") { state.lbInk = cycleInk(state.lbInk); state.lbBg = preferredBg(ITEMS[state.lbIdx ?? state.idx], state.lbInk); renderLightbox(); }
        if (k === "+" || k === "=") { state.lbZoom = Math.min(3, +(state.lbZoom + 0.25).toFixed(2)); renderLightbox(); }
        if (k === "-") { state.lbZoom = Math.max(0.5, +(state.lbZoom - 0.25).toFixed(2)); renderLightbox(); }
        return;
      }
      if (e.key === "ArrowRight") { state.idx = (state.idx + 1) % ITEMS.length; state.bg = preferredBg(ITEMS[state.idx], state.ink); renderAll(); }
      else if (e.key === "ArrowLeft") { state.idx = (state.idx - 1 + ITEMS.length) % ITEMS.length; state.bg = preferredBg(ITEMS[state.idx], state.ink); renderAll(); }
      else if (k === "b") { state.bg = cycleBg(state.bg); renderAll(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); state.bg = preferredBg(ITEMS[state.idx], state.ink); renderAll(); }
      else if (k === "g") { state.guides = !state.guides; renderAll(); }
      else if (k === "f") { openLightbox(state.idx); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    bindLanguage(renderAll);
  `;

  return wrapDocument(title, extraCss, body, script);
}

function wrapDocument(title, extraCss, body, script) {
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title>
<style>${STUDIO_CSS}\n${extraCss}</style>
</head>
<body>
${body}
<script>
(() => {
  "use strict";
  ${script}
})();
</script>
</body>
</html>
<!--
${readFileSync(new URL('../LICENSE', import.meta.url), 'utf8')}
-->
`;
}

export async function present(marks, {title, format, mode, mono = false, motion = false, lang = 'auto'}) {
  if (!marks.length || marks.length > 24) throw Error('Use 1–24 marks per presentation');
  const {w, h} = layout(marks), art = [];
  for (const m of marks) art.push(await render(m, ...(format === 'png' ? [w * 0.80, h * 0.66] : [1480, 680]), format === 'html'));
  if (format === 'png') return sheet(marks, art, mono);
  if (format === 'pdf') return pdf(marks, art, title, lang);
  const page = html => localize(html, {lang, messages});
  if (mode === 'gallery') {
    const items = buildItemsPayload(marks, art, null, title);
    return page(renderGalleryHtml(title, items, motion));
  }
  const report = await audit(marks, marks.every(x => label(x) === '宽标') ? [80, 120, 240] : undefined);
  const items = buildItemsPayload(marks, art, report, title);
  if (mode === 'guide') {
    return page(renderGuideHtml(title, items));
  }
  const similarities = report.comparisons.filter(c => c.iouPct >= 85);
  return page(renderBoardHtml(title, items, similarities, mono));
}
