// المستوى الثالث: استوديو المواقع
{
  const S = (b, l) => `<svg viewBox="0 0 120 80" role="img" aria-label="${l}">${b}</svg>`;
  const P = {
    pizza: S('<rect width="120" height="80" fill="#ffe2a8"/><path d="M60 72L26 20q34-18 68 0z" fill="#ffc52e"/><path d="M22 22q38-22 76 0l-5 8q-33-17-66 0z" fill="#c9762c"/><circle cx="50" cy="36" r="6" fill="#d13f1f"/><circle cx="70" cy="34" r="6" fill="#d13f1f"/><circle cx="60" cy="52" r="6" fill="#d13f1f"/>', 'بيتزا'),
    cat: S('<rect width="120" height="80" fill="#cdeee4"/><path d="M36 74V24l14 12h20l14-12v50z" fill="#f08a3c"/><circle cx="51" cy="50" r="4" fill="#14292b"/><circle cx="69" cy="50" r="4" fill="#14292b"/><path d="M56 59h8l-4 5z" fill="#7a1350"/>', 'قطة'),
    ball: S('<rect width="120" height="80" fill="#8fd6a0"/><circle cx="60" cy="40" r="27" fill="#fff"/><path d="M60 27l12 9-5 14H53l-5-14zM60 13v14M72 36l14-5M67 50l9 12M53 50l-9 12M48 36l-14-5" fill="#14292b" stroke="#14292b" stroke-width="3"/>', 'كورة'),
    book: S('<rect width="120" height="80" fill="#cfe0ff"/><path d="M60 22q-18-12-38-6v48q20-6 38 6 18-12 38-6V16q-20-6-38 6z" fill="#fff" stroke="#2364c4" stroke-width="4"/><path d="M60 22v48" stroke="#2364c4" stroke-width="4"/>', 'كتاب')
  };
  const BASE = `:host{all:initial;display:block}*{box-sizing:border-box}.page{font:14px/1.5 "IBM Plex Sans Arabic",Tahoma,sans-serif;direction:rtl;padding:10px;min-height:inherit;background:#fff;color:#14292b;overflow-wrap:anywhere}h1{font-size:19px;line-height:1.3;margin:0 0 6px}p{margin:0 0 8px}ul{margin:0 0 8px;padding:0 20px 0 0}svg{width:100%;display:block;margin-bottom:8px}button{font:600 14px Tahoma;border:0;background:#dde5e6;color:#14292b;padding:6px 10px}.card{background:#ffe2a8;color:#14292b;padding:8px;min-width:34px;text-align:center;font-weight:700}`;
  const c = (sel, prop, opts, want, ar, ph) => ({ sel, prop, opts, want, ar, ph });
  const cards = '<div class="box"><div class="card">1</div><div class="card">2</div><div class="card">3</div></div>';
  const LV = [
    { name: 'محل البيتزا', ask: 'عم حسن عايز صفحة لمحله: العنوان فوق، بعده الصورة، وتحتها الكلام.', idea: 'أي موقع مبني من عناصر HTML: h1 للعنوان، img للصورة، وp للكلام. والمتصفح بيعرضها بالترتيب.',
      parts: [['p', '<p>سخنة وبتوصل لحد البيت</p>', 'فقرة كلام'], ['h1', '<h1>بيتزا عم حسن</h1>', 'عنوان كبير'], ['img', '<img src="pizza.png">', 'صورة', P.pizza]], want: ['h1', 'img', 'p'], tips: ['نبص على المطلوب من فوق لتحت، ونختار بنفس الترتيب.', 'h1 وبعدها img وبعدها p.'] },
    { name: 'قايمة الطلبات', ask: 'عم حسن عايز قايمة بالأصناف تحت العنوان. كل قايمة ليها بداية ونهاية.', idea: 'ul بتفتح القايمة و</ul> بتقفلها، وكل صنف جوّه li. معظم عناصر HTML بتتفتح وتتقفل كده.',
      parts: [['c', '</ul>', 'نهاية القايمة'], ['a', '<li>مارجريتا</li>', 'صنف'], ['o', '<ul>', 'بداية القايمة'], ['h', '<h1>المنيو</h1>', 'عنوان كبير'], ['b', '<li>سجق</li>', 'صنف']], want: ['h', 'o', 'a', 'b', 'c'], tips: ['العنوان الأول، وبعده نفتح القايمة.', 'h1، ul، مارجريتا، سجق، وبعدين </ul>.'] },
    { name: 'عيادة القطط', ask: 'دكتورة منى عايزة ألوان عيادتها: خلفية خضرا فاتحة وعنوان أخضر غامق.', idea: 'HTML بيقول إيه موجود، وCSS بيقول شكله إيه. background للخلفية وcolor للون الكلام.',
      html: `<h1>عيادة القطط</h1>${P.cat}<p>قطتك في إيد أمينة</p>`, css: [c('.page', 'background', ['white', 'gold', 'honeydew'], 'honeydew', 'لون الخلفية'), c('h1', 'color', ['darkgreen', 'crimson', 'black'], 'darkgreen', 'لون العنوان')], tips: ['نغيّر اختيار واحد كل مرة، ونقارن بالمطلوب.', 'الخلفية honeydew والعنوان darkgreen.'] },
    { name: 'زرار يشد العين', ask: 'فريق الكورة عايز زرار «اشترك» كبير ومدوّر ولونه برتقالي.', idea: 'padding هي المسافة جوّه العنصر، وborder-radius بتدوّر الحواف. دول سر شكل أي زرار حلو.',
      html: `<h1>أكاديمية النجوم</h1>${P.ball}<button>اشترك</button>`, css: [c('button', 'background', ['silver', 'orange', 'skyblue'], 'orange', 'لون الزرار'), c('button', 'padding', ['2px', '14px', '30px'], '14px', 'المسافة جوّه الزرار'), c('button', 'border-radius', ['0px', '6px', '40px'], '40px', 'تدوير الحواف')], tips: ['نجرّب كل قيمة ونشوف الزرار بيتغيّر إزاي.', 'orange و14px و40px.'] },
    { name: 'رف المكتبة', ask: 'المكتبة عايزة الكروت جنب بعض في النص، وبينهم مسافة.', idea: 'display: flex بترصّ العناصر جنب بعض، وgap بتعمل مسافة بينهم. كل المواقع الحديثة بتستخدمها.',
      html: `<h1>كتب الأسبوع</h1>${P.book}${cards}`, css: [c('.box', 'display', ['block', 'flex'], 'flex', 'طريقة الرصّ'), c('.box', 'justify-content', ['start', 'center', 'end'], 'center', 'مكان الكروت'), c('.box', 'gap', ['0px', '10px', '26px'], '10px', 'المسافة بينهم')], tips: ['نبدأ بـ display، لأن الباقي مش هيبان من غيرها.', 'flex وcenter و10px.'] },
    { name: 'موبايل وكمبيوتر', ask: 'المكتبة عايزة الكروت جنب بعض على الكمبيوتر، وتحت بعض على الموبايل.', idea: 'اسم ده تصميم متجاوب: نفس الصفحة بتغيّر شكلها حسب حجم الشاشة باستخدام @media.', two: true,
      html: `<h1>كتب الأسبوع</h1>${P.book}${cards}`, always: '.box{display:flex;gap:8px}', css: [c('.box', 'flex-direction', ['row', 'column'], 'row', 'على الكمبيوتر'), c('.box', 'flex-direction', ['row', 'column'], 'column', 'على الموبايل', true)], tips: ['ندوس «موبايل» و«كمبيوتر» ونقارن الاتنين بالمطلوب.', 'row يعني جنب بعض، وcolumn يعني تحت بعض.'] }
  ];
  let L, list, val, phone, err;
  const part = id => L.parts.find(p => p[0] === id);
  const html = ids => L.html || ids.map(i => part(i)[3] || part(i)[1]).join('');
  const css = v => (L.always || '') + (L.css || []).map((x, i) => v[i] && (!x.ph || phone) ? `${x.sel}{${x.prop}:${v[i]}}` : '').join('');
  function page(host, ids, v) { (host.shadowRoot || host.attachShadow({ mode: 'open' })).innerHTML = `<style>${BASE}${css(v)}</style><div class="page">${html(ids)}</div>`; }
  function draw() {
    const w = L.want || []; page($('pa'), w, (L.css || []).map(x => x.want)); page($('pb'), list, val);
    document.querySelectorAll('.br').forEach(b => b.classList.toggle('ph', !!L.two && phone));
    if (L.two) $('sw').innerHTML = [['كمبيوتر', false], ['موبايل', true]].map(([t, p]) => `<button data-p="${+p}" aria-pressed="${p === phone}">${t}</button>`).join('');
    let h = '';
    if (L.parts) {
      const li = id => /^<li/.test(part(id)[1]);
      h = `<h3>العناصر</h3><div class="pal">${L.parts.filter(p => !list.includes(p[0])).map(p => `<button class="tg" data-add="${p[0]}">${p[2]}<code>${esc(p[1])}</code></button>`).join('') || '<p>استخدمنا كل العناصر.</p>'}</div><h3>كود HTML</h3><div class="cd">${list.map((id, i) => `<button class="ln ${li(id) ? 'in' : ''} ${err === i ? 'er' : ''}" data-rm="${i}" aria-label="شيل السطر ${i + 1}">${esc(part(id)[1])}</button>`).join('') || '<span dir="rtl" style="text-align:right">ندوس على عنصر عشان ينزل هنا</span>'}</div>${list.length ? '<p>ندوس على أي سطر عشان نشيله.</p>' : ''}`;
    } else h = `<h3>كود CSS</h3><div class="cd">${L.css.map((x, i) => `<div class="cs ${err === i ? 'er' : ''}"><p dir="rtl" style="direction:rtl;text-align:right;font-family:'IBM Plex Sans Arabic',Tahoma">${x.ar}</p><p>${x.ph ? '@media (max-width: 600px) ' : ''}${x.sel} { ${x.prop}: <b>${val[i] || '؟'}</b>; }</p><div class="opts">${x.opts.map(o => `<button class="opt" data-o="${i}:${o}" aria-pressed="${val[i] === o}">${o}</button>`).join('')}</div></div>`).join('')}</div>`;
    $('pn').innerHTML = h + '<button class="big" id="ok">سلّم الموقع للزبون</button>';
  }
  function check() {
    err = -1;
    if (L.parts) { err = L.want.findIndex((x, i) => list[i] !== x); if (err >= 0) { const m = err >= list.length ? 'لسه ناقص عنصر في الصفحة.' : `السطر ${err + 1} مش في مكانه. نقارن بالمطلوب من فوق لتحت.`; draw(); return K.oops(m); } }
    else { err = L.css.findIndex((x, i) => val[i] !== x.want); if (err >= 0) { const x = L.css[err]; if (L.two) phone = !!x.ph; draw(); return K.oops(val[err] ? `«${x.ar}» لسه مختلف عن المطلوب.` : `لسه ما اخترناش «${x.ar}».`); } }
    draw(); K.win('الزبون استلم الموقع زي ما طلبه.');
  }
  function click(e) {
    const b = e.target.closest('button'); if (!b || !$('win').hidden) return; const d = b.dataset;
    if (b.id === 'ok') { b.disabled = true; return check(); }
    err = -1; if (d.add) { list.push(d.add); K.snd('tap'); } if (d.rm) { list.splice(+d.rm, 1); K.snd('del'); }
    if (d.o) { const [i, v] = d.o.split(':'); val[+i] = v; if (L.two) phone = !!L.css[i].ph; K.snd('tap'); } if (d.p) phone = d.p === '1';
    draw();
  }
  const art = `<svg viewBox="0 0 520 440" role="img" aria-label="شاشة موقع كبيرة حواليها عناصر HTML وفرشة ألوان"><circle cx="260" cy="222" r="204" fill="#ffc3cc"/><rect x="66" y="64" width="388" height="286" rx="24" fill="#3a1029"/><rect x="80" y="104" width="360" height="232" rx="10" fill="#fff"/><circle cx="96" cy="84" r="7" fill="#ffc52e"/><circle cx="118" cy="84" r="7" fill="#5cc98a"/><rect x="142" y="75" width="286" height="18" rx="9" fill="#6d3355"/><rect x="80" y="104" width="360" height="116" fill="#ffe2a8"/><g transform="translate(76 88) scale(1.700)">${P.pizza.replace(/<\/?svg[^>]*>/g, '').replace(/<rect[^>]*>/, '')}</g><rect x="284" y="130" width="136" height="20" rx="10" fill="#7a1350"/><rect x="314" y="162" width="106" height="12" rx="6" fill="#b98aa5"/><rect x="336" y="184" width="84" height="26" rx="13" fill="#e8622a"/><g fill="#ffdbe1"><rect x="98" y="238" width="102" height="80" rx="12"/><rect x="209" y="238" width="102" height="80" rx="12"/><rect x="320" y="238" width="102" height="80" rx="12"/></g><circle cx="149" cy="270" r="17" fill="#2364c4"/><path d="M260 252l20 35h-40z" fill="#1d8a45"/><rect x="354" y="253" width="34" height="34" rx="8" fill="#ffc52e"/><g font-family="Consolas,monospace" font-weight="700" font-size="30" text-anchor="middle"><g transform="rotate(-8 90 370)"><rect x="24" y="338" width="132" height="58" rx="16" fill="#7a1350"/><text x="90" y="377" fill="#fff">&lt;h1&gt;</text></g><g transform="rotate(7 420 366)"><rect x="350" y="334" width="146" height="58" rx="16" fill="#ffc52e"/><text x="423" y="373" direction="ltr" style="unicode-bidi:bidi-override" fill="#3a1029">color:</text></g></g></svg>`;
  K.start({ key: 'cfy-l3', title: 'استوديو المواقع', course: 'المستوى الثالث: ويب ديزاين', sub: 'زباين طالبين مواقع، وإحنا نبنيها بكود HTML وCSS حقيقي. 6 طلبات من محل البيتزا للمكتبة.', art, levels: LV,
    open(l, i, g) { L = l; list = []; val = (L.css || []).map(() => ''); phone = false; err = -1; g.innerHTML = `<div id="w"><div class="pv"><section class="br"><h3>المطلوب</h3><div class="pg" id="pa"></div></section><section class="br me"><h3>موقعنا</h3><div class="pg" id="pb"></div></section></div>${L.two ? '<div class="sw" id="sw"></div>' : ''}<div class="pan" id="pn"></div></div>`; g.onclick = click; g.oninput = null; draw(); } });
}
