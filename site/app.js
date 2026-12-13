import { title, t, translate, initialLocale, applyNames } from './i18n.js';
import { setupOrbit } from './orbit.js';
import { setupStudio } from './studio.js';

const el = id => document.getElementById(id);
const menu = document.querySelector('.journey-language');
const gallery = document.querySelector('.curated');
const scene = setupOrbit(el, t);
const prefix = 'qiguang.v2:' + new URL('.', location.href).pathname + ':';
const pageSize = 24;
const editions = ['original', 'shadow', 'couture'];
const groups = new Map();
const searchable = new Map();
let items = [], shown = [], selection = [], current;
let page = 1, position = 0;
let edition = 'all', sheet = 'views', starred = false;

function read(key) {
  try { return JSON.parse(localStorage.getItem(prefix + key)); }
  catch { return null; }
}
function save(key, value) {
  try { localStorage.setItem(prefix + key, JSON.stringify(value)); }
  catch { el('storageAlert').hidden = false; }
}
const saved = read('favorites');
const favorites = new Set(Array.isArray(saved) ? saved.filter(v => typeof v === 'string') : []);
const ratings = Object.assign(Object.create(null), read('ratings'));
const score = item => Number(ratings[item.id]) || 0;
const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));

function toggleFavorite(item) {
  if (favorites.has(item.id)) favorites.delete(item.id);
  else favorites.add(item.id);
  save('favorites', [...favorites]);
  render();
}
function button(label, callback) {
  const control = document.createElement('button');
  control.textContent = label;
  control.onclick = callback;
  return control;
}
function showGroups() {
  const select = el('groups');
  const value = select.value;
  const factions = new Map(items.map(item => [item.collection.en, title(item.collection)]));
  select.replaceChildren(new Option(t('faction'), ''));
  for (const [id, label] of factions) select.add(new Option(label, id));
  select.value = value;
}

function styleName(item) {
  const name = title(item.style);
  const kind = t(item.edition);
  const label = name.startsWith(kind) || /^(Redesign|Original|原畫|原画|绮影|綺影)( |$)/.test(name)
    ? name : kind + ' · ' + name;
  const matches = groups.get(item.group).filter(other =>
    title(other.name) === title(item.name) && title(other.style) === name
  );
  return matches.length < 2 ? label : label + ' (' + (matches.indexOf(item) + 1) + ')';
}

function card(item) {
  const box = document.createElement('article');
  const open = button('', () => {
    selection = shown.slice();
    position = selection.indexOf(item);
    sheet = 'views';
    display(item);
    el('exhibit').showModal();
  });
  open.className = 'card';
  open.setAttribute('aria-haspopup', 'dialog');
  const cover = document.createElement('img');
  cover.loading = 'lazy';
  cover.alt = '';
  cover.decoding = 'async';
  cover.src = item.cover;
  cover.onerror = () => { cover.alt = t('failedArt'); };
  const name = document.createElement('strong');
  name.textContent = title(item.name);
  const style = document.createElement('span');
  style.textContent = styleName(item);
  open.title = [name.textContent, style.textContent].join(' · ');
  const collection = document.createElement('small');
  collection.textContent = [title(item.collection), item.parts ? t('parts') : '', score(item) ? '★ ' + score(item) : '']
    .filter(Boolean).join(' · ');
  open.append(cover, name, style, collection);
  const mark = button('', () => {
    const index = shown.indexOf(item) % pageSize;
    toggleFavorite(item);
    const controls = el('cards').querySelectorAll('.mark');
    (controls[Math.min(index, controls.length-1)] || el('clear')).focus({preventScroll:true});
  });
  mark.className = 'mark';
  mark.append(el('bookmark').querySelector('svg').cloneNode(true));
  mark.setAttribute('aria-label', t('favorites') + ' · ' + open.title);
  pressed(mark, favorites.has(item.id));
  box.style.setProperty('--tint', item.color);
  box.dataset.id = item.id;
  box.dataset.kind = item.edition;
  box.append(open, mark);
  return box;
}

function drawPage() {
  const pages = Math.max(1, Math.ceil(shown.length / pageSize));
  page = Math.max(1, Math.min(page, pages));
  const start = (page - 1) * pageSize;
  el('cards').replaceChildren(...shown.slice(start, start + pageSize).map(card));
  el('pagination').hidden = pages === 1;
  el('prevPage').disabled = page === 1;
  el('nextPage').disabled = page === pages;
  const select = el('pageSelect');
  if (select.length !== pages) {
    select.replaceChildren(...Array.from({length: pages}, (_, i) =>
      new Option((i + 1) + ' / ' + pages, String(i + 1))
    ));
  }
  select.value = String(page);
}
function jump(number) {
  page = number;
  drawPage();
  gallery.scrollIntoView();
  el('cards').querySelector('.card')?.focus({preventScroll:true});
}
el('prevPage').onclick = () => jump(page - 1);
el('nextPage').onclick = () => jump(page + 1);
el('pageSelect').onchange = event => jump(Number(event.target.value));

function render() {
  if (!items.length) return;
  const faction = el('groups').value;
  const terms = el('foyerQuery').value.toLowerCase().trim().split(/\s+/);
  shown = items.filter(item => {
    if (edition !== 'all' && edition !== item.edition) return false;
    if (faction && faction !== item.collection.en) return false;
    if (starred && !favorites.has(item.id)) return false;
    return terms.every(term => searchable.get(item.id).includes(term));
  });
  if (el('sort').value === 'rating') shown.sort((a,b) => score(b)-score(a));
  document.querySelectorAll('[data-edition]').forEach(b => pressed(b, b.dataset.edition === edition));
  pressed(el('bookmark'), starred);
  pressed(el('homeFavorites'), starred);
  drawPage();
  el('count').textContent = shown.length + ' / ' + items.length;
  el('empty').hidden = shown.length > 0;
  el('nothing').textContent = t(starred && !items.some(item => favorites.has(item.id)) ? 'noFav' : 'none');
}

// A stable snapshot keeps previous and next predictable while ratings or favourites change.
function display(item) {
  current = item;
  if (!item.parts) sheet = 'views';
  const source = item[sheet];
  const variants = el('variants');
  const related = groups.get(item.group);
  const styles = related.map(option => {
    const label = title(option.name) === title(item.name) ? styleName(option)
      : title(option.name) + ' · ' + styleName(option);
    return new Option(label + (option.parts ? '  ·  ' + t('parts') : ''), option.id);
  });
  variants.replaceChildren(...styles);
  variants.value = item.id;
  variants.disabled = styles.length === 1;
  el('viewsOnly').hidden = Boolean(item.parts);
  el('serie').textContent = title(item.collection) + '  /  ' + styleName(item);
  el('piece').textContent = title(item.name);
  el('failed').hidden = true;
  el('look').hidden = el('save').hidden = false;
  el('look').alt = [title(item.name), styleName(item), t(sheet)].join(' · ');
  el('look').src = source;
  el('save').href = source;
  el('save').download = source.split('/').pop();
  el('position').textContent = (position + 1) + ' / ' + selection.length;
  el('next').disabled = el('prev').disabled = selection.length < 2;
  document.querySelectorAll('[data-sheet]').forEach(b => {
    b.disabled = !item[b.dataset.sheet];
    pressed(b, b.dataset.sheet === sheet);
  });
  updateRating();
}
function updateRating() {
  const on = favorites.has(current.id);
  pressed(el('like'), on);
  el('like').querySelector('span').textContent = t(on ? 'remove' : 'add');
  Array.from(el('stars').children).forEach((star, index) => {
    pressed(star, score(current) === index+1);
    star.classList.toggle('lit', index < score(current));
    star.setAttribute('aria-label', (index+1) + ' ' + t('star'));
  });
}
for (let rating = 1; rating <= 5; rating++) {
  el('stars').append(button('★', () => {
    if (score(current) === rating) delete ratings[current.id];
    else ratings[current.id] = rating;
    save('ratings', ratings);
    updateRating();
    render();
  }));
}
el('like').onclick = () => { toggleFavorite(current); updateRating(); };
el('look').onerror = () => {
  el('look').hidden = el('save').hidden = true;
  el('failed').hidden = false;
};
function advance(step) {
  position = (position + step + selection.length) % selection.length;
  display(selection[position]);
}
el('prev').onclick = () => advance(-1);
el('next').onclick = () => advance(1);
el('exhibit').onkeydown = event => {
  if (event.target.closest('select')) return;
  if (event.key === 'ArrowRight') advance(1);
  if (event.key === 'ArrowLeft') advance(-1);
};
el('exhibit').onclose = () => {
  const match = shown.includes(current) ? current : selection[position];
  const index = shown.indexOf(match);
  if (index >= 0 && Math.floor(index / pageSize) + 1 !== page) {
    page = Math.floor(index / pageSize) + 1;
    drawPage();
  }
  const article = Array.from(el('cards').children).find(box => box.dataset.id === match.id);
  (article?.querySelector('.card') || el('bookmark')).focus();
};
el('variants').onchange = event => {
  const item = groups.get(current.group).find(option => option.id === event.target.value);
  if (!item) return;
  // A related look outside the current filters keeps the original navigation position.
  const index = selection.indexOf(item);
  if (index >= 0) position = index;
  display(item);
};
document.querySelectorAll('[data-sheet]').forEach(b => b.onclick = () => {
  sheet = b.dataset.sheet;
  display(current);
});
document.querySelectorAll('.plate').forEach(b => b.onclick = () => {
  const image = b.querySelector('img');
  if (!image.naturalWidth) return;
  el('enlarged').src = image.src;
  el('enlarged').alt = image.alt;
  el('viewer').showModal();
  const scroller = el('enlarged').parentElement;
  scroller.scrollLeft = (scroller.scrollWidth-scroller.clientWidth)/2;
  scroller.scrollTop = 0;
});
el('viewer').onclose = () => el('enlarged').removeAttribute('src');
document.querySelectorAll('[data-dismiss]').forEach(b => b.onclick = () => b.closest('dialog').close());

function filter() {
  page = 1;
  render();
}
function reset(onlyFavorites = false) {
  starred = onlyFavorites;
  el('groups').value = el('foyerQuery').value = '';
  el('sort').value = 'index';
  if (location.hash !== '#all') history.replaceState(null, '', '#all');
  route(false);
}
el('foyerQuery').oninput = el('sort').onchange = el('groups').onchange = filter;
el('clear').onclick = () => { reset(); el('foyerQuery').focus(); };
el('bookmark').onclick = () => { starred = !starred; filter(); };
el('homeFavorites').onclick = () => {
  reset(!starred);
  gallery.scrollIntoView();
  el('bookmark').focus({preventScroll:true});
};
function route(scroll) {
  const routeName = location.hash.slice(1) || 'home';
  const collection = routeName === 'all' || editions.includes(routeName);
  edition = collection ? routeName : 'all';
  scene(routeName === 'venus');
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + routeName) a.setAttribute('aria-current','page');
    else a.removeAttribute('aria-current');
  });
  filter();
  if (scroll) {
    if (collection) gallery.scrollIntoView();
    else window.scrollTo(0,0);
  }
}
document.querySelectorAll('[data-edition]').forEach(b => b.onclick = () => {
  if (location.hash !== '#' + b.dataset.edition) location.hash = b.dataset.edition;
});
document.querySelectorAll('a[href^="#"]').forEach(a => a.onclick = () => {
  if (a.hash === location.hash) route(true);
});
window.addEventListener('hashchange', () => route(true));
document.addEventListener('pointerdown', event => { if (!menu.contains(event.target)) menu.open = false; });
document.addEventListener('keydown', event => { if (event.key === 'Escape') menu.open = false; });

function localize(index) {
  translate(index, choice => { save('language', choice); localize(choice); });
  showGroups();
  for (const item of items) {
    searchable.set(item.id, [item.id, ...Object.values(item.name), ...Object.values(item.style),
      ...Object.values(item.collection), t(item.edition), ...item.tags].join(' ').toLowerCase());
  }
  scene(location.hash === '#venus');
  render();
}

function verify(candidate) {
  if (!Array.isArray(candidate) || !candidate.length) throw new Error();
  const ids = new Set();
  const validText = s => typeof s === 'string' && s.trim() !== '';
  const validId = s => validText(s) && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(s);
  for (const item of candidate) {
    if (!validId(item.id) || ids.has(item.id) || !validId(item.group)) throw new Error();
    ids.add(item.id);
    if (!editions.includes(item.edition)
        || ![item.name.en,item.name.zh,item.collection.en,item.collection.zh,item.style.en,item.style.zh].every(validText)
        || !Array.isArray(item.tags) || !item.tags.every(validText)
        || !validText(item.color) || !/^#[0-9a-f]{6}$/i.test(item.color)) throw new Error();
    const paths = [item.cover, item.views];
    if (item.parts !== null) paths.push(item.parts);
    for (const path of paths) {
      if (!validText(path) || !/^art\/(?:[\w-][\w.-]*\/)*[\w-][\w.-]*\.(svg|png|jpe?g|webp)$/.test(path)) throw new Error();
    }
  }
}
async function start() {
  el('tryHome').disabled = true;
  let language = initialLocale(read('language'));
  const changeLanguage = choice => {
    language = choice;
    save('language', choice);
    localize(choice);
  };
  translate(language, changeLanguage);
  try {
    const [response, names] = await Promise.all([
      fetch('data/catalog.json', {credentials:'omit'}),
      fetch('names.json', {credentials:'omit'}).then(r => r.ok ? r.json() : null).catch(() => null)
    ]);
    if (!response.ok) throw new Error();
    const candidate = (await response.json()).items;
    verify(candidate);
    if (names?.names && names.styles && names.factions) applyNames(candidate, names);
    items = candidate;
    for (const item of items) {
      if (!groups.has(item.group)) groups.set(item.group, []);
      groups.get(item.group).push(item);
    }
    setupStudio(el, items);
    el('tryHome').disabled = false;
    el('loading').hidden = true;
    localize(language);
    if (location.hash) route(true);
  } catch {
    items = [];
    el('loading').hidden = true;
    gallery.querySelectorAll('input,select,button:not(#clear)').forEach(node => { node.disabled = true; });
    el('homeFavorites').disabled = true;
    el('empty').hidden = false;
    el('nothing').textContent = t('loadError');
    el('clear').textContent = '↻';
    el('clear').onclick = () => location.reload();
  }
}
start();
