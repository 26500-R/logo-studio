// Shared Gallery Monograph (方向 01 · 美术馆画册) design system — zero external dependencies.

export const esc = s => String(s ?? '')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
  .replaceAll('>', '&gt;')
  .replaceAll('"', '&quot;')
  .replaceAll("'", '&#39;');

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

button:focus-visible, a:focus-visible, input:focus-visible {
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
  background: rgba(245, 243, 238, 0.95);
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

.hero-lead-row {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 24px;
  flex-wrap: wrap;
}

.hero-lead {
  margin: 0;
  font-size: clamp(15px, 1.3vw, 18px);
  font-weight: 400;
  letter-spacing: -0.01em;
  max-width: 60ch;
}

.hero-caption-note {
  font-size: 12px;
  color: var(--muted);
}

[data-bg="dark"] .hero-caption-note { color: var(--darkroom-muted); }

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

.compare-select-pills {
  display: none;
  align-items: center;
  gap: 12px;
  font-size: 12px;
  color: var(--muted);
}

.compare-select-pills.is-visible { display: flex; }

.compare-chip {
  font-family: var(--font-mono);
  font-size: 11px;
  opacity: 0.5;
  transition: opacity 160ms var(--ease);
}

.compare-chip.is-selected {
  opacity: 1;
  text-decoration: underline;
  text-underline-offset: 4px;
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

.color-band:hover { filter: brightness(0.96); }

.color-band-inner {
  width: 100%;
  max-width: var(--max-w);
  margin: 0 auto;
  padding-inline: var(--gutter);
  display: grid;
  grid-template-columns: 1.4fr 1fr 1fr auto;
  align-items: baseline;
  gap: 20px;
}

.color-band-name { font-size: clamp(15px, 1.4vw, 19px); font-weight: 500; letter-spacing: -0.01em; }
.color-band-spec { font-family: var(--font-mono); font-size: 12px; opacity: 0.85; }
.color-band-feedback { font-family: var(--font-mono); font-size: 11px; letter-spacing: 0.06em; text-transform: uppercase; opacity: 0.72; }
.color-band.is-copied .color-band-feedback { opacity: 1; font-weight: 600; }

/* ── Applications & Clear Space Spread ── */
.apps-section {
  padding-block: clamp(56px, 8vw, 112px);
  border-bottom: 1px solid var(--hairline);
}

.apps-intro {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: clamp(24px, 4vw, 64px);
  margin-bottom: clamp(36px, 5vw, 64px);
  align-items: end;
}

.apps-intro h2 {
  margin: 0;
  font-family: var(--font-display);
  font-size: clamp(24px, 2.4vw, 32px);
  font-weight: 500;
  letter-spacing: -0.02em;
}

.apps-intro p { margin: 0; color: var(--muted); max-width: 48ch; }

.apps-spread {
  display: grid;
  grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
  gap: clamp(28px, 4.5vw, 64px);
  align-items: start;
}

.vinyl-plate {
  background: var(--darkroom);
  color: var(--darkroom-ink);
  aspect-ratio: 4 / 4.2;
  padding: clamp(24px, 3.5vw, 44px);
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.vinyl-meta-top {
  display: flex;
  justify-content: space-between;
  font-family: var(--font-mono);
  font-size: 11px;
  color: var(--darkroom-muted);
  letter-spacing: 0.06em;
}

.vinyl-center {
  display: flex;
  align-items: center;
  justify-content: center;
  flex: 1;
  padding: 24px 0;
}

.vinyl-center img { max-width: min(76%, 320px); max-height: 220px; width: auto; height: auto; object-fit: contain; }

.vinyl-meta-bottom {
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  border-top: 1px solid var(--darkroom-hairline);
  padding-top: 16px;
  font-size: 12px;
  color: var(--darkroom-muted);
}

.apps-right-stack {
  display: flex;
  flex-direction: column;
  gap: clamp(24px, 3.5vw, 40px);
}

.specimen-block { border-top: 1px solid var(--hairline); padding-top: 16px; }
.specimen-label { display: flex; justify-content: space-between; font-size: 12px; color: var(--muted); margin-bottom: 14px; }

.mock-webnav {
  background: var(--white);
  border: 1px solid var(--hairline);
  padding: 14px 20px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.mock-webnav-logo { height: 26px; max-width: 120px; display: flex; align-items: center; }
.mock-webnav-logo img { max-height: 100%; max-width: 100%; width: auto; height: auto; object-fit: contain; }
.mock-webnav-links { display: flex; gap: 20px; font-size: 12px; color: var(--muted); }

.mock-devices-row { display: flex; align-items: center; gap: clamp(20px, 3.5vw, 40px); }
.app-icon-tile {
  width: 64px;
  height: 64px;
  border-radius: 15px;
  background: var(--darkroom);
  display: grid;
  place-items: center;
  padding: 12px;
  flex-shrink: 0;
}
.app-icon-tile img { max-width: 100%; max-height: 100%; object-fit: contain; }

.cotton-card {
  flex: 1;
  background: #FAF9F5;
  border: 1px solid var(--hairline);
  padding: 18px 22px;
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  min-height: 92px;
}

.cotton-card-info { font-size: 11px; line-height: 1.5; color: var(--muted); }
.cotton-card-logo { height: 28px; max-width: 90px; display: flex; align-items: center; justify-content: flex-end; }
.cotton-card-logo img { max-height: 100%; max-width: 100%; object-fit: contain; }

.clearspace-diagram { display: flex; align-items: center; justify-content: space-between; gap: 24px; padding: 16px 0 8px; flex-wrap: wrap; }
.clearspace-box {
  position: relative;
  padding: 22px 28px;
  border: 1px dashed var(--hairline-strong);
  display: inline-flex;
  align-items: center;
  justify-content: center;
}
.clearspace-box::before {
  content: "1/4 MIN";
  position: absolute;
  top: 4px;
  left: 8px;
  font-family: var(--font-mono);
  font-size: 10px;
  color: var(--muted);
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
.kbd-row { display: flex; justify-content: space-between; }
.kbd-key { font-family: var(--font-mono); color: var(--ink); }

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
  .apps-intro,
  .apps-spread,
  .colophon-grid {
    grid-template-columns: 1fr;
  }
  .color-band-inner { grid-template-columns: 1fr 1fr; gap: 8px 16px; }
  .compare-wall, .compare-wall.is-three,
  .overview-wall, .overview-wall.is-three { grid-template-columns: 1fr; }
}

@media (max-width: 520px) {
  .topbar { height: 44px; }
  .nav-links a.nav-link { display: none; }
  .hero-wall { min-height: auto; padding-top: 20px; padding-bottom: 24px; gap: 28px; }
  .hero-stage { padding-block: 8px; min-height: 180px; }
  .hero-logo-frame { height: clamp(140px, 28vh, 210px); padding: 4px 0; }
  .color-band-inner { grid-template-columns: 1fr; }
  .mock-webnav-links { display: none; }
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { transition-duration: 0.01ms !important; scroll-behavior: auto !important; }
}

@media print {
  @page { margin: 14mm 16mm; }
  html, body { background: #FFFFFF !important; color: #111110 !important; }
  .topbar, .catalogue-bar, .drawer-backdrop, .studio-drawer, .lightbox, .toast, .delivery-actions, .no-print { display: none !important; }
  .hero-wall { min-height: auto; padding-block: 12mm; background: #FFFFFF !important; color: #111110 !important; }
  .spread-section, .chromatic-section, .apps-section, .colophon-section { padding-block: 10mm; break-inside: avoid; }
  .darkroom-plate, .vinyl-plate, .color-band, .app-icon-tile { print-color-adjust: exact; -webkit-print-color-adjust: exact; }
}
`;

export function renderTopbar({ brand, links = [], hasToolbox = true }) {
  const nav = links.map(l => `<a href="${esc(l.href)}" class="nav-link">${esc(l.label)}</a>`).join('');
  const toolBtn = hasToolbox
    ? `<button type="button" class="nav-link" id="btnOpenToolbox" aria-expanded="false" aria-controls="studioDrawer">${ICONS.sliders}<span>工具</span></button>`
    : '';
  return `<header class="topbar"><div class="wrap topbar-inner"><a href="#top" class="brand-mark-text">${esc(brand)}</a><nav class="nav-links" aria-label="画册导航">${nav}${toolBtn}</nav></div></header>`;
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
      <div class="drawer-group-label">标志色彩模式 (I)</div>
      <div class="drawer-options" id="inkControls">
        <button type="button" class="drawer-opt" data-ink="original" aria-pressed="true">原色</button>
        <button type="button" class="drawer-opt" data-ink="black" aria-pressed="false">纯黑</button>
        <button type="button" class="drawer-opt" data-ink="white" aria-pressed="false">反白</button>
      </div>
    </div>` : '';
  const guidesBtn = hasGuides ? `<button type="button" class="drawer-opt" id="btnGuides" aria-pressed="false">安全参考线 (G)</button>` : '';
  const cssBtn = hasCssDownload ? `<button type="button" class="drawer-opt" id="btnDownloadCss">下载 colors.css</button>` : '';
  const kbdRows = shortcuts.map(([label, key]) => `<div class="kbd-row"><span>${esc(label)}</span><span class="kbd-key">${esc(key)}</span></div>`).join('');

  return `<div class="drawer-backdrop" id="drawerBackdrop"></div>
<aside class="studio-drawer" id="studioDrawer" aria-hidden="true" aria-label="工作室辅助工具">
  <div>
    <div class="drawer-head">
      <span class="drawer-title">工作室工具箱</span>
      <button type="button" class="text-action" id="btnCloseToolbox">关闭</button>
    </div>
    <div class="drawer-group">
      <div class="drawer-group-label">展墙画布底色 (B)</div>
      <div class="drawer-options" id="bgControls">
        <button type="button" class="drawer-opt" data-bg="light" aria-pressed="true">美术纸白</button>
        <button type="button" class="drawer-opt" data-bg="dark" aria-pressed="false">暗房墨黑</button>
        <button type="button" class="drawer-opt" data-bg="gray" aria-pressed="false">中性灰</button>
      </div>
    </div>
    ${inkBlock}
    <div class="drawer-group">
      <div class="drawer-group-label">视图与输出</div>
      <div class="drawer-options">
        ${guidesBtn}
        <button type="button" class="drawer-opt" id="btnLightbox">全屏灯箱 (F)</button>
        <button type="button" class="drawer-opt" id="btnPrint">打印 / PDF (P)</button>
        ${cssBtn}
      </div>
    </div>
    <div class="drawer-group">
      <div class="drawer-group-label">${esc(specsTitle)}</div>
      <div class="spec-list" id="drawerSpecList"></div>
    </div>
  </div>
  <div>
    <div class="drawer-group-label">键盘快捷键</div>
    <div class="kbd-grid">${kbdRows}</div>
  </div>
</aside>`;
}

export function renderLightbox({ hasInk = true } = {}) {
  const inkBtn = hasInk ? `<button type="button" class="text-action" id="lbInkBtn">切换墨色</button>` : '';
  return `<div class="lightbox" id="lightbox" data-bg="dark" aria-hidden="true" role="dialog" aria-label="全屏灯箱">
  <div class="lb-bar">
    <span id="lbTitle"></span>
    <div class="lb-actions">
      <button type="button" class="text-action" id="lbBgBtn">切换底色</button>
      ${inkBtn}
      <button type="button" class="text-action" id="lbZoomOut">缩小</button>
      <span class="mono" id="lbZoomVal">100%</span>
      <button type="button" class="text-action" id="lbZoomIn">放大</button>
      <button type="button" class="text-action" id="lbClose">关闭 (Esc)</button>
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
  const $ = sel => document.querySelector(sel);
  const $$ = sel => [...document.querySelectorAll(sel)];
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
        document.execCommand("copy");
        ta.remove();
      }
      showToast("已复制 " + label);
      return true;
    } catch {
      showToast("复制失败");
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
        if (!blob) return showToast("PNG 导出失败");
        triggerDownload(blob, filename, "已导出 " + w + "×" + h + " PNG");
      }, "image/png");
    };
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
