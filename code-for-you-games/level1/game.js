// الواجهة: البلوكات والسحب والتشغيل والأصوات
{
  const $ = i => document.getElementById(i);
  const I = {
    go: '<path d="M12 20V5M5 11l7-7 7 7"/>', left: '<path d="M8 5L3 10l5 5"/><path d="M3 10h11a6 6 0 0 1 6 6v4"/>', right: '<path d="M16 5l5 5-5 5"/><path d="M21 10H10a6 6 0 0 0-6 6v4"/>',
    repeat: '<path d="M4 12a8 8 0 0 1 14-5l2 2M20 12a8 8 0 0 1-14 5l-2-2"/><path d="M20 4v5h-5M4 20v-5h5"/>', pick: '<path d="M12 3v10M7 9l5 5 5-5M4 20h16"/>', drop: '<path d="M4 12h12M12 7l5 5-5 5M20 4v16"/>',
    horn: '<path d="M4 10v4h3l6 5V5L7 10zM17 9a4 4 0 0 1 0 6M19.500 6a8 8 0 0 1 0 12"/>', bell: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 1H4zM10 21h4"/>',
    x: '<path d="M6 6l12 12M18 6L6 18"/>', undo: '<path d="M15 5l5 5-5 5M20 10H9a5 5 0 0 0 0 10h4"/>', trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>', back: '<path d="M4 5h6v6H4zM14 5h6v6h-6zM4 15h6v5H4zM14 15h6v5h-6z"/>',
    snd: '<path d="M4 10v4h3l6 5V5L7 10zM17 9a4 4 0 0 1 0 6"/>', off: '<path d="M4 10v4h3l6 5V5L7 10zM17 10l4 4M21 10l-4 4"/>'
  };
  const ic = n => `<svg viewBox="0 0 24 24" aria-hidden="true">${I[n]}</svg>`;
  const STAR = y => `<svg viewBox="0 0 24 24" class="${y ? 'y' : ''}" aria-hidden="true"><path d="M12 1.500l3.200 6.900 7.500.9-5.500 5.200 1.400 7.400L12 18.200l-6.600 3.700 1.400-7.400L1.300 9.300l7.500-.9z"/></svg>`;
  const NAME = { go: 'تحرّك خطوة', left: 'لِفّ شمال', right: 'لِفّ يمين', repeat: 'كرّر', pick: 'خد الساندوتش', drop: 'سلّم الساندوتش', horn: 'زمّر' };
  const HAT = { flag: 'لما نشغّل', up: 'لما ندوس', left: 'لما ندوس', right: 'لما ندوس', bell: 'لما ندوس' };
  const PAD = { left: 'left', up: 'go', right: 'right', bell: 'bell' };
  const arrow = { up: '<path d="M12 20V5M5 11l7-7 7 7"/>', left: '<path d="M20 12H5M11 5l-7 7 7 7"/>', right: '<path d="M4 12h15M13 5l7 7-7 7"/>', bell: I.bell };
  const icA = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${arrow[k]}</svg>`;

  const KEY = 'cfy-robot-1';
  let save = { stars: {}, mute: false, fast: false, progs: {} };
  try { save = Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch { }
  const store = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch { } };

  let n = 0, L = LEVELS[0], prog = {}, cur = null, sel = null, hist = [], uid = 1, running = 0, sim = null, busy = false, queue = [], tip = 0, mode = 'edit';
  const node = v => Array.isArray(v) ? { id: uid++, t: 'repeat', n: v[1], body: v[2].map(node) } : { id: uid++, t: v };
  const plain = l => l.map(b => b.t === 'repeat' ? ['repeat', b.n, plain(b.body)] : b.t);
  const count = l => l.reduce((a, b) => a + 1 + (b.body ? count(b.body) : 0), 0);
  const total = () => Object.values(prog).reduce((a, l) => a + count(l), 0);
  const listKey = new Map(); // رقم القايمة ← القايمة نفسها
  function find(id, l) { // القايمة اللي فيها البلوك ومكانه
    for (const list of l ? [l] : Object.values(prog)) for (let i = 0; i < list.length; i++) {
      if (list[i].id === id) return { list, i, b: list[i] };
      if (list[i].body) { const r = find(id, list[i].body); if (r) return r; }
    }
  }
  const dump = () => Object.fromEntries(Object.entries(prog).map(([k, l]) => [k, plain(l)]));
  const load = d => { prog = Object.fromEntries((L.hats || ['flag']).map(k => [k, ((d || {})[k] || []).map(node)])); };
  function remember() { hist.push(JSON.stringify(dump())); if (hist.length > 60) hist.shift(); }
  function changed() { save.progs[n] = dump(); store(); draw(); }

  // الصوت
  let ac; const tone = (f, t = 0, d = .12, type = 'triangle', v = .16, f2) => {
    if (save.mute) return; try {
      ac ||= new AudioContext(); if (ac.state === 'suspended') ac.resume(); const o = ac.createOscillator(), g = ac.createGain(), s = ac.currentTime + t;
      o.type = type; o.frequency.setValueAtTime(f, s); if (f2) o.frequency.exponentialRampToValueAtTime(f2, s + d);
      g.gain.setValueAtTime(v, s); g.gain.exponentialRampToValueAtTime(.001, s + d); o.connect(g).connect(ac.destination); o.start(s); o.stop(s + d);
    } catch { }
  };
  const snd = { snap: () => tone(520, 0, .07, 'square', .06, 760), del: () => tone(420, 0, .1, 'square', .05, 200), go: () => tone(300, 0, .13, 'sine', .14, 390), turn: () => tone(440, 0, .1, 'sine', .1, 560), star: () => [880, 1175, 1568].forEach((f, i) => tone(f, i * .07, .2)), bad: () => tone(220, 0, .35, 'sawtooth', .1, 90), horn: () => { tone(466, 0, .16, 'square', .1); tone(466, .2, .26, 'square', .1); }, win: () => [523, 659, 784, 1047, 784, 1047].forEach((f, i) => tone(f, i * .12, .26)) };

  // رسم البلوكات
  function say(t, bad) { $('say').textContent = t; $('say').classList.toggle('bad', !!bad); }
  const face = (b, inProg) => b.t === 'repeat'
    ? `${ic('repeat')}كرّر ${inProg ? `<span class="step"><button data-n="1" aria-label="زوّد الرقم">+</button><b>${b.n}</b><button data-n="-1" aria-label="قلّل الرقم">−</button></span>` : ''}مرات`
    : ic(b.t) + NAME[b.t];
  function listHtml(list) {
    const k = listKey.size; listKey.set(k, list); let h = '';
    const mark = i => cur && cur.list === list && cur.i === i && mode === 'edit' ? '<div class="here"></div>' : '';
    list.forEach((b, i) => {
      const s = sel === b.id && mode === 'edit' ? `<button class="x" data-del="${b.id}" aria-label="امسح البلوك">${ic('x')}</button>` : '';
      const one = `<div class="b ${b.t}${s ? ' sel' : ''}" data-id="${b.id}" tabindex="0" role="button">${face(b, true)}${s}</div>`;
      h += mark(i) + (b.body ? `<div class="loop" data-loop="${b.id}">${one}${listHtml(b.body)}<div class="foot" data-foot="${b.id}"></div></div>` : one);
    });
    return `<div class="list" data-list="${k}">${h}${mark(list.length)}</div>`;
  }
  function draw() {
    listKey.clear();
    const keys = Object.keys(prog);
    $('scripts').className = keys.length > 1 ? 'many' : '';
    $('scripts').innerHTML = keys.map(k => `<div class="script"><div class="b hat" data-hat="${k}" tabindex="0" role="button">${HAT[k]} ${k === 'flag' ? '' : icA(k)}</div>${listHtml(prog[k])}</div>`).join('');
    const t = total();
    $('count').textContent = L.max ? `${t} من ${L.max} بلوكات` : t ? 'ندوس على أي بلوك عشان نمسحه، أو نسحبه لمكان تاني' : 'ندوس على البلوكات اللي فوق بالترتيب';
    $('pal').innerHTML = L.blocks.map(t => `<div class="b ${t}" data-new="${t}" tabindex="0" role="button">${face({ t })}</div>`).join('');
    $('run').textContent = mode === 'edit' ? (L.live ? 'شغّل ونلعب' : 'شغّل') : L.live ? 'البلوكات' : 'وقّف';
    $('undo').disabled = !hist.length || mode !== 'edit'; $('clear').disabled = !t || mode !== 'edit'; $('hint').disabled = mode !== 'edit';
    $('desk').style.opacity = 1;
  }
  const mk = t => t === 'repeat' ? { id: uid++, t, n: 2, body: [] } : { id: uid++, t };
  function room() {
    if (!L.max || total() < L.max) return true;
    say(`معانا ${L.max} بلوكات بس. نشوف إيه اللي بيتكرر ونحطه جوه «كرّر».`, true); snd.bad(); return false;
  }
  function insert(b, list, i) {
    list.splice(i, 0, b); sel = null; cur = b.body ? { list: b.body, i: b.body.length } : { list, i: i + 1 }; snd.snap();
  }
  function add(t) { if (mode !== 'edit' || !room()) return; remember(); insert(mk(t), cur.list, cur.i); changed(); show(); }
  const show = () => document.querySelector('.here')?.scrollIntoView({ block: 'nearest' });
  function del(id) { const f = find(id); if (!f) return; remember(); f.list.splice(f.i, 1); cur = { list: f.list, i: f.i }; sel = null; snd.del(); changed(); }

  // اللمس والسحب
  let drag = null;
  function press(e, el) {
    if (e.target.closest('.step,.x') || mode !== 'edit') return;
    if (el.dataset.hat) return;
    drag = { el, x: e.clientX, y: e.clientY, nw: el.dataset.new, id: +el.dataset.id, on: false, pid: e.pointerId };
  }
  $('desk').addEventListener('pointerdown', e => { const el = e.target.closest('.b'); if (el && e.button === 0) press(e, el); });
  addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.pid) return;
    if (!drag.on) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 9) return;
      if (drag.nw && !room()) { drag = null; return; }
      drag.on = true; const src = !drag.nw && drag.el.closest('.loop')?.dataset.loop == drag.id ? drag.el.closest('.loop') : drag.el, r = src.getBoundingClientRect();
      drag.g = src.cloneNode(true); drag.g.classList.add('ghost'); drag.g.style.width = r.width + 'px'; document.body.append(drag.g); drag.ox = drag.x - r.left; drag.oy = drag.y - r.top; drag.src = src;
      if (!drag.nw) src.classList.add('gone');
    }
    drag.g.style.transform = `translate(${e.clientX - drag.ox}px,${e.clientY - drag.oy}px)`;
    const p = $('prog').getBoundingClientRect(); drag.to = null; document.querySelectorAll('.here').forEach(h => h.remove());
    if (e.clientX < p.left || e.clientX > p.right || e.clientY < p.top || e.clientY > p.bottom) return;
    let best = null; // أعمق قايمة تحت الصباع، أو أقرب واحدة
    for (const l of document.querySelectorAll('#scripts .list')) {
      if (drag.src.contains(l)) continue; const r = l.getBoundingClientRect();
      const inY = e.clientY >= r.top - 6 && e.clientY <= r.bottom + 6, d = inY && e.clientX >= r.left - 60 && e.clientX <= r.right + 6 ? 0 : 40 + Math.hypot(Math.max(r.left - e.clientX, 0, e.clientX - r.right), Math.max(r.top - e.clientY, 0, e.clientY - r.bottom));
      if (!best || d <= best.d) best = { l, d };
    }
    const kids = [...best.l.children], i = kids.findIndex(c => { const r = c.getBoundingClientRect(); return e.clientY < r.top + r.height / 2; });
    drag.to = { list: listKey.get(+best.l.dataset.list), i: i < 0 ? kids.length : i };
    const m = document.createElement('div'); m.className = 'here'; best.l.insertBefore(m, i < 0 ? null : kids[i]);
  });
  function drop(e, cancel) {
    if (!drag || e.pointerId !== drag.pid) return; const d = drag; drag = null;
    if (!d.on) { if (!cancel) tap(d.el); return; }
    d.g.remove();
    if (cancel) return draw();
    if (d.nw) { if (d.to) { remember(); insert(mk(d.nw), d.to.list, d.to.i); } return changed(); }
    const f = find(d.id); remember(); f.list.splice(f.i, 1);
    if (d.to) { if (d.to.list === f.list && d.to.i > f.i) d.to.i--; insert(f.b, d.to.list, d.to.i); if (f.b.body) cur = { list: d.to.list, i: d.to.i + 1 }; }
    else { cur = { list: f.list, i: f.i }; sel = null; snd.del(); }
    changed();
  }
  addEventListener('pointerup', e => drop(e)); addEventListener('pointercancel', e => drop(e, true));
  function tap(el) {
    if (mode !== 'edit') return;
    if (el.dataset.new) return add(el.dataset.new);
    if (el.dataset.hat) { cur = { list: prog[el.dataset.hat], i: prog[el.dataset.hat].length }; sel = null; return draw(); }
    const f = find(+el.dataset.id); if (!f) return;
    if (sel === f.b.id) { sel = null; cur = { list: f.list, i: f.i + 1 }; } else { sel = f.b.id; cur = f.b.body ? { list: f.b.body, i: f.b.body.length } : { list: f.list, i: f.i + 1 }; }
    draw();
  }
  $('prog').addEventListener('click', e => {
    if (mode !== 'edit') return; const t = e.target;
    const s = t.closest('[data-n]'); if (s) { const f = find(+s.closest('.b').dataset.id); remember(); f.b.n = Math.min(10, Math.max(1, f.b.n + +s.dataset.n)); snd.snap(); return changed(); }
    const x = t.closest('[data-del]'); if (x) return del(+x.dataset.del);
    const h = t.closest('[data-hat]'); if (h) return tap(h);
    const ft = t.closest('[data-foot]'); if (ft) { const f = find(+ft.dataset.foot); sel = null; cur = { list: f.list, i: f.i + 1 }; return draw(); }
    if (!t.closest('.b')) { const k = t.closest('.script'), key = k ? k.querySelector('.hat').dataset.hat : Object.keys(prog)[0]; if (Object.keys(prog).length > 1 && !k) return; sel = null; const l = t.closest('.loop>.list'); const list = l ? listKey.get(+l.dataset.list) : prog[key]; cur = { list, i: list.length }; draw(); }
  });
  $('desk').addEventListener('keydown', e => {
    const el = e.target.closest('.b'); if (!el || e.target !== el) return;
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); const k = el.dataset.new || el.dataset.id || el.dataset.hat; tap(el); [...document.querySelectorAll('.b')].find(b => (b.dataset.new || b.dataset.id || b.dataset.hat) === k)?.focus(); }
    if ((e.key === 'Delete' || e.key === 'Backspace') && el.dataset.id) del(+el.dataset.id);
  });

  // التشغيل
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const lit = (id, c) => { document.querySelectorAll('.' + c).forEach(x => x.classList.remove(c)); if (id) { const b = document.querySelector(`#scripts [data-id="${id}"]`); b?.classList.add(c); b?.scrollIntoView({ block: 'nearest' }); } };
  const WHY = {
    wall: 'الروبوت خبط! نعدّ الخطوات تاني، أو نشوف محتاج يلف فين.', cat: 'فيه قطة في السكة.',
    noshop: 'مفيش محل هنا. لازم نقف عند المحل الأول.', have: 'الساندوتش معانا خلاص.', empty: 'مفيش ساندوتش معانا. ناخده من المحل الأول.', nothome: 'لسه ما وصلناش البيت. «سلّم» لازم تيجي بعد ما نوصل.'
  };
  async function exec(list, tok) {
    for (const b of list) {
      if (tok !== running) return 'stop';
      lit(b.id, 'on');
      if (b.t === 'repeat') { for (let i = 0; i < b.n; i++) { lit(b.id, 'on'); await wait(save.fast ? 40 : 130); const r = await exec(b.body, tok); if (r) return r; } continue; }
      const res = Sim.step(sim, b.t);
      ({ go: snd.go, left: snd.turn, right: snd.turn, horn: snd.horn, pick: snd.star, drop: snd.star })[b.t]?.();
      if (!res.ok) snd.bad(); if (res.star) setTimeout(() => snd.star(), 200);
      await World.act(b.t, res, sim, save.fast ? 230 : 480);
      if (tok !== running) return 'stop';
      if (!res.ok) { if (L.live) { say(res.why === 'cat' ? 'فيه قطة في السكة. نزمّر لها!' : 'الطريق مقفول من هنا. نلفّ ونجرّب ناحية تانية.', true); continue; } lit(null, 'on'); lit(b.id, 'err'); say(WHY[res.why], true); return 'fail'; }
      if (Sim.won(sim)) return 'win';
      if (!save.fast) await wait(60);
    }
  }
  function reset() { running++; busy = false; queue = []; sim = Sim.start(L); World.build(L, sim); lit(null, 'on'); }
  function setMode(m) { mode = m; document.body.classList.toggle('live', m === 'play' && !!L.live); $('pad').hidden = !(m === 'play' && L.live); sel = null; draw(); }
  async function run() {
    if (mode !== 'edit') { reset(); setMode('edit'); return say(L.ask); }
    if (!total()) { say('لسه مفيش بلوكات. ندوس على بلوك من فوق عشان نبدأ.', true); return snd.bad(); }
    reset(); setMode('play'); const tok = running;
    if (L.live) {
      $('pad').innerHTML = ['left', 'up', 'right', 'bell'].filter(k => prog[k]).map(k => `<button data-k="${k}" aria-label="${{ left: 'شمال', up: 'قدّام', right: 'يمين', bell: 'الجرس' }[k]}">${icA(k)}</button>`).join('');
      return say('الأزرار شغّالة! نسوق الروبوت بيها.');
    }
    say('الروبوت بينفّذ الأوامر…');
    const r = await exec(prog.flag, tok); if (r === 'stop' || tok !== running) return;
    if (r === 'win') return win(tok);
    if (r !== 'fail') {
      lit(null, 'on'); World.sad(); snd.bad(); const left = sim.stars.filter(s => !s.got).length;
      say(left ? `الأوامر خلصت ولسه فيه ${left === 1 ? 'نجمة' : left === 2 ? 'نجمتين' : left + ' نجوم'}. ناقصنا إيه؟` : sim.x === sim.home.x && sim.z === sim.home.z ? 'وصلنا البيت! فاضل نسلّم الساندوتش.' : 'الأوامر خلصت ولسه ما وصلناش البيت. ناقصنا إيه؟', true);
    }
    mode = 'edit'; const bad = document.querySelector('.err')?.dataset.id; draw(); if (bad) lit(bad, 'err');
  }
  async function fire(k) { // دوسة زرار في مراحل الأحداث
    if (mode !== 'play' || !L.live || !prog[k]) return;
    if (!prog[k].length) { say('الزرار ده لسه مفيش تحته أوامر. نرجع للبلوكات ونبرمجه.', true); return snd.bad(); }
    if (queue.length < 2) queue.push(k); if (busy) return; busy = true; const tok = running;
    while (queue.length) { const r = await exec(prog[queue.shift()], tok); if (tok !== running) return; lit(null, 'on'); if (r === 'win') { mode = 'won'; await win(tok); return; } }
    busy = false;
    const left = sim.stars.filter(s => !s.got).length; if (!left && sim.home && sim.x === sim.home.x && !sim.delivered) say('النجمة معانا، فاضل البيت.');
  }
  $('pad').addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) { fire(b.dataset.k); } });
  $('pad').addEventListener('click', e => { const b = e.target.closest('button'); if (b && e.detail === 0) fire(b.dataset.k); });
  addEventListener('keydown', e => { const k = { ArrowUp: 'up', ArrowLeft: 'left', ArrowRight: 'right', ' ': 'bell' }[e.key]; if (k && mode === 'play' && L.live && !e.repeat) { e.preventDefault(); const b = $('pad').querySelector(`[data-k=${k}]`); b?.classList.add('dn'); setTimeout(() => b?.classList.remove('dn'), 130); fire(k); } });

  async function win(tok) {
    lit(null, 'on'); say('برافو!'); snd.win(); $('pad').hidden = true;
    const t = total(), st = t <= L.par ? 3 : t <= L.par + 2 ? 2 : 1;
    save.stars[n] = Math.max(save.stars[n] || 0, st); store();
    await World.party(); await wait(350); if (tok !== running) return;
    const last = LEVELS[n + 1]?.stage !== L.stage, end = n === LEVELS.length - 1;
    $('ws').innerHTML = [1, 2, 3].map(i => STAR(i <= st)).join(''); $('ws').setAttribute('aria-label', st + ' من 3 نجوم');
    $('wt').textContent = end ? 'خلّصنا كل المراحل!' : last ? `خلّصنا «${STAGES[L.stage].name}»` : 'وصلنا!';
    $('wp').textContent = st === 3 ? `حلّيناها بـ ${t} بلوكات، وده أقصر حل.` : `حلّيناها بـ ${t} بلوكات. نقدر نعملها بـ ${L.par}؟`;
    $('wi').hidden = !last; $('wi').textContent = STAGES[L.stage].done; $('wc').hidden = !end; $('wn').hidden = end; $('wr').hidden = st === 3;
    $('win').hidden = false; (end ? $('wm') : $('wn')).focus();
  }

  // التنقل
  function open(i, d) {
    n = i; L = LEVELS[i]; hist = []; tip = 0; sel = null; $('win').hidden = true; $('home').hidden = true; document.body.classList.remove('menu'); World.menu(false);
    load(d || save.progs[i] || L.pre); const k = Object.keys(prog).find(k => !prog[k].length) || Object.keys(prog)[0]; cur = { list: prog[k], i: prog[k].length };
    $('ttl').textContent = `${i + 1}. ${L.name}`; reset(); setMode('edit'); say(L.ask); save.at = i; store();
  }
  const nextUp = () => { const i = LEVELS.findIndex((_, i) => !save.stars[i]); return i < 0 ? 0 : i; };
  function menu() {
    running++; $('win').hidden = true; $('home').hidden = false; document.body.classList.add('menu'); document.body.classList.remove('live'); $('pad').hidden = true; mode = 'menu';
    const up = nextUp(); $('play').textContent = Object.keys(save.stars).length ? 'نكمّل اللعب' : 'يلا نلعب';
    $('map').innerHTML = STAGES.map((s, k) => `<section><h3>${s.name}<small>${s.idea}</small></h3>${LEVELS.map((l, i) => l.stage !== k ? '' : `<button data-l="${i}" class="${i === up ? 'next' : ''}" aria-label="مرحلة ${i + 1}: ${l.name}">${i + 1}<span class="st">${[1, 2, 3].map(j => STAR(j <= (save.stars[i] || 0))).join('')}</span></button>`).join('')}</section>`).join('');
    const M = { ...LEVELS[4], map: ['...', '.F.', 'S..'] }; sim = Sim.start(M); World.menu(true); World.build(M, sim); World.loop(true);
  }
  $('map').onclick = e => { const b = e.target.closest('[data-l]'); if (b) open(+b.dataset.l); };
  $('play').onclick = () => { snd.snap(); open(nextUp()); };
  $('run').onclick = run; $('back').onclick = menu; $('wm').onclick = menu; $('wn').onclick = () => open(n + 1); $('wr').onclick = () => { open(n); };
  $('undo').onclick = () => { if (!hist.length) return; load(JSON.parse(hist.pop())); const k = Object.keys(prog)[0]; cur = { list: prog[k], i: prog[k].length }; sel = null; changed(); };
  $('clear').onclick = () => { remember(); load({}); const k = Object.keys(prog)[0]; cur = { list: prog[k], i: 0 }; sel = null; snd.del(); changed(); };
  $('hint').onclick = () => { say(L.tips[tip]); tip = Math.min(tip + 1, L.tips.length - 1); };
  $('fast').onclick = () => { save.fast = !save.fast; store(); bar(); };
  $('mute').onclick = () => { save.mute = !save.mute; store(); bar(); snd.snap(); };
  function bar() { $('fast').setAttribute('aria-pressed', save.fast); $('fast').textContent = save.fast ? 'سريع' : 'عادي'; $('fast').setAttribute('aria-label', 'سرعة الروبوت'); $('mute').innerHTML = `<span style="display:block;width:22px">${ic(save.mute ? 'off' : 'snd')}</span>`; $('mute').setAttribute('aria-pressed', !save.mute); }
  $('back').innerHTML = `<span style="display:block;width:22px">${ic('back')}</span>`; for (const [i, k] of [['undo', 'undo'], ['clear', 'trash']]) $(i).innerHTML = `<span style="display:block;width:22px">${ic(k)}</span>`;
  bar();

  const start = d => { try { World.init($('cv')); $('load').remove(); } catch (e) { $('load').textContent = 'الجهاز ده مش قادر يعرض الرسم ثلاثي الأبعاد. جرّبوا متصفح تاني.'; return; } if (d && d.n >= 0) open(d.n, d.p); else menu(); };
  const go = d => (document.fonts?.load ? Promise.race([document.fonts.load('700 40px "Readex Pro"', 'فول'), wait(1500)]) : Promise.resolve()).catch(() => { }).then(() => start(d));
  const hot = window.claude?.hot; hot?.snapshot(() => mode === 'menu' ? {} : { n, p: dump() });
  hot?.ready ? hot.ready(go) : go(hot?.data ?? {});
}
