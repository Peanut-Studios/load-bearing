// The store pictures for vibe-games.com, drawn from tools/cover.html at other sizes: node vibe/art.mjs -> build/vibe-page/
// key-art.png 1920x1080 (the store crops it for the capsule, the header and the banner: the title stays in the middle), featured.png 1780x840.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { serve } from '../tools/serve.mjs';
const { chromium } = createRequire(import.meta.url)('playwright'), out = 'build/vibe-page', cover = fs.readFileSync('tools/cover.html', 'utf8'); fs.mkdirSync(out, { recursive: true });
const srv = await serve('.'), br = await chromium.launch(), swap = (t, from, to) => { if (!t.includes(from)) throw new Error('not in cover.html: ' + from); return t.replaceAll(from, to); };
for (const [name, w, h, k] of [['key-art', 960, 540, 0.98], ['featured', 890, 420, 0.76]]) {
  let html = swap(cover, 'width: 630px; height: 500px', `width: ${w}px; height: ${h}px`); html = swap(html, '315 -', `${w / 2} -`); html = swap(html, 's2 = 128, s1 = 178', `s2 = ${128 * k}, s1 = ${178 * k}`);
  html = swap(html, 'roof = v.oy - 5.22 * v.k', 'roof = (v.oy - 5.22 * v.k) / 2'); html = swap(html, 'title(); fly(...a);', 'g.save(); g.scale(2, 2); title(); g.restore(); fly(...a);'); // the scene counts in screen pixels, the title in page pixels
  const pg = await br.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 2 }); pg.on('pageerror', (e) => { console.error(e.message); process.exitCode = 1; });
  await pg.route('**/tools/cover.html', (r) => r.fulfill({ contentType: 'text/html', body: html })); await pg.goto(`http://127.0.0.1:${srv.address().port}/tools/cover.html`); await pg.waitForSelector('body[data-ready="1"]');
  await pg.screenshot({ path: `${out}/${name}.png` }); await pg.close(); console.log(name, w * 2, h * 2);
}
fs.readdirSync('itch/screenshots').forEach((f) => fs.copyFileSync(`itch/screenshots/${f}`, `${out}/${f}`));
await br.close(); srv.close();
