(() => {
  const $ = (q, el = document) => el.querySelector(q), $$ = (q, el = document) => [...el.querySelectorAll(q)];
  const app = $('#app'), nav = $('#nav');
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
  const ar = (n) => Number(n).toLocaleString('ar-EG', { useGrouping: false });
  const COLORS = ['#c4223f', '#1666a8', '#e0a100', '#6a35a0', '#14805e', '#d9601a', '#0f8f9e', '#b0338f', '#5b6b1c', '#7a3d1d', '#3d4a9e', '#444b52'];
  const ERR = {
    name: 'اكتب اسماً من حرفين إلى ١٦ حرفاً.', pin: 'الرقم السري أربعة أرقام.', title: 'اكتب اسماً للمجموعة من حرفين إلى ٢٤ حرفاً.',
    group: 'لا توجد مجموعة بهذا الكود. راجعه مع صاحبك.', full: 'المجموعة اكتملت.', wrong: 'الرقم السري غير صحيح لهذا الاسم.',
    img: 'تعذّر استخدام هذه الصورة. جرّب صورة أخرى.', photo: 'ضع صورتك أولاً.',
    early: 'أكمل المقطع أو الملخص أولاً.',
    locked: 'محاولات كثيرة خاطئة. جرّب بعد ربع ساعة.', auth: 'سجّل الدخول من جديد.', net: 'تعذّر الاتصال. تأكد من الإنترنت وحاول ثانيةً.',
  };
  const GAMES = ['رتّب الأحداث', 'خمّن الكلمة'];
  const LEVELS = ['', 'خفيف', 'متوسط', 'أقوى'], badge = (l) => LEVELS[l] ? `<span class="lv">${LEVELS[l]}</span>` : '';
  const MAX = 350; // أعلى نقط في اليوم: لعبتان × ١٥٠ + بونص ٥٠
  const KEY = window.CARAVAN_KEY || 'caravan'; // نسخة التجربة لها حفظ منفصل على الجهاز نفسه
  const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch { return null; } }, set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch { /* التصفح الخاص */ } } };
  let me = store.get(), state = null, stateAt = 0, tab = 'd', view = '', timer = 0, busy = false, playing = null;

  let photos = {}; try { photos = JSON.parse(localStorage.getItem(KEY + '-photos')) || {}; } catch { /* لا شيء محفوظ */ }
  const keepPhotos = () => { try { localStorage.setItem(KEY + '-photos', JSON.stringify(photos)); } catch { /* الذاكرة ممتلئة */ } };
  const face = (p) => photos[p.id] ? `<img class="face" src="${esc(photos[p.id].img)}" alt="">` : `<span class="face" style="background:${COLORS[p.c % 12]}">${esc([...p.n][0])}</span>`;
  async function loadPhotos() {
    const ids = state.players.filter((p) => p.ph && photos[p.id]?.v !== p.ph).map((p) => p.id); if (!ids.length || loadPhotos.on) return;
    loadPhotos.on = true; const r = await api('photos', { ids }); loadPhotos.on = false;
    if (r.ok && r.photos.length) { r.photos.forEach((f) => { photos[f.id] = f; }); keepPhotos(); if (view === 'race' || view === 'me' || view.startsWith('p-')) draw(); }
  }

  async function api(a, data = {}) {
    const p = { a, ...(me || {}), n: undefined, ...data }, ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 20000);
    try {
      const r = await fetch(window.CARAVAN_API, { method: 'POST', body: new URLSearchParams({ g: p.g || '', p: JSON.stringify(p) }), signal: ctl.signal });
      const j = await r.json(); if (typeof j.ok !== 'boolean') throw 0;
      if (j.error === 'auth' && me) { me = null; store.set(null); go('join'); }
      if (j.state) { state = j.state; stateAt = Date.now(); }
      return j;
    } catch { return { ok: false, error: 'net' }; } finally { clearTimeout(t); }
  }
  let tt; const toast = (m) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('on'), 3200); };
  const say = (e) => toast(ERR[e] || 'حدث خطأ. حاول ثانيةً.');
  async function once(btn, fn) { if (busy) return; busy = true; if (btn) btn.disabled = true; try { await fn(); } finally { busy = false; if (btn && btn.isConnected) btn.disabled = false; } }

  // ---------- الرسوم: ركاب بلا ملامح ----------
  const rider = (c) => `<svg viewBox="0 0 100 80" aria-hidden="true"><path fill="#9a5b33" d="M30 46C23 44 20 38 18 28 17 22 14 21 8 22 3 22 2 17 6 15 10 11 18 10 22 14 27 19 26 30 32 33 38 31 40 27 44 24 49 18 58 18 62 25 66 30 75 30 80 36 85 42 83 48 81 53L82 75H77L74 56 70 55 69 75H64L63 55C56 57 48 57 43 55L42 75H37L36 54 33 75H28Z"/><path fill="#7d4526" d="M81 38q7 5 4 16l-2-1q0-8-4-12Z"/><path fill="${c}" opacity=".75" d="M40 30q13 7 27 0l2 14q-15 6-31 0Z"/><path fill="${c}" d="M41 32C43 18 46 5 53 4 60 5 64 18 66 32 58 37 49 37 41 32Z"/><path fill="#2a1016" d="M47 13c0-5 3-7 5-6 2 2 2 9 0 11-3 0-5-2-5-5Z"/><path fill="none" stroke="#3a1620" stroke-width="1.6" d="M9 19Q30 34 47 26"/><circle cx="13" cy="15" r="1.3" fill="#2a1016"/></svg>`;
  const LAND = `<svg class="land" viewBox="0 0 400 130" aria-hidden="true"><circle cx="205" cy="52" r="25" fill="#ffd36e"/><path fill="#2c7a7f" d="M0 88 50 58 95 82 150 50 205 84 262 56 320 84 362 64 400 82V130H0Z"/><path fill="#f3b26c" d="M0 98Q90 66 190 94T400 88V130H0Z"/>
  <g><path fill="#fff6e6" d="M26 104V72h58v32Z"/><path fill="#1f7a4d" d="M40 72c0-15 6-20 15-25 9 5 15 10 15 25Z"/><path stroke="#1f7a4d" stroke-width="2" d="M55 47v-8"/><path fill="#fff6e6" d="M12 104V50l5-12 5 12v54Z"/><path fill="#1f7a4d" d="M12 50l5-12 5 12Z"/><path fill="#d9a366" d="M34 104V90q6-9 12 0v14ZM49 104V90q6-9 12 0v14ZM64 104V90q6-9 12 0v14Z"/></g>
  <g><path fill="#1d1a1f" d="M334 104V66h40v38Z"/><path fill="#d9a72e" d="M334 74h40v5h-40Z"/><path fill="#d9a72e" d="M347 104V87h9v17Z"/></g><path fill="#e58d50" d="M0 108Q120 90 230 108T400 102V130H0Z"/></svg>`;

  // ---------- الدخول ----------
  const inviteCode = (new URLSearchParams(location.search).get('g') || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 6);
  let mode = 'join';
  function join() {
    app.innerHTML = `<header class="scene"><h1 style="font-size:46px">رحلة السيرة <span class="lv">تجربة</span></h1><p>مقطع قصير من السيرة كل يوم، ثم الأسئلة، ونتسابق مع الأصحاب.</p>${LAND}</header>
    <form class="pad stack"><div class="seg"><button type="button" data-m="join" aria-pressed="${mode === 'join'}">معي كود مجموعة</button><button type="button" data-m="create" aria-pressed="${mode === 'create'}">مجموعة جديدة</button></div>
    <div>${mode === 'join' ? `<label for="g">كود المجموعة</label><input id="g" class="code" maxlength="6" autocomplete="off" autocapitalize="characters" value="${esc(inviteCode)}">` : '<label for="t">اسم المجموعة</label><input id="t" maxlength="24" autocomplete="off" placeholder="مثلاً: أصحاب الجامعة">'}</div>
    <div><label for="n">اسمك</label><input id="n" maxlength="16" autocomplete="nickname"></div>
    <div><label for="pin">رقم سري من ٤ أرقام</label><input id="pin" class="code" type="password" inputmode="numeric" maxlength="4" autocomplete="off"><p class="small">تدخل به من أي موبايل آخر. لا تستخدم رقم بطاقتك أو حسابك.</p></div>
    <p class="err" role="alert"></p><button class="btn">${mode === 'join' ? 'انضم إلى القافلة' : 'أنشئ المجموعة'}</button></form>`;
    $$('[data-m]').forEach((b) => { b.onclick = () => { const n = $('#n').value, p = $('#pin').value; mode = b.dataset.m; join(); $('#n').value = n; $('#pin').value = p; }; });
    let confirmNew = false; const f = $('form'), btn = $('.btn');
    f.oninput = () => { if (confirmNew) { confirmNew = false; btn.textContent = 'انضم إلى القافلة'; $('.err').textContent = ''; } };
    f.onsubmit = (e) => {
      e.preventDefault(); once(btn, async () => {
        const r = await api(mode, { g: $('#g')?.value.trim().toUpperCase(), t: $('#t')?.value, n: $('#n').value, pin: $('#pin').value, ok: confirmNew ? 1 : 0 });
        if (r.ok) { me = { g: r.g, id: r.id, token: r.token }; store.set(me); state = null; const to = mode === 'create' ? 'me' : 'race'; if (r.ph) go(to); else { afterPhoto = to; go('photo'); } return; }
        if (r.error === 'new') { confirmNew = true; $('.err').textContent = 'هذا اسم جديد في المجموعة. اضغط للتأكيد، أو صحّح الاسم إن كنت مسجلاً من قبل.'; btn.textContent = 'نعم، أنا لاعب جديد'; return; }
        $('.err').textContent = ERR[r.error] || 'حدث خطأ. حاول ثانيةً.';
      });
    };
  }

  // ---------- صورة اللاعب: شرط للعب ----------
  let afterPhoto = 'race';
  const shrink = (file) => new Promise((done, bad) => {
    const u = URL.createObjectURL(file), im = new Image();
    im.onerror = () => { URL.revokeObjectURL(u); bad(); };
    im.onload = () => {
      const c = document.createElement('canvas'), m = Math.min(im.naturalWidth, im.naturalHeight); let out = '';
      if (!m) return bad();
      for (const [n, q] of [[176, 0.75], [160, 0.6], [128, 0.55], [96, 0.5]]) {
        c.width = c.height = n; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, n, n);
        x.drawImage(im, (im.naturalWidth - m) / 2, (im.naturalHeight - m) / 2, m, m, 0, 0, n, n);
        out = c.toDataURL('image/jpeg', q); if (out.length < 14500) break;
      }
      URL.revokeObjectURL(u); done(out);
    };
    im.src = u;
  });
  function photo() {
    const has = state?.players.find((p) => p.id === me.id)?.ph; let img = '';
    app.innerHTML = `<header class="scene"><h1>${has ? 'غيّر صورتك' : 'ضع صورتك'}</h1><p>${has ? 'اختر صورة جديدة.' : 'خطوة واحدة قبل اللعب، ليعرفك أصحابك في القافلة.'}</p>${LAND}</header>
    <div class="pad stack"><label class="pick" for="f"><span id="pv">${photos[me.id] ? `<img src="${esc(photos[me.id].img)}" alt="صورتك">` : '<b>+</b>'}</span><span id="pt">اختر صورة أو التقط واحدة</span></label><input id="f" class="hid" type="file" accept="image/*">
    <p class="err" role="alert"></p><button class="btn" id="sv" disabled>${has ? 'احفظ الصورة' : 'احفظ وانضم إلى القافلة'}</button><p class="small">يراها أعضاء مجموعتك فقط، وتقدر تغيّرها من صفحتك.</p>${has ? '<button class="btn alt" id="bk">رجوع</button>' : ''}</div>`;
    $('#f').onchange = async (e) => { const f = e.target.files[0]; if (!f) return; $('.err').textContent = ''; try { img = await shrink(f); $('#pv').innerHTML = `<img src="${img}" alt="صورتك">`; $('#pt').textContent = 'اختر صورة أخرى'; $('#sv').disabled = false; } catch { img = ''; $('#sv').disabled = true; $('.err').textContent = ERR.img; } };
    $('#sv').onclick = (e) => once(e.currentTarget, async () => {
      const r = await api('photo', { img }); if (!r.ok) { if (r.error !== 'auth') $('.err').textContent = ERR[r.error] || 'حدث خطأ. حاول ثانيةً.'; return; }
      photos[me.id] = { id: me.id, v: r.ph, img }; keepPhotos(); const to = afterPhoto; afterPhoto = 'race'; go(to);
      if (to === 'me' && !has) toast('مجموعتك جاهزة. أرسل الدعوة لأصحابك.');
    });
    if (has) $('#bk').onclick = () => go('me');
  }

  // ---------- السباق ----------
  const sorted = () => state.players.map((p) => ({ ...p })).sort((a, b) => b[tab] - a[tab] || a.n.localeCompare(b.n, 'ar'));
  const clockText = () => { const s = Math.max(0, Math.round(state.left - (Date.now() - stateAt) / 1000)); return `${ar(Math.floor(s / 3600))} س ${ar(Math.floor(s / 60) % 60)} د`; };
  const daysText = (n) => n === 1 ? 'يوم واحد' : n === 2 ? 'يومان' : `${ar(n)} ${n % 100 >= 3 && n % 100 <= 10 ? 'أيام' : 'يوماً'}`;
  // الخريطة: محطات من طريق الهجرة، والمسافات رمزية بحسب النقط
  const STOPS = ['مكة', 'غار ثور', 'عسفان', 'قديد', 'العرج', 'بطن ريم', 'قباء', 'المدينة'], LEGS = STOPS.length - 1, DAY_GOAL = 280;
  const J = window.JOURNEY, goalOf = (k) => k === 'd' ? DAY_GOAL : k === 'w' ? 1700 : J.LESSONS * DAY_GOAL;
  // طريقان: طريق الهجرة لليوم والأسبوع، ورحلة السيرة كاملة للترتيب العام
  const HIJRA = { names: STOPS, share: (i) => i / LEGS, along: (f) => f, end: 'وصلت إلى المدينة' };
  const SEERAH = { names: J.STOPS.map((s) => s.t), share: (i) => J.STOPS[i].share, along: J.along, end: 'أتممت الرحلة' };
  const routeOf = (k) => k === 'a' ? SEERAH : HIJRA;
  const stopPts = (i, goal, R = HIJRA) => Math.ceil(R.share(i) * goal - 1e-9);
  const stopAt = (pts, goal, R = HIJRA) => { let i = R.names.length - 1; while (i && pts < stopPts(i, goal, R)) i--; return i; };
  const pointsText = (n) => n === 1 ? 'نقطة واحدة' : n === 2 ? 'نقطتان' : `${ar(n)} ${n % 100 >= 3 && n % 100 <= 10 ? 'نقاط' : 'نقطة'}`;
  const TOP = 48, SIDE = [1, 0, 1, 1, 0, 1, 1, 0]; // اسم المحطة يمين الطريق أو يساره
  const ROAD = 'M258 358C190 368 104 350 112 309S246 285 256 244 122 219 112 177 236 154 246 117 196 77 128 68';
  const MAP = `<svg viewBox="0 ${-TOP} 360 ${394 + TOP}" aria-hidden="true"><path fill="#f8dcae" d="M0-50H360V400H0Z"/><path fill="#2c7a7f" d="M0-50H26V1H0Z"/><g transform="scale(1 .86)"><path fill="#f2ca8c" d="M360 40C300 70 330 130 290 170S330 260 300 310 340 400 360 410ZM60 460C110 430 200 452 250 460Z"/><path fill="#2c7a7f" d="M0 0H26C44 40 20 76 34 120S14 190 34 236 22 306 44 350 38 420 60 460H0Z"/><path fill="none" stroke="#ffffff55" stroke-width="3" stroke-linecap="round" d="M6 96q6-5 12 0M4 214q6-5 12 0M10 330q6-5 12 0M16 424q6-5 12 0"/>
  <g fill="#d99a5c"><path d="M286 236l24-36 26 36ZM150 312l18-26 20 26ZM300 372l20-30 22 30ZM166 152l16-24 18 24Z"/></g><g fill="#c27f45"><path d="M310 200l26 36h-20ZM168 286l20 26h-15ZM320 342l22 30h-17ZM182 128l18 24h-13Z"/></g></g>
  <path id="road0" d="${ROAD}" fill="none" stroke="#a9683f" stroke-width="13" stroke-linecap="round"/><path d="${ROAD}" fill="none" stroke="#fff6e6" stroke-width="8" stroke-linecap="round"/><path id="road" d="${ROAD}" fill="none" stroke="#8e2140" stroke-width="8" stroke-linecap="round"/>
  <g transform="translate(-32 256)"><path fill="#1d1a1f" d="M334 104V66h40v38Z"/><path fill="#d9a72e" d="M334 74h40v5h-40ZM347 104V87h9v17Z"/></g>
  <g transform="translate(62 -40)"><path fill="#fff6e6" d="M26 104V72h58v32ZM12 104V50l5-12 5 12v54Z"/><path fill="#1f7a4d" d="M40 72c0-15 6-20 15-25 9 5 15 10 15 25ZM12 50l5-12 5 12Z"/><path fill="#d9a366" d="M34 104V90q6-9 12 0v14ZM49 104V90q6-9 12 0v14ZM64 104V90q6-9 12 0v14Z"/></g><g id="stops"></g></svg>`;
  const seen = {}; let walk = 0;
  function drawMap(goal, L) {
    const R = routeOf(tab), far = R === SEERAH, top = far ? J.TOP : TOP, box = $('.map'), road = $('#road', box), len = road.getTotalLength(), k = box.clientWidth / 360, at = (f) => road.getPointAtLength(len * f);
    const k0 = tab, mine = L.find((p) => p.id === me.id), reached = stopAt(mine[tab], goal, R);
    if (far) {
      $$('.place', box).forEach((g) => g.classList.toggle('next', +g.dataset.i > reached));
      $('#stops', box).innerHTML = J.STOPS.map((s, i) => { const x = s.side > 0 ? 306 : 54; return `<circle cx="${s.x}" cy="${s.y}" r="8" fill="${i <= reached ? '#ffd36e' : '#fff6e6'}" stroke="#3a1620" stroke-width="3"/><text x="${x}" y="${s.y + 27}" text-anchor="middle">${s.t}</text><text class="les" x="${x}" y="${s.y + 43}" text-anchor="middle">${s.to === s.from ? `الدرس ${ar(s.from)}` : `الدروس ${ar(s.from)}–${ar(s.to)}`}</text>`; }).join('');
    } else $('#stops', box).innerHTML = STOPS.map((t, i) => { const q = at(i / LEGS), right = SIDE[i], end = i === LEGS, x = end ? q.x - 18 : q.x + (right ? 15 : -15); return `<circle cx="${q.x}" cy="${q.y}" r="8" fill="${i <= reached ? '#ffd36e' : '#fff6e6'}" stroke="#3a1620" stroke-width="3"/><text x="${x}" y="${q.y + (i ? 6 : 25)}" text-anchor="${right ? 'start' : 'end'}">${t}</text>`; }).join('');
    // من في المكان نفسه يقفون متجاورين، وأنا أولهم
    const put = [], pins = [], more = {};
    [mine, ...L.filter((p) => p !== mine)].forEach((p) => {
      const f = R.along(Math.min(1, p[tab] / goal)), q = at(f), dir = q.x > 180 ? -1 : 1;
      const slot = [0, 1, 2, 3].find((n) => put.every((o) => Math.hypot(o.x - (q.x * k + dir * n * 32), o.y - q.y * k) > 30));
      if (slot === undefined) { const o = put.reduce((a, b) => Math.hypot(a.x - q.x * k, a.y - q.y * k) < Math.hypot(b.x - q.x * k, b.y - q.y * k) ? a : b); more[o.id] = (more[o.id] || 0) + 1; return; }
      const dx = dir * slot * 32; put.push({ id: p.id, x: q.x * k + dx, y: q.y * k }); pins.push({ p, f, dx, from: seen[tab + p.id] ?? 0 });
    });
    const el = document.createElement('div'); el.className = 'pins';
    el.innerHTML = pins.map(({ p }) => `<button class="pin ${p.id === me.id ? 'me' : ''} ${p.st === 1 ? 'go' : ''}" data-id="${esc(p.id)}" style="--c:${COLORS[p.c % 12]}" aria-label="${esc(p.n)}، ${ar(p[tab])}">${p.id === me.id ? '<em>أنت</em>' : ''}${face(p)}${p.id === me.id ? rider(COLORS[p.c % 12]) : ''}${more[p.id] ? `<i>+${ar(more[p.id])}</i>` : ''}</button>`).join('');
    box.append(el); const nodes = $$('.pin', el);
    const place = (t) => pins.forEach((n, i) => { const f = n.from + (n.f - n.from) * t, q = at(f); seen[k0 + n.p.id] = f; nodes[i].style.transform = `translate(${q.x * k + n.dx}px,${(q.y + top) * k}px) translate(-50%,-100%)`; if (!i) { road.style.strokeDasharray = `${len * f} ${len * 2}`; road.style.opacity = f ? 1 : 0; } });
    cancelAnimationFrame(walk);
    if (matchMedia('(prefers-reduced-motion:reduce)').matches || pins.every((n) => n.from === n.f)) return place(1);
    const t0 = performance.now(), step = (now) => { const t = Math.max(0, Math.min(1, (now - t0) / 1400)); place(1 - (1 - t) ** 3); if (t < 1 && box.isConnected) walk = requestAnimationFrame(step); }; place(0); walk = requestAnimationFrame(step);
  }
  function whereAmI(goal, L) {
    const mine = L.find((p) => p.id === me.id), pts = mine[tab], R = routeOf(tab), end = R.names.length - 1, i = stopAt(pts, goal, R), out = [], over = tab === 'd' && mine.st === 2;
    const head = i === end ? R.end : !pts ? 'أنت في مكة، أول الطريق' : pts === stopPts(i, goal, R) ? `أنت عند ${R.names[i]}` : `أنت بين ${R.names[i]} و${R.names[i + 1]}`;
    if (i < end && !over) out.push(`المحطة التالية ${R.names[i + 1]}، باقي ${pointsText(stopPts(i + 1, goal, R) - pts)}.`);
    const ahead = L.filter((p) => p[tab] > pts).pop();
    if (ahead) out.push(`أمامك ${esc(ahead.n)} بفارق ${pointsText(ahead[tab] - pts)}.`); else if (pts && L.length > 1) out.push(L.some((p) => p !== mine && p[tab] === pts) ? 'أنت في الصدارة مع غيرك.' : 'أنت في صدارة القافلة.');
    return `<h2>${head}</h2>${out.length ? `<p>${out.join(' ')}</p>` : ''}`;
  }
  function race() {
    if (!state) { app.innerHTML = `<header class="scene"><h1>سباق القافلة</h1>${LAND}</header><p class="pad">جارٍ تحميل القافلة…</p>`; load(); return; }
    const mine = state.players.find((p) => p.id === me.id), L = sorted(), goal = goalOf(tab);
    app.innerHTML = `<header class="scene race"><div class="top"><div><h1>${esc(state.t)}</h1></div><div class="left">السباق القادم بعد<b id="left">${clockText()}</b></div></div></header>
    <div class="tabs" role="group" aria-label="مدة الترتيب">${[['d', 'اليوم'], ['w', 'الأسبوع'], ['a', 'الرحلة']].map(([k, t]) => `<button data-t="${k}" aria-pressed="${tab === k}">${t}</button>`).join('')}</div>
    <div class="where">${whereAmI(goal, L)}${mine.st < 2 ? `<button class="btn" id="go">${mine.st ? 'أكمل تحدي اليوم' : 'ابدأ تحدي اليوم'}</button>` : ''}</div>
    ${tab === 'a' ? `<div class="map far" id="far">${J.svg}</div><div class="pad key2"><p class="small">${ar(J.LESSONS)} درساً من السيرة في ${ar(J.STOPS.length)} محطة، مرتبة بالأحداث لا بالمسافات.</p><button class="btn alt" id="all" aria-expanded="false">افتح الخريطة كاملة</button></div>` : `<div class="map">${MAP}</div><p class="small key">${tab === 'd' ? 'تصل المدينة اليوم' : tab === 'w' ? 'تصل المدينة هذا الأسبوع' : 'تصل المدينة'} عند ${pointsText(goal)}. المحطات من طريق الهجرة، والرسم تقريبي.</p>`}
    <section>${L.map((p) => { const rank = 1 + L.filter((x) => x[tab] > p[tab]).length, tag = tab === 'd' && p.st < 2 ? ['لم يبدأ', 'يلعب الآن'][p.st] : [routeOf(tab).names[stopAt(p[tab], goal, routeOf(tab))], p.s > 1 ? `${daysText(p.s)} متتالية` : ''].filter(Boolean).join('، ');
      return `<button class="lane ${p.id === me.id ? 'me' : ''}" data-id="${esc(p.id)}"><span class="rank">${ar(rank)}</span>${face(p)}<span class="who"><b>${esc(p.n)}</b><span class="tag">${tag}</span></span><span class="pts">${ar(p[tab])}</span></button>`; }).join('')}</section>
    <div class="pad"><button class="btn alt" id="inv">ادعُ أصحابك إلى القافلة</button></div>`;
    drawMap(goal, L);
    // الخريطة الطويلة تظهر كنافذة حول مكاني، ثم تُفتح كاملة
    if (tab === 'a') {
      const far = $('#far'), all = $('#all'), pin = () => { const m = /translate\([^,]+,\s*([\d.]+)px/.exec($('.pin.me', far).style.transform); return m ? +m[1] : 0; };
      const near = () => { if (!far.classList.contains('open')) far.scrollTop = pin() - far.clientHeight / 2; }; near(); setTimeout(near, 1500);
      all.onclick = () => { const open = far.classList.toggle('open'); all.setAttribute('aria-expanded', open); all.textContent = open ? 'ارجع إلى مكاني' : 'افتح الخريطة كاملة'; if (!open) { near(); far.scrollIntoView({ block: 'center' }); } };
    }
    $$('[data-t]').forEach((b) => { b.onclick = () => { tab = b.dataset.t; race(); }; });
    $$('.lane,.pin').forEach((b) => { b.onclick = () => go(b.dataset.id === me.id ? 'me' : 'p-' + b.dataset.id); });
    if ($('#go')) $('#go').onclick = () => go('play'); $('#inv').onclick = invite;
  }
  let wide = innerWidth; addEventListener('resize', () => { if (innerWidth !== wide) { wide = innerWidth; if (view === 'race' && state && me) race(); } });
  async function load() {
    const r = await api('state'); if (view !== 'race' && !view.startsWith('p-') && view !== 'me') return;
    if (r.ok) { if (!r.state.players.find((p) => p.id === me.id)?.ph) return go('photo'); loadPhotos(); if (JSON.stringify([r.state.players, r.state.day]) !== load.last || !$('.lane,.stats')) { load.last = JSON.stringify([r.state.players, r.state.day]); draw(); } }
    else if (r.error === 'net' && !state && me) { app.innerHTML = '<div class="pad stack"><h2>تعذّر الوصول إلى القافلة</h2><p>تأكد من الإنترنت ثم حاول ثانيةً.</p><button class="btn">حاول ثانيةً</button></div>'; $('.btn').onclick = draw; }
  }
  // تحديث تلقائي: كل ٢٠ ثانية، ثم كل دقيقة بعد ٣ دقائق، ويتوقف بعد ١٥ دقيقة بلا لمس
  let touched = Date.now(), lastPoll = Date.now();
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { touched = Date.now(); }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && view === 'race' && me && state) { touched = lastPoll = Date.now(); load(); } });
  setInterval(() => {
    if (document.hidden || view !== 'race' || !me || !state) return;
    if ($('#left')) $('#left').textContent = clockText();
    const idle = Date.now() - touched, gap = idle < 18e4 ? 2e4 : idle < 9e5 ? 6e4 : 1 / 0;
    if (Date.now() - lastPoll >= gap) { lastPoll = Date.now(); load(); }
  }, 1000);

  // ---------- التحدي ----------
  const header = (s, extra = '', lv = 0) => `<header class="head"><div class="steps">${[0, 1].map((i) => `<i class="${i <= s ? 'on' : ''}"></i>`).join('')}</div><h2>${GAMES[s]}${badge(lv)}</h2>${extra}</header>`;
  function playIntro() {
    const mine = state?.players.find((p) => p.id === me.id);
    if (mine?.st === 2 || playing) return next();
    if (state?.ls) {
      app.innerHTML = `<header class="scene"><h1>درس اليوم${badge(state.lv)}</h1><p>مقطع قصير من السيرة، ثم الأسئلة.</p>${LAND}</header><div class="pad stack"><ol class="path"><li>شاهد المقطع، أو اقرأ الملخص</li><li>رتّب أحداثه من الأقدم إلى الأحدث</li><li>خمّن الكلمة</li></ol><button class="btn">${mine?.st ? 'أكمل' : 'افتح الدرس'}</button><p class="small">خذ وقتك في الدرس. الوقت لا يُحسب إلا عندما تفتح الأسئلة.</p></div>`;
      $('.btn').onclick = (e) => once(e.currentTarget, next); return;
    }
    app.innerHTML = `<header class="scene"><h1>تحدي اليوم${badge(state?.lv)}</h1><p>لعبتان، دقيقة لكل لعبة، ومحاولة واحدة محسوبة.</p>${LAND}</header><div class="pad stack"><div class="sum"><div><span>رتّب الأحداث: من الأقدم إلى الأحدث</span></div><div><span>خمّن الكلمة: سورة أو نبي أو غزوة</span></div></div><p>يبدأ الأسبوع خفيفاً ثم يزيد يوماً بعد يوم. لكل لعبة ١٠٠ نقطة، وحتى ٥٠ للسرعة إذا أجبت صحيحاً. الأيام المتتالية تضيف حتى ٥٠.</p><button class="btn">${mine?.st ? 'أكمل التحدي' : 'ابدأ الآن'}</button><p class="small">يبدأ الوقت فور ضغط الزر، ولا يتوقف إذا خرجت.</p></div>`;
    $('.btn').onclick = (e) => once(e.currentTarget, next);
  }
  async function next() {
    const r = await api('start', { day: playing?.day });
    if (!r.ok) { if (r.error === 'photo') { afterPhoto = 'play'; return go('photo'); } if (r.error === 'lesson') return openLesson(); if (r.error === 'net') toast(ERR.net); else if (r.error !== 'auth') say(r.error); if (!$('.btn')) go('race'); return; }
    if (view !== 'play') return;
    if (r.done) { playing = null; summary(r); } else { playing = { day: r.puzzle.day }; puzzle(r.puzzle); }
  }
  // ---------- درس اليوم: مقطع يوتيوب محدد البداية والنهاية، أو ملخص مكتوب ومسموع ----------
  let lessonOff = () => {};
  const mmss = (s) => `${ar(Math.floor(s / 60))}:${ar(Math.floor(s % 60)).padStart(2, '٠')}`;
  const loadYT = () => loadYT.p = loadYT.p || new Promise((ok, bad) => {
    if (window.YT?.Player) return ok();
    const s = document.createElement('script'), fail = () => { loadYT.p = null; s.remove(); bad(); }, t = setTimeout(fail, 10000);
    window.onYouTubeIframeAPIReady = () => { clearTimeout(t); ok(); }; s.onerror = () => { clearTimeout(t); fail(); };
    s.src = 'https://www.youtube.com/iframe_api'; document.head.append(s);
  });
  async function openLesson() {
    const r = await api('lesson', { day: playing?.day }); if (view !== 'play') return;
    if (!r.ok) return say(r.error);
    playing = { day: r.lesson.day }; r.seen ? next() : lesson(r.lesson);
  }
  function lesson(L) {
    lessonOff(); window.scrollTo(0, 0);
    const len = L.e - L.s, need = Math.floor(len * 0.9), got = new Set(); let player = null, tick = 0, read = 0, out = 0, how = 'v';
    const done = { v: false, r: false };
    app.innerHTML = `<header class="head"><p>الدرس ${ar(L.n)} من ${ar(L.of)}، ${esc(L.place)}</p><h2>${esc(L.title)}</h2></header><div class="pad stack">
      <div class="seg"><button type="button" data-h="v" aria-pressed="true">شاهد المقطع</button><button type="button" data-h="r" aria-pressed="false">اقرأ الملخص</button></div>
      <div id="pv-v" class="stack"><div class="yt"><div id="yt"></div><p>جارٍ تحميل المقطع…</p></div><p class="small" id="yn">مدة المقطع ${mmss(len)}، ويبدأ من مكانه في المحاضرة تلقائياً.</p></div>
      <div id="pv-r" class="stack" hidden><div class="fact sumr">${L.sum.split(/(?<=[.؟»]) (?=[^«]{12})/).map((x) => `<p>${esc(x)}</p>`).join('')}</div>${'speechSynthesis' in window ? '<button type="button" class="btn alt" id="tts">اسمع الملخص</button>' : ''}</div>
      <div class="meter" role="progressbar" aria-label="ما أكملته من الدرس" aria-valuemin="0" aria-valuemax="100"><i></i></div><p class="small" id="ms"></p>
      <button class="btn" id="go" disabled>افتح الأسئلة</button><p class="small">دقيقة لكل لعبة، ويبدأ الوقت عند الضغط.</p></div>`;
    const paint = () => {
      if (got.size >= need || (out && (Date.now() - out) / 1000 >= need)) done.v = true;
      if (read >= L.read) done.r = true;
      const f = how === 'v' ? Math.max(got.size, out ? (Date.now() - out) / 1000 : 0) / need : read / L.read, pc = Math.round(Math.min(1, f) * 100);
      $('.meter i').style.width = pc + '%'; $('.meter').setAttribute('aria-valuenow', pc);
      $('#ms').textContent = done.v || done.r ? 'أكملت الدرس، والأسئلة جاهزة.' : how === 'v' ? (pc ? `باقي ${mmss(need * (1 - f))} وتفتح الأسئلة. التقديم لا يُحسب.` : 'شاهد المقطع حتى تفتح الأسئلة. التقديم لا يُحسب.') : `اقرأ بتمهل، تفتح الأسئلة بعد ${ar(Math.ceil(L.read - read))} ثانية.`;
      if (!busy) $('#go').disabled = !(done.v || done.r);
    };
    const quiet = () => { if ('speechSynthesis' in window) speechSynthesis.cancel(); if ($('#tts')) $('#tts').textContent = 'اسمع الملخص'; };
    lessonOff = () => { clearInterval(tick); quiet(); try { player?.destroy(); } catch { /* أُزيل من الصفحة */ } lessonOff = () => {}; };
    tick = setInterval(() => {
      if (!$('#go')) return lessonOff();
      if (how === 'v' && player?.getPlayerState?.() === 1) { const t = Math.floor(player.getCurrentTime()); if (t >= L.s && t < L.e) got.add(t); }
      if (how === 'r' && !document.hidden) read += 0.5;
      paint();
    }, 500);
    $$('[data-h]').forEach((b) => { b.onclick = () => {
      how = b.dataset.h; $$('[data-h]').forEach((x) => x.setAttribute('aria-pressed', x === b)); $('#pv-v').hidden = how !== 'v'; $('#pv-r').hidden = how !== 'r';
      if (how === 'r') { try { player?.pauseVideo?.(); } catch { /* لم يجهز بعد */ } } else quiet(); paint();
    }; });
    if ($('#tts')) $('#tts').onclick = () => {
      if (speechSynthesis.speaking) return quiet();
      const all = speechSynthesis.getVoices(), voice = all.find((v) => /^ar/i.test(v.lang)); if (all.length && !voice) return toast('لا يوجد صوت عربي على هذا الموبايل. اقرأ الملخص.');
      const parts = L.sum.replace(/ﷺ/g, 'صلى الله عليه وسلم').replace(/[﴿﴾«»]/g, '').split(/(?<=[.؟]) /);
      parts.forEach((t, i) => { const u = new SpeechSynthesisUtterance(t); u.lang = 'ar'; if (voice) u.voice = voice; u.rate = 0.95; if (i === parts.length - 1) u.onend = () => $('#tts') && ($('#tts').textContent = 'اسمع الملخص'); speechSynthesis.speak(u); });
      $('#tts').textContent = 'أوقف الصوت';
    };
    // إن مُنع التشغيل داخل اللعبة: يفتح المقطع في يوتيوب عند بدايته، ويُحسب الوقت من لحظة الفتح
    const outside = () => {
      if (!$('.yt')) return;
      $('.yt').outerHTML = `<div class="fact stack"><p>المقطع لا يعمل داخل اللعبة على هذا الجهاز. افتحه في يوتيوب ثم ارجع هنا، أو اقرأ الملخص.</p><a class="btn wa" id="yo" target="_blank" rel="noopener" href="https://www.youtube.com/watch?v=${encodeURIComponent(L.yt)}&t=${L.s}s">افتح المقطع في يوتيوب</a></div>`;
      $('#yn').textContent = `شاهد من ${mmss(L.s)} إلى ${mmss(L.e)}.`; $('#yo').onclick = () => { out = out || Date.now(); };
    };
    loadYT().then(() => { if (!$('#yt')) return; player = new YT.Player('yt', { videoId: L.yt, width: '100%', height: '100%', playerVars: { start: L.s, end: L.e, playsinline: 1, rel: 0, hl: 'ar', origin: location.origin }, events: { onError: outside } }); }).catch(outside);
    $('#go').onclick = (e) => once(e.currentTarget, async () => {
      const r = await api('seen', { how: done.v ? 'v' : 'r', day: L.day }); if (view !== 'play') return;
      if (!r.ok) return r.wait ? toast(`باقي ${ar(r.wait)} ثانية على الأقل.`) : say(r.error);
      lessonOff(); await next();
    });
    paint();
  }
  function runClock(z, onEnd) {
    clearInterval(timer); const end = performance.now() + z.left * 1000;
    const tick = () => {
      const l = Math.max(0, (end - performance.now()) / 1000), c = $('.clock'); if (!c) return clearInterval(timer);
      $('i', c).style.width = (l / z.limit) * 100 + '%'; $('b', c).textContent = ar(Math.ceil(l)); c.classList.toggle('hot', l < 11);
      if (l <= 0 && !busy) { clearInterval(timer); onEnd(); }
    };
    timer = setInterval(tick, 200); tick();
  }
  const CLOCK = '<div class="clock" role="timer"><div><i></i></div><b></b></div>';
  async function send(z, v, end) {
    const r = await api('answer', { s: z.s, v, day: z.day, end: end ? 1 : 0 });
    if (view !== 'play') return;
    if (!r.ok) { if (r.error === 'net') { toast(ERR.net); if (end) setTimeout(() => view === 'play' && send(z, v, end), 3000); } else next(); return; }
    if (r.miss) { toast('ليست هي. حاول مرة أخرى.'); return puzzle(r.puzzle); }
    clearInterval(timer); $('#toast').classList.remove('on'); reveal(r);
  }
  function puzzle(z) {
    window.scrollTo(0, 0);
    if (z.s === 1) return word(z);
    const items = z.items, pick = [];
    app.innerHTML = header(z.s, `<p><b>${esc(z.title)}</b><br>دوس على الأحداث من الأقدم للأحدث</p>${CLOCK}`, z.lv) + `<div class="pad stack" id="b"></div>`;
    const paint = () => {
      $('#b').innerHTML = `<ul class="list">${items.map((t, i) => { const k = pick.indexOf(i); return `<li><button class="ev ${k >= 0 ? 'on' : ''}" data-i="${i}"><span>${k >= 0 ? ar(k + 1) : ''}</span>${esc(t)}</button></li>`; }).join('')}</ul>`
        + `<div class="row"><button class="btn alt" id="clr" ${pick.length ? '' : 'disabled'}>امسح</button><button class="btn" id="ok" ${pick.length === items.length ? '' : 'disabled'}>تأكيد</button></div><p class="small">اضغط على ما اخترته لتزيله.</p>`;
      $$('[data-i]').forEach((b) => { b.onclick = () => { const i = +b.dataset.i, k = pick.indexOf(i); k >= 0 ? pick.splice(k, 1) : pick.push(i); paint(); }; });
      $('#clr').onclick = () => { pick.length = 0; paint(); };
      $('#ok').onclick = (e) => once(e.currentTarget, () => send(z, pick));
    };
    paint(); runClock(z, () => once(null, () => send(z, pick, true)));
  }
  function word(z) {
    const typed = $('#w')?.value || '';
    app.innerHTML = header(1, `<p>${esc(z.cat)}، وأمامك ${['', 'محاولة أخيرة', 'محاولتان', 'ثلاث محاولات'][z.tries]}</p>${CLOCK}`, z.lv) + `<form class="pad stack"><div class="boxes" aria-label="عدد الحروف">${z.len.map((n) => '<i></i>'.repeat(n)).join('<u></u>')}</div><ul class="list">${z.hints.map((h) => `<li class="hint">${esc(h)}</li>`).join('')}</ul><div><label for="w">الكلمة</label><input id="w" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="send" maxlength="24"></div><div class="row"><button type="button" class="btn alt" id="h" ${z.more ? '' : 'disabled'}>تلميح (−٢٠)</button><button class="btn">خمّن</button></div></form>`;
    const w = $('#w'); w.value = typed; if (z.tries < 3) w.value = '';
    const boxes = () => { const L = [...w.value.replace(/[\u064b-\u065f\s]/g, '')]; $$('.boxes i').forEach((b, i) => { b.textContent = L[i] || ''; }); }; w.oninput = boxes; boxes();
    $('#h').onclick = (e) => once(e.currentTarget, async () => { const r = await api('hint', { s: 1, h: z.hints.length - 1, day: z.day }); if (view !== 'play') return; r.ok ? word(r.puzzle) : r.error === 'net' ? toast(ERR.net) : next(); });
    $('form').onsubmit = (e) => { e.preventDefault(); if (!w.value.trim()) return toast('اكتب الكلمة أولاً.'); once($('.btn:not(.alt)'), () => send(z, w.value)); };
    runClock(z, () => once(null, () => send(z, w.value, true)));
  }
  const answer = (r) => r.s === 0 ? `<ol class="ans">${r.ans.map((t, i) => `<li class="${r.mine && r.mine[i] === t ? '' : 'x'}">${esc(t)}</li>`).join('')}</ol>` : `<p class="ans" style="text-align:center;font-size:26px;font-weight:700">${esc(r.ans)}</p>`;
  const fact = (r) => `<div class="fact">${esc(r.fact)}<cite>المصدر: ${esc(r.src)}</cite></div>`;
  function reveal(r) {
    window.scrollTo(0, 0); const v = r.reveal;
    app.innerHTML = header(v.s) + `<div class="pad stack"><p class="res ${v.ok ? 'good' : 'badc'}">${v.ok ? 'أحسنت' : v.pts ? 'قريب' : 'لم تُصب هذه المرة'}، ${ar(v.pts)}+</p>${answer(v)}${fact(v)}<button class="btn">${r.last ? 'شاهد نتيجتك' : 'التالي: ' + GAMES[v.s + 1]}</button>${r.last ? '' : '<p class="small">خذ راحتك في القراءة. لا يبدأ وقت اللعبة التالية قبل أن تضغط.</p>'}</div>`;
    $('.btn').onclick = (e) => { if (r.last) { playing = null; summary(r); } else once(e.currentTarget, next); };
  }
  function summary(r) {
    window.scrollTo(0, 0);
    const L = state.players.slice().sort((a, b) => b.d - a.d), rank = 1 + L.filter((p) => p.d > r.total).length;
    app.innerHTML = `<header class="scene"><h1 style="font-size:58px">${ar(r.total)} نقطة</h1><p>مركزك الآن ${ar(rank)} من ${ar(L.length)}، ومحطتك ${STOPS[stopAt(r.total, DAY_GOAL)]}</p>${LAND}</header><div class="pad stack"><div class="sum">${GAMES.map((g, i) => `<div><span>${g}</span><b>${ar(r.sc[i])}</b></div>`).join('')}<div><span>بونص الأيام المتتالية (${daysText(r.streak)})</span><b>${ar(r.bonus)}</b></div></div><button class="btn wa" id="wa">أرسل نتيجتي على واتساب</button><button class="btn" id="rc">شاهد مكانك على الخريطة</button><h2>إجابات اليوم</h2>${r.reveals.map((v) => `<details><summary>${GAMES[v.s]}</summary>${answer(v)}<div style="height:10px"></div>${fact(v)}</details>`).join('')}</div>`;
    $('#rc').onclick = () => go('race');
    $('#wa').onclick = () => wa(`رحلة السيرة (تجربة)، ${new Date(r.day + 'T12:00').toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' })}\n${GAMES.map((g, i) => `${r.oks[i] ? '🟩' : r.sc[i] ? '🟨' : '🟥'} ${g}: ${ar(r.sc[i])}`).join('\n')}\nالمجموع: ${ar(r.total)} نقطة، والأيام المتتالية: ${ar(r.streak)}\nالحق القافلة:\n${link()}`);
  }

  // ---------- صفحة اللاعب ----------
  const link = () => location.origin + location.pathname + '?g=' + me.g;
  const wa = (t) => { const u = 'https://wa.me/?text=' + encodeURIComponent(t); const a = document.createElement('a'); a.href = u; a.target = '_blank'; a.rel = 'noopener'; a.click(); };
  const invite = () => wa(`انضم إلى قافلتنا في لعبة «رحلة السيرة» (نسخة تجربة): درس قصير وأسئلة كل يوم.\n١. افتح الرابط: ${link()}\n٢. اكتب اسمك ورقماً سرياً من ٤ أرقام\n٣. ضع صورتك وابدأ السباق\nكود المجموعة: ${me.g}`);
  function player(id) {
    if (!state) { app.innerHTML = '<p class="pad">جارٍ التحميل…</p>'; load(); return; }
    const p = state.players.find((x) => x.id === id); if (!p) return go('race');
    const own = id === me.id, D = ['ح', 'ن', 'ث', 'ر', 'خ', 'ج', 'س'], base = Date.parse(state.day + 'T00:00:00Z');
    app.innerHTML = `<header class="scene" style="padding-bottom:10px"><div class="hero">${face(p)}<div><h1>${esc(p.n)}</h1><p>${p.s > 1 ? `${daysText(p.s)} متتالية` : p.s ? 'أول يوم في السلسلة' : 'لم تبدأ السلسلة بعد'}</p></div>${rider(COLORS[p.c % 12])}</div></header><div class="pad stack"><div class="stats"><div><b>${ar(p.a)}</b>المجموع</div><div><b>${ar(p.w)}</b>هذا الأسبوع</div><div><b>${ar(p.d)}</b>اليوم</div><div><b>${ar(p.s)}</b>أيام متتالية</div><div><b>${ar(p.days)}</b>أيام اللعب</div><div><b>${ar(p.best)}</b>أفضل يوم</div></div>
    <h2>آخر سبعة أيام</h2><div class="bars">${p.hist.map((v, i) => `<div>${v == null ? '' : ar(v)}<i style="height:${((v || 0) / MAX) * 105}px;${v == null ? 'opacity:.3' : ''}"></i>${D[new Date(base - (6 - i) * 864e5).getUTCDay()]}</div>`).join('')}</div>
    ${own ? `<h2>كود المجموعة</h2><p class="code big">${esc(state.g)}</p><button class="btn wa" id="inv">أرسل الدعوة على واتساب</button><button class="btn alt" id="cp">انسخ رابط الدعوة</button>
    <details><summary>أضف اللعبة إلى الشاشة الرئيسية</summary><p><b>آيفون:</b> افتح الرابط في Safari، ثم زر المشاركة، ثم «إضافة إلى الشاشة الرئيسية». سيطلب منك الدخول مرة واحدة بالاسم والرقم السري.</p><p><b>أندرويد:</b> افتح الرابط في Chrome، ثم قائمة النقاط الثلاث، ثم «إضافة إلى الشاشة الرئيسية».</p></details><button class="btn alt" id="ch">غيّر صورتي</button><button class="btn alt" id="out">خروج من هذا الجهاز</button>` : '<button class="btn" id="bk">العودة إلى السباق</button>'}</div>`;
    if (!own) { $('#bk').onclick = () => go('race'); return; }
    $('#inv').onclick = invite; $('#ch').onclick = () => { afterPhoto = 'me'; go('photo'); };
    $('#cp').onclick = async () => { try { await navigator.clipboard.writeText(link()); toast('تم نسخ الرابط.'); } catch { toast(link()); } };
    let sure = false; $('#out').onclick = (e) => { if (!sure) { sure = true; e.currentTarget.textContent = 'اضغط ثانيةً لتأكيد الخروج'; return; } me = null; state = null; photos = {}; keepPhotos(); store.set(null); go('join'); };
  }

  // ---------- التنقل ----------
  function draw() {
    clearInterval(timer); lessonOff(); view = me ? (location.hash.slice(1) || 'race') : 'join';
    nav.hidden = !me || view === 'photo'; $$('button', nav).forEach((b) => { b.dataset.go === view ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'); });
    if (view === 'join') { if (!me) return join(); view = 'race'; }
    if (view === 'photo') return photo();
    if (view === 'play') return playIntro();
    if (view === 'me') return player(me.id);
    if (view.startsWith('p-')) return player(view.slice(2));
    view = 'race'; race();
  }
  function go(v) { window.scrollTo(0, 0); if (location.hash.slice(1) === v) draw(); else location.hash = v; }
  addEventListener('hashchange', () => { draw(); if (view === 'race' && state && Date.now() - stateAt > 5000) { lastPoll = Date.now(); load(); } });
  $$('button', nav).forEach((b) => { b.onclick = () => go(b.dataset.go); });
  if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => {});
  draw();
})();
