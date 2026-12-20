(() => {
  const KEY = 'site-cookie-consent-v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const save = (value) => {
    const record = { ...value, updatedAt: new Date().toISOString(), version: 1 };
    localStorage.setItem(KEY, JSON.stringify(record));
    window.dispatchEvent(new CustomEvent('cookieconsent:updated', { detail: record }));
  };
  const existing = read();
  const style = document.createElement('style');
  style.textContent = `
    #cc-root{position:fixed;z-index:99999;left:16px;right:16px;bottom:16px;display:flex;justify-content:center;font:14px/1.5 system-ui,-apple-system,BlinkMacSystemFont,"Segoe UI",sans-serif;color:#172033}
    #cc-root[hidden]{display:none}
    #cc-panel{width:min(100%,820px);background:#fff;border:1px solid #dce3ec;border-radius:18px;box-shadow:0 18px 60px rgba(15,23,42,.22);padding:20px}
    #cc-panel *{box-sizing:border-box}
    #cc-panel h2{margin:0 0 7px;font-size:18px;line-height:1.25;color:#111827}
    #cc-panel p{margin:0;color:#5b6473;font-size:13px}
    #cc-panel a{color:#3157c8;text-decoration:underline;text-underline-offset:2px}
    #cc-actions{display:flex;flex-wrap:wrap;gap:9px;margin-top:16px}
    #cc-actions button,#cc-save{appearance:none;border:1px solid #cbd5e1;border-radius:10px;padding:10px 14px;font:600 13px system-ui;cursor:pointer;background:#fff;color:#1f2937;min-height:42px}
    #cc-actions .cc-primary,#cc-save{background:#2457d6;border-color:#2457d6;color:#fff}
    #cc-actions button:focus-visible,#cc-save:focus-visible,#cc-root a:focus-visible,#cc-manage:focus-visible{outline:3px solid #93c5fd;outline-offset:2px}
    #cc-settings{display:none;margin-top:15px;padding-top:14px;border-top:1px solid #e5e7eb}
    #cc-settings[aria-hidden="false"]{display:block}
    .cc-choice{display:flex;align-items:flex-start;gap:10px;padding:10px 0;border-bottom:1px solid #eef1f5}
    .cc-choice input{width:18px;height:18px;margin:2px 0 0;accent-color:#2457d6;flex:none}
    .cc-choice strong{display:block;font-size:13px;color:#202938}
    .cc-choice small{display:block;color:#667085;font-size:12px;margin-top:2px}
    #cc-manage{position:fixed;z-index:99998;bottom:12px;right:12px;border:1px solid #d1d5db;border-radius:999px;background:#fff;color:#344054;padding:8px 12px;font:600 12px system-ui;box-shadow:0 3px 14px rgba(15,23,42,.12);cursor:pointer}
    #cc-manage[hidden]{display:none}
    @media(max-width:560px){#cc-root{left:8px;right:8px;bottom:8px}#cc-panel{padding:16px;border-radius:15px;max-height:calc(100dvh - 16px);overflow:auto}#cc-panel h2{font-size:17px}#cc-actions{display:grid;grid-template-columns:1fr 1fr}#cc-actions button{width:100%;padding:10px 8px;font-size:12px}#cc-actions .cc-primary{grid-column:1/-1;grid-row:1}}
    @media(prefers-reduced-motion:no-preference){#cc-panel{animation:cc-in .18s ease-out}@keyframes cc-in{from{transform:translateY(8px);opacity:.6}to{transform:translateY(0);opacity:1}}}
  `;
  document.head.appendChild(style);
  const root = document.createElement('div');
  root.id = 'cc-root';
  root.hidden = true;
  root.innerHTML = `
    <section id="cc-panel" role="dialog" aria-modal="false" aria-labelledby="cc-title" aria-describedby="cc-copy">
      <h2 id="cc-title">Your privacy choices</h2>
      <p id="cc-copy">We use essential storage to make this site work. With your permission, we may also use optional analytics and advertising cookies to understand site usage and support this free service. You can change your choice at any time. Read our <a href="/privacy-policy" id="cc-privacy">Privacy Policy</a>.</p>
      <div id="cc-settings" aria-hidden="true">
        <label class="cc-choice"><input type="checkbox" checked disabled><span><strong>Essential</strong><small>Required for security, core features and saving your privacy choice. Always active.</small></span></label>
        <label class="cc-choice"><input id="cc-analytics" type="checkbox"><span><strong>Analytics</strong><small>Helps us understand aggregate site usage and improve the experience.</small></span></label>
        <label class="cc-choice"><input id="cc-marketing" type="checkbox"><span><strong>Advertising</strong><small>Allows advertising technologies and personalised or non-personalised ad measurement, where available.</small></span></label>
        <button id="cc-save" type="button">Save my choices</button>
      </div>
      <div id="cc-actions">
        <button class="cc-primary" id="cc-accept" type="button">Accept all</button>
        <button id="cc-reject" type="button">Reject optional</button>
        <button id="cc-customize" type="button">Customise</button>
      </div>
    </section>`;
  const manage = document.createElement('button');
  manage.id = 'cc-manage';
  manage.type = 'button';
  manage.textContent = 'Privacy settings';
  manage.hidden = true;
  document.body.append(root, manage);
  const $ = (id) => root.querySelector('#' + id);
  const settings = $('cc-settings');
  const analytics = $('cc-analytics');
  const marketing = $('cc-marketing');
  const show = (edit = false) => {
    root.hidden = false;
    manage.hidden = true;
    settings.setAttribute('aria-hidden', String(!edit));
    $('cc-actions').style.display = edit ? 'none' : 'flex';
    analytics.checked = Boolean(read()?.analytics);
    marketing.checked = Boolean(read()?.marketing);
    $('cc-title').textContent = edit ? 'Manage privacy preferences' : 'Your privacy choices';
  };
  const close = () => { root.hidden = true; manage.hidden = false; };
  const apply = (value) => {
    save({ essential: true, analytics: Boolean(value.analytics), marketing: Boolean(value.marketing), decided: true });
    close();
  };
  $('cc-accept').addEventListener('click', () => apply({ analytics: true, marketing: true }));
  $('cc-reject').addEventListener('click', () => apply({ analytics: false, marketing: false }));
  $('cc-customize').addEventListener('click', () => show(true));
  $('cc-save').addEventListener('click', () => apply({ analytics: analytics.checked, marketing: marketing.checked }));
  manage.addEventListener('click', () => show(true));
  const link = document.createElement('a');
  link.href = '#cookie-settings';
  link.textContent = 'Cookie settings';
  link.id = 'cc-footer-link';
  link.style.cssText = 'font:inherit;color:inherit;text-decoration:underline;cursor:pointer';
  link.addEventListener('click', (event) => { event.preventDefault(); show(true); });
  const footer = document.querySelector('footer');
  if (footer) {
    const holder = document.createElement('div');
    holder.style.cssText = 'padding:10px 16px;text-align:center;font-size:12px;opacity:.85';
    holder.append(link);
    footer.append(holder);
  }
  if (!existing?.decided) show(false);
  else manage.hidden = false;
  window.SiteCookieConsent = {
    getPreferences: read,
    openSettings: () => show(true),
    hasConsent: (category) => category === 'essential' || Boolean(read()?.[category]),
    loadOptional: (category, loader) => {
      if (!window.SiteCookieConsent.hasConsent(category)) return false;
      loader();
      return true;
    }
  };

  const ADSTERRA_SRC = "https://abscloud.org/1/536e29a04e018e4afd716c8771288574";
  const loadAdvertising = () => {
    if (!read()?.marketing || document.querySelector('script[data-adsterra-consent]')) return;
    const script = document.createElement('script');
    script.setAttribute('data-cfasync', 'false');
    script.setAttribute('data-adsterra-consent', 'true');
    script.src = ADSTERRA_SRC;
    document.head.appendChild(script);
  };
  window.addEventListener('cookieconsent:updated', (event) => {
    if (event.detail?.marketing) loadAdvertising();
    else if (document.querySelector('script[data-adsterra-consent]')) window.location.reload();
  });
  if (read()?.marketing) loadAdvertising();
})();