/* عدّاد موحّد: القراءة من ملف ثابت (counters.json) جنب السكربت، والكتابة بس هي اللي بتلمس Worker.
   كل قراءة من Worker بتتحسب على حصة كلاود فلير اليومية (١٠٠ ألف طلب للحساب كله) — الملف الثابت بيوفرها.
   مفيش رقم كاذب (لو الملف مش موجود → «—»)، الزائر مرة في اليوم، والوكلاء (?internal=1) مايتعدّوش. */
(function () {
  'use strict';
  var me = document.currentScript;
  var key = (me && me.getAttribute('data-site')) || '';
  if (!key) return;
  var W = 'https://sami-counters.samisaleh875.workers.dev';
  var SRC = ((me && me.src) || location.href).replace(/[?#].*$/, '').replace(/[^/]*$/, '') + 'counters.json';
  var BOT = /bot|crawl|spider|headless|puppeteer|playwright|selenium|phantom|lighthouse|pagespeed|pingdom|uptime|curl|wget|python|axios|node-fetch|go-http|okhttp|preview|facebookexternalhit|slackbot|telegrambot/i;
  var internal = /[?&](internal|me|owner)=1/.test(location.search) || navigator.webdriver;
  function day() { try { return new Date(Date.now() + 7200000).toISOString().slice(0, 10); } catch (e) { return ''; } }
  function num(n) { try { return Number(n || 0).toLocaleString('ar-EG'); } catch (e) { return String(n); } }
  var wrap = document.createElement('span');
  wrap.className = 'sami-counts';
  wrap.style.cssText = 'display:none;font-size:13px;opacity:.85;margin:0 .35rem;white-space:nowrap';
  wrap.innerHTML = '<span class="sc-v">—</span> زائر · <span class="sc-d">—</span> تحميل';
  var vEl, dEl;
  function paint(v, d) {
    if (v == null) return;
    vEl.textContent = num(v);
    dEl.textContent = (d == null ? '—' : num(d));
    wrap.style.display = 'inline-block';
  }
  function mount() {
    vEl = wrap.querySelector('.sc-v'); dEl = wrap.querySelector('.sc-d');
    var f = document.querySelector('footer');
    var host = document.querySelector('[data-sami-counters]') || f;
    if (host) host.appendChild(wrap); else document.body.appendChild(wrap);
    read();
    if (!internal && !BOT.test(navigator.userAgent)) pingOnce();
  }
  /* القراءة من ملف ثابت على نفس الموقع: صفر طلبات على Worker */
  function read() {
    fetch(SRC, { cache: 'no-store' }).then(function (r) { return r.ok ? r.json() : null; }).then(function (j) {
      if (!j) return;
      paint(j.views != null ? j.views : j.total, j.downloads != null ? j.downloads : j.dl);
    }).catch(function () { /* فشل = «—» ومخفي، مفيش صفر كاذب */ });
  }
  /* الكتابة مرة واحدة في اليوم، والرد بيجيب الأرقام الطازة فنعرضها */
  function pingOnce() {
    var k = 'sc_hit_v1', t = day();
    try { if (localStorage.getItem(k) === t) return; localStorage.setItem(k, t); } catch (e) {}
    fetch(W + '/api/count?site=' + encodeURIComponent(key) + '&hit=1', { mode: 'cors', cache: 'no-store' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { if (j && j.total != null) paint(j.total, j.dlTotal != null ? j.dlTotal : j.downloads); })
      .catch(function () {});
  }
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('a[href]');
    if (!a) return;
    if (!/\.apk(\?|#|$)/i.test(a.getAttribute('href') || '')) return;
    if (internal || BOT.test(navigator.userAgent)) return;
    fetch(W + '/api/count?site=' + encodeURIComponent(key) + '&hit=1&type=download', { mode: 'cors', cache: 'no-store' }).catch(function () {});
  }, true);
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount); else mount();
})();
