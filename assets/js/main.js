const root = document.documentElement;
const $ = id => document.getElementById(id);
const save = (key, value) => { try { localStorage.setItem(key, value); } catch {} };
root.classList.add('js');

/* Language */
function setLang(lang) {
  root.lang = lang;
  $('lang-en').setAttribute('aria-pressed', lang === 'en');
  $('lang-fr').setAttribute('aria-pressed', lang === 'fr');
  $('theme').setAttribute('aria-label', lang === 'fr' ? 'Mode sombre' : 'Dark mode');
}
for (const lang of ['en', 'fr']) {
  $('lang-' + lang).addEventListener('click', () => { setLang(lang); save('portfolio-lang', lang); });
}
setLang(root.lang);

/* Theme */
const showTheme = () => $('theme').setAttribute('aria-pressed', root.dataset.theme === 'dark');
$('theme').addEventListener('click', () => {
  root.dataset.theme = root.dataset.theme === 'dark' ? 'light' : 'dark';
  save('selected-theme', root.dataset.theme);
  showTheme();
});
showTheme();

/* Mobile menu */
const nav = $('nav'), menu = $('menu');
function toggleMenu(open) {
  nav.classList.toggle('open', open);
  menu.setAttribute('aria-expanded', open);
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
nav.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
});

/* Highlight the section being read */
const links = [...nav.querySelectorAll('a')];
const targets = links.map(a => document.querySelector(a.hash));
function markSection() {
  let current = -1;
  targets.forEach((el, i) => { if (el.getBoundingClientRect().top < innerHeight / 3) current = i; });
  links.forEach((a, i) => i === current ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
}
addEventListener('scroll', markSection, { passive: true });
markSection();

/* Lineage graph: edges come from each node's data-deps */
const graph = $('graph'), svg = graph.querySelector('svg');
const nodes = [...graph.querySelectorAll('.node')];
const edges = nodes.flatMap(to => to.dataset.deps.split(' ').filter(Boolean).map(dep => {
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
  svg.append(path);
  return { from: $('n-' + dep), to, path };
}));

function drawEdges() {
  const vertical = matchMedia('(max-width: 920px)').matches;
  for (const { from, to, path } of edges) {
    if (vertical) {
      const x1 = from.offsetLeft + from.offsetWidth / 2, y1 = from.offsetTop + from.offsetHeight;
      const x2 = to.offsetLeft + to.offsetWidth / 2, y2 = to.offsetTop, m = (y1 + y2) / 2;
      path.setAttribute('d', `M${x1} ${y1}C${x1} ${m} ${x2} ${m} ${x2} ${y2}`);
    } else {
      const x1 = from.offsetLeft + from.offsetWidth, y1 = from.offsetTop + from.offsetHeight / 2;
      const x2 = to.offsetLeft, y2 = to.offsetTop + to.offsetHeight / 2, m = (x1 + x2) / 2;
      path.setAttribute('d', `M${x1} ${y1}C${m} ${y1} ${m} ${y2} ${x2} ${y2}`);
    }
  }
}
new ResizeObserver(drawEdges).observe(graph);

function walk(node, near, far, found) {
  for (const edge of edges) {
    if (edge[near] === node) { found.add(edge); walk(edge[far], near, far, found); }
  }
  return found;
}
function select(node) {
  const lit = new Set([...walk(node, 'to', 'from', new Set()), ...walk(node, 'from', 'to', new Set())]);
  for (const edge of edges) edge.path.classList.toggle('on', lit.has(edge));
  for (const n of nodes) {
    n.setAttribute('aria-pressed', n === node);
    n.classList.toggle('on', n === node || [...lit].some(e => e.from === n || e.to === n));
  }
  document.querySelectorAll('.detail p').forEach(p => { p.hidden = p.dataset.for !== node.id; });
}
nodes.forEach(n => n.addEventListener('click', () => select(n)));
select($('n-sem_orders'));
