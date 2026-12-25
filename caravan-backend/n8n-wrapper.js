// يوضع بعد engine.js داخل عقدة «محرك اللعبة» في n8n
const START_DAY = '2026-12-26';
const CONTENT = $('محتوى ٣٠ يوم').first().json.t.split('\n').map((l) => {
  const x = l.split('~');
  return { e: { t: x[3], i: x[4].split('|'), f: x[5], src: x[6] }, w: { c: 'اسم ' + x[7], a: x[8], alt: x[9] ? x[9].split('|') : [], h: x[10].split('|'), f: x[11], src: x[12] } };
});
const body = $('طلب من اللعبة').first().json.body || {};
let out;
try {
  const req = JSON.parse(String(body.p || '{}').slice(0, 20000));
  req.g = body.g || '';
  out = engine(req, $('صفوف المجموعة').all().map((r) => r.json), Date.now(), CONTENT, START_DAY);
} catch (e) { out = { res: { ok: false, error: 'server' }, writes: [] }; }
return [{ json: { res: JSON.stringify(out.res), writes: out.writes, n: out.writes.length } }];
