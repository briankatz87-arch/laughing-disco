// Draws the launcher icon and the store pictures from the game itself.
// Needs Playwright. Run after sync-game.mjs, and only when the art should change.
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');

const path = p => fileURLToPath(new URL(p, import.meta.url));
const assets = path('../app/src/main/assets/');
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 1280, height: 800 } });
await context.route('**/*', route => {
  const name = new URL(route.request().url()).pathname.slice(1) || 'index.html';
  const contentType = name.endsWith('.woff2') ? 'font/woff2' : 'text/html';
  try { return route.fulfill({ body: readFileSync(assets + name), contentType }); }
  catch { return route.fulfill({ status: 404 }); }
});

// A game in progress, so the shop, panda book and garden have something to show.
const owned = Object.fromEntries([0, 1, 2, 3, 4, 5, 6, 7, 8, 10, 11, 12, 15, 17, 20].map((id, i) => [id, 1 + (i * 7) % 4]));
const save = queue => ({ coins: 6240, tapL: 3, hatchL: 1, owned, queue, unlocked: [4], sound: false,
  berries: 24, bushTaps: 6, care: { 2: { t: 540, n: 1 }, 4: { t: 400, n: 2 }, 17: { t: 300, n: 1 }, 10: { t: 200, n: 1 } } });
async function open(queue) {
  const page = await context.newPage();
  await page.addInitScript(s => localStorage.setItem('pandaHatchery1', s), JSON.stringify(save(queue)));
  await page.goto('https://game.test/');
  await page.evaluate(() => document.fonts.ready);
  return page;
}
const shot = (page, name) => page.screenshot({ path: path(`../store/${name}.png`) });

mkdirSync(path('../store/'), { recursive: true });
let page = await open([{ e: 3, hp: 18 }, { e: 1, hp: 16 }]);
await shot(page, 'screenshot-1-hatch');
for (const [id, name] of [['shopband', 'screenshot-2-shop'], ['bookband', 'screenshot-3-book']]) {
  await page.evaluate(i => document.getElementById(i).scrollIntoView(), id);
  await shot(page, name);
}
await page.evaluate(() => scrollTo(0, 0));
await page.click('#goCare');
await shot(page, 'screenshot-5-care-garden');
await page.evaluate(() => document.getElementById('careband').scrollIntoView());
for (const id of [0, 1, 5]) await page.click(`#pal${id} .buy`); // a snack, a bath and a game
await page.waitForTimeout(1100);
await shot(page, 'screenshot-6-care-pandas');
page = await open([{ e: 3, hp: 1 }]);
await page.evaluate(() => { Math.random = () => 0.97; }); // Epic
await page.click('#tap');
await page.waitForTimeout(1200);
await shot(page, 'screenshot-4-new-panda');

// Icon: the game's own Classic panda.
const sprite = await page.evaluate(() => document.querySelector('#book .slot svg').outerHTML);
const shade = await page.evaluate(() => document.querySelector('body > svg').outerHTML);
const css = 'html,body{margin:0;background:transparent}.o{stroke:#2d2240;stroke-width:2.4;stroke-linejoin:round;stroke-linecap:round}';
async function icon(size, file, body) {
  await page.setViewportSize({ width: size, height: size });
  await page.setContent(`<style>${css}</style>${shade}${body}`);
  await page.screenshot({ path: path(file), omitBackground: true });
}
const panda = (size, share) => `<div style="position:absolute;inset:${size * (1 - share) / 2}px">${sprite}</div>`;
for (const size of [512, 114]) {
  await icon(size, `../store/icon-${size}.png`,
    `<div style="position:absolute;inset:0;border-radius:20%;background:linear-gradient(#40b8ef,#c4f0ff)"></div>${panda(size, 0.84)}`);
}
// Adaptive icons are 108dp, and only the middle 66dp is always visible.
for (const [density, scale] of Object.entries({ mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 })) {
  mkdirSync(path(`../app/src/main/res/mipmap-${density}/`), { recursive: true });
  await icon(108 * scale, `../app/src/main/res/mipmap-${density}/ic_launcher_foreground.png`, panda(108 * scale, 0.58));
}
await browser.close();
