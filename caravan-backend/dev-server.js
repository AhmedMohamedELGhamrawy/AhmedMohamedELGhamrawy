// تشغيل محلي للتجربة: node caravan-backend/dev-server.js  ثم افتح http://localhost:8099
const http = require('http'), fs = require('fs'), path = require('path'), engine = require('./engine.js');
const C = JSON.parse(fs.readFileSync(process.argv[2] || path.join(__dirname, 'private/content.json'))), db = {}, docs = path.join(__dirname, '../docs');
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
let shift = 0;
http.createServer((q, s) => {
  if (q.method === 'POST') { let b = ''; q.on('data', (c) => { b += c; }); q.on('end', () => { const f = new URLSearchParams(b); if (q.url === '/shift') { shift += +f.get('ms'); return s.end(); } const r = engine(JSON.parse(f.get('p')), Object.values(db), Date.now() + shift, C, '2026-12-26'); r.writes.forEach((w) => { db[w.k] = w; }); setTimeout(() => s.end(JSON.stringify(r.res)), 80); }); return; }
  let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html';
  if (p === '/config.js') { s.setHeader('content-type', 'text/javascript'); return s.end("window.CARAVAN_API='/api'"); }
  const f = path.join(docs, path.normalize(p)); if (!f.startsWith(docs) || !fs.existsSync(f)) { s.statusCode = 404; return s.end(); }
  s.setHeader('content-type', T[path.extname(f)] || 'text/plain'); fs.createReadStream(f).pipe(s);
}).listen(8099);
