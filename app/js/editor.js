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
  const dom = html => { const d = el('div'); d.innerHTML = html; return d; }, caretBox = (node, off) => { const r = document.createRange(); r.setStart(node, off); return r.getClientRects()[0] || (node.nodeType === 1 ? node : node.parentNode).getBoundingClientRect(); };
  const plain = html => { const d = dom(html); d.querySelectorAll('br').forEach(b => b.replaceWith('\n')); return d.textContent; }; let clip = null; // clip: what was copied last here, with its formatting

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
    constructor(root, blocks, onChange) { this.root = root; this.onChange = onChange; this.blocks = (blocks || []).map(cleanBlock); if (!this.blocks.length) this.blocks = [this.make()]; this.last = this.blocks[0].id; this.undo = []; this.redo = []; this.typed = 0; this.many = null; this.across(); this.render(); }
    make(o = {}) { return { id: uid(), type: 'p', html: '', depth: 0, ...o }; }
    get empty() { return this.blocks.every(b => b.type !== 'hr' && !b.html); }
    value() { return this.empty && this.blocks.every(b => b.type === 'p') ? [] : this.blocks.map(b => ({ ...b })); }
    index(id) { return this.blocks.findIndex(b => b.id === id); }
    text(id) { return this.root.querySelector(`[data-id="${id}"] .txt`); }
    end(i) { let j = i + 1; while (j < this.blocks.length && this.blocks[j].depth > this.blocks[i].depth) j++; return j; } // first block after i and its children
    hidden() { const h = new Set(); this.blocks.forEach((b, i) => { if (b.type === 'toggle' && b.open === false) for (let j = i + 1; j < this.end(i); j++) h.add(j); }); return h; }
    snap(kind) { const now = Date.now(); if (kind === 'type' && now - this.typed < 900) { this.typed = now; return; } this.typed = kind === 'type' ? now : 0; const a = !this.many && document.activeElement?.closest?.('.blk'), at = this.many ? this.many.from : a ? [a.dataset.id, selection(a.querySelector('.txt') || a)?.[0]] : []; this.undo.push(JSON.stringify([this.blocks, ...at])); if (this.undo.length > 200) this.undo.shift(); this.redo = []; }
    travel(from, to) { if (!from.length) return; to.push(JSON.stringify([this.blocks, this.last, 0])); const [b, id, off] = JSON.parse(from.pop()); this.blocks = b; this.typed = 0; this.render(id, off || 0); this.onChange(); }
    commit(id, off, off2) { this.render(id, off, off2); this.onChange(); }

    render(id, off = 0, off2 = off) {
      this.leave(); const hide = this.hidden(), nums = []; this.root.replaceChildren();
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
        tx.onfocus = () => { this.last = b.id; }; tx.oninput = e => this.input(b, tx, e); tx.onkeydown = e => this.key(b, tx, e); tx.onpaste = e => { if (!this.many) this.paste(b, tx, e); };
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
      if (mod && k.toLowerCase() === 'a' && a === 0 && z === len && this.blocks.length > 1) { e.preventDefault(); return this.all(); } // the second Ctrl+A takes the whole page
      if (/^Arrow/.test(k) && e.shiftKey && !mod && this.reach(b, tx, k, len)) return e.preventDefault();
      if (k === 'Tab') { e.preventDefault(); this.snap(); const stop = this.end(i), d = e.shiftKey ? -1 : 1; if (d > 0 && (i === 0 || b.depth > this.blocks[i - 1].depth || b.depth >= 6)) return; if (d < 0 && !b.depth) return; for (let j = i; j < stop; j++) this.blocks[j].depth += d; return this.commit(b.id, a, z); }
      if (k === 'Enter' && !e.shiftKey) {
        e.preventDefault(); this.snap(); if (mod && b.type === 'todo') { b.checked = !b.checked; return this.commit(b.id, a); }
        if (!len && LISTS.includes(b.type)) { if (b.depth) b.depth--; else b.type = 'p'; delete b.checked; return this.commit(b.id); }
        return this.split(b, tx, a, z);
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
    split(b, tx, a, z) { // Enter
      const i = this.index(b.id), rest = this.cut(tx, z, Infinity), inside = b.type === 'toggle' && b.open !== false; b.html = this.cut(tx, 0, a);
      const n = this.make({ html: rest, type: inside ? 'p' : LISTS.includes(b.type) ? b.type : 'p', depth: b.depth + (inside ? 1 : 0) });
      this.blocks.splice(b.type === 'toggle' && !inside ? this.end(i) : i + 1, 0, n); this.commit(n.id);
    }
    paste(b, tx, e) {
      e.preventDefault(); const text = e.clipboardData.getData('text/plain').replace(/\r/g, ''), lines = text.split('\n'); while (lines.length > 1 && !lines.at(-1).trim()) lines.pop(); this.snap();
      const [a, z] = selection(tx) || [0, 0], head = this.cut(tx, 0, a), tail = this.cut(tx, z, Infinity), like = LISTS.includes(b.type) && b.type !== 'toggle' ? b.type : 'p';
      const list = clip?.text === text ? clip.blocks.map(x => ({ ...x })) : lines.map((l, n) => { if (!n) return { html: esc(l), depth: 0 }; const m = l.match(/^(\s*)(?:([-*•])\s+(?:\[([ xX])\]\s+)?|(\d+)[.)]\s+|(#{1,3})\s+)?(.*)$/); return { type: m[3] ? 'todo' : m[2] ? 'ul' : m[4] ? 'ol' : m[5] ? 'h' + m[5].length : like, html: esc(m[6]), depth: m[2] || m[4] ? m[1].replace(/\t/g, '  ').length >> 1 : 0, ...(/x/i.test(m[3] || '') ? { checked: true } : {}) }; });
      const base = list[0].depth, deep = b.depth; let i = this.index(b.id), last = b; b.html = head;
      if (list[0].type !== 'hr' || !head) { const f = list.shift(); b.html += f.html; if (f.type && f.type !== 'p' && b.type === 'p' && !head) { b.type = f.type; for (const p of ['checked', 'open', 'color']) if (f[p] !== undefined) b[p] = f[p]; } } // an empty line becomes what was copied
      for (const x of list) { last = this.make({ ...x, id: uid(), depth: Math.max(0, Math.min(6, last.depth + 1, deep + x.depth - base)) }); this.blocks.splice(++i, 0, last); }
      if (last.type === 'hr') { last = this.make({ depth: deep }); this.blocks.splice(++i, 0, last); } const at = size(dom(last.html)); last.html += tail; this.commit(last.id, at);
    }

    // ---------- toolbar ----------
    current() { return this.blocks[this.index(this.last)] || this.blocks.at(-1); }
    setType(type) { if (this.many) return this.typeAll(type); const b = this.current(), off = selection(this.text(b.id) || this.root)?.[0] || 0; this.snap(); if (b.type === 'hr') { const n = this.make({ type }); this.blocks.push(n); return this.commit(n.id); } this.turn(b, b.type === type ? 'p' : type, off); }
    format(cmd, value) { if (this.many) return this.formatAll(cmd, value); const b = this.current(), tx = this.text(b.id), s = tx && selection(tx); if (!s) { tx?.focus(); return; } this.snap(); document.execCommand('styleWithCSS', false, false); document.execCommand(cmd, false, value); b.html = clean(tx); this.commit(b.id, ...s); }
    color(name) { if (this.many) return this.formatAll('foreColor', COLORS[name], name === 'none'); const b = this.current(), tx = this.text(b.id), s = tx && selection(tx); if (s && s[0] !== s[1]) return this.format('foreColor', COLORS[name]); this.snap(); if (name === 'none') delete b.color; else b.color = name; this.commit(tx ? b.id : null, s?.[0] || 0); } // nothing selected: the whole line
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
    // ---------- a selection across several lines ----------
    // Every line is a small text field of its own, and browsers never select across two of them. So while several lines are selected the fields are
    // closed, this.many remembers the two ends as [line, characters], and the keys, the toolbar and the finger's bar work on everything between them.
    across() {
      const R = this.root; R.tabIndex = -1; R.addEventListener('keydown', e => { if (this.many) this.manyKey(e); }, true);
      R.addEventListener('copy', e => { if (!this.many) return; e.preventDefault(); clip = this.pack(); e.clipboardData.setData('text/plain', clip.text); }, true);
      R.addEventListener('paste', e => { if (!this.many) return; e.preventDefault(); e.stopPropagation(); const id = this.wipe(); this.paste(this.blocks[this.index(id)], this.text(id), e); }, true);
      R.addEventListener('pointerdown', e => { if (!e.target.closest('button,.knob,.mbar')) this.begin(e); });
      R.addEventListener('click', e => { if (this.quiet) { this.quiet = false; return; } if (!this.many || this.pulled || e.target.closest('.knob,.mbar,.mk,.grip')) return; const [id, off] = this.spot(e.clientX, e.clientY); this.leave(); const t = this.text(id); if (t) select(t, off); }); // a tap goes back to writing
      this.away = e => { if (!R.isConnected) return document.removeEventListener('pointerdown', this.away, true); if (!R.contains(e.target) && !e.target.closest?.('.tools,.nhead,.menu')) this.leave(); };
      R.addEventListener('dragstart', e => e.preventDefault()); this.follow = () => this.place(); // selected text is not dragged away: moving the mouse goes on selecting
    }
    begin(e) { // a press in the lines, or in the margin beside them
      if (e.button) return; const here = this.spot(e.clientX, e.clientY);
      if (e.shiftKey) { const from = this.many?.from || this.caret(); if (from && (this.many || from[0] !== here[0])) { e.preventDefault(); this.gather(from, here); this.quiet = true; return this.pull(e, 0, 0); } }
      if (e.pointerType !== 'mouse') return; this.leave(); this.pull(e, 0, 0, here); // a mouse that is dragged into another line
    }
    rows() { return [...this.root.querySelectorAll('.blk')]; }
    caret() { const a = document.activeElement?.closest?.('.txt'), s = getSelection(); return a && this.root.contains(a) && a.contains(s.anchorNode) ? [a.parentNode.dataset.id, offsetOf(a, s.anchorNode, s.anchorOffset)] : null; }
    spot(x, y) { // the place in the text nearest to a point of the screen
      const page = this.root.closest('.page')?.getBoundingClientRect(); if (page) y = Math.max(page.top + 2, Math.min(page.bottom - 2, y)); let row = null, far = Infinity; for (const r of this.rows()) { const q = r.getBoundingClientRect(), d = Math.max(q.top - y, y - q.bottom, 0); if (d < far) { far = d; row = r; } }
      const tx = row.querySelector('.txt'), id = row.dataset.id; if (!tx) return [id, 0]; const q = tx.getBoundingClientRect(), len = size(tx); if (far && y < q.top) return [id, 0]; if (far && y > q.bottom) return [id, len];
      const px = Math.max(q.left + 1, Math.min(q.right - 1, x)), py = Math.max(q.top + 2, Math.min(q.bottom - 2, y)), c = document.caretPositionFromPoint?.(px, py), r = c ? [c.offsetNode, c.offset] : (g => g && [g.startContainer, g.startOffset])(document.caretRangeFromPoint?.(px, py)); return r && tx.contains(r[0]) ? [id, Math.min(len, offsetOf(tx, ...r))] : [id, x > q.left + q.width / 2 ? len : 0];
    }
    get ends() { const [p, q] = [this.many.from, this.many.to].map(([id, o]) => [this.index(id), o]), [s, e] = p[0] < q[0] || (p[0] === q[0] && p[1] <= q[1]) ? [p, q] : [q, p]; return { i: s[0], a: s[1], j: e[0], z: e[1] }; }
    lines() { const { i, a, j, z } = this.ends, stop = j > i && !z ? j - 1 : j; return this.blocks.slice(i, stop + 1).map((b, n) => ({ b, a: n ? 0 : a, z: i + n === j ? z : size(dom(b.html)) })); } // a line that is only touched at its start does not count
    gather(from, to, bar = this.many?.bar) {
      const old = this.many; this.many = { from, to, bar }; if (!old) { closeMenu(); this.root.classList.add('many'); this.root.querySelectorAll('.txt').forEach(t => { t.contentEditable = 'false'; }); this.root.focus({ preventScroll: true }); document.addEventListener('pointerdown', this.away, true); this.root.closest('.page')?.addEventListener('scroll', this.follow); }
      const { i, a, j, z } = this.ends, spot = (k, off) => { const id = this.blocks[k].id, t = this.text(id); return t ? point(t, off) : [this.root.querySelector(`[data-id="${id}"]`), 0]; }; this.at = [spot(i, a), spot(j, z)]; getSelection().setBaseAndExtent(...this.at[0], ...this.at[1]);
      this.rows().forEach(r => { const k = this.index(r.dataset.id); r.classList.toggle('in', k >= i && k <= j && j > i && !this.blocks[k].html); }); this.place();
    }
    all(bar) { const r = this.rows(), end = r.at(-1).dataset.id; this.gather([r[0].dataset.id, 0], [end, size(this.text(end) || el('i'))], bar); }
    leave(id, off, off2) { if (!this.many) return; this.many = null; this.root.classList.remove('many', 'aim'); this.root.querySelectorAll('.knob,.mbar').forEach(k => k.remove()); this.rows().forEach(r => r.classList.remove('in')); this.root.querySelectorAll('.txt').forEach(t => { t.contentEditable = 'true'; }); document.removeEventListener('pointerdown', this.away, true); this.root.closest('.page')?.removeEventListener('scroll', this.follow); const t = id && this.text(id); if (t) select(t, off, off2); else getSelection().removeAllRanges(); }
    /** the button for fingers: takes the line with the caret, with two handles to pull and a bar for what to do */
    choose() { if (this.many) { const [id, off] = this.many.to; return this.leave(id, off); } const b = this.current(), tx = this.text(b.id), s = tx && selection(tx); this.gather([b.id, s && s[0] !== s[1] ? s[0] : 0], [b.id, s && s[0] !== s[1] ? s[1] : size(tx || el('i'))], true); }
    place() { // the handles and the bar
      if (!this.many?.bar) return; const R = this.root, o = R.getBoundingClientRect(), page = R.closest('.page').getBoundingClientRect(), box = this.at.map(p => caretBox(...p)); let knobs = [...R.querySelectorAll('.knob')], bar = R.querySelector('.mbar');
      if (!bar) {
        knobs = ['Start', 'End'].map((n, k) => { const h = el('div', 'knob ' + 'az'[k], { 'aria-hidden': 'true' }); h.onpointerdown = e => { const { i, a, j, z } = this.ends, q = caretBox(...this.at[k]); e.preventDefault(); e.stopPropagation(); this.many.from = k ? [this.blocks[i].id, a] : [this.blocks[j].id, z]; this.pull(e, e.clientX - q.left, e.clientY - (q.top + q.bottom) / 2); }; return h; });
        bar = el('div', 'mbar', { role: 'toolbar', 'aria-label': 'Selected lines' }); const add = (t, run) => { const b = el('button', '', { type: 'button', textContent: t }); b.onpointerdown = e => e.preventDefault(); b.onclick = run; bar.append(b); };
        add('Copy', () => { document.execCommand('copy'); const { to } = this.many; this.leave(...to); }); add('Cut', () => { document.execCommand('copy'); this.wipe(); }); add('Delete', () => this.wipe()); add('All', () => this.all()); add('Close', () => this.choose()); R.append(...knobs, bar);
      }
      knobs.forEach((h, k) => { h.style.left = box[k].left - o.left + 'px'; h.style.top = box[k].bottom - o.top + 'px'; }); const h = bar.offsetHeight, up = box[0].top - h - 10, down = box[1].bottom + 34, y = up > page.top + 4 ? up : down + h < page.bottom - 4 ? down : page.top + 6; bar.style.top = Math.min(y, page.bottom - h - 6) - o.top + 'px';
    }
    pull(e, dx, dy, start) { // follows the pointer. start: a mouse that has not left its line yet
      const pid = e.pointerId, page = this.root.closest('.page'); let x = e.clientX, y = e.clientY, timer = 0; this.pulled = false;
      const aim = () => { const to = this.spot(x - dx, y - dy); if (!this.many) { if (to[0] === start[0]) return; this.gather(start, to, false); } else this.gather(this.many.from, to); if (!this.pulled) { this.pulled = true; this.root.classList.add('aim'); timer = setInterval(() => { const p = page.getBoundingClientRect(), up = p.top + 30 - y, down = y - p.bottom + 30, v = up > 0 ? -up : down > 0 ? down : 0; if (v && this.many) { page.scrollTop += Math.max(-14, Math.min(14, v * .3)); aim(); } }, 16); } };
      const move = ev => { if (ev.pointerId !== pid) return; if (start && !ev.buttons) return stop(); x = ev.clientX; y = ev.clientY; if (this.many || start) aim(); }, stop = ev => {
        if (ev && ev.pointerId !== pid) return; removeEventListener('pointermove', move, true); removeEventListener('pointerup', stop, true); removeEventListener('pointercancel', stop, true); clearInterval(timer); this.root.classList.remove('aim'); setTimeout(() => { this.pulled = false; }); if (!this.many || !this.pulled) return;
        const { i, a, j, z } = this.ends; if (i === j && !this.many.bar) this.leave(this.blocks[i].id, a, z); else this.gather(this.many.from, this.many.to); // back in one line: an ordinary selection
      };
      addEventListener('pointermove', move, true); addEventListener('pointerup', stop, true); addEventListener('pointercancel', stop, true);
    }
    reach(b, tx, k, len) { // Shift and an arrow, at the edge of a line: true = the selection now goes into the next one
      const s = getSelection(), from = offsetOf(tx, s.anchorNode, s.anchorOffset), to = offsetOf(tx, s.focusNode, s.focusOffset), box = tx.getBoundingClientRect(), r = size(tx) ? caretBox(s.focusNode, s.focusOffset) : box, lh = parseFloat(getComputedStyle(tx).lineHeight) || 24, d = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1;
      if (k === 'ArrowDown' ? box.bottom - r.bottom >= lh * .8 : k === 'ArrowUp' ? r.top - box.top >= lh * .8 : to !== (d > 0 ? len : 0)) return false; const next = this.rows()[this.rows().indexOf(tx.parentNode) + d]; if (!next) return false; this.gather([b.id, from], [b.id, to], false); this.stretch(k); return true;
    }
    stretch(k) { const rows = this.rows(), [id, off] = this.many.to, n = rows.findIndex(r => r.dataset.id === id), long = r => size(r.querySelector('.txt') || el('i')), d = k === 'ArrowDown' || k === 'ArrowRight' ? 1 : -1, side = k === 'ArrowLeft' || k === 'ArrowRight'; let to; if (side && off + d >= 0 && off + d <= long(rows[n])) to = [id, off + d]; else { const r = rows[n + d]; to = r ? [r.dataset.id, side ? (d > 0 ? 0 : long(r)) : Math.min(off, long(r))] : [id, d > 0 ? long(rows[n]) : 0]; } this.gather(this.many.from, to); this.root.querySelector(`[data-id="${to[0]}"]`).scrollIntoView({ block: 'nearest' }); }
    manyKey(e) {
      if (e.isComposing || e.target.closest('.mbar')) return; const mod = e.ctrlKey || e.metaKey, k = e.key, low = k.toLowerCase(), eat = () => { e.preventDefault(); e.stopPropagation(); }, { i, a, j, z } = this.ends;
      if (mod) { if (low === 'z' || low === 'y') { eat(); low === 'y' || e.shiftKey ? this.travel(this.redo, this.undo) : this.travel(this.undo, this.redo); } else if ('biu'.includes(low)) { eat(); this.format({ b: 'bold', i: 'italic', u: 'underline' }[low]); } else if (low === 'a') { eat(); this.all(); } else if (low === 'x') { eat(); document.execCommand('copy'); this.wipe(); } return; }
      if (k === 'Escape') { eat(); return this.leave(...this.many.to); } if (k === 'Backspace' || k === 'Delete') { eat(); return this.wipe(); } if (k === 'Tab') { eat(); return this.indent(e.shiftKey ? -1 : 1); }
      if (k === 'Enter') { eat(); const id = this.wipe(), t = this.text(id), at = selection(t)[0]; return this.split(this.blocks[this.index(id)], t, at, at); }
      if (/^Arrow/.test(k)) { eat(); if (e.shiftKey) return this.stretch(k); return k === 'ArrowLeft' || k === 'ArrowUp' ? this.leave(this.blocks[i].id, a) : this.leave(this.blocks[j].id, z); }
      if (k === 'Process' || k === 'Dead') return void this.wipe(); if (k.length === 1 && !e.altKey) { eat(); this.wipe(k); }
    }
    /** takes the selected part away; what is left of the first and the last line becomes one line. text: written in its place */
    wipe(text = '') {
      const { i, a, j, z } = this.ends, b = this.blocks[i], q = this.blocks[j], inner = j > i ? this.end(j) - j - 1 : 0, by = b.depth - q.depth; this.snap(); const head = this.cut(dom(b.html), 0, a), tail = this.cut(dom(q.html), z, Infinity); b.html = head + esc(text) + tail;
      this.blocks.splice(i + 1, j - i); for (let k = i + 1; k <= i + inner; k++) this.blocks[k].depth = Math.max(0, Math.min(6, this.blocks[k].depth + by)); if (inner && b.open === false) delete b.open; // what was inside the last line stays in sight
      if (b.type === 'hr' || !b.html && !inner) { b.type = 'p'; delete b.checked; delete b.open; delete b.color; } this.commit(b.id, a + text.length); return b.id;
    }
    pack() { // for the clipboard: plain text with marks that other programs know, and the lines themselves for pasting here
      const L = this.lines(), blocks = L.map(({ b, a, z }) => ({ ...(a ? { type: 'p', depth: b.depth } : b), html: this.cut(dom(b.html), a, z) })), low = Math.min(...blocks.map(b => b.depth)), nums = [];
      const text = blocks.map(b => { nums.length = b.depth + 1; nums[b.depth] = b.type === 'ol' ? (nums[b.depth] || 0) + 1 : 0; return b.type === 'hr' ? '---' : '  '.repeat(b.depth - low) + ({ todo: `- [${b.checked ? 'x' : ' '}] `, ul: '- ', toggle: '- ', ol: nums[b.depth] + '. ', h1: '# ', h2: '## ', h3: '### ', quote: '> ' }[b.type] || '') + plain(b.html); }).join('\n'); return { text, blocks };
    }
    keep() { const m = this.many; this.render(); this.onChange(); this.gather(m.from, m.to, m.bar); }
    indent(d) { const { i } = this.ends, L = this.lines(), stop = this.end(i + L.length - 1), part = this.blocks.slice(i, stop), deep = part.map(b => b.depth); if (d > 0 ? !i || deep[0] > this.blocks[i - 1].depth || Math.max(...deep) >= 6 : !Math.min(...deep)) return; this.snap(); part.forEach(b => { b.depth += d; }); this.keep(); }
    typeAll(type) { const L = this.lines().map(l => l.b).filter(b => b.type !== 'hr'), to = L.every(b => b.type === type) ? 'p' : type; if (!L.length) return; this.snap(); L.forEach(b => { b.type = to; if (to !== 'todo') delete b.checked; if (to !== 'toggle') delete b.open; }); this.keep(); }
    formatAll(cmd, value, bare) {
      const L = this.lines().map(l => ({ ...l, tx: this.text(l.b.id) })).filter(l => l.tx && l.z > l.a), m = this.many; if (!L.length) return; this.snap(); document.execCommand('styleWithCSS', false, false);
      this.many = null; L.forEach(l => { l.tx.contentEditable = 'true'; select(l.tx, l.a, l.z); l.on = document.queryCommandState(cmd); }); const on = value === undefined && L.every(l => l.on); // all of it bold already: then it becomes normal
      L.forEach(l => { if (value === undefined && l.on !== on) return; select(l.tx, l.a, l.z); document.execCommand(cmd, false, value); l.b.html = clean(l.tx); if (bare && !l.a && l.z === size(l.tx)) delete l.b.color; }); this.many = m; this.keep();
    }
    update(blocks) { // the sync changed this week: show it, and leave the caret where it was
      const next = (blocks || []).map(cleanBlock); if (JSON.stringify(next) === JSON.stringify(this.value())) return; const a = document.activeElement?.closest?.('.blk'), id = a && this.root.contains(a) ? a.dataset.id : null, off = id && selection(a.querySelector('.txt') || a)?.[0], m = this.many;
      this.blocks = next.length ? next : [this.make()]; this.undo = []; this.redo = []; this.typed = 0; this.render(!m && id && this.index(id) >= 0 ? id : undefined, off || 0);
      if (m) { const fit = ([id, o]) => { const t = this.text(id), r = this.root.querySelector(`[data-id="${id}"]`); return r && [id, Math.min(o, t ? size(t) : 0)]; }, p = fit(m.from), q = fit(m.to); if (p && q) this.gather(p, q, m.bar); }
    }
    focusEnd() { const b = this.blocks.at(-1); if (b.type === 'hr' || b.html) { this.snap(); const n = this.make(); this.blocks.push(n); this.commit(n.id); } else select(this.text(b.id) || this.root, 0); }
  }
  G.UO_Editor = Editor; G.UO_COLORS = COLORS; G.UO_closeMenu = closeMenu;
})(window);
