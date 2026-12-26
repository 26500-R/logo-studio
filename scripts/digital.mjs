import {esc} from './studio-ui.mjs';

// All instances resolve against the selected entry. No cross-asset fallbacks.
export function digitalScenes(title, entries) {
  const brand = '<strong class="brand-name">'+esc(title)+'</strong>';
  const mark = (w,h=w) => `<img alt="" style="width:${w}px;height:${h}px">`;
  const icon = (size,round=false) => `<span class="app-tile${round?' round':''}" style="--size:${size}px">${mark(Math.floor(size*(round ? .64 : .76)))}</span>`;
  const status = `<div class="row status"><b>9:41</b>
    <svg width="59" height="14" viewBox="0 0 59 14" aria-hidden="true" fill="currentColor">
      <path d="M0 12V9H3V12ZM5 12V6H8V12ZM10 12V3H13V12ZM15 12V1H18V12Z"/>
      <path d="M22 5Q29 -1 36 5L34 7Q29 3 24 7ZM25 8Q29 5 33 8L31 10Q29 8 27 10ZM27 11Q29 9 31 11L29 13Z"/>
      <rect x="40" y="2" width="16" height="10" rx="2" stroke="currentColor" fill="none"/>
      <path d="M42 4H53V10H42ZM57 5H59V9H57Z"/>
    </svg></div>`;
  const systems = (group, names, hidden = false) => `<div class="systems" role="group" data-i18n-attrs="aria-label" aria-label="${group}"${hidden?' hidden':''}>
    ${names.map((name,i)=>`<button type="button" data-system="${name}" aria-pressed="${i===0}">${name}</button>`).join('')}
  </div>`;
  const chart = `<svg class="trend" viewBox="0 0 440 140" preserveAspectRatio="none" aria-hidden="true">
    <path d="M0 12H440M0 50H440M0 88H440M0 126H440" stroke="currentColor" opacity=".13" stroke-dasharray="3 4"/>
    <path d="M0 111Q25 116 49 96T99 95T150 80T215 71T277 52T336 44T399 30T440 12V140H0Z" fill="currentColor" opacity=".08"/>
    <path d="M0 111Q25 116 49 96T99 95T150 80T215 71T277 52T336 44T399 30T440 12" fill="none" stroke="currentColor" stroke-width="3"/>
  </svg>`;
  const overview = `<div class="insights"><div class="row"><b data-i18n>访问概览</b><small><span data-i18n>近 7 天</span> ⌄</small></div>
    <div class="figure">12,840 <small>↗ 18.6%</small></div>${chart}
    <div class="row"><small data-i18n>周一</small><small data-i18n>周三</small><small data-i18n>周五</small><small data-i18n>周日</small></div></div>`;
  const nav = `<div class="row site-head">${mark(100,30)}<span class="site-links"><span data-i18n>工作台</span><span data-i18n>项目</span><span data-i18n>团队</span></span><b>•••</b></div>`;
  const appBar = `<div class="row">${mark(96,32)}<span><span data-i18n>搜索</span>　☰</span></div>`;
  const icons = `<span class="utility">✳</span>${icon(40)}<span class="utility">✉</span><span class="utility">◷</span>`;
  const platform = (key, label) => `<button type="button" data-i18n data-scene="${key}" aria-controls="scene-${key}" aria-pressed="${key==='desktop'}">${label}</button>`;
  return `<div class="digital" id="digital" data-theme="light">
    <div class="scene-controls">
      <div class="scene-picker" role="group" data-i18n-attrs="aria-label" aria-label="使用场景">${platform('desktop','电脑')}${platform('mobile','手机')}${platform('social','互联网')}</div>
      <div class="theme-picker" role="group" data-i18n-attrs="aria-label" aria-label="界面外观"><button type="button" data-theme-choice="light" aria-pressed="true" data-i18n>浅色</button><button type="button" data-theme-choice="dark" aria-pressed="false" data-i18n>深色</button></div>
      ${systems("电脑系统",["macOS","Windows"])}
      ${systems("手机系统",["iOS","Android"],true)}
      <select id="sceneAsset" data-i18n-attrs="aria-label" aria-label="预览资产">${entries.map((e,i)=>`<option value="${i}">${esc(e.label)}</option>`).join('')}</select>
    </div>
    <div class="scene desktop" id="scene-desktop" data-os="macOS" role="region" data-i18n-attrs="aria-label" aria-label="电脑">
      <div class="window">
        <div class="chrome" role="group" data-i18n-attrs="aria-label" aria-label="浏览器标签"><span class="mac-dots" data-platform="macOS"></span><div>${mark(16)}${brand}　×</div>＋<span class="win-controls" data-platform="Windows" hidden>−　□　×</span></div>
        ${nav}
        <div class="workspace">
          <div class="rail">${mark(76,28)}<b>◫ <span data-i18n>概览</span></b><span>▱ <span data-i18n>文件</span></span><span>◷ <span data-i18n>动态</span></span><span>⚙ <span data-i18n>设置</span></span></div>
          ${overview}
        </div>
      </div>
      <div class="desktop-side">
        <div class="shortcut" role="group" data-i18n-attrs="aria-label" aria-label="桌面图标">${icon(54)}${brand}</div>
        <div class="sign-in">${mark(126,44)}<b data-i18n>登录工作区</b><span data-i18n>邮箱地址</span><strong data-i18n>继续</strong></div>
      </div>
      <div class="dock" data-platform="macOS" role="group" aria-label="Dock">${icons}</div>
      <div class="taskbar" data-platform="Windows" hidden role="group" data-i18n-attrs="aria-label" aria-label="任务栏"><span>⊞　<span data-i18n>搜索</span></span><div>${mark(24)} ${brand}</div><span>⌃　09:41</span></div>
    </div>
    <div class="scene phones" id="scene-mobile" data-os="iOS" role="region" data-i18n-attrs="aria-label" aria-label="手机" hidden>
      <div class="phone-stack">
        <div class="home">${status}<div class="row launcher"><div>${icon(68)}${brand}</div></div>
          <div class="notice" role="group" data-i18n-attrs="aria-label" aria-label="通知">${icon(36)}<div>${brand}<div data-i18n>本周数据已更新</div></div><small data-i18n>现在</small></div>
        </div>
        <div class="launch" role="group" data-i18n-attrs="aria-label" aria-label="启动页">${mark(155,76)}<i></i></div>
      </div>
      <div class="phone">${status}${appBar}<h3 data-i18n>今天</h3>${overview}
        <div class="row activity"><b data-i18n>最近项目</b><small><span data-i18n>全部</span> ›</small></div>
        <div class="row"><span data-i18n>春季发布</span><small data-i18n>刚刚更新</small></div>
        <div class="row"><span data-i18n>视觉规范</span><small data-i18n>昨天</small></div>
        <div class="row bottom-nav"><b data-i18n>首页</b><span data-i18n>项目</span><span data-i18n>我的</span></div></div>
      <div class="phone web">${status}<div class="address">‹　 ${mark(16)} ${brand}　↻</div>${appBar}
        <div class="feature">${mark(148,66)}</div><h3 data-i18n>团队动态</h3><b data-i18n>春季版本上线</b><p data-i18n>工作台新增访问趋势和项目动态。</p><strong><span data-i18n>查看更新</span>　↗</strong>
      </div>
    </div>
    <div class="scene network" id="scene-social" role="region" data-i18n-attrs="aria-label" aria-label="互联网" hidden>
      <div class="profile"><div class="feature">${mark(238,94)}</div>
        <div class="identity"><div class="row">${icon(80,true)}<b class="pill" data-i18n>关注</b></div><h3>${brand}</h3>
        <div class="row"><b data-i18n>动态</b><span data-i18n>作品</span><span data-i18n>关于</span></div><hr>
        <div class="post">${icon(34,true)}${brand}<small><span data-i18n>今天</span> 09:41</small></div>
        <p data-i18n>分享最新的团队工作台。</p>
        <div class="share"><div class="feature">${mark(96,50)}</div><div>${brand}<br><span data-i18n>工作台更新日志</span></div></div></div>
      </div>
      <div class="discovery">
        <h3 data-i18n>应用商店</h3><div class="post">${icon(68)}<div>${brand}<br><small data-i18n>效率工具</small></div><b class="pill" data-i18n>获取</b></div>
        <hr><div class="search">⌕　${brand}</div>
        <div class="post">${mark(18)}${brand}</div><h3>${brand} · <span data-i18n>团队工作台</span></h3>
        <p data-i18n>浏览团队项目、访问趋势和最近更新。</p>
        <div class="row"><span data-i18n>登录</span><span data-i18n>产品更新</span><span data-i18n>帮助中心</span></div>
      </div>
    </div>
    <div class="clearspace-diagram"><span data-i18n>安全留白　¼ 短边</span><div class="clearspace-box"><img alt=""></div>
      <div class="optical-scale-row">${[48,32,24,16].map(s=>`<div class="optical-sample">${mark(s)}<span>${s} px</span></div>`).join('')}</div>
    </div>
  </div>`;
}
export const DIGITAL_CSS = `
.digital,.phone,.clearspace-diagram{scroll-margin-top:64px}
.digital{--surface:#fff;--sub:#f3f4f8;--fg:#191a23;--line:#16172916;--dim:#646679;--accent:#5741dd;--sky:linear-gradient(140deg,#b1c5f6,#d8d1fc 43%,#ffd2b3 78%,#ee916c)}
.digital[data-theme=dark]{--surface:#1d1e27;--sub:#282a36;--fg:#fafaff;--line:#ffffff22;--dim:#b7b9ca;--accent:#a99bff;--sky:linear-gradient(140deg,#101427,#3c366e 48%,#865576 80%,#b3745b)}
.scene-controls,.scene-controls [role=group],.digital .row,.post,.notice,.share,.chrome,.chrome div,.dock,.taskbar,.taskbar div,.address,.search{display:flex;align-items:center;gap:12px}
.scene-controls{flex-wrap:wrap;gap:16px 34px;border-bottom:1px solid var(--hairline);margin-bottom:20px}
.scene-controls button{font-size:14px;min-height:46px;color:var(--muted);border-bottom:2px solid transparent}
.scene-controls [aria-pressed=true]{border-color:currentColor;color:var(--ink);font-weight:600}
.scene-controls select{margin-left:auto;background:transparent;font:inherit;color:inherit;border:0;max-width:100%;height:42px}
.scene{display:grid;gap:clamp(22px,3vw,48px);padding:clamp(26px,4vw,64px);font-size:14px;background:var(--sub);color:var(--fg);line-height:1.5;overflow-wrap:anywhere}
.scene *{min-width:0}
.scene img{flex-shrink:0}
.shortcut,.home .row>div{max-width:100%}
.shortcut .brand-name,.home .brand-name{max-width:10ch}
.digital img{object-fit:contain;display:block;max-width:100%}
.digital .row,.taskbar{justify-content:space-between}
.scene small,.rail,.chrome,.scene p{color:var(--dim);font-size:13px}
.scene h3{font-size:23px;letter-spacing:-.04em;margin:16px 0}
.scene hr{border:0;border-top:1px solid var(--line);margin:20px 0}
.brand-name{overflow:hidden;white-space:nowrap;text-overflow:ellipsis;max-width:min(16ch,100%);display:inline-block;vertical-align:middle}
.app-tile,.utility{display:grid;place-items:center;flex:none;width:var(--size);height:var(--size);border-radius:24%;background:var(--surface);box-shadow:0 1px 4px #1112,inset 0 0 0 1px var(--line)}
.app-tile.round{border-radius:50%}
.utility{--size:40px;background:#4772dd;color:white;font-size:23px}
.utility:first-child{background:#e07846}.utility:last-child{background:#222334}
.desktop,.home{background:radial-gradient(ellipse 95% 110% at 8% 135%,#7150de 28%,#907bf1 46%,transparent 46.2%),radial-gradient(ellipse 78% 110% at 98% -28%,#7861e744 46%,transparent 46.2%),var(--sky)}
.desktop{grid-template-columns:minmax(0,2.5fr) minmax(238px,1fr);padding-bottom:0;align-items:center;row-gap:24px}
.window,.sign-in,.phone,.profile,.discovery,.launch,.home{background-color:var(--surface);border-radius:16px;overflow:hidden;box-shadow:0 18px 44px -14px #11132b38,0 1px 3px #1111}
.chrome{background:var(--sub);padding:10px 16px 0;font-size:12px}
.chrome div{white-space:nowrap;overflow:hidden;padding:8px 16px;background:var(--surface);border-radius:9px 9px 0 0}
.site-head{padding:16px 24px;border-bottom:1px solid var(--line)}
.site-links{display:flex;gap:1.5em;align-items:center}
.workspace{display:grid;grid-template-columns:22% 1fr}
.rail{padding:22px 12px;display:grid;gap:12px;align-content:start;background:var(--sub)}
.rail>*{padding:7px}.rail b{background:var(--surface);color:var(--accent);border-radius:7px}
.insights{padding:26px}
.figure{font:600 32px/1.3 var(--font-sans);margin:18px 0 12px;letter-spacing:-.03em}
.figure small,.network .discovery h3:last-of-type,.bottom-nav b,.web>strong{color:var(--accent)}
.trend{width:100%;height:132px;color:var(--accent)}
.desktop-side{display:grid;gap:22px}
.shortcut,.home .row>div{display:grid;justify-items:center;gap:5px;font-size:12px}
.shortcut{justify-self:end}
.sign-in{display:grid;padding:26px;gap:14px;text-align:center}
.sign-in img{margin:auto}
.sign-in span,.sign-in strong{padding:10px;border-radius:8px;background:var(--sub);color:var(--dim)}
.sign-in strong,.pill{background:var(--fg);color:var(--surface)}
.dock,.taskbar{grid-column:1/-1;background:color-mix(in srgb,var(--surface) 82%,transparent)}
.dock{padding:9px;justify-self:center;border-radius:18px}
.taskbar>span{flex:none;white-space:nowrap}
.taskbar{padding:10px 18px;margin-inline:calc(-1 * clamp(26px,4vw,64px));font-size:12px}
.phones{grid-template-columns:repeat(3,minmax(0,1fr));gap:26px;background:var(--sky)}
.phone-stack{display:grid;gap:20px}
.home,.phone{padding:18px 22px}
.status{font-size:12px;margin-bottom:20px}

.notice,.address,.search{border-radius:14px;background:var(--sub);padding:12px;margin:18px 0;font-size:13px}
.notice small,.post small:last-child,.post>.pill{margin-left:auto}
.notice small,.address{white-space:nowrap}.notice small{flex:none}
.launch{display:grid;place-items:center;position:relative;min-height:180px}
.launch i{position:absolute;bottom:14px;background:var(--fg);width:32%;height:4px;border-radius:4px}
.phone .insights{background:var(--sub);padding:15px;border-radius:12px}
.phone .trend{height:90px}
.phone .row:not(.status){margin:14px 0}
.phone .bottom-nav{border-top:1px solid var(--line);padding-top:18px}
.address{justify-content:center}
.feature{display:grid;place-items:center;padding:22px;min-height:180px;background:repeating-radial-gradient(ellipse 80% 170% at 120% 135%,transparent 0 20px,#8576dc33 21px 23px),var(--sky)}
.web .feature{border-radius:12px;min-height:224px}
.network{grid-template-columns:1.3fr 1fr}
.profile,.discovery{box-shadow:0 1px 4px #1111}
.identity,.discovery{padding:28px}
.identity{padding-top:0}.identity .round:first-child{border:3px solid var(--surface)}
.identity>.row:first-child{margin-top:-28px;align-items:end}
.pill{border-radius:32px;padding:7px 18px;flex:none}
.share{border:1px solid var(--line);border-radius:12px;overflow:hidden}
.share .feature{min-height:100px;padding:12px;width:38%}
.discovery hr{margin:36px 0}
.discovery .post{margin-block:24px}
.digital .clearspace-diagram{margin-top:40px}
@media(min-width:721px) and (max-width:880px){.network{grid-template-columns:1fr}.discovery .row{justify-content:flex-start;gap:24px}}
.darkroom-plate-head{flex-wrap:wrap;gap:10px;overflow-wrap:anywhere}
.darkroom-plate-head>div{flex-wrap:wrap}
.delivery-row,.delivery-actions,.spec-item strong{min-width:0;overflow-wrap:anywhere}
@media(max-width:1000px){
 .scene{padding:22px;gap:20px}.desktop{grid-template-columns:1fr;padding-bottom:0}
 .desktop-side{grid-template-columns:1fr 2fr;align-items:center}.shortcut{justify-self:center}
 .taskbar{margin-inline:-22px}.phones{grid-template-columns:1fr 1fr}.web{grid-column:1/-1}
}
@media(max-width:720px){
 .scene-controls{gap:4px 18px;justify-content:space-between}.scene-controls select{margin:0;width:100%;border-top:1px solid var(--hairline)}
 .scene{grid-template-columns:100%;padding:14px;gap:16px;font-size:13px}
 .desktop{padding-bottom:0}.taskbar{margin-inline:-14px;padding:10px}
 .site-head{padding:14px;gap:6px!important}.site-head img{max-width:26%}
 .site-links{gap:8px;font-size:11px}
 .workspace{grid-template-columns:26% 1fr}.rail{padding:14px 4px;gap:8px}.rail>*{font-size:11px;padding:5px}
 .rail>*{display:grid;gap:2px}
 .insights{padding:14px}.figure{font-size:24px}.trend{height:90px}
 .desktop-side{grid-template-columns:1fr 2.3fr}.sign-in{padding:18px;gap:8px}
 .home,.phone,.identity,.discovery{padding:18px}.identity{padding-top:0}.phone-stack{gap:16px}
 .scene small{font-size:11px}.profile .feature{min-height:144px}.share .feature{min-height:90px}
}
 .systems{background:var(--paper-alt);padding:3px;border-radius:9px}
.scene-controls .systems{gap:0}
.scene-controls .systems button{min-height:31px;padding:0 13px;border:0;border-radius:7px;font-size:13px}
.systems button[aria-pressed=true]{background:var(--white);box-shadow:0 1px 4px #19162b18}
.mac-dots{width:10px;height:10px;border-radius:50%;background:#fa635b;box-shadow:15px 0 #f7bd41,30px 0 #39c74e;margin-right:30px}
.win-controls{flex:none;margin-left:auto;color:var(--fg);white-space:nowrap}
.desktop[data-os=macOS]{padding-bottom:14px}
.desktop[data-os=Windows]{background:radial-gradient(ellipse 85% 125% at 35% -20%,transparent 58%,#4683e650 58.5%,transparent 80%),radial-gradient(ellipse 70% 105% at 99% 120%,#467bf477 32%,transparent 32.2%),var(--sky)}
.desktop[data-os=Windows] .window{border-radius:9px}
.desktop[data-os=Windows] .shortcut .app-tile{border-radius:12%}
.phones[data-os=Android] .home{background:radial-gradient(ellipse at 15% -5%,#82d5c788 30%,transparent 30.5%),radial-gradient(ellipse at 100% 100%,#5085f899 43%,transparent 43.5%),var(--sky)}
.phones[data-os=Android] .app-tile{border-radius:50%}
.phones[data-os=Android] .notice{border-radius:24px}
.phones[data-os=Android] .launch i{height:3px;width:25%}
.phones[data-os=Android] .status b:after{content:" •";opacity:.65}
.home .row.launcher{justify-content:center;margin:24px auto}
.home .launcher .brand-name{font-weight:500;font-size:13px}
.home .launcher .app-tile{box-shadow:0 6px 14px #19162b30}
.home .notice{margin-bottom:0;background:color-mix(in srgb,var(--surface) 86%,transparent)}
@media(max-width:720px){
 .scene-controls .systems button{padding:0 9px}
 .scene-controls select{width:auto;max-width:50%;border:0;margin-left:auto}
 .scene-controls{padding-bottom:8px;gap:6px 14px}
 .scene-controls .scene-picker{flex:1 0 auto}
 .scene-controls .theme-picker{margin-left:auto}
 .scene-controls .theme-picker button{min-width:32px}
 .scene-controls [role=group]:not(.systems){gap:10px}
 .scene-controls button{font-size:13px}
 .win-controls{font-size:10px}
 .chrome{padding-inline:10px;gap:6px}
 .chrome div{padding-inline:8px}
}
@media(max-width:380px){
 .scene-controls [role=group]:not(.systems){gap:7px}
 .scene-controls button{font-size:12px}
 .site-links{gap:6px;font-size:10px}
 .insights{padding:10px}.rail>*{padding-inline:2px}
 .digital .row{gap:6px}
 .taskbar,.notice,.post{gap:6px}.identity,.discovery,.home,.phone{padding-inline:12px}
 .scene .pill{padding-inline:12px}
 .sign-in{padding:12px}
 .desktop-side{gap:12px}
 .scene-controls .systems button{padding-inline:6px}
 .scene-controls{column-gap:8px}
 .scene-controls select{max-width:calc(100% - 150px)}
 .discovery .row{font-size:12px}
}
`;
export const DIGITAL_CLIENT = `
  const digital = $("#digital");
  const [desktopSystems, mobileSystems] = digital.querySelectorAll(".systems");
  const sceneAsset = $("#sceneAsset");
  sceneAsset.addEventListener("change", () => {
    state.idx = Number(sceneAsset.value);
    renderAll();
  });
  digital.addEventListener("click", e => {
    const button = e.target.closest("button");
    if (!button) return;
    for (const option of button.parentElement.children)
      option.setAttribute("aria-pressed", String(option === button));
    if (button.dataset.scene) {
      desktopSystems.hidden = button.dataset.scene !== "desktop";
      mobileSystems.hidden = button.dataset.scene !== "mobile";
      for (const panel of digital.querySelectorAll(".scene"))
        panel.hidden = panel.id !== "scene-" + button.dataset.scene;
    } else if (button.dataset.system) {
      const panel = button.parentElement === desktopSystems ? $("#scene-desktop") : $("#scene-mobile");
      panel.dataset.os = button.dataset.system;
      for (const element of panel.querySelectorAll("[data-platform]"))
        element.hidden = element.dataset.platform !== panel.dataset.os;
    } else {
      digital.dataset.theme = button.dataset.themeChoice;
      renderScenes(ENTRIES[state.idx]);
    }
  });
  function renderScenes(entry) {
    sceneAsset.value = state.idx;
    const paper = entry.lightInk ? entry.svg.black : entry.svg.original;
    const ink = digital.dataset.theme === "dark" ? entry.svg.white : paper;
    for (const img of digital.querySelectorAll("img")) {
      img.src = img.closest(".scene") ? ink : paper;
      img.alt = entry.title;
    }
    measureClearspace($(".clearspace-box img"), entry.viewBox, paper, entry.title);
  }
`;
