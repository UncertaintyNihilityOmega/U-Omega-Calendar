// The week's page: a small block editor in the style of Notion.
// A page is a flat list of blocks { id, type, html, depth, checked, open, color }. A toggle owns the deeper blocks after it.
(function (G) {
  'use strict';
  const TYPES = [
    ['p', 'Text', 'Plain writing'], ['todo', 'To-do', 'A box to tick'], ['ul', 'Bullet list', 'Type - and a space'], ['ol', 'Number list', 'Type 1. and a space'],
    ['h1', 'Heading 1', 'Type # and a space'], ['h2', 'Heading 2', 'Type ## and a space'], ['h3', 'Heading 3', 'Type ### and a space'],
    ['toggle', 'Toggle', 'Type > and a space'], ['quote', 'Quote', 'Type " and a space'], ['hr', 'Divider', 'Type ---'],
  ];
  const COLORS = { none: '#e6eeff', gold: '#ffd75e', rose: '#ff9db0', coral: '#ffb08a', mint: '#8fe3b4', sky: '#8cc8ff', violet: '#c9b0ff' };
  const LISTS = ['todo', 'ul', 'ol', 'toggle'], uid = () => Math.random().toString(36).slice(2, 10);
  const el = (tag, cls, props = {}) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k in props) k.includes('-') ? e.setAttribute(k, props[k]) : e[k] = props[k]; return e; };
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

  // Only bold, italic, underline, strike, colour and line breaks survive; everything else becomes plain text.
  const hexOf = c => { const m = c.match(/\d+/g); return c[0] === '#' ? c.toLowerCase() : m ? '#' + m.slice(0, 3).map(n => (+n).toString(16).padStart(2, '0')).join('') : ''; };
  function clean(node) {
    let out = '';
    node.childNodes.forEach(n => {
      if (n.nodeType === 3) { out += esc(n.data.replace(/\u200b/g, '')); return; } if (n.nodeType !== 1) return;
      const t = { B: 'b', STRONG: 'b', I: 'i', EM: 'i', U: 'u', S: 's', STRIKE: 's', DEL: 's' }[n.tagName], inner = clean(n);
      if (n.tagName === 'BR') { out += '<br>'; return; } if (/^(SCRIPT|STYLE)$/.test(n.tagName)) return;
      const c = n.dataset?.c || (n.tagName === 'FONT' && Object.keys(COLORS).find(k => COLORS[k] === hexOf(n.color || '')));
      if (!inner) return; out += t ? `<${t}>${inner}</${t}>` : COLORS[c] ? `<span data-c="${c}">${inner}</span>` : inner;
    });
    return out;
  }
  const cleanHtml = h => clean(new DOMParser().parseFromString(`<body>${h}</body>`, 'text/html').body);
  const cleanBlock = b => ({ id: String(b.id || uid()), type: TYPES.some(t => t[0] === b.type) ? b.type : 'p', html: cleanHtml(String(b.html || '')), depth: Math.max(0, Math.min(6, b.depth | 0)), ...(b.checked ? { checked: true } : {}), ...(b.open === false ? { open: false } : {}), ...(COLORS[b.color] && b.color !== 'none' ? { color: b.color } : {}) });

  // ---------- caret, counted in characters (a line break counts as one) ----------
  const size = n => n.nodeType === 3 ? n.length : n.nodeName === 'BR' ? 1 : [...n.childNodes].reduce((m, c) => m + size(c), 0);
  function offsetOf(root, node, off) { let n = 0, done = false; (function walk(x) { if (done) return; if (x === node) { n += x.nodeType === 3 ? off : [...x.childNodes].slice(0, off).reduce((m, c) => m + size(c), 0); done = true; return; } if (x.nodeType === 3 || x.nodeName === 'BR') n += size(x); else x.childNodes.forEach(walk); })(root); return n; }
  function selection(root) { const s = getSelection(); if (!s.rangeCount || !root.contains(s.anchorNode) || !root.contains(s.focusNode)) return null; const r = s.getRangeAt(0); return [offsetOf(root, r.startContainer, r.startOffset), offsetOf(root, r.endContainer, r.endOffset)]; }
  function point(root, off) { let hit = null; (function walk(x) { if (hit) return; for (let i = 0; i < x.childNodes.length && !hit; i++) { const c = x.childNodes[i], l = size(c); if (off <= l && c.nodeType === 3) hit = [c, off]; else if (off < l || (off === l && c.nodeType === 1 && c.nodeName !== 'BR')) c.nodeName === 'BR' ? hit = [x, i] : walk(c); else off -= l; } })(root); return hit || [root, root.childNodes.length]; }
  function select(root, a, b = a) { root.focus({ preventScroll: true }); const r = document.createRange(); r.setStart(...point(root, a)); r.setEnd(...point(root, b)); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }

  // ---------- popup menu shared by "/" and the block handle ----------
  let menu = null; const closeMenu = () => { if (menu) { menu.box.remove(); menu = null; } };
  function openMenu(rect, items, onPick, label) {
    closeMenu(); const box = el('div', 'menu', { role: 'listbox', 'aria-label': label }); menu = { box, items, at: 0, onPick };
    items.forEach((it, i) => { const b = el('button', 'menu-item', { type: 'button', 'data-i': i }); b.append(el('span', '', { textContent: it[1] })); if (it[2]) b.append(el('small', '', { textContent: it[2] })); b.onpointerdown = e => e.preventDefault(); b.onclick = () => { const p = menu; closeMenu(); p.onPick(it[0]); }; box.append(b); });
    document.body.append(box); const h = box.offsetHeight, w = box.offsetWidth; box.style.left = Math.max(8, Math.min(innerWidth - w - 8, rect.left)) + 'px'; box.style.top = (rect.bottom + h + 12 > innerHeight ? Math.max(8, rect.top - h - 6) : rect.bottom + 6) + 'px'; mark(0);
  }
  const mark = i => { menu.at = (i + menu.items.length) % menu.items.length; [...menu.box.children].forEach((c, k) => { c.classList.toggle('on', k === menu.at); if (k === menu.at) c.scrollIntoView({ block: 'nearest' }); }); };
  // an open menu gets the keys first, wherever the caret is, so Escape closes the menu and not the page
  addEventListener('keydown', e => {
    if (!menu || e.isComposing) return; const k = e.key, eat = () => { e.preventDefault(); e.stopImmediatePropagation(); };
    if (k === 'ArrowDown' || k === 'ArrowUp') { eat(); mark(menu.at + (k === 'ArrowDown' ? 1 : -1)); } else if (k === 'Enter' || k === 'Tab') { eat(); menu.box.children[menu.at].click(); } else if (k === 'Escape') { eat(); closeMenu(); }
  }, true);
  document.addEventListener('pointerdown', e => { if (menu && !menu.box.contains(e.target)) closeMenu(); }, true);

  class Editor {
    constructor(root, blocks, onChange) { this.root = root; this.onChange = onChange; this.blocks = (blocks || []).map(cleanBlock); if (!this.blocks.length) this.blocks = [this.make()]; this.last = this.blocks[0].id; this.undo = []; this.redo = []; this.typed = 0; this.render(); }
    make(o = {}) { return { id: uid(), type: 'p', html: '', depth: 0, ...o }; }
    get empty() { return this.blocks.every(b => b.type !== 'hr' && !b.html); }
    value() { return this.empty && this.blocks.every(b => b.type === 'p') ? [] : this.blocks.map(b => ({ ...b })); }
    index(id) { return this.blocks.findIndex(b => b.id === id); }
    text(id) { return this.root.querySelector(`[data-id="${id}"] .txt`); }
    end(i) { let j = i + 1; while (j < this.blocks.length && this.blocks[j].depth > this.blocks[i].depth) j++; return j; } // first block after i and its children
    hidden() { const h = new Set(); this.blocks.forEach((b, i) => { if (b.type === 'toggle' && b.open === false) for (let j = i + 1; j < this.end(i); j++) h.add(j); }); return h; }
    snap(kind) { const now = Date.now(); if (kind === 'type' && now - this.typed < 900) { this.typed = now; return; } this.typed = kind === 'type' ? now : 0; const a = document.activeElement?.closest?.('.blk'); this.undo.push(JSON.stringify([this.blocks, a?.dataset.id, a && selection(a.querySelector('.txt') || a)?.[0]])); if (this.undo.length > 200) this.undo.shift(); this.redo = []; }
    travel(from, to) { if (!from.length) return; to.push(JSON.stringify([this.blocks, this.last, 0])); const [b, id, off] = JSON.parse(from.pop()); this.blocks = b; this.typed = 0; this.render(id, off || 0); this.onChange(); }
    commit(id, off, off2) { this.render(id, off, off2); this.onChange(); }

    render(id, off = 0, off2 = off) {
      const hide = this.hidden(), nums = []; this.root.replaceChildren();
      this.blocks.forEach((b, i) => {
        nums.length = b.depth + 1; nums[b.depth] = b.type === 'ol' ? (nums[b.depth] || 0) + 1 : 0; if (hide.has(i)) return;
        const row = el('div', 'blk', { 'data-id': b.id, 'data-type': b.type }); row.style.setProperty('--d', b.depth); if (b.color) row.dataset.c = b.color; if (b.checked) row.classList.add('checked');
        const grip = el('button', 'grip', { type: 'button', 'aria-label': 'Block options', textContent: '⋮⋮', tabIndex: -1 }); grip.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); this.blockMenu(b.id, grip); } }; grip.title = 'Drag to move, click for options'; grip.onpointerdown = e => this.drag(e, b.id, grip); row.append(grip);
        if (b.type === 'hr') { row.append(el('hr')); this.root.append(row); return; }
        if (b.type === 'todo') { const c = el('button', 'mk box', { type: 'button', role: 'checkbox', 'aria-checked': !!b.checked, 'aria-label': 'Done' }); c.onclick = () => { this.snap(); b.checked = !b.checked; this.commit(); }; row.append(c); }
        if (b.type === 'ul') row.append(el('span', 'mk dot', { 'aria-hidden': 'true' })); if (b.type === 'ol') row.append(el('span', 'mk num', { textContent: nums[b.depth] + '.' }));
        if (b.type === 'toggle') { const t = el('button', 'mk tri', { type: 'button', 'aria-expanded': b.open !== false, 'aria-label': 'Show or hide what is inside' }); t.onclick = () => { this.snap(); if (b.open === false) delete b.open; else b.open = false; this.commit(); }; row.append(t); }
        const tx = el('div', 'txt', { contentEditable: 'true', spellcheck: true, role: 'textbox', 'aria-label': TYPES.find(t => t[0] === b.type)[1] }); tx.innerHTML = b.html;
        tx.dataset.ph = { h1: 'Heading 1', h2: 'Heading 2', h3: 'Heading 3', todo: 'To-do', toggle: 'Toggle', ul: 'List', ol: 'List', quote: 'Quote' }[b.type] || (i === 0 && this.blocks.length === 1 ? 'Plan your week, or type / for lists, to-dos and headings' : 'Type / for more'); tx.classList.toggle('nil', !b.html);
        tx.onfocus = () => { this.last = b.id; }; tx.oninput = e => this.input(b, tx, e); tx.onkeydown = e => this.key(b, tx, e); tx.onpaste = e => this.paste(b, tx, e);
        tx.addEventListener('beforeinput', e => { if (/^history/.test(e.inputType)) { e.preventDefault(); e.inputType === 'historyUndo' ? this.travel(this.undo, this.redo) : this.travel(this.redo, this.undo); } else this.snap('type'); });
        tx.ondrop = e => e.preventDefault(); row.append(tx); this.root.append(row);
      });
      if (id) { const t = this.text(id); if (t) { select(t, off, off2); t.scrollIntoView({ block: 'nearest' }); } }
    }

    input(b, tx, e) {
      b.html = clean(tx).replace(/^<br>$/, ''); if (!b.html && tx.childNodes.length) tx.replaceChildren(); tx.classList.toggle('nil', !b.html);
      const at = selection(tx)?.[0] ?? 0, before = tx.textContent.replace(/\u00a0/g, ' ').slice(0, at);
      const m = e.inputType !== 'deleteContentBackward' && b.type === 'p' && before.match(/^(#{1,3}|-|\*|\d+[.)]|\[ ?\]|>|") $/);
      if (m) { const k = m[1], type = k[0] === '#' ? 'h' + k.length : k === '-' || k === '*' ? 'ul' : /\d/.test(k) ? 'ol' : k[0] === '[' ? 'todo' : k === '>' ? 'toggle' : 'quote'; b.html = this.cut(tx, at, Infinity); b.type = type; closeMenu(); return this.commit(b.id, 0); }
      if (b.type === 'p' && tx.textContent === '---') { b.type = 'hr'; b.html = ''; const n = this.make({ depth: b.depth }); this.blocks.splice(this.index(b.id) + 1, 0, n); return this.commit(n.id); }
      const s = before.match(/(?:^|\s)\/([\w-]*)$/);
      if (s) { const q = s[1].toLowerCase(), hits = TYPES.filter(t => t[1].toLowerCase().replace(' ', '').includes(q)); if (hits.length) { const r = getSelection().getRangeAt(0).getClientRects()[0] || tx.getBoundingClientRect(); openMenu(r, hits, type => { this.snap(); b.html = this.cut(tx, 0, at - q.length - 1) + this.cut(tx, at, Infinity); this.turn(b, type, at - q.length - 1); }, 'Block types'); } else closeMenu(); } else closeMenu();
      this.onChange();
    }
    cut(tx, a, z) { const r = document.createRange(); r.setStart(...point(tx, a)); if (z === Infinity) r.setEnd(tx, tx.childNodes.length); else r.setEnd(...point(tx, z)); const d = el('div'); d.append(r.cloneContents()); return clean(d); }
    turn(b, type, off = 0) { b.type = type; if (type !== 'todo') delete b.checked; if (type !== 'toggle') delete b.open; if (type === 'hr') { b.html = ''; const n = this.make({ depth: b.depth }); this.blocks.splice(this.index(b.id) + 1, 0, n); return this.commit(n.id); } this.commit(b.id, off); }

    key(b, tx, e) {
      if (e.isComposing) return; const mod = e.ctrlKey || e.metaKey, k = e.key;
      if (mod && k.toLowerCase() === 'z') { e.preventDefault(); return e.shiftKey ? this.travel(this.redo, this.undo) : this.travel(this.undo, this.redo); }
      if (mod && k.toLowerCase() === 'y') { e.preventDefault(); return this.travel(this.redo, this.undo); }
      if (mod && 'biu'.includes(k.toLowerCase())) { e.preventDefault(); return this.format({ b: 'bold', i: 'italic', u: 'underline' }[k.toLowerCase()]); }
      const sel = selection(tx); if (!sel) return; const [a, z] = sel, len = size(tx), i = this.index(b.id);
      if (k === 'Tab') { e.preventDefault(); this.snap(); const stop = this.end(i), d = e.shiftKey ? -1 : 1; if (d > 0 && (i === 0 || b.depth > this.blocks[i - 1].depth || b.depth >= 6)) return; if (d < 0 && !b.depth) return; for (let j = i; j < stop; j++) this.blocks[j].depth += d; return this.commit(b.id, a, z); }
      if (k === 'Enter' && !e.shiftKey) {
        e.preventDefault(); this.snap(); if (mod && b.type === 'todo') { b.checked = !b.checked; return this.commit(b.id, a); }
        if (!len && LISTS.includes(b.type)) { if (b.depth) b.depth--; else b.type = 'p'; delete b.checked; return this.commit(b.id); }
        const rest = this.cut(tx, z, Infinity), inside = b.type === 'toggle' && b.open !== false; b.html = this.cut(tx, 0, a);
        const n = this.make({ html: rest, type: inside ? 'p' : LISTS.includes(b.type) ? b.type : 'p', depth: b.depth + (inside ? 1 : 0) });
        this.blocks.splice(b.type === 'toggle' && !inside ? this.end(i) : i + 1, 0, n); return this.commit(n.id);
      }
      if (k === 'Backspace' && a === 0 && z === 0) {
        e.preventDefault(); if (b.type !== 'p') { this.snap(); return this.turn(b, 'p'); } if (b.depth) { this.snap(); b.depth--; return this.commit(b.id); } if (!i) return;
        this.snap(); const hide = this.hidden(); let j = i - 1; while (hide.has(j)) j--; const p = this.blocks[j]; if (p.type === 'hr') { this.blocks.splice(j, 1); return this.commit(b.id); }
        const at = size(this.text(p.id)); p.html += b.html; this.blocks.splice(i, 1); return this.commit(p.id, at);
      }
      if (k === 'Delete' && a === len && z === len) { const n = this.blocks[i + 1]; if (!n || this.hidden().has(i + 1)) return; e.preventDefault(); this.snap(); b.html += n.html; this.blocks.splice(i + 1, 1); return this.commit(b.id, a); }
      if (/^Arrow/.test(k) && !e.shiftKey && !mod && a === z) {
        const all = [...this.root.querySelectorAll('.txt')], me = all.indexOf(tx), r = getSelection().getRangeAt(0).getClientRects()[0], box = tx.getBoundingClientRect(), lh = parseFloat(getComputedStyle(tx).lineHeight) || 24;
        const top = !r || r.top - box.top < lh * .8, bot = !r || box.bottom - r.bottom < lh * .8;
        if (all[me - 1] && ((k === 'ArrowUp' && top) || (k === 'ArrowLeft' && !a))) { e.preventDefault(); const t = all[me - 1]; select(t, k === 'ArrowUp' ? Math.min(a, size(t)) : size(t)); }
        if (all[me + 1] && ((k === 'ArrowDown' && bot) || (k === 'ArrowRight' && a === len))) { e.preventDefault(); const t = all[me + 1]; select(t, k === 'ArrowDown' ? Math.min(a, size(t)) : 0); }
      }
    }
    paste(b, tx, e) {
      e.preventDefault(); const lines = e.clipboardData.getData('text/plain').replace(/\r/g, '').split('\n'); while (lines.length > 1 && !lines.at(-1).trim()) lines.pop(); this.snap();
      const [a, z] = selection(tx) || [0, 0], head = this.cut(tx, 0, a), tail = this.cut(tx, z, Infinity); let i = this.index(b.id), last = b; b.html = head + esc(lines[0]);
      lines.slice(1).forEach(l => { const m = l.match(/^(\s*)(?:([-*•])\s+(?:\[([ xX])\]\s+)?|(\d+)[.)]\s+|(#{1,3})\s+)?(.*)$/), type = m[3] ? 'todo' : m[2] ? 'ul' : m[4] ? 'ol' : m[5] ? 'h' + m[5].length : LISTS.includes(b.type) && b.type !== 'toggle' ? b.type : 'p'; last = this.make({ type, html: esc(m[6]), depth: b.depth }); if (/x/i.test(m[3] || '')) last.checked = true; this.blocks.splice(++i, 0, last); });
      const d = el('div'); d.innerHTML = last.html; const at = size(d); last.html += tail; this.commit(last.id, at);
    }

    // ---------- toolbar ----------
    current() { return this.blocks[this.index(this.last)] || this.blocks.at(-1); }
    setType(type) { const b = this.current(), off = selection(this.text(b.id) || this.root)?.[0] || 0; this.snap(); if (b.type === 'hr') { const n = this.make({ type }); this.blocks.push(n); return this.commit(n.id); } this.turn(b, b.type === type ? 'p' : type, off); }
    format(cmd, value) { const b = this.current(), tx = this.text(b.id), s = tx && selection(tx); if (!s) { tx?.focus(); return; } this.snap(); document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, value); b.html = clean(tx); this.commit(b.id, ...s); }
    color(name) { const b = this.current(), tx = this.text(b.id), s = tx && selection(tx); if (s && s[0] !== s[1]) return this.format('foreColor', COLORS[name]); this.snap(); if (name === 'none') delete b.color; else b.color = name; this.commit(tx ? b.id : null, s?.[0] || 0); } // nothing selected: the whole line
    // Hold the handle and move: a gold line shows where the block will land. Moving sideways changes how deep it sits.
    drag(e, id, grip) {
      if (e.button) return; e.preventDefault(); closeMenu(); const pid = e.pointerId, x0 = e.clientX, y0 = e.clientY, page = this.root.closest('.page'), i = this.index(id), b = this.blocks[i], n = this.end(i) - i, line = el('div', 'drop'), own = new Set(this.blocks.slice(i, i + n).map(q => q.id));
      let on = false, spot = null, y = y0, x = x0, timer = 0; grip.setPointerCapture?.(pid);
      const aim = () => {
        const rows = [...this.root.querySelectorAll('.blk')].filter(r => !own.has(r.dataset.id)), top = this.root.getBoundingClientRect(); let k = rows.findIndex(r => { const q = r.getBoundingClientRect(); return y < q.top + q.height / 2; }); if (k < 0) k = rows.length;
        const prev = rows[k - 1] && this.blocks[this.index(rows[k - 1].dataset.id)], next = rows[k] && this.blocks[this.index(rows[k].dataset.id)], shut = prev?.type === 'toggle' && prev.open === false, step = parseFloat(getComputedStyle(this.root).fontSize) * 1.7;
        const max = prev ? Math.min(6, prev.depth + (shut || prev.type === 'hr' ? 0 : 1)) : 0, min = Math.min(max, next ? next.depth : 0), depth = Math.max(min, Math.min(max, b.depth + Math.round((x - x0) / step)));
        spot = { before: next?.id || null, after: prev?.id || null, depth }; const edge = rows[k] ? rows[k].getBoundingClientRect().top : rows[k - 1] ? rows[k - 1].getBoundingClientRect().bottom : top.top; line.style.cssText = `top:${edge - top.top - 1.5}px;left:${depth * step}px;right:0`;
      };
      const move = ev => { if (ev.pointerId !== pid) return; x = ev.clientX; y = ev.clientY; if (!on && Math.hypot(x - x0, y - y0) > 4) { on = true; document.body.classList.add('dragging'); this.root.querySelectorAll('.blk').forEach(r => { if (own.has(r.dataset.id)) r.classList.add('lift'); }); this.root.append(line); timer = setInterval(() => { const p = page.getBoundingClientRect(), up = p.top + 46 - y, down = y - p.bottom + 46, v = up > 0 ? -up : down > 0 ? down : 0; if (v) { page.scrollTop += Math.max(-14, Math.min(14, v * .3)); aim(); } }, 16); } if (on) aim(); };
      const stop = (drop, ev) => {
        removeEventListener('pointermove', move, true); removeEventListener('pointerup', up, true); removeEventListener('pointercancel', cancel, true); removeEventListener('keydown', esc, true); clearInterval(timer); line.remove(); document.body.classList.remove('dragging'); this.root.querySelectorAll('.lift').forEach(r => r.classList.remove('lift'));
        if (!on) { if (drop) this.blockMenu(id, grip); return; } if (!drop || !spot) return;
        const part = this.blocks.slice(i, i + n), rest = this.blocks.filter(q => !own.has(q.id)); let at = spot.before ? rest.findIndex(q => q.id === spot.before) : rest.length; if (at === i && spot.depth === b.depth) return;
        this.snap(); const d = spot.depth - b.depth; part.forEach(q => { q.depth = Math.min(6, q.depth + d); }); rest.splice(at, 0, ...part); this.blocks = rest; this.commit(b.type === 'hr' ? null : id, 0);
      };
      const up = ev => { if (ev.pointerId === pid) stop(true); }, cancel = ev => { if (ev.pointerId === pid) stop(false); }, esc = ev => { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); stop(false); } };
      addEventListener('pointermove', move, true); addEventListener('pointerup', up, true); addEventListener('pointercancel', cancel, true); addEventListener('keydown', esc, true);
    }
    blockMenu(id, at) {
      const b = this.blocks[this.index(id)];
      openMenu(at.getBoundingClientRect(), [['up', 'Move up'], ['down', 'Move down'], ['copy', 'Duplicate'], ['del', 'Delete'], ...TYPES.filter(t => t[0] !== b.type && t[0] !== 'hr').map(t => [t[0], 'Turn into ' + t[1].toLowerCase()])], what => {
        this.snap(); const i = this.index(id), n = this.end(i) - i, part = this.blocks.slice(i, i + n);
        if (what === 'del') { this.blocks.splice(i, n); if (!this.blocks.length) this.blocks = [this.make()]; return this.commit(this.blocks[Math.max(0, i - 1)].id); }
        if (what === 'copy') { this.blocks.splice(i + n, 0, ...part.map(p => ({ ...p, id: uid() }))); return this.commit(); }
        if (what === 'up') { let j = i - 1; while (j > 0 && this.blocks[j].depth > b.depth) j--; if (j < 0) return; this.blocks.splice(i, n); this.blocks.splice(j, 0, ...part); return this.commit(id); }
        if (what === 'down') { if (i + n >= this.blocks.length) return; const m = this.end(i + n) - (i + n); this.blocks.splice(i, n); this.blocks.splice(i + m, 0, ...part); return this.commit(id); }
        this.turn(b, what);
      }, 'Block options');
    }
    update(blocks) { // the sync changed this week: show it, and leave the caret where it was
      const next = (blocks || []).map(cleanBlock); if (JSON.stringify(next) === JSON.stringify(this.value())) return; const a = document.activeElement?.closest?.('.blk'), id = a && this.root.contains(a) ? a.dataset.id : null, off = id && selection(a.querySelector('.txt') || a)?.[0];
      this.blocks = next.length ? next : [this.make()]; this.undo = []; this.redo = []; this.typed = 0; this.render(id && this.index(id) >= 0 ? id : undefined, off || 0);
    }
    focusEnd() { const b = this.blocks.at(-1); if (b.type === 'hr' || b.html) { this.snap(); const n = this.make(); this.blocks.push(n); this.commit(n.id); } else select(this.text(b.id) || this.root, 0); }
  }
  G.UO_Editor = Editor; G.UO_COLORS = COLORS; G.UO_closeMenu = closeMenu;
})(window);
