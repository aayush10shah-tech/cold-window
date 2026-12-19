/** Draws the icon: the eight-petaled mitten rose, white on night blue. Needs an installed Chrome. Run: node scripts/icons.mjs */
import { writeFileSync } from 'node:fs';
import { chromium } from 'playwright-core';

const ROSE = [
  '...#.......#...',
  '...##.....##...',
  '...###...###...',
  '###.###.###.###',
  '.###.##.##.###.',
  '..###.#.#.###..',
  '...###...###...',
  '...............',
  '...###...###...',
  '..###.#.#.###..',
  '.###.##.##.###.',
  '###.###.###.###',
  '...###...###...',
  '...##.....##...',
  '...#.......#...',
];
const path = ROSE.flatMap((row, y) => [...row].map((c, x) => (c === '#' ? `M${x + 2.5} ${y + 2.5}h1v1h-1z` : ''))).join('');
const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20"><rect width="20" height="20" fill="#173f61"/><path d="${path}" fill="#fff" shape-rendering="crispEdges"/></svg>\n`;
writeFileSync('public/favicon.svg', svg);
const browser = await chromium.launch({ channel: 'chrome' });
for (const size of [192, 512]) {
  const page = await browser.newPage({ viewport: { width: size, height: size } });
  await page.setContent(`<style>body{margin:0}svg{display:block;width:100vw;height:100vh}</style>${svg}`);
  await page.screenshot({ path: `public/icon-${size}.png` });
}
await browser.close();
