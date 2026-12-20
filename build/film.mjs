// Records the demo against the live site, timed to work/timeline.json. Cards are drawn in the page in the app's own style.
// Writes work/frames/*.jpg, work/frames.txt (ffmpeg concat list), work/events.json (sounds) and ../screenshots/*.png.
// node film.mjs [stills]   "stills" only takes the screenshots.
import { chromium } from '../../cold-window/node_modules/playwright-core/index.mjs';
import { readFileSync, writeFileSync, mkdirSync, rmSync } from 'node:fs';
const base = process.env.BASE ?? 'https://aayush10shah-tech.github.io/cold-window/';
const W = 1536, H = 864, CAP = 92; // times 1.25 = 1920 x 1080, with a caption strip at the bottom
mkdirSync('../screenshots', { recursive: true });
const b = await chromium.launch({ channel: 'chrome' });

if (process.argv[2] === 'stills') {
  const c = await b.newContext({ viewport: { width: 1200, height: 800 }, deviceScaleFactor: 1.5 });
  const shot = async (hash, name, prepare) => { const p = await c.newPage(); await p.goto(base + hash); await p.evaluate(() => document.fonts.ready); await prepare?.(p); await p.waitForTimeout(2200); await p.screenshot({ path: `../screenshots/${name}.png` }); };
  await Promise.all([
    shot('#/sample/today', '01-window'),
    shot('#/sample/today', '02-scarf', (p) => p.evaluate(() => document.querySelector('.two').scrollIntoView())),
    shot('#/sample/things', '03-cold-things'),
    shot('#/sample/cycles', '04-my-cycles'),
    shot('#/sample/card', '05-fridge-card', (p) => p.evaluate(() => window.scrollTo(0, 330))),
  ]);
  await b.close(); process.exit(0);
}

const tl = JSON.parse(readFileSync('work/timeline.json', 'utf8'));
const S = Object.fromEntries(tl.scenes.map((s) => [s.scene, s]));
rmSync('work/frames', { recursive: true, force: true }); mkdirSync('work/frames', { recursive: true });
const c = await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 1.25, bypassCSP: true, serviceWorkers: 'block' });
const p = await c.newPage();
p.on('pageerror', (e) => console.log('PAGE ERROR', e.message));
// Lets the film slow the growing frost down.
await p.addInitScript(() => { const raf = requestAnimationFrame.bind(window); let last = 0, clock = 0; window.__speed = 1; window.requestAnimationFrame = (f) => raf((t) => { if (t !== last) { clock += Math.min(100, t - last) * window.__speed; last = t; } f(clock + 1); }); });
const cdp = await c.newCDPSession(p);
const frames = [], events = [];
cdp.on('Page.screencastFrame', (f) => {
  const file = `frames/${String(frames.length).padStart(5, '0')}.jpg`;
  writeFileSync(`work/${file}`, Buffer.from(f.data, 'base64')); frames.push([f.metadata.timestamp, file]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
let t0 = 0;
const now = () => (performance.now() - t0) / 1000;
const at = async (t) => { const w = (t - now()) * 1000; if (w > 0) await p.waitForTimeout(w); };
const sound = (kind, gain = 1, t = now()) => events.push({ t: Math.round(t * 1000) / 1000, kind, gain });
const line = (scene, i) => S[scene].lines[i].start;
const caption = (text) => p.evaluate((t) => { document.getElementById('cap').textContent = t; }, text);
const all = tl.scenes.flatMap((s) => s.lines);

const CSS = `
  .tabs, .foot { display: none !important; } .top { display: none; }
  html { overflow: hidden; scroll-behavior: smooth; } body { padding-bottom: 130px !important; } main { padding-top: 22px !important; }
  #cap { position: fixed; left: 0; right: 0; bottom: 0; height: ${CAP}px; z-index: 40; background: #14212b; color: #fff; display: flex; align-items: center; justify-content: center; text-align: center; padding: 0 120px; font-size: 27px; line-height: 1.25; text-wrap: balance; }
  #tap { position: fixed; z-index: 30; width: 54px; height: 54px; margin: -27px; border-radius: 50%; background: #e3a72fbb; border: 4px solid #fff; box-shadow: 0 0 0 2px #14212b; pointer-events: none; opacity: 0; }
  #tap.go { animation: tap .4s; } @keyframes tap { 0% { opacity: 0; transform: scale(1.5); } 25% { opacity: 1; transform: scale(1); } 100% { opacity: 0; transform: scale(.8); } }
  #card { position: fixed; inset: 0 0 ${CAP}px; z-index: 20; background: var(--wall); display: grid; place-items: center; }
  #card .wrap { width: 1330px; display: grid; gap: 30px; } #card h2 { font-size: 52px; line-height: 1.1; }
  #card .fact { display: flex; align-items: center; gap: 34px; font-size: 33px; line-height: 1.25; } #card .fact b { font-size: 150px; line-height: 1; color: var(--night); font-weight: 780; }
  #card .sheets { display: grid; grid-template-columns: repeat(3, 1fr); gap: 26px; } #card .paper { background: #fff; border: 2px solid var(--bevel); border-top: 10px solid var(--night); padding: 22px 26px; min-height: 178px; font-size: 24px; } #card .paper b { display: block; font-size: 41px; line-height: 1.12; margin-bottom: 12px; }
  #card .asks { display: flex; gap: 22px; font-size: 31px; font-weight: 700; } #card .asks span { background: var(--warm); padding: 12px 22px; }
  #card .hid { opacity: 0; transform: translateY(10px); transition: opacity .35s, transform .35s; } #card .hid.on { opacity: 1; transform: none; } #card .src { font-size: 19px; color: var(--soft); }
  #card .built { display: grid; grid-template-columns: .82fr 1.18fr; gap: 44px; align-items: center; } #card .row { display: block; font-size: 29px; line-height: 1.3; padding: 16px 0; border-top: 2px solid var(--bevel); }
  #card pre { margin: 0; background: #14212b; color: #f2f6f7; padding: 24px 26px; font: 15.5px/1.6 Consolas, monospace; overflow: hidden; } #card pre i { color: #e3a72f; font-style: normal; }
  .title main > :not(.now), .title .say, .title .ask-side, .title .legend, .title .sill, .title .range, .title .bar { display: none !important; }
  .title main { padding: 0 !important; } .title .window { position: fixed; inset: 0 0 ${CAP}px; z-index: 5; padding: 0; } .title .sash { height: 100%; grid-auto-rows: 1fr; gap: 12px; padding: 16px; } .title .sash li, .title .pane { height: 100%; } .title .glass { height: 100%; aspect-ratio: auto; } .title .pane[aria-pressed] .glass { outline: 0; } .title .stitched .bar::after { display: none; }
  .title .top, .fin .top { display: block; position: fixed; z-index: 25; left: 0; right: 0; top: 260px; height: 236px; border-block: 12px solid var(--warm); transform: translateX(-101%); transition: transform .9s cubic-bezier(.2,.8,.3,1); } .band .top { transform: none !important; } .title .top a, .fin .top a { gap: 46px; } .title .wordmark, .fin .wordmark { height: 92px; } .title .rose, .fin .rose { height: 150px; } .title .top .fabric, .fin .top .fabric { transform: scale(2.2); transform-origin: 0 0; }
  .fin .top { top: 120px; } .fin #card .wrap { margin-top: 330px; text-align: center; gap: 16px; font-size: 29px; } .fin #card .wrap b { font-size: 38px; }`;

const go = (hash) => p.evaluate((h) => { location.hash = h; }, hash);
const card = (html) => p.evaluate((h) => { document.getElementById('card')?.remove(); if (!h) return; const d = document.createElement('div'); d.id = 'card'; d.innerHTML = h; document.body.append(d); }, html);
const show = async (i) => { await p.evaluate((k) => document.querySelectorAll('#card .hid')[k]?.classList.add('on'), i); sound('click', 0.35); };
const body = (name, on) => p.evaluate(([n, o]) => document.body.classList.toggle(n, o), [name, on]);
const zoom = (z) => p.evaluate((v) => { document.querySelector('main').style.zoom = v; }, z);
const scroll = (y) => p.evaluate((v) => window.scrollTo(0, v), y);
const speed = (v) => p.evaluate((x) => { window.__speed = x; }, v);
const tap = async (locator) => {
  const r = await locator.boundingBox();
  await p.evaluate(([x, y]) => { const e = document.getElementById('tap'); e.style.left = `${x}px`; e.style.top = `${y}px`; e.classList.remove('go'); void e.offsetWidth; e.classList.add('go'); }, [r.x + r.width / 2, r.y + r.height / 2]);
  await p.waitForTimeout(110); sound('click', 0.8); await locator.dispatchEvent('click');
};
const button = (name, exact = false) => p.getByRole('button', { name, exact });

await p.goto(`${base}#/how`); await p.evaluate(() => document.fonts.ready); await p.addStyleTag({ content: CSS });
await p.evaluate(() => { for (const id of ['cap', 'tap']) { const e = document.createElement('div'); e.id = id; document.body.append(e); } document.body.classList.add('title'); window.__speed = 0.16; });
await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, maxWidth: 1920, maxHeight: 1080 });
await p.waitForTimeout(400); await go('#/'); await p.waitForTimeout(250);
t0 = performance.now(); const wall0 = Date.now() / 1000;
const captions = (async () => { for (const l of all) { await new Promise((r) => setTimeout(r, Math.max(0, (l.start - 0.05 - now()) * 1000))); await caption(l.text); } })();

for (let i = 0; i < 9; i += 1) sound('ice', 0.5 - i * 0.03, 0.2 + i * 0.95);
await at(line('title', 2) - 0.2); sound('wool', 1); await body('band', true);

await at(S.problem.start + 0.05);
await card(`<div class="wrap"><div class="fact hid"><b>89%</b><span>of 346 patients had sudden nerve symptoms in the first cycle.<br><span class="src">Pachman et al., J Clin Oncol, 2015 (N08CB trial)</span></span></div>
 <div class="sheets"><div class="paper hid"><b>“five days”</b>MedlinePlus, National Library of Medicine</div><div class="paper hid"><b>“a few days”</b>Oncology Nursing Society</div><div class="paper hid"><b>“several days, or even weeks”</b>MD Anderson Cancer Center</div></div>
 <div class="asks"><span class="hid">Which days?</span><span class="hid">Which hour?</span><span class="hid">How long for me?</span></div></div>`);
await body('title', false); await body('band', false); await speed(1);
await at(line('problem', 0)); await show(0);
{ const l = S.problem.lines[1], d = l.end - l.start; await at(l.start + d * 0.27); await show(1); await at(l.start + d * 0.52); await show(2); await at(l.start + d * 0.74); await show(3); }
{ const l = S.problem.lines[2], d = l.end - l.start; await at(l.start + d * 0.05); await show(4); await at(l.start + d * 0.25); await show(5); await at(l.start + d * 0.7); await show(6); }

// The window
await zoom(1.12); await speed(0.5);
await at(S.window.start); await go('#/sample/today'); await p.waitForTimeout(60); await card(''); sound('ice', 0.4);
{ const l = S.window.lines[2], d = l.end - l.start;
  await at(l.start + d * 0.3); await tap(button(/^Saturday, January 17/));
  await at(l.start + d * 0.68); await tap(button(/^Monday, January 19/)); }
await speed(0.8);
await at(line('learn', 0) + 0.3); await tap(button('Back to today'));
await at(line('learn', 0) + 2.4); await tap(button('No', true)); sound('melt', 0.8);
await at(line('learn', 1) + 0.5); await tap(button('A lot', true)); sound('ice', 0.5);
await at(line('learn', 1) + 2.6); await p.getByLabel('Cold air').dispatchEvent('click'); sound('click', 0.7);

await at(S.cycles.start); await zoom(1.1); await go('#/sample/cycles');

await at(S.scarf.start); await zoom(0.98); await go('#/sample/today'); await p.waitForTimeout(80);
await p.evaluate(() => { document.documentElement.style.scrollBehavior = 'auto'; window.scrollTo(0, document.querySelector('.two').getBoundingClientRect().top + scrollY - 16); });
{ const l = S.scarf.lines[0], d = l.end - l.start;
  await at(l.start + d * 0.66); await tap(button(/^9 am/)); await at(l.start + d * 0.86); await tap(button(/^5 pm/)); }

await at(S.things.start); await zoom(1.02); await go('#/sample/things');
await at(line('things', 1)); await tap(button('Milk and yogurt'));

await at(S.card.start); await zoom(0.93); await go('#/sample/card');
{ const l = S.card.lines[0], d = l.end - l.start;
  await at(l.start + d * 0.34); await tap(button('Español'));
  await at(l.start + d * 0.78); await zoom(1.0); await go('#/sample/notes'); }

// How it works, with the real code on screen
await at(S.how.start + 0.05);
const source = readFileSync('../../cold-window/src/engine/outlook.ts', 'utf8').replace(/\r/g, '');
const from = source.indexOf('      for (let c = 1; c <= cycle; c++) {');
const code = source.slice(from, source.indexOf('      belief.forEach((weight, i) => {', from)).replace(/^ {6}/gm, '').trim().replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\b(const|for|if|let|continue)\b/g, '<i>$1</i>').replace('move(belief, GROWS_AFTER_FIRST', '\n        move(belief, GROWS_AFTER_FIRST').replace(' : move(belief, 0', '\n      : move(belief, 0').replace('weight * explains', '\n    weight * explains');
await card(`<div class="wrap built"><div><h2 style="margin-bottom:22px">How it works</h2>${['TypeScript and React. No server, no account.', 'Each cycle: the belief moves on, then the notes sharpen it.', '999 made-up patients: 91% of late cold days caught. “As long as last time”: 45%.', 'No patient has used it yet.'].map((t) => `<div class="row hid">${t}</div>`).join('')}</div><div><pre>${code}</pre><p class="src" style="margin-top:12px">The learning step, from src/engine/outlook.ts</p></div></div>`);
for (let i = 0; i < 4; i += 1) { await at(line('how', i)); await show(i); }

await at(S.end.start + 0.05);
await card(`<div class="wrap"><b>aayush10shah-tech.github.io/cold-window</b><span>Free. No account. Works offline. Not medical advice.</span><span>Made by Aayush Shah with the assistance of Claude Code. The app itself uses no AI.</span></div>`);
await body('fin', true); await p.waitForTimeout(60); await body('band', true); sound('wool', 1); sound('chime', 0.8, line('end', 1) + 0.2);
await at(tl.duration + 0.4); await captions;
await cdp.send('Page.stopScreencast');

const end = wall0 + tl.duration + 0.6;
const keep = frames.filter((f, i) => i === frames.length - 1 || frames[i + 1][0] > wall0);
let list = '';
keep.forEach(([t, file], i) => { const a = Math.max(t, wall0), z = i + 1 < keep.length ? keep[i + 1][0] : end; if (z > a) list += `file '${file}'\nduration ${(z - a).toFixed(4)}\n`; });
list += `file '${keep[keep.length - 1][1]}'\n`;
writeFileSync('work/frames.txt', list); writeFileSync('work/events.json', JSON.stringify(events));
console.log('frames', frames.length, 'kept', keep.length, 'sounds', events.length, 'late by', (now() - tl.duration - 0.4).toFixed(2), 's');
await b.close();
