// Link preview images (what LinkedIn, iMessage and Slack show for a shared page): one 1200 x 630 card per
// page into public/og/, plus the iOS home-screen icon. Text comes from portfolio.yaml, images from public/.
// Rerun when a title or role changes:  node tools/make-og.mjs   (needs Edge or Chrome installed)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import yaml from 'js-yaml';
import sharp from 'sharp';

const root = path.resolve(import.meta.dirname, '..'), url = p => pathToFileURL(path.join(root, p)).href;
const browser = [process.env.CHROME_PATH, 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome'].find(p => p && fs.existsSync(p));
if (!browser) throw new Error('No Edge or Chrome found; set CHROME_PATH.');
const d = yaml.load(fs.readFileSync(path.join(root, 'src/data/portfolio.yaml'), 'utf8'));

// page slug -> image; `tile` sets the panel colour, `fill` crops a photo to fill it
const IMG = {
  whoop: { src: 'whoop-5' }, avanos: { src: 'game-ready' }, 'gt-medical-robotics': { src: 'gt-hand' },
  'lvad-bp-monitor': { src: 'mapquest-hardware', tile: '#eef3fc' }, mediscan: { src: 'mediscan-housing', fill: true }, 'pwb-insole': { src: 'pwb-unit', fill: true }, 'emg-patch': { src: 'emg-patch-assembled' },
};
const cards = [
  { slug: 'home', title: d.hero.headline, sub: d.site.description },
  ...d.experience.filter(e => e.slug).map(e => ({ slug: e.slug, k: 'Experience', title: e.company, sub: e.role })),
  ...d.projects.filter(p => p.slug && p.status === 'live').map(p => ({ slug: p.slug, k: 'Project', title: p.name, sub: p.tag })),
  ...d.research.filter(r => r.slug).map(r => ({ slug: r.slug, k: 'Research', title: r.lab, sub: r.role })),
];
const font = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};src:url(${url(`node_modules/@fontsource/${f}-latin-${w}-normal.woff2`)})}`;
const css = `${font('U', 700, 'unbounded/files/unbounded')}${font('M', 500, 'manrope/files/manrope')}${font('J', 400, 'jetbrains-mono/files/jetbrains-mono')}
*{box-sizing:border-box;margin:0}body{width:1200px;height:630px;background:#0e0e0f;color:#ececea;display:grid;grid-template-columns:1fr auto;overflow:hidden}
.t{padding:64px;display:flex;flex-direction:column}.k{font:24px J;color:#16ec9a}h1{font:700 64px/1.04 U;text-transform:uppercase;text-wrap:balance;margin-top:auto}
.home h1{font-size:88px;max-width:12ch;text-wrap:wrap;margin-top:0}.s{font:500 30px/1.4 M;color:#c9c9c5;margin-top:24px;max-width:26em}.home .s{font-size:32px;max-width:24em}
.f{margin-top:auto;padding-top:28px;border-top:1px solid #2a2a2d;font:24px J;color:#8e8e8a;display:flex;justify-content:space-between}
.i{width:470px;height:630px;display:flex;align-items:center;justify-content:center;padding:36px;border-left:1px solid #2a2a2d}.i img{max-width:100%;max-height:100%;object-fit:contain}.i.fill{padding:0}.i.fill img{width:100%;height:100%;object-fit:cover}`;
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'og-'));
const shoot = (html, name, w, h) => {
  const f = path.join(tmp, name + '.html'), png = path.join(tmp, name + '.png'); fs.writeFileSync(f, html);
  execFileSync(browser, ['--headless', '--disable-gpu', '--hide-scrollbars', '--allow-file-access-from-files', '--virtual-time-budget=2000', `--user-data-dir=${path.join(tmp, 'p')}`, `--window-size=${w},${h}`, `--screenshot=${png}`, pathToFileURL(f).href], { stdio: 'ignore' });
  for (let i = 0; i < 60 && !fs.existsSync(png); i++) Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 100);   // Edge can return before the file lands
  return png;
};
const out = path.join(root, 'public/og'); fs.mkdirSync(out, { recursive: true });
for (const c of cards) {
  const m = IMG[c.slug], long = Math.max(...c.title.split(' ').map(w => w.length)) > 9 || c.title.length > 22;
  const html = `<!doctype html><meta charset="utf-8"><style>${css}</style><body class="${c.slug}"><div class="t">${c.k ? `<div class="k">${c.k}</div>` : ''}<h1${c.k && long ? ' style="font-size:50px"' : ''}>${c.title}</h1><p class="s">${c.sub}</p><div class="f"><span>${d.site.name}</span>${m ? '' : '<span>akkhilmorkonda.com</span>'}</div></div>${m ? `<div class="i${m.fill ? ' fill' : ''}"${m.tile ? ` style="background:${m.tile}"` : ''}><img src="${url(`public/images/${m.src}.webp`)}"></div>` : ''}`;
  await sharp(shoot(html, c.slug, 1200, 630)).extract({ left: 0, top: 0, width: 1200, height: 630 }).jpeg({ quality: 86, mozjpeg: true }).toFile(path.join(out, c.slug + '.jpg'));
  console.log(c.slug, (fs.statSync(path.join(out, c.slug + '.jpg')).size / 1024).toFixed(0), 'KB');
}
await sharp(path.join(root, 'public/favicon.svg'), { density: 480 }).resize(180, 180).png().toFile(path.join(root, 'public/apple-touch-icon.png'));
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
