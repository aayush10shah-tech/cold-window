/**
 * Uses the finished app the way people do, in a real browser: `npm run build && npm run e2e`.
 * The weather service is played by a recording, so the checks give the same result every day and need no network.
 * Set BASE to check the published site instead: BASE=https://... npm run e2e
 */
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const own = process.env.BASE ? null : await serve();
const base = process.env.BASE ?? own.url;
const axe = await readFile(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const browser = await chromium.launch({ channel: process.env.BROWSER ?? 'chrome' });
const PHONE = { viewport: { width: 375, height: 667 }, hasTouch: true, isMobile: true };
const WEATHER = /^https:\/\/(geocoding-)?api\.open-meteo\.com\//;

/** Thirty days of weather: 14 days back and 16 ahead, colder every day, warmest at 2 pm. */
function recording(today) {
  const start = Date.parse(`${today}T00:00:00Z`) - 14 * 86_400_000;
  const hours = Array.from({ length: 30 * 24 }, (_, i) => i);
  return {
    hourly: {
      time: hours.map((i) => new Date(start + i * 3_600_000).toISOString().slice(0, 16)),
      temperature_2m: hours.map((i) => 45 - Math.floor(i / 24) - Math.abs((i % 24) - 14)),
      wind_speed_10m: hours.map(() => 10),
      weather_code: hours.map((i) => (i % 24 > 17 ? 73 : 3)),
    },
  };
}
const DULUTH = { results: [{ name: 'Duluth', admin1: 'Minnesota', country_code: 'US', latitude: 46.78327, longitude: -92.10658 }] };

/** A fresh phone or laptop. Any console error, and any request to a site other than the weather service, fails the check. */
async function visit(hash, options, run) {
  const { isDown = () => false, today = '2027-01-08', allow = [], ...device } = options;
  const context = await browser.newContext({ viewport: { width: 1100, height: 800 }, ...device });
  const page = await context.newPage();
  const problems = [];
  const asked = [];
  page.on('console', (m) => m.type() === 'error' && !allow.some((a) => m.text().includes(a)) && problems.push(m.text()));
  page.on('pageerror', (e) => problems.push(e.message));
  page.on(
    'request',
    (r) => r.url().startsWith('http') && !r.url().startsWith(base) && (WEATHER.test(r.url()) ? asked.push(r.url()) : problems.push(`asked another site: ${r.url()}`)),
  );
  await context.route(WEATHER, (route) =>
    isDown() ? route.abort() : route.fulfill({ json: route.request().url().includes('geocoding') ? DULUTH : recording(today), headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.goto(base + hash);
  await run(page, context, asked);
  assert.deepEqual(problems, []);
  await context.close();
}

const heading = (page, text) => page.getByRole('heading', { name: text, exact: typeof text === 'string' });
const noon = (day) => new Date(`${day}T12:00:00`);

/** Sets the plan up by hand: cycle 3, infusion on Monday, January 4, every two weeks, in Duluth. */
async function setUp(page) {
  await page.getByLabel('Day of the last infusion').fill('2027-01-04');
  await page.getByRole('button', { name: 'Which infusion was it?: more' }).click();
  await page.getByRole('button', { name: 'Which infusion was it?: more' }).click();
  await page.getByPlaceholder('Town or city').fill('Duluth');
  await page.getByRole('button', { name: 'Find it' }).click();
  await page.getByRole('button', { name: 'Duluth, Minnesota' }).click();
  await page.getByRole('button', { name: 'Show my window' }).click();
}

const checks = {
  'the example: a day, an hour, an answer': () =>
    visit('#/', {}, async (page, _, asked) => {
      await page.getByRole('link', { name: 'Look at this example' }).click();
      await heading(page, 'Day 4 of the 5 days your care team gave you.').waitFor();
      await page.getByText('Warmest: 8 am to 10 am').waitFor();
      await page.getByRole('button', { name: /^Monday, January 19, day 7\. Cold bothers you: likely\. Feels like −29° to −14°/ }).click();
      await page.getByText('Warmest: 4 pm to 6 pm').waitFor();
      await page.getByRole('button', { name: /^8 am/ }).click();
      await page.getByText('bare skin can freeze in 30 minutes').waitFor();
      await page.getByRole('button', { name: 'Back to today' }).click();
      await page.getByRole('button', { name: 'A lot', exact: true }).click();
      await page.getByLabel('Cold air').check();
      await page.getByText('Written down. The frost reaches').waitFor();
      await page.getByRole('button', { name: /^8 am/ }).click();
      await page.getByRole('button', { name: 'It bothered me' }).click();
      await page.getByText('bothered you', { exact: true }).waitFor();
      assert.deepEqual(asked, [], 'the example asks nobody for weather');
    }),

  'a whole cycle on a phone, from setting up to the next infusion': () =>
    visit('#/', PHONE, async (page, _, asked) => {
      await page.clock.setFixedTime(noon('2027-01-05'));
      await page.reload();
      await setUp(page);
      await heading(page, 'Day 1 of the 5 days your care team gave you.').waitFor();
      await page
        .getByText(/^The frost|Warmest:/)
        .first()
        .waitFor();
      assert.equal(asked.length, 2);
      assert.match(asked[0], /search\?name=Duluth&count=6&language=en&format=json$/);
      assert.match(asked[1], /forecast\?latitude=46\.8&longitude=-92\.1&hourly=/);

      // Cold bothers for nine days. On the tenth it is over.
      for (let day = 5; day <= 14; day++) {
        await page.clock.setFixedTime(noon(`2027-01-${String(day).padStart(2, '0')}`));
        await page.reload();
        await page.getByRole('button', { name: day <= 13 ? 'A little' : 'No', exact: true }).click();
        await page.getByText('Written down.').waitFor();
      }
      await heading(page, 'Day 10. Cold has probably let go.').waitFor();

      // The app asks whether the planned infusion took place, and starts the next window.
      await page.clock.setFixedTime(noon('2027-01-18'));
      await page.reload();
      await heading(page, 'Infusion 4 was planned for today. Did it happen?').waitFor();
      await page.getByRole('button', { name: 'Yes', exact: true }).click();
      await heading(page, 'Infusion day. Cold can start to bother you within hours.').waitFor();
      await page.getByText(/Going by your notes, cold will likely still bother you until Tuesday, January 26, and maybe until/).waitFor();
      await page.goto(`${base}#/cycles`);
      await page.getByRole('row', { name: /^3 .* 9 days$/ }).waitFor();
    }),

  'an infusion that moves': () =>
    visit('#/', {}, async (page) => {
      await page.clock.setFixedTime(noon('2027-01-18'));
      await page.reload();
      await setUp(page);
      await page.getByRole('button', { name: 'It is on another day' }).click();
      await page.getByLabel('Which day?').fill('2027-01-25');
      await page.getByRole('button', { name: 'Save', exact: true }).click();
      await page.getByText('Next infusion: Monday, January 25.').waitFor();
      assert.equal(await page.locator('.sash li').count(), 21);
    }),

  'cold things: the counter and the two-hour rule': () =>
    visit('#/sample/things', {}, async (page) => {
      await page.getByRole('row', { name: /^A glass of water \(8 oz\) about 3 hours 11:15 am$/ }).waitFor();
      await page.getByRole('button', { name: 'Milk and yogurt' }).click();
      await page.getByRole('row', { name: /^A glass of milk \(8 oz\) about 3 hours No: two hours at most$/ }).waitFor();
      await page.getByRole('button', { name: 'Fridge and freezer' }).click();
      await page.getByText('With gloves on.', { exact: true }).waitFor();
    }),

  'the line only drops when asked': () =>
    visit('#/sample/cycles', {}, async (page) => {
      await heading(page, 'Your cold line is 50°').waitFor();
      await page.getByRole('button', { name: 'Lower it to 40°' }).click();
      await heading(page, 'Your cold line is 40°').waitFor();
    }),

  'the fridge card fits one page in both languages, and so does the page for the care team': () =>
    visit('#/sample/card', {}, async (page) => {
      const pages = async (what) => {
        for (const format of ['Letter', 'A4']) {
          const pdf = (await page.pdf({ format, preferCSSPageSize: false })).toString('latin1');
          assert.equal((pdf.match(/\/Type\s*\/Page\b/g) ?? []).length, 1, `${what} should be one ${format} page`);
        }
      };
      await page.getByText('From Monday, January 12 to Monday, January 19').waitFor();
      await pages('the English card');
      await page.getByRole('button', { name: 'Español' }).click();
      await page.getByText('Del lunes, 12 de enero al lunes, 19 de enero').waitFor();
      await pages('the Spanish card');
      await page.goto(`${base}#/sample/notes`);
      await page.getByRole('row', { name: /^5 Dec 29 Day 8 \(Jan 6\) 5 4 / }).waitFor();
      await pages('the page for the care team');
    }),

  'a helper opens the link on another device': () =>
    visit('#/sample/cycles', { permissions: ['clipboard-read', 'clipboard-write'] }, async (page) => {
      await page.getByRole('button', { name: 'Link for a helper' }).click();
      await page.getByText('Link copied.').waitFor();
      const link = await page.evaluate(() => navigator.clipboard.readText());
      assert.ok(link.startsWith(`${base}#/for/`));
      await visit(link.slice(base.length), { ...PHONE, today: '2026-01-16' }, async (phone, _, asked) => {
        await phone.clock.setFixedTime(noon('2026-01-16'));
        await phone.reload();
        await heading(phone, 'Cold can hurt Dana until Monday, January 19.').waitFor();
        await heading(phone, 'When you shop, cook or drive').waitFor();
        await phone.getByText('Warmest:').waitFor();
        assert.equal(await phone.getByRole('button', { name: 'A lot' }).count(), 0);
        assert.ok(asked.every((url) => !url.includes('Dana')));
        await phone.goto(`${base}#/for/broken`);
        await phone.getByText('This link is not complete.').waitFor();
      });
    }),

  'the calendar file, and a copy that survives deleting everything': () =>
    visit('#/', {}, async (page) => {
      await page.clock.setFixedTime(noon('2027-01-06'));
      await page.reload();
      await setUp(page);
      await page.getByRole('button', { name: 'A lot' }).click();
      await page.goto(`${base}#/cycles`);
      const save = async (name) => {
        const [file] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name }).click()]);
        return [file.suggestedFilename(), await readFile(await file.path(), 'utf8')];
      };
      const [calendarName, calendar] = await save('Add to my calendar');
      assert.equal(calendarName, 'cold-window.ics');
      assert.match(calendar, /^BEGIN:VCALENDAR\r\n[\s\S]*DTSTART;VALUE=DATE:20270104[\s\S]*DTSTART:20270117T180000[\s\S]*END:VCALENDAR\r\n$/);
      const [copyName, copy] = await save('Save a copy');
      assert.equal(copyName, 'cold-window-2027-01-06.json');

      await page.getByRole('button', { name: 'Delete everything' }).click();
      await page.getByRole('button', { name: 'Really delete all my notes?' }).click();
      await heading(page, 'After oxaliplatin, cold can hurt for days.').waitFor();
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('cold-window'))).notes.length, 0);

      await setUp(page);
      await page.goto(`${base}#/cycles`);
      const upload = (name, body) => page.getByLabel('Saved copy').setInputFiles({ name, mimeType: 'application/json', buffer: Buffer.from(body) });
      await upload('homework.json', '{"trays": 5}');
      await page.getByText('homework.json is not a copy saved by Cold Window.').waitFor();
      await upload(copyName, copy);
      await page.getByText(`Opened ${copyName}.`).waitFor();
      assert.equal(JSON.parse(await page.evaluate(() => localStorage.getItem('cold-window'))).notes.length, 1);
    }),

  'works with no connection after the first visit, and says how old the forecast is': () => {
    let offline = false;
    return visit('#/', { isDown: () => offline, allow: ['ERR_INTERNET_DISCONNECTED', 'ERR_FAILED'] }, async (page, context) => {
      await page.clock.setFixedTime(noon('2027-01-08'));
      await page.reload();
      await setUp(page);
      await page.getByText('Warmest:').waitFor();
      await page.evaluate(() => navigator.serviceWorker.ready);
      await page.waitForFunction(async () => (await caches.keys()).some((k) => k.startsWith('cold-window-')));
      offline = true;
      await context.setOffline(true);
      await page.clock.setFixedTime(noon('2027-01-09'));
      await page.reload();
      await heading(page, 'Day 5 of the 5 days your care team gave you.').waitFor();
      await page.getByText('Warmest:').waitFor();
      await page.getByText(/^The weather service cannot be reached\. This forecast is from Friday/).waitFor();
      assert.ok(await page.evaluate(() => document.fonts.check("20px 'Atkinson Hyperlegible Next Variable'")));
    });
  },

  'without the weather service the window still works': () =>
    visit('#/', { isDown: () => true, allow: ['ERR_FAILED'] }, async (page) => {
      await page.clock.setFixedTime(noon('2027-01-06'));
      await page.reload();
      await page.getByPlaceholder('Town or city').fill('Duluth');
      await page.getByRole('button', { name: 'Find it' }).click();
      await page.getByText('You can add your town later.').waitFor();
      await page.getByLabel('Day of the last infusion').fill('2027-01-04');
      await page.getByRole('button', { name: 'Show my window' }).click();
      await heading(page, 'Day 2 of the 5 days your care team gave you.').waitFor();
      await page.getByText('Without a town there is no weather here.').waitFor();
    }),

  'every screen passes the accessibility rules and fits a small phone': async () => {
    for (const hash of ['#/', '#/sample/today', '#/sample/things', '#/sample/cycles', '#/sample/card', '#/sample/notes', '#/how', '#/sample/setup']) {
      for (const width of [320, 1100]) {
        await visit(hash, { viewport: { width, height: 700 }, bypassCSP: true, reducedMotion: 'reduce' }, async (page) => {
          await page.evaluate(() => document.fonts.ready);
          assert.equal(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth), 0, `${hash} scrolls sideways at ${width}`);
          await page.addScriptTag({ content: axe });
          const found = await page.evaluate(() => window.axe.run({ runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'] }));
          assert.deepEqual(
            found.violations.map((v) => `${hash} ${width}: ${v.id} ${v.nodes[0].html.slice(0, 160)} ${v.nodes[0].failureSummary?.slice(0, 160)}`),
            [],
          );
        });
      }
    }
  },
};

// The checks do not share anything, so they run at the same time.
const only = process.argv[2];
const results = await Promise.all(
  Object.entries(checks)
    .filter(([name]) => !only || name.includes(only))
    .map(async ([name, check]) => {
      const began = Date.now();
      try {
        await check();
        console.log(`ok    ${name} (${((Date.now() - began) / 1000).toFixed(1)} s)`);
        return true;
      } catch (error) {
        console.log(`FAIL  ${name}\n${error.message}\n`);
        return false;
      }
    }),
);
await browser.close();
own?.close();
const failed = results.filter((ok) => !ok).length;
console.log(failed ? `${failed} of ${results.length} checks failed` : `all ${results.length} checks passed on ${base}`);
process.exitCode = failed ? 1 : 0;
