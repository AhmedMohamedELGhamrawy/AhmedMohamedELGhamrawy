// المدينة والروبوت (Three.js). كل حاجة مرسومة بالكود، من غير صور من برّه.
const World = (() => {
  const T = THREE, scene = new T.Scene();
  scene.background = new T.Color('#bfe6e4');
  scene.fog = new T.Fog('#bfe6e4', 26, 60);
  const cam = new T.PerspectiveCamera(32, 1, .1, 120);
  let renderer, city, robot, board = { w: 3, h: 3 }, menuMode = false, stars = [], cats = [], bits = [], held, customer;
  const tweens = new Set();
  const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;

  scene.add(new T.HemisphereLight('#eafcff', '#c79a62', 1.5));
  const sun = new T.DirectionalLight('#ffe3b0', 2.6);
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0006; sun.shadow.normalBias = .03;
  Object.assign(sun.shadow.camera, { left: -10, right: 10, top: 10, bottom: -10, near: 1, far: 50 });
  scene.add(sun, sun.target);

  const mats = {};
  const mat = c => mats[c] ||= new T.MeshStandardMaterial({ color: c, roughness: .85 });
  function put(geo, m, x, y, z, parent, cast = true) {
    const o = new T.Mesh(geo, typeof m === 'string' ? mat(m) : m);
    o.position.set(x, y, z); o.castShadow = cast; o.receiveShadow = true; parent.add(o); return o;
  }
  const B = (w, h, d) => new T.BoxGeometry(w, h, d);
  const C = (a, b, h, n = 20) => new T.CylinderGeometry(a, b, h, n);
  const S = (r, n = 18) => new T.SphereGeometry(r, n, n * .7 | 0);
  function rbox(w, h, d, r = .08) { // صندوق بحواف ناعمة
    const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r;
    s.absarc(a, b, r, 0, Math.PI / 2); s.absarc(-a, b, r, Math.PI / 2, Math.PI);
    s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2);
    const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, d - r), bevelEnabled: true, bevelSize: r * .5, bevelThickness: r * .5, bevelSegments: 3, curveSegments: 6 });
    g.center(); return g;
  }
  function canvasTex(w, h, draw) {
    const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  const rnd = (x, z, k = 0) => { const v = Math.sin(x * 127.1 + z * 311.7 + k * 74.7) * 43758.5; return v - Math.floor(v); };

  // واجهات العمارات: شبابيك وبلكونات وتكييفات
  const walls = ['#f0cf9c', '#e9a77c', '#f6e3c0', '#dd8f78', '#f3bf72'];
  const facades = walls.map((c, k) => canvasTex(256, 128, (g, w, h) => {
    g.fillStyle = c; g.fillRect(0, 0, w, h);
    g.fillStyle = '#0000000f'; g.fillRect(0, h - 8, w, 8);
    for (let i = 0; i < 3; i++) {
      const x = 18 + i * 82;
      g.fillStyle = '#fff6e2'; g.fillRect(x - 4, 22, 60, 74);
      g.fillStyle = '#2b6f78'; g.fillRect(x, 26, 52, 66);
      g.fillStyle = '#7fc3c6'; g.fillRect(x + 4, 30, 20, 58); g.fillRect(x + 28, 30, 20, 58);
      if ((i + k) % 3 === 0) { g.fillStyle = '#b9553a'; g.fillRect(x - 10, 70, 72, 30); g.fillStyle = '#d9755a'; for (let j = 0; j < 7; j++) g.fillRect(x - 6 + j * 10, 74, 5, 26); }
      if ((i + k) % 3 === 1) { g.fillStyle = '#2f8f6b'; g.fillRect(x, 26, 12, 66); g.fillRect(x + 40, 26, 12, 66); }
      if ((i + k) % 3 === 2) { g.fillStyle = '#e8edee'; g.fillRect(x + 8, 98, 36, 20); g.fillStyle = '#9fb0b3'; g.beginPath(); g.arc(x + 20, 108, 7, 0, 7); g.fill(); }
    }
  }));
  const facadeMats = {};
  function facade(k, floors) {
    return facadeMats[k + '-' + floors] ||= (() => {
      const t = facades[k].clone(); t.wrapT = T.RepeatWrapping; t.repeat.set(1, floors); t.needsUpdate = true;
      return new T.MeshStandardMaterial({ map: t, roughness: .9 });
    })();
  }

  function building(x, z, floors, g) {
    const k = rnd(x, z) * 5 | 0, h = floors * .48, m = facade(k, floors), roof = mat(walls[k]);
    put(B(.94, h, .94), [m, m, roof, roof, m, m], x, h / 2, z, g);
    put(B(1, .07, 1), '#fff2d8', x, h + .02, z, g);
    const r = rnd(x, z, 2);
    if (r < .35) { put(C(.13, .13, .26), '#3d7fa6', x + .2, h + .2, z - .15, g); }
    else if (r < .7) { const d = put(new T.SphereGeometry(.17, 16, 8, 0, 6.3, 0, 1.1), '#eef2f2', x - .15, h + .12, z + .1, g); d.rotation.x = .9; mats['#eef2f2'].side = T.DoubleSide; }
    else { put(B(.36, .22, .3), '#d8a06a', x - .2, h + .15, z - .2, g); }
  }
  function tree(x, z, g, s = 1) {
    put(C(.05 * s, .08 * s, .4 * s, 8), '#8a5a34', x, .2 * s, z, g);
    put(new T.IcosahedronGeometry(.33 * s, 1), '#4f9a4a', x, .62 * s, z, g);
    put(new T.IcosahedronGeometry(.24 * s, 1), '#6fb653', x + .14 * s, .82 * s, z + .06 * s, g);
  }
  function palm(x, z, g) {
    for (let i = 0; i < 5; i++) put(C(.055, .075, .28, 8), i % 2 ? '#a06e3f' : '#8c5c33', x + i * .02, .14 + i * .26, z, g);
    for (let i = 0; i < 8; i++) { const l = put(new T.ConeGeometry(.09, .72, 4), i % 2 ? '#3f8f45' : '#57a64d', 0, 0, 0, g); const a = i * Math.PI / 4;
      l.position.set(x + .09 + Math.cos(a) * .3, 1.38, z + Math.sin(a) * .3); l.rotation.set(0, -a, -Math.PI / 2 - .45, 'YXZ'); l.scale.z = .35; }
  }
  function flowers(x, z, g) {
    put(B(.86, .12, .86), '#fff2d8', x, .06, z, g); put(B(.74, .08, .74), '#6aae4e', x, .12, z, g);
    for (let i = 0; i < 7; i++) put(S(.06, 8), ['#ff6b57', '#ffc23d', '#ffffff', '#f07f12'][i % 4], x - .28 + rnd(x, z, i) * .56, .22, z - .28 + rnd(z, x, i + 9) * .56, g);
  }
  function car(x, z, g, col, turn = 0) {
    const c = new T.Group(); c.position.set(x, 0, z); c.rotation.y = turn; g.add(c);
    put(rbox(.82, .24, .42, .07), col, 0, .2, 0, c); put(rbox(.46, .2, .36, .07), '#24525a', -.03, .39, 0, c);
    put(B(.36, .03, .34), col, -.03, .5, 0, c);
    for (const a of [-.25, .25]) for (const b of [-.2, .2]) { const w = put(C(.08, .08, .06, 14), '#24282b', a, .09, b, c); w.rotation.x = Math.PI / 2; }
  }
  function fountain(x, z, g) {
    put(C(.47, .5, .18, 28), '#fff2d8', x, .09, z, g); put(C(.4, .4, .05, 28), '#39b4c4', x, .18, z, g);
    put(C(.06, .1, .4, 12), '#fff2d8', x, .36, z, g); put(C(.2, .08, .08, 20), '#fff2d8', x, .56, z, g);
    for (let i = 0; i < 9; i++) { const d = put(S(.035, 8), '#dff8fb', x, .6, z, g, false); d.userData.drop = i / 9; d.userData.c = [x, z]; }
  }
  function sign(text, bg, fg) {
    return new T.MeshStandardMaterial({ roughness: .8, map: canvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg; g.fillRect(0, 0, w, h); g.fillStyle = fg; g.font = '700 74px "Readex Pro",Tahoma,sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.direction = 'rtl'; g.fillText(text, w / 2, h / 2 + 4);
    }) });
  }
  function sandwich() {
    const g = new T.Group();
    put(rbox(.3, .08, .17, .035), '#e8a94f', 0, .1, 0, g); put(B(.31, .03, .18), '#6fb653', 0, .05, 0, g);
    put(B(.29, .03, .16), '#d8432b', 0, .025, 0, g); put(rbox(.3, .06, .17, .025), '#d9953c', 0, -.02, 0, g);
    return g;
  }

  // المحل والبيت بيتحطوا ورا المربع بتاعهم، أو في أول جنب فاضي
  function side(L, x, z) {
    for (const [dx, dz] of [[0, -1], [1, 0], [-1, 0], [0, 1]]) { const c = (L.map[z + dz] || '')[x + dx]; if (!c || c === '#') return [dx, dz]; }
    return [0, -1];
  }
  function shop(x, z, o, g) {
    const s = new T.Group(); s.position.set(x + o[0], 0, z + o[1]); s.rotation.y = Math.atan2(-o[0], -o[1]); g.add(s);
    put(B(.98, 1, .8), '#fff2d8', 0, .5, -.08, s); put(B(.8, .42, .05), '#24525a', 0, .5, .33, s); put(B(.9, .06, .2), '#b9753f', 0, .3, .38, s);
    for (let i = 0; i < 6; i++) { const a = put(B(.165, .03, .38), i % 2 ? '#ffffff' : '#f07f12', -.41 + i * .164, .8, .46, s); a.rotation.x = .4; }
    put(B(1, .26, .06), [mat('#0b3b3d'), mat('#0b3b3d'), mat('#0b3b3d'), mat('#0b3b3d'), sign('فول وطعمية', '#0b3b3d', '#ffc23d'), mat('#0b3b3d')], 0, 1.06, .32, s);
  }
  function person(col, hair) {
    const p = new T.Group();
    put(C(.09, .14, .3, 16), col, 0, .27, 0, p); put(S(.12), '#d79a6b', 0, .54, 0, p);
    put(new T.SphereGeometry(.13, 16, 10, 0, 6.3, 0, 1.6), hair, 0, .56, -.015, p);
    for (const a of [-.045, .045]) { put(C(.04, .045, .14, 8), '#24525a', a * 1.2, .07, 0, p); put(S(.017, 8), '#1c1c1c', a, .55, .112, p, false); }
    p.userData.arms = [-1, 1].map(k => { const h = new T.Group(); h.position.set(k * .11, .38, 0); put(C(.03, .03, .2, 8), col, 0, -.09, 0, h); put(S(.035, 8), '#d79a6b', 0, -.2, 0, h); h.rotation.z = k * .3; p.add(h); return h; });
    return p;
  }
  function home(x, z, o, g) {
    const s = new T.Group(); s.position.set(x + o[0], 0, z + o[1]); s.rotation.y = Math.atan2(-o[0], -o[1]); g.add(s);
    const m = facade(4, 2);
    put(B(.98, 1.3, .8), [m, m, mat('#f3bf72'), m, mat('#f3bf72'), m], 0, .65, -.08, s); put(B(1.06, .08, .9), '#fff2d8', 0, 1.32, -.08, s);
    put(B(.36, .62, .05), '#0f7a78', 0, .31, .33, s); put(S(.025, 8), '#ffc23d', .11, .32, .37, s);
    put(B(.5, .05, .2), '#f07f12', 0, .7, .4, s);
    for (const k of [-.32, .32]) { put(B(.2, .24, .04), '#fff2d8', k, 1, .33, s); put(B(.15, .19, .05), '#2b6f78', k, 1, .335, s); }
    customer = person('#e2543c', '#2d1c14'); customer.position.set(-.33, 0, .5); s.add(customer);
  }
  function star(x, z) {
    const sh = new T.Shape(); for (let i = 0; i < 10; i++) { const r = i % 2 ? .1 : .22, a = i * Math.PI / 5 + Math.PI / 2; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const geo = new T.ExtrudeGeometry(sh, { depth: .05, bevelEnabled: true, bevelSize: .025, bevelThickness: .025, bevelSegments: 2 }); geo.center();
    const o = new T.Mesh(geo, new T.MeshStandardMaterial({ color: '#ffc21f', emissive: '#c26a00', emissiveIntensity: .45, roughness: .4 }));
    o.position.set(x, .42, z); o.castShadow = true; return o;
  }
  function cat(x, z) {
    const c = new T.Group(), col = '#e58a2e';
    const b = put(S(.17), col, 0, .16, -.04, c); b.scale.set(.85, .95, 1.1);
    put(S(.13), col, 0, .36, .07, c);
    for (const k of [-1, 1]) { const e = put(new T.ConeGeometry(.045, .09, 4), col, k * .07, .49, .06, c); e.rotation.y = .8; put(S(.02, 8), '#1c2b1c', k * .05, .38, .19, c, false); put(S(.045, 8), '#fff2d8', k * .06, .04, .12, c); }
    put(S(.05, 8), '#fff2d8', 0, .33, .175, c); put(S(.014, 6), '#d8432b', 0, .35, .222, c, false);
    const t = put(C(.025, .035, .34, 8), col, .1, .26, -.2, c); t.rotation.set(-.4, 0, -.4);
    c.position.set(x, 0, z); return c;
  }

  // الروبوت
  function makeRobot() {
    const r = new T.Group(), body = new T.Group(); r.add(body);
    put(rbox(.44, .36, .36, .1), '#ffffff', 0, .33, 0, body);
    put(B(.45, .06, .365), '#f07f12', 0, .24, 0, body);
    for (const k of [-1, 1]) { const w = put(C(.13, .13, .1, 24), '#24383a', k * .24, .13, 0, body); w.rotation.z = Math.PI / 2; const c = put(C(.06, .06, .11, 16), '#f07f12', k * .24, .13, 0, body); c.rotation.z = Math.PI / 2; }
    const head = new T.Group(); head.position.y = .68; body.add(head);
    put(rbox(.5, .34, .34, .12), '#ffffff', 0, 0, 0, head);
    const face = document.createElement('canvas'); face.width = 256; face.height = 160;
    const ft = new T.CanvasTexture(face); ft.colorSpace = T.SRGBColorSpace;
    const fm = new T.Mesh(new T.PlaneGeometry(.4, .25), new T.MeshBasicMaterial({ map: ft, transparent: true })); fm.position.set(0, 0, .181); head.add(fm);
    put(C(.012, .012, .14, 6), '#24383a', 0, .23, 0, head); const bulb = put(S(.045, 12), new T.MeshStandardMaterial({ color: '#ff7a1a', emissive: '#ff5a00', emissiveIntensity: .7 }), 0, .32, 0, head);
    for (const k of [-1, 1]) { const e = put(C(.06, .06, .05, 16), '#0f7a78', k * .265, 0, 0, head); e.rotation.z = Math.PI / 2; }
    const arms = [-1, 1].map(k => { const a = new T.Group(); a.position.set(k * .25, .42, .02); put(C(.035, .035, .22, 10), '#0f7a78', 0, -.1, 0, a); put(S(.055, 10), '#f07f12', 0, -.22, 0, a); body.add(a); return a; });
    // سهم على الأرض بيوضّح الاتجاه
    const sh = new T.Shape(); sh.moveTo(0, .2); sh.lineTo(.14, 0); sh.lineTo(-.14, 0);
    const ar = new T.Mesh(new T.ShapeGeometry(sh), new T.MeshBasicMaterial({ color: '#ffffff' })); ar.rotation.x = -Math.PI / 2; ar.rotation.z = Math.PI; ar.position.set(0, .035, .34); r.add(ar);
    held = sandwich(); held.position.set(0, .3, .34); body.add(held);
    r.userData = { body, head, bulb, arms, face(kind) {
      const g = face.getContext('2d'); g.clearRect(0, 0, 256, 160); g.fillStyle = '#0b3b3d'; g.beginPath(); g.roundRect(2, 2, 252, 156, 46); g.fill();
      g.strokeStyle = g.fillStyle = kind === 'bad' ? '#ff9a7a' : '#7ff3e4'; g.lineWidth = 13; g.lineCap = 'round';
      const L = (...p) => { g.beginPath(); g.moveTo(p[0], p[1]); for (let i = 2; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]); g.stroke(); };
      if (kind === 'bad') { for (const x of [78, 178]) { L(x - 16, 46, x + 16, 78); L(x + 16, 46, x - 16, 78); } g.beginPath(); g.arc(128, 128, 20, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      else if (kind === 'yay') { for (const x of [78, 178]) { g.beginPath(); g.arc(x, 72, 20, Math.PI, 0); g.stroke(); } g.beginPath(); g.arc(128, 98, 26, 0, Math.PI); g.fill(); }
      else { for (const x of [78, 178]) { g.beginPath(); if (kind === 'blink') L(x - 14, 64, x + 14, 64); else { g.ellipse(x, 62, 15, 21, 0, 0, 7); g.fill(); } } g.beginPath(); g.arc(128, 96, 24, .35, Math.PI - .35); g.stroke(); }
      ft.needsUpdate = true;
    } };
    r.userData.face('ok'); return r;
  }

  const yaw = d => Math.PI - d * Math.PI / 2; // اتجاه 0 يعني بعيد عن الكاميرا
  function tween(ms, fn) {
    return new Promise(res => { if (calm) ms = Math.min(ms, 120); const t = { t0: performance.now(), ms, fn, res }; tweens.add(t); });
  }
  const ease = k => k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2;

  // ندمج كل القطع الثابتة اللي من نفس المادة في قطعة واحدة، عشان اللعبة تبقى خفيفة على الموبايل
  function merge(g) {
    g.updateMatrixWorld(true); const packs = new Map(), old = [];
    g.traverse(o => {
      if (!o.isMesh || o.userData.drop !== undefined) return;
      for (let p = o; p; p = p.parent) if (p === customer) return;
      old.push(o); const src = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(); src.applyMatrix4(o.matrixWorld);
      const many = Array.isArray(o.material), parts = many ? o.geometry.groups : [{ start: 0, count: src.attributes.position.count, materialIndex: 0 }];
      for (const r of parts) {
        const m = many ? o.material[r.materialIndex] : o.material, k = m.uuid + o.castShadow; if (!m) continue;
        const p = packs.get(k) || packs.set(k, { m, cast: o.castShadow, position: [], normal: [], uv: [] }).get(k);
        for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]]) p[a].push(src.attributes[a].array.slice(r.start * n, (r.start + r.count) * n));
      }
      src.dispose();
    });
    old.forEach(o => { o.parent.remove(o); o.geometry.dispose(); });
    for (const p of packs.values()) {
      const geo = new T.BufferGeometry();
      for (const [a, n] of [['position', 3], ['normal', 3], ['uv', 2]]) { const all = new Float32Array(p[a].reduce((t, x) => t + x.length, 0)); let i = 0; for (const x of p[a]) { all.set(x, i); i += x.length; } geo.setAttribute(a, new T.BufferAttribute(all, n)); }
      put(geo, p.m, 0, 0, 0, g, p.cast);
    }
  }

  function build(L, s) {
    if (city) { scene.remove(city); city.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); }
    tweens.forEach(t => t.res()); tweens.clear(); bits = []; customer = null;
    city = new T.Group(); scene.add(city); board = { w: s.w, h: s.h };
    const road = (x, z) => { const c = Sim.cell(s, x, z); return !'#TF'.includes(c); };
    put(new T.PlaneGeometry(90, 90), '#e6c48c', 0, -.03, 0, city, false).rotation.x = -Math.PI / 2;
    let ho, so;
    if (s.home) ho = side(L, s.home.x, s.home.z);
    if (s.shop) so = side(L, s.shop.x, s.shop.z);
    for (let z = -5; z <= s.h + 3; z++) for (let x = -6; x <= s.w + 5; x++) {
      if (road(x, z)) {
        put(B(.98, .05, .98), (x + z) % 2 ? '#5c7277' : '#647b80', x, 0, z, city, false);
        for (const [dx, dz] of [[1, 0], [0, 1]]) if (road(x + dx, z + dz)) put(B(dx ? .22 : .05, .01, dx ? .05 : .22), '#fff2d8', x + dx / 2, .031, z + dz / 2, city, false);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!road(x + dx, z + dz)) put(B(dx ? .07 : 1, .09, dx ? 1 : .07), '#fff2d8', x + dx * .5, .02, z + dz * .5, city, false);
        continue;
      }
      const c = Sim.cell(s, x, z), inside = x >= 0 && z >= 0 && x < s.w && z < s.h;
      if ((s.home && x === s.home.x + ho[0] && z === s.home.z + ho[1]) || (s.shop && x === s.shop.x + so[0] && z === s.shop.z + so[1])) continue;
      if (c === 'F') { fountain(x, z, city); continue; }
      if (c === 'T') { put(B(.9, .1, .9), '#6aae4e', x, .03, z, city); tree(x, z, city); continue; }
      const front = road(x, z - 1), front2 = road(x, z - 2), r = rnd(x, z, 5);
      const low = front || front2 || z >= s.h || (menuMode && x >= s.w && z >= 0);
      if (low) { // قدّام الشارع: حاجات واطية عشان ماتغطيش الروبوت
        if (front) r < .5 ? flowers(x, z, city) : car(x, z + .1, city, ['#e2543c', '#ffc23d', '#0f7a78', '#ffffff'][rnd(x, z, 7) * 4 | 0]);
        else if (r < .5) tree(x, z, city, .8); else if (r < .75) flowers(x, z, city); else if (z > s.h + 1) building(x, z, 1, city);
      } else if (r < .13 && !inside) palm(x, z, city);
      else if (r < .22) tree(x, z, city, 1.2);
      else building(x, z, 2 + (rnd(x, z, 3) * 2.6 | 0) + (z < -2 ? 1 : 0), city);
    }
    if (s.home) home(s.home.x, s.home.z, ho, city);
    if (s.shop) shop(s.shop.x, s.shop.z, so, city);
    merge(city);
    stars = s.stars.map(t => { const o = star(t.x, t.z); city.add(o); return o; });
    cats = s.cats.map(t => { const o = cat(t.x, t.z); o.rotation.y = yaw((L.dir + 2) % 4) * 0 + .3; city.add(o); return o; });
    robot ||= makeRobot(); city.add(robot);
    const u = robot.userData; robot.position.set(s.x, 0, s.z); robot.rotation.set(0, yaw(s.d), 0); robot.scale.setScalar(1);
    u.body.position.set(0, 0, 0); u.body.rotation.set(0, 0, 0); u.arms.forEach(a => a.rotation.set(-.9, 0, 0)); u.face('ok');
    held.visible = s.carry; u.body.add(held); held.position.set(0, .3, .34); held.rotation.set(0, 0, 0);
    const cx = (s.w - 1) / 2, cz = (s.h - 1) / 2;
    sun.position.set(cx - 7, 13, cz + 6); sun.target.position.set(cx, 0, cz);
    frame();
  }

  function frame() { // نقرّب الكاميرا لأقرب مسافة اللوحة كلها باينة فيها
    const cx = (board.w - 1) / 2, cz = (board.h - 1) / 2, v = new T.Vector3(), pts = [];
    for (const x of [-.75, board.w - .25]) for (const z of [-.9, board.h - .35]) for (const y of [0, 1]) pts.push([x, y, z]);
    const tall = cam.aspect < .9;
    const dir = new T.Vector3(menuMode ? .42 : .16, menuMode ? .72 : tall ? 1.5 : 1.3, 1).normalize();
    for (let d = 4; d < 45; d += .25) {
      cam.position.set(cx, 0, cz).addScaledVector(dir, d); cam.lookAt(cx, .3, cz); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      if (pts.every(p => { v.set(...p).project(cam); return Math.abs(v.x) < (menuMode && tall ? 1.15 : .97) && v.y < .8 && v.y > -.93; })) break;
    }
    if (menuMode) { const w = 1000 * cam.aspect, wide = cam.aspect > 1.1; cam.setViewOffset(w, 1000, wide ? w * .19 : 0, wide ? 0 : 225, w, 1000); } else cam.clearViewOffset();
  }

  let nextBlink = 0;
  function tick(now) {
    requestAnimationFrame(tick);
    if (document.hidden) return;
    for (const t of tweens) { const k = Math.min(1, (now - t.t0) / t.ms); t.fn(Math.max(0, k)); if (k >= 1) { tweens.delete(t); t.res(); } }
    const s = now / 1000;
    if (!calm && city) {
      stars.forEach((o, i) => { if (!o.userData.got) { o.rotation.y = Math.sin(s * 1.6 + i) * .75; o.position.y = .42 + Math.sin(s * 2.4 + i) * .04; } });
      city.children.forEach(o => { if (o.userData.drop !== undefined) { const k = (s * .7 + o.userData.drop) % 1, a = o.userData.drop * 40; o.position.set(o.userData.c[0] + Math.cos(a) * k * .3, .6 + k * .5 - k * k * .95, o.userData.c[1] + Math.sin(a) * k * .3); } });
      if (customer) { const a = customer.userData.arms[1]; a.rotation.z = 2.5 + Math.sin(s * 7) * .3 * (Math.sin(s * .9) > 0 ? 1 : 0); }
      if (robot) robot.userData.head.position.y = .68 + Math.sin(s * 2.2) * .012;
      cats.forEach(c => { if (c.visible) c.children[1].rotation.z = Math.sin(s * 1.3) * .1; });
    }
    for (const b of bits) { b.v.y -= .012; b.o.position.add(b.v); b.o.rotation.x += .2; b.o.rotation.y += .13; if (b.o.position.y < .04) { b.o.position.y = .04; b.v.set(0, 0, 0); } }
    renderer.render(scene, cam);
  }

  return {
    init(canvas) {
      renderer = new T.WebGLRenderer({ canvas, antialias: true });
      renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
      renderer.toneMapping = T.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.02;
      const fit = () => { const r = canvas.parentElement.getBoundingClientRect(); if (r.width < 2 || r.height < 2) return; renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; frame(); };
      const ro = new ResizeObserver(fit); ro.observe(canvas.parentElement); fit(); requestAnimationFrame(tick);
    },
    get calls() { return renderer.info.render.calls; },
    build, menu(on) { menuMode = on; frame(); },
    async act(op, res, s, ms) {
      const u = robot.userData, x0 = robot.position.x, z0 = robot.position.z;
      if (op === 'go' && res.ok) {
        if (res.star) { const o = stars[s.stars.indexOf(res.star)]; o.userData.got = true; setTimeout(() => tween(380, k => { o.position.y = .42 + k * .9; o.rotation.y += .4; o.scale.setScalar(Math.max(.001, 1 - k)); }), ms * .55); }
        return tween(ms, k => { const e = ease(k); robot.position.x = x0 + (s.x - x0) * e; robot.position.z = z0 + (s.z - z0) * e; u.body.rotation.x = Math.sin(k * Math.PI) * .1; });
      }
      if (op === 'go') {
        if (!s.live) u.face('bad');
        await tween(ms * .9, k => { const p = k < .35 ? k / .35 : 1 - (k - .35) / .65; robot.position.x = x0 + DX[s.d] * .3 * p; robot.position.z = z0 + DZ[s.d] * .3 * p; u.body.rotation.z = Math.sin(k * 22) * .13 * (1 - k); }); return;
      }
      if (op === 'left' || op === 'right') { const a = robot.rotation.y, to = a + (op === 'left' ? 1 : -1) * Math.PI / 2; return tween(ms * .8, k => { robot.rotation.y = a + (to - a) * ease(k); }); }
      if (op === 'pick' && res.ok) { held.visible = true; return tween(ms, k => { held.position.y = .3 + (1 - ease(k)) * .7; held.rotation.y = (1 - k) * 6; }); }
      if (op === 'drop' && res.ok) {
        const p = new T.Vector3(); held.getWorldPosition(p); city.add(held); held.position.copy(p); const q = new T.Vector3(); customer.getWorldPosition(q);
        return tween(ms, k => { held.position.set(p.x + (q.x - p.x) * k, p.y + Math.sin(k * Math.PI) * .6 + k * .15, p.z + (q.z - p.z) * k + k * .15); held.rotation.y = k * 6; });
      }
      if (op === 'horn') {
        if (res.cat) { const c = cats[s.cats.indexOf(res.cat)], x = c.position.x, z = c.position.z; tween(620, k => { c.position.set(x, Math.sin(k * Math.PI) * 1.1, z + k * 1); c.rotation.y = k * 3; c.scale.setScalar(Math.max(.001, 1 - Math.max(0, k - .75) * 4)); }).then(() => { c.visible = false; }); }
        return tween(ms, k => u.head.scale.setScalar(1 + Math.sin(k * Math.PI * 3) * .09));
      }
      if (!res.ok) { u.face('bad'); return tween(ms, k => { u.head.rotation.y = Math.sin(k * 18) * .4 * (1 - k); }); }
    },
    sad() { robot.userData.face('bad'); },
    party() {
      const u = robot.userData; u.face('yay'); const a = robot.rotation.y;
      if (!calm) for (let i = 0; i < 70; i++) { const o = put(B(.07, .012, .05), ['#f07f12', '#ffc23d', '#0f7a78', '#ffffff', '#e2543c'][i % 5], robot.position.x, .9, robot.position.z, city, false); bits.push({ o, v: new T.Vector3((Math.random() - .5) * .1, .1 + Math.random() * .13, (Math.random() - .5) * .1) }); }
      return tween(1100, k => { u.body.position.y = Math.abs(Math.sin(k * Math.PI * 3)) * .3; robot.rotation.y = a + ease(k) * Math.PI * 2; u.arms.forEach(m => { m.rotation.x = -.9 - Math.sin(k * Math.PI) * 1.9; }); });
    },
    loop(on) { // الروبوت بيلف حوالين النافورة في شاشة البداية
      if (!on) return; const path = [[0, 2, 1], [2, 2, 0], [2, 0, 3], [0, 0, 2]]; let i = 0;
      const go = async () => { while (menuMode) { const [x, z, d] = path[i % 4], [nx, nz, nd] = path[(i + 1) % 4], a = yaw(d);
        await tween(1700, k => { if (menuMode) { robot.position.set(x + (nx - x) * k, 0, z + (nz - z) * k); robot.rotation.y = a; } }); if (!menuMode) return;
        await tween(380, k => { if (menuMode) robot.rotation.y = a + ease(k) * Math.PI / 2; }); i++; } };
      if (!calm) go();
    }
  };
})();
