/*!
 * Ribh Al-Bay' (ربح البيع) language layer: Arabic (default, RTL) / English (LTR).
 *
 * Load order in index.html (classic scripts, before the app bundle):
 *   <script src="/i18n/en-data.js"></script>
 *   <script src="/i18n/ribh-i18n.js"></script>
 *
 * How it works
 * - The chosen language is kept in localStorage under "ribh-lang" ("ar" | "en").
 * - Fresh installs see a one-time picker. People who already used the app
 *   (any "musabqa-deeneya-*" key) stay on Arabic until they switch.
 * - In English the question bank is swapped when the app parses it
 *   (JSON.parse hook, or RibhI18n.localizeQuestions for source builds).
 *   Category / level / period values stay Arabic internally, so no app logic
 *   changes; only what is shown on screen is translated.
 * - All other text on screen is translated as it is rendered, from a fixed
 *   dictionary (window.RIBH_I18N_EN.ui) plus a few patterns.
 * - Switching language reloads the app.
 */
(function () {
  'use strict';
  var KEY = 'ribh-lang';
  var DATA = window.RIBH_I18N_EN || { ui: {}, patterns: [], questions: {} };
  var AR_LETTER = /[ء-ي]/;
  var AR_DIGITS = /[٠-٩٪٫٬]/;

  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function hasExistingData() {
    try {
      for (var i = 0; i < localStorage.length; i++) {
        if ((localStorage.key(i) || '').indexOf('musabqa-deeneya') === 0) return true;
      }
    } catch (e) {}
    return false;
  }
  var deviceIsArabic = /^ar\b/i.test((navigator.languages && navigator.languages[0]) || navigator.language || '');
  var saved = store(KEY);
  var lang = saved === 'en' || saved === 'ar' ? saved : (hasExistingData() ? 'ar' : (deviceIsArabic ? 'ar' : 'en'));
  var needsPicker = !(saved === 'en' || saved === 'ar') && !hasExistingData();
  var EN = lang === 'en';

  // ---------- text translation ----------
  var dict = {};
  Object.keys(DATA.ui || {}).forEach(function (k) { dict[k.trim()] = DATA.ui[k]; });
  var patterns = (DATA.patterns || []).map(function (p) { return [new RegExp(p[0]), p[1]]; });

  function toWesternDigits(s) {
    return s.replace(/[٠-٩]/g, function (d) { return String(d.charCodeAt(0) - 0x0660); })
      .replace(/٪/g, '%').replace(/٫/g, '.').replace(/٬/g, ',');
  }
  function translateCore(t) {
    if (Object.prototype.hasOwnProperty.call(dict, t)) return dict[t];
    for (var i = 0; i < patterns.length; i++) {
      var m = t.match(patterns[i][0]);
      if (m) {
        return patterns[i][1].replace(/\$(\d)/g, function (_, n) {
          var g = (m[+n] || '').trim();
          var tg = translateCore(g);
          return tg != null ? tg : toWesternDigits(g);
        });
      }
    }
    return null;
  }
  /** Translate one string; returns the same string when nothing matches. */
  function text(s) {
    if (!EN || typeof s !== 'string' || !s) return s;
    if (s.indexOf('\n') >= 0) return s.split('\n').map(text).join('\n');
    var lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0];
    var core = s.trim();
    if (!core) return s;
    var out = translateCore(core);
    if (out == null) {
      if (AR_DIGITS.test(core)) return toWesternDigits(s);
      return s;
    }
    return lead + toWesternDigits(out) + trail;
  }

  // ---------- question bank ----------
  var localized = false;
  // UI words win over question options that happen to use the same Arabic word
  function addKey(ar, en) { var k = String(ar || '').trim(); if (k && !Object.prototype.hasOwnProperty.call(dict, k)) dict[k] = en; }
  function localizeQuestions(arr) {
    if (!EN || !Array.isArray(arr) || localized) return arr;
    var Q = DATA.questions || {};
    arr.forEach(function (q) {
      var e = q && Q[String(q.id)];
      if (!e) return;
      // keep a lookup from the Arabic text, for screens that show saved rounds
      addKey(q.question, e.q);
      addKey(q.explanation, e.e);
      (q.options || []).forEach(function (o, i) { if (e.o && e.o[i]) addKey(o, e.o[i]); });
      q.question = e.q;
      if (e.o && e.o.length === (q.options || []).length) q.options = e.o.slice();
      q.explanation = e.e;
    });
    localized = true;
    return arr;
  }
  if (EN) {
    var nativeParse = JSON.parse;
    JSON.parse = function (src, reviver) {
      var r = nativeParse.call(JSON, src, reviver);
      if (!localized && Array.isArray(r) && r.length > 100 && r[0] && r[0].question && r[0].options && r[0].category) {
        localizeQuestions(r);
      }
      return r;
    };
  }

  // ---------- page direction + styles ----------
  var root = document.documentElement;
  if (EN) {
    root.setAttribute('lang', 'en');
    root.setAttribute('dir', 'ltr');
  }
  function addStyle(css) {
    var st = document.createElement('style');
    st.setAttribute('data-ribh-i18n', '');
    st.textContent = css;
    (document.head || root).appendChild(st);
  }
  // The app was designed right-to-left with physical margins; mirror them in English.
  var SP = 'calc(var(--spacing) * ';
  var ltrCss = [
    'html[dir=ltr] .text-right{text-align:left}',
    'html[dir=ltr] .text-left{text-align:right}',
    'html[dir=ltr] .lucide-arrow-left,html[dir=ltr] .lucide-arrow-right{transform:scaleX(-1)}',
    'html[dir=ltr] .mr-1{margin-right:0;margin-left:' + SP + '1)}',
    'html[dir=ltr] .mr-2{margin-right:0;margin-left:' + SP + '2)}',
    'html[dir=ltr] .ml-1{margin-left:0;margin-right:' + SP + '1)}',
    'html[dir=ltr] .ml-2{margin-left:0;margin-right:' + SP + '2)}',
    'html[dir=ltr] .ml-4{margin-left:0;margin-right:' + SP + '4)}',
    'html[dir=ltr] .-ml-4{margin-left:0;margin-right:' + SP + '-4)}',
    'html[dir=ltr] .ml-auto{margin-left:0;margin-right:auto}',
    'html[dir=ltr] .pl-2{padding-left:0;padding-right:' + SP + '2)}',
    'html[dir=ltr] .pl-3{padding-left:0;padding-right:' + SP + '3)}',
    'html[dir=ltr] .pl-4{padding-left:0;padding-right:' + SP + '4)}',
    'html[dir=ltr] .pl-8{padding-left:0;padding-right:' + SP + '8)}',
    'html[dir=ltr] .pr-1{padding-right:0;padding-left:' + SP + '1)}',
    'html[dir=ltr] .pr-2{padding-right:0;padding-left:' + SP + '2)}',
    'html[dir=ltr] .pr-3{padding-right:0;padding-left:' + SP + '3)}',
    'html[dir=ltr] .pr-8{padding-right:0;padding-left:' + SP + '8)}',
    'html[dir=ltr] .pr-10{padding-right:0;padding-left:' + SP + '10)}',
    // fonts: keep the app fonts, they include Latin letters
    'html[dir=ltr] body{letter-spacing:0}'
  ].join('\n');
  var uiCss = [
    '.ribh-lang-pill{display:inline-flex;align-items:center;justify-content:center;gap:.25rem;height:2.25rem;min-width:2.75rem;padding:0 .75rem;border-radius:9999px;border:1px solid #D8CDBB;background:rgba(255,255,255,.75);color:#176B5B;font:800 .85rem/1 Cairo,Tajawal,system-ui,sans-serif;cursor:pointer}',
    '.ribh-lang-card{border-radius:1rem;border:1px solid #D8CDBB;background:#FBF9F4;padding:1rem}',
    '.ribh-lang-card p{margin:0 0 .75rem;font:800 1rem/1.4 Cairo,Tajawal,sans-serif;color:#52645B}',
    '.ribh-lang-row{display:flex;gap:.5rem;flex-wrap:wrap}',
    '.ribh-lang-btn{flex:1 1 8rem;height:2.75rem;border-radius:.75rem;border:1px solid #D8CDBB;background:#fff;color:#52645B;font:800 .95rem/1 Cairo,Tajawal,sans-serif;cursor:pointer}',
    '.ribh-lang-btn[aria-pressed=true]{background:#176B5B;border-color:#176B5B;color:#fff}',
    '.ribh-picker{position:fixed;inset:0;z-index:2147483000;display:flex;align-items:center;justify-content:center;background:rgba(24,59,53,.55);padding:1.5rem}',
    '.ribh-picker-box{width:min(92vw,380px);border-radius:1.5rem;background:#FFF9EC;border:1px solid #D7C79F;padding:1.5rem;text-align:center;box-shadow:0 18px 60px rgba(0,0,0,.2)}',
    '.ribh-picker-box h2{margin:0 0 .25rem;font:800 1.35rem/1.5 Cairo,Tajawal,sans-serif;color:#183B35}',
    '.ribh-picker-box div.sub{margin:0 0 1.25rem;font:700 .95rem/1.5 Tajawal,Cairo,sans-serif;color:#52645B}',
    '.ribh-picker-box button{display:block;width:100%;height:3.25rem;margin-top:.75rem;border-radius:1rem;border:1px solid #D8CDBB;background:#fff;color:#176B5B;font:800 1.1rem/1 Cairo,Tajawal,sans-serif;cursor:pointer}',
    '.ribh-picker-box button.primary{background:#176B5B;border-color:#176B5B;color:#fff}'
  ].join('\n');
  addStyle((EN ? ltrCss + '\n' : '') + uiCss);

  // ---------- DOM translation ----------
  var ATTRS = ['aria-label', 'placeholder', 'title', 'alt'];
  var SKIP = { SCRIPT: 1, STYLE: 1, TEXTAREA: 1, NOSCRIPT: 1 };
  function fixText(node) {
    var p = node.parentNode;
    if (!p || SKIP[p.nodeName] || (p.closest && p.closest('[data-ribh-keep]'))) return;
    var v = node.nodeValue;
    if (!v || !(AR_LETTER.test(v) || AR_DIGITS.test(v))) return;
    var t = text(v);
    if (t !== v) node.nodeValue = t;
  }
  function fixAttrs(el) {
    for (var i = 0; i < ATTRS.length; i++) {
      var a = el.getAttribute && el.getAttribute(ATTRS[i]);
      if (a && AR_LETTER.test(a)) {
        var t = text(a);
        if (t !== a) el.setAttribute(ATTRS[i], t);
      }
    }
  }
  function walk(node) {
    if (node.nodeType === 3) { fixText(node); return; }
    if (node.nodeType !== 1 || SKIP[node.nodeName]) return;
    fixAttrs(node);
    var tw = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, null);
    var n;
    while ((n = tw.nextNode())) {
      if (n.nodeType === 3) fixText(n); else fixAttrs(n);
    }
  }

  // ---------- language controls ----------
  function setLang(l) {
    store(KEY, l);
    if (l !== lang) window.location.reload();
    else closePicker();
  }
  var pickerEl = null;
  function closePicker() { if (pickerEl) { pickerEl.remove(); pickerEl = null; } }
  function showPicker() {
    if (pickerEl || !document.body) return;
    pickerEl = document.createElement('div');
    pickerEl.className = 'ribh-picker';
    pickerEl.setAttribute('data-ribh-keep', '');
    pickerEl.setAttribute('role', 'dialog');
    pickerEl.setAttribute('aria-modal', 'true');
    var first = deviceIsArabic ? 'ar' : 'en';
    pickerEl.innerHTML =
      '<div class="ribh-picker-box">' +
      '<h2 dir="rtl">اختر اللغة</h2><h2>Choose your language</h2>' +
      '<div class="sub">ربح البيع · Ribh Al-Bay\'</div>' +
      '<button type="button" data-l="ar" dir="rtl" class="' + (first === 'ar' ? 'primary' : '') + '">العربية</button>' +
      '<button type="button" data-l="en" class="' + (first === 'en' ? 'primary' : '') + '">English</button>' +
      '</div>';
    pickerEl.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-l]');
      if (b) setLang(b.getAttribute('data-l'));
    });
    document.body.appendChild(pickerEl);
  }

  function makePill() {
    var b = document.createElement('button');
    b.type = 'button';
    b.className = 'ribh-lang-pill';
    b.setAttribute('data-ribh-keep', '');
    b.setAttribute('data-ribh-pill', '');
    b.setAttribute('aria-label', EN ? 'التبديل إلى العربية' : 'Switch to English');
    b.textContent = EN ? 'ع' : 'EN';
    b.addEventListener('click', function () { setLang(EN ? 'ar' : 'en'); });
    return b;
  }
  function makeCard(template) {
    var c = document.createElement('div');
    c.className = 'ribh-lang-card';
    c.setAttribute('data-ribh-keep', '');
    c.setAttribute('data-ribh-card', '');
    c.innerHTML = '<p>' + (EN ? 'Language · اللغة' : 'اللغة · Language') + '</p>' +
      '<div class="ribh-lang-row">' +
      '<button type="button" class="ribh-lang-btn" data-l="ar" aria-pressed="' + (!EN) + '">العربية</button>' +
      '<button type="button" class="ribh-lang-btn" data-l="en" aria-pressed="' + EN + '">English</button></div>';
    if (template && template.className) c.className = template.className + ' ribh-lang-card';
    c.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('button[data-l]');
      if (b) setLang(b.getAttribute('data-l'));
    });
    return c;
  }
  var SETTINGS_LABELS = ['فتح الإعدادات', 'Open settings'];
  var FONT_LABELS = ['حجم الخط', 'Font size'];
  function placeControls() {
    // 1) small switch next to the settings button in the header
    var btns = document.querySelectorAll('button[aria-label]');
    for (var i = 0; i < btns.length; i++) {
      var lab = btns[i].getAttribute('aria-label');
      if (SETTINGS_LABELS.indexOf(lab) >= 0) {
        var parent = btns[i].parentNode;
        if (parent && !parent.querySelector('[data-ribh-pill]')) parent.insertBefore(makePill(), btns[i]);
      }
    }
    // 2) a "Language" card on the settings screen, under "Font size"
    var ps = document.querySelectorAll('p');
    for (var j = 0; j < ps.length; j++) {
      if (FONT_LABELS.indexOf((ps[j].textContent || '').trim()) >= 0) {
        var card = ps[j].parentNode;
        var holder = card && card.parentNode;
        if (holder && !holder.querySelector('[data-ribh-card]')) {
          holder.insertBefore(makeCard(card), card.nextSibling);
        }
      }
    }
  }

  var scheduled = false;
  function schedulePlace() {
    if (scheduled) return;
    scheduled = true;
    (window.requestAnimationFrame || setTimeout)(function () { scheduled = false; placeControls(); });
  }

  function onMutations(list) {
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (EN) {
        if (m.type === 'characterData') fixText(m.target);
        else if (m.type === 'attributes') fixAttrs(m.target);
        else for (var k = 0; k < m.addedNodes.length; k++) walk(m.addedNodes[k]);
      }
    }
    if (document.body) schedulePlace();
  }
  // Watch from the very start, so English text replaces Arabic before it is painted.
  var observer = new MutationObserver(onMutations);
  var opts = { subtree: true, childList: true, characterData: true };
  if (EN) { opts.attributes = true; opts.attributeFilter = ATTRS; }
  observer.observe(root, opts);

  function onReady() {
    if (EN) {
      document.title = text(document.title);
      walk(document.body);
    }
    placeControls();
    if (needsPicker) showPicker();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', onReady);
  else onReady();

  window.RibhI18n = {
    lang: lang,
    isEnglish: EN,
    text: text,
    localizeQuestions: localizeQuestions,
    setLanguage: setLang,
    showPicker: showPicker
  };
})();
