// The five backgrounds and the flowers of the Cherry theme, for trying every pair here, with Golden Crest, which was not chosen; the real ones are app/js/cherry-backs.js and app/js/cherry.js
{ const T = UO.THEMES.find(t => t.id === 'cherry'), B = T.choices[0].list;
  window.UO_set = { name: 'Cherry', titles: ['Cherry'], theme: T, backs: B.map(id => UO_backs.find(b => b.id === id)).map(b => ({ ...b, ...(b.image && { image: window.UO_pictures?.[b.image] || '../app/' + b.image }) })), blooms: ['somei', 'coral', 'yae', 'crest', 'moonlit'].map(id => UO_blooms.find(b => b.id === id)) }; }
