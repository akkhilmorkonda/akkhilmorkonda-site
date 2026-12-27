// The formal PDF portfolio: landscape US Letter, one project per page, printed with Chrome.
// Text comes from src/data/portfolio.yaml (the same What, Why, How, Results as the site), figures from
// public/images and tools/portfolio-pdf/figs (stills of the site's own interactives). Page-only choices
// (which numbers lead each page, figure captions, the profile text) are in PAGES below.
// Rerun after the YAML changes:  node tools/make-portfolio-pdf.mjs [out.pdf]   (needs Chrome or Edge)
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import yaml from 'js-yaml';

const root = path.resolve(import.meta.dirname, '..'), url = p => pathToFileURL(path.join(root, p)).href;
const out = path.resolve(process.argv[2] || path.join(root, 'tools/portfolio-pdf/Akkhil-Morkonda-Engineering-Portfolio.pdf'));
const browser = [process.env.CHROME_PATH, '/usr/bin/google-chrome', '/usr/bin/chromium', '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(p => p && fs.existsSync(p));
if (!browser) throw new Error('No Chrome or Edge found; set CHROME_PATH.');
const d = yaml.load(fs.readFileSync(path.join(root, 'src/data/portfolio.yaml'), 'utf8'));

const exp = slug => d.experience.find(e => e.slug === slug), proj = slug => d.projects.find(p => p.slug === slug), res = slug => d.research.find(r => r.slug === slug);
const core = (e, key) => e.page.core.find(c => c.key === key);
const whoop = exp('whoop'), avanos = exp('avanos'), gt = exp('gt-medical-robotics'), mq = proj('lvad-bp-monitor'), ms = proj('mediscan'), pwb = proj('pwb-insole'), power = res('wearable-robotics'), sip = d.research.find(r => !r.slug), eight = d.experience.find(e => !e.slug);
const img = f => url(`public/images/${f}`), fig = f => url(`tools/portfolio-pdf/figs/${f}`);
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;');
const MODEL = 'Illustrative model from the portfolio site, not WHOOP data.';

// ---------------------------------------------------------------- pages
// tiles: the numbers that lead a page (all from the entry's results); drop: results already shown as tiles.
const PAGES = [
  { kind: 'project', group: 'WHOOP', kick: [whoop.company, whoop.role, whoop.dates], c: core(whoop, 'capacitor'), lg: true,
    tiles: [['$1.8M', 'saved on device returns and logistics'], ['99%', 'accuracy flagging bad capacitors'], ['250 s to 20 s', 'screen time per device']], drop: [0, 1, 2],
    figs: [{ src: fig('battery-flag.jpg'), dark: true, cap: `Current spectrum of a unit with a bad capacitor: energy in the ripple band trips the flag. ${MODEL}` }] },
  { kind: 'project', group: 'WHOOP', kick: [whoop.company, whoop.role, whoop.dates], c: core(whoop, 'optical'), md: true,
    tiles: [['3-axis', 'motorized stage with micrometer-level positioning'], ['2', 'hardware generations characterized'], ['Handed off', 'documented, engineers run it independently']], drop: [2],
    figs: [{ row: [{ src: fig('testbed-assembled.jpg'), dark: true }, { src: fig('testbed-dut.jpg'), dark: true }], cap: 'The fixture in its blackout enclosure, and the device under test with its LEDs on. 3D model built for the portfolio site from Thorlabs and Feasa drawings; not a photo of the rig.' }] },
  { kind: 'project', group: 'WHOOP', kick: [whoop.company, whoop.role, whoop.dates], c: core(whoop, 'ate'), lg: true,
    tiles: [['30%', 'faster test time'], ['95%', 'pytest coverage'], ['40%', 'fewer false failures']], drop: [0, 1, 2],
    figs: [{ src: fig('ate-dag.jpg'), dark: true, cap: `Six test steps as a dependency graph: independent steps run side by side instead of in series. ${MODEL}` }] },
  { kind: 'more', group: 'WHOOP', kick: [whoop.company, whoop.role, whoop.dates], title: 'Additional WHOOP projects', sum: 'Smaller yield, AI and characterization projects from the same six months.', rows: whoop.page.more },
  { kind: 'duo', group: 'Avanos Medical', kick: [avanos.company, avanos.role, avanos.dates], title: 'Pump complaint investigation', sum: 'A leak-test fixture and an analytics platform that traced Game Ready pump complaints to their real cause.',
    a: core(avanos, 'fixture'), b: core(avanos, 'analytics'),
    tiles: [['$40M', 'of inventory covered by the CAPA'], ['115', 'returned pumps pressure-tested'], ['95%', 'faster failure analysis']],
    results: ['Only a handful of pumps lost pressure, and teardown found no warping', 'Found the real cause in the failure reports: pumps that looked old were replaced and logged as pump failures', 'Avoided switching contract manufacturers', 'R&D and Quality engineers get failure data without SAP training'],
    figs: [{ src: fig('pump-leak.jpg'), dark: true, cap: 'Ten pumps held at 75 psi for 12 hours; a pressure drop flags the leak and cuts power to that pump. Illustrative traces from the portfolio site, not Avanos data.' }] },
  { kind: 'project', group: 'Avanos Medical', kick: [avanos.company, avanos.role, avanos.dates], c: core(avanos, 'robot'), lg: true,
    tiles: [['1000+', 'hours of manual validation automated'], ['6-axis', 'DOBOT CR5A driven over TCP'], ['ISO 12207', 'software validation started']], drop: [0],
    figs: [{ row: [{ src: img('dobot-robot.webp'), h: 190 }, { src: img('cortrak-2.webp'), h: 190 }], cap: 'DOBOT CR5A 6-axis robot, and the Avanos CORTRAK 2 system under validation.' }],
    also: avanos.page.more[0] },
  { kind: 'project', group: 'Senior design', kick: ['BME senior design', 'Georgia Tech with Emory University', 'Team of 5'], title: 'Non-pulsatile blood pressure monitor',
    // MAPQuest wording kept to what the team's poster and Akkhil's own notes agree on (Dec 26, 2026): the study
    // status and the automated, wireless design details wait for his confirmation. See docs/interactives.md.
    c: { ...core(mq, 'bp'), stack: core(mq, 'bp').stack.filter(t => t !== 'Closed-loop control'), how: [
      'Occlusion cuff between proximal and distal sensor bands. The cuff inflates past occlusion, then releases slowly while the sensors watch for blood flow to return',
      'Each band carries a custom PCB: PPG photodiodes read red and infrared tissue reflectance, and a 6-axis IMU flags motion and pulsatility',
      'A weighted heuristic machine learning model fuses PPG, IMU and cuff pressure into mean arterial pressure, using the IMU to reject motion artifacts',
      'Shaped by 35 interviews with physicians, patients, clinicians, VAD engineers and industry experts',
    ], results: ['Bench, healthy-volunteer and simulated-LVAD testing complete', 'Next milestone: IRB clinical study at the Emory VAD Clinic', 'Provisional patent filed with the USPTO'] },
    tiles: [['±5 mmHg', 'agreement with a traditional cuff in verification testing'], ['35', 'interviews shaped the design'], ['Class II', '510(k) pathway planned']],
    figs: [{ src: img('mapquest-hardware.webp'), h: 185, cap: 'Cuff, sensor bands and custom PCB, from the team\'s poster.' },
      { row: [{ src: img('mapquest-verify-pulsatile.webp'), h: 136 }, { src: img('mapquest-verify-nonpulsatile.webp'), h: 136 }], cap: 'MAPQuest against a traditional cuff. Left: pulsatile group. Right: non-pulsatile group, simulated by smoothing the raw data.' }] },
  { kind: 'trio', group: 'MediScan', kick: ['I2CE Lab VIP, Georgia Tech', 'Team Lead, Cluster 4', 'Jan 2025 to present'], title: 'MediScan', sum: ms.page.lead,
    cs: ms.page.core, tiles: [['±0.5°C', 'held at 65°C by the PID loop'], ['$57', 'in parts for the whole device'], ['$3.08', 'per test'], ['4.45 W', 'worst case, heater on']],
    figs: [{ src: img('mediscan-housing.webp'), cap: 'Printed NAAT and fluorescence housing' }, { src: img('mediscan-fluor-schematic.webp'), cap: 'Fluorescence sensing PCB, schematic' }, { src: img('mediscan-fluor-pcb.webp'), cap: 'Fluorescence sensing PCB, layout' }] },
  { kind: 'project', group: 'GT Medical Robotics', kick: ['Georgia Tech Medical Robotics', gt.role, gt.dates], c: core(gt, 'hand'), dense: true,
    tiles: [['+35%', 'wrist factor of safety, at lower weight'], ['17', 'team members across mechanical, electrical and software'], ['End to end', 'working prototype, EMG input to actuation']], drop: [0, 1, 2],
    figs: [{ src: img('gt-hand.webp'), dark: true, h: 300, cap: 'CAD render of the hand: wrist mount, palm, thumb and four tendon-driven fingers.' }] },
  { kind: 'project', group: 'Projects', kick: ['BMED 2310 design project, Georgia Tech', 'Team of 5', 'Jan to Jul 2025'], c: core(pwb, 'insole'),
    tiles: [['±3%', 'of a reference scale at 25, 50 and 75% body weight'], ['n = 20', 'paired t-tests, no significant difference'], ['Live', 'load gauge on the patient\'s phone']], drop: [0],
    role: 'My part: the processing unit electronics, firmware, calibration and app, plus help on the CAD.',
    figs: [{ row: [{ src: img('pwb-unit.webp'), h: 215 }, { src: img('pwb-app.webp'), h: 215 }, { src: img('pwb-accuracy.webp'), h: 215 }], cap: 'Processing unit (ESP32, LiPo and charging in a PLA housing); live gauge in the Arduino Cloud app; sensor vs scale at 50% body weight.' }] },
  { kind: 'project', group: 'Research', kick: ['PoWeR Lab, Georgia Tech', power.role, power.dates], c: core(power, 'balance'),
    tiles: [['+119%', 'rectus femoris response, 15 cm vs 5 cm perturbation'], ['4', 'muscles: latency, peak and recovery extracted'], ['50+', 'human-subject studies on these EMG protocols']], drop: [3],
    figs: [{ row: [{ src: fig('emg-results.jpg'), dark: true, h: 205 }, { src: img('power-caren-setup.webp'), h: 205 }], cap: 'Increase in mean max EMG relative to 5 cm perturbations. Right: the CAREN setup. Photo: EPIC Lab, Georgia Tech.' }],
    also: { title: sip.lab, summary: `${sip.role}, ${sip.dates}. ${sip.text}` } },
];

const title = p => p.title || p.c.title;
const SKILLS = [
  ['Test and measurement', 'Hardware-in-the-loop test, DAG test orchestration, pytest, GRR studies, DOE, fixture design and tolerancing, LabVIEW, NI data acquisition'],
  ['Sensors and signals', 'Optical sensing (LEDs, photodiodes, PPG), EMG, IMU, FFT, Butterworth filtering, sensor fusion, machine learning classifiers'],
  ['Embedded and electronics', 'C, C++, ESP32, BLE, I2C, PCB design and bring-up, PID control, power budgeting, JTAG'],
  ['Software and data', 'Python (NumPy, SciPy, pandas, scikit-learn), MATLAB, PyQt, Streamlit, PostgreSQL, REST APIs, CI/CD'],
  ['Mechanical and optical', 'SolidWorks, FEA, linkage design, 3D printing, Zemax'],
  ['Quality and regulatory', 'CAPA, root-cause analysis, FMEA, ISO test methods, design history files'],
];
const SUMMARY = `Biomedical engineering senior at Georgia Tech (${d.education.gpa} GPA, ${d.education.minor}) who builds sensors and the systems that test them. Manufacturing test at WHOOP and R&D at Avanos Medical, and joining Eight Sleep as a ${eight.role.toLowerCase()} in January 2027. My work covers sensor characterization, embedded firmware, test automation and medical device design, in regulated environments.`;

// ---------------------------------------------------------------- html
const font = (fam, w, f) => `@font-face{font-family:${fam};font-weight:${w};src:url(${url(`node_modules/@fontsource/${f}-latin-${w}-normal.woff2`)})}`;
const css = `${[500, 700].map(w => font('U', w, 'unbounded/files/unbounded')).join('')}${[400, 500, 600, 700].map(w => font('M', w, 'manrope/files/manrope')).join('')}${[400, 500].map(w => font('J', w, 'jetbrains-mono/files/jetbrains-mono')).join('')}
@page{size:11in 8.5in;margin:0}
*{box-sizing:border-box;margin:0;padding:0}
html{-webkit-print-color-adjust:exact;print-color-adjust:exact}
body{font:400 9.6pt/1.45 M;color:#141416;background:#fff}
.page{width:11in;height:8.5in;padding:.4in .55in .36in;display:flex;flex-direction:column;break-after:page;overflow:hidden}
.ph,.pf{display:flex;justify-content:space-between;gap:24px;font:7.2pt J;color:#6f6f6a;text-transform:uppercase;letter-spacing:.07em}
.ph{padding-bottom:8px;border-bottom:1px solid #d8d8d2}.pf{padding-top:8px;border-top:1px solid #d8d8d2}
.ph b{font-weight:500;color:#141416}
.body{flex:1;min-height:0;padding:16px 0 12px;display:flex;flex-direction:column}
h1{font:700 20pt/1.08 U;text-transform:uppercase;letter-spacing:.005em}
.sum{margin-top:6px;font-size:11pt;line-height:1.4;color:#3a3a3d;max-width:86ch}
.cols{flex:1;min-height:0;display:grid;grid-template-columns:1.04fr 1fr;gap:32px;margin-top:16px}
.col{min-width:0;display:flex;flex-direction:column}
h2{font:500 7.2pt J;text-transform:uppercase;letter-spacing:.09em;color:#6f6f6a;margin-bottom:4px}
.blk{margin-bottom:12px}
.pts{list-style:none}.pts li{position:relative;padding-left:13px;margin-bottom:4px}.pts li::before{content:"";position:absolute;left:0;top:.52em;width:5px;height:5px;background:#141416}
.tags{display:flex;flex-wrap:wrap;gap:4px}.tags span{font:7pt J;border:1px solid #d8d8d2;padding:2px 6px;color:#3a3a3d}
figure{margin-bottom:12px}
.fr{display:flex;gap:8px}
.fi{flex:1;min-width:0;border:1px solid #d8d8d2;background:#fff;display:flex;align-items:center;justify-content:center;overflow:hidden}
.fi.dark{background:#0e0e0f;border-color:#0e0e0f}
.fi img{display:block;max-width:100%;max-height:100%;width:100%;height:100%;object-fit:contain}
.fi.auto img{height:auto}
figcaption{font:7pt/1.45 J;color:#6f6f6a;margin-top:5px}
.tiles{display:grid;grid-auto-flow:column;grid-auto-columns:1fr;border:1px solid #141416;margin-bottom:12px}
.tile{padding:10px 12px 11px;border-left:1px solid #141416}.tile:first-child{border-left:0;background:#16ec9a}
.tile b{display:block;font:700 15pt/1 U;white-space:nowrap}.tile span{display:block;margin-top:6px;font-size:8.2pt;line-height:1.3;color:#141416}
.also{margin-top:auto;border-top:1px solid #d8d8d2;padding-top:9px}.also b{font-weight:700}
.role{font-weight:600}
.dense .pts li{margin-bottom:3px}.dense{font-size:9.1pt}
/* pages with less text: larger type and a wider figure column */
.md{font-size:10.2pt;grid-template-columns:.95fr 1.05fr}.md .blk{margin-bottom:13px}.md .pts li{margin-bottom:5px}
.lg{font-size:11pt;grid-template-columns:.92fr 1.08fr;margin-top:22px}.lg .blk{margin-bottom:18px}.lg .pts li{margin-bottom:7px}.lg h2{margin-bottom:6px}.lg figure{margin-bottom:18px}.lg .tiles{margin-bottom:16px}.lg .tile b{font-size:17pt}.lg .tile span{font-size:9pt}.lg .tags span{font-size:7.6pt;padding:3px 7px}
/* cover */
.cover{padding:.55in;display:grid;grid-template-columns:1.5fr 1fr;gap:48px}
.cv-l{display:flex;flex-direction:column}.cv-k{font:8pt J;text-transform:uppercase;letter-spacing:.09em;color:#6f6f6a}
.cover h1{font-size:44pt;line-height:1;margin-top:auto}
.cv-t{font-size:15pt;line-height:1.35;margin-top:18px;max-width:30ch;color:#3a3a3d}
.cv-c{margin-top:auto;padding-top:14px;border-top:1px solid #141416;display:grid;grid-template-columns:1fr 1fr;gap:6px 24px;font:8.5pt J}
.cv-c span{color:#6f6f6a}
.cv-r{display:grid;grid-template-rows:repeat(4,1fr);border:1px solid #141416}
.cv-r div{padding:18px 20px;border-top:1px solid #141416;display:flex;flex-direction:column;justify-content:space-between}
.cv-r div:first-child{border-top:0;background:#16ec9a}
.cv-r b{font:700 30pt/1 U}.cv-r span{font-size:10.5pt;line-height:1.35}
.cv-r em{font:7.2pt J;font-style:normal;text-transform:uppercase;letter-spacing:.08em;color:#3a3a3d}
/* profile */
.pro{display:grid;grid-template-columns:1.3fr 1fr;gap:40px;flex:1;min-height:0;margin-top:12px}
.lead{font-size:10pt;line-height:1.45;margin-bottom:11px}
.tbl{border-top:1px solid #141416;margin-bottom:11px}
.tr{display:grid;grid-template-columns:1.15fr 2fr;gap:14px;padding:4px 0;border-bottom:1px solid #d8d8d2}
.tr b{font-weight:700;display:block}.tr i{font-style:normal;font:7.2pt J;color:#6f6f6a;display:block;margin-top:2px}.tr p{font-size:8.2pt;line-height:1.36;color:#3a3a3d}.tr b{font-size:8.8pt}
.toc{border-top:1px solid #141416;margin-bottom:12px}
.toc div{display:grid;grid-template-columns:1fr auto;gap:12px;padding:3.4px 0;border-bottom:1px solid #d8d8d2;font-size:8.8pt}
.toc div span:last-child{font:8pt J;color:#6f6f6a}.toc em{font-style:normal;color:#6f6f6a}
.sk div{display:grid;grid-template-columns:1fr 2.1fr;gap:12px;padding:3.5px 0;border-bottom:1px solid #d8d8d2;font-size:8pt;line-height:1.36}
.sk{border-top:1px solid #141416}.sk b{font-weight:700}
/* additional projects */
.mr{display:grid;grid-template-columns:1fr 2.6fr 1.5fr 1fr;gap:26px;padding:17px 0;border-bottom:1px solid #d8d8d2;align-items:start}
.mr:first-child{border-top:1px solid #141416}.mr{font-size:10.6pt}.mr h3{font:700 11.5pt/1.25 M}.mr .res{font:700 10.6pt/1.35 M}
.mh{display:grid;grid-template-columns:1fr 2.6fr 1.5fr 1fr;gap:26px;padding-bottom:6px;margin-top:22px}
/* duo and trio */
.duo{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:14px}
.duo h3,.trio h3{font:700 11pt/1.2 M;margin-bottom:8px;padding-bottom:6px;border-bottom:1px solid #141416}
.duo .blk{margin-bottom:9px}.duo,.trio{font-size:9pt}
.trio{display:grid;grid-template-columns:repeat(3,1fr);gap:24px;margin-top:14px}
.trio .blk{margin-bottom:8px}.trio .pts li{margin-bottom:3px}
.band{display:grid;grid-template-columns:1fr 1fr;gap:32px;margin-top:auto}
.band3{display:grid;grid-template-columns:1.1fr 1.5fr .75fr;gap:12px;margin-top:auto}
`;

const head = p => `<header class="ph"><span><b>${esc(d.site.name)}</b> / Engineering portfolio</span><span>${p.kick.map(esc).join(' / ')}</span></header>`;
const foot = n => `<footer class="pf"><span>akkhilmorkonda.com</span><span>${String(n).padStart(2, '0')}</span></footer>`;
const tiles = t => `<div class="tiles">${t.map(([v, l]) => `<div class="tile"><b>${esc(v)}</b><span>${esc(l)}</span></div>`).join('')}</div>`;
const pts = a => `<ul class="pts">${a.map(x => `<li>${esc(x)}</li>`).join('')}</ul>`;
const tags = a => a?.length ? `<div class="tags">${a.map(x => `<span>${esc(x)}</span>`).join('')}</div>` : '';
const fi = f => `<div class="fi${f.dark ? ' dark' : ''}${f.h ? '' : ' auto'}"${f.h ? ` style="height:${f.h}px"` : ''}><img src="${f.src}" alt=""></div>`;
const figure = f => `<figure>${f.row ? `<div class="fr">${f.row.map(fi).join('')}</div>` : fi(f)}${f.cap ? `<figcaption>${esc(f.cap)}</figcaption>` : ''}</figure>`;
const blk = (h, body) => `<div class="blk"><h2>${h}</h2>${body}</div>`;

const render = {
  project: p => {
    const c = p.c, rest = c.results.filter((_, i) => !(p.drop || []).includes(i));
    return `<h1>${esc(title(p))}</h1><p class="sum">${esc(c.summary)}</p>
    <div class="cols${p.dense ? ' dense' : ''}${p.lg ? ' lg' : ''}${p.md ? ' md' : ''}"><div class="col">
      ${blk('Problem', `<p>${esc(c.why)}</p>`)}${blk('Solution', `<p>${esc(c.what)}</p>${p.role ? `<p class="role" style="margin-top:5px">${esc(p.role)}</p>` : ''}`)}
      ${blk('Approach', pts(c.how))}${blk('Tools', tags(c.stack))}
    </div><div class="col">
      ${p.figs.map(figure).join('')}
      <h2>Results</h2>${tiles(p.tiles)}${rest.length ? pts(rest) : ''}
      ${p.also ? `<div class="also"><h2>Also</h2><p><b>${esc(p.also.title)}.</b> ${esc(p.also.summary)}</p></div>` : ''}
    </div></div>`;
  },
  duo: p => `<h1>${esc(p.title)}</h1><p class="sum">${esc(p.sum)}</p>
    <div class="duo">${[p.a, p.b].map((c, i) => `<div><h3>${i + 1}. ${esc(c.title)}</h3>${blk('Problem', `<p>${esc(c.why)}</p>`)}${blk('Solution', `<p>${esc(c.what)}</p>`)}${blk('Approach', pts(c.how))}</div>`).join('')}</div>
    <div class="band"><div>${p.figs.map(figure).join('')}</div><div><h2>Results</h2>${tiles(p.tiles)}${pts(p.results)}</div></div>`,
  trio: p => `<h1>${esc(p.title)}</h1><p class="sum">${esc(p.sum)}</p>
    <div class="trio">${p.cs.map((c, i) => `<div><h3>${i + 1}. ${esc(c.title)}</h3>${blk('Why', `<p>${esc(c.why)}</p>`)}${blk('Approach', pts(c.how))}${blk('Results', pts(c.results))}</div>`).join('')}</div>
    <div class="band3">${p.figs.map(f => `<figure style="margin:0">${fi({ ...f, h: 118 })}<figcaption>${esc(f.cap)}</figcaption></figure>`).join('')}</div>
    <div style="margin-top:10px">${tiles(p.tiles)}</div>`,
  more: p => `<h1>${esc(p.title)}</h1><p class="sum">${esc(p.sum)}</p>
    <div class="mh"><h2>Project</h2><h2>What I did</h2><h2>Tools</h2><h2>Result</h2></div>
    <div>${p.rows.map(r => { return `<div class="mr"><h3>${esc(r.title)}</h3><p>${esc(r.summary)}</p>${tags(r.stack)}<div class="res">${r.result ? esc(r.result) : ''}</div></div>`; }).join('')}</div>`,
};

const first = 3;   // cover, profile, then the project pages
const toc = PAGES.map((p, i) => `<div><span>${esc(title(p))} <em>${esc(p.group)}</em></span><span>${String(first + i).padStart(2, '0')}</span></div>`).join('');
const month = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const cover = `<section class="page cover"><div class="cv-l"><div class="cv-k">Engineering portfolio / ${month}</div>
  <h1>${esc(d.site.name).replace(' ', '<br>')}</h1><p class="cv-t">${esc(d.site.description)}</p>
  <div class="cv-c"><div><span>Email</span><br>${d.site.email}</div><div><span>Web</span><br>akkhilmorkonda.com</div><div><span>LinkedIn</span><br>${d.site.linkedin.replace('https://', '')}</div><div><span>Education</span><br>Georgia Tech, B.S. BME, May 2027</div></div></div>
  <div class="cv-r">
    <div><em>WHOOP</em><b>$1.8M</b><span>saved by an on-device battery capacitor screen shipped to production</span></div>
    <div><em>Avanos Medical</em><b>$40M</b><span>of inventory covered by a CAPA I wrote and ran</span></div>
    <div><em>Avanos Medical</em><b>1000+</b><span>hours of manual validation automated with 6-axis robot software</span></div>
    <div><em>Georgia Tech</em><b>${d.education.gpa}</b><span>GPA, ${d.education.degree}, ${d.education.minor}</span></div>
  </div></section>`;
const profile = `<section class="page">${head({ kick: ['Profile'] })}<div class="body"><h1>Profile</h1><div class="pro"><div>
  <p class="lead">${esc(SUMMARY)}</p>
  <h2>Experience</h2><div class="tbl">${d.experience.map(e => `<div class="tr"><div><b>${esc(e.company)}</b><i>${esc(e.dates)}</i></div><div><p><b style="display:inline;color:#141416">${esc(e.role)}.</b> ${esc(e.summary)}</p></div></div>`).join('')}</div>
  <h2>Education and research</h2><div class="tbl">
    <div class="tr"><div><b>${esc(d.education.school)}</b><i>${esc(d.education.dates)}</i></div><div><p><b style="display:inline;color:#141416">${esc(d.education.degree)}, ${esc(d.education.minor)}. GPA ${d.education.gpa}.</b> Undergraduate Teaching Assistant, ${esc(d.education.ta.course)}, for 100+ students.</p></div></div>
    ${d.research.map(r => `<div class="tr"><div><b>${esc(r.lab)}</b><i>${esc(r.dates)}</i></div><div><p><b style="display:inline;color:#141416">${esc(r.role)}.</b> ${esc(r.text)}</p></div></div>`).join('')}
  </div></div><div>
  <h2>Contents</h2><div class="toc">${toc}</div>
  <h2>Skills</h2><div class="sk">${SKILLS.map(([k, v]) => `<div><b>${k}</b><span>${v}</span></div>`).join('')}</div>
  </div></div></div>${foot(2)}</section>`;
const pages = PAGES.map((p, i) => `<section class="page">${head(p)}<div class="body">${render[p.kind](p)}</div>${foot(first + i)}</section>`).join('');
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${esc(d.site.name)}, Engineering Portfolio</title><style>${css}</style></head><body>${cover}${profile}${pages}</body></html>`;
if (/[\u2014\u2013]/.test(html)) throw new Error('Em or en dash in the portfolio text.');

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pdf-')), f = path.join(tmp, 'portfolio.html');
fs.writeFileSync(f, html); fs.mkdirSync(path.dirname(out), { recursive: true });
execFileSync(browser, ['--headless', '--disable-gpu', '--no-sandbox', '--allow-file-access-from-files', '--no-pdf-header-footer', '--virtual-time-budget=4000', `--user-data-dir=${path.join(tmp, 'p')}`, `--print-to-pdf=${out}`, pathToFileURL(f).href], { stdio: 'ignore' });
if (process.env.KEEP_HTML) fs.copyFileSync(f, process.env.KEEP_HTML);
console.log(`${out}: ${2 + PAGES.length} pages`);
