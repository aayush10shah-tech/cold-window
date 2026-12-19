/** Takes pictures of screens of the finished build: node scripts/shot.mjs <folder> <width>x<height>[full] '#/sample/today' ... */
import { chromium } from 'playwright-core';
import { serve } from './serve.mjs';

const [folder, size, ...hashes] = process.argv.slice(2);
const [width, height] = size.split('x').map((n) => parseInt(n, 10));
const site = await serve();
const browser = await chromium.launch({ channel: 'chrome' });
await Promise.all(
  hashes.map(async (hash) => {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: width < 600 ? 1.6 : 1 });
    page.on('console', (m) => m.type() === 'error' && console.log(hash, m.text()));
    page.on('pageerror', (e) => console.log(hash, e.message));
    await page.goto(site.url + hash);
    await page.evaluate(() => document.fonts.ready);
    await page.waitForTimeout(1900);
    await page.screenshot({ path: `${folder}/${hash.replace(/[#/]+/g, '-').slice(1)}-${width}.png`, fullPage: size.endsWith('full') });
  }),
);
await browser.close();
site.close();
