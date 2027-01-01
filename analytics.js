(() => {
  'use strict';
  const measurement = 'G-DFVEKXVGBS';
  const denied = {analytics_storage:'denied',ad_storage:'denied',ad_user_data:'denied',ad_personalization:'denied'};
  function gtag(){ (window.dataLayer = window.dataLayer || []).push(arguments); }
  const key = 'whytheweekest-analytics-consent-v1';
  const root = document.documentElement;
  const source = new URL(document.currentScript.src);
  const base = new URL('./', source);
  const path = location.pathname.slice(base.pathname.length).replace(/index\.html$/, '');
  const section = path.startsWith('contact/') ? 'contact' : path.startsWith('supply') ? 'supply' : path === 'estimate.html' ? 'estimate' : 'home';
  const query = new URLSearchParams(location.search);
  const qr = section === 'contact' && query.get('utm_source') === 'business_card' && query.get('utm_medium') === 'qr' && query.get('utm_campaign') === 'networking';
  const cleanLocation = new URL(location.pathname, location.origin);
  if (qr) {
    cleanLocation.searchParams.set('utm_source', 'business_card');
    cleanLocation.searchParams.set('utm_medium', 'qr');
    cleanLocation.searchParams.set('utm_campaign', 'networking');
  }
  let referrer = '';
  try { if (document.referrer) referrer = new URL(document.referrer).origin; } catch {}
  let preference = null, started = false, panel, preferences, title, copy, accept, decline, info;
  try { preference = localStorage.getItem(key); } catch {}
  if (!['granted','denied'].includes(preference)) preference = null;

  function publish(event, fields = {}) {
    if (preference !== 'granted' || !started) return;
    gtag('event',event,{send_to:measurement,ww_page_section:section,...fields});
  }
  function start() {
    if (started || preference !== 'granted') return;
    started = true;
    window['ga-disable-'+measurement] = false;
    gtag('consent','default',denied);
    gtag('consent','update',{...denied,analytics_storage:'granted'});
    gtag('js',new Date());
    gtag('config',measurement,{
      send_page_view:true,
      page_location:cleanLocation.href,
      page_referrer:referrer,
      allow_google_signals:false,
      allow_ad_personalization_signals:false,
      cookie_prefix:'ww',
      cookie_path:base.pathname,
      cookie_domain:'none'
    });
    const script = document.createElement('script');
    script.async = true;
    script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurement;
    document.head.append(script);
    if (qr) publish('ww_qr_visit',{ww_campaign:'networking'});
    if (section === 'supply') publish('ww_supply_view');
  }
  function classify(anchor) {
    const raw = anchor.getAttribute('href') || '';
    if (!raw) return null;
    if (raw.startsWith('mailto:')) return ['ww_contact_click',{ww_channel:'email'}];
    let u; try { u = new URL(raw, location.href); } catch { return null; }
    const host = u.hostname.replace(/^www\./,'');
    if (host === 'behance.net') return ['ww_behance_click',{}];
    if (host === 'dropbox.com') return ['ww_academic_portfolio_click',{}];
    if (host === 't.me' && u.pathname.toLowerCase() === '/kingofskeletons') return ['ww_contact_click',{ww_channel:'telegram'}];
    if (host === 't.me' && u.pathname.toLowerCase() === '/whytheweekest') return ['ww_social_click',{ww_channel:'telegram_channel'}];
    if (['instagram.com','linkedin.com','github.com'].includes(host)) return ['ww_social_click',{ww_channel:host.split('.')[0]}];
    if (u.origin !== location.origin || !u.pathname.startsWith(base.pathname)) return null;
    const p = u.pathname.slice(base.pathname.length);
    if (/contact\/cv\.html$/i.test(p)) return ['ww_cv_web_click',{}];
    if (/WHYTHEWEEKEST-CV\.pdf$/i.test(p)) return ['ww_cv_click',{}];
    if (/\.vcf$/i.test(p)) return ['ww_vcard_click',{}];
    if (section === 'contact' && u.hash === '#work' && /^(index\.html)?$/.test(p)) return ['ww_commercial_portfolio_click',{}];
    if (p === 'supply.html' || p.startsWith('supply/')) return ['ww_supply_click',{}];
    if (p.startsWith('assets/supply/') && anchor.hasAttribute('download')) return ['ww_asset_download_click',{}];
    return null;
  }
  function click(e) {
    if (e.type === 'auxclick' && e.button !== 1) return;
    const a = e.target instanceof Element ? e.target.closest('a[href]') : null;
    if (!a || preference !== 'granted') return;
    const item = classify(a);
    if (item) publish(item[0],item[1]);
  }
  document.addEventListener('click',click,true);
  document.addEventListener('auxclick',click,true);
  function setPreference(value) {
    const wasStarted = started;
    preference = value;
    try { localStorage.setItem(key,value); } catch {}
    if (value === 'granted') start();
    else if (wasStarted) {
      gtag('consent','update',denied);
      window['ga-disable-'+measurement] = true;
      // Only remove this site's configured GA cookie prefix; do not touch unrelated cookies.
      for (const cookie of document.cookie.split(';')) {
        const name = cookie.split('=')[0].trim();
        if (!/^ww_ga(?:_|$)/.test(name)) continue;
        for (const p of ['/',base.pathname]) document.cookie = name+'=; Max-Age=0; Path='+p+'; SameSite=Lax';
      }
      location.reload(); return;
    }
    panel.hidden = true;
    preferences.hidden = false;
    preferences.focus({preventScroll:true});
  }
  function localize() {
    if (!panel) return;
    const ru = root.lang.toLowerCase().startsWith('ru');
    title.textContent = ru ? 'Аналитика сайта' : 'Website analytics';
    copy.textContent = ru ? 'Разрешить Google Analytics измерять посещения и переходы? Необязательно. Без рекламных cookies.' : 'Allow Google Analytics to measure visits and link clicks? Optional. No advertising cookies.';
    accept.textContent = ru ? 'Разрешить' : 'Allow analytics';
    decline.textContent = ru ? 'Отклонить' : 'Decline';
    preferences.textContent = ru ? 'Настройки аналитики' : 'Analytics preferences';
    info.textContent = ru ? 'Политика Google' : 'Google privacy policy';
    panel.setAttribute('aria-label',title.textContent);
  }
  function init() {
    const css = document.createElement('style');
    css.textContent = `
      .ww-consent[hidden],.ww-consent-settings[hidden]{display:none!important}
      .ww-consent{position:fixed;z-index:10000;inset:auto 16px 16px auto;width:min(410px,calc(100% - 32px));padding:16px;border:1px solid #718363;border-radius:16px;background:#eef5df;color:#1a2a19;box-shadow:0 10px 35px #18271733;font:inherit;box-sizing:border-box}
      .ww-consent strong{font-size:15px;display:block;margin-bottom:6px}
      .ww-consent p{font-size:13px;line-height:1.45;margin:0 0 10px}
      .ww-consent a{font-size:12px;color:inherit;text-decoration:underline}
      .ww-consent-actions{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
      .ww-consent button{flex:1;min-width:100px;border:1px solid #718363;border-radius:8px;padding:10px 12px;font:inherit;font-size:12px;font-weight:600;cursor:pointer;background:transparent;color:inherit}
      .ww-consent button:first-child{background:#bdd68f;color:#172514}
      .ww-consent-settings{display:block;margin:10px auto 16px;padding:5px 10px;border:0;background:transparent;text-decoration:underline;color:inherit;font:inherit;font-size:11px;cursor:pointer;opacity:.8}
      @media(max-width:680px){.ww-consent{inset:auto 8px 8px;width:calc(100% - 16px);padding:12px}.ww-consent strong{margin-bottom:4px}.ww-consent p{font-size:12px;margin-bottom:4px}.ww-consent-actions{margin-top:8px}.ww-consent button{min-height:44px}}
      html[data-theme=dark] .ww-consent{background:#20281f;color:#e5efdc;border-color:#53654d}
      .ww-consent button:focus-visible,.ww-consent-settings:focus-visible,.ww-consent a:focus-visible{outline:2px solid currentColor;outline-offset:3px}
    `;
    document.head.append(css);
    const make = (tag, cls) => {const e=document.createElement(tag);if(cls)e.className=cls;return e;};
    panel=make('aside','ww-consent'); panel.setAttribute('role','region');
    title=make('strong');copy=make('p');info=make('a');
    info.href='https://policies.google.com/privacy'; info.target='_blank';info.rel='noopener noreferrer';
    const actions=make('div','ww-consent-actions');
    accept=make('button');accept.type='button';accept.addEventListener('click',()=>setPreference('granted'));
    decline=make('button');decline.type='button';decline.addEventListener('click',()=>setPreference('denied'));
    actions.append(accept,decline);panel.append(title,copy,info,actions);
    preferences=make('button','ww-consent-settings');preferences.type='button';preferences.addEventListener('click',()=>{panel.hidden=false;preferences.hidden=true;accept.focus({preventScroll:true});});
    panel.hidden=preference!==null;preferences.hidden=preference===null;
    document.body.append(preferences,panel);localize();
    new MutationObserver(localize).observe(root,{attributes:true,attributeFilter:['lang']});
    if (preference==='granted') start();
  }
  if (document.readyState==='loading') document.addEventListener('DOMContentLoaded',init,{once:true}); else init();
})();
