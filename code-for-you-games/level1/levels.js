// المراحل وقواعد اللعبة (من غير رسم)، عشان نقدر نختبرها لوحدها.
// رموز الخريطة: S بداية، . شارع، # مبنى، T شجرة، F نافورة، B محل، H بيت الزبون، * نجمة، C قطة
// الاتجاهات: 0 فوق، 1 يمين، 2 تحت، 3 شمال
const STAGES = [
  { name: 'وصّل الساندوتش', idea: 'ترتيب الأوامر',
    done: 'الكمبيوتر بينفّذ الأوامر واحد ورا التاني، من فوق لتحت. لو الترتيب اتغيّر، النتيجة بتتغيّر.' },
  { name: 'لفّ حوالين الميدان', idea: 'التكرار',
    done: 'بدل ما نكتب نفس البلوك كذا مرة، بنحطه مرة واحدة جوه «كرّر». ده موجود في سكراتش بنفس الشكل.' },
  { name: 'اسمع الزرار', idea: 'الأحداث',
    done: 'البرنامج بيستنى حاجة تحصل، زي دوسة زرار، وبعدها ينفّذ. كده بتتعمل أزرار التحكم في كل الألعاب.' }
];

const LEVELS = [
  { stage: 0, name: 'أول توصيلة', map: ['S..H'], dir: 1, blocks: ['go', 'drop'], par: 4,
    ask: 'الروبوت معاه الساندوتش. نوصّله لحد البيت، وبعدين نسلّمه.',
    tips: ['نعدّ المربعات اللي بين الروبوت والبيت. كل مربع محتاج «تحرّك خطوة».', '3 مرات «تحرّك خطوة»، وفي الآخر «سلّم الساندوتش».'],
    sol: ['go', 'go', 'go', 'drop'] },
  { stage: 0, name: 'ناخد لفّة', map: ['##H', '##.', 'S..'], dir: 1, blocks: ['go', 'left', 'right', 'drop'], par: 6,
    ask: 'البيت مش على نفس الخط. نمشي، ونلف، ونكمّل.',
    tips: ['«لِفّ» بتغيّر اتجاه الروبوت بس، ومش بتحرّكه من مكانه.', 'خطوتين، «لِفّ شمال»، خطوتين، وبعدين نسلّم.'],
    sol: ['go', 'go', 'left', 'go', 'go', 'drop'] },
  { stage: 0, name: 'المحل الأول', map: ['B..', '.#.', 'S#H'], dir: 0, blocks: ['go', 'left', 'right', 'pick', 'drop'], par: 10,
    ask: 'المرة دي الساندوتش لسه في المحل. ناخده الأول، وبعدين نوصّله.',
    tips: ['لازم نقف عند المحل قبل «خد الساندوتش».', 'خطوتين، «خد»، يمين، خطوتين، يمين، خطوتين، «سلّم».'],
    sol: ['go', 'go', 'pick', 'right', 'go', 'go', 'right', 'go', 'go', 'drop'] },

  { stage: 1, name: 'الشارع الطويل', map: ['S.....H'], dir: 1, blocks: ['go', 'repeat', 'drop'], par: 3, max: 4,
    ask: 'الشارع طويل، ومعانا 4 بلوكات بس. نستخدم «كرّر».',
    tips: ['نحط «تحرّك خطوة» جوه «كرّر»، ونظبط الرقم على عدد المربعات.', '«كرّر 6» وجواها «تحرّك خطوة». و«سلّم» تحتها، برّه التكرار.'],
    sol: [['repeat', 6, ['go']], 'drop'] },
  { stage: 1, name: 'حوالين النافورة', map: ['.*.', '*F*', 'S*.'], dir: 1, blocks: ['go', 'left', 'right', 'repeat'], par: 4, max: 5,
    ask: 'نلفّ حوالين النافورة ونلم النجوم الأربعة، بـ 5 بلوكات بس.',
    tips: ['الميدان ليه 4 جوانب زي بعض. نفكّر في جانب واحد: نمشي قد إيه ونلف فين؟', '«كرّر 4» وجواها: خطوة، خطوة، «لِفّ شمال».'],
    sol: [['repeat', 4, ['go', 'go', 'left']]] },
  { stage: 1, name: 'السلّم', map: ['###H', '##..', '#..#', 'S.##'], dir: 1, blocks: ['go', 'left', 'right', 'repeat', 'drop'], par: 6, max: 7,
    ask: 'الطريق شكله سلّم. إيه الحركة اللي بتتعاد كل مرة؟',
    tips: ['درجة السلّم الواحدة: خطوة، لفّة، خطوة، ولفّة ترجّعنا لنفس الاتجاه.', '«كرّر 3» وجواها: خطوة، شمال، خطوة، يمين. وبعدها «سلّم».'],
    sol: [['repeat', 3, ['go', 'left', 'go', 'right']], 'drop'] },

  { stage: 2, name: 'زرار قدّام', live: true, map: ['*.#*', '#...', 'S.#*'], dir: 1, blocks: ['go', 'left', 'right'], par: 3,
    hats: ['up', 'left', 'right'], pre: { left: ['left'], right: ['right'] },
    ask: 'زرارين اللف جاهزين، وزرار ↑ فاضي. نبرمجه، وبعدين نسوق الروبوت بنفسنا ونلم النجوم.',
    tips: ['ندوس على بلوك «لما ندوس ↑»، وبعدين نختار الأمر اللي يحرّك الروبوت.', 'تحت «لما ندوس ↑» نحط «تحرّك خطوة»، وبعدها نشغّل ونلعب بالأزرار.'],
    sol: { up: ['go'], left: ['left'], right: ['right'] } },
  { stage: 2, name: 'دراع التحكم', live: true, map: ['*...*', '.#T#.', '.....', 'S#*#.'], dir: 0, blocks: ['go', 'left', 'right'], par: 3,
    hats: ['up', 'left', 'right'],
    ask: 'التلات أزرار فاضيين. نبرمج دراع التحكم كله ونلم النجوم.',
    tips: ['كل زرار ليه أمر واحد شبه شكله.', '↑ تحرّك خطوة، ← لِفّ شمال، → لِفّ يمين.'],
    sol: { up: ['go'], left: ['left'], right: ['right'] } },
  { stage: 2, name: 'القطة في السكة', live: true, map: ['##.CH', '##.##', 'SC.*#'], dir: 1, blocks: ['go', 'left', 'right', 'horn'], par: 4,
    hats: ['up', 'left', 'right', 'bell'],
    ask: 'فيه قطط قاعدة في السكة. نبرمج زرار الجرس كمان، وناخد النجمة ونوصّل الساندوتش للبيت.',
    tips: ['الجرس محتاج أمر يعمل صوت، عشان القطة تقوم.', 'تحت «لما ندوس الجرس» نحط «زمّر». ونزمّر وإحنا واقفين قدّام القطة.'],
    sol: { up: ['go'], left: ['left'], right: ['right'], bell: ['horn'] } }
];

const DX = [0, 1, 0, -1], DZ = [-1, 0, 1, 0];

const Sim = {
  start(L) {
    const s = { x: 0, z: 0, d: L.dir, w: L.map[0].length, h: L.map.length, stars: [], cats: [], carry: true, delivered: false, live: !!L.live, L };
    L.map.forEach((r, z) => [...r].forEach((c, x) => {
      if (c === 'S') { s.x = x; s.z = z; }
      if (c === '*') s.stars.push({ x, z, got: false });
      if (c === 'C') s.cats.push({ x, z, gone: false });
      if (c === 'B') { s.shop = { x, z }; s.carry = false; }
      if (c === 'H') s.home = { x, z };
    }));
    return s;
  },
  cell(s, x, z) { return (s.L.map[z] || '')[x] || '#'; },
  // ينفّذ أمر واحد ويرجّع اللي حصل
  step(s, op) {
    if (op === 'left') { s.d = (s.d + 3) % 4; return { ok: true }; }
    if (op === 'right') { s.d = (s.d + 1) % 4; return { ok: true }; }
    if (op === 'go') {
      const x = s.x + DX[s.d], z = s.z + DZ[s.d];
      if (s.cats.some(c => !c.gone && c.x === x && c.z === z)) return { ok: false, why: 'cat' };
      if ('#TF'.includes(this.cell(s, x, z))) return { ok: false, why: 'wall' };
      s.x = x; s.z = z;
      const star = s.stars.find(t => !t.got && t.x === x && t.z === z);
      if (star) star.got = true;
      if (s.live && s.home && x === s.home.x && z === s.home.z && s.stars.every(t => t.got)) s.delivered = true;
      return { ok: true, star, delivered: s.delivered };
    }
    if (op === 'pick') {
      if (s.carry) return { ok: false, why: 'have' };
      if (!s.shop || s.x !== s.shop.x || s.z !== s.shop.z) return { ok: false, why: 'noshop' };
      s.carry = true; return { ok: true };
    }
    if (op === 'drop') {
      if (!s.carry) return { ok: false, why: 'empty' };
      if (s.x !== s.home.x || s.z !== s.home.z) return { ok: false, why: 'nothome' };
      s.carry = false; s.delivered = true; return { ok: true, delivered: true };
    }
    if (op === 'horn') {
      const cat = s.cats.find(c => !c.gone && c.x === s.x + DX[s.d] && c.z === s.z + DZ[s.d]);
      if (cat) cat.gone = true;
      return { ok: true, cat };
    }
    return { ok: true };
  },
  won(s) { return s.stars.every(t => t.got) && (!s.home || s.delivered); }
};
if (typeof module !== 'undefined') module.exports = { STAGES, LEVELS, Sim };
