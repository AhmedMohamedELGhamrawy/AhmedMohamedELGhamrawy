// الأساس المشترك: شاشة البداية، المراحل، النجوم، الصوت، ورسالة الفوز
const $ = i => document.getElementById(i);
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const wait = ms => new Promise(r => setTimeout(r, ms));
const K = {
  save: { stars: {}, mute: false }, n: 0, tip: 0, run: 0,
  start(c) {
    this.c = c; try { Object.assign(this.save, JSON.parse(localStorage.getItem(c.key) || '{}')); } catch { }
    document.body.innerHTML = `
<header id="top" hidden><button id="kb">المراحل</button><h2 id="kt"></h2><button id="km"></button></header>
<div id="say" role="status" hidden><span id="ks"></span><button id="kh">مساعدة</button></div>
<main id="g" hidden></main>
<section id="home"><div class="art">${c.art}</div><div class="tx"><p class="lv">${c.course}</p><h1>${c.title}</h1><p>${c.sub}</p><button class="big" id="kp">يلا نلعب</button><div id="map"></div><p class="lnk"><a href="../index.html">كل ألعاب Code for You</a></p></div></section>
<section id="win" role="dialog" aria-modal="true" aria-labelledby="wt" hidden><div><div class="st" id="ws"></div><h2 id="wt"></h2><p id="wp"></p><p class="idea" id="wi"></p>
<a class="cta" id="wc" target="_blank" rel="noopener" href="https://wa.me/201001163559?text=${encodeURIComponent('السلام عليكم، جربنا لعبة «' + c.title + '» وعايز أعرف تفاصيل الدبلومة')}">لبابا وماما: اسألونا على واتساب عن الدبلومة</a>
<div class="row"><button class="big" id="wn">المرحلة اللي بعدها</button><button class="alt" id="wm">كل المراحل</button></div></div></section>`;
    $('kb').onclick = $('wm').onclick = () => this.home(); $('wn').onclick = () => this.open(this.n + 1);
    $('kp').onclick = () => { this.snd('tap'); this.open(this.next()); };
    $('km').onclick = () => { this.save.mute = !this.save.mute; this.keep(); this.mute(); this.snd('tap'); };
    $('kh').onclick = () => { const t = c.levels[this.n].tips; this.say(t[Math.min(this.tip++, t.length - 1)]); };
    $('map').onclick = e => { const b = e.target.closest('[data-l]'); if (b) this.open(+b.dataset.l); };
    this.mute(); const hot = window.claude?.hot; hot?.snapshot(() => $('home').hidden ? { n: this.n } : {});
    const go = d => d && d.n >= 0 ? this.open(d.n) : this.home(); hot?.ready ? hot.ready(go) : go(hot?.data);
  },
  keep() { try { localStorage.setItem(this.c.key, JSON.stringify(this.save)); } catch { } },
  mute() { $('km').textContent = this.save.mute ? 'الصوت مقفول' : 'الصوت شغّال'; $('km').setAttribute('aria-pressed', !this.save.mute); },
  star: y => `<svg viewBox="0 0 24 24" class="${y ? 'y' : ''}" aria-hidden="true"><path d="M12 1.500l3.200 6.900 7.500.9-5.500 5.200 1.400 7.400L12 18.200l-6.600 3.700 1.400-7.400L1.300 9.300l7.500-.9z"/></svg>`,
  next() { const i = this.c.levels.findIndex((_, i) => !this.save.stars[i]); return i < 0 ? 0 : i; },
  show(h) { this.run++; $('home').hidden = !h; $('top').hidden = $('say').hidden = $('g').hidden = h; $('win').hidden = true; },
  home() {
    this.show(true); const up = this.next(); $('kp').textContent = Object.keys(this.save.stars).length ? 'نكمّل اللعب' : 'يلا نلعب';
    $('map').innerHTML = this.c.levels.map((l, i) => `<button data-l="${i}" class="${i === up ? 'next' : ''}"><b>${i + 1}</b>${l.name}<span class="st">${[1, 2, 3].map(j => this.star(j <= (this.save.stars[i] || 0))).join('')}</span></button>`).join('');
  },
  open(i) { this.n = i; this.tip = 0; this.bad = 0; this.show(false); $('kt').textContent = `${i + 1}. ${this.c.levels[i].name}`; this.say(this.c.levels[i].ask); $('g').scrollTop = 0; $('g').innerHTML = ''; this.c.open(this.c.levels[i], i, $('g')); },
  say(t, k = '') { $('ks').textContent = t; $('say').className = k; if (k === 'bad') this.snd('bad'); },
  oops(t) { this.bad++; this.say(t, 'bad'); },
  async win(text) {
    const tok = this.run, L = this.c.levels[this.n], end = this.n === this.c.levels.length - 1, st = this.bad < 1 ? 3 : this.bad < 4 ? 2 : 1;
    this.save.stars[this.n] = Math.max(st, this.save.stars[this.n] || 0); this.keep(); this.say('برافو!', 'good'); this.snd('win'); await wait(1300); if (tok !== this.run) return;
    $('ws').innerHTML = [1, 2, 3].map(i => this.star(i <= st)).join(''); $('wt').textContent = end ? 'خلّصنا اللعبة كلها!' : 'شغل ممتاز!'; $('wp').textContent = text || ''; $('wi').textContent = L.idea; $('wc').hidden = !end; $('wn').hidden = end;
    $('win').hidden = false; (end ? $('wm') : $('wn')).focus();
  },
  tone(f, t = 0, d = .12, type = 'triangle', v = .15, f2) {
    if (this.save.mute) return; try {
      const a = this.ac ||= new AudioContext(); if (a.state === 'suspended') a.resume(); const o = a.createOscillator(), g = a.createGain(), s = a.currentTime + t;
      o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d); g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(a.destination); o.start(s); o.stop(s + d);
    } catch { }
  },
  snd(k) {
    if ((k === 'tap' || k === 'del') && $('say').className === 'bad') this.say(this.c.levels[this.n].ask);
    if (k === 'tap') this.tone(520, 0, .07, 'square', .05, 760); if (k === 'del') this.tone(420, 0, .1, 'square', .05, 200); if (k === 'bad') this.tone(220, 0, .3, 'sawtooth', .08, 100); if (k === 'ok') [880, 1175].forEach((f, i) => this.tone(f, i * .08, .16));
    if (k === 'win') [523, 659, 784, 1047, 784, 1047].forEach((f, i) => this.tone(f, i * .12, .25)); if (k === 'duck') [0, .22].forEach(t => this.tone(640, t, .16, 'sawtooth', .12, 330)); if (k === 'roll') [0, 1, 2, 3, 4].forEach(i => this.tone(200 + i * 60, i * .06, .05, 'square', .06));
  }
};
