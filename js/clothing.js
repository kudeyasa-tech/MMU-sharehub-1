'use strict';

/* MMU ShareHub — Clothing shelf. Listings come only from real student posts
   in the `items` table (see js/items.js). */

import { fetchShelfItems, postedDaysAgo, postedLabel } from "./items.js";

const AVAILABILITY_LABEL = { free: 'FREE', swap: 'SWAP', both: 'FREE / SWAP' };

const ICONS = {
  'Tops': '<path d="M9 4 4 7l2 4 2-1v10h8V10l2 1 2-4-5-3a3 3 0 0 1-6 0z"/>',
  'Bottoms': '<path d="M7 3h10l1 18h-6l-1-9-1 9H4z"/><path d="M7 6h10"/>',
  'Outerwear / Hoodies': '<path d="M9 5a3 3 0 0 1 6 0l4 3v12H5V8z"/><path d="M9 20v-5h6v5M9 5v3M15 5v3"/>',
  'Formal / Presentation': '<path d="M9 3h6l3 4-1 14H7L6 7z"/><path d="M12 8v13M9 3l3 5 3-5"/>',
  'Sports / Activewear': '<path d="M3 12h4l2-6 4 12 2-6h6"/>',
  'Footwear': '<path d="M3 17h18v3H3z"/><path d="M3 17l1-5 6-2 4 3h7v4"/>',
  'Accessories': '<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>'
};

(() => {
  const root = document.getElementById('clothing');
  if (!root) return;

  const form = root.querySelector('#clo-filters');
  const search = root.querySelector('#clo-q');
  const availabilitySelect = root.querySelector('#clo-availability');
  const categorySelect = root.querySelector('#clo-category');
  const sizeSelect = root.querySelector('#clo-size');
  const conditionSelect = root.querySelector('#clo-condition');
  const campusSelect = root.querySelector('#clo-campus');
  const sortSelect = root.querySelector('#clo-sort');
  const grid = root.querySelector('#clo-grid');
  const empty = root.querySelector('#clo-empty');
  const emptyTitle = root.querySelector('#clo-empty-title');
  const emptyText = root.querySelector('#clo-empty-text');
  const emptyButton = root.querySelector('#clo-reset-all');
  const count = root.querySelector('#clo-count');
  const dialog = document.getElementById('clo-dialog');
  const detail = document.getElementById('clo-detail');
  let lastTrigger = null;
  let listings = [];
  let loadState = 'loading';

  const esc = (value) => String(value == null ? '' : value).replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[c]);

  const initials = (name) => String(name).split(/\s+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join('') || '?';

  const messageUrl = (item) => 'messages.html?item=' +
    encodeURIComponent('clothing:' + item.id) + '&title=' + encodeURIComponent(item.title);

  function normalizeAvailability(value) {
    const v = String(value || 'free').toLowerCase();
    if (v === 'both') return 'both';
    if (v === 'swap' || v === 'exchange') return 'swap';
    return 'free';
  }

  function toListing(row) {
    return {
      id: row.id,
      title: row.title || '',
      category: row.category || '',
      size: row.size || '',
      condition: row.condition || '',
      availability: normalizeAvailability(row.availability),
      campus: row.campus || '',
      description: row.description || '',
      details: row.details || row.description || '',
      pickup: row.pickup || '',
      wanted: row.wanted || '',
      status: row.status || 'Available',
      image: row.image_url || '',
      student: { name: row.uploader_name || 'Student', info: row.campus || '' },
      postedDays: postedDaysAgo(row.created_at),
      posted: postedLabel(row.created_at)
    };
  }

  function matches(item) {
    const wanted = availabilitySelect.value;
    if (wanted && item.availability !== wanted && item.availability !== 'both') return false;
    if (categorySelect.value && item.category !== categorySelect.value) return false;
    if (sizeSelect.value && item.size !== sizeSelect.value) return false;
    if (conditionSelect.value && item.condition !== conditionSelect.value) return false;
    if (campusSelect.value && item.campus !== campusSelect.value) return false;
    const words = search.value.trim().toLowerCase().split(/\s+/).filter(Boolean);
    if (!words.length) return true;
    const haystack = [item.title, item.category, item.size, item.campus, item.condition,
      item.description, item.details, item.pickup, item.wanted, item.student.name, item.student.info]
      .join(' ').toLowerCase();
    return words.every((word) => haystack.includes(word));
  }

  function sorted(list) {
    const result = [...list];
    if (sortSelect.value === 'category') {
      result.sort((a, b) => a.category.localeCompare(b.category) || a.postedDays - b.postedDays);
    } else if (sortSelect.value === 'availability') {
      result.sort((a, b) => AVAILABILITY_LABEL[a.availability].localeCompare(AVAILABILITY_LABEL[b.availability]) || a.postedDays - b.postedDays);
    } else {
      result.sort((a, b) => a.postedDays - b.postedDays || b.title.localeCompare(a.title));
    }
    return result;
  }

  function imageHtml(item) {
    const icon = `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[item.category] || ICONS.Accessories}</svg>`;
    return item.image
      ? `${icon}<img src="${esc(item.image)}" alt="${esc(item.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
      : icon;
  }

  function tagsHtml(item) {
    const tags = [];
    if (item.category) tags.push(`<span class="clo-tag">${esc(item.category)}</span>`);
    if (item.size) tags.push(`<span class="clo-tag clo-tag--size">Size ${esc(item.size)}</span>`);
    if (item.condition) tags.push(`<span class="clo-tag clo-tag--subtle">${esc(item.condition)}</span>`);
    if (item.campus) tags.push(`<span class="clo-tag clo-tag--subtle">${esc(item.campus)}</span>`);
    return `<div class="clo-tags">${tags.join('')}</div>`;
  }

  function renderCard(item) {
    const claimed = ['Claimed', 'Swapped'].includes(item.status);
    return `<article class="clo-card${claimed ? ' is-claimed' : ''}">` +
      `<div class="clo-img"><span class="clo-avail is-${esc(item.availability === 'both' ? 'swap' : item.availability)}">${esc(AVAILABILITY_LABEL[item.availability])}</span>${claimed ? '<span class="item-status-badge">' + esc(item.status) + '</span>' : ''}${imageHtml(item)}</div>` +
      `<div class="clo-body">` +
        tagsHtml(item) +
        `<h2 class="clo-name">${esc(item.title)}</h2>` +
        `<p class="clo-text">${esc(item.description)}</p>` +
        `<div class="clo-meta">` +
          (item.condition ? `<span>${esc(item.condition)}</span>` : '') +
          (item.size ? `<span>Size ${esc(item.size)}</span>` : '') +
          (item.campus ? `<span>${esc(item.campus)}</span>` : '') +
          (item.wanted ? `<span class="clo-want">Wants: <b>${esc(item.wanted)}</b></span>` : '') +
        `</div>` +
        `<div class="clo-foot">` +
          `<span class="clo-avatar" aria-hidden="true">${esc(initials(item.student.name))}</span>` +
          `<div class="clo-who"><strong>${esc(item.student.name)}</strong><span>${esc(item.student.info)}${item.posted ? ' · ' + esc(item.posted) : ''}</span></div>` +
        `</div>` +
        `<div class="clo-actions">` +
          `<button class="btn btn-ghost btn-sm" type="button" data-view="${esc(item.id)}" aria-label="View details for ${esc(item.title)}">View details</button>` +
          `<a class="btn btn-ghost btn-sm" href="${esc(messageUrl(item))}" aria-label="Message about ${esc(item.title)}">Message about this item</a>` +
        `</div>` +
      `</div>` +
    `</article>`;
  }

  function renderDetail(item) {
    const rows = [
      ['Category', item.category],
      ['Size', item.size],
      ['Condition', item.condition],
      ['Availability', item.availability === 'free' ? 'Free to take' : item.availability === 'both' ? 'Free or open to exchange' : 'Open to exchange / Swap'],
      ['Campus', item.campus],
      ['Pickup', item.pickup],
      ['Posted by', `${item.student.name}${item.student.info ? ' · ' + item.student.info : ''}`],
      ['Posted', item.posted],
      ['Looking for', item.wanted]
    ].filter(([, value]) => value);

    return `<div class="clo-detail-img">${imageHtml(item)}</div>` +
      `<div class="clo-detail-body">` +
        `<span class="clo-avail is-${esc(item.availability === 'both' ? 'swap' : item.availability)}" style="position:static;display:inline-block">${esc(AVAILABILITY_LABEL[item.availability])}</span>` +
        `<h2 id="clo-detail-title">${esc(item.title)}</h2>` +
        tagsHtml(item) +
        `<p>${esc(item.details)}</p>` +
        (item.details !== item.description ? `<p>${esc(item.description)}</p>` : '') +
        `<dl>${rows.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` +
        `<a class="btn btn-primary" href="${esc(messageUrl(item))}">Message about this item</a>` +
      `</div>`;
  }

  function showEmpty(title, text, buttonLabel, action) {
    emptyTitle.textContent = title;
    emptyText.textContent = text;
    emptyButton.textContent = buttonLabel;
    emptyButton.dataset.action = action;
    empty.hidden = false;
    grid.hidden = true;
    grid.innerHTML = '';
  }

  function render() {
    if (loadState === 'loading') {
      count.textContent = 'Loading items…';
      showEmpty('Loading…', 'Loading items shared by students…', 'Loading…', 'none');
      emptyButton.disabled = true;
      return;
    }
    emptyButton.disabled = false;
    if (loadState === 'error') {
      listings = [];
      loadState = 'ready';
    }
    const list = sorted(listings.filter(matches));
    count.textContent = `Showing ${list.length} of ${listings.length} items`;
    if (!listings.length) {
      showEmpty('No clothing shared yet', 'No items shared in this category yet. Be the first student to post one.', 'Share an item', 'share');
      return;
    }
    if (!list.length) {
      showEmpty('No clothing found', 'Try another keyword, widen your filters, or clear them to browse the whole shelf.', 'Show all items', 'clear');
      return;
    }
    empty.hidden = true;
    grid.hidden = false;
    grid.innerHTML = list.map(renderCard).join('');
  }

  async function loadItems() {
    loadState = 'loading';
    render();
    try {
      const rows = await fetchShelfItems('clothing');
      listings = rows.map(toListing);
      loadState = 'ready';
    } catch (error) {
      console.error('Could not load clothing items:', error);
      loadState = 'error';
    }
    render();
  }

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-view]');
    if (!button) return;
    const item = listings.find((entry) => String(entry.id) === button.dataset.view);
    if (!item) return;
    lastTrigger = button;
    detail.innerHTML = renderDetail(item);
    if (typeof dialog.showModal === 'function') {
      dialog.showModal();
    } else {
      dialog.setAttribute('open', '');
    }
  });

  dialog.querySelector('.clo-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { if (lastTrigger) lastTrigger.focus(); });

  search.addEventListener('input', render);
  for (const select of [availabilitySelect, categorySelect, sizeSelect, conditionSelect, campusSelect, sortSelect]) {
    select.addEventListener('change', render);
  }

  form.addEventListener('reset', () => {
    queueMicrotask(() => {
      sortSelect.value = 'newest';
      render();
      search.focus();
    });
  });

  emptyButton.addEventListener('click', () => {
    if (emptyButton.dataset.action === 'share') window.location.assign('upload.html?shelf=clothing');
    else if (emptyButton.dataset.action === 'clear') form.requestReset();
  });

  loadItems();
})();
