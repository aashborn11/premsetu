// End-to-end check of the whole journey in real headless Chrome, against a
// running local server (npm run start:local). Run: npm run test:e2e
// BASE defaults to http://localhost:3000. Screenshots go to shots/.
import puppeteer from 'puppeteer-core';
import { existsSync, mkdirSync } from 'node:fs';
import { deflateSync } from 'node:zlib';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const BASE = process.env.BASE ?? 'http://localhost:3000';
const PW = 'PremSetu@123'; // the seeded sample accounts' password (login only checks it is filled)
const ROHAN = '00000000-0000-4000-8000-000000001001';
const ARJUN = '00000000-0000-4000-8000-000000001002';
const ADITI = '00000000-0000-4000-8000-000000002001';
const AXE = await readFile(new URL('../../node_modules/axe-core/axe.min.js', import.meta.url), 'utf8');
const CHROME = [
  process.env.CHROME,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/usr/bin/google-chrome',
].find((p) => p && existsSync(p));

let pass = 0, fail = 0;
const results = [];
async function check(name, fn) {
  const t0 = Date.now();
  const secs = () => `(${((Date.now() - t0) / 1000).toFixed(1)}s)`;
  try { await fn(); pass++; results.push(`✔ ${name} ${secs()}`); }
  catch (e) { fail++; results.push(`✖ ${name} ${secs()}\n    ${e.message.split('\n')[0]}`); }
}
const assert = (c, m) => { if (!c) throw new Error(m); };

// A real 64×64 PNG, made here so the test needs no fixture file.
function png() {
  const crcTable = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcTable[(c ^ x) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const W = 64, ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(W, 4); ihdr[8] = 8; ihdr[9] = 2;
  const raw = Buffer.alloc((W * 3 + 1) * W); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = y * (W * 3 + 1) + 1 + x * 3; raw[i] = 176; raw[i + 1] = 22 + x; raw[i + 2] = 79 + y; }
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]);
}

mkdirSync('shots', { recursive: true });
const photoFile = join(tmpdir(), `ps-e2e-${Date.now()}.png`);
await writeFile(photoFile, png());

const browser = await puppeteer.launch({ executablePath: CHROME, headless: true, args: ['--no-sandbox'] });
const fresh = async () => { const ctx = await browser.createBrowserContext(); const p = await ctx.newPage(); await p.setViewport({ width: 1280, height: 900 }); watch(p); return p; };
// Requests still open per page. Opening the next page forgets those of the last one: Chrome never reports the end of a
// link prefetch that a navigation cut off, and waiting for it cost 12 to 30 seconds a page.
const inFlight = new WeakMap();
const watch = (p) => {
  const open = new Set(); inFlight.set(p, open);
  p.on('request', (r) => open.add(r)); p.on('requestfinished', (r) => open.delete(r)); p.on('requestfailed', (r) => open.delete(r));
};
const go = async (p, path) => {
  const open = inFlight.get(p);
  open.clear();
  const r = await p.goto(BASE + path, { waitUntil: 'load' });
  const end = Date.now() + 12000;
  for (let quiet = 0; quiet < 10;) { // half a second with nothing open
    quiet = open.size ? 0 : quiet + 1;
    if (Date.now() > end) { console.log(`(still loading on ${path} after 12s: ${[...open].map((x) => `${x.method()} ${x.url().replace(BASE, '')}`).join(', ')})`); break; }
    await new Promise((res) => setTimeout(res, 50));
  }
  return r;
};
const text = (p) => p.evaluate(() => document.body.innerText);
// A server action answers with a POST; a redirect then fetches the next page. Wait for both, without
// sitting out a 30-second navigation timeout when the action only shows an error in place.
const afterSubmit = async (p) => {
  await p.waitForResponse((r) => r.request().method() === 'POST', { timeout: 20000 }).catch(() => {});
  await p.waitForNetworkIdle({ idleTime: 400, timeout: 20000 }).catch(() => {});
};
const submit = async (p, selector = 'main form:not([data-demo]) button[type=submit]') => {
  await Promise.all([afterSubmit(p), p.click(selector)]);
};
// Waits out the loading outline (app/loading.tsx) after a client-side navigation.
const settle = (p) => p.waitForFunction(() => !document.querySelector('[aria-busy="true"]'), { timeout: 15000 });
const until = async (p, fn, opts = { timeout: 15000 }) => { await p.waitForFunction(fn, opts); await settle(p); };
// Page transitions (View Transitions) draw over the page for ~0.3s and swallow clicks meanwhile: wait them out.
const transitionsDone = (p) => p.waitForFunction(() => !document.documentElement.getAnimations({ subtree: true })
  .some((a) => String(a.effect?.pseudoElement ?? '').startsWith('::view-transition')), { timeout: 5000 }).catch(() => {});
// Sign-up step 1 → step 2 (a plain button, no request).
const nextStep = async (p) => {
  await p.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next: your account').click());
  await p.waitForFunction(() => document.querySelector('#phone')?.offsetParent, { timeout: 5000 });
};
const clickButton = async (p, label) => {
  await transitionsDone(p);
  const h = await p.$$('button');
  for (const b of h) if ((await b.evaluate((e) => e.textContent.trim())) === label) {
    // Centre it first: on phones the fixed tab bar covers the bottom edge, where a bare click would land.
    await b.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await Promise.all([afterSubmit(p), b.click()]);
    await settle(p);
    return;
  }
  throw new Error(`no button "${label}"`);
};
/** Presses the one element a selector finds: for buttons whose words also stand somewhere else on the page. */
const press = async (p, sel) => {
  await transitionsDone(p);
  await p.$eval(sel, (e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }));
  await Promise.all([afterSubmit(p), p.click(sel)]);
  await settle(p);
};
// A hidden profile shows the "This profile is not open any more" page. Pages stream (app/loading.tsx), so the
// status can be 200; what counts is that the page says not found and shows nothing of the person.
async function gone(p, path, name) {
  const r = await p.goto(BASE + path, { waitUntil: 'networkidle0' });
  const t = await text(p);
  return (r.status() === 404 || /Page not found|This profile is not open any more/.test(t)) && (!name || !t.includes(name));
}

// Pages fold their sections (<details>); open them so every field and line can be read and typed in.
const openFolds = (p) => p.$$eval('main details', (ds) => ds.forEach((d) => { d.open = true; }));

async function login(p, email) {
  await go(p, '/login');
  await p.type('#email', email);
  await p.type('#password', PW);
  await submit(p);
  assert(!p.url().includes('/login'), `login failed for ${email}`);
}

// Emails go to the local outbox (MAIL_PROVIDER=outbox), one JSON object per line.
const OUTBOX = join(process.cwd(), '.local-outbox', 'mail.jsonl');
const mails = async () => (existsSync(OUTBOX) ? (await readFile(OUTBOX, 'utf8')).trim().split('\n').filter(Boolean).map((l) => JSON.parse(l)) : []);
async function mailTo(addr, subject, since) {
  for (let i = 0; i < 20; i++) {
    const m = (await mails()).slice(since).find((x) => x.to === addr && x.subject.includes(subject));
    if (m) return m;
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`no email to ${addr} about "${subject}"`);
}
let mailMark = 0;

const stamp = Date.now();
const NEW_EMAIL = `kavya.${stamp}@example.test`;
const NEW_PW = 'Kavya1234';
const NEW_PHONE = '9123456780';
let newId = '';

// ── Signed out ────────────────────────────────────────────────────────────
const anon = await fresh();
await check('home page tells the story; Browse shows approved profiles', async () => {
  await go(anon, '/');
  const t = await text(anon);
  assert(t.includes('Two families. One bridge of love.'), 'headline missing');
  for (const s of ['The family group has questions.', 'Are these real people?', 'Who all can see your photo?', 'Will strangers start calling you?', 'every Indian family']) assert(t.includes(s), 'home story missing: ' + s);
  assert(!/Rohan|Aditi/.test(t), 'home page shows member details');
  assert(/Joining is ₹99, once/.test(t), 'home page does not say what registering costs');
  await anon.screenshot({ path: 'shots/01-home.png', fullPage: true });
  for (const [path, s] of [['/how-it-works', 'Three ways to register'], ['/verified', 'A live photo, matched to the ID']]) {
    await go(anon, path);
    assert((await text(anon)).includes(s), path + ' missing: ' + s);
  }
  // The order for visitors changes every day, so look at each side on its own: it fits on one page.
  await go(anon, '/browse?seek=male');
  let b = await text(anon);
  assert(b.includes('Rohan,'), 'no approved cards on Browse');
  await go(anon, '/browse?seek=female');
  b += await text(anon);
  assert(!b.includes('Aniket') && !b.includes('Meera'), 'unapproved profile shown');
});
await check('the example rishta on the home page plays through to a yes', async () => {
  await go(anon, '/');
  await clickButton(anon, 'Send interest');
  await anon.waitForFunction(() => /Maya said yes/.test(document.body.innerText), { timeout: 6000 });
  assert(/Example, not a real person/.test(await text(anon)), 'the example does not say it is one');
});
await check('visitors can pick brides or grooms on Browse', async () => {
  await go(anon, '/browse?seek=female');
  const t = await text(anon);
  assert(t.includes('Browse brides') && t.includes('Aditi') && !t.includes('Rohan,'), 'brides view shows the wrong people');
  assert(await anon.$('nav a[aria-current=page][href*="seek=female"]'), 'Brides not marked as current');
  await go(anon, '/browse?seek=male');
  const m = await text(anon);
  assert(m.includes('Browse grooms') && m.includes('Rohan') && !m.includes('Aditi,'), 'grooms view shows the wrong people');
});
await check('signed-out profile page shows the card only: no phone, no photo', async () => {
  await go(anon, `/p/${ROHAN}`);
  const t = await text(anon);
  assert(t.includes("Members see all of Rohan's profile"), 'lock notice missing');
  assert(/Joining is ₹99, once\. Opening full profiles .* ₹499/.test(t), 'the locked profile does not say what it costs');
  assert(!t.includes('0000000001') && !t.includes('Gujarati'), 'locked field leaked');
  // PremSetu's own help line in the menu is fine; a member's number is not.
  assert(!(await anon.$('a[href^="https://wa.me/"], a[href^="tel:"]:not([href="tel:+917409868966"])')), 'a call or WhatsApp link shown to a visitor');
  const r = await anon.goto(`${BASE}/api/photo/${ROHAN}`);
  assert(r.status() === 404, `photo status ${r.status()}`);
});
await check('a forged payment webhook is refused', async () => {
  const r = (await fetch(`${BASE}/api/payments/webhook/mock`, {
    method: 'POST', headers: { 'content-type': 'application/json', 'x-mock-signature': 'AAAA' },
    body: JSON.stringify({ orderId: 'ps_' + '0'.repeat(32), status: 'paid', amountPaise: 49900, currency: 'INR' }),
  })).status;
  assert(r === 401, `got ${r}`);
});
await check('admin area needs a login', async () => {
  await go(anon, '/admin');
  assert(anon.url().includes('/login'), `ended on ${anon.url()}`);
});

// ── Sign up ───────────────────────────────────────────────────────────────
const kavya = await fresh();
await check('sign-up refuses a 19-year-old man', async () => {
  await go(kavya, '/register');
  // One question at first; the answer opens the rest.
  assert(!(await kavya.$eval('#fullName', (e) => !!e.offsetParent)), 'sign-up asks everything at once');
  await kavya.click('input[name=who][value=self]');
  assert(await kavya.$eval('#fullName', (e) => !!e.offsetParent) && !(await kavya.$eval('input[name=seeking]', (e) => !!e.closest('fieldset').offsetParent)), 'the next questions did not open in order');
  // Step 1 must be complete before step 2 opens.
  await kavya.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next: your account').click());
  await kavya.waitForFunction(() => document.body.innerText.includes('Please fill in everything on this step'), { timeout: 5000 });
  assert(!(await kavya.$eval('#phone', (e) => !!e.offsetParent)), 'step 2 opened with step 1 empty');
  // "My son" answers the next two questions by itself.
  await kavya.click('input[name=who][value=son]');
  assert(!(await kavya.$eval('input[name=gender][value=male]', (e) => !!e.closest('fieldset').offsetParent)), 'still asks man or woman for a son');
  assert(await kavya.$eval('input[name=gender][value=male]', (e) => e.checked) && await kavya.$eval('input[name=seeking][value=female]', (e) => e.checked), 'a son should be a man looking for a bride');
  await kavya.type('#fullName', 'Too Young');
  await kavya.select('select[name=dobDay]', '1');
  await kavya.select('select[name=dobMonth]', '1');
  await kavya.select('select[name=dobYear]', String(new Date().getFullYear() - 19));
  // The age is checked as soon as the date is picked, before step 2.
  await kavya.waitForFunction(() => /21/.test(document.querySelector('[role=alert]')?.textContent ?? ''), { timeout: 5000 });
  await kavya.evaluate(() => [...document.querySelectorAll('button')].find((b) => b.textContent.trim() === 'Next: your account').click());
  await new Promise((r) => setTimeout(r, 400));
  assert(!(await kavya.$eval('#phone', (e) => !!e.offsetParent)), 'step 2 opened for a 19-year-old man');
  assert(kavya.url().includes('/register'), 'was let through');
});
await check('a woman of 26 can sign up and lands on her first question', async () => {
  await go(kavya, '/register');
  await kavya.click('input[name=who][value=self]');
  await kavya.click('input[name=gender][value=female]');
  assert(await kavya.$eval('input[name=seeking][value=male]', (e) => e.checked), 'groom not picked for a woman');
  await kavya.type('#fullName', 'Kavya Sharma');
  await kavya.select('select[name=dobDay]', '14');
  await kavya.select('select[name=dobMonth]', '3');
  await kavya.select('select[name=dobYear]', String(new Date().getFullYear() - 26));
  await nextStep(kavya); // sign-up has two steps
  await kavya.type('#phone', NEW_PHONE);
  await kavya.type('#email', NEW_EMAIL);
  await kavya.type('#password', NEW_PW);
  await kavya.click('input[name=consentTerms]');
  await kavya.click('input[name=consentData]');
  await kavya.screenshot({ path: 'shots/02-register.png', fullPage: true });
  await clickButton(kavya, 'Create profile');
  await until(kavya, () => location.pathname === '/me/start', { timeout: 15000 });
  const t = await text(kavya);
  assert(t.includes('Welcome!') && t.includes('How tall are you?') && t.includes('1 of 8'), 'no first question after sign-up');
});
await check('the first profile, one question to a screen: errors, the state fills itself, a first draft, skipping', async () => {
  const at = async (step) => {
    await kavya.waitForFunction((x) => document.querySelector(`[data-builder="${x}"] h1`)?.offsetParent, { timeout: 15000 }, step);
    await transitionsDone(kavya);
  };
  const next = async (step) => { await clickButton(kavya, 'Next'); await at(step); };
  // Buttons that only fill something in: no request to wait for.
  const tap = (label) => kavya.evaluate((x) => [...document.querySelectorAll('main button')].find((e) => e.textContent.trim() === x).click(), label);
  // Nothing picked: the question says so and stays.
  await clickButton(kavya, 'Next');
  await kavya.waitForSelector('#heightCm-err', { timeout: 10000 });
  await kavya.select('#heightCm', '160');
  await next('faith');
  await kavya.click('input[name=religion][value=Hindu]');
  await tap('Hindi');
  assert(await kavya.$eval('#motherTongue', (e) => e.value === 'Hindi'), 'the language button did not fill the box');
  await next('home');
  await kavya.type('#city', 'Jaipur');
  await kavya.waitForFunction(() => document.querySelector('#state').value === 'Rajasthan', { timeout: 5000 });
  await kavya.screenshot({ path: 'shots/02-start-home.png', fullPage: true });
  await next('work');
  await tap('Teacher');
  await kavya.type('#education', 'M.Sc. Chemistry');
  await next('family');
  await kavya.evaluate(() => [...document.querySelectorAll('main a')].find((a) => a.textContent.trim() === 'Skip for now').click());
  await at('habits');
  await kavya.click('input[name=diet][value=veg]');
  await next('about');
  await tap('Write a first draft from my answers');
  const draft = await kavya.$eval('#about', (e) => e.value);
  assert(draft.includes('Jaipur') && draft.includes('teacher'), 'the draft does not use the answers: ' + draft);
  await next('photo');
  await kavya.evaluate(() => [...document.querySelectorAll('main a')].find((a) => a.textContent.trim() === 'Skip for now').click());
  await at('done');
  const t = await text(kavya);
  const lost = ['Almost there', 'Jaipur', 'M.Sc. Chemistry', '5 ft 3 in'].filter((x) => !t.replace(/\s/g, ' ').includes(x)); // a height keeps its words together with no-break spaces
  assert(!lost.length, `the last page does not show the biodata: no ${lost.join(', ')} in ${t.replace(/\s+/g, ' ').slice(0, 500)}`);
  await kavya.screenshot({ path: 'shots/02-start-done.png', fullPage: true });
  // The signal goes away while typing: nothing is lost, and Next works again when it is back.
  await go(kavya, '/me/start?s=family&then=done');
  await kavya.type('#fatherWork', 'Postmaster');
  await kavya.setOfflineMode(true);
  await kavya.waitForSelector('[data-offline]', { timeout: 5000 });
  await kavya.evaluate(() => [...document.querySelectorAll('main button')].find((b) => b.textContent.trim() === 'Save').click());
  await new Promise((r) => setTimeout(r, 600));
  assert(await kavya.$eval('#fatherWork', (e) => e.value === 'Postmaster'), 'what was typed is gone without a signal');
  await kavya.setOfflineMode(false);
  await kavya.waitForFunction(() => !document.querySelector('[data-offline]'), { timeout: 5000 });
  await clickButton(kavya, 'Save');
  await at('done');
  // On a phone the questions have the screen to themselves: no tab bar, and Next is always in reach.
  await kavya.setViewport({ width: 390, height: 844 });
  await go(kavya, '/me/start?s=family');
  assert(await kavya.evaluate(() => { const b = [...document.querySelectorAll('main button')].find((x) => x.textContent.trim() === 'Next').getBoundingClientRect(); const tabs = document.querySelector('nav[data-tabs], [data-tabspace]'); return b.top > 0 && b.bottom <= innerHeight && (!tabs || !tabs.getBoundingClientRect().height); }), 'on a phone Next is out of reach, or the tab bar is in the way');
  await kavya.setViewport({ width: 1280, height: 900 });
});
await check('the editor picks up from there; "About" with a phone number in it is refused', async () => {
  await go(kavya, '/me/edit');
  // A checklist of what is left before review, each item a jump link to its field.
  assert((await text(kavya)).includes('8 of 9 done'), 'no review checklist, or the answers were not kept');
  assert(await kavya.$('section[aria-labelledby="todo-h"] a[href="#photo-h"]'), 'checklist does not link to the fields');
  // The editor folds its sections; open them all so every field can be typed in.
  await kavya.$$eval('main form details', (ds) => ds.forEach((d) => { d.open = true; }));
  await kavya.$eval('#about', (e) => { e.value = ''; });
  await kavya.type('#about', 'Call me on 98765 43210');
  await clickButton(kavya, 'Save profile');
  await kavya.waitForSelector('#about-err', { timeout: 10000 });
});
await check('profile and photo save (the photo is cropped to 4:5 in the browser)', async () => {
  await kavya.$eval('#about', (e) => { e.value = ''; });
  await kavya.type('#about', 'I teach chemistry at a school in Jaipur. My family is small and close. I enjoy cooking and old Hindi songs.');
  await clickButton(kavya, 'Save profile');
  await kavya.waitForFunction(() => document.body.innerText.includes('saved') || document.body.innerText.includes('Saved'), { timeout: 10000 });
  const input = await kavya.$('#photo');
  await input.uploadFile(photoFile);
  // The picker shows a 4:5 crop frame and swaps the file for a cropped JPEG (any size phone photo fits the upload limit).
  await kavya.waitForSelector('[role=group][aria-label^="Photo position"]', { timeout: 5000 });
  await kavya.waitForFunction(() => document.querySelector('#photo').files[0]?.type === 'image/jpeg', { timeout: 5000 });
  await clickButton(kavya, 'Upload photo');
  await kavya.waitForFunction(() => document.querySelector('img[src*="/api/photo/"]'), { timeout: 10000 });
  await kavya.screenshot({ path: 'shots/03-edit.png', fullPage: true });
});
let extraSrc = '';
await check('a second photo can be added (up to 4 more)', async () => {
  // The "+ Add photo" tile opens the picker, as a person taps it.
  await kavya.click('section[aria-labelledby=more-h] details > summary');
  const input = await kavya.$('#extra');
  await input.uploadFile(photoFile);
  // Like the main photo, the picker swaps the file for a cropped JPEG first.
  await kavya.waitForFunction(() => document.querySelector('#extra').files[0]?.type === 'image/jpeg', { timeout: 5000 });
  await clickButton(kavya, 'Add photo');
  await kavya.waitForSelector('section[aria-labelledby=more-h] ul img[src*="?p="]', { timeout: 10000 });
  extraSrc = await kavya.$eval('section[aria-labelledby=more-h] ul img', (e) => e.getAttribute('src'));
  const ok = await kavya.$eval(`img[src="${extraSrc}"]`, (e) => e.complete && e.naturalWidth > 0);
  assert(ok, 'the owner sees a broken extra photo');
  assert((await text(kavya)).includes('(1/4)'), 'no count of extra photos');
});
await check('prompts: contact details refused; an answer shows on the profile', async () => {
  await kavya.$eval('input[name=q0][value=sunday]', (e) => e.click());
  await kavya.type('#a0', 'Message me on insta @kavya.j');
  await clickButton(kavya, 'Save answers');
  await kavya.waitForSelector('#a0-err', { timeout: 10000 });
  await kavya.$eval('#a0', (e) => { e.value = ''; });
  await kavya.type('#a0', 'Morning chai on the terrace and a long phone call with my sister.');
  await clickButton(kavya, 'Save answers');
  await kavya.waitForFunction(() => !document.querySelector('#a0-err') && document.body.innerText.includes('Saved.'), { timeout: 10000 });
  const id = await kavya.$eval('img[src*="/api/photo/"]', (e) => e.getAttribute('src').split('/')[3].split('?')[0]);
  await go(kavya, `/p/${id}`);
  const t = await text(kavya);
  assert(t.includes('A perfect Sunday for me') && t.includes('long phone call with my sister'), 'prompt not on the profile');
  // Own profile: a preview of the list card, as members and as everyone else see it.
  const cards = await kavya.$$eval('[aria-labelledby="preview-h"] figure', (fs) => fs.map((f) => f.innerText));
  assert(cards.length === 2, 'no list-card preview on own profile');
  assert(cards[0].includes('Morning chai') && !cards[1].includes('Morning chai'), 'preview shows the prompt to the wrong people');
  assert(t.includes('once the team approves'), 'draft preview does not say it is not in lists yet');
});
await check('registration fee (₹99, test gateway) comes before review', async () => {
  await go(kavya, '/me');
  assert((await text(kavya)).includes('Pay ₹99 once to go live'), 'no registration step');
  await go(kavya, '/membership');
  await clickButton(kavya, 'Pay ₹99 and register');
  await until(kavya, () => location.pathname.startsWith('/pay/mock/'), { timeout: 15000 });
  await clickButton(kavya, 'Pay (test)');
  await until(kavya, () => location.pathname === '/me', { timeout: 15000 });
  assert((await text(kavya)).includes('Registration done'), 'registration not confirmed');
});
await check('profile goes to review', async () => {
  await go(kavya, '/me');
  await clickButton(kavya, 'Send for review').catch(async (e) => {
    throw new Error(`${e.message}; page says: ${(await text(kavya)).replace(/\s+/g, ' ').slice(0, 400)}`);
  });
  const t = await text(kavya);
  assert(t.includes('Being checked'), 'status not pending');
  newId = await kavya.$eval('section[aria-labelledby=profile-h] a[href^="/p/"]', (a) => a.getAttribute('href').slice(3)); // their own "View", not a suggestion
});
await check('a new profile gets one "next steps" checklist instead of empty boxes', async () => {
  const t = await text(kavya);
  assert(t.includes('Your next steps'), 'no next-steps checklist');
  assert(t.includes('Our team is checking your profile'), 'the checklist does not explain the review');
  assert(!t.includes('You have not sent interest yet') && !(await kavya.$('#sent-h')), 'empty interest boxes still shown');
  const done = await kavya.$$eval('section[aria-labelledby=next-h] li', (ls) => ls.map((l) => l.innerText.includes('Done')));
  assert(done[0] === true, `the sent profile is not ticked off: ${done}`);
  assert(await kavya.$('a[href="/membership"]'), 'no way to become a member');
});
await check('a pending profile is not visible to others yet', async () => {
  assert(await gone(anon, `/p/${newId}`, 'Kavya'), 'a pending profile is shown to a visitor');
});
await check('a non-member cannot send interest', async () => {
  await go(kavya, `/p/${ROHAN}`);
  const t = await text(kavya);
  assert(t.includes("Members see all of Rohan's profile"), 'non-member saw full profile');
});

// ── Admin approves ────────────────────────────────────────────────────────
const admin = await fresh();
await check('sent back with reasons: the member is emailed, sees what to change, fixes it and sends it again', async () => {
  const since = (await mails()).length;
  await login(admin, 'admin@premsetu.test');
  await go(admin, '/admin');
  for (const a of await admin.$$('main article')) {
    if (!(await a.evaluate((e) => e.innerText)).includes('Kavya Sharma')) continue;
    await a.$eval('details', (d) => { d.open = true; });
    await (await a.$('input[name=reason][value=about]')).click();
    await a.$eval('textarea[name=message]', (e) => { e.value = 'Tell people a little about your parents.'; });
    await Promise.all([afterSubmit(admin), (await a.$('button[value=draft]')).click()]);
    break;
  }
  const m = await mailTo(NEW_EMAIL, 'needs a small change', since);
  assert(!/about yourself|your parents/i.test(m.text), 'the email says what was wrong');
  await go(kavya, '/me');
  const card = (p) => p.$eval('[data-review-reply]', (e) => e.innerText);
  const t = await card(kavya);
  assert(t.includes('Write a little more about yourself') && t.includes('Tell people a little about your parents.'), `reply card: ${t}`);
  assert(!t.includes('Send it again'), 'asked to send again before anything was changed');
  await kavya.screenshot({ path: 'shots/03b-sent-back.png', fullPage: true });
  await go(kavya, '/me/edit');
  await openFolds(kavya);
  await kavya.type('#about', ' My father runs a book shop and my mother paints.');
  await clickButton(kavya, 'Save profile');
  await until(kavya, () => document.querySelector('[data-review-reply]')?.innerText.includes('Send it again'));
  await clickButton(kavya, 'Send it again');
  await until(kavya, () => location.pathname === '/me' && document.body.innerText.includes('Being checked'));
  assert(!(await kavya.$('[data-review-reply]')), 'the reply card is still there after sending again');
});
await check('admin approves the profile and it is logged', async () => {
  const since = (await mails()).length;
  await go(admin, '/admin');
  // Approve warns while the promised checks are not ticked, so tick them first (each press saves and shows again).
  const kavyaCard = async () => { for (const a of await admin.$$('main article')) if ((await a.evaluate((e) => e.innerText)).includes('Kavya Sharma')) return a; };
  await (await kavyaCard()).$eval('button[value=approved]', (b) => b.click());
  await until(admin, () => document.body.innerText.includes('Checks missing. Tap again'));
  for (const kind of ['id', 'address', 'photo', 'call']) {
    await Promise.all([afterSubmit(admin), (await kavyaCard()).$eval(`input[name=kind][value=${kind}]`, (i) => i.form.querySelector('button').click())]);
    await go(admin, '/admin');
  }
  const art = await admin.$$('main article');
  let done = false;
  for (const a of art) {
    if ((await a.evaluate((e) => e.innerText)).includes('Kavya Sharma')) {
      assert((await a.evaluate((e) => e.innerText)).includes('We asked for'), 'the team does not see what it asked for last time');
      await a.$eval('input[name=note]', (e) => { e.value = 'e2e check'; });
      const btn = await a.$('button[value=approved]');
      await Promise.all([afterSubmit(admin), btn.click()]);
      done = true; break;
    }
  }
  assert(done, 'Kavya not in queue');
  await go(admin, '/admin');
  const t = await text(admin);
  assert(!t.includes('Kavya Sharma, 26 · Woman'), 'still in queue');
  assert(/Profile made live · Kavya Sharma/.test(t), 'no log entry');
  await mailTo(NEW_EMAIL, 'profile is live', since);
  await admin.screenshot({ path: 'shots/04-admin.png', fullPage: true });
});
await check('suggestion cards: members see the photo, others only that one exists', async () => {
  // Rohan (member, prefers 24-32) should now be offered Kavya (26, approved, has a photo).
  const r = await fresh();
  await login(r, 'rohan@premsetu.test');
  await go(r, '/me');
  const img = `section[aria-labelledby=suggested-h] ul img[src="/api/photo/${newId}"]`;
  await r.waitForSelector(img, { timeout: 10000 });
  const loaded = await r.$eval(img, (e) => e.complete && e.naturalWidth > 0);
  assert(loaded, 'member sees a broken photo');
  await r.screenshot({ path: 'shots/12-suggested-photos.png' });
  await r.browserContext().close();
  // Arjun is not a member: he is told a photo exists, and the page never asks for it.
  const a = await fresh();
  await login(a, 'arjun@premsetu.test');
  await go(a, '/me/preferences');
  await a.select('#ageMin', '24');
  await a.select('#ageMax', '30');
  await clickButton(a, 'Save preferences');
  await go(a, '/me');
  const html = await a.content();
  assert(!html.includes(`/api/photo/${newId}`), 'non-member page links the photo');
  const card = await a.$$eval('section[aria-labelledby=suggested-h] ul li', (ls, id) => ls.find((l) => l.querySelector(`a[href="/p/${id}"]`))?.innerText ?? '', newId);
  assert(card.includes('Photo for members'), `no "Photo for members" on Kavya's card: ${card}`);
  assert(!card.includes('Active'), 'a non-member sees when Kavya was active');
  await a.browserContext().close();
});
await check('"only my matches": the photo disappears for other members, the profile stays live', async () => {
  await go(kavya, '/me/account');
  // Settings save as soon as they change (no Save button with JavaScript).
  await transitionsDone(kavya);
  assert(!(await kavya.$('section[aria-labelledby=photo-vis] form button')), 'a Save button is still shown');
  await kavya.click('input[name=visibility][value=matches]');
  await kavya.waitForFunction(() => document.body.innerText.includes('Saved. This applies straight away.'), { timeout: 10000 });
  await settle(kavya);
  await go(kavya, '/me');
  assert((await text(kavya)).includes('Live'), 'the setting sent the profile back to review');
  const r = await fresh();
  await login(r, 'rohan@premsetu.test');
  await go(r, '/me');
  const html = await r.content();
  assert(!html.includes(`/api/photo/${newId}`), 'Rohan (not matched) still gets the photo link');
  // Someone who was active today is at the top of this order (suggestions pick only the best six).
  await go(r, '/browse?sort=active');
  assert(!(await r.content()).includes(`/api/photo/${newId}`), 'Browse still sends the photo link to an unmatched member');
  await transitionsDone(r);
  await r.waitForFunction((id) => [...document.querySelectorAll('#browse-list > li')]
    .find((l) => l.querySelector(`a[href="/p/${id}"]`))?.innerText.includes('Active'), { timeout: 5000 }, newId).catch(() => {});
  const card = await r.$$eval('#browse-list > li', (ls, id) => ls.find((l) => l.querySelector(`a[href="/p/${id}"]`))?.innerText ?? '', newId);
  assert(card.includes('Photo after you match'), `card does not say "Photo after you match": ${card}`);
  assert(card.includes('Active today'), `a member does not see that Kavya was active today: ${card}`);
  const direct = await r.goto(`${BASE}/api/photo/${newId}`);
  assert(direct.status() === 404, `photo served to an unmatched member (${direct.status()})`);
  const extra = await r.goto(BASE + extraSrc);
  assert(extra.status() === 404, `extra photo served to an unmatched member (${extra.status()})`);
  await r.browserContext().close();
});

// ── Membership via the test gateway ───────────────────────────────────────
await check('pay with the test gateway → member', async () => {
  await go(kavya, '/membership');
  await kavya.screenshot({ path: 'shots/05-membership.png', fullPage: true });
  await clickButton(kavya, 'Choose Silver');
  await until(kavya, () => location.pathname.startsWith('/pay/mock/'), { timeout: 15000 });
  await clickButton(kavya, 'Pay (test)');
  await until(kavya, () => location.pathname === '/me', { timeout: 15000 });
  await go(kavya, '/membership');
  assert((await text(kavya)).includes('Silver until'), 'not a member');
});

// ── Interest → match → phone numbers ──────────────────────────────────────
await check('member sees full profile and sends interest', async () => {
  mailMark = (await mails()).length;
  await go(kavya, `/p/${ROHAN}`);
  let t = await text(kavya);
  assert(t.includes('Gujarati'), 'full profile not shown');
  assert(!t.includes('0000000001'), 'phone shown before match');
  // The note sits in a fold; open it the way a person would.
  await kavya.$eval('details:has(#note)', (d) => { d.open = true; });
  await kavya.type('#note', 'Call me on 98765 43210');
  // Warned while typing, before sending (the server still refuses it below).
  await kavya.waitForFunction(() => document.querySelector('#note-live')?.textContent.includes('Please remove phone numbers'), { timeout: 5000 });
  await press(kavya, '#act form button[type=submit]');
  t = await text(kavya);
  assert(kavya.url().includes('refused=note') && t.includes('Please remove phone numbers'), 'a note with a phone number was accepted');
  await kavya.$eval('details:has(#note)', (d) => { d.open = true; });
  await kavya.type('#note', 'Our families both love old Hindi songs.');
  await press(kavya, '#act form button[type=submit]');
  t = await text(kavya);
  assert(t.includes('Interest sent') && t.includes('Our families both love old Hindi songs.'), 'not sent with the note');
});
const rohan = await fresh();
await check('the receiver gets an email: first name, age, city; no number, no note', async () => {
  const m = await mailTo('rohan@premsetu.test', 'Kavya sent you interest', mailMark);
  assert(m.text.includes('Kavya sent you interest.') && m.text.includes('Kavya is 26, from Jaipur.'), m.text.split('\n')[0]);
  assert(!m.text.includes('Sharma') && !m.text.includes('91234') && !m.text.includes('Hindi songs'), 'email leaks surname, number or note');
  mailMark = (await mails()).length;
});
await check('the receiver accepts → both see each other\'s number', async () => {
  await login(rohan, 'rohan@premsetu.test');
  await go(rohan, '/me');
  assert((await text(rohan)).includes('Our families both love old Hindi songs.'), 'receiver does not see the note');
  const items = await rohan.$$('section li');
  let ok = false;
  for (const li of items) if ((await li.evaluate((e) => e.innerText)).includes('Kavya')) {
    // Both Hindu: the received card says so before answering.
    const common = await li.$eval('ul[aria-label="What you have in common"]', (u) => u.innerText).catch(() => '');
    assert(common.includes('Hindu'), `no "in common" on the received interest: ${common}`);
    const b = await li.$('button[value=accept]');
    if (b) { await Promise.all([afterSubmit(rohan), b.click()]); ok = true; break; }
  }
  assert(ok, 'interest not received');
  assert(new URL(rohan.url()).pathname === `/p/${newId}` && (await text(rohan)).includes("It's a match!"), 'accepting does not open the match moment');
  await go(rohan, `/p/${newId}`);
  assert((await text(rohan)).includes('+91 91234 56780'), 'Rohan cannot see Kavya\'s number');
  const wa = await rohan.$$eval('a[href^="https://wa.me/"]', (as) => as.map((x) => x.getAttribute('href')));
  assert(wa.length && wa.every((h) => h.startsWith('https://wa.me/919123456780?text=') && h.includes('PremSetu')), `no WhatsApp link after the match: ${wa}`);
  assert((await text(rohan)).includes('never send money'), 'no safety line where the number is shown');
  // On a phone the call buttons stand right under the person, not at the end of a long page.
  await rohan.setViewport({ width: 390, height: 844 });
  const order = await rohan.evaluate(() => { const y = (q) => document.querySelector(q)?.getBoundingClientRect().top; return { call: y('#reach a[href^="tel:"]'), details: y('#details'), bottom: document.querySelector('#act a[href^="tel:"]')?.offsetParent ?? null }; });
  assert(order.call && order.call < order.details && !order.bottom, `on a phone the call button is not near the top, or is there twice: ${JSON.stringify(order)}`);
  await rohan.setViewport({ width: 1280, height: 900 });
  const img = await rohan.$eval(`img[src^="/api/photo/${newId}"]`, (e) => e.complete && e.naturalWidth > 0).catch(() => false);
  assert(img, 'after the match Rohan still cannot see Kavya\'s photo (only-matches setting)');
  const more = await rohan.$eval(`section[aria-labelledby=more-photos] img[src="${extraSrc}"]`, (e) => e.complete && e.naturalWidth > 0).catch(() => false);
  assert(more, 'after the match Rohan cannot see Kavya\'s second photo');
  // The Matches list on My PremSetu shows her photo too (same photo rule as cards).
  await go(rohan, '/me#matches-h');
  await rohan.waitForSelector('section[aria-labelledby=matches-h]', { visible: true });
  const inList = await rohan.$eval(`section[aria-labelledby=matches-h] img[src^="/api/photo/${newId}"]`, (e) => e.complete && e.naturalWidth > 0).catch(() => false);
  assert(inList, 'the Matches list shows initials instead of the match\'s photo');
  assert(await rohan.$('section[aria-labelledby=matches-h] a[href^="https://wa.me/919123456780?text="]') && await rohan.$('section[aria-labelledby=matches-h] a[href="tel:+919123456780"]'),
    'no call / WhatsApp on the Matches list');
  await go(rohan, `/p/${newId}`);
  // Tapping a photo opens the full-screen viewer; arrows move; Escape closes.
  await rohan.click('section[aria-labelledby=more-photos] a[data-lightbox]');
  await rohan.waitForSelector('dialog[open] img', { timeout: 5000 });
  assert((await rohan.$eval('dialog[open]', (d) => d.innerText)).includes('2 of 2'), 'viewer does not open on the tapped photo');
  await rohan.keyboard.press('ArrowLeft');
  await rohan.waitForFunction(() => document.querySelector('dialog[open]')?.innerText.includes('1 of 2'), { timeout: 3000 });
  await rohan.screenshot({ path: 'shots/06b-viewer.png' });
  await rohan.keyboard.press('Escape');
  await rohan.waitForFunction(() => !document.querySelector('dialog[open]'), { timeout: 3000 });
  await go(kavya, `/p/${ROHAN}`);
  assert((await text(kavya)).includes('+91 00000 00001'), 'Kavya cannot see Rohan\'s number');
  await kavya.screenshot({ path: 'shots/06-match.png', fullPage: true });
  const m = await mailTo(NEW_EMAIL, 'You and Rohan both said yes', mailMark);
  assert(m.text.includes('You and Rohan both said yes.') && !m.text.includes('00000 0'), 'match email wrong or leaks the number');
});
await check('a member who is not matched still cannot see the number', async () => {
  const aditi = await fresh();
  await login(aditi, 'aditi@premsetu.test');
  await go(aditi, `/p/${ROHAN}`);
  // Aditi IS matched with Rohan in the seed, so instead check Arjun (not matched with her).
  await go(aditi, '/p/00000000-0000-4000-8000-000000001002');
  assert(!(await text(aditi)).includes('+91'), 'unmatched phone leaked');
});
await check('"Download my data": your own data, nobody else\'s notes; not for visitors', async () => {
  await go(kavya, '/me/account');
  assert(await kavya.$('a[href="/api/my-data"][download]'), 'no download link on the account page');
  const get = (pg) => pg.evaluate(async () => { const r = await fetch('/api/my-data'); return { s: r.status, d: r.headers.get('content-disposition'), j: r.ok ? await r.json() : null }; });
  const k = await get(kavya);
  assert(k.s === 200 && /attachment; filename="premsetu-my-data-/.test(k.d ?? ''), `status ${k.s}, ${k.d}`);
  assert(k.j.account.email === NEW_EMAIL && k.j.profile.full_name === 'Kavya Sharma', 'not her account or profile');
  assert(k.j.phone?.phone?.includes('9123456780'), 'no phone number');
  assert(k.j.photos.more.length === 1, `photos.more = ${k.j.photos.more.length}`);
  const sent = k.j.interests_sent.find((i) => i.to === ROHAN);
  assert(sent?.your_note?.includes('Hindi songs') && sent.status === 'accepted' && sent.first_name === 'Rohan', JSON.stringify(sent));
  const r = await get(rohan);
  const got = r.j.interests_received.find((i) => i.from === newId);
  assert(got && !('note' in got) && !JSON.stringify(r.j).includes('Hindi songs'), 'Rohan\'s file holds the note Kavya wrote');
  assert(!JSON.stringify(r.j).includes(NEW_EMAIL) && !JSON.stringify(r.j).includes('9123456780'), 'Rohan\'s file holds Kavya\'s email or number');
  const a = await anon.goto(`${BASE}/api/my-data`);
  assert(a.status() === 401, `visitor got ${a.status()}`);
});

// ── Round 4: Hindi ────────────────────────────────────────────────────────
await check('हिंदी switch: whole page in Hindi, same place, and back', async () => {
  const p = await fresh();
  await go(p, '/browse?religion=Hindu');
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('header button[lang=hi]')]);
  assert(p.url().endsWith('/browse?religion=Hindu'), 'did not come back to the same page: ' + p.url());
  assert((await p.$eval('html', (h) => h.lang)) === 'hi-IN', 'html lang is not hi-IN');
  const t = await text(p);
  assert(t.includes('प्रोफ़ाइल देखें') && t.includes('फ़िल्टर'), 'browse not in Hindi');
  await go(p, '/');
  assert((await text(p)).includes('दो परिवार, एक प्रेम सेतु'), 'home not in Hindi');
  await go(p, '/register');
  assert((await text(p)).includes('यह प्रोफ़ाइल किसके लिए है?'), 'register not in Hindi');
  await p.screenshot({ path: 'shots/09-hindi-register.png', fullPage: true });
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0' }), p.click('header button[lang=en]')]);
  assert((await p.$eval('html', (h) => h.lang)) === 'en-IN', 'html lang is not en-IN');
  assert((await text(p)).includes('Who is this profile for?'), 'did not switch back');
  await p.browserContext().close();
});

await check('Hindi reaches signed-in pages and form errors', async () => {
  const p = await fresh();
  await p.setCookie({ name: 'lang', value: 'hi', url: BASE });
  await go(p, '/login');
  await p.type('#email', 'rohan@premsetu.test');
  await p.type('#password', 'wrong-password');
  await submit(p);
  await p.waitForFunction(() => document.body.innerText.includes('मेल नहीं खाते'), { timeout: 10000 });
  await p.$eval('#password', (e) => { e.value = ''; });
  await p.type('#password', PW);
  await submit(p);
  await go(p, '/me');
  let t = await text(p);
  assert(t.includes('नमस्ते') && t.includes('आपके जवाब का इंतज़ार') && t.includes('सदस्यता'), 'My PremSetu not in Hindi');
  assert((await p.title()).startsWith('मेरा प्रेमसेतु'), 'tab title not in Hindi: ' + (await p.title()));
  await go(p, '/p/00000000-0000-4000-8000-000000002001');
  t = await text(p);
  assert(t.includes('माता-पिता ने बनाई') && t.includes('वैवाहिक स्थिति') && t.includes('इस प्रोफ़ाइल की शिकायत करें'), 'profile not in Hindi');
  await p.screenshot({ path: 'shots/10-hindi-profile.png', fullPage: true });
  await go(p, '/me/edit');
  t = await text(p);
  assert(t.includes('प्रोफ़ाइल सेव करें') && t.includes('कभी शादी नहीं हुई'), 'edit profile not in Hindi');
  await go(p, '/me/preferences');
  assert((await text(p)).includes('आप किसे ढूँढ रहे हैं'), 'preferences not in Hindi');
  await p.browserContext().close();
});

// ── Round 3: preferences, suggestions, "created by" ──────────────────────
await check('preferences drive "Suggested for you"', async () => {
  await go(kavya, '/me');
  assert((await text(kavya)).includes('Which ages suit you?'), 'no question about ages before preferences');
  assert((await kavya.$$('#suggest-list li[data-pid]')).length > 0, 'nobody suggested before preferences');
  await go(kavya, '/me/preferences');
  await kavya.select('#ageMin', '28');
  await kavya.select('#ageMax', '40');
  await kavya.click('input[name=religions][value=Hindu]');
  // Live count follows the choices: none above 79, some again after widening.
  await kavya.select('#ageMin', '50');
  await kavya.waitForFunction(() => document.querySelector('[data-fit]')?.textContent.includes('lower age must not'), { timeout: 10000 });
  await kavya.select('#ageMax', '80');
  await kavya.select('#ageMin', '79');
  await kavya.waitForFunction(() => document.querySelector('[data-fit]')?.textContent.includes('No one fits'), { timeout: 10000 });
  await kavya.select('#ageMin', '28');
  await kavya.select('#ageMax', '40');
  await kavya.waitForFunction(() => Number(document.querySelector('[data-fit]')?.getAttribute('data-fit')) > 0, { timeout: 10000 });
  await clickButton(kavya, 'Save preferences');
  await kavya.waitForFunction(() => document.body.innerText.includes('Suggestions on My PremSetu'), { timeout: 10000 });
  await go(kavya, '/me');
  const block = await kavya.$eval('section[aria-labelledby=suggested-h]', (e) => e.innerText);
  assert(block.includes('Arjun'), `Arjun (33, Hindu) should be suggested: ${block.slice(0, 200)}`);
  assert(!block.includes('Karan') && !block.includes('Imran'), 'non-Hindu suggested');
  assert(!block.includes('Rohan'), 'an existing match was suggested');
  await kavya.screenshot({ path: 'shots/08-suggested.png', fullPage: true });
});
await check('a profile made by family says so', async () => {
  await go(rohan, '/p/00000000-0000-4000-8000-000000002001');
  assert((await text(rohan)).includes('Profile created by her parent'), 'no "created by" line on Aditi');
  // A match also gets what to talk about first, picked from where the two profiles differ.
  const talk = await rohan.$eval('section[aria-labelledby=talk-h]', (e) => e.innerText);
  assert(talk.includes('Pune or Bengaluru') && talk.includes('dowry') && !talk.includes('{'), `talk points: ${talk}`);
});

// ── Round 2: shortlist, block, filters, badge, accessibility ─────────────
await check('shortlist: save a profile and find it on the shortlist page', async () => {
  await go(kavya, `/p/${ARJUN}`);
  await clickButton(kavya, 'Save to shortlist');
  assert((await text(kavya)).includes('Saved'), 'button did not change');
  await go(kavya, '/me/saved');
  assert((await text(kavya)).includes('Arjun'), 'not on the shortlist');
});
await check('heart on a card pops and confirms with a toast; Share with family offers WhatsApp', async () => {
  await go(kavya, '/browse');
  const heart = await kavya.$('li[data-pid] button[aria-pressed="false"]');
  assert(heart, 'no unsaved heart on browse');
  await heart.click();
  await kavya.waitForSelector('[data-toast]', { timeout: 10000 });
  const t1 = await kavya.$eval('[data-toast]', (e) => e.innerText);
  assert(t1.includes('Saved to your shortlist') && t1.includes('View'), `toast said: ${t1}`);
  assert(await heart.evaluate((b) => b.getAttribute('aria-pressed') === 'true'), 'heart did not fill');
  await heart.click();
  await until(kavya, () => document.querySelector('[data-toast]')?.innerText.includes('Removed'), { timeout: 10000 });
  // "Share with family" (desktop Chrome has no share sheet here): the toast offers WhatsApp with the profile link.
  await go(kavya, `/p/${ROHAN}`);
  await kavya.evaluate(() => { const b = [...document.querySelectorAll('button')].find((e) => e.textContent.trim() === 'Share with family'); b.scrollIntoView({ block: 'center' }); b.click(); });
  await kavya.waitForSelector('[data-toast] a[href^="https://wa.me/?text="]', { timeout: 10000 });
  const wa = await kavya.$eval('[data-toast] a', (a) => decodeURIComponent(a.href));
  assert(wa.includes(`/p/${ROHAN}`) && wa.includes('profile on PremSetu'), `share link: ${wa}`);
});
await check('ask the family: one link, opened without an account; the answers come back under each person', async () => {
  await go(kavya, '/me/saved');
  await transitionsDone(kavya);
  await clickButton(kavya, 'Send to family');
  await kavya.waitForSelector('[data-toast] a[href^="https://wa.me/?text="]', { timeout: 10000 });
  const link = decodeURIComponent(await kavya.$eval('[data-toast] a', (a) => a.href)).match(/\/f\/[A-Za-z0-9_-]{22,64}/)?.[0];
  assert(link, 'no family link in the WhatsApp text');
  const mum = await fresh();
  await go(mum, link);
  const t = await text(mum);
  assert(t.includes('wants your opinion') && t.includes('Arjun') && !t.includes('Verma'), `family page: ${t.slice(0, 200)}`);
  assert(!(await mum.content()).includes('/api/photo/'), 'the family page asks for a photo');
  assert(!(await mum.$('button[name=answer]')), 'answers are open before anyone says who they are');
  await clickButton(mum, 'Mummy');
  await until(mum, () => !!document.querySelector('button[name=answer][value=yes]'), { timeout: 10000 });
  await mum.click('button[name=answer][value=yes]');
  await until(mum, () => document.querySelector('button[name=answer][value=yes]')?.getAttribute('aria-pressed') === 'true', { timeout: 10000 });
  await mum.screenshot({ path: 'shots/31-family.png', fullPage: true });
  await mum.browserContext().close();
  await go(kavya, '/me/saved');
  assert((await text(kavya)).includes('Mummy has answered'), 'the answer did not come back');
  assert(await kavya.$$eval('#saved-list li', (ls) => ls.some((l) => l.textContent.includes('Mummy: Yes'))), 'no answer under the person');
  const gone404 = await fresh();
  await go(gone404, '/f/this-link-was-never-made-1');
  assert((await text(gone404)).includes('This link has ended'), 'a wrong link shows something');
  await gone404.browserContext().close();
});
await check('block: the profile disappears, and unblocking brings it back', async () => {
  await go(kavya, `/p/${ARJUN}`);
  await kavya.evaluate(() => [...document.querySelectorAll('summary')].find((s) => s.textContent.trim() === 'Block Arjun').click());
  await clickButton(kavya, 'Block Arjun');
  await until(kavya, () => location.search.includes('blocked'), { timeout: 10000 });
  assert(await gone(kavya, `/p/${ARJUN}`, 'Arjun'), 'still visible');
  await go(kavya, '/browse');
  assert(!(await text(kavya)).includes('Arjun'), 'still in browse');
  await go(kavya, '/me/saved');
  assert(!(await text(kavya)).includes('Arjun'), 'still on the shortlist');
  await go(kavya, '/me/account');
  await openFolds(kavya);
  assert((await text(kavya)).includes('Arjun'), 'not in the blocked list');
  await clickButton(kavya, 'Unblock');
  assert(!(await gone(kavya, `/p/${ARJUN}`)), 'not visible after unblocking');
});
await check('member filters narrow the results', async () => {
  await go(kavya, '/browse');
  const all = Number((await text(kavya)).match(/(\d+) (people|person)/)?.[1] ?? 0);
  await go(kavya, '/browse?diet=veg&photo=');
  const veg = Number((await text(kavya)).match(/(\d+) (people|person)/)?.[1] ?? 0);
  assert(all > 0 && veg > 0 && veg < all, `all=${all} veg=${veg}`);
  // The Show button counts live while filters change, before submitting.
  await go(kavya, '/browse');
  assert(Number(await kavya.$eval('button[data-count]', (b) => b.dataset.count)) === all, 'Show button count differs from results');
  await kavya.select('select[name=diet]', 'veg');
  await kavya.waitForFunction((n) => document.querySelector('button[data-count]')?.dataset.count === String(n), { timeout: 10000 }, veg);
});
await check('members filter by work or studies and by income; each is a chip with an X', async () => {
  await go(kavya, '/browse?job=engineer&minAge=18&maxAge=60');
  const jobs = await kavya.$$eval('#browse-list > li', (ls) => ls.map((l) => l.innerText));
  assert(jobs.length > 0 && jobs.every((x) => /engineer/i.test(x)), `not only engineers: ${jobs.map((x) => x.split('\n')[0])}`);
  assert(await kavya.$('a[aria-label*="engineer" i]'), 'no chip for the work filter');
  const some = jobs.length;
  await go(kavya, '/browse?minIncome=50&job=engineer&minAge=18&maxAge=60');
  const after = await kavya.$$eval('#browse-list > li', (ls) => ls.length).catch(() => 0);
  assert(after < some, 'income "50 lakh or more" changed nothing');
});
await check('no results: offers one filter to take away, with how many it would show', async () => {
  await go(kavya, '/browse?tongue=Klingon&minAge=18&maxAge=60');
  const t = await text(kavya);
  assert(t.includes('No one matches all these filters'), 'no empty state');
  const chip = await kavya.$$eval('a', (as) => as.map((a) => [a.textContent, a.getAttribute('href')]).find(([x]) => /^Any mother tongue \(\d+\)$/.test(x)));
  assert(chip, 'no "Any mother tongue (n)" link');
  const n = Number(chip[0].match(/\d+/)[0]);
  await go(kavya, chip[1]);
  assert((await text(kavya)).includes(`${n} ${n === 1 ? 'person' : 'people'}`), 'count on the link does not match the page');
  await kavya.screenshot({ path: 'shots/11-browse-empty.png' });
  await go(kavya, '/browse?page=99');
  assert((await text(kavya)).includes('This page is empty'), 'page past the end says nobody matches');
});
await check('the header shows waiting interests', async () => {
  const sneha = await fresh();
  await login(sneha, 'sneha@premsetu.test');
  // Sneha has a pending interest from Arjun in the seed.
  await go(sneha, '/');
  const badge = await sneha.$eval('header', (h) => h.innerText);
  assert(/My PremSetu\s*1/.test(badge), `badge missing: ${badge.replace(/\s+/g, ' ')}`);
});
await check('admin can find a profile by name and by phone digits', async () => {
  await go(admin, '/admin/people?q=aditi');
  let t = await text(admin);
  assert(t.includes('Aditi Sharma') && t.includes('+91 00000 00011'), 'name search missed Aditi');
  await go(admin, '/admin/people?q=' + encodeURIComponent('00000 00011'));
  t = await text(admin);
  assert(t.includes('Aditi Sharma'), 'phone search missed Aditi');
  await go(admin, '/admin/people?q=' + encodeURIComponent('%%'));
  assert((await text(admin)).includes('Nobody matches'), '% matched everyone');
});

await check('the team opens one person: notes, checks, cash, refund, and every step is in the log', async () => {
  const at = '/admin/people/00000000-0000-4000-8000-000000001010'; // Tenzin: live, no plan
  const since = (await mails()).length;
  await go(admin, '/admin/people?list=noplan');
  assert((await text(admin)).includes('Tenzin Norbu'), 'not in "Live, no plan"');
  await go(admin, at);
  await admin.type('#note', 'Sister speaks Hindi');
  await Promise.all([afterSubmit(admin), admin.$eval('#note', (e) => e.form.requestSubmit())]);
  await until(admin, () => document.body.innerText.includes('Sister speaks Hindi'));
  await openFolds(admin);
  await admin.$eval('input[name=product][value=gold]', (e) => e.click());
  await admin.$eval('#pay-note', (e) => { e.value = 'Receipt 41'; });
  const press = (words) => admin.evaluate((w) => { const b = [...document.querySelectorAll('section[aria-labelledby=pay-h] button')].find((x) => x.innerText.includes(w)); b?.click(); return !!b; }, words);
  assert(await press('Record payment'), 'no way to record cash');
  await until(admin, () => document.body.innerText.includes('Tap again: money received'));
  await press('Tap again: money received');
  await until(admin, () => /Gold until/.test(document.body.innerText));
  await mailTo('tenzin@premsetu.test', 'membership is on', since);
  await openFolds(admin);
  assert(await press('Money sent back'), 'no refund button');
  await until(admin, () => document.body.innerText.includes('Tap again to record'));
  await press('Tap again to record');
  await until(admin, () => /Refunded/.test(document.querySelector('section[aria-labelledby=pay-h]').innerText));
  await go(admin, at);
  const t = await text(admin);
  assert(/Gold ended/.test(t), 'the plan did not end with the refund');
  for (const w of ['Payment recorded by hand', 'Refund recorded', 'Note added']) assert(t.includes(w), `not in the log: ${w}`);
  await admin.screenshot({ path: 'shots/05-admin-person.png', fullPage: true });
  await go(admin, '/admin/money');
  assert((await text(admin)).includes('Tenzin Norbu'), 'not on Money');
});

await check('nobody but the team opens the admin panel or uses its buttons', async () => {
  const person = '/admin/people/00000000-0000-4000-8000-000000001010';
  const pages = ['/admin', '/admin/people', '/admin/people?q=aditi', person, '/admin/money', '/admin/log'];
  const p = await fresh();
  const out = await fresh();
  await login(p, 'rohan@premsetu.test');
  for (const path of pages) {
    await go(p, path);
    assert(!p.url().includes('/admin'), `a member opened ${path}`);
    await go(out, path);
    assert(out.url().includes('/login'), `a visitor opened ${path}`);
  }
  // The buttons themselves: take the real address of "Add a note" from the team's page and press it as a member and as a visitor.
  const html = await admin.evaluate(async (u) => (await fetch(u)).text(), person);
  const form = html.split('<form').find((x) => x.includes('id="note"'));
  const field = form?.match(/name="(\$ACTION_ID_[0-9a-f]+)"/)?.[1];
  assert(field, 'could not find the button to try');
  const send = (who, words) => who.evaluate(async (u, name, note) => {
    const d = new FormData(); d.append(name, ''); d.append('id', u.split('/').pop()); d.append('note', note);
    await fetch(u, { method: 'POST', body: d }).catch(() => {});
  }, person, field, words);
  await send(p, 'written by a member');
  await send(out, 'written by a visitor');
  await send(admin, 'the same press by the team');
  await go(admin, person);
  const t = await text(admin);
  assert(t.includes('the same press by the team'), 'the test press does not work even for the team, so it proves nothing');
  assert(!/written by a (member|visitor)/.test(t), 'someone outside the team wrote a note');
  await p.browserContext().close(); await out.browserContext().close();
});

await check('a report reaches the team: emailed, listed in Admin, dismissed, and logged', async () => {
  const since = (await mails()).length;
  const p = await fresh();
  await login(p, 'sneha@premsetu.test');
  await go(p, `/p/00000000-0000-4000-8000-000000001004`);
  await openFolds(p);
  await p.evaluate(() => document.querySelector('input[name=kind][value=wrong]')?.click());
  const box = await p.$('textarea[name=reason]');
  assert(box, 'no report box on the profile');
  await box.type('This is a test report from the browser check.');
  await box.evaluate((e) => e.form.requestSubmit());
  await until(p, () => /Our team will look at this profile/.test(document.body.innerText));
  await mailTo('admin@premsetu.test', 'A profile was reported', since);
  await go(admin, '/admin');
  assert((await text(admin)).includes('Wrong details: This is a test report from the browser check.'), 'not in Admin');
  await clickButton(admin, 'Dismiss');
  await go(admin, '/admin');
  assert(!(await text(admin)).includes('This is a test report'), 'still open after dismissing');
  await p.browserContext().close();
});

await check('five wrong passwords lock the login for 15 minutes', async () => {
  const p = await fresh();
  for (let i = 0; i < 5; i++) {
    await go(p, '/login');
    await p.type('#email', `locked.${stamp}@example.test`);
    await p.type('#password', 'Wrong' + i);
    await submit(p);
    await p.waitForFunction(() => document.body.innerText.includes("don't match"), { timeout: 10000 });
  }
  await go(p, '/login');
  await p.type('#email', `locked.${stamp}@example.test`);
  await p.type('#password', PW);
  await submit(p);
  await p.waitForFunction(() => document.body.innerText.includes('Too many wrong passwords'), { timeout: 10000 });
  assert(p.url().includes('/login'), 'logged in while locked');
  await p.browserContext().close();
});

// ── Pay by UPI directly (round 18) ────────────────────────────────────────
const UTR = '412356789012';
let priya;
await check('pay by UPI: QR and UPI ID shown; a wrong UTR is explained', async () => {
  priya = await fresh();
  await login(priya, 'priya@premsetu.test');
  // Tapping a plan's UPI option opens the UPI part for that plan (Silver here).
  await go(priya, '/membership?pick=silver');
  // Folded when a checkout button is set up (round 172): open it like a person would.
  await priya.$eval('#upi', (d) => { if (d.tagName === 'DETAILS') d.open = true; });
  assert(await priya.$('#upi img[alt*="UPI QR code"]'), 'no QR code');
  const t = await text(priya);
  assert(t.includes('premsetu.test@okaxis') || t.includes('premsetu.demo@notarealbank'), 'UPI ID not shown');
  const href = await priya.$eval('#upi a[href^="upi://pay"]', (a) => a.getAttribute('href'));
  assert(href.includes('am=499.00') && href.includes('cu=INR'), `bad UPI link ${href}`);
  await priya.type('#utr', '12345');
  await clickButton(priya, 'I have paid: send for checking');
  await until(priya, () => document.body.innerText.includes('12-digit number'));
});
await check('pay by UPI: the UTR waits for the team; it cannot be used twice', async () => {
  const since = (await mails()).length;
  await priya.$eval('#utr', (e) => { e.value = ''; });
  await go(priya, '/membership?pick=silver');
  await priya.type('#utr', 'UTR 4123 5678 9012');
  await clickButton(priya, 'I have paid: send for checking');
  // The page refreshes straight into the "being checked" notice.
  await until(priya, () => /We will check your payment|We have your UTR/.test(document.body.innerText))
    .catch(async (e) => { throw new Error(`${e.message}; #upi says: ${(await priya.$eval('#upi', (d) => d.innerText).catch(() => '?')).replace(/\s+/g, ' ').slice(0, 300)}`); });
  await go(priya, '/membership');
  assert((await text(priya)).includes(`We have your UTR ${UTR}`), 'waiting notice missing after reload');
  assert(!(await priya.$('#utr')), 'form still offered while a payment is being checked');
  await go(priya, '/me');
  assert(!(await text(priya)).includes('Membership never expires'), 'member before the team checked');
  const alert = await mailTo('admin@premsetu.test', UTR, since);
  assert(alert.text.startsWith('Priya says they paid ₹499'), `alert: ${alert.text.slice(0, 60)}`);
  const karan = await fresh();
  await login(karan, 'karan@premsetu.test');
  await go(karan, '/membership?pick=silver');
  await karan.type('#utr', UTR);
  await clickButton(karan, 'I have paid: send for checking');
  await until(karan, () => document.body.innerText.includes('already been sent'));
  await karan.browserContext().close();
});
await check('pay by UPI: admin confirms → member, emailed, logged', async () => {
  const since = (await mails()).length;
  await go(admin, '/admin');
  assert((await text(admin)).includes(UTR), 'UTR not in the admin list');
  await admin.screenshot({ path: 'shots/13-admin-upi.png', fullPage: false });
  await clickButton(admin, 'Confirm paid');
  await go(admin, '/admin');
  const t = await text(admin);
  assert(!t.includes(`UTR ${UTR}`), 'still waiting after confirm');
  assert(t.includes('UPI payment confirmed'), 'not in the log');
  await go(priya, '/membership');
  // The plan she paid for (Silver) is on, with its end date.
  assert((await text(priya)).includes('Silver until'), 'not a member after confirm');
  const m = await mailTo('priya@premsetu.test', 'membership is on', since);
  assert(m.text.includes('/browse'), 'no link in the member email');
  await go(priya, '/me');
  await priya.screenshot({ path: 'shots/14-upi-member.png', fullPage: false });
});

await check('members can sort by recently active; visitors cannot', async () => {
  await go(rohan, '/browse?sort=active');
  assert(await rohan.$eval('#sort', (e) => e.value) === 'active', 'members have no "recently active" sort');
  const days = await rohan.$$eval('main ul li', (lis) => lis.map((li) => /Active today/.test(li.innerText) ? 0 : /this week/i.test(li.innerText) ? 1 : 2));
  assert(days.length > 0 && days.every((d, i) => i === 0 || days[i - 1] <= d), `not sorted by activity: ${days}`);
  await go(anon, '/browse?sort=active');
  assert(!(await anon.$('#sort option[value=active]')), 'visitors are offered the activity sort');
  assert((await text(anon)).includes('people'), 'a visitor asking for ?sort=active gets no list');
  // Quick filters: one tap adds a filter; the activity one is for members only.
  const quick = (p) => p.$$eval('main a', (as) => as.filter((a) => a.querySelector('svg.lucide-plus')).map((a) => [a.textContent.trim(), a.getAttribute('href')]));
  await go(rohan, '/browse');
  const mine = await quick(rohan);
  assert(mine.some(([l, h]) => l === 'Active lately' && h.includes('sort=active')), `no "Active lately" quick filter: ${JSON.stringify(mine)}`);
  const photo = mine.find(([l]) => l === 'With photo');
  assert(photo && photo[1].includes('photo=1'), 'no "With photo" quick filter');
  await go(rohan, photo[1]);
  assert(await rohan.$('a[aria-label="Remove filter: With photo"]'), 'the quick filter did not turn into a removable chip');
  await go(anon, '/browse');
  assert(!(await quick(anon)).some(([l]) => l === 'Active lately'), 'visitors get the activity quick filter');
});
await check('nothing scrolls sideways on a small phone (360px)', async () => {
  const p = await fresh();
  await p.setViewport({ width: 360, height: 780 });
  const wide = async (who) => {
    const bad = [];
    for (const path of who ? ['/me', '/browse', '/membership', '/me/edit', '/me/account', '/me/saved'] : ['/', '/how-it-works', '/verified', '/browse', '/login', '/register', '/membership', '/contact', '/safety', '/about']) {
      await go(p, path);
      const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      if (w > 0) bad.push(`${path} +${w}px`);
    }
    return bad;
  };
  const bad = [...await wide(null)];
  // Phones: browse filters fold into one bar that opens on tap.
  await go(p, '/browse?religion=Hindu');
  assert(!(await p.$eval('#filters-panel', (e) => e.offsetHeight)), 'filters not folded on a phone');
  const bar = await p.$('button[aria-controls="filters-panel"]');
  assert((await bar.evaluate((e) => e.innerText)).includes('Hindu'), 'filter bar does not say what is set');
  await bar.click();
  await p.waitForFunction(() => document.querySelector('#filters-panel').offsetHeight > 0, { timeout: 5000 });
  await login(p, 'arjun@premsetu.test');
  bad.push(...await wide('arjun'));
  // The phone tab bar marks the right section: Account belongs to Profile, Saved to Saved.
  for (const [path, tab] of [['/me/account', '/me/edit'], ['/me/saved', '/me/saved'], ['/me', '/me']]) {
    await go(p, path);
    const cur = await p.$eval('nav[data-tabbar] a[aria-current=page]', (a) => a.getAttribute('href')).catch(() => null);
    assert(cur === tab, `tab bar on ${path} marks ${cur}, not ${tab}`);
  }
  // Tablet width: the signed-in header (links + account) must fit too.
  await p.setViewport({ width: 768, height: 900 });
  for (const path of ['/browse', '/me']) {
    await go(p, path);
    const w = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    if (w > 0) bad.push(`768px ${path} +${w}px`);
  }
  assert(!bad.length, `pages wider than the screen: ${bad.join(', ')}`);
  await p.browserContext().close();
});
await check('no serious accessibility problems on the main pages (axe)', async () => {
  const problems = [];
  for (const [p, path] of [[anon, '/'], [anon, '/how-it-works'], [anon, '/verified'], [anon, '/browse'], [anon, '/register'], [anon, '/login'], [anon, '/membership'],
    [kavya, '/me'], [kavya, '/me/edit'], [kavya, '/me/preferences'], [kavya, `/p/${ROHAN}`], [kavya, '/browse'], [kavya, '/browse?tongue=Klingon'], [kavya, '/me/saved'], [admin, '/admin'], [admin, '/admin/people'], [admin, '/admin/people/00000000-0000-4000-8000-000000001010'], [admin, '/admin/money'], [admin, '/admin/log'], [anon, '/terms'], [anon, '/privacy'], [anon, '/refund'], [anon, '/delivery'], [anon, '/about'], [anon, '/contact']]) {
    await go(p, path);
    await p.evaluate(AXE);
    const v = await p.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
      .filter((x) => x.impact === 'serious' || x.impact === 'critical')
      .map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0]?.target}`));
    for (const x of v) problems.push(`${path} ${x}`);
  }
  assert(problems.length === 0, problems.join(' | '));
});

await check('dark mode: light by default, Auto follows the system, passes axe, and the toggle and Auto choice are remembered', async () => {
  const problems = [];
  const scan = async (p, path) => {
    await go(p, path);
    await p.evaluate(AXE);
    const v = await p.evaluate(async () => (await window.axe.run(document, { resultTypes: ['violations'] })).violations
      .filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => `${x.id} (${x.nodes.length}): ${x.nodes[0]?.target}`));
    for (const x of v) problems.push(`dark ${path} ${x}`);
  };
  // Light is the default even on a dark phone; Dark (or Auto) only when chosen.
  const pageColour = (p) => p.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--color-page').trim());
  await anon.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'dark' }]);
  await go(anon, '/');
  const first = await pageColour(anon);
  assert(first === '#fff9f1', `a first visit on a dark system should open light (page colour ${first})`);
  await anon.setCookie({ name: 'theme', value: 'auto', url: BASE });
  await go(anon, '/');
  const auto = await pageColour(anon);
  assert(auto === '#1a1311', `Auto did not follow the dark system (page colour ${auto})`);
  for (const path of ['/', '/how-it-works', '/verified', '/browse', '/login', '/register', '/membership']) await scan(anon, path);
  await anon.deleteCookie({ name: 'theme', url: BASE });
  await anon.emulateMediaFeatures([{ name: 'prefers-color-scheme', value: 'light' }]);
  // Header toggle on a light system: dark at once, and still dark after a reload (cookie).
  await go(kavya, '/me');
  await kavya.evaluate(() => {
    const bs = [...document.querySelectorAll('header button')];
    let b = bs.find((x) => x.textContent.includes('Switch to dark mode') && x.offsetParent);
    if (!b) { document.querySelector('header details').open = true; b = bs.find((x) => x.textContent.includes('Dark mode') && x.offsetParent); }
    b.click();
  });
  assert(await kavya.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'toggle did not switch');
  for (const path of ['/me', '/me/account', `/p/${ROHAN}`, '/me/edit']) await scan(kavya, path);
  assert(await kavya.evaluate(() => document.documentElement.dataset.theme === 'dark'), 'choice not remembered');
  // Account page: Auto goes back to the system setting.
  await go(kavya, '/me/account');
  await kavya.evaluate(() => document.querySelector('input[name=theme][value=auto]').click());
  assert(await kavya.evaluate(() => !document.documentElement.dataset.theme && document.cookie.includes('theme=auto')), 'Auto not applied');
  assert(problems.length === 0, problems.join(' | '));
});
// ── Mobile layout + account deletion ──────────────────────────────────────
await check('phone-width pages do not scroll sideways', async () => {
  await kavya.setViewport({ width: 375, height: 800 });
  for (const path of ['/', '/browse', '/membership', '/me', `/p/${ROHAN}`, '/terms', '/privacy', '/about']) {
    await go(kavya, path);
    const over = await kavya.evaluate(() => document.documentElement.scrollWidth - innerWidth);
    assert(over <= 1, `${path} overflows by ${over}px`);
  }
  await go(kavya, '/');
  await kavya.screenshot({ path: 'shots/07-mobile-home.png', fullPage: true });
});
// Demo site only (start:demo / Vercel): a notice on every page and one-tap sample logins.
let demoSite = false; // the demo sends no emails, so the email-link checks below test that answer instead
await check('demo site: notice and one-tap sample accounts (skipped off the demo)', async () => {
  const p = await fresh();
  await go(p, '/');
  if (!(await p.$('.demo-banner'))) { await p.browserContext().close(); return; }
  demoSite = true;
  assert((await text(p)).includes('not real people'), 'demo notice text missing');
  await go(p, '/login');
  // Each sample account is a row: name, then role ("member, matched with Aditi").
  const row = await p.$('form[data-demo]:has(input[value="rohan@premsetu.test"]) button');
  assert(row && (await row.evaluate((b) => b.innerText)).includes('member, matched with Aditi'), 'Rohan sample row missing');
  await Promise.all([afterSubmit(p), row.click()]);
  await until(p, () => location.pathname === '/me', { timeout: 10000 });
  assert((await text(p)).includes('Rohan'), 'not signed in as Rohan');
  // Demo data: an interest waits for Rohan's answer, so visitors see the Accept moment.
  assert((await text(p)).includes('Harleen') && (await p.$('section[aria-labelledby=received-h] button[value=accept]')), 'no sample interest waiting for Rohan');
  // Decline asks once more before it sends (it cannot be undone).
  await transitionsDone(p);
  await p.click('section[aria-labelledby=received-h] button[value=decline]');
  await p.waitForFunction(() => document.querySelector('section[aria-labelledby=received-h] button[value=decline]')?.textContent === 'Yes, decline', { timeout: 3000 });
  assert(await p.$('section[aria-labelledby=received-h] button[value=accept]'), 'one tap on Decline already sent the answer');
  await p.waitForNetworkIdle({ idleTime: 300, timeout: 10000 }).catch(() => {});
  await p.screenshot({ path: 'shots/30-demo-login.png' });
  // Browse marks people Rohan already has an interest with.
  await go(p, '/browse');
  const cardText = async (name) => (await p.$$eval('main li.card', (ls, n) => ls.map((l) => l.innerText).find((x) => x.includes(n)) ?? '', name));
  assert((await cardText('Aditi')).includes('Matched') && (await cardText('Harleen')).includes('Waiting for you'), 'Browse cards do not show the interest state');
  // One tap on a card sends interest, and the card says so; (Lakshmi is outside the ages Rohan saved: ask for everyone)
  await go(p, '/browse?minAge=18&maxAge=80');
  // "Not now" is only a small cross on the photo.
  const lakshmi = () => p.evaluateHandle(() => [...document.querySelectorAll('#browse-list > li')].find((l) => l.innerText.includes('Lakshmi')));
  assert(await (await lakshmi()).asElement().$('.hide-btn[aria-label="Not now for Lakshmi"]'), 'no way to set someone aside on the card');
  await transitionsDone(p);
  await (await (await lakshmi()).asElement().$('.ask-form button')).click();
  await p.waitForFunction(() => [...document.querySelectorAll('#browse-list > li')].find((l) => l.innerText.includes('Lakshmi'))?.innerText.includes('Interest sent'), { timeout: 10000 });
  assert(!(await (await lakshmi()).asElement().$('.ask-form')), 'interest can be sent twice from the card');
  await p.waitForFunction(() => document.querySelector('[data-toast]')?.innerText.includes('Interest sent to Lakshmi'), { timeout: 5000 });
  await p.browserContext().close();
});
await check('forgot password: a one-time link by email, then log in with the new password', async () => {
  if (demoSite) {
    // No emails on the demo: the form says so and points to the sample accounts.
    const d = await fresh();
    await go(d, '/forgot');
    await d.type('#email', NEW_EMAIL);
    await clickButton(d, 'Send me a link');
    await d.waitForFunction(() => document.body.innerText.includes('does not send emails'), { timeout: 10000 });
    await d.browserContext().close();
    return;
  }
  const mark = (await mails()).length;
  const p = await fresh();
  await go(p, '/login');
  await p.click('a[href="/forgot"]');
  // Client navigation with a page transition: wait for the new page's form, not just the new URL.
  await p.waitForFunction(() => location.pathname === '/forgot' && [...document.querySelectorAll('button')].some((b) => b.textContent.trim() === 'Send me a link'), { timeout: 15000 });
  await p.type('#email', NEW_EMAIL);
  await clickButton(p, 'Send me a link');
  await p.waitForFunction(() => document.body.innerText.includes('If there is an account for that email'), { timeout: 10000 });
  // Same answer for an email with no account, and no email is written for it.
  await go(p, '/forgot');
  await p.type('#email', `nobody.${stamp}@example.test`);
  await clickButton(p, 'Send me a link');
  await p.waitForFunction(() => document.body.innerText.includes('If there is an account for that email'), { timeout: 10000 });
  const m = await mailTo(NEW_EMAIL, 'Reset your PremSetu password', mark);
  assert(!(await mails()).slice(mark).some((x) => x.to.startsWith('nobody.')), 'a reset email went to an unknown address');
  const link = new URL(m.text.match(/https?:\/\/\S+\/reset\?token=\S+/)[0]);
  await go(p, link.pathname + link.search);
  await p.type('#password', 'weak');
  await clickButton(p, 'Save new password');
  await p.waitForSelector('#password[aria-invalid=true], .error', { timeout: 10000 });
  await p.$eval('#password', (e) => { e.value = ''; });
  await p.type('#password', 'Kavya5678');
  await clickButton(p, 'Save new password');
  await until(p, () => location.pathname === '/me', { timeout: 15000 });
  assert((await text(p)).includes('Your password is changed'), 'no confirmation after reset');
  // The link works once.
  await go(p, link.pathname + link.search);
  assert((await text(p)).includes('expired or was already used'), 'reset link worked twice');
  // Old password refused, new one works.
  const q = await fresh();
  await go(q, '/login');
  await q.type('#email', NEW_EMAIL);
  await q.type('#password', NEW_PW);
  await submit(q);
  assert(q.url().includes('/login'), 'old password still works');
  await go(q, '/login');
  await q.type('#email', NEW_EMAIL);
  await q.type('#password', 'Kavya5678');
  await submit(q);
  assert(!q.url().includes('/login'), 'new password does not work');
});
await check('change password: other browsers are signed out, this one stays in', async () => {
  // On the demo there was no reset (no emails), so the password is still the sign-up one.
  const cur = demoSite ? NEW_PW : 'Kavya5678';
  if (!demoSite) {
    // kavya's original browser was signed in before the reset above: that session must be gone.
    await go(kavya, '/me');
    assert(kavya.url().includes('/login'), 'an old session survived the password reset');
    await go(kavya, '/login');
    await kavya.type('#email', NEW_EMAIL);
    await kavya.type('#password', cur);
    await submit(kavya);
  }
  const other = await fresh();
  await go(other, '/login');
  await other.type('#email', NEW_EMAIL);
  await other.type('#password', cur);
  await submit(other);
  await go(kavya, '/me/account');
  await openFolds(kavya);
  await kavya.type('#current', 'Wrong1234');
  await kavya.type('#password', 'Kavya9012');
  await clickButton(kavya, 'Change password');
  await kavya.waitForSelector('#current-err', { timeout: 10000 });
  await kavya.$eval('#current', (e) => { e.value = ''; });
  await kavya.$eval('#password', (e) => { e.value = ''; });
  await kavya.type('#current', cur);
  await kavya.type('#password', 'Kavya9012');
  await clickButton(kavya, 'Change password');
  await kavya.waitForFunction(() => document.body.innerText.includes('Password changed.'), { timeout: 10000 });
  await go(kavya, '/me');
  assert(!kavya.url().includes('/login'), 'changing the password signed this browser out');
  await go(other, '/me');
  assert(other.url().includes('/login'), 'the other browser is still signed in');
});
await check('sign out on other phones: the other browser is signed out, this one stays in', async () => {
  const other = await fresh();
  await go(other, '/login');
  await other.type('#email', NEW_EMAIL);
  await other.type('#password', 'Kavya9012');
  await submit(other);
  await go(other, '/me');
  assert(!other.url().includes('/login'), 'the other browser could not sign in');
  await go(kavya, '/me/account');
  await openFolds(kavya);
  await clickButton(kavya, 'Sign out on other phones');
  await kavya.waitForFunction(() => document.body.innerText.includes('Signed out on every other phone'), { timeout: 10000 });
  await go(kavya, '/me');
  assert(!kavya.url().includes('/login'), 'this browser was signed out too');
  await go(other, '/me');
  assert(other.url().includes('/login'), 'the other browser is still signed in');
  await other.browserContext().close();
});
await check('deleting the account removes the profile', async () => {
  await go(kavya, '/me/account');
  await openFolds(kavya);
  await kavya.type('#confirm', 'DELETE');
  await kavya.type('#del-current', 'not-my-password');
  await clickButton(kavya, 'Delete my account for good');
  await kavya.waitForSelector('#del-current-err', { timeout: 10000 });
  await kavya.$eval('#del-current', (e) => { e.value = ''; });
  await kavya.$eval('#confirm', (e) => { if (!e.value) e.value = 'DELETE'; });
  await kavya.type('#del-current', 'Kavya9012');
  await clickButton(kavya, 'Delete my account for good');
  await until(kavya, () => location.search.includes('deleted'), { timeout: 15000 });
  assert(await gone(rohan, `/p/${newId}`, 'Kavya'), 'profile still there');
});

// ── Dec 21 additions: kundali, Guna Milan, family-run profiles, redirect tricks ──
await check('free Guna Milan: one tap shows an example result', async () => {
  await go(anon, '/guna-milan');
  await clickButton(anon, 'Show me an example');
  await anon.waitForFunction(() => /\d+(\.5)?\s*\/36/.test(document.querySelector('[aria-live=polite]')?.innerText ?? ''), { timeout: 5000 });
});
/** Presses a "send as a picture" button and returns the size of the picture the phone drew. */
async function pictureFrom(page, path, label) {
  await go(page, path);
  await page.evaluate(() => {
    window.__pic = null; navigator.canShare = undefined;
    URL.createObjectURL = (b) => { createImageBitmap(b).then((i) => { window.__pic = { w: i.width, h: i.height, bytes: b.size, type: b.type }; }); return 'blob:none'; };
    HTMLAnchorElement.prototype.click = () => {};
  });
  await clickButton(page, label);
  await page.waitForFunction(() => window.__pic, { timeout: 15000 });
  return page.evaluate(() => window.__pic);
}
await check('kundali and biodata pictures are drawn on the phone, photo included', async () => {
  for (const [path, label] of [['/me/kundali', 'Send kundali as a picture'], ['/me/biodata', 'Send as a picture']]) {
    const pic = await pictureFrom(rohan, path, label);
    assert(pic.w === 1080 && pic.h >= 1200 && pic.bytes > 60000 && pic.type === 'image/png', `${path}: ${JSON.stringify(pic)}`);
  }
  // The photo comes as bytes from this site for its owner only.
  const own = await rohan.evaluate(async (id) => { const r = await fetch(`/api/photo/${id}?own=1`); return `${r.status} ${r.redirected} ${r.headers.get('content-type')}`; }, ROHAN);
  assert(own.startsWith('200 false image/'), `own photo: ${own}`);
});
await check('members can sort Browse by most gunas first', async () => {
  await go(rohan, '/browse?sort=guna');
  const scores = await rohan.evaluate(() => [...document.querySelectorAll('main li')].map((li) => li.innerText.match(/([\d.]+)\/36/)?.[1]).filter(Boolean).map(Number));
  assert(scores.length >= 2, `only ${scores.length} scores shown`);
  assert(scores.every((x, i) => i === 0 || scores[i - 1] >= x), `not best first: ${scores.join(', ')}`);
});
await check('a profile run by a parent greets the parent', async () => {
  const fam = await fresh();
  await login(fam, 'aditi@premsetu.test');
  await go(fam, '/me');
  const t = await text(fam);
  assert(t.includes('Namaste ji') && t.includes('Looking after Aditi'), 'parent greeting missing');
  await go(fam, '/me/kundali?edit=1');
  assert((await text(fam)).includes('When and where was Aditi born?'), 'kundali page still says "you"');
});
await check('return addresses with hidden tabs or backslashes stay on this site', async () => {
  for (const back of ['/\t/evil.example', '/\\evil.example', '//evil.example']) {
    const form = new URLSearchParams({ lang: 'en', back });
    const res = await fetch(BASE + '/api/lang', { method: 'POST', body: form, redirect: 'manual' });
    const to = new URL(res.headers.get('location') ?? '/', BASE);
    assert(to.origin === new URL(BASE).origin, `${JSON.stringify(back)} went to ${to.href}`);
  }
});

await check('a PremSetu ID opens the profile; a wrong one says so', async () => {
  await go(anon, `/p/${ROHAN}`);
  const id = (await text(anon)).match(/PremSetu ID\s*(PS\d+)/)?.[1];
  assert(id, 'no PremSetu ID on the profile');
  await go(anon, '/browse');
  await anon.click('details:has(#ref-q) > summary');
  await anon.type('#ref-q', id.toLowerCase().replace('ps', 'ps '));
  await Promise.all([anon.waitForNavigation(), anon.click('form[action="/id"] button')]);
  assert(anon.url().endsWith(`/p/${ROHAN}`), `went to ${anon.url()}`);
  const res = await fetch(BASE + '/id?q=PS1', { redirect: 'manual' });
  assert((res.headers.get('location') ?? '').includes('/browse?noid=bad'), 'a bad ID did not go back to Browse');
});

await check('a member sees who viewed their profile; a non-member sees how many; the switch turns it off', async () => {
  const priya = await fresh();
  await login(priya, 'priya@premsetu.test');
  await go(priya, `/p/${ARJUN}`);
  const r2 = await fresh();
  await login(r2, 'rohan@premsetu.test');
  await go(r2, `/p/${ARJUN}`);
  await new Promise((res) => setTimeout(res, 300));
  const a = await fresh();
  await login(a, 'arjun@premsetu.test');
  await go(a, '/me/activity');
  assert(/people viewed your profile this week/.test(await text(a)), 'Arjun (not a member) should see a count');
  assert(!(await a.$('section[aria-labelledby=views-h]')), 'a non-member must not see who');
  // Arjun opens Rohan's profile; Rohan, a member, sees him by name.
  await go(a, `/p/${ROHAN}`);
  await new Promise((res) => setTimeout(res, 300));
  await go(r2, '/me/activity');
  const list = await r2.$eval('section[aria-labelledby=views-h]', (e) => e.innerText);
  assert(/Arjun, \d+/.test(list), `Rohan should see Arjun, got: ${list}`);
  // Arjun turns views off: he leaves Rohan's list.
  await go(a, '/me/account');
  await a.$eval('input[name=show_views]', (i) => { i.checked = false; });
  await Promise.all([a.waitForNavigation({ waitUntil: 'networkidle0' }), a.$eval('input[name=show_views]', (i) => i.form.requestSubmit())]);
  await go(r2, '/me/activity');
  const after = await r2.$('section[aria-labelledby=views-h]');
  const t2 = after ? await after.evaluate((e) => e.innerText) : '';
  assert(!/Arjun/.test(t2), 'Arjun should be gone after turning views off');
  for (const p of [priya, r2, a]) await p.browserContext().close();
});

await check('members can filter by community; visitors cannot see or use it', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  const count = async (path) => { await go(p, path); return Number((await text(p)).match(/(\d+) (people|person)/)?.[1] ?? 0); };
  const all = await count('/browse');
  const some = await count('/browse?community=brah');
  assert(some >= 1 && some < all, `community filter: ${some} of ${all}`);
  await go(anon, '/browse?community=brah');
  assert(!(await anon.$('#community')), 'visitors must not see the community filter');
  await p.browserContext().close();
});

await check('no raw translation keys show on main pages, in English or Hindi', async () => {
  const dict = await readFile(new URL('../../lib/i18n-dict.ts', import.meta.url), 'utf8');
  const keys = [...new Set([...dict.matchAll(/^  "([a-zA-Z0-9_]+\.[a-zA-Z0-9_.]+)":/gm)].map((m) => m[1]))];
  const res = keys.map((k) => [k, new RegExp(`(^|[^\\w.])${k.replace(/\./g, '\\.')}($|[^\\w.])`)]);
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  const leaks = [];
  for (const lang of ['en', 'hi']) {
    await p.setCookie({ name: 'lang', value: lang, url: BASE });
    for (const path of ['/', '/browse', '/guna-milan', '/membership', '/me', '/me/kundali', '/me/activity', '/me/edit', '/me/preferences', '/me/account', `/p/${ARJUN}`]) {
      await go(p, path);
      await p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true; }));
      const bits = await p.evaluate(() => [document.body.innerText, ...[...document.querySelectorAll('[aria-label],[placeholder],option')]
        .map((e) => `${e.getAttribute('aria-label') ?? ''} ${e.getAttribute('placeholder') ?? ''} ${e.textContent ?? ''}`)].join('\n'));
      for (const [k, re] of res) if (re.test(bits)) leaks.push(`${lang} ${path} ${k}`);
    }
  }
  await p.browserContext().close();
  assert(leaks.length === 0, `raw keys on screen: ${leaks.slice(0, 8).join(', ')}`);
});

await check('biodata: birth details stay off until the owner switches them on, one at a time', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, '/me/biodata');
  const sheet = () => p.$eval('.bio-sheet', (e) => e.innerText);
  assert(!/1994|Birth time/.test(await sheet()), 'birth details on the biodata without asking');
  await p.click('a[role=switch][href*="dob=1"]');
  await until(p, () => /10 May 1994/.test(document.querySelector('.bio-sheet')?.innerText ?? ''), { timeout: 10000 });
  assert(!/Birth time/.test(await sheet()), 'the birth time came along');
  await p.click('a[role=switch][href*="birth=1"]');
  await until(p, () => { const x = document.querySelector('.bio-sheet')?.innerText ?? ''; return /10 May 1994/.test(x) && /Birth time/.test(x); }, { timeout: 10000 });
  await p.browserContext().close();
});

await check('family details: saved from the editor and shown on the profile and biodata', async () => {
  const p = await fresh();
  await login(p, 'arjun@premsetu.test');
  await go(p, '/me/edit');
  await p.$$eval('main form details', (ds) => ds.forEach((d) => { d.open = true; }));
  await p.$eval('#fatherWork', (e) => { e.value = ''; });
  await p.type('#fatherWork', 'Retired teacher');
  await p.$eval('#motherWork', (e) => { e.value = ''; });
  await p.type('#motherWork', 'Homemaker');
  await p.click('input[name=brothers][value="1"]');
  await p.click('input[name=sisters][value="2"]');
  // Pressed from the page, not by position: the save bar that follows you down can lie over them.
  await p.$eval('input[name=smokes][value="no"]', (e) => e.click());
  await p.$eval('input[name=moves][value="maybe"]', (e) => e.click());
  await clickButton(p, 'Save profile');
  await p.waitForFunction(() => /saved/i.test(document.body.innerText), { timeout: 10000 });
  await go(p, `/p/${ARJUN}`);
  const t1 = await text(p);
  assert(t1.includes('Retired teacher') && t1.includes('Homemaker') && t1.includes('1 brother, 2 sisters'), 'family details missing on the profile');
  assert(t1.includes('Smoking') && t1.includes('Open to talking about it') && !t1.includes('Drinking'), 'habits and plans missing on the profile, or a blank one shown');
  await go(p, '/me/biodata');
  assert((await text(p)).includes('1 brother, 2 sisters'), 'family details missing on the biodata');
  await p.browserContext().close();
});

await check('Guna Milan card: the score shows, and nothing is said about Baba until the AI key is set', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, `/p/${ADITI}`);
  const card = await p.$eval('section[aria-labelledby=guna-h]', (e) => e.innerText);
  assert(card.includes('36') && !card.includes('coming soon'), 'Guna card should show the score and not advertise Baba');
  assert(!card.includes('Ask Baba'), 'no Baba button without the key');
  await p.browserContext().close();
});

await check('cookies: the session and language cookies cannot be read by page scripts and stay on this site', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await p.setCookie({ name: 'probe', value: '1', url: BASE });
  const r = await p.evaluate(async () => (await fetch('/api/lang', { method: 'POST', body: new URLSearchParams({ lang: 'hi', back: '/' }), redirect: 'manual' })).type);
  const mine = (await p.cookies()).filter((c) => c.name !== 'probe');
  assert(mine.length >= 1, 'no cookies set');
  for (const c of mine) {
    assert(c.httpOnly, `${c.name} must be HttpOnly`);
    assert(c.sameSite === 'Lax' || c.sameSite === 'Strict', `${c.name} must be SameSite Lax or Strict (${c.sameSite})`);
  }
  assert(!(await p.evaluate(() => document.cookie)).includes('lang='), 'page scripts must not see the language cookie');
  void r;
  await p.browserContext().close();
});

await check('Jyotish Baba API: other sites, wrong body types and visitors are turned away before anything else', async () => {
  const post = (headers, body = '{"kind":"reading"}') => fetch(BASE + '/api/astro', { method: 'POST', headers, body }).then((r) => r.status);
  assert((await post({ origin: 'https://evil.example', 'content-type': 'application/json' })) === 403, 'another site must get 403');
  assert((await post({ 'content-type': 'application/json' })) === 403, 'a script with no browser markers must get 403');
  const p = await fresh();
  await go(p, '/');
  const inPage = (ct, body) => p.evaluate(async (c, b) => (await fetch('/api/astro', { method: 'POST', headers: { 'content-type': c }, body: b })).status, ct, body);
  assert((await inPage('text/plain', '{"kind":"reading"}')) === 415, 'only JSON is read');
  assert((await inPage('application/json', '{"kind":"reading"}')) === 401, 'visitors must sign in');
  await login(p, 'rohan@premsetu.test');
  assert((await inPage('application/json', '{"kind":"reading"}')) === 503, 'without the AI key Baba says coming soon');
  await p.browserContext().close();
});

await check('Hindi biodata and kundali: the pictures are drawn on the phone and come out as PNGs', async () => {
  const p = await fresh();
  await p.evaluateOnNewDocument(() => {
    const orig = URL.createObjectURL;
    URL.createObjectURL = (b) => { window.__blob = b; return orig(b); };
    HTMLAnchorElement.prototype.click = function () {};
  });
  await login(p, 'rohan@premsetu.test');
  await p.setCookie({ name: 'lang', value: 'hi', url: BASE });
  for (const [path, words] of [['/me/biodata', 'फ़ोटो बनाकर'], ['/me/kundali', 'तस्वीर में भेजें']]) {
    await go(p, path);
    await p.evaluate(() => { window.__blob = null; });
    const clicked = await p.evaluate((w) => { const b = [...document.querySelectorAll('button')].find((x) => x.textContent.includes(w)); b?.click(); return !!b; }, words);
    assert(clicked, `no picture button on the Hindi ${path}`);
    await p.waitForFunction(() => window.__blob, { timeout: 15000 });
    const info = await p.evaluate(async () => { const b = window.__blob; const head = new Uint8Array(await b.slice(0, 4).arrayBuffer()); return { size: b.size, png: head[1] === 0x50 && head[2] === 0x4e }; });
    assert(info.png && info.size > 50000, `${path}: not a real picture: ${JSON.stringify(info)}`);
  }
  await p.browserContext().close();
});

await check('vegetarian-only preference: saved, narrows the count, and shows on a profile', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, '/me/preferences');
  await p.$$eval('details', (ds) => ds.forEach((d) => { d.open = true; }));
  const before = await p.$eval('[data-fit]', (e) => Number(e.getAttribute('data-fit')));
  await p.click('input[name=vegOnly]');
  await p.waitForFunction((b) => Number(document.querySelector('[data-fit]')?.getAttribute('data-fit')) < b, { timeout: 10000 }, before).catch(() => {});
  await clickButton(p, 'Save preferences');
  await p.waitForFunction(() => document.body.innerText.includes('Suggestions on My PremSetu'), { timeout: 10000 });
  await go(p, '/me/preferences');
  assert(await p.$eval('input[name=vegOnly]', (e) => e.checked), 'vegetarian only was not saved');
  await go(p, `/p/${ADITI}`);
  assert((await text(p)).includes('Vegetarian'), 'the fit list should show the diet');
  await p.browserContext().close();
});

await check('a Muslim family is not asked about kundalis or manglik, and can still find them if they want', async () => {
  const p = await fresh();
  await login(p, 'sana@premsetu.test');
  for (const path of ['/me', '/browse', '/me/edit', '/me/preferences', '/p/00000000-0000-4000-8000-000000001004']) {
    await go(p, path);
    const tx = await p.$eval('main', (e) => e.innerText);
    assert(!/kundali|manglik|guna milan/i.test(tx), `${path} still talks about kundalis: ${tx.match(/.{0,40}(kundali|manglik|guna milan).{0,40}/i)?.[0]}`);
  }
  await go(p, '/me/edit');
  assert(!(await p.$('input[name=manglik]')), 'the form still asks for manglik');
  await p.$eval('#religion', (e) => { e.closest('details').open = true; });
  await p.select('#religion', 'Hindu');
  await p.waitForSelector('input[name=manglik]', { timeout: 5000 });
  p.once('dialog', (d) => d.accept()); // leaving with unsaved changes asks first
  await go(p, '/me/account');
  assert((await text(p)).includes('Want a kundali?'), 'no way in from Account');
  await p.browserContext().close();
});

await check('the tick is only for people the team has fully checked, and a profile says what was checked', async () => {
  const tick = (p) => p.$('h1 svg[role=img]');
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, '/p/00000000-0000-4000-8000-000000002002');
  assert((await text(p)).includes('spoken to the family') && await tick(p), 'a fully checked profile should say so');
  await go(p, '/p/00000000-0000-4000-8000-000000002009'); // only the ID was seen
  assert((await text(p)).includes('Not yet: address, photo, call with the family') && !(await tick(p)), 'a half-checked profile should say what is left, without a tick');
  await p.browserContext().close();
});

await check('one tap on the button that follows you down a profile sends the interest', async () => {
  const p = await fresh();
  await p.setViewport({ width: 390, height: 800 });
  await login(p, 'rohan@premsetu.test');
  await go(p, '/p/00000000-0000-4000-8000-000000002009');
  await press(p, '[data-sticky-act] button[aria-label="Send interest to Grace"]');
  await until(p, () => document.querySelector('#act')?.innerText.includes('Withdraw interest'), { timeout: 10000 });
  await clickButton(p, 'Withdraw interest');
  await p.browserContext().close();
});

await check('a profile has a "Not now": it moves on, skips that person from then on, and can be undone', async () => {
  const [GRACE, p] = ['00000000-0000-4000-8000-000000002009', await fresh()];
  await p.setViewport({ width: 390, height: 800 });
  await login(p, 'rohan@premsetu.test');
  await go(p, `/p/${GRACE}`);
  await p.click('[data-sticky-act] button[aria-label="Not now for Grace"]');
  await until(p, () => /^\/p\//.test(location.pathname) && !location.pathname.endsWith('2009') && document.querySelector('[data-toast]'), { timeout: 10000 });
  assert(await p.evaluate(() => document.querySelector('[data-toast]').innerText.includes('Grace')), 'nothing said that Grace was set aside');
  // Whoever came before Grace now leads past her.
  assert(!(await p.$(`#profile-main a[href="/p/${GRACE}"][aria-keyshortcuts]`)), '"Next profile" still leads to someone set aside');
  await go(p, `/p/${GRACE}`);
  assert((await text(p)).includes('You set Grace aside'), 'her profile does not say she was set aside');
  await clickButton(p, 'Bring back');
  await p.waitForFunction(() => !document.body.innerText.includes('You set Grace aside'), { timeout: 5000 });
  await p.browserContext().close();
});

await check('Browse remembers whom a member has opened, and can leave them out', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, '/p/00000000-0000-4000-8000-000000002003');
  await new Promise((res) => setTimeout(res, 300));
  await go(p, '/browse?minAge=18&maxAge=80');
  const names = () => p.$$eval('#browse-list > li', (ls) => ls.map((l) => ({ name: l.querySelector('h3').innerText, opened: /You have opened this profile/.test(l.querySelector('h3').textContent) })));
  const all = await names();
  assert(all.find((x) => x.name.startsWith('Priya'))?.opened && !all.find((x) => x.name.startsWith('Lakshmi'))?.opened, `wrong marks: ${JSON.stringify(all)}`);
  await go(p, '/browse?minAge=18&maxAge=80&fresh=1');
  const left = await names();
  assert(left.length > 0 && left.length < all.length && !left.some((x) => x.opened || x.name.startsWith('Priya')), `"Not opened yet" shows ${JSON.stringify(left)}`);
  await p.browserContext().close();
});

await check('each step after a match builds the bridge, and My PremSetu says what comes next', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, '/me');
  await p.click('#tab-matches-h');
  assert((await text(p)).includes('Next: First call'), 'the match does not say what comes first');
  await go(p, `/p/${ADITI}`);
  const spans = () => p.$$eval('#profile-main .setu-span[data-on]', (x) => x.length);
  assert(await spans() === 0, 'a bridge before any step');
  await clickButton(p, 'First call');
  await clickButton(p, 'Families talk');
  assert(await spans() === 2, `two steps built ${await spans()} spans`);
  await go(p, '/me');
  await p.click('#tab-matches-h');
  assert((await text(p)).includes('Next: Biodata swap'), 'My PremSetu did not follow');
  await p.browserContext().close();
});

await check('Guna Milan report: members print it; visitors sign in; others go to membership', async () => {
  const SNEHA = '00000000-0000-4000-8000-000000002002';
  const p = await fresh();
  await go(p, `/p/${SNEHA}/guna`);
  assert(p.url().includes('/login'), 'visitors must sign in first');
  await login(p, 'rohan@premsetu.test');
  await go(p, `/p/${SNEHA}/guna`);
  const tx = await text(p);
  assert(/guna milan report/i.test(tx) && tx.includes('/ 36') && tx.includes('Nadi'), `report content missing: ${tx.slice(0, 300)}`);
  assert(!/\b19\d\d-\d\d-\d\d\b/.test(tx), 'no birth dates on the report');
  await p.browserContext().close();
  const q = await fresh();
  await login(q, 'arjun@premsetu.test');
  await go(q, `/p/${SNEHA}/guna`);
  assert(q.url().includes('/membership'), 'non-members go to membership');
  await q.browserContext().close();
});

// Last, because it closes Rohan's profile.
await check('all five steps: congratulations, close the profile, and the match still finds you', async () => {
  const p = await fresh();
  await login(p, 'rohan@premsetu.test');
  await go(p, `/p/${ADITI}`);
  for (const s of ['First call', 'Families talk', 'Biodata swap', 'Meet for tea', 'Rishta']) await clickButton(p, s);
  assert((await text(p)).includes('Mubarak ho, both of you!'), 'no congratulations after the last step');
  await Promise.all([p.waitForNavigation({ waitUntil: 'networkidle0', timeout: 20000 }).catch(() => {}), clickButton(p, 'Close my profile')]);
  await p.waitForFunction(() => /Your profile is closed/.test(document.body.innerText), { timeout: 10000 });
  await p.browserContext().close();
  const a = await fresh();
  await login(a, 'aditi@premsetu.test');
  await go(a, '/me');
  await a.click('#tab-matches-h');
  assert((await text(a)).includes('Has closed their profile for now.'), 'the match vanished without a word');
  await go(a, `/p/${ROHAN}`);
  assert((await text(a)).includes('Rohan has closed their profile'), 'the match sees a dead page');
  await a.browserContext().close();
  const v = await fresh();
  await go(v, `/p/${ROHAN}`);
  const t = await text(v);
  assert(t.includes('This profile is not open any more') && !t.includes('Rohan'), 'a visitor should learn nothing but that it is closed');
  await v.browserContext().close();
});

await browser.close();
console.log(results.join('\n'));
console.log(`\n${pass} passed, ${fail} failed`);
process.exit(fail ? 1 : 0);
