// Takes a picture of every page and checks each one, for a design review: full-page screenshots on a phone and a
// desktop (light), plus the phone in dark and in Hindi, a small phone with large letters and with the longest names, and for each page an axe scan, sideways scroll at 360px,
// console errors and tap targets under 24px. Run against start:demo: node tests/e2e/gallery.mjs
// ONLY=home,browse limits it to some pages; SETS=phone,dark limits the looks. Output: shots/gallery/.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';

const BASE = process.env.BASE ?? 'http://localhost:3000';
const PW = 'PremSetu@123';
const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome'].find((p) => p && existsSync(p));
const AXE = await readFile(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const id = (n) => `00000000-0000-4000-8000-00000000${n}`;
const [ROHAN, ADITI, SNEHA] = [id(1001), id(2001), id(2002)];

/** The emails, drawn in the page so their pictures load from this server. */
const M = await import('../../lib/mail-text.ts');
const P = { firstName: 'Kavya', age: 26, city: 'Jaipur', cityHi: 'जयपुर' };
const LETTERS = {
  interest: () => M.buildMail('interest', 'a@b.co', P, BASE), match: () => M.buildMail('match', 'a@b.co', P, BASE), member: () => M.buildMemberMail('a@b.co', BASE),
  digest: () => M.buildDigestMail('a@b.co', 3, BASE), live: () => M.buildReviewMail('a@b.co', BASE, 'live'), back: () => M.buildReviewMail('a@b.co', BASE, 'sent_back'),
  people: () => M.buildPeopleMail('a@b.co', 4, BASE), planend: () => M.buildPlanEndMail('a@b.co', 'gold', new Date(Date.now() + 6 * 864e5), BASE),
  password: () => M.buildSecurityMail('a@b.co', BASE, 'password'), existing: () => M.buildExistingAccountMail('a@b.co', BASE),
};
const MAILS = Object.keys(LETTERS);
async function mail(p, kind) {
  await p.goto('about:blank'); // a clean page: no app scripts and no page rules, like a mail app
  let html = LETTERS[kind]().html;
  for (const src of new Set([...html.matchAll(/src="([^"]+)"/g)].map((m) => m[1])))
    html = html.replaceAll(src, `data:image/png;base64,${await readFile(new URL(`../../public${new URL(src).pathname}`, import.meta.url), 'base64')}`);
  await p.setContent(html, { waitUntil: 'domcontentloaded' });
  await p.waitForFunction(() => [...document.images].every((i) => i.complete && i.naturalWidth > 0), { timeout: 10000 });
}

/** [name, path, who is signed in ('' = a visitor)] */
const PAGES = [
  ['home', '/', ''], ['browse', '/browse', ''], ['how', '/how-it-works', ''], ['verified', '/verified', ''],
  ['guna-milan', '/guna-milan', ''], ['membership', '/membership', ''], ['register', '/register', ''], ['login', '/login', ''],
  ['forgot', '/forgot', ''], ['about', '/about', ''], ['safety', '/safety', ''], ['contact', '/contact', ''],
  ['terms', '/terms', ''], ['offline', '/offline', ''], ['notfound', '/no-such-page', ''], ['profile-visitor', `/p/${ADITI}`, ''],
  ['browse-empty', '/browse?religion=Jewish&age=35-45', ''],
  ['me', '/me', 'rohan'], ['me-browse', '/browse', 'rohan'], ['me-profile-match', `/p/${ADITI}`, 'rohan'], ['me-profile', `/p/${SNEHA}`, 'rohan'],
  ['me-guna', `/p/${SNEHA}/guna`, 'rohan'], ['me-saved', '/me/saved', 'rohan'], ['family-link', '/f/demo-family-of-rohan-link', ''], ['me-activity', '/me/activity', 'rohan'],
  ['me-kundali', '/me/kundali', 'rohan'], ['me-biodata', '/me/biodata', 'rohan'], ['me-biodata-full', '/me/biodata?phone=1&dob=1&birth=1', 'rohan'], ['me-edit', '/me/edit', 'rohan'],
  ['me-preferences', '/me/preferences', 'rohan'], ['me-account', '/me/account', 'rohan'], ['me-own', `/p/${ROHAN}`, 'rohan'], ['me-membership', '/membership', 'rohan'],
  ['free-me', '/me', 'arjun'], ['free-membership', '/membership', 'arjun'], ['free-profile', `/p/${SNEHA}`, 'arjun'], ['family-me', '/me', 'aditi'],
  // A family that does not match kundalis, and someone the team has only half checked.
  ['sana-me', '/me', 'sana'], ['sana-browse', '/browse', 'sana'], ['sana-edit', '/me/edit', 'sana'], ['sana-profile', `/p/${id(1004)}`, 'sana'], ['me-profile-part', `/p/${id(2009)}`, 'rohan'],
  ['admin', '/admin', 'admin'], ['admin-people', '/admin/people', 'admin'], ['admin-person', '/admin/people/00000000-0000-4000-8000-000000002010', 'admin'],
  ['admin-money', '/admin/money', 'admin'], ['admin-log', '/admin/log', 'admin'], ['back-me', '/me', 'meera'], ['back-edit', '/me/edit', 'meera'],
  // The guided first profile, screen by screen.
  ...['body', 'faith', 'home', 'work', 'family', 'habits', 'about', 'photo', 'done'].map((x) => [`start-${x}`, `/me/start?s=${x}`, 'meera']),
  ['admin-back', '/admin', 'admin', (p) => p.evaluate(() => { const d = document.querySelector('main article details'); if (d) d.open = true; })],
  ...MAILS.map((k) => [`mail-${k}`, '/about', '', (p) => mail(p, k)]),
  // Moments that need a tap or a special address first.
  ['home-yes', '/', '', async (p) => { await tap(p, 'Send interest|रुचि भेजें'); await new Promise((r) => setTimeout(r, 2800)); }],
  ['me-matches', '/me', 'rohan', async (p) => { await p.click('#tab-matches-h'); }],
  ['me-bridge', `/p/${ADITI}`, 'rohan', async (p) => { for (const n of [1, 2, 3]) await p.click(`section[aria-labelledby=rishta-h] li:nth-child(${n}) button`); await new Promise((r) => setTimeout(r, 1300)); }],
  ['me-fixed', `/p/${ADITI}`, 'rohan', async (p) => { for (const n of [1, 2, 3, 4, 5]) await p.click(`section[aria-labelledby=rishta-h] li:nth-child(${n}) button[aria-pressed=false]`).catch(() => {}); await new Promise((r) => setTimeout(r, 1300)); }],
  ['gone', '/p/00000000-0000-4000-8000-000000009999', ''],
  ['me-matched', `/p/${ADITI}?matched=1`, 'rohan'], ['me-paid', '/me?paid=1', 'rohan'], ['free-registered', '/me?registered=1', 'arjun'],
  ['register-open', '/register', '', (p) => p.click('input[name=who][value=daughter]')],
  ['guna-result', '/guna-milan', '', (p) => tap(p, 'example|उदाहरण')],
  ['browse-filters', '/browse', '', async (p) => { await p.click('[aria-controls=filters-panel]').catch(() => {}); // open already on a computer
    await p.evaluate(() => document.querySelectorAll('#filters-panel details').forEach((d) => { d.open = true; })); }],
  ['menu', '/', '', (p) => p.evaluate(() => { const d = document.querySelector('header details[data-menu]'); if (d) d.open = true; })],
  ['me-menu', '/me', 'rohan', (p) => p.evaluate(() => { const d = document.querySelector('header details[data-menu]'); if (d) d.open = true; })],
  ['pic-biodata', '/me/biodata?phone=1&dob=1&birth=1', 'rohan', (p) => picture(p, 'picture|फ़ोटो बनाकर')], ['pic-kundali', '/me/kundali', 'rohan', (p) => picture(p, 'picture|तस्वीर')],
  ['pay', '/membership', 'rohan', async (p) => { await tap(p, 'gold|गोल्ड|months|महीने', 'main form button'); await p.waitForFunction(() => location.pathname.startsWith('/pay/'), { timeout: 15000 }); }],
];
/** Presses a "send as a picture" button and shows only the picture it drew. */
async function picture(p, words) {
  await p.evaluate(() => { navigator.canShare = undefined; HTMLAnchorElement.prototype.click = () => {};
    URL.createObjectURL = (b) => { const r = new FileReader(); r.onload = () => { window.__pic = r.result; }; r.readAsDataURL(b); return 'blob:none'; }; });
  await tap(p, words);
  await p.waitForFunction(() => window.__pic, { timeout: 15000 });
  await p.evaluate(() => { const i = document.createElement('img'); i.src = window.__pic; i.alt = 'picture'; i.style.width = '100%'; document.body.replaceChildren(i); });
  await new Promise((r) => setTimeout(r, 300));
}
/** Presses the first button whose words match, and waits a moment for what it opens. */
async function tap(p, words, sel = 'main button') {
  const ok = await p.evaluate((w, q) => { const b = [...document.querySelectorAll(q)].find((x) => new RegExp(w, 'i').test(x.innerText)); b?.click(); return !!b; }, words, sel);
  if (!ok) throw new Error(`no button for "${words}"`);
  await new Promise((r) => setTimeout(r, 900));
}
const LOOKS = {
  phone: { viewport: { width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true } },
  desktop: { viewport: { width: 1280, height: 860 } },
  dark: { viewport: { width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, cookies: { theme: 'dark' } },
  'desktop-dark': { viewport: { width: 1280, height: 860 }, cookies: { theme: 'dark' } },
  tablet: { viewport: { width: 768, height: 1024, isMobile: true, hasTouch: true } },
  hindi: { viewport: { width: 390, height: 844, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, cookies: { lang: 'hi' } },
  // The hard cases on the smallest common phone: a parent who reads with large letters, in Hindi, and in English with the longest names and places.
  large: { viewport: { width: 360, height: 740, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, cookies: { lang: 'hi', ts: 'lg' } },
  long: { viewport: { width: 360, height: 740, deviceScaleFactor: 1.5, isMobile: true, hasTouch: true }, cookies: { ts: 'lg' }, long: true },
};
/** The longest real names, places and jobs, put over the sample ones. */
const LONG = [['Aditi', 'Thiruvenkatasubramanian'], ['Sneha', 'Lakshminarasimhamma'], ['Rohan', 'Chandrashekharendra'], ['Ananya', 'Venkatanarasimharaju'], ['Priya', 'Anantapadmanabhaswamy'],
  ['Bengaluru', 'Thiruvananthapuram'], ['Karnataka', 'Dadra and Nagar Haveli and Daman and Diu'], ['Tamil Nadu', 'Andaman and Nicobar Islands'], ['Product manager', 'Assistant executive engineer, Public Works Department'], ['Data analyst', 'Senior physiotherapist and yoga instructor']];
const lengthen = (p) => p.evaluate((pairs) => {
  const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if (!n.parentElement.closest('script,style')) for (const [a, b] of pairs) if (n.data.includes(a)) {
    n.data = n.data.replaceAll(a, b);
    n.parentElement.closest('[data-name]')?.classList.add('name-long'); // as nameProps would have done
  }
}, LONG);
const only = process.env.ONLY?.split(',').filter(Boolean);
const sets = (process.env.SETS?.split(',').filter(Boolean) ?? Object.keys(LOOKS)).filter((s) => LOOKS[s]);
const pages = only?.length ? PAGES.filter(([n]) => only.includes(n)) : PAGES;

mkdirSync('shots/gallery', { recursive: true });
const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const audit = [];

async function run(look, who) {
  const { viewport, cookies = {}, long } = LOOKS[look];
  const list = pages.filter((p) => p[2] === who && !(viewport.width === 360 && /^(mail|pic|admin)/.test(p[0])));
  if (!list.length) return;
  const ctx = await browser.createBrowserContext();
  const p = await ctx.newPage();
  await p.setViewport(viewport);
  let errors = [];
  p.on('console', (m) => { if (m.type() === 'error') errors.push(m.text().slice(0, 300)); });
  p.on('pageerror', (e) => errors.push('pageerror ' + String(e).slice(0, 300)));
  if (who) {
    await p.goto(BASE + '/login', { waitUntil: 'networkidle0' });
    await p.type('#email', `${who}@premsetu.test`);
    await p.type('#password', PW);
    await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {}), p.click('main form:not([data-demo]) button[type=submit]')]);
  }
  for (const [name, value] of Object.entries(cookies)) await p.setCookie({ name, value, url: BASE });
  for (const [name, path, , act] of list) {
    errors = [];
    const row = { look, name, path };
    try {
      await p.goto(BASE + path, { waitUntil: 'networkidle0', timeout: 30000 });
      if (act) await act(p);
      if (long) await lengthen(p);
      // Scroll through once so lazy pictures load and on-scroll parts show.
      await p.evaluate(async () => { for (let y = 0; y < document.body.scrollHeight; y += 600) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 30)); } scrollTo(0, 0); });
      await new Promise((r) => setTimeout(r, 450));
      // The tab bar is fixed: on a full-page picture it would float in the middle.
      await p.evaluate(() => document.querySelectorAll('[data-tabbar],[data-sticky-act]').forEach((e) => { e.style.display = 'none'; }));
      await p.screenshot({ path: `shots/gallery/${look}-${name}.jpg`, type: 'jpeg', quality: 78, fullPage: true });
      row.height = await p.evaluate(() => document.documentElement.scrollHeight);
      if (viewport.isMobile) {
        row.over = await p.evaluate(() => document.documentElement.scrollWidth - innerWidth);
        row.small = await p.evaluate(() => [...document.querySelectorAll('a,button,summary,[role=button]')].filter((e) => {
          const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
          return r.width > 1 && r.height > 1 && cs.visibility !== 'hidden' && cs.display !== 'inline' && (r.height < 32 || r.width < 32);
        }).map((e) => (e.innerText || e.getAttribute('aria-label') || e.className).trim().slice(0, 40)).slice(0, 12));
      }
      // Anything that sticks out of its card (sideways scroll does not catch it when there is room beside the card).
      row.poke = await p.evaluate(() => [...document.querySelectorAll('.card a, .card button, .card p, .card h2, .card h3, .card input, .card select')].filter((e) => {
        const r = e.getBoundingClientRect(), c = e.closest('.card').getBoundingClientRect();
        if (!r.width || !c.width || e.closest('.overflow-x-auto, .snap-row, .sr-only, .overflow-hidden')) return false;
        return r.right > c.right + 2 || r.left < c.left - 2;
      }).map((e) => (e.innerText || e.id || e.className).trim().slice(0, 40)).slice(0, 5));
      // Words wider than the box they sit in: they run over whatever is beside them (a price over its picture).
      row.wide = await p.evaluate(() => [...document.querySelectorAll('main h1, main h2, main h3, main p, main a, main button, main dd')].filter((e) => {
        const cs = getComputedStyle(e);
        return e.clientWidth > 1 && cs.overflowX === 'visible' && cs.display !== 'inline' && e.scrollWidth > e.clientWidth + 2 && !e.closest('.sr-only, .overflow-x-auto, .snap-row');
      }).map((e) => (e.innerText || e.className).trim().slice(0, 40)).slice(0, 5));
      await p.evaluate(AXE);
      // Emails and the drawn pictures are not pages: they need no landmarks.
      const bare = /^(mail|pic)-/.test(name) ? ['region', 'landmark-one-main', 'page-has-heading-one'] : [];
      row.axe = await p.evaluate(async (off) => (await window.axe.run(document, { resultTypes: ['violations'], rules: Object.fromEntries(off.map((r) => [r, { enabled: false }])) })).violations
        .map((v) => ({ id: v.id, impact: v.impact, n: v.nodes.length, first: v.nodes.slice(0, 3).map((x) => x.target.join(' ') + ' :: ' + (x.any[0]?.message ?? '').slice(0, 160)) })), bare);
      row.errors = errors;
    } catch (e) { row.failed = String(e).slice(0, 300); }
    audit.push(row);
  }
  await ctx.close();
}

const jobs = sets.flatMap((look) => ['', 'rohan', 'arjun', 'aditi', 'meera', 'sana', 'admin'].map((who) => () => run(look, who)));
await Promise.all(Array.from({ length: 4 }, async () => { for (let j = jobs.shift(); j; j = jobs.shift()) await j(); }));

// How heavy the first visit is, on a phone with nothing saved, over a slow mobile connection (1.6 Mbit/s, 150 ms).
const speed = [];
if (sets.includes('phone') && !only?.length) for (const [path, who] of [['/', ''], ['/browse', ''], ['/register', ''], ['/login', ''], ['/me', 'rohan'], ['/browse', 'rohan'], [`/p/${ADITI}`, 'rohan'], ['/me/start?s=home', 'meera']]) {
  const ctx = await browser.createBrowserContext();
  try {
    const p = await ctx.newPage();
    await p.setViewport(LOOKS.phone.viewport);
    if (who) {
      await p.goto(BASE + '/login', { waitUntil: 'networkidle0' });
      await p.type('#email', `${who}@premsetu.test`); await p.type('#password', PW);
      await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {}), p.click('main form:not([data-demo]) button[type=submit]')]);
    }
    const cdp = await p.createCDPSession();
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 200000, uploadThroughput: 90000 });
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const kb = {}; const kind = new Map();
    cdp.on('Network.responseReceived', (e) => kind.set(e.requestId, [e.type, e.response.url]));
    cdp.on('Network.loadingFinished', (e) => { const [t, u] = kind.get(e.requestId) ?? ['Other', '']; kb[t] = (kb[t] ?? 0) + e.encodedDataLength / 1024; if (e.encodedDataLength > 40000) (kb.big ??= []).push(`${Math.round(e.encodedDataLength / 1024)} ${u.replace(BASE, '').slice(0, 90)}`); });
    await p.evaluateOnNewDocument(() => { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__lcp = [Math.round(e.startTime), (e.element?.tagName ?? '') + ' ' + (e.url || e.element?.innerText || '').slice(0, 60)]; }).observe({ type: 'largest-contentful-paint', buffered: true });
      window.__cls = 0; new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); });
    await p.goto(BASE + path, { waitUntil: 'networkidle0', timeout: 60000 });
    const seen = await p.evaluate(() => ({ lcp: window.__lcp, cls: Math.round(window.__cls * 1000) / 1000, fcp: Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0), nodes: document.querySelectorAll('*').length }));
    for (const k of Object.keys(kb)) if (k !== 'big') kb[k] = Math.round(kb[k]);
    speed.push({ path, who, ...seen, kb });
  } catch (e) { speed.push({ path, who, failed: String(e).slice(0, 200) }); }
  await ctx.close();
}
for (const x of speed) console.log('speed', JSON.stringify(x));
await writeFile('shots/gallery/speed.json', JSON.stringify(speed, null, 1));
await browser.close();
await writeFile('shots/gallery/audit.json', JSON.stringify(audit, null, 1));

let bad = 0;
for (const r of audit) {
  const notes = [r.failed && `FAILED ${r.failed}`, r.over > 1 && `sideways ${r.over}px`, r.poke?.length && `sticks out of its card: ${r.poke.join(' | ')}`, r.wide?.length && `words wider than their box: ${r.wide.join(' | ')}`, r.errors?.length && `console: ${r.errors.join(' | ')}`,
    ...(r.axe ?? []).map((v) => `axe ${v.impact} ${v.id} ×${v.n}: ${v.first[0]}`)].filter(Boolean);
  if (notes.length) { bad++; console.log(`${r.look} ${r.path}\n   ${notes.join('\n   ')}`); }
}
console.log(`\n${audit.length} page views, ${bad} with something to look at`);
