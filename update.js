/* update.js — شريط «فيه نسخة جديدة» لتطبيقات سامي.
   كل موقع بيحمّله بسطر واحد:
     <script src="/sami-apps/update.js" data-app="rawabti" defer></script>

   بيقرا نفس الملف اللي التطبيق المثبّت بيقراه: /sami-apps/{app}/version.json
   - أول زيارة: بيحفظ الإصدار اللي شافه، ومش بيزعج حد.
   - أي مرة الإصدار المنشور يتغيّر: شريط تحت بيقول فيه نسخة جديدة.
   - الشريط بيظهر مرة كل ٢٤ ساعة كحد أقصى لكل متصفح، وبيحجز مساحته فمش بيغطّي أي زرار.
   - جوّه التطبيق: لو فيه محدّث native متاح، بينده عليه. لو لأ، بيفتح ملف الـAPK. */
(function () {
  'use strict';
  var me = document.currentScript;
  var app = (me && me.getAttribute('data-app')) || '';
  if (!app) return;

  var BASE = '/sami-apps/' + app + '/';
  var KEY_SEEN = 'sami_app_seen_' + app;   /* آخر إصدار المستخدم شافه */
  var KEY_TIME = 'sami_app_bar_' + app;    /* آخر مرة ظهر الشريط */
  var GAP = 24 * 60 * 60 * 1000;
  var shown = false, box = null, savedPad = null, data = null;

  function num(k, d) { try { return localStorage.getItem(k) || d; } catch (e) { return d; } }
  function put(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }

  function addCss() {
    if (document.getElementById('samiUpdCss')) return;
    var st = document.createElement('style');
    st.id = 'samiUpdCss';
    st.textContent =
      '#samiUpdBar{position:fixed!important;left:0!important;right:0!important;bottom:0!important;top:auto!important;' +
      'z-index:2147483000!important;display:flex;align-items:center;gap:10px;justify-content:space-between;flex-wrap:wrap;' +
      'box-sizing:border-box;width:auto!important;max-width:none!important;margin:0!important;' +
      'padding:10px 14px calc(10px + env(safe-area-inset-bottom,0px))!important;' +
      'background:#12232b!important;color:#f4efe2!important;border-top:2px solid #e0b552;' +
      'font:600 15px/1.6 "Cairo",system-ui,Tahoma,Arial,sans-serif!important;box-shadow:0 -6px 20px rgba(0,0,0,.45)}' +
      '#samiUpdBar .su-t{flex:1 1 180px;min-width:0;overflow-wrap:anywhere}' +
      '#samiUpdBar .su-go{background:#e0b552;color:#12232b;border:0;border-radius:9px;font:inherit;font-weight:800;' +
      'padding:9px 16px;cursor:pointer;white-space:nowrap;text-decoration:none}' +
      '#samiUpdBar .su-x{background:transparent;border:0;color:#cfe3ea;font-size:20px;line-height:1;cursor:pointer;padding:4px 8px}' +
      'html.su-on body{padding-bottom:calc(var(--su-h,58px) + 8px)!important}';
    (document.head || document.documentElement).appendChild(st);
  }

  function reserve(h) {
    if (savedPad === null) savedPad = document.body.style.paddingBottom || '';
    document.documentElement.style.setProperty('--su-h', h + 'px');
    document.documentElement.classList.add('su-on');
  }

  function hide() {
    if (!box) return;
    box.parentNode && box.parentNode.removeChild(box);
    box = null; shown = false;
    document.documentElement.classList.remove('su-on');
    document.body.style.paddingBottom = savedPad || '';
  }

  function go() {
    var url = (data && data.apk) || (BASE + 'app.apk');
    /* جوّه التطبيق: لو المحدّث الـnative متاح، نستخدمه بدل ما نزّل ملف في المتصفح */
    try {
      if (window.SamiUpdater && typeof window.SamiUpdater.install === 'function') { window.SamiUpdater.install(); return; }
      if (window.SamiApp && typeof window.SamiApp.update === 'function') { window.SamiApp.update(); return; }
    } catch (e) {}
    location.href = url;
  }

  function make() {
    if (shown) return;
    addCss();
    var v = (data && (data.versionName || data.version)) || '';
    box = document.createElement('div');
    box.id = 'samiUpdBar';
    box.setAttribute('role', 'status');
    box.setAttribute('dir', 'rtl');

    var t = document.createElement('span');
    t.className = 'su-t';
    t.textContent = 'فيه نسخة جديدة من التطبيق' + (v ? ' (' + v + ')' : '') + ' — حدّث من هنا.';

    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'su-go';
    b.textContent = 'حدّث دلوقتي';
    b.addEventListener('click', function () {
      b.disabled = true;
      b.textContent = 'بنجدّد…';
      if (data) put(KEY_SEEN, String(data.versionCode || v));
      go();
    });

    var x = document.createElement('button');
    x.type = 'button';
    x.className = 'su-x';
    x.setAttribute('aria-label', 'إخفاء');
    x.title = 'إخفاء';
    x.textContent = '✕';
    x.addEventListener('click', function () {
      if (data) put(KEY_SEEN, String(data.versionCode || v));
      hide();
    });

    box.appendChild(t); box.appendChild(b); box.appendChild(x);
    document.body.appendChild(box);
    shown = true;
    var fit = function () { if (box) reserve(Math.ceil(box.getBoundingClientRect().height)); };
    fit(); setTimeout(fit, 60);
    window.addEventListener('resize', fit);
    window.addEventListener('orientationchange', fit);
  }

  function check() {
    fetch(BASE + 'version.json?t=' + Date.now(), { cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (d) {
        if (!d) return;
        data = d;
        var cur = String(d.versionCode || d.versionName || '');
        if (!cur) return;
        var seen = num(KEY_SEEN, '');
        if (!seen) { put(KEY_SEEN, cur); return; }          /* أول زيارة: نسجّل ومش بنزعج */
        if (seen === cur) { if (shown) hide(); return; }
        var last = Number(num(KEY_TIME, '0')) || 0;
        if (Date.now() - last < GAP) return;
        put(KEY_TIME, String(Date.now()));
        make();
      })
      .catch(function () {});
  }

  window.SamiAppUpdateCheck = check;   /* للاختبار اليدوي */

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { setTimeout(check, 1500); });
  else setTimeout(check, 1500);
})();
