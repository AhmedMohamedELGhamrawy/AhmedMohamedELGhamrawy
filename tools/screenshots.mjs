// Takes iPhone-sized screenshots of the app in Arabic and English, and fails
// if any Arabic text is left on screen in English mode.
// Run: npx http-server www -p 8080 -s &  then  node tools/screenshots.mjs
import { webkit, devices } from 'playwright';
import fs from 'node:fs';

const BASE = process.env.BASE_URL || 'http://localhost:8080/';
const OUT = 'screenshots';
fs.mkdirSync(OUT, { recursive: true });
const AR = /[ء-ي]/;
const leftovers = new Map();

async function arabicLeft(page, screen) {
  const found = await page.evaluate(() => {
    const AR = /[ء-ي]/;
    const out = [];
    const tw = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    let n;
    while ((n = tw.nextNode())) {
      const v = n.nodeValue.trim();
      const p = n.parentElement;
      if (!v || !AR.test(v) || !p || p.closest('[data-ribh-keep]')) continue;
      if (p.closest('script,style')) continue;
      // Arabic shown on purpose next to English (dhikr, quoted Arabic words)
      if (/[A-Za-z]/.test(v)) continue;
      out.push(v);
    }
    return out;
  });
  for (const v of found) if (!leftovers.has(v)) leftovers.set(v, screen);
}

async function clickText(page, re) {
  const loc = page.locator('button', { hasText: re }).first();
  if (!(await loc.count())) return false;
  try { await loc.click({ timeout: 3000 }); } catch { return false; }
  await page.waitForTimeout(400);
  return true;
}

async function run(lang) {
  const browser = await webkit.launch();
  const ctx = await browser.newContext({ ...devices['iPhone 15 Pro Max'], locale: lang === 'ar' ? 'ar-EG' : 'en-US' });
  const page = await ctx.newPage();
  const shot = async (name) => {
    await page.screenshot({ path: `${OUT}/${lang}-${name}.png` });
    if (lang === 'en') await arabicLeft(page, name);
    // layout check: anything wider than the screen or cut off at the sides
    const lay = await page.evaluate(() => {
      const W = document.documentElement.clientWidth;
      const bad = [];
      for (const el of document.body.querySelectorAll('*')) {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility === 'hidden') continue;
        if (r.left < -2 || r.right > W + 2) {
          if (el.closest('[class*="overflow-x"],[class*="carousel"],[class*="snap"]')) continue;
          bad.push(`${el.tagName.toLowerCase()}.${String(el.className).slice(0, 40)} [${Math.round(r.left)}..${Math.round(r.right)}] "${(el.textContent || '').trim().slice(0, 30)}"`);
        }
      }
      return { dir: document.documentElement.dir, scroll: document.documentElement.scrollWidth - W, bad: bad.slice(0, 5) };
    });
    console.log(`${lang}-${name}: dir=${lay.dir} extraWidth=${lay.scroll}${lay.bad.length ? '\n    off-screen: ' + lay.bad.join('\n    off-screen: ') : ''}`);
  };
  // first launch: language picker
  await page.goto(BASE);
  await page.waitForTimeout(1500);
  await shot('00-language-picker');
  await page.locator(`.ribh-picker button[data-l=${lang}]`).click();
  await page.waitForTimeout(1500);
  await shot('01-home');
  await page.evaluate(y => window.scrollBy(0, y), 900); await page.waitForTimeout(300);
  await shot('02-home-setup');
  await clickText(page, lang === 'en' ? /Start the quiz/ : /ابدأ المسابقة/);
  await page.waitForTimeout(800);
  await shot('03-question');
  for (let i = 0; i < 10; i++) {
    const opt = page.locator('.quiz-card button:has(span)').first();
    if (await opt.count()) { await opt.click().catch(() => {}); await page.waitForTimeout(400); }
    if (i === 0) await shot('04-answer-feedback');
    const next = await clickText(page, lang === 'en' ? /Next question|Show result/ : /السؤال التالي|عرض النتيجة/);
    if (!next) break;
  }
  await page.waitForTimeout(800);
  await shot('05-result');
  await clickText(page, lang === 'en' ? /Review answers/ : /مراجعة الإجابات/);
  await shot('06-review');
  await page.goto(BASE); await page.waitForTimeout(1200);
  await page.locator('button[aria-label="Open settings"], button[aria-label="فتح الإعدادات"]').first().click().catch(() => {});
  await page.waitForTimeout(600);
  await shot('07-settings');
  await page.evaluate(y => window.scrollBy(0, y), 1200); await page.waitForTimeout(300);
  await shot('08-settings-language');
  await page.goto(BASE); await page.waitForTimeout(1200);
  await page.locator('button[aria-label="Open dhikr reminder"], button[aria-label="فتح تذكير الأذكار"]').first().click().catch(() => {});
  await page.waitForTimeout(600);
  await shot('09-dhikr');
  await page.goto(BASE); await page.waitForTimeout(1200);
  await clickText(page, lang === 'en' ? /^\s*Badges\s*$/ : /صفحة الشارات/);
  await shot('10-badges');
  await page.goto(BASE); await page.waitForTimeout(1200);
  await clickText(page, lang === 'en' ? /^\s*Stats\s*$/ : /^\s*الإحصائيات\s*$/);
  await shot('11-stats');
  await browser.close();
}

await run('ar');
await run('en');
const report = [...leftovers].map(([t, s]) => `[${s}] ${t}`).join('\n');
fs.writeFileSync(`${OUT}/untranslated.txt`, report || 'none\n');
console.log(report ? `Arabic text left in English mode:\n${report}` : 'English mode: no Arabic text left on the screens checked.');
if (report) process.exitCode = 1;
