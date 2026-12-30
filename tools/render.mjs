// Prints the calendar and the font sheet to PDF with headless Chrome or Edge.
// node tools/render.mjs [year] [fontId]      -> Inspiration/u-omega-calendar.pdf
// node tools/render.mjs fonts                -> fonts/font-sheet.pdf
// add --png <file> for a picture instead
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { fileURLToPath, pathToFileURL } from 'node:url'; import { spawnSync } from 'node:child_process';
const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'), args = process.argv.slice(2);
const pi = args.indexOf('--png'), png = pi >= 0 ? path.resolve(args.splice(pi, 2)[1]) : null, sheet = args[0] === 'fonts';
const year = +(args[0] || 2027), font = +(args[1] || 2), demo = args[2] === 'demo';
const exe = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(p => fs.existsSync(p));
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'uomega-'));
const out = png || path.join(ROOT, sheet ? 'fonts/font-sheet.pdf' : 'Inspiration/u-omega-calendar.pdf'); fs.mkdirSync(path.dirname(out), { recursive: true });
const url = pathToFileURL(path.join(ROOT, 'tools/print.html')).href + `?sheet=${sheet ? 1 : 0}&year=${year}&font=${font}&demo=${demo ? 1 : 0}`;
const r = spawnSync(exe, ['--headless=new', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--hide-scrollbars', `--user-data-dir=${tmp}`, '--virtual-time-budget=60000', '--timeout=90000',
  ...(png ? ['--window-size=1684,' + (sheet ? 2382 : 1191), `--screenshot=${out}`] : ['--no-pdf-header-footer', `--print-to-pdf=${out}`]), url], { encoding: 'utf8', timeout: 170000 });
fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
const m = (r.stderr || '').split('\n').find(l => /written/.test(l)); if (!m) { console.error(r.stderr); process.exit(1); } console.log(m.trim());
