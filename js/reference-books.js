'use strict';
import { fetchShelfItems } from "./items.js";
    const books = [];
    let postedBooks = [];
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
  cover.setAttribute('aria-hidden', 'true');
  stage.append(cover);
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

function createPostedCard(row) {
  const card = make('article', 'card');
  card.setAttribute('aria-labelledby', 'posted-title-' + row.id);
  const stage = make('div', 'cover-stage');
  if (row.image_url) {
    const img = make('img', 'posted-book-img');
    img.src = row.image_url;
    img.alt = row.title;
    img.loading = 'lazy';
    img.decoding = 'async';
    img.onerror = () => img.remove();
    stage.append(img);
  } else {
    const cover = make('div', 'cover');
    cover.setAttribute('aria-hidden', 'true');
    cover.append(make('small', '', 'Student posted'), make('strong', '', row.title || 'Reference book'));
    stage.append(cover);
  }
  const content = make('div', 'card-content');
  const title = make('h2', '', row.title || 'Untitled');
  title.id = 'posted-title-' + row.id;
  const bottom = make('div', 'card-bottom');
  const postedBy = make('span', 'publisher', 'Posted by ' + (row.uploader_name || 'a student'));
  const discuss = make('a', 'read-link', 'Discuss');
  discuss.href = 'messages.html?item=' + encodeURIComponent('reference-books:' + row.id) + '&title=' + encodeURIComponent(row.title || '');
  discuss.setAttribute('aria-label', 'Discuss ' + (row.title || 'this book') + ' with a student');
  bottom.append(postedBy, discuss);
  content.append(make('p', 'category', row.category || 'Reference Books'), title,
    make('p', 'description', row.description || ''), bottom);
  card.append(stage, content);
  return card;
}

function createEmpty() {
  const empty = make('div', 'empty');
  const post = make('a', 'btn outline', 'Post an item');
  post.href = 'upload.html';
  empty.append(make('h2', '', 'No books yet'),
    make('p', '', 'No books have been added yet. Be the first student to post one.'), post);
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
  const postedFiltered = savedOnly ? [] : postedBooks.filter(row =>
    (subject === 'all' || row.category === subject) &&
    `${row.title} ${row.category} ${row.description}`.toLocaleLowerCase('en-MY').includes(query));
  const shownCount = filtered.length + postedFiltered.length;
  count.textContent = `Showing ${shownCount} of ${books.length + postedBooks.length} items`;
  const badge = document.querySelector('#ref-count-badge');
  if (badge) badge.textContent = count.textContent;
  document.querySelector('#saved-count').textContent = saved.size;
  savedToggle.setAttribute('aria-pressed', String(savedOnly));
  document.querySelectorAll('[data-subject]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.subject === subject)));
  clearSearch.hidden = !search.value.length;
  const cards = [...filtered.map(createCard), ...postedFiltered.map(createPostedCard)];
  grid.replaceChildren(...(cards.length ? cards : [createEmpty()]));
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
fetchShelfItems('reference-books')
  .then((rows) => { postedBooks = rows || []; render({ historyMode: null }); })
  .catch(() => { /* No posted books yet (or table not set up): empty state stays. */ });
