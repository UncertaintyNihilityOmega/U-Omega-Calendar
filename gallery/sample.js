// The smallest working set: copy the shape of this.
window.UO_set = {
  name: 'Sample', titles: ['Sample'],
  theme: { id: 'sample', name: 'Sample', ray: [7.7, 8.9], today: [9.9, 9.7], clear: 8, starSize: 2.6, odd: '#ff5a5a', even: '#ffc2b0', first: '#d3a4ff', firstHalo: '#1a0a24', firstGlow: '#9a5cf0', done: '#ffd75e', doneGlow: '#ffb92e', halo: '#12040a',
    disc: ['#2a0a12', '#120408'], discA: .3, litA: .5, firstDisc: ['#3a2050', '#150a28'], litDisc: ['#fff0b3', '#e79a1c'], letter: { fill: '#ffe9e0', odd: '#8c2020', even: '#d05a4a', title: '#a82a2a' }, letterDark: '#0a0206', star: { edge: '#2b0a07', gold: '#e8a52a', light: '#ffe28a', core: '#fffdf2' }, text: '#ffe9e0' },
  backs: [{ id: 'sample', name: 'Sample', heat: 2, paint: 'vec4 paint(vec2 p){return vec4(vec3(.05,.02,.04)+.12*fb(p*4.),fb(p*9.));}', live: 'vec3 live(vec2 p,vec2 s){vec4 k=pic(p+wave(s).xy*.02);return k.rgb*(.7+.6*k.a)+vec3(.8,.15,.1)*hand(s).x*.5+vec3(.5,.2,.2)*rings(s);}' }],
  blooms: [{ id: 'sample', name: 'Sample', size: 8, kinds: 3, layers: [{ sway: .05, open: [.92, 1.08] }, { sway: -.05, open: [.85, 1.1], twist: .3, lean: .4 }],
    draw(x, layer, kind) { const n = layer ? 6 : 8, r = layer ? 5 : 7; for (let i = 0; i < n; i++) { x.save(); x.rotate(i * 2 * Math.PI / n); x.fillStyle = [['#8c1424', '#d0384a'], ['#a8402c', '#ff8a70'], ['#4a2590', '#a070f0']][kind][layer]; x.beginPath(); x.moveTo(0, 0); x.quadraticCurveTo(2, -r / 2, 0, -r); x.quadraticCurveTo(-2, -r / 2, 0, 0); x.fill(); x.restore(); } } }],
};
