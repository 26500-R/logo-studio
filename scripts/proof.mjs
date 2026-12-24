import {readFileSync} from 'node:fs';
import {dependency} from './svg.mjs';
import {audit} from './audit.mjs';
import {
  esc, STUDIO_CSS, STUDIO_CLIENT_JS,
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

async function render(m, W, H) {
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
    mono[i] = mono[i + 1] = mono[i + 2] = 17;
    white[i] = 245; white[i + 1] = 243; white[i + 2] = 238;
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

async function pdf(marks, art, title) {
  const {PDFDocument, loadImage} = dependency('@napi-rs/canvas'), doc = new PDFDocument();
  for (const [i, m] of marks.entries()) {
    const a = art[i], c = doc.beginPage(900, 650);
    const text = (s, x, y, size, color = '#111110') => {
      c.fillStyle = color;
      c.font = size + 'px "Arial", "Microsoft YaHei", sans-serif';
      c.fillText(String(s), x, y, 800);
    };
    c.fillStyle = '#F5F3EE'; c.fillRect(0, 0, 900, 650);
    text('IDENTITY    /    ' + id(i) + '    /    ' + m.name, 42, 48, 15);
    text(title === m.title ? title : title + '    /    ' + m.title, 42, 99, 32);
    c.fillStyle = papers[a.tone]; c.fillRect(42, 130, 816, 316);
    const [w, h] = dims(m, 716, 247);
    c.drawImage(await loadImage(a.png), 450 - w / 2, 288 - h / 2, w, h);
    text((m.desc || '').slice(0, 88), 42, 474, 15);
    a.colors.forEach((color, j) => {
      c.fillStyle = color; c.fillRect(42 + j * 185, 500, 37, 37);
      text(color.toUpperCase(), 92 + j * 185, 526, 16);
    });
    text('sRGB samples   /   ' + label(m) + '   /   ' + (label(m) === '宽标' ? '240 · 120 · 80' : '48 · 32 · 24 · 16') + ' px 试读，最小宽度按场景核定', 42, 577, 16);
    text('保持长宽比。起始留白建议为短边的 1/4，按载体校正。勿加描边、拉伸或替换字形。', 42, 608, 15);
    doc.endPage();
  }
  return doc.close();
}

function buildItemsPayload(marks, art, report) {
  return marks.map((m, i) => {
    const a = art[i];
    const [,, vw, vh] = m.view;
    const isWide = vw / vh > 1.35;
    const testSizes = isWide ? [240, 120, 80] : [48, 32, 24, 16];
    const scaleItems = testSizes.map(s => {
      const [w, h] = dims(m, s, s);
      return {side: s, w, h};
    });
    const findings = report ? report.marks[i].findings.map(f => ({label: f.label, detail: f.detail})).slice(0, 4) : [];
    const ratioStr = (vw / vh) >= 1
      ? `${+(vw / vh).toFixed(2)} : 1`
      : `1 : ${+(vh / vw).toFixed(2)}`;
    return {
      idx: i,
      num: pad(i),
      id: id(i),
      name: m.name,
      stem: m.name.replace(/\.svg$/i, ''),
      title: m.title,
      desc: m.desc || (isWide ? '横排字标构图，优先检视阅读节奏、相邻字腔与最窄通道。' : '独立图形构图，优先检视剪影辨识度、负空间与边角张力。'),
      kind: isWide ? '宽标 · Wordmark' : '图形 · Emblem',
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
    @media (max-width: 820px) { .optical-grid { grid-template-columns: 1fr; } }
  `;

  const simBanner = similarities.length
    ? `<div class="findings-bar"><span class="finding-tag">轮廓相近复核</span><span>${esc(similarities.join(' · '))}</span></div>`
    : '';

  const body = `
    ${renderTopbar({
      brand: title,
      links: [
        {href: '#proposals', label: '提案'},
        {href: '#optical', label: '尺度'},
        {href: '#colophon', label: '交付'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="proposals" data-bg="light">
        <div class="wrap hero-stage">
          <div class="hero-logo-frame" id="heroLogoFrame" role="button" tabindex="0" aria-label="放大查看当前标志方案">
            <img id="heroLogoImg" alt="">
            <div class="guides-layer" aria-hidden="true"><div class="guides-h"></div></div>
          </div>
          <div class="compare-wall" id="compareWall" aria-label="并排对比展墙"></div>
          <div class="overview-wall" id="overviewWall" aria-label="多方案总览"></div>
        </div>
        <div class="wrap hero-foot">
          <div class="hero-lead-row">
            <p class="hero-lead" id="heroLead"></p>
            <span class="hero-caption-note" id="heroConceptNote"></span>
          </div>
          <div class="catalogue-bar">
            <div class="catalogue-list" id="catalogueList" role="tablist" aria-label="提案目录"></div>
            <div class="compare-controls">
              <div class="compare-select-pills" id="comparePills" aria-label="选择并排对比方案"></div>
              <button type="button" class="cat-item" id="btnModeOverview" aria-pressed="false">总览</button>
              <button type="button" class="cat-item" id="btnToggleCompare" aria-pressed="false">并排对比</button>
            </div>
          </div>
        </div>
      </section>

      <section class="optical-section" id="optical">
        <div class="wrap">
          <div class="optical-head">
            <div>
              <div class="kicker">Optical Scale · 实尺寸清晰度</div>
              <h2 id="opticalTitle">小尺寸与正负底色校验</h2>
            </div>
            <span class="chromatic-hint">按目标长边像素等比采样，建议 100% 缩放检视</span>
          </div>
          <div class="optical-grid" id="opticalGrid"></div>
          <div id="findingsMount"></div>
          ${simBanner}
        </div>
      </section>

      <section class="colophon-section" id="colophon">
        <div class="wrap colophon-grid">
          <div>
            <div class="kicker">Colophon · 版记与离线资产</div>
            <h2 class="colophon-title">离线矢量与位图导出</h2>
            <p class="colophon-note">所有提案均保留原始矢量路径，可直接离线导出原稿 SVG 及高清透明底 PNG，或通过右上角工具箱切换参考线与打印排版。</p>
          </div>
          <div class="delivery-table" id="deliveryTable"></div>
        </div>
        <div class="wrap colophon-foot">
          <span>${esc(title)}</span>
          <span class="mono">GALLERY MONOGRAPH · ${String(items.length).padStart(2, '0')} STUDIES</span>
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

    ${STUDIO_CLIENT_JS}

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

      if (state.mode === "compare" && ITEMS.length >= 2) {
        frame.style.display = "none";
        ovWall.classList.remove("is-active");
        cmpWall.classList.add("is-active");
        const selected = ITEMS.filter(x => state.compareIds.includes(x.id));
        cmpWall.classList.toggle("is-three", selected.length >= 3);
        cmpWall.innerHTML = selected.map(c => \`
          <div class="compare-plate">
            <div class="compare-plate-stage" data-open-lb="\${c.idx}" role="button" tabindex="0" aria-label="放大查看 \${c.title}">
              <img src="\${srcFor(c, state.ink)}" alt="\${c.title}">
            </div>
            <div class="compare-plate-meta">
              <span class="compare-plate-title"><span class="mono" style="opacity:.6;margin-right:8px;">\${c.num}</span>\${c.title}</span>
              <span class="compare-plate-sub">\${c.kind}</span>
            </div>
          </div>
        \`).join("");
        $("#heroLead").textContent = "并排对比模式：点击下方编号自由增减对照方案（2–3 组），点击任意标志可进入全屏灯箱。";
        $("#heroConceptNote").textContent = "对比中 · " + selected.map(c => c.num).join(" / ");
      } else if (state.mode === "overview") {
        frame.style.display = "none";
        cmpWall.classList.remove("is-active");
        ovWall.classList.add("is-active");
        ovWall.classList.toggle("is-three", ITEMS.length >= 3);
        ovWall.innerHTML = ITEMS.map(c => \`
          <div class="compare-plate">
            <div class="compare-plate-stage" data-select-single="\${c.idx}" role="button" tabindex="0" aria-label="切换至 \${c.title}">
              <img src="\${srcFor(c, state.ink)}" alt="\${c.title}">
            </div>
            <div class="compare-plate-meta">
              <span class="compare-plate-title"><span class="mono" style="opacity:.6;margin-right:8px;">\${c.num}</span>\${c.title}</span>
              <span class="compare-plate-sub">\${c.kind}</span>
            </div>
          </div>
        \`).join("");
        $("#heroLead").textContent = "多方案总览：点击任意作品进入单方案展墙或全屏检视。";
        $("#heroConceptNote").textContent = "共 " + String(ITEMS.length).padStart(2, "0") + " 套方案";
      } else {
        cmpWall.classList.remove("is-active");
        ovWall.classList.remove("is-active");
        frame.style.display = "flex";
        const img = $("#heroLogoImg");
        img.src = srcFor(item, state.ink);
        img.alt = item.title;
        $("#heroLead").textContent = item.desc;
        $("#heroConceptNote").textContent = item.num + " / " + item.title;
      }

      $("#catalogueList").innerHTML = ITEMS.map((c, i) => \`
        <button type="button" class="cat-item \${state.mode === "single" && state.idx === i ? "is-active" : ""}" data-concept-idx="\${i}" role="tab" aria-selected="\${state.mode === "single" && state.idx === i}">
          <span class="cat-num">\${c.num}</span>
          <span>\${c.title}</span>
        </button>
      \`).join("");

      $("#btnModeOverview").classList.toggle("is-active", state.mode === "overview");
      $("#btnModeOverview").setAttribute("aria-pressed", String(state.mode === "overview"));
      $("#btnToggleCompare").style.display = ITEMS.length >= 2 ? "" : "none";
      $("#btnToggleCompare").classList.toggle("is-active", state.mode === "compare");
      $("#btnToggleCompare").setAttribute("aria-pressed", String(state.mode === "compare"));

      const pills = $("#comparePills");
      pills.classList.toggle("is-visible", state.mode === "compare" && ITEMS.length >= 2);
      pills.innerHTML = ITEMS.map(c => \`
        <button type="button" class="compare-chip \${state.compareIds.includes(c.id) ? "is-selected" : ""}" data-compare-id="\${c.id}">\${c.num}</button>
      \`).join("");

      $("#drawerSpecList").innerHTML = \`
        <div class="spec-item"><span>当前提案</span><strong>\${item.num} \${item.title}</strong></div>
        <div class="spec-item"><span>画幅比例</span><strong>\${item.ratio}</strong></div>
        <div class="spec-item"><span>ViewBox</span><strong>\${item.viewBox.join(" ")}</strong></div>
        <div class="spec-item"><span>建议最小尺度</span><strong>\${item.minScreen}</strong></div>
      \`;

      renderOptical(item);
      syncDrawer();
    }

    function renderOptical(item) {
      $("#opticalTitle").textContent = item.num + " " + item.title + " · 实尺寸清晰度";
      const stripHtml = (dark) => item.scaleItems.map(s => \`
        <div class="optical-item">
          <img src="\${dark && item.tone === 0 && state.ink === "original" ? item.pngSrc : srcFor(item, dark ? "white" : "original")}" width="\${s.w}" height="\${s.h}" alt="\${s.w}×\${s.h}">
          <span>\${s.w}×\${s.h}</span>
        </div>
      \`).join("");
      $("#opticalGrid").innerHTML = \`
        <div class="optical-card">
          <div class="kicker">Light Ground · 浅底试读</div>
          <div class="optical-strip">\${stripHtml(false)}</div>
        </div>
        <div class="optical-card is-dark">
          <div class="kicker" style="color:var(--darkroom-muted);">Dark Ground · 暗房反白</div>
          <div class="optical-strip">\${stripHtml(true)}</div>
        </div>
      \`;
      $("#findingsMount").innerHTML = item.findings.length
        ? '<div class="findings-bar">' + item.findings.map(f => '<span><span class="finding-tag">' + f.label + '</span>' + f.detail + '</span>').join('') + '</div>'
        : '';
    }

    function renderDelivery() {
      $("#deliveryTable").innerHTML = ITEMS.map((item, i) => \`
        <div class="delivery-row">
          <div>
            <span class="delivery-label"><span class="mono" style="opacity:.6;margin-right:8px;">\${item.num}</span>\${item.title}</span>
            <span class="delivery-sub">\${item.kind}</span>
          </div>
          <div class="delivery-actions">
            <a class="text-action" href="\${item.svgSrc}" download="\${item.name}">SVG</a>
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
      state.lbBg = state.bg;
      state.lbInk = state.ink;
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
      const item = ITEMS[state.lbIdx];
      const lb = $("#lightbox");
      lb.dataset.bg = state.lbBg;
      $("#lbTitle").textContent = item.num + " · " + item.title;
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + item.title + '">';
      inner.style.transform = "scale(" + state.lbZoom + ")";
      $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
    }

    document.addEventListener("click", e => {
      const cat = e.target.closest("[data-concept-idx]");
      if (cat) { state.mode = "single"; state.idx = Number(cat.dataset.conceptIdx); renderHero(); return; }

      const selSingle = e.target.closest("[data-select-single]");
      if (selSingle) { state.mode = "single"; state.idx = Number(selSingle.dataset.selectSingle); renderHero(); return; }

      const openLb = e.target.closest("[data-open-lb]");
      if (openLb) { openLightbox(Number(openLb.dataset.openLb)); return; }

      const chip = e.target.closest("[data-compare-id]");
      if (chip) {
        const cid = chip.dataset.compareId;
        if (state.compareIds.includes(cid)) {
          if (state.compareIds.length > 2) state.compareIds = state.compareIds.filter(x => x !== cid);
          else showToast("并排对比至少保留 2 个方案");
        } else {
          state.compareIds = state.compareIds.length >= 3 ? [...state.compareIds.slice(1), cid] : [...state.compareIds, cid];
        }
        renderHero();
        return;
      }

      const dlPng = e.target.closest("[data-dl-png]");
      if (dlPng) {
        const item = ITEMS[Number(dlPng.dataset.dlPng)];
        const edge = Number(dlPng.dataset.edge);
        downloadDataUriPng(srcFor(item, state.ink), item.viewBox, edge, item.stem + "-" + edge + ".png");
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
      state.mode = state.mode === "compare" ? "single" : "compare";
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
      if (e.key === "ArrowRight") { state.mode = "single"; state.idx = (state.idx + 1) % ITEMS.length; renderHero(); }
      else if (e.key === "ArrowLeft") { state.mode = "single"; state.idx = (state.idx - 1 + ITEMS.length) % ITEMS.length; renderHero(); }
      else if (/^[1-9]$/.test(e.key) && Number(e.key) <= ITEMS.length) { state.mode = "single"; state.idx = Number(e.key) - 1; renderHero(); }
      else if (k === "v") { state.mode = state.mode === "overview" ? "single" : "overview"; renderHero(); }
      else if (k === "c" && ITEMS.length >= 2) { state.mode = state.mode === "compare" ? "single" : "compare"; renderHero(); }
      else if (k === "b") { state.bgManual = true; state.bg = cycleBg(state.bg); renderHero(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); state.bgManual = false; renderHero(); }
      else if (k === "g") { state.guides = !state.guides; renderHero(); }
      else if (k === "f") { openLightbox(state.idx); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    renderHero();
    renderDelivery();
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
      <div class="gallery-stage ${item.tone === 1 ? 'is-dark' : ''}" data-open-lb="${item.idx}" role="button" tabindex="0" aria-label="放大查看 ${esc(item.title)}">
        <img src="${item.svgSrc}" alt="${esc(item.title)}">
      </div>
      <div class="gallery-meta">
        <div class="kicker">${item.num} · ${esc(item.kind)}</div>
        <h2>${esc(item.title)}</h2>
        <p>${esc(item.desc)}</p>
        <div class="gallery-actions">
          <a class="text-action" href="${item.svgSrc}" download="${esc(item.name)}">SVG ↓</a>
          <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="512">512px PNG ↓</button>
          <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px PNG ↓</button>
        </div>
      </div>
    </article>
  `).join('');

  const motionHtml = motion ? `
    <section class="motion-stage no-print" aria-label="动态背景预览">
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
          <div class="hero-logo-frame ${first.isCompact ? 'is-compact-ratio' : ''}" id="heroLogoFrame" data-open-lb="0" role="button" tabindex="0" aria-label="放大查看 ${esc(first.title)}">
            <img id="heroLogoImg" src="${first.svgSrc}" alt="${esc(first.title)}">
            <div class="guides-layer" aria-hidden="true"><div class="guides-h"></div></div>
          </div>
        </div>
        <div class="wrap hero-foot">
          <div class="hero-lead-row">
            <p class="hero-lead">${esc(first.desc)}</p>
            <span class="hero-caption-note">${first.num} / ${esc(first.title)}</span>
          </div>
          <div class="catalogue-bar">
            <span class="mono" style="font-size:12px;opacity:.72;">点击图形进入全屏灯箱 · 支持离线矢量与位图导出</span>
            <div class="delivery-actions">
              <a class="text-action" href="${first.svgSrc}" download="${esc(first.name)}">SVG ↓</a>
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
            <div class="kicker">Colophon · 离线作品集</div>
            <h2 class="colophon-title">原稿与多尺度导出</h2>
            <p class="colophon-note">画册内每件作品均以原始 SVG 字节封装，下载后可直接用于印前制作与二次编辑。</p>
          </div>
          <div class="delivery-table">
            ${items.map(item => `
              <div class="delivery-row">
                <div>
                  <span class="delivery-label"><span class="mono" style="opacity:.6;margin-right:8px;">${item.num}</span>${esc(item.title)}</span>
                  <span class="delivery-sub">${esc(item.kind)}</span>
                </div>
                <div class="delivery-actions">
                  <a class="text-action" href="${item.svgSrc}" download="${esc(item.name)}">SVG ↓</a>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="512">512px</button>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px</button>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="2048">2048px</button>
                </div>
              </div>
            `).join('')}
          </div>
        </div>
        <div class="wrap colophon-foot">
          <span>${esc(title)}</span>
          <span class="mono">GALLERY MONOGRAPH · ${String(items.length).padStart(2, '0')} WORKS</span>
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

  const motionJs = motion ? `${asset('motion.js')}\nwindow.logoMotion(document.querySelector('.motion-stage canvas'),'corner');` : '';
  const script = `
    const ITEMS = ${JSON.stringify(items).replaceAll('<', '\\u003c')};
    const state = {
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

    ${STUDIO_CLIENT_JS}

    function srcFor(item, ink) {
      if (ink === "black") return item.blackSrc;
      if (ink === "white") return item.whiteSrc;
      return item.svgSrc;
    }

    function syncView() {
      const hero = $("#hero");
      hero.dataset.bg = state.bg;
      hero.classList.toggle("show-guides", state.guides);
      $("#heroLogoImg").src = srcFor(ITEMS[0], state.ink);
      $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
      $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
      $("#btnGuides").setAttribute("aria-pressed", String(state.guides));
    }

    $("#drawerSpecList").innerHTML = \`
      <div class="spec-item"><span>作品数量</span><strong>\${ITEMS.length} 件</strong></div>
      <div class="spec-item"><span>主作比例</span><strong>\${ITEMS[0].ratio}</strong></div>
      <div class="spec-item"><span>ViewBox</span><strong>\${ITEMS[0].viewBox.join(" ")}</strong></div>
    \`;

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
      state.lbBg = ITEMS[idx].tone === 1 ? "dark" : state.bg;
      state.lbInk = state.ink;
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
      const item = ITEMS[state.lbIdx];
      $("#lightbox").dataset.bg = state.lbBg;
      $("#lbTitle").textContent = item.num + " · " + item.title;
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + item.title + '">';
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
        downloadDataUriPng(srcFor(item, state.ink), item.viewBox, edge, item.stem + "-" + edge + ".png");
        return;
      }

      const bgOpt = e.target.closest("#bgControls [data-bg]");
      if (bgOpt) { state.bg = bgOpt.dataset.bg; syncView(); return; }

      const inkOpt = e.target.closest("#inkControls [data-ink]");
      if (inkOpt) { state.ink = inkOpt.dataset.ink; syncView(); return; }
    });

    $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
    $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
    $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
    $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; syncView(); });
    $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(0); });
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
      if (k === "b") { state.bg = cycleBg(state.bg); syncView(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); syncView(); }
      else if (k === "g") { state.guides = !state.guides; syncView(); }
      else if (k === "f") { openLightbox(0); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    syncView();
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
        {href: '#clearspace', label: '留白'}
      ],
      hasToolbox: true
    })}
    <main id="top">
      <section class="hero-wall" id="hero" data-bg="${first.tone === 1 ? 'dark' : 'light'}">
        <div class="wrap hero-stage">
          <div class="hero-logo-frame ${first.isCompact ? 'is-compact-ratio' : ''}" id="heroLogoFrame" role="button" tabindex="0" aria-label="放大查看主标">
            <img id="heroLogoImg" src="${first.svgSrc}" alt="${esc(first.title)}">
            <div class="guides-layer" aria-hidden="true"><div class="guides-h"></div></div>
          </div>
        </div>
        <div class="wrap hero-foot">
          <div class="hero-lead-row">
            <p class="hero-lead">${esc(first.desc)}</p>
            <span class="hero-caption-note">品牌视觉识别规范 · ${String(items.length).padStart(2, '0')} 套资产</span>
          </div>
          <div class="catalogue-bar">
            <span class="mono" style="font-size:12px;opacity:.72;">按使用媒介与背景选择对应版本，以原始 SVG 作为制作依据</span>
            <button type="button" class="text-action" id="heroPrintBtn">打印 / 导出 PDF</button>
          </div>
        </div>
      </section>

      <section class="spread-section" id="spread">
        <div class="wrap spread-grid">
          <div class="darkroom-plate" id="spreadPlate" data-bg="dark">
            <div class="darkroom-plate-head">
              <span id="plateNum">ASSET 01</span>
              <div class="plate-toggle">
                <button type="button" class="text-action" data-plate-mode="dark" style="color:inherit;">暗房</button>
                <button type="button" class="text-action" data-plate-mode="light" style="color:inherit;">亮房</button>
              </div>
            </div>
            <div class="darkroom-plate-stage" id="plateLogoStage" role="button" tabindex="0" aria-label="放大查看当前资产">
              <img id="plateLogoImg" src="${first.whiteSrc}" alt="${esc(first.title)}">
            </div>
            <div class="darkroom-plate-foot">
              <span id="plateTitle">${esc(first.title)}</span>
              <span id="plateMeta" class="mono">${first.viewBox.join(' ')}</span>
            </div>
          </div>

          <div class="editorial-col">
            <div>
              <div class="kicker">Visual System · 亮暗对照与组合</div>
              <h2 class="editorial-title">${esc(title)}<br>视觉应用规范</h2>
              <p class="editorial-copy" id="spreadDesc">${esc(first.desc)}</p>
              <div class="optical-scale-row" id="guideScaleRow" style="margin-top:20px;"></div>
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
          <span class="chromatic-hint">点击任意色带静默复制色值</span>
        </div>
        <div class="color-bands" id="colorBands"></div>
      </section>` : ''}

      <section class="apps-section" id="clearspace">
        <div class="wrap guide-rules">
          <div class="guide-rules-copy">
            <div class="kicker">Clear Space &amp; Proportion · 留白与禁用规范</div>
            <h3>保持比例与最小安全边距</h3>
            <p>从标志可见短边的四分之一开始设置安全留白，相邻视觉元素密集时应适当加大。任何情况下不得拉伸变形、擅自描边或用近似系统字体替代定制字标。</p>
            <p>横排长字标在极小尺度下（低于建议最小宽度）请改用独立的纯图形徽标，深底与浅底版本须分开核对边缘清晰度。</p>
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
            <div class="kicker">Colophon · 规范版记</div>
            <h2 class="colophon-title">离线交付与打印</h2>
            <p class="colophon-note">本页面支持直接打印为白底品牌规范 PDF，亦可下载 CSS 色彩变量表或单件矢量原稿。</p>
          </div>
          <div class="delivery-table">
            ${items.map(item => `
              <div class="delivery-row">
                <div>
                  <span class="delivery-label"><span class="mono" style="opacity:.6;margin-right:8px;">${item.num}</span>${esc(item.title)}</span>
                  <span class="delivery-sub">${esc(item.kind)}</span>
                </div>
                <div class="delivery-actions">
                  <a class="text-action" href="${item.svgSrc}" download="${esc(item.name)}">SVG ↓</a>
                  <button type="button" class="text-action" data-dl-png="${item.idx}" data-edge="1024">1024px PNG ↓</button>
                </div>
              </div>
            `).join('')}
            ${palette.length ? `
              <div class="delivery-row">
                <div><span class="delivery-label">品牌色彩变量表</span><span class="delivery-sub">CSS Custom Properties</span></div>
                <div class="delivery-actions"><button type="button" class="text-action" id="colophonCssBtn">下载 colors.css</button></div>
              </div>` : ''}
          </div>
        </div>
        <div class="wrap colophon-foot">
          <span>${esc(title)} · 品牌视觉识别规范</span>
          <span class="mono">GALLERY MONOGRAPH · BRAND GUIDE</span>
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

    ${STUDIO_CLIENT_JS}

    function srcFor(item, ink) {
      if (ink === "black") return item.blackSrc;
      if (ink === "white") return item.whiteSrc;
      return item.svgSrc;
    }

    function isLightHex(hex) {
      const n = parseInt(hex.replace("#", ""), 16);
      const r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
      return (0.2126 * r + 0.7152 * g + 0.0722 * b) > 152;
    }

    function renderAll() {
      const item = ITEMS[state.idx];
      const hero = $("#hero");
      hero.dataset.bg = state.bg;
      hero.classList.toggle("show-guides", state.guides);
      $("#heroLogoImg").src = srcFor(ITEMS[0], state.ink);

      const plate = $("#spreadPlate");
      plate.dataset.bg = state.plateMode;
      $("#plateNum").textContent = "ASSET " + item.num;
      $("#plateTitle").textContent = item.title;
      $("#plateMeta").textContent = item.viewBox.join(" ");
      $("#spreadDesc").textContent = item.desc;
      $("#plateLogoImg").src = state.plateMode === "dark"
        ? (item.tone === 1 ? item.svgSrc : item.whiteSrc)
        : (item.tone === 1 ? item.blackSrc : item.svgSrc);

      $("#guideScaleRow").innerHTML = item.scaleItems.map(s => \`
        <div class="optical-sample">
          <img src="\${item.svgSrc}" width="\${s.w}" height="\${s.h}" alt="\${s.w}×\${s.h}">
          <span>\${s.side} px</span>
        </div>
      \`).join("");

      $("#lockupIndex").innerHTML = ITEMS.map((it, i) => \`
        <button type="button" class="lockup-row \${state.idx === i ? "is-active" : ""}" data-asset-idx="\${i}" role="tab" aria-selected="\${state.idx === i}">
          <span class="lockup-row-left">
            <span class="lockup-row-num">\${it.num}</span>
            <span class="lockup-row-title">\${it.title}</span>
          </span>
          <span class="lockup-row-sub">\${it.kind}</span>
        </button>
      \`).join("");

      $("#drawerSpecList").innerHTML = \`
        <div class="spec-item"><span>当前资产</span><strong>\${item.num} \${item.title}</strong></div>
        <div class="spec-item"><span>画幅比例</span><strong>\${item.ratio}</strong></div>
        <div class="spec-item"><span>ViewBox</span><strong>\${item.viewBox.join(" ")}</strong></div>
        <div class="spec-item"><span>建议最小尺度</span><strong>\${item.minScreen}</strong></div>
      \`;

      $$("#bgControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.bg === state.bg)));
      $$("#inkControls .drawer-opt").forEach(b => b.setAttribute("aria-pressed", String(b.dataset.ink === state.ink)));
      $("#btnGuides").setAttribute("aria-pressed", String(state.guides));
    }

    if (PALETTE.length && $("#colorBands")) {
      $("#colorBands").innerHTML = PALETTE.map((c, i) => {
        const text = isLightHex(c.hex) ? "#111110" : "#F5F3EE";
        return \`
          <button type="button" class="color-band" data-color-idx="\${i}" style="background:\${c.hex};color:\${text};border-top:1px solid rgba(17,17,16,0.08);">
            <div class="color-band-inner">
              <span class="color-band-name">\${c.source}</span>
              <span class="color-band-spec">\${c.hex}</span>
              <span class="color-band-spec">RGB(\${hexToRgb(c.hex)})</span>
              <span class="color-band-feedback">COPY</span>
            </div>
          </button>
        \`;
      }).join("");
    }

    function downloadColorsCss() {
      const lines = [":root {"];
      PALETTE.forEach(c => lines.push("  " + c.token + ": " + c.hex + ";"));
      lines.push("}", "");
      triggerDownload(new Blob([lines.join("\\n")], {type: "text/css;charset=utf-8"}), "colors.css", "已下载 colors.css");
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
      state.lbOpen = false;
      $("#lightbox").classList.remove("is-open");
      $("#lightbox").setAttribute("aria-hidden", "true");
    }

    function renderLightbox() {
      const item = ITEMS[state.idx];
      $("#lightbox").dataset.bg = state.lbBg;
      $("#lbTitle").textContent = item.num + " · " + item.title;
      $("#lbCaption").textContent = item.desc;
      const inner = $("#lbStageInner");
      inner.innerHTML = '<img src="' + srcFor(item, state.lbInk) + '" alt="' + item.title + '">';
      inner.style.transform = "scale(" + state.lbZoom + ")";
      $("#lbZoomVal").textContent = Math.round(state.lbZoom * 100) + "%";
    }

    document.addEventListener("click", e => {
      const assetBtn = e.target.closest("[data-asset-idx]");
      if (assetBtn) { state.idx = Number(assetBtn.dataset.assetIdx); renderAll(); return; }

      const plateBtn = e.target.closest("[data-plate-mode]");
      if (plateBtn) { state.plateMode = plateBtn.dataset.plateMode; renderAll(); return; }

      const band = e.target.closest("[data-color-idx]");
      if (band) {
        const c = PALETTE[Number(band.dataset.colorIdx)];
        copyText(c.hex + " / rgb(" + hexToRgb(c.hex) + ") / var(" + c.token + ")", c.hex).then(ok => {
          if (!ok) return;
          band.classList.add("is-copied");
          const fb = band.querySelector(".color-band-feedback");
          fb.textContent = "COPIED";
          setTimeout(() => { band.classList.remove("is-copied"); fb.textContent = "COPY"; }, 1200);
        });
        return;
      }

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
      if (inkOpt) { state.ink = inkOpt.dataset.ink; renderAll(); return; }
    });

    $("#heroLogoFrame").addEventListener("click", () => openLightbox(0));
    $("#plateLogoStage").addEventListener("click", () => openLightbox(state.idx));
    $("#heroPrintBtn").addEventListener("click", () => window.print());
    $("#btnOpenToolbox").addEventListener("click", () => setDrawer(!state.drawerOpen));
    $("#btnCloseToolbox").addEventListener("click", () => setDrawer(false));
    $("#drawerBackdrop").addEventListener("click", () => setDrawer(false));
    $("#btnGuides").addEventListener("click", () => { state.guides = !state.guides; renderAll(); });
    $("#btnLightbox").addEventListener("click", () => { setDrawer(false); openLightbox(state.idx); });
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
      if (e.key === "ArrowRight") { state.idx = (state.idx + 1) % ITEMS.length; renderAll(); }
      else if (e.key === "ArrowLeft") { state.idx = (state.idx - 1 + ITEMS.length) % ITEMS.length; renderAll(); }
      else if (k === "b") { state.bg = cycleBg(state.bg); renderAll(); }
      else if (k === "i") { state.ink = cycleInk(state.ink); renderAll(); }
      else if (k === "g") { state.guides = !state.guides; renderAll(); }
      else if (k === "f") { openLightbox(state.idx); }
      else if (k === "t") { setDrawer(!state.drawerOpen); }
      else if (k === "p") { e.preventDefault(); window.print(); }
    });

    renderAll();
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
${readFileSync(new URL('../LICENSE.txt', import.meta.url), 'utf8')}
-->
`;
}

export async function present(marks, {title, format, mode, mono = false, motion = false}) {
  if (!marks.length || marks.length > 24) throw Error('Use 1–24 marks per presentation');
  const {w, h} = layout(marks), art = [];
  for (const m of marks) art.push(await render(m, ...(format === 'png' ? [w * 0.80, h * 0.66] : [1480, 680])));
  if (format === 'png') return sheet(marks, art, mono);
  if (format === 'pdf') return pdf(marks, art, title);

  if (mode === 'gallery') {
    const items = buildItemsPayload(marks, art, null);
    return renderGalleryHtml(title, items, motion);
  }
  const report = await audit(marks, marks.every(x => label(x) === '宽标') ? [80, 120, 240] : undefined);
  const items = buildItemsPayload(marks, art, report);
  if (mode === 'guide') {
    return renderGuideHtml(title, items);
  }
  const similarities = report.comparisons
    .filter(c => c.iouPct >= 85)
    .map(c => `${id(c.left)} / ${id(c.right)} (${c.iouPct}%)`);
  return renderBoardHtml(title, items, similarities, mono);
}
