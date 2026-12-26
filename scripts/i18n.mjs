// Keep the same formatter in Node exports and in the standalone HTML pages.
import {createHash} from 'node:crypto';

export function normalizeLanguage(value = 'auto') {
  const tag = value.trim().replaceAll('_','-').toLowerCase();
  if (tag === 'auto') return tag;
  if (!/^[a-z]{2,3}(?:-[a-z0-9]{1,8})*$/.test(tag))
    throw Error('Use --lang zh, en, auto or a language tag such as en-US');
  return tag.split('-')[0] === 'zh' ? 'zh' : 'en';
}

export function translator(lang, messages) {
  return (key, ...values) => {
    const text = lang !== 'zh' && Object.hasOwn(messages,key) ? messages[key] : key;
    return text.replace(/\{(\d+)\}/g, (token,i) => values[i] ?? token);
  };
}

export const languageButton = `<button type="button" id="languageToggle" aria-label="Switch to English"><span lang="zh-CN">中</span><span aria-hidden="true">/</span><span lang="en">EN</span></button>`;

const styles = `
#languageToggle{display:inline-flex;flex:none;align-items:center;justify-content:center;gap:5px;background:none;border:0;border-radius:4px;color:inherit;padding:0 5px;min-height:32px;min-width:62px;cursor:pointer;font:500 12px/1.2 system-ui,sans-serif;letter-spacing:0;white-space:nowrap}
#languageToggle span{opacity:.6}
:root:lang(zh) #languageToggle [lang="zh-CN"],:root:lang(en) #languageToggle [lang="en"]{opacity:1;font-weight:650}
#languageToggle:hover{background:color-mix(in srgb,currentColor 5%,transparent)}
#languageToggle:focus-visible{outline:2px solid currentColor;outline-offset:2px}
@media print{#languageToggle{display:none!important}}
`;

function initLocale(initial,messages,translator) {
  const root = document.documentElement;
  const button = document.getElementById('languageToggle');
  const bindings = [], listeners = [];
  let lang, translate;
  // Only bind explicitly marked UI. A brand, filename or note may itself be a message key.
  for (const el of document.querySelectorAll('[data-i18n],[data-i18n-attrs]')) {
    if (el.hasAttribute('data-i18n')) {
      const node = [...el.childNodes].find(n => n.nodeType === 3 && n.data.trim()) ||
        el.appendChild(document.createTextNode(''));
      const key = el.dataset.i18n || node.data.trim();
      const leading = node.data.match(/^\s*/)[0], trailing = node.data.match(/\s*$/)[0];
      bindings.push(() => { node.data = leading + translate(key) + trailing; });
    }
    for (const attr of (el.dataset.i18nAttrs || '').split(/\s+/)) {
      if (!attr || !el.hasAttribute(attr)) continue;
      const key = el.getAttribute(attr);
      bindings.push(() => el.setAttribute(attr,translate(key)));
    }
  }
  function setLanguage(next) {
    lang = next;
    root.lang = lang === 'zh' ? 'zh-CN' : 'en';
    translate = translator(lang,messages);
    const label = lang === 'zh' ? '切换到英文' : 'Switch to Chinese';
    button.setAttribute('aria-label',label);
    button.title = label;
    for (const update of bindings) update();
    for (const notify of listeners) notify(lang);
  }
  window.logoLocale = {
    get lang() { return lang; },
    t: (key,...values) => translate(key,...values),
    onChange: fn => listeners.push(fn)
  };
  button.addEventListener('click',() => setLanguage(lang === 'zh' ? 'en' : 'zh'));
  setLanguage(initial === 'auto' ? (/^zh(?:-|$)/i.test(navigator.language) ? 'zh' : 'en') : initial);
}

// Insert into the existing script so a large embedded artwork or ZIP is never duplicated.
export function localize(html, {lang = 'auto', messages}) {
  lang = normalizeLanguage(lang);
  const data = JSON.stringify(messages).replaceAll('<','\\u003c');
  // Browsers normalize CRLF before applying the script hash to an offline audit.
  const client = `(${initLocale})("${lang}",${data},${translator});\n`.replace(/\r\n?/g,'\n');
  if (!html.includes('<script>') || !html.includes('id="languageToggle"'))
    throw Error('Missing language control or initialization script');
  const policy = /(<meta http-equiv="Content-Security-Policy"[^>]*script-src )LOCALE_HASH/;
  if (policy.test(html)) {
    const hash = createHash('sha256').update(client).digest('base64');
    html = html.replace(policy, "$1'sha256-"+hash+"'");
  }
  return html.replace(/<html lang="[^"]*">/,'<html lang="'+(lang === 'zh' ? 'zh-CN' : 'en')+'">')
    .replace('</style>',() => styles+'</style>')
    .replace('<script>',() => '<script>'+client);
}
