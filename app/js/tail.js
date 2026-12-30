// The tail behind the pointer: small four-pointed stars and gold dust that drift, twinkle and fade. In Steampunk: small gears and sparks. In Nature: petals and small leaves. In Higanbana: red petals and embers. In Mosaic: splinters of glass.
(function (G) {
  'use strict';
  G.UO_tail = function (canvas) {
    const x = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), COLS = { star: ['#ffd75e', '#fff1c4', '#ffb92e', '#b4dcff'], gear: ['#e9b866', '#ffb347', '#d98a4e', '#ffe2a8'], petal: ['#f58fb0', '#2f8f5e', '#ffd3dc', '#7cc394'], lily: ['#ff3b38', '#ffb95e', '#ff7a5e', '#ffe0a8'], shard: ['#35d6e0', '#a06bff', '#ffb64a', '#ff6bc4'] }, MAX = 280; let kind = 'star', bits = [], from = null, raf = 0, last = 0, k = 1;
    // each kind is drawn once, with its glow, and then only stamped
    const stamps = {}; for (const w in COLS) stamps[w] = COLS[w].map((c, n) => { const s = document.createElement('canvas'); s.width = s.height = 64; const g = s.getContext('2d'), r = g.createRadialGradient(32, 32, 0, 32, 32, 30); if (w === 'petal') { g.translate(32, 32); g.beginPath(); g.moveTo(0, 22); g.bezierCurveTo(-16, 8, -13, -10, 0, -22); g.bezierCurveTo(13, -10, 16, 8, 0, 22); const f = g.createLinearGradient(0, 22, 0, -22); f.addColorStop(0, n % 2 ? c : '#fff3e2'); f.addColorStop(1, c); g.fillStyle = f; g.fill(); g.strokeStyle = n % 2 ? '#0f4a30aa' : '#b8326a99'; g.lineWidth = 1.6; g.moveTo(0, 20); g.lineTo(0, -12); g.stroke(); return s; } r.addColorStop(0, c + '88'); r.addColorStop(.35, c + '22'); r.addColorStop(1, c + '00'); g.fillStyle = r; g.fillRect(0, 0, 64, 64); g.translate(32, 32); g.fillStyle = c; if (w === 'gear' && n % 2 === 0) { g.beginPath(); for (let i = 0; i < 20; i++) { const r = i % 2 ? 13 : 19; for (const e of [-.11, .11]) g.lineTo(r * Math.cos(i * Math.PI / 10 + e), r * Math.sin(i * Math.PI / 10 + e)); } g.closePath(); g.arc(0, 0, 6.5, 0, 7, true); g.fill('evenodd'); return s; } if (w === 'lily' && n % 2 === 0) { g.beginPath(); g.moveTo(-4, 24); g.bezierCurveTo(-11, 6, -8, -14, 11, -20); g.bezierCurveTo(1, -10, 1, 6, 4, 22); g.fill(); return s; } if (w === 'shard') { const q = [[0, -22], [15, 6], [-6, 20], [-13, -4]].slice(n % 2, 4); g.globalAlpha = .75; g.beginPath(); q.forEach(p => g.lineTo(...p)); g.closePath(); g.fill(); g.globalAlpha = 1; g.strokeStyle = '#ffe9b8'; g.lineWidth = 1.8; g.stroke(); return s; } g.beginPath(); g.moveTo(0, -24); g.quadraticCurveTo(2.6, -2.6, 17, 0); g.quadraticCurveTo(2.6, 2.6, 0, 24); g.quadraticCurveTo(-2.6, 2.6, -17, 0); g.quadraticCurveTo(-2.6, -2.6, 0, -24); g.fill(); g.fillStyle = '#fffdf2'; g.beginPath(); g.arc(0, 0, 2.6, 0, 7); g.fill(); return s; });
    const size = () => { k = Math.min(1.5, devicePixelRatio || 1); canvas.width = innerWidth * k; canvas.height = innerHeight * k; }; size(); addEventListener('resize', size);
    const rnd = (a, b) => a + Math.random() * (b - a);
    function draw(t) {
      const dt = Math.min(.05, (t - last) / 1000); last = t; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, innerWidth, innerHeight); x.globalCompositeOperation = kind === 'petal' ? 'source-over' : 'lighter';
      bits = bits.filter(b => (b.age += dt) < b.life);
      for (const b of bits) { const q = b.age / b.life; b.x += b.vx * dt; b.y += b.vy * dt; b.vy += 9 * dt; const s = b.size * (1 - q * .55) * (.82 + .18 * Math.sin(b.age * 11 + b.seed)); x.globalAlpha = Math.min(1, b.age * 14) * (1 - q) * b.light; x.save(); x.translate(b.x, b.y); x.rotate(b.turn * q); x.drawImage(b.img, -s / 2, -s / 2, s, s); x.restore(); }
      x.globalAlpha = 1; raf = bits.length ? requestAnimationFrame(draw) : 0;
    }
    function move(e) {
      if (still.matches) return; const p = [e.clientX, e.clientY]; if (!from || e.timeStamp - from[2] > 900) from = [p[0] - 8, p[1], 0]; // after a pause the tail starts here, not from the old place
      const dx = p[0] - from[0], dy = p[1] - from[1], d = Math.hypot(dx, dy); if (d < 7) return; const n = Math.min(18, Math.ceil(d / 5.5)); // evenly along the path, so a fast hand leaves an unbroken tail
      for (let i = 0; i < n; i++) { const q = (i + Math.random()) / n, big = Math.random() < .3; bits.push({ x: from[0] + dx * q + rnd(-4, 4), y: from[1] + dy * q + rnd(-4, 4), vx: dx * .25 + rnd(-10, 10), vy: dy * .25 + rnd(-10, 8), size: big ? rnd(24, 42) : rnd(9, 19), light: big ? 1 : .85, life: rnd(.7, big ? 1.7 : 1.25), age: 0, turn: rnd(-.9, .9) * (kind === 'star' ? 1 : 3), seed: rnd(0, 6), img: stamps[kind][Math.random() * 4 | 0] }); }
      if (bits.length > MAX) bits.splice(0, bits.length - MAX); from = [...p, e.timeStamp]; if (!raf) { last = performance.now(); raf = requestAnimationFrame(draw); }
    }
    addEventListener('pointermove', move, { passive: true, capture: true });
    return { get count() { return bits.length; }, kind(k) { kind = k; } };
  };
})(window);
