// The finished Nature theme, for looking at it here; the real one is app/js/nature.js
window.UO_set = { name: 'Nature', titles: ['Nature'], backs: UO_backs.filter(b => b.id === 'leaves').map(b => ({ ...b, image: window.UO_pictures?.[b.image] || '../app/' + b.image })), blooms: UO_blooms.filter(b => b.id === 'lotus'), theme: UO.THEMES.find(t => t.id === 'nature') };
