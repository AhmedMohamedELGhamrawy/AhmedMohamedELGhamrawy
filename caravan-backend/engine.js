// محرك سباق القافلة: دالة واحدة بلا مكتبات، تعمل داخل عقدة Code في n8n وفي الاختبار المحلي.
// rows: صفوف المجموعة {k, grp, kind, v}. ترجع {res, writes}.
function engine(req, rows, now, CONTENT, START_DAY) {
  const LIMIT = 60, GRACE = 4, MAX_PLAYERS = 40, TRIES = 3, HINT_COST = 20, FREE = 2, READ = 30; // تلميحان ظاهران من البداية
  const writes = [];
  const out = (res) => ({ res, writes });
  const fail = (error) => out({ ok: false, error });
  const put = (k, kind, grp, v) => writes.push({ k, kind, grp, v: JSON.stringify(v) });

  const sha = (s) => {
    const K = [], H = []; let n = 2;
    const fr = (x) => ((x - Math.floor(x)) * 4294967296) | 0;
    while (K.length < 64) { let p = true; for (let i = 2; i * i <= n; i++) if (n % i === 0) { p = false; break; } if (p) { if (H.length < 8) H.push(fr(Math.sqrt(n))); K.push(fr(Math.cbrt(n))); } n++; }
    const b = Array.from(unescape(encodeURIComponent(s))).map((c) => c.charCodeAt(0)), L = b.length * 8;
    b.push(128); while (b.length % 64 !== 56) b.push(0);
    for (let i = 7; i >= 0; i--) b.push(i > 3 ? 0 : (L >>> (i * 8)) & 255);
    const r = (x, c) => (x >>> c) | (x << (32 - c));
    for (let o = 0; o < b.length; o += 64) {
      const w = []; for (let i = 0; i < 16; i++) w[i] = (b[o + i * 4] << 24) | (b[o + i * 4 + 1] << 16) | (b[o + i * 4 + 2] << 8) | b[o + i * 4 + 3];
      for (let i = 16; i < 64; i++) { const x = w[i - 15], y = w[i - 2]; w[i] = (w[i - 16] + (r(x, 7) ^ r(x, 18) ^ (x >>> 3)) + w[i - 7] + (r(y, 17) ^ r(y, 19) ^ (y >>> 10))) | 0; }
      let [a, c, d, e, f, g, h, j] = H;
      for (let i = 0; i < 64; i++) {
        const t = (j + (r(f, 6) ^ r(f, 11) ^ r(f, 25)) + ((f & g) ^ (~f & h)) + K[i] + w[i]) | 0;
        const u = ((r(a, 2) ^ r(a, 13) ^ r(a, 22)) + ((a & c) ^ (a & d) ^ (c & d))) | 0;
        j = h; h = g; g = f; f = (e + t) | 0; e = d; d = c; c = a; a = (t + u) | 0;
      }
      [a, c, d, e, f, g, h, j].forEach((x, i) => { H[i] = (H[i] + x) | 0; });
    }
    return H.map((x) => (x >>> 0).toString(16).padStart(8, '0')).join('');
  };
  const rnd = (len, abc) => {
    let a; try { a = Array.from(crypto.getRandomValues(new Uint32Array(len))); } catch (e) { a = Array.from({ length: len }, () => Math.floor(Math.random() * 4294967296)); }
    return a.map((x) => abc[x % abc.length]).join('');
  };
  const ABC = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789', HEX = '0123456789abcdef';
  const hashPin = (salt, pin) => { let h = salt + ':' + pin; for (let i = 0; i < 50; i++) h = sha(h); return h; };

  // ---------- الأيام بتوقيت القاهرة ----------
  const dayOf = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Cairo', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));
  const num = (d) => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
  const str = (n) => new Date(n * 864e5).toISOString().slice(0, 10);
  const today = dayOf(now), tn = num(today);
  const weekStart = tn - ((new Date(tn * 864e5).getUTCDay() + 1) % 7); // الأسبوع يبدأ السبت
  const idx = (d) => (((num(d) - num(START_DAY)) % CONTENT.length) + CONTENT.length) % CONTENT.length;
  // الثواني حتى منتصف الليل: نبحث عن أول لحظة يتغير فيها التاريخ (يراعي التوقيت الصيفي)
  let lo = 0, hi = 90000; while (hi - lo > 1) { const m = (lo + hi) >> 1; if (dayOf(now + m * 1000) === today) lo = m; else hi = m; }

  const clean = (s) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e\u2066-\u2069<>]/g, '').replace(/\s+/g, ' ').trim();
  const norm = (s) => clean(s).replace(/[\u064b-\u065f\u0670\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ؤ/g, 'و').replace(/ئ/g, 'ي').replace(/ء/g, '').toLowerCase();
  const normWord = (s) => norm(s).replace(/^(سوره|غزوه|النبي|سيدنا|نبي الله) /, '').replace(/ عليه السلام$/, '').replace(/ /g, '');
  const digits = (s) => String(s == null ? '' : s).replace(/[٠-٩]/g, (c) => c.charCodeAt(0) - 1632).replace(/[۰-۹]/g, (c) => c.charCodeAt(0) - 1776);

  // ---------- قراءة الصفوف ----------
  const grp = clean(req.g).toUpperCase();
  const mine = rows.filter((r) => r && r.k && r.grp === grp).map((r) => ({ k: r.k, kind: r.kind, v: JSON.parse(r.v) }));
  const group = mine.find((r) => r.kind === 'group');
  const players = mine.filter((r) => r.kind === 'player').map((r) => r.v);
  const photos = mine.filter((r) => r.kind === 'photo').map((r) => r.v);
  const plays = mine.filter((r) => r.kind === 'play').map((r) => r.v);

  // ---------- الدخول ----------
  if (req.a === 'create' || req.a === 'join') {
    const name = clean(req.n), pin = digits(req.pin);
    if (name.length < 2 || name.length > 16) return fail('name');
    if (!/^\d{4}$/.test(pin)) return fail('pin');
    const addPlayer = (G, count) => {
      const salt = rnd(16, HEX), token = rnd(32, HEX);
      const p = { id: rnd(8, HEX), n: name, c: count % 12, salt, pin: hashPin(salt, pin), tok: [sha(token)], bad: 0, lock: 0, at: now };
      put('p:' + G + ':' + p.id, 'player', G, p);
      return { ok: true, g: G, id: p.id, n: name, token };
    };
    if (req.a === 'create') {
      const title = clean(req.t);
      if (title.length < 2 || title.length > 24) return fail('title');
      const G = rnd(6, ABC);
      put('g:' + G, 'group', G, { t: title, at: now });
      return out(addPlayer(G, 0));
    }
    if (!group) return fail('group');
    const p = players.find((x) => norm(x.n) === norm(name));
    if (!p) {
      if (!req.ok) return fail('new');
      if (players.length >= MAX_PLAYERS) return fail('full');
      return out(addPlayer(grp, players.length));
    }
    if (p.lock > now) return fail('locked');
    const key = 'p:' + grp + ':' + p.id;
    if (hashPin(p.salt, pin) !== p.pin) {
      p.bad = (p.bad || 0) + 1; if (p.bad >= 5) { p.bad = 0; p.lock = now + 15 * 6e4; }
      put(key, 'player', grp, p); return fail(p.lock > now ? 'locked' : 'wrong');
    }
    const token = rnd(32, HEX);
    p.bad = 0; p.tok = [sha(token)].concat(p.tok || []).slice(0, 5); put(key, 'player', grp, p);
    return out({ ok: true, g: grp, id: p.id, n: p.n, token, ph: p.ph || 0 });
  }

  const me = players.find((x) => x.id === req.id);
  if (!group || !me || !req.token || !(me.tok || []).includes(sha(String(req.token)))) return fail('auth');

  // ---------- النقط والترتيب ----------
  const total = (d) => d.sc.reduce((a, b) => a + b, 0) + (d.bonus || 0);
  const doneDays = (id) => new Set(plays.filter((d) => d.id === id && d.done).map((d) => num(d.day)));
  const streakTo = (set, n) => { let c = 0; while (set.has(n - c)) c++; return c; };
  const state = () => {
    const list = players.map((p) => {
      const my = plays.filter((d) => d.id === p.id), set = doneDays(p.id), t = my.find((d) => d.day === today);
      const hist = []; for (let n = tn - 6; n <= tn; n++) { const d = my.find((x) => num(x.day) === n); hist.push(d ? total(d) : null); }
      return {
        id: p.id, n: p.n, c: p.c, ph: p.ph || 0,
        d: t ? total(t) : 0, st: !t ? 0 : t.done ? 2 : 1,
        w: my.filter((d) => num(d.day) >= weekStart && num(d.day) <= tn).reduce((a, d) => a + total(d), 0),
        a: my.reduce((a, d) => a + total(d), 0),
        s: set.has(tn) ? streakTo(set, tn) : streakTo(set, tn - 1),
        days: set.size, best: my.reduce((a, d) => Math.max(a, total(d)), 0), hist,
      };
    });
    return { t: group.v.t, g: grp, day: today, lv: CONTENT[idx(today)].l || 2, ls: CONTENT[idx(today)].v ? 1 : 0, wd: tn - weekStart + 1, left: hi, players: list };
  };
  if (req.a === 'state') return out({ ok: true, state: state() });
  // الصور في صفوف منفصلة، وتُطلب مرة واحدة فقط عند تغيّرها
  if (req.a === 'photos') return out({ ok: true, photos: photos.filter((f) => Array.isArray(req.ids) && req.ids.includes(f.id)) });
  if (req.a === 'photo') {
    const img = String(req.img || '');
    if (img.length > 15000 || !/^data:image\/jpeg;base64,\/9j\/[A-Za-z0-9+/]+=*$/.test(img)) return fail('img');
    me.ph = now; put('p:' + grp + ':' + me.id, 'player', grp, me); put('f:' + grp + ':' + me.id, 'photo', grp, { id: me.id, v: now, img });
    return out({ ok: true, ph: now, state: state() });
  }
  if (!me.ph) return fail('photo'); // لا لعب بلا صورة

  // ---------- تحدي اليوم ----------
  // من بدأ قبل منتصف الليل يكمل يومه نفسه لنصف ساعة
  let day = today;
  const wants = clean(req.day);
  if (wants && wants !== today && num(wants) === tn - 1) {
    const y = plays.find((d) => d.id === me.id && d.day === wants && !d.done);
    if (y && now - y.t0 < 30 * 6e4) day = wants;
  }
  const C = CONTENT[idx(day)], pkey = 'd:' + grp + ':' + me.id + ':' + day;
  let P = plays.find((d) => d.id === me.id && d.day === day);
  const save = () => put(pkey, 'play', grp, P);

  // ترتيب الخلط نفسه لكل اللاعبين في اليوم الواحد
  const mix = (items, salt) => {
    const o = items.map((_, i) => i); let h = sha(START_DAY + day + salt), j = 0;
    for (let i = o.length - 1; i > 0; i--) { const r = parseInt(h.substr((j++ * 4) % 60, 4), 16) % (i + 1); [o[i], o[r]] = [o[r], o[i]]; }
    if (o.every((x, i) => items[x] === items[i])) o.push(o.shift());
    return o;
  };
  const order = mix(C.e.i, 'e');
  const puzzle = () => {
    const s = P.s, base = { s, day, lv: C.l || 2, left: Math.max(0, LIMIT - (now - P.t[s]) / 1000), limit: LIMIT };
    if (s === 0) return { ...base, title: C.e.t, items: order.map((i) => C.e.i[i]) };
    return { ...base, cat: C.w.c, len: C.w.a.split(' ').map((x) => x.length), hints: hintList(), more: P.h + FREE < 4, tries: TRIES - P.g };
  };
  const hintList = () => { const l = C.w.h.slice(0, Math.min(P.h + FREE, 3)); if (P.h + FREE > 3) l.push('أول حرف: ' + C.w.a[0]); return l; };
  const reveal = (s) => {
    const r = { s, pts: P.sc[s], ok: !!P.ok[s] };
    if (s === 0) return { ...r, ans: C.e.i, mine: P.m[0], title: C.e.t, fact: C.e.f, src: C.e.src };
    return { ...r, ans: C.w.a, cat: C.w.c, fact: C.w.f, src: C.w.src };
  };
  const summary = () => ({ done: true, day, sc: P.sc, oks: P.ok, bonus: P.bonus, total: total(P), streak: streakTo(doneDays(me.id), num(day)), reveals: [0, 1].map(reveal), state: state() });

  const fresh = () => { P = { id: me.id, day, s: 0, t0: now, t: [], sc: [], ok: [], m: [], h: 0, g: 0, done: false, bonus: 0 }; plays.push(P); };
  // ---------- درس اليوم: الأسئلة مقفولة حتى يُشاهد المقطع أو يُقرأ الملخص ----------
  if (C.v && (req.a === 'lesson' || req.a === 'seen')) {
    if (!P) { fresh(); save(); }
    // أقل زمن مقبول منذ فتح الدرس: المقطع بسرعة ١٫٥ على الأكثر، أو نصف دقيقة للملخص
    const need = { v: Math.floor((C.v.e - C.v.s) * 0.6), r: READ }, gone = (now - P.t0) / 1000;
    if (req.a === 'seen' && !P.seen) {
      if (!need[req.how]) return fail('bad');
      if (gone < need[req.how]) return out({ ok: false, error: 'early', wait: Math.ceil(need[req.how] - gone) });
      P.seen = req.how; save();
    }
    return out({ ok: true, seen: P.seen || (P.t.length ? 'v' : ''), lesson: { ...C.v, day, of: CONTENT.length, read: READ } });
  }
  if (req.a === 'start') {
    if (C.v && !(P && (P.done || P.seen || P.t.length))) return fail('lesson');
    if (!P) fresh();
    if (P.done) return out({ ok: true, ...summary() });
    if (!P.t[P.s]) { P.t[P.s] = now; save(); }
    return out({ ok: true, puzzle: puzzle(), sc: P.sc });
  }
  if (!P) return fail('nostart');
  const s = Number(req.s);
  if (req.a === 'hint') {
    if (P.done || s !== 1 || P.s !== 1 || !P.t[1]) return fail('stage');
    if (P.h + FREE < 4 && Number(req.h) === P.h + FREE - 1) { P.h++; save(); }
    return out({ ok: true, puzzle: puzzle() });
  }
  if (req.a === 'answer') {
    if (!(s === 0 || s === 1)) return fail('stage');
    const after = () => ({ ok: true, reveal: reveal(s), sc: P.sc, last: s === 1, ...(s === 1 && P.done ? summary() : {}) });
    if (s < P.s) return out(after()); // إعادة إرسال بعد انقطاع: النتيجة نفسها بلا احتساب جديد
    if (s !== P.s || !P.t[s]) return fail('stage');
    const sec = (now - P.t[s]) / 1000, late = sec > LIMIT + GRACE;
    const speed = Math.round(50 * Math.max(0, Math.min(1, (LIMIT - sec) / LIMIT)));
    let pts = 0, good = false;
    if (s === 0) {
      const src = C.e.i, n = src.length;
      const v = Array.isArray(req.v) ? req.v.slice(0, n).map(Number) : [];
      if (v.some((x) => !Number.isInteger(x) || x < 0 || x >= n) || new Set(v).size !== v.length) return fail('bad');
      const words = v.map((i) => src[order[i]]);
      const hit = late ? 0 : words.filter((w, i) => w === src[i]).length;
      good = hit === n; pts = Math.round((100 * hit) / n) + (good ? speed : 0); P.m[0] = words;
    } else {
      const guess = normWord(req.v);
      if (!late && !guess && !req.end) return fail('bad');
      good = !late && [C.w.a].concat(C.w.alt).some((w) => normWord(w) === guess);
      if (!good) {
        P.g++;
        if (!late && !req.end && P.g < TRIES) { save(); return out({ ok: true, miss: true, puzzle: puzzle() }); }
      } else pts = Math.max(20, 100 - HINT_COST * P.h - 10 * P.g) + speed;
    }
    P.sc[s] = pts; P.ok[s] = good; P.s = s + 1;
    if (P.s === 2) {
      P.done = true;
      P.bonus = Math.min(50, 10 * streakTo(doneDays(me.id), num(day) - 1));
    }
    save();
    return out(after());
  }
  return fail('action');
}
if (typeof module !== 'undefined') module.exports = engine;
