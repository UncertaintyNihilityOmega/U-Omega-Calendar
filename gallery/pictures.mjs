// Makes gallery/pictures.js: the painted pictures as text. A page opened by double-click may not give picture files to the graphics card, text it may.
// node gallery/pictures.mjs   (again after a picture in app/ has changed; the file stays on this computer)
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), names = ['leaves.webp', 'cherry.webp', 'cherry-soft.webp', 'cherry-night.webp'];
fs.writeFileSync(path.join(here, 'pictures.js'), 'window.UO_pictures = {\n' + names.map(n => `  '${n}': 'data:image/webp;base64,${fs.readFileSync(path.join(here, '../app', n)).toString('base64')}'`).join(',\n') + '\n};\n'); console.log('gallery/pictures.js', names.join());
