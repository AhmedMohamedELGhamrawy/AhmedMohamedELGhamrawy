// المستوى الثاني: ورشة التطبيقات
{
  const IC = { btn: '<rect x="3" y="8" width="18" height="9" rx="4.500"/><path d="M8 12.500h8"/>', lbl: '<path d="M5 6h14M12 6v13M9 19h6"/>', txt: '<rect x="3" y="7" width="18" height="11" rx="2"/><path d="M7 10.500v4M10 14.500h7"/>', img: '<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="9.500" r="1.800"/><path d="M4 18l6-5 4 3 3-3 4 4"/>' };
  const TY = { btn: 'زرار', lbl: 'نص', txt: 'خانة كتابة', img: 'صورة' };
  const PIC = {
    duck: () => `<svg viewBox="0 0 120 112"><path d="M14 74q-8-22 6-28 8 14 28 12Q38 48 42 32 48 12 68 14 88 16 88 36q0 10-6 16 26 6 22 30-4 24-44 24-38 0-46-32z" fill="#ffc52e"/><path d="M34 74q14 22 42 8-6-20-24-20z" fill="#eaa400"/><path d="M86 30l24 6q-8 14-24 10z" fill="#e8622a"/><circle cx="72" cy="32" r="5" fill="#14292b"/><circle cx="74" cy="30" r="1.600" fill="#fff"/></svg>`,
    lamp: s => `<svg viewBox="0 0 120 112">${s.lamp ? '<g stroke="#ffc52e" stroke-width="6" stroke-linecap="round"><path d="M60 4v8M20 18l7 7M100 18l-7 7M8 52h9M103 52h9"/></g>' : ''}<path d="M60 20c-20 0-32 14-32 31 0 14 9 19 13 30h38c4-11 13-16 13-30 0-17-12-31-32-31z" fill="${s.lamp ? '#ffdf6b' : '#c9d6da'}"/><path d="M48 54l8 10 4-9 4 9 8-10M56 64v17M64 64v17" fill="none" stroke="${s.lamp ? '#c26a00' : '#7f9299'}" stroke-width="3"/><path d="M43 84h34v8H43zM46 94h28v7H46z" fill="#5c7480"/></svg>`,
    dice: s => { const P = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]][s.dice || 0]; return `<svg viewBox="0 0 120 112"><rect x="16" y="14" width="88" height="88" rx="20" fill="#a02c12"/><rect x="16" y="8" width="88" height="88" rx="20" fill="#e2543c"/>${P.length ? P.map(i => `<circle cx="${36 + i % 3 * 24}" cy="${28 + (i / 3 | 0) * 24}" r="8" fill="#fff"/>`).join('') : '<text x="60" y="68" text-anchor="middle" font-size="46" font-weight="700" fill="#fff">؟</text>'}</svg>`; }
  };
  const num = v => Number(String(v).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)));
  const LV = [
    { name: 'صوت البطة', ask: 'سارة عايزة تطبيق فيه بطة، ولما تدوس الزرار البطة تتكلم.', idea: 'أي تطبيق ليه شاشة فيها عناصر، وبلوكات بتقول كل عنصر يعمل إيه. ده بالظبط اللي بيحصل في App Inventor.',
      slots: [{ t: 'img', id: 'pic', need: 'هنا نشوف البطة', pic: 'duck' }, { t: 'btn', id: 'b1', need: 'هنا ندوس', text: 'اتكلمي!' }],
      hats: [['b1', 'لما ندوس «اتكلمي!»']], acts: [['snd', 'شغّل صوت البطة', 's', s => { s.quack = 1; K.snd('duck'); }], ['title', 'غيّر العنوان لـ «بطة»', '', s => { s.title = 'بطة'; }]],
      checks: [['ندوس الزرار، والبطة تتكلم', s => s.quack]], tips: ['نحط صورة الأول، وتحتها زرار. وبعدها نختار البلوك اللي فيه صوت.', 'تحت «لما ندوس» نحط «شغّل صوت البطة».'], sol: { b1: ['snd'] } },
    { name: 'بطاقة ترحيب', ask: 'عمر عايز تطبيق يسأله عن اسمه، ويقوله أهلًا.', idea: 'التطبيق أخد كلام من المستخدم، واستخدمه في الرد. ده اسمه إدخال وإخراج.',
      slots: [{ t: 'txt', id: 'name', need: 'هنا نكتب الاسم', ph: 'اسمك إيه؟' }, { t: 'btn', id: 'b1', need: 'هنا ندوس', text: 'سلّم عليّا' }, { t: 'lbl', id: 'out', need: 'هنا يظهر الترحيب' }],
      hats: [['b1', 'لما ندوس «سلّم عليّا»']], acts: [['a', 'اكتب في الترحيب: «أهلًا يا الاسم»', '', s => { s.out = 'أهلًا يا الاسم'; }], ['b', 'اكتب في الترحيب: «أهلًا يا» + اللي في خانة الاسم', '', s => { s.out = 'أهلًا يا ' + s.name; }], ['c', 'امسح خانة الاسم', '', s => { s.name = ''; }]],
      checks: [['نكتب اسم وندوس، والتطبيق يرحّب بنفس الاسم', (s, e) => e.before.name?.trim() && s.out === 'أهلًا يا ' + e.before.name]], tips: ['الاسم بيتغيّر من حد للتاني، فمحتاجين البلوك اللي بياخد من الخانة.', 'نستخدم «أهلًا يا» + اللي في خانة الاسم.'], sol: { b1: ['b'] } },
    { name: 'عدّاد الأهداف', ask: 'الكابتن عايز يعدّ أهداف الماتش، ويرجع للصفر مع كل ماتش جديد.', idea: 'العدّاد ده متغيّر: مكان بنحفظ فيه رقم، ونزوّده أو نصفّره وقت ما نحب.',
      slots: [{ t: 'lbl', id: 'score', need: 'هنا يظهر عدد الأهداف' }, { t: 'btn', id: 'b1', need: 'هنا نزوّد هدف', text: 'جووون!' }, { t: 'btn', id: 'b2', need: 'هنا نبدأ ماتش جديد', text: 'ماتش جديد' }], init: { score: 0 },
      hats: [['b1', 'لما ندوس «جووون!»'], ['b2', 'لما ندوس «ماتش جديد»']], acts: [['one', 'خلّي الأهداف = 1', '', s => { s.score = 1; }], ['inc', 'خلّي الأهداف = الأهداف + 1', '', s => { s.score++; }], ['zero', 'خلّي الأهداف = 0', '', s => { s.score = 0; }]],
      checks: [['نوصل لـ 3 أهداف', s => s.score === 3], ['ندوس «ماتش جديد» ويرجع 0', (s, e) => e.id === 'b2' && e.before.score > 0 && s.score === 0]], tips: ['لو خلّينا الأهداف = 1، هتفضل 1 مهما ندوس. محتاجين نزوّد على القديم.', '«جووون!»: الأهداف + 1. و«ماتش جديد»: الأهداف = 0.'], sol: { b1: ['inc'], b2: ['zero'] } },
    { name: 'كشّاف النور', ask: 'النور قطع! عايزين لمبة ننوّرها ونطفيها، والشاشة تغمق معاها.', idea: 'الزرار الواحد ممكن ينفّذ أكتر من أمر، والتطبيق بيفتكر حالته: منوّر ولا مطفي.',
      slots: [{ t: 'img', id: 'pic', need: 'هنا نشوف اللمبة', pic: 'lamp' }, { t: 'btn', id: 'b1', need: 'هنا ننوّر', text: 'نوّر' }, { t: 'btn', id: 'b2', need: 'هنا نطفي', text: 'اطفي' }],
      hats: [['b1', 'لما ندوس «نوّر»'], ['b2', 'لما ندوس «اطفي»']], acts: [['on', 'نوّر اللمبة', '', s => { s.lamp = 1; }], ['off', 'اطفي اللمبة', '', s => { s.lamp = 0; }], ['dark', 'خلّي الشاشة غامقة', 's', s => { s.dark = 1; }], ['light', 'خلّي الشاشة فاتحة', 's', s => { s.dark = 0; }]],
      checks: [['«نوّر»: اللمبة تنوّر والشاشة فاتحة', (s, e) => e.id === 'b1' && s.lamp && !s.dark], ['«اطفي»: اللمبة تطفي والشاشة تغمق', (s, e) => e.id === 'b2' && !s.lamp && s.dark]], tips: ['كل زرار محتاج أمرين: واحد للمبة وواحد للشاشة.', '«نوّر»: نوّر اللمبة + شاشة فاتحة. «اطفي»: اطفي اللمبة + شاشة غامقة.'], sol: { b1: ['on', 'light'], b2: ['off', 'dark'] } },
    { name: 'حاسبة العيدية', ask: 'ليلى أخدت عيدية من جدو ومن تيتة، وعايزة تعرف المجموع.', idea: 'لصق الكلام غير جمع الأرقام: 10 جنب 20 بتبقى 1020، لكن مجموعهم 30.',
      slots: [{ t: 'txt', id: 'a', need: 'هنا نكتب عيدية جدو', ph: 'عيدية جدو', num: 1 }, { t: 'txt', id: 'b', need: 'هنا نكتب عيدية تيتة', ph: 'عيدية تيتة', num: 1 }, { t: 'btn', id: 'b1', need: 'هنا ندوس نحسب', text: 'احسب' }, { t: 'lbl', id: 'out', need: 'هنا يظهر المجموع' }],
      hats: [['b1', 'لما ندوس «احسب»']], acts: [['glue', 'المجموع = عيدية جدو جنبها عيدية تيتة', '', s => { s.out = `${s.a || ''}${s.b || ''}`; }], ['sum', 'المجموع = عيدية جدو + عيدية تيتة', '', s => { s.out = num(s.a || 0) + num(s.b || 0); }], ['sub', 'المجموع = عيدية جدو − عيدية تيتة', '', s => { s.out = num(s.a || 0) - num(s.b || 0); }]],
      checks: [['نكتب رقمين وندوس، والمجموع يطلع صح', s => num(s.a) > 0 && num(s.b) > 0 && s.out === num(s.a) + num(s.b)]], tips: ['نجرّب بـ 10 و20. المفروض يطلع كام؟', 'نستخدم البلوك اللي فيه علامة +.'], sol: { b1: ['sum'] } },
    { name: 'النرد السحري', ask: 'نهزّ الموبايل يطلع رقم عشوائي، ولو طلع 6 يقول «كسبت!».', idea: 'استخدمنا حدث جديد (هزّ الموبايل)، ورقم عشوائي، وشرط «لو». دي أساسيات أي لعبة موبايل.', shake: true,
      slots: [{ t: 'img', id: 'pic', need: 'هنا نشوف النرد', pic: 'dice' }, { t: 'lbl', id: 'out', need: 'هنا تظهر النتيجة' }],
      hats: [['shake', 'لما نهزّ الموبايل']], acts: [['six', 'خلّي النرد = 6', '', s => { s.dice = 6; }], ['if', 'لو النرد = 6 اكتب «كسبت!»، وإلا اكتب «جرّب تاني»', 'c', s => { s.out = s.dice === 6 ? 'كسبت!' : 'جرّب تاني'; }], ['rnd', 'خلّي النرد = رقم عشوائي من 1 لـ 6', '', s => { const k = s.k = (s.k || 0) + 1; let v; do v = k % 4 === 3 ? 6 : 1 + Math.random() * 5 | 0; while (v === s.dice); s.dice = v; K.snd('roll'); }]],
      checks: [['نهزّ، ولو مش 6 يقول «جرّب تاني»', s => s.dice > 0 && s.dice < 6 && s.out === 'جرّب تاني'], ['لما يطلع 6 يقول «كسبت!»', (s, e) => s.dice === 6 && s.out === 'كسبت!' && s.k > 0]], tips: ['لازم الرقم يطلع الأول، وبعدها نسأل: هو 6 ولا لأ؟', 'الأول «رقم عشوائي»، وتحته بلوك «لو النرد = 6».'], sol: { shake: ['rnd', 'if'] } }
  ];
  let L, placed, prog, cur, step, s, done;
  const icon = t => `<svg viewBox="0 0 24 24" aria-hidden="true">${IC[t]}</svg>`;
  const fresh = () => { s = { title: L.name, ...L.init }; done = L.checks.map(() => false); };
  function phone() {
    const live = step === 2;
    $('sc').className = s.dark ? 'dark' : '';
    $('sc').innerHTML = `<h3>${esc(s.title)}</h3>` + L.slots.map((c, i) => {
      if (i >= placed) return `<div class="gh ${i === placed ? 'now' : ''}">${c.need}</div>`;
      if (c.t === 'img') return PIC[c.pic](s); if (c.t === 'btn') return `<button data-b="${c.id}" ${live ? '' : 'tabindex="-1"'}>${c.text}</button>`;
      if (c.t === 'txt') return `<input id="in-${c.id}" data-i="${c.id}" ${c.num ? 'inputmode="numeric" maxlength="6"' : 'maxlength="16"'} placeholder="${c.ph}" aria-label="${c.ph}" value="${esc(s[c.id] ?? '')}" ${live ? '' : 'disabled'}>`;
      return `<div class="lb">${esc(s[c.id] ?? (live ? '' : 'نص'))}</div>`;
    }).join('');
  }
  function panel() {
    const st = `<div class="steps">${['التصميم', 'البلوكات', 'التجربة'].map((t, i) => `<span class="${i === step ? 'on' : ''}">${t}</span>`).join('')}</div>`; let h = '';
    if (step === 0) h = `<p>نختار العنصر المناسب للمكان المنقّط على الشاشة.</p><div class="pal">${Object.keys(TY).map(t => `<button class="cp" data-t="${t}">${icon(t)}${TY[t]}</button>`).join('')}</div>`;
    if (step === 1) h = `<p>${L.hats.length > 1 ? 'ندوس على زرار من الأصفر، وبعدها نختار أوامره.' : 'نختار الأوامر اللي تتنفّذ.'}</p>${L.hats.map(([id, t]) => `<div class="hat ${cur === id ? 'on' : ''}"><button class="h" data-h="${id}" aria-pressed="${cur === id}">${t}</button>${prog[id].map((a, i) => { const x = L.acts.find(q => q[0] === a); return `<button class="bk ${x[2]}" data-del="${id}:${i}" aria-label="شيل: ${x[1]}">${x[1]}</button>`; }).join('') || '<span class="em">لسه مفيش أوامر</span>'}</div>`).join('')}
<h3>الأوامر</h3><div class="pal">${L.acts.map(a => `<button class="bk ${a[2]}" data-a="${a[0]}">${a[1]}</button>`).join('')}</div><button class="big" id="try">جرّب التطبيق</button>`;
    if (step === 2) h = `<p>التطبيق شغّال. نجرّبه بإيدينا على الموبايل:</p>${L.shake ? '<button class="big" id="shk">هزّ الموبايل</button>' : ''}<ul class="ck">${L.checks.map((c, i) => `<li class="${done[i] ? 'y' : ''}"><i></i>${c[0]}</li>`).join('')}</ul><button id="ed" style="background:#ffe9ad">نعدّل البلوكات</button>`;
    $('pn').innerHTML = st + h;
  }
  const draw = () => { phone(); panel(); };
  function fire(id) {
    if (step !== 2 || done.every(Boolean)) return; const before = { ...s };
    if (!prog[id]?.length) return K.oops('الزرار ده لسه ملوش أوامر. نرجع نعدّل البلوكات.');
    K.snd('tap'); for (const a of prog[id]) L.acts.find(x => x[0] === a)[3](s);
    let hit = false; L.checks.forEach((c, i) => { if (!done[i] && c[1](s, { id, before })) { done[i] = true; hit = true; } });
    draw(); if (hit) K.snd('ok'); if (id === 'shake') { $('ph').classList.remove('shake'); void $('ph').offsetWidth; $('ph').classList.add('shake'); }
    if (done.every(Boolean)) return K.win('التطبيق اشتغل زي ما اتطلب بالظبط.');
    if (!hit && ++miss >= (L.shake ? 6 : 4)) { miss = 0; K.oops('لسه مش زي المطلوب؟ نعدّل البلوكات ونجرّب تاني.'); }
  }
  let miss = 0;
  function click(e) {
    const b = e.target.closest('button'); if (!b) return; const d = b.dataset;
    if (d.t) { const c = L.slots[placed]; if (d.t !== c.t) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); return K.oops(`«${c.need}» محتاج عنصر تاني غير «${TY[d.t]}».`); }
      placed++; K.snd('tap'); if (placed === L.slots.length) { step = 1; K.snd('ok'); K.say('الشاشة جاهزة! دلوقتي نقول لكل عنصر يعمل إيه.'); } return draw(); }
    if (d.h) { cur = d.h; return draw(); }
    if (d.a) { if (prog[cur].length >= 4) return; prog[cur].push(d.a); K.snd('tap'); return panel(); }
    if (d.del) { const [h, i] = d.del.split(':'); prog[h].splice(+i, 1); cur = h; K.snd('del'); return panel(); }
    if (b.id === 'try') { if (!Object.values(prog).some(x => x.length)) return K.oops('نختار أمر واحد على الأقل الأول.'); step = 2; miss = 0; fresh(); draw(); $('g').scrollTop = 0; return K.say('جرّب التطبيق كأنك المستخدم.'); }
    if (b.id === 'ed') { step = 1; fresh(); draw(); return K.say(L.ask); }
    if (b.id === 'shk') return fire('shake'); if (d.b) fire(d.b);
  }
  const art = `<svg viewBox="0 0 520 460" role="img" aria-label="موبايل كبير عليه بطة وزراير، وحواليه بلوكات برمجة"><circle cx="262" cy="236" r="206" fill="#ffd968"/><g transform="rotate(-7 260 230)"><rect x="152" y="22" width="222" height="420" rx="36" fill="#1c2b33"/><rect x="164" y="40" width="198" height="376" rx="24" fill="#d9f1f3"/><path d="M164 330q50-22 99-4t99-8v74a24 24 0 0 1-24 24H188a24 24 0 0 1-24-24z" fill="#45aeb8"/><g transform="translate(188 128) scale(1.300)">${PIC.duck().replace(/<\/?svg[^>]*>/g, '')}</g><path d="M176 322q46-18 88-2t86-6v14q-46 14-88 0t-86 6z" fill="#2f929c"/><rect x="190" y="354" width="146" height="44" rx="22" fill="#d13f1f"/><text x="263" y="383" text-anchor="middle" font-family="Readex Pro,Tahoma" font-weight="700" font-size="20" fill="#fff">اتكلمي!</text><text x="263" y="82" text-anchor="middle" font-family="Readex Pro,Tahoma" font-weight="700" font-size="20" fill="#14292b">صوت البطة</text></g><g font-family="Readex Pro,Tahoma" font-weight="600" font-size="19" text-anchor="middle"><path d="M330 236q0-22 22-22h126q22 0 22 22v26H384l-6 7h-14l-6-7h-28z" fill="#d13f1f"/><text x="415" y="246" fill="#fff">لما ندوس</text><path d="M330 266h28l6 7h14l6-7h116v42H330z" fill="#2364c4"/><text x="415" y="296" fill="#fff">شغّل صوت</text></g><g transform="translate(34 78) rotate(-10)"><rect width="92" height="92" rx="24" fill="#fff"/><g transform="translate(6 6) scale(.680)">${PIC.lamp({ lamp: 1 }).replace(/<\/?svg[^>]*>/g, '')}</g></g><g transform="translate(22 256) rotate(8)">${PIC.dice({ dice: 5 }).replace(/<\/?svg[^>]*>/g, '')}</g></svg>`;
  K.start({ key: 'cfy-l2', title: 'ورشة التطبيقات', course: 'المستوى الثاني: تطبيقات الموبايل', sub: 'نصمّم الشاشة، نركّب البلوكات، ونجرّب التطبيق بإيدينا. 6 تطبيقات صغيرة لـ 6 زباين.', art, levels: LV,
    open(l, i, g) { L = l; placed = 0; step = 0; prog = Object.fromEntries(L.hats.map(h => [h[0], []])); cur = L.hats[0][0]; fresh(); g.innerHTML = '<div id="ws2"><div id="ph"><div id="sc"></div></div><div class="pan" id="pn"></div></div>'; g.onclick = click; g.oninput = e => { if (e.target.dataset.i) s[e.target.dataset.i] = e.target.value; }; draw(); } });
}
