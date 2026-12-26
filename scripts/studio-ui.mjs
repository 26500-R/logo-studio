// Shared Gallery Monograph (方向 01 · 美术馆画册) design system — zero external dependencies.

import {languageButton} from './i18n.mjs';

export const esc = s => String(s ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

// Proposal identity comes from the source. Package order only identifies files.
export const proposalId = name => /^(\d{2,}[a-z]*)-/.exec(name)?.[1];

export function artworkLabels(brand, records, asset = '资产') {
  const labels = records.map(record => {
    const id = proposalId(record.source ?? record.name);
    const prefix = brand + ' / ';
    const title = record.title.startsWith(prefix) ? record.title.slice(prefix.length) : record.title;
    return id && !title.startsWith(id + ' ') ? id + ' ' + title : title;
  });
  const seen = new Set(), duplicates = new Set();
  for (const label of labels) {
    if (seen.has(label)) duplicates.add(label);
    seen.add(label);
  }
  return labels.map((label, i) => duplicates.has(label)
    ? label + ' · ' + asset + ' ' + (records[i].number ?? String(i+1).padStart(2, '0')) : label);
}

export const ICONS = {
  sliders: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="2" y1="4" x2="14" y2="4"/><circle cx="5.5" cy="4" r="1.5" fill="var(--paper)"/><line x1="2" y1="8" x2="14" y2="8"/><circle cx="10.5" cy="8" r="1.5" fill="var(--paper)"/><line x1="2" y1="12" x2="14" y2="12"/><circle cx="6.5" cy="12" r="1.5" fill="var(--paper)"/></svg>`,
  close: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><line x1="3" y1="3" x2="13" y2="13"/><line x1="13" y1="3" x2="3" y2="13"/></svg>`,
  zoom: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" aria-hidden="true"><circle cx="7" cy="7" r="4.5"/><line x1="10.5" y1="10.5" x2="14" y2="14"/></svg>`,
  print: `<svg width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="4 6 4 2 12 2 12 6"/><rect x="2" y="6" width="12" height="6"/><rect x="4" y="10" width="8" height="4" fill="var(--paper)"/></svg>`
};

export const TOKENS_CSS = `
:root {
  --paper: #F5F3EE;
  --paper-alt: #ECE9E1;
  --white: #FFFFFF;
  --ink: #111110;
  --muted: #6E6B64;
  --hairline: rgba(17, 17, 16, 0.09);
  --hairline-strong: rgba(17, 17, 16, 0.22);
  --darkroom: #0E0E0D;
  --darkroom-ink: #F5F3EE;
  --darkroom-muted: rgba(245, 243, 238, 0.58);
  --darkroom-hairline: rgba(245, 243, 238, 0.14);
  --neutral-stage: #D8D7D2;
  --warn-ink: #9A3F16;

  --font-sans: -apple-system, BlinkMacSystemFont, "SF Pro Text", "PingFang SC", "Hiragino Sans GB", "Microsoft YaHei UI", "Microsoft YaHei", "Noto Sans CJK SC", "Segoe UI", system-ui, sans-serif;
  --font-display: -apple-system, BlinkMacSystemFont, "SF Pro Display", "PingFang SC", "Microsoft YaHei UI", system-ui, sans-serif;
  --font-mono: "SF Mono", ui-monospace, "Cascadia Mono", "Consolas", "Liberation Mono", monospace;

  --ease: cubic-bezier(0.22, 1, 0.36, 1);
  --gutter: clamp(20px, 4.5vw, 64px);
  --max-w: 1440px;
}

*, *::before, *::after { box-sizing: border-box; }

html {
  scroll-behavior: smooth;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  background: var(--paper);
  color: var(--ink);
}

body {
  margin: 0;
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.65;
  background: var(--paper);
  color: var(--ink);
  overflow-x: hidden;
  font-variant-numeric: tabular-nums;
}

button, a {
  font: inherit;
  color: inherit;
  text-decoration: none;
}

button {
  background: none;
  border: 0;
  padding: 0;
  cursor: pointer;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { animation:none!important; transition:none!important; scroll-behavior:auto!important }
}
[hidden] {display:none!important}
button:focus-visible, a:focus-visible, input:focus-visible, select:focus-visible, [role=button]:focus-visible {
  outline: 1.5px solid currentColor;
  outline-offset: 3px;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}

.wrap {
  width: 100%;
  max-width: var(--max-w);
  margin: 0 auto;
  padding-inline: var(--gutter);
}
`;

export const STUDIO_CSS = TOKENS_CSS + `
/* ── Top Bar: Ultra-light single breathing row (<= 56px) ── */
.topbar {
  position: sticky;
  top: 0;
  z-index: 40;
  height: 48px;
  background: var(--paper);
  border-bottom: 1px solid var(--hairline);
}

.topbar-inner {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.brand-mark-text {
  font-family: var(--font-display);
  font-size: 13px;
  font-weight: 600;
  letter-spacing: 0.14em;
  text-transform: uppercase;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.nav-links {
  display: flex;
  align-items: center;
  gap: clamp(14px, 2.5vw, 32px);
  flex-shrink: 0;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  font-size: 13px;
  color: var(--muted);
  letter-spacing: 0.02em;
  transition: color 160ms var(--ease);
  white-space: nowrap;
}

.nav-link:hover, .nav-link[aria-expanded="true"], .nav-link.is-active {
  color: var(--ink);
}

/* ── Hero Exhibition Wall ── */
.hero-wall {
  min-height: calc(100svh - 48px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-top: clamp(16px, 3vh, 36px);
  padding-bottom: clamp(20px, 3.2vh, 36px);
  border-bottom: 1px solid var(--hairline);
  transition: background-color 220ms var(--ease), color 220ms var(--ease);
}

.hero-wall[data-bg="light"], .lightbox[data-bg="light"], .darkroom-plate[data-bg="light"] { background: var(--paper); color: var(--ink); }
.hero-wall[data-bg="white"], .lightbox[data-bg="white"], .darkroom-plate[data-bg="white"] { background: var(--white); color: var(--ink); }
.hero-wall[data-bg="dark"], .lightbox[data-bg="dark"], .darkroom-plate[data-bg="dark"] { background: var(--darkroom); color: var(--darkroom-ink); border-bottom-color: var(--darkroom-hairline); }
.hero-wall[data-bg="gray"], .lightbox[data-bg="gray"], .darkroom-plate[data-bg="gray"] { background: var(--neutral-stage); color: var(--ink); }

.hero-stage {
  position: relative;
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: flex-start;
  padding-top: clamp(16px, 4.5vh, 48px);
  padding-bottom: clamp(24px, 5vh, 56px);
  min-height: clamp(220px, 42vh, 400px);
}

.hero-logo-frame {
  position: relative;
  width: min(100%, 880px);
  height: clamp(170px, 34vh, 310px);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: zoom-in;
  padding: clamp(8px, 1.5vw, 20px);
}

.hero-logo-frame.is-compact-ratio {
  width: min(100%, 360px);
}

.hero-logo-frame img,
.hero-logo-frame svg {
  max-width: 100%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
  transition: transform 280ms var(--ease);
}

.hero-logo-frame:hover img,
.hero-logo-frame:hover svg {
  transform: scale(1.015);
}

/* Guides overlay */
.guides-layer {
  position: absolute;
  inset: 0;
  pointer-events: none;
  opacity: 0;
  transition: opacity 200ms var(--ease);
}

.show-guides .guides-layer { opacity: 1; }

.guides-layer::before {
  content: "";
  position: absolute;
  inset: 8% 4%;
  border: 1px dashed rgba(17, 17, 16, 0.24);
}

.guides-layer::after {
  content: "";
  position: absolute;
  left: 50%;
  top: 0;
  bottom: 0;
  width: 1px;
  background: rgba(17, 17, 16, 0.14);
}

.guides-h {
  position: absolute;
  top: 50%;
  left: 0;
  right: 0;
  height: 1px;
  background: rgba(17, 17, 16, 0.14);
}

[data-bg="dark"] .guides-layer::before { border-color: rgba(245, 243, 238, 0.26); }
[data-bg="dark"] .guides-layer::after,
[data-bg="dark"] .guides-h { background: rgba(245, 243, 238, 0.16); }

/* Compare Wall & Overview Grid */
.compare-wall,
.overview-wall {
  width: 100%;
  display: none;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: clamp(20px, 3vw, 48px);
  padding-top: clamp(8px, 2vh, 24px);
}

.compare-wall.is-three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.overview-wall.is-three { grid-template-columns: repeat(3, minmax(0, 1fr)); }
.compare-wall.is-active,
.overview-wall.is-active { display: grid; }

.compare-plate {
  position: relative;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding-bottom: 18px;
  border-bottom: 1px solid var(--hairline);
}

[data-bg="dark"] .compare-plate { border-bottom-color: var(--darkroom-hairline); }

.compare-plate-stage {
  height: clamp(150px, 25vh, 240px);
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 18px 12px;
  cursor: zoom-in;
}

.compare-plate-stage img,
.compare-plate-stage svg {
  max-width: 88%;
  max-height: 100%;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
}

.compare-plate-meta {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  font-size: 13px;
}

.compare-plate-title { font-weight: 500; }
.compare-plate-sub { font-size: 12px; color: var(--muted); }
[data-bg="dark"] .compare-plate-sub { color: var(--darkroom-muted); }

/* Hero Editorial Footer & Index Switcher */
.hero-foot {
  display: flex;
  flex-direction: column;
  gap: 18px;
}

.hero-caption-note {overflow-wrap:anywhere}
#workDescription {font-size:14px;line-height:1.65;overflow-wrap:anywhere;white-space:pre-line}

.catalogue-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--hairline);
  flex-wrap: wrap;
}

[data-bg="dark"] .catalogue-bar { border-top-color: var(--darkroom-hairline); }

.catalogue-list {
  display: flex;
  align-items: center;
  gap: clamp(14px, 2.2vw, 28px);
  flex-wrap: wrap;
}

.cat-item {
  position: relative;
  display: inline-flex;
  align-items: baseline;
  gap: 7px;
  font-size: 13px;
  color: var(--muted);
  padding-bottom: 4px;
  transition: color 160ms var(--ease);
}

[data-bg="dark"] .cat-item { color: var(--darkroom-muted); }
.cat-item:hover { color: inherit; }
.cat-item.is-active { color: inherit; font-weight: 500; }
.cat-item.is-active::after {
  content: "";
  position: absolute;
  left: 0;
  right: 0;
  bottom: 0;
  height: 1px;
  background: currentColor;
}

.cat-num {
  font-family: var(--font-mono);
  font-size: 11px;
  opacity: 0.72;
}

.compare-controls {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
}

/* ── Editorial Spread (60% Darkroom Plate / 40% Story & Lockups) ── */
.spread-section {
  padding-block: clamp(48px, 8vw, 108px);
  border-bottom: 1px solid var(--hairline);
}

.spread-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, 1fr);
  gap: clamp(32px, 5vw, 76px);
  align-items: stretch;
}

.darkroom-plate {
  position: relative;
  background: var(--darkroom);
  color: var(--darkroom-ink);
  min-height: clamp(320px, 40vw, 520px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  padding: clamp(24px, 3vw, 40px);
}

.darkroom-plate[data-bg="light"] {
  background: var(--white);
  color: var(--ink);
  border: 1px solid var(--hairline);
}

.darkroom-plate[data-bg="light"] .darkroom-plate-head,
.darkroom-plate[data-bg="light"] .darkroom-plate-foot {
  color: var(--muted);
  border-top-color: var(--hairline);
}

.darkroom-plate-head {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 11px;
  letter-spacing: 0.08em;
  text-transform: uppercase;
  color: var(--darkroom-muted);
}

.darkroom-plate-stage {
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: clamp(24px, 4vw, 56px) clamp(12px, 2vw, 32px);
  cursor: zoom-in;
}

.darkroom-plate-stage img,
.darkroom-plate-stage svg {
  max-width: 86%;
  max-height: 240px;
  width: auto;
  height: auto;
  object-fit: contain;
  display: block;
}

.darkroom-plate-foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  gap: 16px;
  font-size: 12px;
  color: var(--darkroom-muted);
  border-top: 1px solid var(--darkroom-hairline);
  padding-top: 14px;
}

.editorial-col {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 28px;
}

.kicker {
  font-size: 11px;
  letter-spacing: 0.12em;
  text-transform: uppercase;
  color: var(--muted);
  margin-bottom: 10px;
}

.editorial-title {
  margin: 0 0 16px;
  font-family: var(--font-display);
  font-size: clamp(24px, 2.4vw, 34px);
  font-weight: 500;
  line-height: 1.22;
  letter-spacing: -0.025em;
}

.editorial-copy {
  margin: 0 0 14px;
  color: var(--muted);
  max-width: 48ch;
}

.lockup-index {
  border-top: 1px solid var(--hairline);
  padding-top: 16px;
  display: flex;
  flex-direction: column;
}

.lockup-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 16px;
  padding: 11px 0;
  border-bottom: 1px solid var(--hairline);
  text-align: left;
  color: var(--muted);
  transition: color 160ms var(--ease);
}

.lockup-row:hover, .lockup-row.is-active { color: var(--ink); }
.lockup-row.is-active .lockup-row-title { font-weight: 600; }
.lockup-row-left { display: flex; align-items: baseline; gap: 14px; }
.lockup-row-num { font-family: var(--font-mono); font-size: 11px; }
.lockup-row-sub { font-size: 12px; opacity: 0.72; }

/* ── Chromatic Immersion ── */
.chromatic-section {
  padding-top: clamp(48px, 8vw, 96px);
}

.chromatic-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: clamp(24px, 4vw, 44px);
  flex-wrap: wrap;
}

.chromatic-head h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(22px, 2.2vw, 30px);
  font-weight: 500;
  letter-spacing: -0.02em;
}

.chromatic-hint { font-size: 12px; color: var(--muted); }

.color-bands { display: flex; flex-direction: column; }

.color-band {
  width: 100%;
  min-height: clamp(96px, 12vw, 148px);
  display: flex;
  align-items: flex-end;
  padding: clamp(18px, 2.5vw, 32px) 0;
  transition: filter 180ms var(--ease);
  text-align: left;
}

.color-band button {text-align:left;font-family:var(--font-mono);min-height:42px;overflow-wrap:anywhere}
.color-band button:hover,button[aria-pressed=true].text-action {text-decoration:underline;text-underline-offset:5px}

.color-band-inner {
  width: 100%;
  max-width: var(--max-w);
  margin: 0 auto;
  padding-inline: var(--gutter);
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr;
  align-items: baseline;
  gap: 20px;
}

/* ── Applications & Clear Space Spread ── */
.apps-section {
  padding-block: clamp(56px, 8vw, 112px);
  border-bottom: 1px solid var(--hairline);
}

.clearspace-diagram { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 16px 0 8px; flex-wrap: wrap; }
.clearspace-box {
  position: relative;
  padding: 22px 28px;
  border: 1px dashed var(--hairline-strong);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}

.clearspace-box img { max-width: 120px; max-height: 54px; width: auto; height: auto; object-fit: contain; }

.optical-scale-row { display: flex; align-items: flex-end; gap: 18px; flex-wrap: wrap; }
.optical-sample { display: flex; flex-direction: column; align-items: center; gap: 6px; }
.optical-sample span { font-family: var(--font-mono); font-size: 10px; color: var(--muted); }

/* ── Colophon & Offline Asset Delivery ── */
.colophon-section { padding-block: clamp(48px, 7vw, 88px); }
.colophon-grid { display: grid; grid-template-columns: minmax(0, 1fr) minmax(0, 1.5fr); gap: clamp(32px, 5vw, 76px); align-items: start; }
.colophon-title { margin: 0 0 12px; font-family: var(--font-display); font-size: 20px; font-weight: 500; }
.colophon-note { margin: 0; color: var(--muted); font-size: 13px; max-width: 42ch; }

.delivery-table { border-top: 1px solid var(--hairline); }
.delivery-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 0;
  border-bottom: 1px solid var(--hairline);
  flex-wrap: wrap;
}
.delivery-label { font-size: 13px; font-weight: 500; }
.delivery-sub { font-size: 12px; color: var(--muted); margin-left: 10px; }
.delivery-actions { display: flex; align-items: center; gap: 14px; flex-wrap: wrap; }

.text-action {
  font-family: var(--font-mono);
  font-size: 12px;
  color: var(--muted);
  text-decoration: underline;
  text-underline-offset: 4px;
  text-decoration-color: transparent;
  transition: color 150ms var(--ease), text-decoration-color 150ms var(--ease);
}

.text-action:hover { color: inherit; text-decoration-color: currentColor; }

.colophon-foot {
  margin-top: clamp(36px, 5vw, 56px);
  padding-top: 20px;
  border-top: 1px solid var(--hairline);
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  font-size: 12px;
  color: var(--muted);
  flex-wrap: wrap;
  gap: 12px;
}

/* ── Studio Toolbox Drawer ── */
.drawer-backdrop {
  position: fixed;
  inset: 0;
  z-index: 60;
  background: rgba(17, 17, 16, 0.28);
  opacity: 0;
  pointer-events: none;
  transition: opacity 220ms var(--ease);
}
.drawer-backdrop.is-open { opacity: 1; pointer-events: auto; }

.studio-drawer {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  z-index: 70;
  width: min(380px, 100vw);
  background: var(--paper);
  color: var(--ink);
  border-left: 1px solid var(--hairline-strong);
  padding: 28px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  gap: 24px;
  overflow-y: auto;
  transform: translateX(100%);
  transition: transform 260ms var(--ease);
}
.studio-drawer.is-open { transform: translateX(0); }

.drawer-head { display: flex; align-items: baseline; justify-content: space-between; padding-bottom: 16px; border-bottom: 1px solid var(--hairline); }
.drawer-title { font-size: 13px; font-weight: 600; letter-spacing: 0.08em; text-transform: uppercase; }
.drawer-group { padding: 16px 0; border-bottom: 1px solid var(--hairline); }
.drawer-group-label { font-size: 11px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--muted); margin-bottom: 10px; }
.drawer-options { display: flex; gap: 14px; flex-wrap: wrap; }

.drawer-opt {
  font-size: 13px;
  color: var(--muted);
  padding-bottom: 3px;
  border-bottom: 1px solid transparent;
  transition: color 150ms var(--ease), border-color 150ms var(--ease);
}
.drawer-opt:hover { color: var(--ink); }
.drawer-opt[aria-pressed="true"] { color: var(--ink); font-weight: 500; border-bottom-color: var(--ink); }

.spec-list { display: grid; gap: 6px; font-size: 12px; }
.spec-item { display: flex; justify-content: space-between; gap: 12px; color: var(--muted); }
.spec-item strong { font-family: var(--font-mono); font-weight: 500; color: var(--ink); text-align: right; }

.kbd-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 6px 16px; font-size: 12px; color: var(--muted); }
.kbd-row { display: flex; justify-content: space-between; gap:6px; }
.kbd-key { white-space:nowrap; font-family: var(--font-mono); color: var(--ink); }

/* ── Fullscreen Lightbox ── */
.lightbox {
  position: fixed;
  inset: 0;
  z-index: 80;
  display: none;
  flex-direction: column;
  justify-content: space-between;
  padding: 24px var(--gutter);
  background: var(--paper);
  color: var(--ink);
}
.lightbox.is-open { display: flex; }
.lightbox[data-bg="dark"] { background: var(--darkroom); color: var(--darkroom-ink); }
.lightbox[data-bg="gray"] { background: var(--neutral-stage); color: var(--ink); }

.lb-bar { display: flex; justify-content: space-between; align-items: center; font-size: 13px; gap: 16px; flex-wrap: wrap; }
.lb-actions { display: flex; align-items: center; gap: 18px; flex-wrap: wrap; }
.lb-stage { flex: 1; display: flex; align-items: center; justify-content: center; overflow: hidden; padding: 24px; }
.lb-stage-inner { width: min(82vw, 760px); height: min(68vh, 520px); display: flex; align-items: center; justify-content: center; transition: transform 200ms var(--ease); }
.lb-stage-inner img, .lb-stage-inner svg { max-width: 100%; max-height: 100%; width: auto; height: auto; object-fit: contain; }

/* ── Toast Whisper ── */
.toast {
  position: fixed;
  left: 50%;
  bottom: 24px;
  transform: translateX(-50%) translateY(12px);
  z-index: 90;
  background: var(--ink);
  color: var(--paper);
  padding: 8px 16px;
  font-size: 12px;
  font-family: var(--font-mono);
  opacity: 0;
  pointer-events: none;
  transition: opacity 180ms var(--ease), transform 180ms var(--ease);
}
.toast.is-visible { opacity: 1; transform: translateX(-50%) translateY(0); }

/* ── Responsive ── */
@media (max-width: 900px) {
  .spread-grid,

  .colophon-grid {
    grid-template-columns: 1fr;
  }
  .color-band-inner { grid-template-columns: 1fr 1fr; gap: 8px 16px; }
  .compare-wall, .compare-wall.is-three,
  .overview-wall, .overview-wall.is-three { grid-template-columns: 1fr; }
}

@media (max-width: 680px) {
  .nav-links a.nav-link { display: none; }
  .topbar-inner,.nav-links {gap:10px}
}
@media (max-width: 520px) {
  .topbar { height: 44px; }
  .hero-wall { min-height: auto; padding-top: 20px; padding-bottom: 24px; gap: 28px; }
  .hero-stage { padding-block: 8px; min-height: 180px; }
  .hero-logo-frame { height: clamp(140px, 28vh, 210px); padding: 4px 0; }
  .color-band-inner { grid-template-columns: 1fr; }

}

/* Optical centre and touch targets */
@media screen {
  .hero-wall { min-height:min(86svh,900px); justify-content:center; gap:clamp(22px,4vh,54px); padding-block:5vh 4vh }
  .hero-stage { flex:none; min-height:0; padding-block:0; justify-content:center }
  .hero-logo-frame { height:clamp(250px,45vh,540px); width:min(86%,1040px); padding:0 }
  .hero-logo-frame.is-compact-ratio { width:min(90%,480px) }
  .hero-logo-frame img,.compare-plate-stage img,.lb-stage-inner img { width:100%; height:100%; object-fit:contain }
  .lb-stage-inner {width:min(88vw,1320px);height:min(70svh,820px);max-height:100%}
  .hero-foot { max-width:1190px }
  .compare-plate-stage {height:clamp(210px,34vh,410px)}
  .compare-wall .compare-plate-stage img {width:min(100%,clamp(210px,34vh,410px) - 36px);max-width:100%}
}
body:has(.lightbox.is-open) {overflow:hidden}
.hero-stage,.lb-stage {touch-action:pan-y pinch-zoom}
button.hero-logo-frame,button.gallery-stage,button.darkroom-plate-stage {color:inherit}
button.gallery-stage,button.darkroom-plate-stage {width:100%}
.cat-item,.lb-actions button {min-height:38px;align-items:center}
.cat-item:disabled {cursor:default}
.comparing .cat-item {min-width:72px;justify-content:center}
.comparing .cat-item:not(.is-active) {opacity:.55}
.compare-plate-stage {width:100%}
.compare-plate {text-align:left;color:inherit}

.cat-item img {width:42px;height:26px;object-fit:contain}
.catalogue-list,.compare-controls {max-width:100%;flex-wrap:wrap}
section {scroll-margin-top:52px}
.asset-tools {display:flex;flex-wrap:wrap;gap:12px 18px;align-items:center;font-size:13px}
.asset-tools select,.archive-button {font:inherit;color:inherit;background:transparent;border:1px solid currentColor;padding:9px 12px}
.asset-tools option {background:var(--paper);color:var(--ink)}
.archive-button {font-weight:600;cursor:pointer}
.asset-tools .archive-button {background:var(--ink);color:var(--paper);text-decoration:none}
[data-bg="dark"] .archive-button {background:var(--paper);color:var(--ink)}
.asset-tools a {text-decoration:underline;text-underline-offset:5px}
.lockup-row-title,.spec-item strong,.delivery-label,.hero-caption-note,.cat-item,.compare-plate-title {overflow-wrap:anywhere}

.clearspace-box img {max-width:none;max-height:none}
.clearspace-diagram {margin-top:22px}
@media(max-width:900px) {
 .hero-wall {min-height:auto;padding-block:36px 22px;gap:30px}
 .hero-logo-frame {width:100%;height:clamp(160px,24svh,260px)}
 .hero-logo-frame.is-compact-ratio {height:clamp(210px,32svh,320px)}
 .compare-wall,.compare-wall.is-three,.overview-wall,.overview-wall.is-three {grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}
 .compare-plate-stage {height:130px;padding:10px 0}
 .compare-wall .compare-plate-stage img {width:min(100%,130px)}


 .compare-plate {padding-bottom:8px}
 .compare-wall.is-three .compare-plate:last-child {grid-column:1/-1;width:calc(50% - 8px);justify-self:center}
 .nav-links a:is([href="#delivery"],[href="#colophon"],[href="#applications"]) {display:inline-flex}
 .catalogue-list {gap:4px 14px}
 .cat-item {white-space:normal;max-width:100%;text-align:left}
 .cat-item img {width:30px;height:22px;flex:none}
 .asset-tools {width:100%;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:12px;align-items:center}
 .asset-tools .archive-button {grid-column:1/-1;text-align:center}
 .asset-tools #variant {grid-column:1;grid-row:2}
 .asset-tools #heroSvgDl {grid-column:2;grid-row:2}
 .asset-tools #pngSize {grid-column:1}
 .asset-tools a:not(.archive-button) {border:1px solid var(--hairline-strong);text-decoration:none}
 .asset-tools select {min-width:0;width:100%;border-color:var(--hairline-strong)}
 .asset-tools a {text-align:center;min-height:40px;display:grid;place-items:center}
 .compare-controls {gap:12px}
 .lb-stage {min-height:0;padding:0}
 .lb-actions {gap:10px}
 .lb-bar {gap:6px}

 .brand-mark-text {max-width:34vw;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
}
@media(max-width:420px){
  #btnOpenToolbox {min-width:30px;min-height:36px;justify-content:center}
  #btnOpenToolbox span {display:none}
  .nav-links {gap:8px}
  .kbd-grid {grid-template-columns:1fr}
}
@media print {
  @page { margin: 14mm 16mm; }
  html, body { background: #FFFFFF !important; color: #111110 !important; }
  .topbar, .catalogue-bar, .drawer-backdrop, .studio-drawer, .lightbox, .toast, .delivery-actions, .no-print { display: none !important; }
  .hero-wall { min-height: auto; padding-block: 12mm; background: #FFFFFF !important; color: #111110 !important; }
  .spread-section, .chromatic-section, .apps-section, .colophon-section { padding-block: 10mm; break-inside: avoid; }
  .darkroom-plate, .color-band { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
`;

export function renderTopbar({ brand, links = [], hasToolbox = true, translateBrand = false }) {
  const nav = links.map(l => `<a href="${esc(l.href)}" class="nav-link" data-i18n>${esc(l.label)}</a>`).join('');
  const toolBtn = hasToolbox
    ? `<button type="button" class="nav-link" id="btnOpenToolbox" data-i18n-attrs="aria-label" aria-label="工具" aria-expanded="false" aria-controls="studioDrawer">${ICONS.sliders}<span data-i18n>工具</span></button>`
    : '';
  return `<header class="topbar"><div class="wrap topbar-inner"><a href="#top" class="brand-mark-text"${translateBrand ? ' data-i18n' : ''}>${esc(brand)}</a><nav class="nav-links" data-i18n-attrs="aria-label" aria-label="画册导航">${nav}${toolBtn}${languageButton}</nav></div></header>`;
}

export function renderToolboxDrawer({
  hasInk = true,
  hasGuides = true,
  hasCssDownload = false,
  specsTitle = '当前参数',
  shortcuts = [
    ['画布底色', 'B'],
    ['全屏灯箱', 'F'],
    ['工具箱', 'T'],
    ['打印 / PDF', 'P']
  ]
} = {}) {
  const inkBlock = hasInk ? `
    <div class="drawer-group">
      <div class="drawer-group-label" data-i18n>标志颜色 (I)</div>
      <div class="drawer-options" id="inkControls">
        <button type="button" class="drawer-opt" data-ink="original" aria-pressed="true" data-i18n>原色</button>
        <button type="button" class="drawer-opt" data-ink="black" aria-pressed="false" data-i18n>纯黑</button>
        <button type="button" class="drawer-opt" data-ink="white" aria-pressed="false" data-i18n>反白</button>
      </div>
    </div>` : '';
  const guidesBtn = hasGuides ? `<button type="button" class="drawer-opt" id="btnGuides" aria-pressed="false" data-i18n>安全参考线 (G)</button>` : '';
  const cssBtn = hasCssDownload ? `<button type="button" class="drawer-opt" id="btnDownloadCss" data-i18n>下载 colors.css</button>` : '';
  const kbdRows = shortcuts.map(([label, key]) => `<div class="kbd-row"><span data-i18n>${esc(label)}</span><span class="kbd-key">${esc(key)}</span></div>`).join('');

  return `<div class="drawer-backdrop" id="drawerBackdrop"></div>
<aside class="studio-drawer" id="studioDrawer" aria-hidden="true" data-i18n-attrs="aria-label" aria-label="工具">
  <div>
    <div class="drawer-head">
      <span class="drawer-title" data-i18n>工具</span>
      <button type="button" class="text-action" id="btnCloseToolbox" data-i18n>关闭</button>
    </div>
    <div class="drawer-group">
      <div class="drawer-group-label" data-i18n>底色 (B)</div>
      <div class="drawer-options" id="bgControls">
        <button type="button" class="drawer-opt" data-bg="light" aria-pressed="true" data-i18n>浅色</button>
        <button type="button" class="drawer-opt" data-bg="dark" aria-pressed="false" data-i18n>深色</button>
        <button type="button" class="drawer-opt" data-bg="gray" aria-pressed="false" data-i18n>灰色</button>
      </div>
    </div>
    ${inkBlock}
    <div class="drawer-group">
      <div class="drawer-group-label" data-i18n>视图与输出</div>
      <div class="drawer-options">
        ${guidesBtn}
        <button type="button" class="drawer-opt" id="btnLightbox" data-i18n>全屏灯箱 (F)</button>
        <button type="button" class="drawer-opt" id="btnPrint" data-i18n>打印 / PDF (P)</button>
        ${cssBtn}
      </div>
    </div>
    <div class="drawer-group">
      <div class="drawer-group-label" data-i18n>${esc(specsTitle)}</div>
      <div class="spec-list" id="drawerSpecList"></div>
      <p id="workDescription" hidden></p>
    </div>
  </div>
  <div>
    <div class="drawer-group-label" data-i18n>键盘快捷键</div>
    <div class="kbd-grid">${kbdRows}</div>
  </div>
</aside>`;
}

export function renderLightbox({ hasInk = true } = {}) {
  const inkBtn = hasInk ? `<button type="button" class="text-action" id="lbInkBtn" data-i18n>切换墨色</button>` : '';
  return `<div class="lightbox" id="lightbox" data-bg="dark" aria-hidden="true" role="dialog" data-i18n-attrs="aria-label" aria-label="全屏灯箱">
  <div class="lb-bar">
    <span id="lbTitle"></span>
    <div class="lb-actions">
      <button type="button" class="text-action" id="lbFullscreen" data-i18n>全屏</button>
      <button type="button" class="text-action" id="lbBgBtn" data-i18n>切换底色</button>
      ${inkBtn}
      <button type="button" class="text-action" id="lbZoomOut" data-i18n>缩小</button>
      <span class="mono" id="lbZoomVal">100%</span>
      <button type="button" class="text-action" id="lbZoomIn" data-i18n>放大</button>
      <button type="button" class="text-action" id="lbClose" data-i18n>关闭 (Esc)</button>
    </div>
  </div>
  <div class="lb-stage">
    <div class="lb-stage-inner" id="lbStageInner"></div>
  </div>
  <div class="lb-bar">
    <span id="lbCaption" style="opacity:0.68;"></span>
    <span class="mono" style="opacity:0.68;">ESC</span>
  </div>
</div>
<div class="toast" id="toast" role="status" aria-live="polite"></div>`;
}

export const STUDIO_CLIENT_JS = `
  const {t, onChange} = window.logoLocale;
  const escHtml = ${esc};
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
  function showDescription(text) {
    const note = $("#workDescription");
    note.hidden = !text;
    note.textContent = text || "";
  }
  function preferredBg(item, ink) {
    return ink === "white" || (ink === "original" && (item.lightInk || item.tone)) ? "dark" : "light";
  }
  function stepLightbox(e, state, entries, field, refresh) {
    if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return false;
    e.preventDefault();
    state[field] = (state[field] + (e.key === "ArrowRight" ? 1 : -1) + entries.length) % entries.length;
    state.lbBg = preferredBg(entries[state[field]], state.lbInk);
    refresh?.();
    renderLightbox();
    return true;
  }
  const fullscreen = $("#lbFullscreen");
  fullscreen.hidden = !document.fullscreenEnabled;
  fullscreen.addEventListener("click", async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await $("#lightbox").requestFullscreen();
    } catch { showToast(t("浏览器未允许全屏")); }
  });
  function syncFullscreen() {
    fullscreen.textContent = t(document.fullscreenElement ? "退出全屏" : "全屏");
  }
  document.addEventListener("fullscreenchange", syncFullscreen);
  onChange(syncFullscreen);
  function closeFullscreen() {
    if (document.fullscreenElement === $("#lightbox")) document.exitFullscreen();
  }
  // Route horizontal swipes through the keyboard navigation path.
  function stepArtwork(key) {
    document.dispatchEvent(new KeyboardEvent("keydown", {key, bubbles:true}));
  }
  // Claim a horizontal drag during touchmove, before Chrome treats a fast
  // release as a fling and consumes the next tap. Never filter later clicks.
  for (const stage of $$(".hero-stage, .lb-stage")) {
    let start;
    stage.addEventListener("touchstart", e => {
      start = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    stage.addEventListener("touchmove", e => {
      if (!start || e.touches.length !== 1) { start = null; return; }
      const point = e.touches[0];
      const dx = Math.abs(point.clientX - start.clientX);
      const dy = Math.abs(point.clientY - start.clientY);
      if (dy > 8 && dy >= dx) start = null;
      else if (dx > Math.max(8, 1.6 * dy) && e.cancelable) e.preventDefault();
    }, {passive:false});
    stage.addEventListener("touchcancel", () => { start = null; }, {passive:true});
    stage.addEventListener("touchend", e => {
      const origin = start;
      start = null;
      const end = e.changedTouches[0];
      if (!origin || e.touches.length || end.identifier !== origin.identifier) return;
      const dx = end.clientX - origin.clientX;
      if (Math.abs(dx) > Math.max(50, 1.6 * Math.abs(end.clientY - origin.clientY)))
        stepArtwork(dx < 0 ? "ArrowRight" : "ArrowLeft");
    }, {passive:true});
  }
  document.addEventListener("keydown", e => {
    if ((e.key === "Enter" || e.key === " ") && e.target.matches?.('[role="button"]')) {
      e.preventDefault();
      e.target.click();
    }
  });
  function measureClearspace(img, view, src, title) {
    const scale = Math.min(175/view[2], 88/view[3]);
    const width = Math.max(1, Math.round(view[2] * scale));
    const height = Math.max(1, Math.round(view[3] * scale));
    img.style.width = width + "px";
    img.style.height = height + "px";
    img.parentElement.style.padding = Math.min(width, height) / 4 + "px";
    img.src = src;
    img.alt = title;
  }
  function renderPalette(colors) {
    const root = $("#colorBands");
    if (!root) return;
    for (const color of colors) {
      const rgb = color.rgba?.slice(0,3) || hexToRgb(color.hex).split(", ").map(Number);
      const [r,g,b] = rgb;
      const band = document.createElement("div");
      band.className = "color-band";
      band.style.background = color.hex;
      band.style.color = .2126*r + .7152*g + .0722*b > 152 ? "#111110" : "#F5F3EE";
      const row = document.createElement("div");
      row.className = "color-band-inner";
      for (const value of ["var("+color.token+")", color.hex, "rgb("+rgb.join(", ")+")"]) {
        const button = document.createElement("button");
        button.type = "button";
        button.textContent = value;
        const syncLabel = () => button.setAttribute("aria-label", t("复制 {0}", value));
        syncLabel();
        onChange(syncLabel);
        button.addEventListener("click", () => copyText(value, value));
        row.append(button);
      }
      band.append(row);
      root.append(band);
    }
  }

  let toastTimer = null;

  function showToast(msg) {
    const el = $("#toast");
    if (!el) return;
    el.textContent = msg;
    el.classList.add("is-visible");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("is-visible"), 1900);
  }

  function hexToRgb(hex) {
    const n = parseInt(hex.replace("#", ""), 16);
    return ((n >> 16) & 255) + ", " + ((n >> 8) & 255) + ", " + (n & 255);
  }

  async function copyText(text, label) {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(text);
      } else {
        const ta = document.createElement("textarea");
        ta.value = text;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        const copied = document.execCommand("copy");
        ta.remove();
        if (!copied) throw Error("Clipboard unavailable");
      }
      showToast(t("已复制 {0}", label));
      return true;
    } catch {
      showToast(t("复制失败"));
      return false;
    }
  }

  function triggerDownload(blob, filename, msg) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    if (msg) showToast(msg);
  }

  function downloadDataUriPng(dataUri, viewBox, edge, filename) {
    const [, , vw, vh] = viewBox;
    const scale = edge / Math.max(vw, vh);
    const w = Math.max(1, Math.round(vw * scale));
    const h = Math.max(1, Math.round(vh * scale));
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement("canvas");
      canvas.width = w;
      canvas.height = h;
      canvas.getContext("2d").drawImage(img, 0, 0, w, h);
      canvas.toBlob(blob => {
        if (!blob) return showToast(t("PNG 导出失败"));
        triggerDownload(blob, filename, t("已导出 {0}×{1} PNG", w, h));
      }, "image/png");
    };
    img.onerror = () => showToast(t("PNG 导出失败"));
    img.src = dataUri;
  }

  function cycleBg(current) {
    const order = ["light", "dark", "gray"];
    return order[(order.indexOf(current) + 1) % order.length];
  }

  function cycleInk(current) {
    const order = ["original", "black", "white"];
    return order[(order.indexOf(current) + 1) % order.length];
  }
`;
