'use strict';

/* MMU ShareHub — Other shelf. Listings come only from real student posts
   in the `items` table (see js/items.js). */

import { availabilityKey, fetchShelfItems, postedLabel } from "./items.js";

const CATEGORIES = [
  { id: 'everyday', name: 'Everyday Essentials', icon: 'drop', desc: 'The small things that make campus days easier — bottles, umbrellas, lunch boxes and more.' },
  { id: 'bags', name: 'Bags & Carry', icon: 'bag', desc: 'Totes, sleeves and daypacks that students no longer need.' },
  { id: 'home', name: 'Home & Dorm', icon: 'lamp', desc: 'Lighting, bedding and storage for rooms and study spaces.' },
  { id: 'sports', name: 'Sports & Outdoors', icon: 'sport', desc: 'Gear for the gym, the field and a walk between blocks.' },
  { id: 'campus', name: 'Campus Extras', icon: 'box', desc: 'The bits and pieces that do not belong on any other shelf.' }
];

const AVAILABILITY = {
  free: 'Free to take',
  exchange: 'Exchange',
  both: 'Free or exchange'
};

const CONDITIONS = ['Like new', 'Good', 'Fair', 'Well used'];

const ICONS = {
  drop: '<path d="M12 3s6 6.4 6 10.5A6 6 0 0 1 6 13.5C6 9.4 12 3 12 3z"/>',
  bag: '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  lamp: '<path d="M9 3h6l2 7H7z"/><path d="M12 10v7M9 20h6"/>',
  sport: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'
};

const root = document.getElementById('other');
if (root) {
  const tabs = root.querySelector('#oth-tabs');
  const chips = root.querySelector('#oth-chips');
  const grid = root.querySelector('#oth-grid');
  const desc = root.querySelector('#oth-desc');
  const search = root.querySelector('#oth-q');
  const conditionSelect = root.querySelector('#oth-condition');
  const campusSelect = root.querySelector('#oth-campus');
  const sortSelect = root.querySelector('#oth-sort');
  const dialog = document.getElementById('oth-dialog');
  const detailEl = document.getElementById('oth-detail');
  let lastTrigger = null;
  let active = CATEGORIES[0].id;
  let avail = 'all';
  let listings = [];
  let loadState = 'loading';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    })[char]);
  }

  function categoryOf(id) {
    return CATEGORIES.find((category) => category.id === id) || CATEGORIES[0];
  }

  function initials(name) {
    return String(name).split(/\s+/).filter(Boolean).slice(0, 2)
      .map((word) => word[0].toUpperCase()).join('') || '?';
  }

  function toListing(row) {
    return {
      id: row.id,
      category: row.category,
      title: row.title,
      description: row.description || '',
      condition: row.condition || '',
      availability: availabilityKey(row.availability),
      wanted: row.wanted || '',
      status: row.status || 'Available',
      image: row.image_url || '',
      student: { name: row.uploader_name || 'Student', info: row.campus || '' },
      posted: postedLabel(row.created_at)
    };
  }

  function matchesFilters(listing, ignoreCategory) {
    if (!ignoreCategory && listing.category !== active) return false;
    if (avail !== 'all' && listing.availability !== avail && listing.availability !== 'both') return false;
    if (conditionSelect?.value && listing.condition !== conditionSelect.value) return false;
    if (campusSelect?.value && listing.student.info !== campusSelect.value) return false;
    const query = search.value.trim().toLowerCase();
    if (!query) return true;
    const haystack = [
      listing.title, listing.description, listing.wanted,
      listing.student.name, listing.student.info,
      listing.condition, categoryOf(listing.category).name
    ].join(' ').toLowerCase();
    return haystack.includes(query);
  }

  function renderTabs() {
    tabs.innerHTML = CATEGORIES.map((category) => {
      const count = listings.filter((listing) => listing.category === category.id && matchesFilters(listing, true)).length;
      const selected = category.id === active;
      return `<button class="oth-tab" role="tab" type="button" data-cat="${esc(category.id)}" aria-selected="${selected}" aria-controls="oth-grid" tabindex="${selected ? 0 : -1}">` +
        `${esc(category.name)}<span class="oth-count">${count}</span></button>`;
    }).join('');
  }

  function renderChips() {
    const options = [['all', 'All'], ['free', 'Free to take'], ['exchange', 'Open to exchange']];
    chips.innerHTML = options.map(([value, label]) =>
      `<button class="oth-chip" type="button" data-avail="${value}" aria-pressed="${avail === value}">${label}</button>`
    ).join('');
  }

  function renderCard(listing) {
    const category = categoryOf(listing.category);
    const image = listing.image
      ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg><img src="${esc(listing.image)}" alt="${esc(listing.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
      : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg>`;
    const level = CONDITIONS.indexOf(listing.condition);
    const filled = level < 0 ? 0 : CONDITIONS.length - level;
    const dots = CONDITIONS.map((_, index) => `<i class="${index < filled ? 'on' : ''}"></i>`).join('');
    const messageUrl = 'messages.html?item=' + encodeURIComponent('other:' + listing.id) +
      '&title=' + encodeURIComponent(listing.title);

    const claimed = ['Claimed', 'Swapped'].includes(listing.status);
    return `<article class="oth-card${claimed ? ' is-claimed' : ''}">` +
      `<div class="oth-img"><span class="oth-badge is-${esc(listing.availability)}">${esc(AVAILABILITY[listing.availability])}</span>${claimed ? '<span class="item-status-badge">' + esc(listing.status) + '</span>' : ''}${image}</div>` +
      `<div class="oth-body">` +
        `<h2 class="oth-name">${esc(listing.title)}</h2>` +
        `<p class="oth-text">${esc(listing.description)}</p>` +
        `<div class="oth-meta">` +
          (listing.condition ? `<span class="oth-cond" title="Condition"><span class="oth-dots" aria-hidden="true">${dots}</span>${esc(listing.condition)}</span>` : '') +
          (listing.wanted ? `<span class="oth-want">Wants: <b>${esc(listing.wanted)}</b></span>` : '') +
        `</div>` +
        `<div class="oth-foot">` +
          `<span class="oth-avatar" aria-hidden="true">${esc(initials(listing.student.name))}</span>` +
          `<div class="oth-who"><strong>${esc(listing.student.name)}</strong><span>${esc(listing.student.info)}${listing.posted ? ' · ' + esc(listing.posted) : ''}</span></div>` +
        `</div>` +
        `<div class="oth-actions">` +
          `<button class="btn btn-ghost btn-sm" type="button" data-view-detail="${esc(listing.id)}" aria-label="View details for ${esc(listing.title)}">View details</button>` +
          `<a class="btn btn-ghost btn-sm" href="${esc(messageUrl)}" aria-label="Message about ${esc(listing.title)}">Message</a>` +
        `</div>` +
      `</div>` +
    `</article>`;
  }

  function renderGrid() {
    const category = categoryOf(active);
    if (loadState === 'loading') {
      desc.textContent = 'Loading student posts…';
      grid.innerHTML = '<p class="oth-empty">Loading items shared by students…</p>';
      return;
    }
    if (loadState === 'error') {
      listings = [];
      loadState = 'ready';
    }
    const list = listings.filter((listing) => matchesFilters(listing, false));
    if (sortSelect?.value === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    desc.textContent = `${category.desc} ${list.length} ${list.length === 1 ? 'listing' : 'listings'}.`;
    const countEl = document.querySelector('[data-other-count]');
    if (countEl) countEl.textContent = `Showing ${list.length} of ${listings.length} items`;
    if (!listings.length) {
      grid.innerHTML = '<p class="oth-empty"><strong>No items shared in this category yet.</strong>Be the first student to post one — <a href="upload.html?shelf=other">post an item</a>.</p>';
    } else if (!list.length) {
      grid.innerHTML = '<p class="oth-empty"><strong>No listings match yet.</strong>Try another category, clear the search, or <a href="upload.html?shelf=other">post an item</a> of your own.</p>';
    } else {
      grid.innerHTML = list.map(renderCard).join('');
    }
  }

  function render() {
    renderTabs();
    renderChips();
    renderGrid();
  }


  function renderDetail(listing, category) {
    const rows = [
      ['Category', category.name],
      ['Condition', listing.condition],
      ['Availability', AVAILABILITY[listing.availability]],
      ['Campus', listing.student.info],
      ['Posted by', listing.student.name],
      ['Posted', listing.posted],
      ['Wants', listing.wanted]
    ].filter(([, value]) => value);
    const claimed = ['Claimed', 'Swapped'].includes(listing.status);
    const image = listing.image
      ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg><img src="${esc(listing.image)}" alt="${esc(listing.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
      : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg>`;
    const messageUrl = 'messages.html?item=' + encodeURIComponent('other:' + listing.id) +
      '&title=' + encodeURIComponent(listing.title);
    return `<div class="shelf-dialog__img">${claimed ? '<span class="item-status-badge">' + esc(listing.status) + '</span>' : ''}${image}</div>` +
      `<div class="shelf-dialog__body">` +
        `<span class="oth-badge is-${esc(listing.availability)}" style="position:static;display:inline-block">${esc(AVAILABILITY[listing.availability])}</span>` +
        `<h2 id="oth-detail-title">${esc(listing.title)}</h2>` +
        `<p>${esc(listing.description)}</p>` +
        `<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` +
        `<a class="btn btn-primary" href="${esc(messageUrl)}">Message about this item</a>` +
      `</div>`;
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-view-detail]');
    if (!button || !dialog || !detailEl) return;
    const listing = listings.find((entry) => String(entry.id) === button.dataset.viewDetail);
    if (!listing) return;
    lastTrigger = button;
    detailEl.innerHTML = renderDetail(listing, categoryOf(listing.category));
    if (typeof dialog.showModal === 'function') dialog.showModal();
    else dialog.setAttribute('open', '');
  });
  dialog?.querySelector('[data-close]')?.addEventListener('click', () => dialog.close());
  dialog?.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog?.addEventListener('close', () => { if (lastTrigger) lastTrigger.focus(); });

  for (const select of [conditionSelect, campusSelect, sortSelect]) {
    select?.addEventListener('change', render);
  }
  root.querySelector('#oth-clear')?.addEventListener('click', () => {
    search.value = '';
    avail = 'all';
    if (conditionSelect) conditionSelect.value = '';
    if (campusSelect) campusSelect.value = '';
    if (sortSelect) sortSelect.value = 'newest';
    render();
    search.focus();
  });

  async function loadItems() {
    loadState = 'loading';
    render();
    try {
      const rows = await fetchShelfItems('other');
      listings = rows.map(toListing);
      loadState = 'ready';
    } catch (error) {
      console.error('Could not load other items:', error);
      loadState = 'error';
    }
    const countEl = document.querySelector('[data-other-count]');
    if (countEl) countEl.textContent = `Showing ${listings.length} of ${listings.length} items`;
    render();
  }

  function selectCategory(id, focusTab) {
    active = id;
    render();
    if (focusTab) tabs.querySelector(`[data-cat="${id}"]`)?.focus();
  }

  tabs.addEventListener('click', (event) => {
    const tab = event.target.closest('.oth-tab');
    if (tab) selectCategory(tab.dataset.cat);
  });

  tabs.addEventListener('keydown', (event) => {
    const ids = CATEGORIES.map((category) => category.id);
    const index = ids.indexOf(active);
    if (event.key === 'ArrowRight') {
      event.preventDefault();
      selectCategory(ids[(index + 1) % ids.length], true);
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault();
      selectCategory(ids[(index - 1 + ids.length) % ids.length], true);
    }
  });

  chips.addEventListener('click', (event) => {
    const chip = event.target.closest('[data-avail]');
    if (!chip) return;
    avail = chip.dataset.avail;
    render();
  });

  search.addEventListener('input', () => {
    renderTabs();
    renderGrid();
  });

  loadItems();
}
