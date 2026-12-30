// Runs a command in one of the two browser places: node queue.mjs <command...>
import { spawn } from 'node:child_process'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const free = d => { try { fs.mkdirSync(d); fs.writeFileSync(path.join(d, 'pid'), String(process.pid)); return true; } catch { return false; } }; let lock; while (!(lock = ['a'].map(n => path.join(os.tmpdir(), 'uomega-shot-' + n)).find(free))) await new Promise(r => setTimeout(r, 200));
spawn(process.execPath, process.argv.slice(2), { stdio: 'inherit' }).on('close', c => { fs.rmSync(lock, { recursive: true, force: true }); process.exit(c); });
