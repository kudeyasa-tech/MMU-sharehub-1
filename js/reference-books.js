'use strict';
    const books = [
      {id:'computer-science',title:'Introduction to Computer Science',coverTitle:'Computer<br>Science',subject:'Computing',subtitle:'Foundations · OpenStax',description:'Explore algorithms, computer systems, networks and the ideas behind everyday technology.',topic:'algorithms hardware software networks cybersecurity',color:'#22564a',stage:'#eaf1ec',mark:'{ }',url:'https://openstax.org/books/introduction-computer-science/pages/1-introduction'},
      {id:'calculus',title:'Calculus Volume 1',coverTitle:'Calculus<br>Volume 1',subject:'Mathematics',subtitle:'Volume 1 · OpenStax',description:'Build your understanding of functions, limits, derivatives and integration, one concept at a time.',topic:'limits derivatives integrals differentiation functions',color:'#936353',stage:'#f0e7df',mark:'∫',url:'https://openstax.org/books/calculus-volume-1/pages/1-introduction'},
      {id:'physics',title:'University Physics Volume 1',coverTitle:'University<br>Physics',subject:'Engineering',subtitle:'Volume 1 · OpenStax',description:'Work through motion, forces, energy and waves with a calculus-based introduction to physics.',topic:'physics mechanics waves energy forces motion',color:'#596c57',stage:'#e9eee5',mark:'λ',url:'https://openstax.org/books/university-physics-volume-1/pages/1-introduction'},
      {id:'python',title:'Introduction to Python Programming',coverTitle:'Python<br>Programming',subject:'Computing',subtitle:'Programming · OpenStax',description:'Practise problem solving with variables, loops, functions and the building blocks of Python.',topic:'python coding programming functions loops variables',color:'#324e68',stage:'#e5edf1',mark:'&lt;/&gt;',url:'https://openstax.org/books/introduction-python-programming/pages/1-introduction'},
      {id:'statistics',title:'Introductory Statistics',coverTitle:'Introductory<br>Statistics',subject:'Mathematics',subtitle:'Second edition · OpenStax',description:'Make sense of data, probability, confidence intervals and statistical testing.',topic:'statistics data probability distributions hypothesis testing',color:'#6c627b',stage:'#eee9f0',mark:'Σ',url:'https://openstax.org/books/introductory-statistics-2e/pages/1-introduction'},
      {id:'business',title:'Introduction to Business',coverTitle:'Introduction<br>to Business',subject:'Business',subtitle:'Second edition · OpenStax',description:'Get to know management, marketing, finance and how organisations make decisions.',topic:'business management finance marketing accounting entrepreneurship',color:'#87672f',stage:'#f4eddf',mark:'&amp;',url:'https://openstax.org/books/introduction-business-2e/pages/1-introduction'}
    ];
const grid = document.querySelector('#book-grid');
const search = document.querySelector('#book-search');
const clearSearch = document.querySelector('#clear-search');
const sort = document.querySelector('#sort');
const savedToggle = document.querySelector('#saved-toggle');
const count = document.querySelector('#results-count');
const toast = document.querySelector('#toast');
const chips = document.querySelector('#active-filters');
const warning = document.querySelector('#storage-warning');
const storageKey = 'sharehub-reference-books';
const validSubjects = new Set(['all', ...books.map(book => book.subject)]);
const collator = new Intl.Collator('en-MY');
let subject = 'all', savedOnly = false, saved = new Set(), toastTimer, composing = false;

function readView() {
  const params = new URLSearchParams(location.search);
  subject = validSubjects.has(params.get('subject')) ? params.get('subject') : 'all';
  savedOnly = params.get('saved') === '1';
  search.value = params.get('q') || '';
  sort.value = ['featured', 'title', 'subject'].includes(params.get('sort')) ? params.get('sort') : 'featured';
}
function readBookmarks(value) {
  const parsed = JSON.parse(value || '[]');
  return new Set(Array.isArray(parsed) ? parsed.filter(id => books.some(book => book.id === id)) : []);
}
try { saved = readBookmarks(localStorage.getItem(storageKey)); } catch { /* Browser storage may be unavailable; session bookmarks still work. */ }
function announce(message) {
  clearTimeout(toastTimer);
  toast.textContent = message;
  toastTimer = setTimeout(() => { toast.textContent = ''; }, 3500);
}
function syncUrl(mode) {
  if (!mode) return;
  const params = new URLSearchParams();
  if (search.value.trim()) params.set('q', search.value.trim());
  if (subject !== 'all') params.set('subject', subject);
  if (savedOnly) params.set('saved', '1');
  if (sort.value !== 'featured') params.set('sort', sort.value);
  const url = location.pathname + (params.size ? '?' + params.toString() : '') + location.hash;
  try {
    if (url !== location.pathname + location.search + location.hash) {
      history[mode === 'push' ? 'pushState' : 'replaceState'](null, '', url);
    }
  } catch { /* Direct file opening may disable history updates. */ }
}
function make(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function icon(name) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  const use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
  svg.setAttribute('aria-hidden', 'true');
  use.setAttribute('href', '#icon-' + name);
  svg.append(use);
  return svg;
}
function createCard(book) {
  const card = make('article', 'card');
  card.setAttribute('aria-labelledby', 'title-' + book.id);
  card.style.setProperty('--cover', book.color);
  card.style.setProperty('--stage', book.stage);
  const stage = make('div', 'cover-stage');
  // Generated cover stays behind as the fallback if the official artwork fails to load.
  const cover = make('div', 'cover');
  const coverTitle = make('strong', '', book.coverTitle.replace(/<br>/g, '\n'));
  coverTitle.style.whiteSpace = 'pre-line';
  cover.append(make('small', '', 'OpenStax · Free to read'), coverTitle,
    make('span', 'cover-mark', book.mark.replace('&lt;', '<').replace('&gt;', '>').replace('&amp;', '&')));
  const coverImg = make('img', 'book-cover-img');
  coverImg.src = 'assets/books/' + book.id + '.png';
  coverImg.alt = book.title + ' — official OpenStax book cover';
  coverImg.loading = 'lazy';
  coverImg.decoding = 'async';
  coverImg.onerror = () => coverImg.remove();
  cover.setAttribute('aria-hidden', 'true');
  stage.append(coverImg, cover);
  const save = make('button', 'save');
  save.type = 'button';
  save.dataset.save = book.id;
  save.setAttribute('aria-pressed', String(saved.has(book.id)));
  save.setAttribute('aria-label', (saved.has(book.id) ? 'Unsave ' : 'Save ') + book.title);
  save.title = saved.has(book.id) ? 'Remove from saved books' : 'Save on this device';
  save.append(icon('save'));
  const content = make('div', 'card-content');
  const title = make('h2', '', book.title);
  title.id = 'title-' + book.id;
  const bottom = make('div', 'card-bottom');
  const free = make('span', 'free-label');
  free.append(icon('check'), document.createTextNode('Free online'));
  const link = make('a', 'read-link', 'Read online');
  link.href = book.url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Read ' + book.title + ' online (opens in a new tab)');
  link.append(icon('external'));
  const discuss = make('a', 'read-link', 'Discuss');
  discuss.href = 'messages.html?item=' + encodeURIComponent('book:' + book.id) + '&title=' + encodeURIComponent(book.title);
  discuss.setAttribute('aria-label', 'Discuss ' + book.title + ' with a student');
  bottom.append(free, link, discuss);
  content.append(make('p', 'category', book.subject), title,
    make('p', 'publisher', book.subtitle), make('p', 'description', book.description), bottom);
  card.append(stage, save, content);
  return card;
}
function createEmpty() {
  const empty = make('div', 'empty');
  const noSavedBooks = savedOnly && !saved.size;
  const reset = make('button', 'btn outline', 'Show all books');
  reset.type = 'button';
  reset.addEventListener('click', resetFilters);
  empty.append(make('h2', '', noSavedBooks ? 'Your reading shelf starts here.' : 'No books match your filters.'),
    make('p', '', noSavedBooks ? 'Save a book using its bookmark button, then find it here.' : 'Try another title, topic or subject.'), reset);
  return empty;
}
function renderChips() {
  const filters = [];
  if (search.value.trim()) filters.push(['search', 'Search: ' + search.value.trim()]);
  if (subject !== 'all') filters.push(['subject', 'Subject: ' + subject]);
  if (savedOnly) filters.push(['saved', 'Saved books']);
  chips.replaceChildren();
  chips.hidden = !filters.length;
  for (const [key, label] of filters) {
    const chip = make('span', 'filter-chip');
    const remove = make('button', '', '×');
    remove.type = 'button';
    remove.dataset.removeFilter = key;
    remove.setAttribute('aria-label', 'Remove ' + label + ' filter');
    chip.append(make('span', '', label), remove);
    chips.append(chip);
  }
  if (filters.length > 1) {
    const clear = make('button', 'clear-all', 'Clear all');
    clear.type = 'button';
    clear.dataset.removeFilter = 'all';
    chips.append(clear);
  }
}
function render({ historyMode = 'replace' } = {}) {
  const query = search.value.trim().toLocaleLowerCase('en-MY');
  const filtered = books.filter(book =>
    (subject === 'all' || book.subject === subject) && (!savedOnly || saved.has(book.id)) &&
    `${book.title} ${book.subject} ${book.topic} ${book.subtitle}`.toLocaleLowerCase('en-MY').includes(query));
  if (sort.value === 'title') filtered.sort((a, b) => collator.compare(a.title, b.title));
  if (sort.value === 'subject') filtered.sort((a, b) => collator.compare(a.subject, b.subject) || collator.compare(a.title, b.title));
  count.textContent = `${filtered.length} ${savedOnly ? 'saved book' : 'reference book'}${filtered.length === 1 ? '' : 's'}${query ? ' found' : ''}`;
  document.querySelector('#saved-count').textContent = saved.size;
  savedToggle.setAttribute('aria-pressed', String(savedOnly));
  document.querySelectorAll('[data-subject]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.subject === subject)));
  clearSearch.hidden = !search.value.length;
  grid.replaceChildren(...(filtered.length ? filtered.map(createCard) : [createEmpty()]));
  renderChips();
  syncUrl(historyMode);
}
function resetFilters() {
  search.value = '';
  subject = 'all';
  savedOnly = false;
  render({ historyMode: 'push' });
  search.focus();
}
clearSearch.addEventListener('click', () => { search.value = ''; composing = false; render(); search.focus(); });
search.addEventListener('compositionstart', () => { composing = true; });
search.addEventListener('compositionend', () => { composing = false; render(); });
search.addEventListener('input', event => { clearSearch.hidden = !search.value.length; if (!composing && !event.isComposing) render(); });
document.querySelector('.search-form').addEventListener('submit', event => { event.preventDefault(); if (!composing) render({ historyMode: 'push' }); });
sort.addEventListener('change', () => render({ historyMode: 'push' }));
document.querySelectorAll('[data-subject]').forEach(button => button.addEventListener('click', () => { subject = button.dataset.subject; render({ historyMode: 'push' }); }));
savedToggle.addEventListener('click', () => { savedOnly = !savedOnly; render({ historyMode: 'push' }); });
chips.addEventListener('click', event => {
  const button = event.target.closest('[data-remove-filter]');
  if (!button) return;
  const key = button.dataset.removeFilter;
  if (key === 'all') { resetFilters(); return; }
  if (key === 'search') search.value = '';
  if (key === 'subject') subject = 'all';
  if (key === 'saved') savedOnly = false;
  render({ historyMode: 'push' });
  if (key === 'search') search.focus();
  else if (key === 'saved') savedToggle.focus();
  else document.querySelector('[data-subject="all"]').focus();
});
grid.addEventListener('click', event => {
  const button = event.target.closest('[data-save]');
  if (!button) return;
  const id = button.dataset.save;
  if (!books.some(book => book.id === id)) return;
  const wasSaved = saved.has(id);
  if (wasSaved) saved.delete(id); else saved.add(id);
  let persisted = true;
  try { localStorage.setItem(storageKey, JSON.stringify([...saved])); } catch { persisted = false; }
  warning.hidden = persisted;
  warning.textContent = persisted ? '' : 'Your browser could not store bookmarks. They remain available for this visit. Allow site storage to keep them for later.';
  render();
  const replacement = grid.querySelector(`[data-save="${id}"]`);
  (replacement || savedToggle).focus();
  announce(persisted ? (wasSaved ? 'Book removed from your saved shelf.' : 'Book saved on this device.') : 'Bookmark updated for this visit. Device storage is unavailable.');
});
window.addEventListener('storage', event => { if (event.key === storageKey || event.key === null) { try { saved = readBookmarks(event.newValue); render({ historyMode: null }); } catch { /* Ignore malformed external storage. */ } } });
window.addEventListener('popstate', () => { readView(); render({ historyMode: null }); });
// Mobile navigation is handled by the shared js/main.js on every page.
document.querySelector('#year').textContent = new Date().getFullYear();
readView();
render();
