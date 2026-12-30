// Only for looking at the Nature theme in the bench; the real one is app/js/nature.js
document.write('<script src="../app/js/nature.js"><\/script>');
window.UO_set = { name: 'Nature', titles: ['Nature'], backs: [], blooms: [], theme: {} };
document.write('<script>UO_set.backs=[Object.assign(UO_backs.pop(),{image:"../app/leaves.webp"})];UO_set.blooms=[UO_blooms.pop()];UO_set.theme=UO.THEMES.find(t=>t.id==="nature")<\/script>');
