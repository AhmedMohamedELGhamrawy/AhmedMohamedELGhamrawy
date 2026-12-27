// اختبار المحرك ببيانات وهمية حتى لا تنكشف الإجابات: node caravan-backend/test-engine.js
const assert = require('assert'), crypto = require('crypto'), engine = require('./engine.js');
const C = [0, 1, 2].map((d) => ({ e: { t: 't', i: ['1', '2', '3', '4', '5' + d], f: 'f', src: 's' }, w: { c: 'اسم غزوة', a: 'بني كلمة', alt: ['بنو كلمة'], h: ['h1', 'h2', 'h3'], f: 'f', src: 's' } }));
let db = {}, now = Date.parse('2027-01-02T10:00:00Z');
const call = (q) => { const r = engine(q, Object.values(db), now, C, '2027-01-01'); r.writes.forEach((w) => { db[w.k] = w; }); return r.res; };
const A = call({ a: 'create', t: 'الصحاب', n: 'أحمد', pin: '١٢٣٤' }); assert(A.ok);
assert.equal(call({ a: 'join', g: A.g, n: 'منى', pin: '5555' }).error, 'new');
const B = call({ a: 'join', g: A.g.toLowerCase(), n: 'منى', pin: '5555', ok: 1 }); assert(B.ok);
assert.equal(call({ a: 'join', g: 'ZZZZZZ', n: 'x y', pin: '5555' }).error, 'group');
assert.equal(call({ a: 'state', g: A.g, id: A.id, token: B.token }).error, 'auth');
const as = (u, q) => call({ g: u.g, id: u.id, token: u.token, ...q });
assert.equal(as(A, { a: 'start' }).error, 'photo'); assert.equal(as(A, { a: 'photo', img: 'data:text/html;base64,/9j/AA' }).error, 'img'); assert.equal(as(A, { a: 'photo', img: 'data:image/jpeg;base64,/9j/' + 'A'.repeat(16000) }).error, 'img');
assert(as(A, { a: 'photo', img: 'data:image/jpeg;base64,/9j/AAAA' }).ok); assert(as(B, { a: 'photo', img: 'data:image/jpeg;base64,/9j/BBBB' }).ok);
assert.equal(as(B, { a: 'photos', ids: [A.id] }).photos[0].img, 'data:image/jpeg;base64,/9j/AAAA'); assert(!JSON.stringify(as(B, { a: 'state' })).includes('base64')); assert.equal(call({ g: A.g, a: 'photos', ids: [A.id] }).error, 'auth');
const solve = (words, right) => { const used = new Set(); return right.map((w) => { const i = words.findIndex((x, j) => x === w && !used.has(j)); used.add(i); return i; }); };
const play = (u, secs = 6) => {
  let r = as(u, { a: 'start' }); const D = C.find((c) => r.puzzle.items.includes(c.e.i[4]));
  assert(!JSON.stringify(r).includes('"fact"')); now += secs * 1000;
  const v = solve(r.puzzle.items, D.e.i); r = as(u, { a: 'answer', s: 0, v }); assert(r.reveal.ok);
  assert.deepEqual(as(u, { a: 'answer', s: 0, v: [] }).sc, r.sc); // لا إعادة احتساب
  r = as(u, { a: 'start' }); assert.equal(r.puzzle.hints.length, 2); now += secs * 1000;
  return as(u, { a: 'answer', s: 1, v: 'غزوة بنو كلمه' });
};
let r = play(A); assert(r.done && r.ok === true); assert.equal(r.total, 290); assert.equal(r.bonus, 0);
assert.equal(as(A, { a: 'start' }).total, 290); assert.equal(as(A, { a: 'answer', s: 1, v: 'x' }).total, 290); // محاولة واحدة
r = as(B, { a: 'state' }); assert.equal(r.state.players.find((p) => p.id === A.id).d, 290); assert(!/كلمة|"f"/.test(JSON.stringify(r)));
as(B, { a: 'start' }); now += 70000; r = as(B, { a: 'answer', s: 0, v: [0, 1, 2, 3, 4] }); assert.equal(r.reveal.pts, 0); // انتهى الوقت
assert.equal(as(B, { a: 'answer', s: 1, v: 'x' }).error, 'stage'); assert.equal(as(B, { a: 'answer', s: 2, v: 'x' }).error, 'stage');
as(B, { a: 'start' }); as(B, { a: 'hint', s: 1, h: 1 }); r = as(B, { a: 'hint', s: 1, h: 1 }); assert.equal(r.puzzle.hints.length, 3); // ضغطة مكررة = تلميح واحد
assert(as(B, { a: 'answer', s: 1, v: 'خطأ' }).miss); r = as(B, { a: 'answer', s: 1, v: 'بني كلمة' }); assert.equal(r.reveal.pts, 120);
now += 864e5; r = play(A); assert.equal(r.bonus, 10); assert.equal(r.streak, 2);
now += 864e5; r = play(A); assert.equal(r.bonus, 20);
now += 2 * 864e5; assert.equal(as(A, { a: 'state' }).state.players[0].s, 0); r = play(A); assert.equal(r.bonus, 0);
// عبور منتصف الليل بتوقيت القاهرة (22:00 UTC شتاءً)
now = Date.parse('2027-01-09T21:59:50Z'); r = as(A, { a: 'start' }); assert.equal(r.puzzle.day, '2027-01-09'); now += 20000;
assert(as(A, { a: 'answer', s: 0, day: '2027-01-09', v: [0, 0] }).error); assert(as(A, { a: 'answer', s: 0, day: '2027-01-09', v: [] }).reveal); assert.equal(as(A, { a: 'state' }).state.day, '2027-01-10');
// السبت 9 يناير بداية أسبوع؛ الصيف يبدأ اليوم 21:00 UTC
now = Date.parse('2027-07-01T21:00:05Z'); assert.equal(as(A, { a: 'state' }).state.day, '2027-07-02');
for (let i = 0; i < 4; i++) assert.equal(call({ a: 'join', g: A.g, n: 'احمد', pin: '0000' }).error, 'wrong');
assert.equal(call({ a: 'join', g: A.g, n: 'أحمد', pin: '0000' }).error, 'locked'); assert.equal(call({ a: 'join', g: A.g, n: 'أحمد', pin: '1234' }).error, 'locked');
now += 16 * 6e4; const A2 = call({ a: 'join', g: A.g, n: 'أحمد', pin: '1234' }); assert(A2.ok && A2.id === A.id);
const pl = JSON.parse(db['p:' + A.g + ':' + A.id].v); assert(!JSON.stringify(pl).includes('1234"')); assert.equal(pl.tok[0], crypto.createHash('sha256').update(A2.token).digest('hex'));
console.log('كل اختبارات المحرك نجحت');
// درس اليوم: الأسئلة مقفولة حتى يُشاهد المقطع أو يُقرأ الملخص
{
  const V = C.map((c, i) => ({ ...c, v: { n: i + 1, yt: 'x', s: 100, e: 400, title: 't', place: 'p', sum: 'ملخص' } })); let D = {}, t = Date.parse('2027-01-02T10:00:00Z');
  const go = (q) => { const x = engine(q, Object.values(D), t, V, '2027-01-01'); x.writes.forEach((w) => { D[w.k] = w; }); return x.res; };
  const u = go({ a: 'create', t: 'الصحاب', n: 'أحمد', pin: '1234' }), me = (q) => go({ g: u.g, id: u.id, token: u.token, ...q });
  assert(me({ a: 'photo', img: 'data:image/jpeg;base64,/9j/AAAA' }).state.ls); assert.equal(me({ a: 'start' }).error, 'lesson'); assert.equal(me({ a: 'answer', s: 0, v: [] }).error, 'nostart');
  let x = me({ a: 'lesson' }); assert(x.ok && !x.seen && x.lesson.sum); assert(!JSON.stringify(x).includes('"i"')); assert.equal(me({ a: 'start' }).error, 'lesson'); assert.equal(me({ a: 'answer', s: 0, v: [] }).error, 'stage');
  assert.equal(me({ a: 'seen', how: 'r' }).error, 'early'); assert.equal(me({ a: 'seen', how: 'z' }).error, 'bad'); assert.equal(me({ a: 'start' }).error, 'lesson');
  t += 31000; assert.equal(me({ a: 'seen', how: 'v' }).error, 'early'); assert(me({ a: 'seen', how: 'r' }).ok); x = me({ a: 'start' }); assert.equal(x.puzzle.left, 60); assert.equal(me({ a: 'lesson' }).seen, 'r');
  t += 864e5; me({ a: 'lesson' }); t += 181000; assert(me({ a: 'seen', how: 'v' }).ok); assert(me({ a: 'start' }).puzzle);
}
console.log('اختبارات درس اليوم نجحت');
