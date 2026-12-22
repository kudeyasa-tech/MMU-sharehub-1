'use strict';

/* MMU ShareHub — Stationery shelf. Listings come only from real student posts
   in the `items` table (see js/items.js). */

import { availabilityKey, fetchShelfItems, postedLabel } from "./items.js";

const CATEGORIES = [
  { id: 'writing', name: 'Writing Supplies', icon: 'pen', desc: 'Pens, pencils, markers, highlighters and more.' },
  { id: 'paper', name: 'Paper & Notebooks', icon: 'paper', desc: 'Notebooks, sketchbooks, loose paper and sticky notes.' },
  { id: 'desk', name: 'Desk Essentials', icon: 'ruler', desc: 'Rulers, scissors, staplers, paper clips, tape and similar items.' },
  { id: 'correction', name: 'Correction & Erasing', icon: 'eraser', desc: 'Erasers, sharpeners, correction tape and correction fluid.' },
  { id: 'storage', name: 'Stationery Accessories', icon: 'box', desc: 'Pencil cases, pen holders, organizers and other accessories.' }
];

const AVAILABILITY = {
  free: 'Free',
  exchange: 'Exchange',
  both: 'Free or exchange'
};

const CONDITIONS = ['Like new', 'Good', 'Fair', 'Well used'];

const ICONS = {
  pen: '<path d="M4 20l1-4L17 4l3 3L8 19z"/><path d="M14 7l3 3"/>',
  paper: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  ruler: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
  eraser: '<path d="M4 16l8-9 8 8-4 4H8z"/><path d="M9 11l7 7"/>',
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'
};

const root = document.getElementById('stationery');
if (root) {
  const tabs = root.querySelector('#stn-tabs');
  const chips = root.querySelector('#stn-chips');
  const grid = root.querySelector('#stn-grid');
  const desc = root.querySelector('#stn-desc');
  const search = root.querySelector('#stn-q');
  const conditionSelect = root.querySelector('#stn-condition');
  const campusSelect = root.querySelector('#stn-campus');
  const sortSelect = root.querySelector('#stn-sort');
  const badge = root.querySelector('#stn-count-badge');
  const dialog = document.getElementById('stn-dialog');
  const detailEl = document.getElementById('stn-detail');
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
    const haystack = [listing.title, listing.description, listing.wanted, listing.student.name, listing.student.info]
      .join(' ').toLowerCase();
    return haystack.includes(query);
  }

  function renderTabs() {
    tabs.innerHTML = CATEGORIES.map((category) => {
      const count = listings.filter((listing) => listing.category === category.id && matchesFilters(listing, true)).length;
      const selected = category.id === active;
      return `<button class="stn-tab" role="tab" type="button" data-cat="${esc(category.id)}" aria-selected="${selected}" tabindex="${selected ? 0 : -1}">` +
        `${esc(category.name)}<span class="stn-count">${count}</span></button>`;
    }).join('');
  }

  function renderChips() {
    const options = [['all', 'All'], ['free', 'Free to take'], ['exchange', 'Open to exchange']];
    chips.innerHTML = options.map(([value, label]) =>
      `<button class="stn-chip" type="button" data-avail="${value}" aria-pressed="${avail === value}">${label}</button>`
    ).join('');
  }

  function renderCard(listing, category) {
    const image = listing.image
      ? `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg><img src="${esc(listing.image)}" alt="${esc(listing.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
      : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg>`;
    const level = CONDITIONS.indexOf(listing.condition);
    const filled = level < 0 ? 0 : CONDITIONS.length - level;
    const dots = CONDITIONS.map((_, index) => `<i class="${index < filled ? 'on' : ''}"></i>`).join('');
    const messageUrl = 'messages.html?item=' + encodeURIComponent('stationery:' + listing.id) +
      '&title=' + encodeURIComponent(listing.title);

    const claimed = ['Claimed', 'Swapped'].includes(listing.status);
    return `<article class="stn-card${claimed ? ' is-claimed' : ''}">` +
      `<div class="stn-img"><span class="stn-avail is-${esc(listing.availability)}">${esc(AVAILABILITY[listing.availability])}</span>${claimed ? '<span class="item-status-badge">' + esc(listing.status) + '</span>' : ''}${image}</div>` +
      `<div class="stn-body">` +
        `<h2 class="stn-name">${esc(listing.title)}</h2>` +
        `<p class="stn-text">${esc(listing.description)}</p>` +
        `<div class="stn-meta">` +
          (listing.condition ? `<span class="stn-cond" title="Condition"><span class="stn-dots" aria-hidden="true">${dots}</span>${esc(listing.condition)}</span>` : '') +
          (listing.wanted ? `<span class="stn-want">Wants: <b>${esc(listing.wanted)}</b></span>` : '') +
        `</div>` +
        `<div class="stn-foot">` +
          `<span class="stn-avatar" aria-hidden="true">${esc(initials(listing.student.name))}</span>` +
          `<div class="stn-who"><strong>${esc(listing.student.name)}</strong><span>${esc(listing.student.info)}${listing.posted ? ' · ' + esc(listing.posted) : ''}</span></div>` +
        `</div>` +
        `<div class="stn-actions">` +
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
      grid.innerHTML = '<p class="stn-empty">Loading items shared by students…</p>';
      return;
    }
    if (loadState === 'error') {
      listings = [];
      loadState = 'ready';
    }
    const list = listings.filter((listing) => matchesFilters(listing, false));
    if (sortSelect?.value === 'title') list.sort((a, b) => a.title.localeCompare(b.title));
    desc.textContent = `${category.desc} ${list.length} ${list.length === 1 ? 'listing' : 'listings'}.`;
    if (badge) badge.textContent = `Showing ${list.length} of ${listings.length} items`;
    if (!listings.length) {
      grid.innerHTML = '<p class="stn-empty"><strong>No items shared in this category yet.</strong>Be the first student to post one — <a href="upload.html?shelf=stationery">share an item</a>.</p>';
    } else if (!list.length) {
      grid.innerHTML = '<p class="stn-empty">No listings match yet. Try another category or clear the search.</p>';
    } else {
      grid.innerHTML = list.map((listing) => renderCard(listing, category)).join('');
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
    const messageUrl = 'messages.html?item=' + encodeURIComponent('stationery:' + listing.id) +
      '&title=' + encodeURIComponent(listing.title);
    return `<div class="shelf-dialog__img">${claimed ? '<span class="item-status-badge">' + esc(listing.status) + '</span>' : ''}${image}</div>` +
      `<div class="shelf-dialog__body">` +
        `<span class="stn-avail is-${esc(listing.availability)}" style="position:static;display:inline-block">${esc(AVAILABILITY[listing.availability])}</span>` +
        `<h2 id="stn-detail-title">${esc(listing.title)}</h2>` +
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
  root.querySelector('#stn-clear')?.addEventListener('click', () => {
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
      const rows = await fetchShelfItems('stationery');
      listings = rows.map(toListing);
      loadState = 'ready';
    } catch (error) {
      console.error('Could not load stationery items:', error);
      loadState = 'error';
    }
    render();
  }

  function selectCategory(id, focusTab) {
    active = id;
    render();
    if (focusTab) tabs.querySelector(`[data-cat="${id}"]`)?.focus();
  }

  tabs.addEventListener('click', (event) => {
    const tab = event.target.closest('.stn-tab');
    if (tab) selectCategory(tab.dataset.cat);
  });

  tabs.addEventListener('keydown', (event) => {
    const ids = CATEGORIES.map((category) => category.id);
    const index = ids.indexOf(active);
    if (event.key === 'ArrowRight') selectCategory(ids[(index + 1) % ids.length], true);
    if (event.key === 'ArrowLeft') selectCategory(ids[(index - 1 + ids.length) % ids.length], true);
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
