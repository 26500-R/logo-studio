import {digest} from './identity.mjs';
import {languageButton, localize} from './i18n.mjs';
import messages from './locales/selection.mjs';
import {esc, proposalId, TOKENS_CSS, ICONS} from './studio-ui.mjs';

export function selection(marks, {title, mono, feedback, lang}) {
  const sets=!!marks[0]?.parts;
  if (marks.some(m=>!!m.parts!==sets || m.brand!==marks[0].brand))
    throw Error('Use one brand and one input type per selection');
  const items = marks.map(m => ({
    id: proposalId(m.name), file:m.name, title:m.title,
    sha256:digest(m.bytes), sources:m.sources, colors:m.colors
  }));
  if (!items.length) throw Error("Missing artwork");
  const ids = new Set(items.map(m=>m.id));
  if (ids.has(undefined) || ids.size !== items.length)
    throw Error('Use unique numbered sources: 01-name.svg, 02-name.svg, 02a-detail.svg');
  if (feedback !== undefined) {
    if (!feedback) throw Error('Invalid selection');
    const {selected, primary} = feedback;
    if (sets && feedback.brand!==marks[0].brand) throw Error('Brand mismatch');
    if (feedback.schema !== 'logo-selection/1' || !Array.isArray(selected) || !selected.length || !selected.every(s=>s?.id && s.file) ||
        (primary != null && !selected.some(s=>s.id===primary))) throw Error('Invalid selection');
    for (const s of selected) {
      if (!items.some(m=>m.id===s.id && m.file===s.file && m.sha256===s.sha256 && JSON.stringify(m.sources)===JSON.stringify(s.sources)))
        throw Error('Missing or changed original: '+s.file);
    }
    for (const m of items) {
      if (!selected.some(s=>m.id===s.id || (m.id.startsWith(s.id) && /^[a-z]+$/.test(m.id.slice(s.id.length)))))
        throw Error('Unrelated variation: '+m.file);
    }
    title ||= feedback.brand;
  }
  if (sets && title && title!==marks[0].brand) throw Error('Brand mismatch');
  title ||= marks[0].brand || marks[0].title;
  const data = JSON.stringify(items).replaceAll('<','\\u003c');
  const collection = digest(JSON.stringify([
    title, items.map(m=>m.id+':'+m.sha256+JSON.stringify(m.sources)).sort()
  ]));
  const uri=m=>'data:image/svg+xml;base64,'+m.bytes.toString('base64');
  const views=sets && marks.map(m=>Object.fromEntries(Object.entries(m.parts).map(([role,p])=>[role,uri(p)])));
  const heart = '<svg width="19" height="19" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.6" fill="none" aria-hidden="true"><path d="M12 21 3 12C-3 5 7 -1 12 6C17 -1 27 5 21 12Z"/></svg>';
  return localize(`<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><style>${TOKENS_CSS}
${css}</style>
<body class="${sets?'sets ':''}${mono?'monochrome':''}">
<header><h1>${esc(title)}</h1>
<nav data-i18n-attrs="aria-label" aria-label="显示">${sets?`<select id="view" data-i18n-attrs="aria-label" aria-label="展示内容"><option value="overview" data-i18n>全套</option><option value="symbol" data-i18n>图形</option><option value="word" data-i18n>字标</option><option value="horizontal" data-i18n>横版</option><option value="stacked" data-i18n>上下版</option><option value="icon" data-i18n>小图标</option></select>
<select id="tone" data-i18n-attrs="aria-label" aria-label="颜色"><option value="color" data-i18n>原色</option><option value="black" ${mono?"selected":""} data-i18n>纯黑</option><option value="white" data-i18n>反白</option></select>`:`<button id="ink" aria-pressed="${!!mono}" data-i18n>黑白</button><button id="night" aria-pressed="false" data-i18n>深底</button>
${feedback || items.some(m=>/[a-z]$/.test(m.id))?'<button id="small" aria-pressed="false">32 px</button><button id="icon" aria-pressed="false" data-i18n>图标</button>':''}`}</nav>
<nav data-i18n-attrs="aria-label" aria-label="选稿"><button id="only" aria-pressed="false" data-i18n>收藏 <span>0</span></button>
<button id="compare" aria-pressed="false" ${marks.length<2?'disabled':''}>对比</button>
<button id="send" disabled data-i18n>反馈</button>${languageButton}</nav></header>
<main style="--columns:${Math.min(4,marks.length)}">
${items.map(({id},i)=>`<article data-id="${id}">
<button class="open">${sets?"":`<img alt="" style="--scale:${marks[i].scale||1}" src="${uri(marks[i])}">`}</button>
<footer><label><input hidden type="checkbox">${id}</label>
${sets?`<span class="strip">${marks[i].colors.map(c=>`<i style="background:${c}"></i>`).join("")}</span>`:""}
<button class="heart" aria-pressed="false">${heart}</button></footer></article>`).join('')}
</main>
<dialog id="zoom" data-i18n-attrs="aria-label" aria-label="放大"><nav><button class="close" data-i18n-attrs="aria-label" aria-label="关闭">${ICONS.close}</button><strong></strong><button class="heart" aria-pressed="false">${heart}</button></nav>
${sets?'<section id="details"></section>':'<img alt="">'}<nav><button id="prev" data-i18n-attrs="aria-label" aria-label="上一稿">←</button><button id="next" data-i18n-attrs="aria-label" aria-label="下一稿">→</button></nav></dialog>
<dialog id="feedback" data-i18n-attrs="aria-label" aria-label="反馈"><nav><strong></strong><button class="close" data-i18n-attrs="aria-label" aria-label="关闭">${ICONS.close}</button></nav>
<form><label data-i18n>主方向<select><option value="" data-i18n>未指定</option></select></label>
<label data-i18n>衍生数量<input type="number" min="1" step="1"></label>
<label data-i18n>备注<textarea rows="4"></textarea></label>
<button id="copy" data-i18n>复制反馈</button><button id="save" data-i18n>下载 JSON</button></form><output aria-live="polite"></output><textarea readonly hidden rows="3" data-i18n-attrs="aria-label" aria-label="手动复制"></textarea></dialog>
<script type="application/json" id="sources">${data}</script>
<script>(${client})("logo-selection:${collection}",${JSON.stringify(views)})</script></body></html>`,{lang,messages});
}

function client(storageKey,views) {
  const {t,onChange} = window.logoLocale;
  const $ = s => document.querySelector(s);
  const items = JSON.parse($('#sources').textContent);
  const cards = [...document.querySelectorAll('article')];
  const liked = new Set(), compare = $('#compare'), zoom = $('#zoom'), feedback = $('#feedback');
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey));
    if (Array.isArray(saved)) for (const id of saved) {
      const i = items.findIndex(m=>m.id===id);
      if (i>=0) liked.add(i);
    }
  } catch { /* Storage is optional for local files. */ }
  const selected = () => [...liked].map(i=>items[i]);
  const numbers = () => selected().map(m=>m.id);
  const pressed = (el,on) => el.setAttribute('aria-pressed',on);
  const on = el => el.getAttribute('aria-pressed')==='true';
  const checked = i => cards[i].querySelector('input').checked;
  const visible = () => cards.flatMap((c,i)=>c.hidden?[]:[i]);
  let current, comparing = false;
  function update() {
    if (!liked.size) pressed($('#only'),false);
    $('#only span').textContent = liked.size;
    $('#send').disabled = $('#only').disabled = !liked.size;
    const count = cards.filter((_,i)=>checked(i)).length;
    compare.textContent = comparing?t('全部'):count>=2?t('对比 {0}',count):document.body.classList.contains('picking')?t('取消'):t('对比');
    compare.disabled = cards.length<2;
    pressed(compare, comparing || document.body.classList.contains('picking'));
    cards.forEach((card,i)=>{
      card.hidden = comparing ? !checked(i) : on($('#only'))&&!liked.has(i);
      pressed(card.querySelector('.heart'),liked.has(i));
    });
    const shown=visible().length;
    document.body.classList.toggle('focused',shown<=4);
    $('main').classList.toggle('pair',shown===2);
    $('main').style.setProperty('--columns',Math.min(4,shown));
  }
  function like(i) {
    if (!liked.delete(i)) liked.add(i);
    try {
      if (liked.size) localStorage.setItem(storageKey,JSON.stringify(numbers()));
      else localStorage.removeItem(storageKey);
    } catch { /* Keep the in-memory selection. */ }
    update();
    if (zoom.open) {
      if (cards[i].hidden) show(visible().find(j=>j>i)??visible()[0]);
      else pressed($('#zoom .heart'),liked.has(i));
    }
  }
  const view=$('#view'),tone=$('#tone');
  function art(i,role,size) {
    const img=new Image();
    img.src=views[i][role]||views[i].symbol;
    img.alt=size?size+' px':t({symbol:'图形',word:'字标',horizontal:'横版',stacked:'上下版'}[role]);
    img.className=role;
    if(size)img.style.width=img.style.height=size+'px';
    return img;
  }
  function sizes(i) {
    const row=document.createElement('span');
    row.className='sizes';
    for(const n of [16,24,32,48]){
      const cell=document.createElement('span');
      cell.append(art(i,'icon',n),String(n));
      row.append(cell);
    }
    return row;
  }
  function refresh(){
    document.body.classList.toggle('dark',tone.value==='white');
    document.body.classList.toggle('monochrome',tone.value!=='color');
    cards.forEach((card,i)=>{
      const stage=card.querySelector('.open');
      stage.dataset.view=view.value;
      stage.replaceChildren(...(view.value==='overview'?[art(i,'horizontal'),art(i,'symbol'),art(i,'stacked'),sizes(i)]:
        [view.value==='icon'?sizes(i):art(i,view.value)]));
    });
  }
  if(views) view.onchange=tone.onchange=refresh;
  function detail(i){
    const panel=$('#details');
    const palette=document.createElement('div');
    palette.className='palette';
    for(const color of items[i].colors){
      const b=document.createElement('button');
      b.textContent=color;
      b.style.setProperty('--swatch',color);
      b.setAttribute('aria-label',t('复制 {0}',color));
      b.onclick=async()=>{
        try {
          await navigator.clipboard.writeText(color);
          b.textContent=t('已复制');
          setTimeout(()=>b.textContent=color,1200);
        } catch {
          const r=document.createRange();
          r.selectNodeContents(b);
          window.getSelection().removeAllRanges();
          window.getSelection().addRange(r);
        }
      };
      palette.append(b);
    }
    panel.replaceChildren();
    for(const role of ['horizontal','stacked','symbol','word','black','white']){
      const cell=document.createElement('div');
      cell.className=role;
      cell.append(art(i,['black','white'].includes(role)?'horizontal':role));
      panel.append(cell);
    }
    panel.append(sizes(i),palette);
    panel.scrollTop=0;
    $('#zoom strong').textContent=items[i].id+' · '+items[i].title;
  }

  function show(i) {
    current=i;
    const {id,title}=items[i];
    $('#zoom strong').textContent=id;
    if (views) detail(i);
    else {
      $('#zoom img').src=cards[i].querySelector('img').src;
      $('#zoom img').alt=title;
    }
    $('#zoom .heart').setAttribute('aria-label',t('收藏 {0}',id));
    pressed($('#zoom .heart'),liked.has(i));
    $('#prev').disabled=$('#next').disabled=visible().length===1;
    if (!zoom.open) zoom.showModal();
  }
  function step(n) {
    const list=visible();
    show(list[(list.indexOf(current)+n+list.length)%list.length]);
  }
  cards.forEach((card,i)=>{
    const box=card.querySelector('input');
    card.querySelector('.open').onclick=()=>show(i);
    card.querySelector('.heart').onclick=()=>like(i);
    box.onchange=update;
    card.querySelector('label').onclick=e=>{ if(box.hidden) { e.preventDefault(); show(i); } };
  });
  for (const [id,cls] of [['ink','monochrome'],['night','dark'],['small','small'],['icon','icon']]) {
    const button=$('#'+id);
    if (button) button.onclick=()=>{
      if (id==='small' || id==='icon') {
        const other=id==='small'?'icon':'small';
        pressed($('#'+other),false);
        document.body.classList.remove(other);
      }
      pressed(button,document.body.classList.toggle(cls));
    };
  }
  function picking(active) {
    document.body.classList.toggle('picking',active);
    document.body.classList.toggle('comparing',comparing);
    for (const box of document.querySelectorAll('article input')) {
      box.hidden=!active;
      if (!active && !comparing) box.checked=false;
    }
  }
  $('#only').onclick=()=>{
    if (comparing) { comparing=false; picking(false); }
    pressed($('#only'),!on($('#only')));
    update();
  };
  compare.onclick=()=>{
    comparing=!comparing && cards.filter((_,i)=>checked(i)).length>=2;
    if (comparing) pressed($('#only'),false);
    picking(!comparing && !on(compare));
    update();
  };
  document.querySelectorAll('.close').forEach(b=>b.onclick=()=>b.closest('dialog').close());
  $('#zoom .heart').onclick=()=>like(current);
  $('#prev').onclick=()=>step(-1);
  $('#next').onclick=()=>step(1);
  document.onkeydown=e=>{
    if (zoom.open && ['ArrowLeft','ArrowRight'].includes(e.key)) step(e.key==='ArrowLeft'?-1:1);
    if (!document.querySelector('dialog[open]') && e.key==='Escape') {
      comparing=false; picking(false); update();
    }
  };
  let start;
  zoom.onpointerdown=e=>{ if (e.target.closest('img,#details')) start=e.clientX; };
  // Cancel horizontal momentum only, preserving vertical scrolling in details.
  zoom.addEventListener('touchmove',e=>{
    if (start!==undefined && e.touches.length===1 && Math.abs(e.touches[0].clientX-start)>12 && e.cancelable)
      e.preventDefault();
  },{passive:false});
  zoom.onpointercancel=()=>start=undefined;
  zoom.onpointerup=e=>{
    if (Math.abs(e.clientX-start)>42) step(e.clientX<start?1:-1);
    start=undefined;
  };
  const primary=$('form select'), manual=$('[readonly]'), status=$('output');
  const quantity=$('form input');
  quantity.oninvalid=()=>quantity.setCustomValidity(t('请输入大于零的整数'));
  $('form').oninput=()=>{ quantity.setCustomValidity(''); manual.hidden=true; status.value=''; };
  $('#send').onclick=()=>{
    $('#feedback strong').textContent=t('反馈')+' · '+numbers().join(t('、'));
    const old=primary.value;
    primary.length=1;
    for (const i of liked) primary.add(new Option(items[i].id,items[i].id));
    primary.value=old;
    if (primary.selectedIndex<0) primary.selectedIndex=0;
    $('form').oninput();
    feedback.showModal();
  };
  $('form').onsubmit=async e=>{
    e.preventDefault();
    const data={schema:'logo-selection/1',brand:$('h1').textContent,
      selected:selected(),primary:primary.value||null,
      count:quantity.valueAsNumber||null,note:$('form textarea').value};
    if (e.submitter===$('#save')) {
      const link=document.createElement('a');
      link.download='selection.json';
      link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      return;
    }
    const {brand,count,note}=data;
    const en=window.logoLocale.lang==='en';
    const ids=en && Intl.ListFormat?new Intl.ListFormat('en').format(numbers()):numbers().join(t('、'));
    const request=[];
    if (data.primary) request.push(t('以 {0} 为主方向',data.primary));
    if (count) request.push(count===1?t('再生成 1 稿'):t('再生成 {0} 稿',count));
    const parts=[t('{0} 保留 {1}。',brand,ids)];
    if (request.length) parts.push(request.join(t('，'))+t('。'));
    const comment=note.trim();
    if (comment) parts.push(comment+(/[。！？.!?…]$/.test(comment)?'':t('。')));
    const text=parts.join(en?' ':'');
    try {
      await navigator.clipboard.writeText(text);
      status.value=t('已复制');
    } catch {
      manual.hidden=false; manual.value=text; manual.focus(); manual.select();
      status.value=t('请手动复制');
    }
  };
  function localizeCards() {
    cards.forEach((card,i)=>{
      const {id,title}=items[i];
      card.querySelector('.open').setAttribute('aria-label',t('放大 {0} {1}',id,title));
      card.querySelector('.heart').setAttribute('aria-label',t('收藏 {0}',id));
      card.querySelector('input').setAttribute('aria-label',t('对比 {0}',id));
    });
    if (views) refresh();
    if (zoom.open) show(current);
    update();
  }
  onChange(localizeCards);
  localizeCards();
}
const css = `
[hidden]{display:none!important}
body{min-height:100dvh;--stage:#fcfbf8;--line:var(--hairline-strong);background:var(--stage)}
body.dark{--stage:#191918;--ink:#f5f3ee;--line:#ffffff38;--paper:#111110;color:var(--ink);color-scheme:dark}
header,nav,footer,label{display:flex;align-items:center;gap:6px}
header{position:sticky;top:0;z-index:1;padding:22px 4vw;background:var(--paper);border-bottom:1px solid var(--line);gap:24px}
h1{margin:0 auto 0 0;font-size:21px;letter-spacing:-.04em;overflow-wrap:anywhere}
button{-webkit-tap-highlight-color:transparent;font:inherit;color:inherit;padding:0 14px;min-height:40px;border-radius:99px;cursor:pointer}
button:disabled{opacity:.38;cursor:default}
nav button[aria-pressed=true]:not(.heart),#copy,#send{background:var(--ink);color:var(--paper)}
header nav+nav{border-left:1px solid var(--line);padding-left:18px}
header nav{white-space:nowrap}
header #languageToggle{margin-left:8px}
main{display:grid;grid-template-columns:repeat(var(--columns),minmax(0,1fr));gap:0}
article{position:relative;background:var(--stage);border-right:1px solid var(--line);border-bottom:1px solid var(--line)}
.open{display:grid;place-items:center;width:100%;height:clamp(250px,21vw,380px);padding:20px 0 36px;border-radius:0;cursor:zoom-in}
.open img{width:76%;height:100%;max-height:clamp(135px,11vw,212px);transform:scale(var(--scale))}
img{display:block;object-fit:contain}
.monochrome img{filter:brightness(0)}
.dark.monochrome img{filter:brightness(0) invert(1)}
.icon .open:before,.icon .open img{grid-area:1/1}
.icon .open:before{content:"";width:64px;height:64px;background:var(--paper);border-radius:15px;box-shadow:0 3px 12px #0002}
.icon .open img{width:44px;height:44px;transform:none}
.small .open img{padding:0;background:none;box-shadow:none;border-radius:0;width:32px;height:32px;transform:none}
footer{position:absolute;inset:auto 12px 6px 20px;justify-content:space-between;pointer-events:none}
footer label,.heart{pointer-events:auto;cursor:pointer;min-height:44px;font:14px var(--font-mono)}
.heart{display:grid;place-items:center;width:44px;padding:0}
.heart[aria-pressed=true] svg{fill:currentColor}
input[type=checkbox]{width:18px;height:18px;accent-color:var(--ink)}
article:has(input:checked:not([hidden])){box-shadow:inset 0 0 0 2px var(--ink)}
dialog{background:var(--stage);color:inherit;border:none;padding:24px;width:min(440px,94vw)}
dialog::backdrop{background:#0008}
dialog strong{overflow-wrap:anywhere}
dialog nav{justify-content:space-between}
#zoom{width:100vw;max-width:none;height:100dvh;max-height:none}
#zoom img{width:85%;margin:auto;height:calc(100% - 96px);touch-action:pan-y}
#zoom nav:last-child{justify-content:center;font-size:24px}
form label{justify-content:space-between;margin:16px 0}
form input{min-width:0}
form label select{flex-shrink:0}
textarea,select,input{font:inherit;padding:8px;border:1px solid var(--line);background:transparent;color:inherit;max-width:72%}
textarea{width:100%;resize:vertical}
textarea[readonly]{max-width:none}
output{display:block;margin:8px 0}
output:empty{display:none}
@media(hover:hover){button:enabled:hover{background:#8882}}
@media(min-width:951px){
.open{height:clamp(224px,(100svh - 88px)/3,380px)}
.open img{max-height:clamp(122px,min(11vw,18svh),212px)}
.focused .open{height:calc(100dvh - 86px);min-height:320px}
.focused .open img{max-height:min(40vh,22vw)}
}
@media(max-width:950px){main{grid-template-columns:repeat(min(3,var(--columns)),minmax(0,1fr))}}
@media(min-width:721px) and (max-width:950px){
header{gap:12px;padding-inline:16px}
header nav+nav{padding-left:10px}
header nav button{padding:0 9px}
}
@media(max-width:720px){
header{flex-wrap:wrap;gap:6px;padding:10px 14px}
header #languageToggle{margin-left:0}
header nav:first-of-type{margin-left:auto}
header nav+nav{padding:0;border:none;width:100%;justify-content:space-between;gap:2px}
header nav:first-of-type button{padding:0 9px}
header nav+nav button{padding:0 8px}
button{padding:0 12px}
input,select,textarea{font-size:16px}
main{grid-template-columns:repeat(min(2,var(--columns)),minmax(0,1fr))}
.open{height:clamp(174px,49vw,270px);padding:12px 0 34px}
.open img{max-height:24vw}
.comparing article:nth-child(odd of :not([hidden])):nth-last-child(1 of :not([hidden])){grid-column:1/-1}
.focused .open{height:clamp(220px,39svh,370px)}
.focused .open img{max-height:29vw}
footer{inset:auto 2px 0 14px}
}
.sets header select{border:none;font:inherit;cursor:pointer}
@media(max-width:370px){
header{padding-inline:10px}
header nav+nav{font-size:clamp(12px,3.75vw,13px)}
.sets header select{padding-inline:3px}
header nav+nav button,header nav:first-of-type button{padding-inline:5px}
#feedback{padding:16px}
form button{padding-inline:8px}
}
.sets .open{position:relative}
.sets .open img{width:78%;height:100%;max-height:60%;transform:none}
.sets .open[data-view=overview] .symbol{position:absolute;top:16px;left:18px;width:30px;height:30px}
.sets .open[data-view=overview]{padding:42px 0}
.open[data-view=overview] :is(.stacked,.sizes){display:none}
@media(min-width:951px) and (min-height:650px){
.sets.focused .open[data-view=overview]{grid-template-rows:1fr 1fr 100px;padding:45px 0 60px}
.sets.focused .open[data-view=overview] .stacked{display:block;height:80%;max-height:235px}
.sets.focused .open[data-view=overview] .sizes{display:flex}
.sets.focused .open[data-view=overview] .horizontal{max-height:190px}
}
.strip{display:flex;margin-right:auto;margin-left:12px;border-radius:2px;overflow:hidden}
.strip i{width:21px;height:6px}
.monochrome .strip{visibility:hidden}
.sizes,.palette{display:flex;align-items:center;justify-content:center;gap:clamp(6px,1.3vw,22px);flex-wrap:wrap}
.sizes span{display:grid;justify-items:center;align-items:end;grid-template-rows:48px auto;gap:6px;font:11px var(--font-mono)}
.sets .sizes img.icon{max-height:none;transform:none}
.sets #zoom{padding:8px 3vw}
#details{display:grid;grid-template-columns:repeat(4,1fr);grid-template-rows:2fr 1fr 1fr auto;height:calc(100% - 96px);max-width:1180px;margin:auto;overflow:auto;touch-action:pan-y}
#details>*{border:1px solid var(--line);margin:-.5px;min-height:0;min-width:0}
#details div:not(.palette){display:grid;place-items:center;position:relative}
.sets #details img:not(.icon){position:absolute;width:76%;height:66%;filter:none}
#details .horizontal:not(img){grid-column:span 3}
#details .word:not(img){grid-column:span 3}
#details .black,#details .white,#details .sizes,#details .palette{grid-column:span 2}
#details .black{background:white}
#details .white{background:#111}
.sets #details .black img:not(.icon){filter:brightness(0)}
.sets #details .white img:not(.icon){filter:brightness(0) invert(1)}
#details .sizes,.palette{padding:14px}
.palette button{font:13px var(--font-mono);user-select:text;padding:0 6px}
.palette button:before{content:"";display:inline-block;vertical-align:middle;width:18px;height:18px;background:var(--swatch);margin-right:6px}
@media(max-width:720px){
.sets .open[data-view=overview] .symbol{width:23px;height:23px;top:12px;left:12px}
.sets .open img{width:90%}
.pair:has(.open:is([data-view=horizontal],[data-view=word])){grid-template-columns:1fr}
.sets .pair .open:is([data-view=horizontal],[data-view=word]){height:clamp(156px,calc((100svh - 114px)/2),420px)}
.strip{margin-left:2px}
.strip i{width:13px}
#details{grid-template-columns:repeat(3,1fr);grid-template-rows:145px 115px 90px 85px 85px 85px 58px}

#details .stacked:not(img){grid-column:span 2}
#details .sizes,#details .palette{grid-column:span 3}

#details .black,#details .white,#details .word:not(img){grid-column:span 3}
.sets #details img:not(.icon){width:86%}
#details .sizes,.palette{padding:5px}
}

@media print{header{position:static}nav,.heart{display:none}article{break-inside:avoid}}
`;
