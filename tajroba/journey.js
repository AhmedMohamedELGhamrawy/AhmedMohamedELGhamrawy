'use strict';
// خريطة رحلة السيرة: محطات بترتيب الأحداث لا بمواقعها الجغرافية، وكل محطة تبدأ عند درس من الدروس الستة والأربعين
window.JOURNEY = (() => {
  const LESSONS = 46, H = 1420, STEP = 80, Y0 = 74, TOP = 34;
  const STOPS = [['مكة', 1], ['غار حراء', 4], ['الحبشة', 8], ['الطائف', 11], ['العقبة', 12], ['غار ثور', 14], ['المدينة', 15], ['بدر', 19], ['أحد', 24], ['الخندق', 28], ['الحديبية', 30], ['خيبر', 34], ['مؤتة', 36], ['فتح مكة', 38], ['حنين', 40], ['تبوك', 43], ['حجة الوداع', 45]]
    .map(([t, from], i, a) => ({ t, from, to: a[i + 1] ? a[i + 1][1] - 1 : LESSONS, x: i % 2 ? 226 : 134, y: Y0 + i * STEP, side: i % 2 ? 1 : -1, share: a[i + 1] ? (from - 1) / LESSONS : 1 }));
  const n = (v) => +v.toFixed(1);
  const legs = STOPS.slice(1).map((b, i) => { const a = STOPS[i], m = (a.y + b.y) / 2; return `C${a.x} ${m} ${b.x} ${m} ${b.x} ${b.y}`; });
  const road = (k = legs.length) => `M${STOPS[0].x} ${STOPS[0].y}${legs.slice(0, k).join('')}`;

  // رسوم صغيرة: أماكن ومعالم فقط، بلا أشخاص
  const mount = (x, y, w, h, a = '#d99a5c', b = '#c27f45') => `<path fill="${a}" d="M${n(x - w / 2)} ${y}L${n(x - w * .06)} ${n(y - h)} ${n(x + w * .1)} ${n(y - h * .86)} ${n(x + w / 2)} ${y}Z"/><path fill="${b}" d="M${n(x - w * .06)} ${n(y - h)}L${n(x + w * .1)} ${n(y - h * .86)} ${n(x + w / 2)} ${y}H${n(x + w * .12)}Z"/>`;
  const palm = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="none" stroke="#8a5a35" stroke-width="4" stroke-linecap="round" d="M0 0Q3-14 1-28"/><path fill="none" stroke="#2f7d4c" stroke-width="4.5" stroke-linecap="round" d="M1-29Q-9-37-17-27M1-29Q11-37 19-27M1-29Q-5-42-14-41M1-29Q7-42 16-41M1-29Q-7-26-10-17M1-29Q9-26 12-17"/></g>`;
  const kaaba = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="#f3dfb8" d="M-34 5Q0-5 34 5 0 15-34 5Z"/><path fill="#1d1a1f" d="M-20 3V-35H20V3Z"/><path fill="#d9a72e" d="M-20-27H20v5H-20ZM5 3V-14h8V3Z"/></g>`;
  const house = (x, y, w = 24, h = 18) => `<path fill="#e9c795" d="M${x} ${y}v-${h}h${w}v${h}Z"/><path fill="#b98352" d="M${x - 2} ${y - h}h${w + 4}v4h-${w + 4}ZM${x + w / 2 - 3} ${y}v-9h7v9Z"/>`;
  const tent = (x, y, s = 1, c = '#fff6e6') => `<g transform="translate(${x} ${y}) scale(${s})"><path fill="${c}" d="M-20 0L0-24 20 0Z"/><path fill="#8e2140" d="M-6 0L0-15 6 0Z"/></g>`;
  const cave = (x, y) => `<path fill="#4a2a24" d="M${x - 9} ${y}Q${x - 8} ${y - 17} ${x} ${y - 17}T${x + 9} ${y}Z"/>`;
  const fort = (x, y) => `<path fill="#b98352" d="M${x - 34} ${y}v-30h7v5h7v-5h7v5h9v-20h7v5h7v-5h7v20h9v-5h7v5h7v-5h7v30Z" transform="translate(-4 0)"/><path fill="#7a4a2c" d="M${x - 9} ${y}v-13q7-9 14 0v13ZM${x - 24} ${y - 13}h5v6h-5ZM${x + 14} ${y - 13}h5v6h-5Z"/>`;
  const ship = (x, y) => `<path fill="#fff6e6" d="M${x} ${y - 7}v-31q21 11 21 31Z"/><path fill="none" stroke="#5b3320" stroke-width="3" stroke-linecap="round" d="M${x - 1} ${y - 4}v-37"/><path fill="#8a5a35" d="M${x - 25} ${y - 5}h51q-5 14-16 14h-19q-11 0-16-14Z"/>`;
  const bush = (x, y, c = '#2f7d4c') => `<path fill="${c}" d="M${x - 13} ${y}q-3-11 6-12 6-11 14-1 9 1 6 13Z"/>`;

  const X = (i) => i % 2 ? 306 : 54, Y = (i) => Y0 + i * STEP; // مركز رسم المحطة على جانب الطريق
  const ART = [
    () => mount(X(0) - 30, Y(0) + 6, 74, 48) + mount(X(0) + 34, Y(0) + 6, 58, 38) + kaaba(X(0) + 2, Y(0) + 8, .9),
    () => mount(X(1), Y(1) + 8, 106, 76) + cave(X(1) - 8, Y(1) - 36),
    () => ship(X(2) - 4, Y(2) + 2),
    () => mount(X(3) + 18, Y(3) + 2, 90, 54, '#b9a35c', '#9a8445') + bush(X(3) - 26, Y(3) + 8) + bush(X(3), Y(3) + 10, '#3c8f58') + bush(X(3) + 27, Y(3) + 8) + `<g fill="#6d3a7c"><circle cx="${X(3) - 27}" cy="${Y(3) + 2}" r="3"/><circle cx="${X(3) - 21}" cy="${Y(3) + 4}" r="3"/><circle cx="${X(3) + 3}" cy="${Y(3) + 4}" r="3"/><circle cx="${X(3) + 29}" cy="${Y(3) + 2}" r="3"/></g>`,
    () => mount(X(4) - 24, Y(4) + 6, 74, 54) + mount(X(4) + 26, Y(4) + 6, 66, 44) + tent(X(4), Y(4) + 9, .8),
    () => mount(X(5) + 6, Y(5) + 8, 104, 64, '#cf8a55', '#a9683f') + cave(X(5) - 2, Y(5) + 7),
    () => palm(X(6) - 34, Y(6) + 4, 1.1) + palm(X(6) + 36, Y(6) + 2, 1) + house(X(6) - 28, Y(6) + 8, 24, 20) + house(X(6) + 3, Y(6) + 8, 28, 26) + palm(X(6) - 2, Y(6) + 10, .8),
    () => mount(X(7) + 22, Y(7) - 6, 72, 34, '#eccb92', '#ddb273') + `<ellipse cx="${X(7) - 6}" cy="${Y(7) + 3}" rx="21" ry="8" fill="#a9683f"/><ellipse cx="${X(7) - 6}" cy="${Y(7)}" rx="21" ry="8" fill="#e0b37c"/><ellipse cx="${X(7) - 6}" cy="${Y(7)}" rx="14" ry="5" fill="#2c7a7f"/><path fill="none" stroke="#6b4226" stroke-width="3" d="M${X(7) - 24} ${Y(7)}v-25h36v25"/>` + palm(X(7) + 34, Y(7) + 8, .9),
    () => mount(X(8) - 26, Y(8) + 6, 84, 46, '#b8604a', '#96453a') + mount(X(8) + 14, Y(8) + 6, 96, 62, '#b8604a', '#96453a') + mount(X(8) + 40, Y(8) + 10, 34, 18, '#d08a62', '#b06d4a'),
    () => house(X(9) + 10, Y(9) - 20, 24, 18) + palm(X(9) - 12, Y(9) - 16, .8) + `<path fill="#7a4a2c" d="M${X(9) - 46} ${Y(9) - 10}q46-14 104 4v14q-56-18-104-4Z"/><path fill="none" stroke="#e0b37c" stroke-width="4" d="M${X(9) - 46} ${Y(9) + 8}q46-12 104 4"/>`,
    () => `<path fill="none" stroke="#7a4a2c" stroke-width="7" stroke-linecap="round" d="M${X(10)} ${Y(10) + 8}Q${X(10) + 3} ${Y(10) - 10} ${X(10)} ${Y(10) - 26}M${X(10) + 1} ${Y(10) - 14}l14-12"/><path fill="#3c8f58" d="M${X(10) - 38} ${Y(10) - 26}q2-20 22-18 14-16 30-2 24-2 24 18-10 10-26 6-28 8-50-4Z"/>` + tent(X(10) - 32, Y(10) + 9, .6) + tent(X(10) + 34, Y(10) + 9, .6),
    () => fort(X(11), Y(11) + 6) + palm(X(11) - 40, Y(11) + 9, .85) + palm(X(11) + 40, Y(11) + 9, .85),
    () => `<path fill="#a9b867" d="M0 ${Y(12) + 8}V${Y(12) - 18}Q30 ${Y(12) - 40} 62 ${Y(12) - 20}T112 ${Y(12) + 8}Z"/><path fill="#8b9d4d" d="M0 ${Y(12) + 8}V${Y(12) - 2}Q40 ${Y(12) - 16} 96 ${Y(12) + 8}Z"/>` + bush(X(12) - 18, Y(12) + 2) + `<path stroke="#5b3320" stroke-width="3" d="M${X(12) + 14} ${Y(12)}v-46"/><path fill="#fff6e6" d="M${X(12) + 15} ${Y(12) - 46}q12-6 28 0v17q-16-6-28 0Z"/>`,
    () => mount(X(13) - 34, Y(13) + 4, 62, 42) + mount(X(13) + 32, Y(13) + 4, 70, 50) + kaaba(X(13), Y(13) + 8, 1.15),
    () => mount(X(14) - 34, Y(14) + 6, 74, 66, '#cf8a55', '#a9683f') + mount(X(14) + 32, Y(14) + 6, 68, 56, '#cf8a55', '#a9683f') + `<path fill="#f6dfb6" d="M${X(14) - 14} ${Y(14) + 8}Q${X(14) + 6} ${Y(14) - 20} ${X(14) - 4} ${Y(14) - 34} ${X(14) + 14} ${Y(14) - 14} ${X(14) + 16} ${Y(14) + 8}Z"/>`,
    () => `<ellipse cx="${X(15)}" cy="${Y(15) + 5}" rx="30" ry="7" fill="#2c7a7f"/>` + palm(X(15) - 34, Y(15) + 6, 1) + palm(X(15) + 34, Y(15) + 6, 1.1) + tent(X(15) - 8, Y(15) - 6, .9) + tent(X(15) + 16, Y(15) - 4, .7, '#f2ca8c'),
    () => mount(X(16) + 4, Y(16) + 8, 96, 58, '#d9a366', '#c08850') + `<path fill="#fff6e6" d="M${X(16) - 2} ${Y(16) - 46}h7v-18h-7Z"/>` + tent(X(16) - 34, Y(16) + 10, .6) + tent(X(16) + 40, Y(16) + 10, .6),
  ];
  const svg = `<svg viewBox="0 -${TOP} 360 ${H + TOP}" aria-hidden="true"><path fill="#f8dcae" d="M0-${TOP}H360V${H}H0Z"/>
    <path fill="#f2ca8c" d="M360 20C290 60 330 120 280 190S330 300 360 330ZM0 330C70 360 40 430 90 480S30 590 0 610ZM360 560C300 600 330 690 290 740S320 850 360 880ZM0 860C60 890 40 960 80 1010S40 1110 0 1130ZM360 1080C300 1110 330 1190 290 1240S320 1370 360 1400Z"/>
    <path fill="#dfe0a4" d="M0 508Q70 496 112 522T96 612Q40 634 0 610Z"/>
    <path fill="#2c7a7f" d="M0 176C44 168 100 184 104 214S96 268 58 274 16 284 0 280Z"/><path fill="none" stroke="#ffffff66" stroke-width="3" stroke-linecap="round" d="M10 196q6-5 12 0M74 206q6-5 12 0M12 252q6-5 12 0"/>
    <path fill="none" stroke="#a9683f" stroke-width="13" stroke-linecap="round" d="${road()}"/><path fill="none" stroke="#fff6e6" stroke-width="8" stroke-linecap="round" d="${road()}"/><path id="road" fill="none" stroke="#8e2140" stroke-width="8" stroke-linecap="round" d="${road()}"/>
    ${ART.map((f, i) => `<g class="place" data-i="${i}">${f()}</g>`).join('')}<g id="stops"></g></svg>`;

  // نصيب الطريق عند كل محطة، ثم مكان اللاعب بينها بحسب ما قطع من الرحلة
  let cuts;
  const measure = () => cuts = cuts || (() => { const p = document.createElementNS('http://www.w3.org/2000/svg', 'path'), L = STOPS.map((s, i) => { p.setAttribute('d', road(i)); return i ? p.getTotalLength() : 0; }); return L.map((v) => v / L[L.length - 1]); })();
  const along = (share) => { const c = measure(); let i = STOPS.findIndex((s) => s.share > share) - 1; if (i < 0) return 1; const a = STOPS[i], b = STOPS[i + 1]; return c[i] + (c[i + 1] - c[i]) * ((share - a.share) / (b.share - a.share)); };
  return { LESSONS, TOP, STOPS, svg, along };
})();
