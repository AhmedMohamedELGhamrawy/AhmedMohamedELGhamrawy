// يوضع بعد engine.js داخل عقدة «محرك اللعبة» في n8n
const START_DAY = '2026-12-26';
const CONTENT = $('محتوى ٣٠ يوم').first().json.t.split('\n').map((l) => {
  const x = l.split('~');
  return { l: +x[0], e: { t: x[1], i: x[2].split('|'), f: x[3], src: x[4] }, w: { c: 'اسم ' + x[5], a: x[6], alt: x[7] ? x[7].split('|') : [], h: x[8].split('|'), f: x[9], src: x[10] } };
});
const body = $('طلب من اللعبة').first().json.body || {};
let out;
try {
  const req = JSON.parse(String(body.p || '{}').slice(0, 20000));
  req.g = body.g || '';
  out = engine(req, $('صفوف المجموعة').all().map((r) => r.json), Date.now(), CONTENT, START_DAY);
} catch (e) { out = { res: { ok: false, error: 'server' }, writes: [] }; }
return [{ json: { res: JSON.stringify(out.res), writes: out.writes, n: out.writes.length } }];
