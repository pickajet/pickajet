// Makes smaller copies of the site's photos (800 and 1600 pixels wide, WebP) so phones download less.
// Runs before every build, so photos uploaded through the editor get them too. The copies are not committed.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..');
const DIRS = ['public/assets', 'public/images/insights'];
const WIDTHS = [800, 1600];
const manifest = {};

for (const dir of DIRS) {
  const abs = path.join(ROOT, dir);
  if (!fs.existsSync(abs)) continue;
  for (const f of fs.readdirSync(abs)) {
    if (!/\.(jpe?g|png)$/i.test(f) || /-\d+\.webp$/.test(f)) continue;
    const src = path.join(abs, f);
    const meta = await sharp(src).metadata();
    if (!meta.width || meta.width < 900) continue;
    const base = f.replace(/\.(jpe?g|png)$/i, '');
    const out = [];
    for (const w of WIDTHS) {
      if (w >= meta.width) continue;
      const name = `${base}-${w}.webp`;
      const dst = path.join(abs, name);
      if (!fs.existsSync(dst) || fs.statSync(dst).mtimeMs < fs.statSync(src).mtimeMs) {
        await sharp(src).resize({ width: w }).webp({ quality: 76 }).toFile(dst);
      }
      out.push([`/${dir.replace(/^public\//, '')}/${name}`, w]);
    }
    out.push([`/${dir.replace(/^public\//, '')}/${f}`, meta.width]);
    manifest[`/${dir.replace(/^public\//, '')}/${f}`] = { srcSet: out.map(([u, w]) => `${u} ${w}w`).join(', '), width: meta.width, height: meta.height };
  }
}
fs.mkdirSync(path.join(ROOT, 'generated'), { recursive: true });
fs.writeFileSync(path.join(ROOT, 'generated', 'images.json'), JSON.stringify(manifest));
console.log(`image sizes ready for ${Object.keys(manifest).length} photos`);
