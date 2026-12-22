'use strict';

/* MMU ShareHub — Electronic Accessories shelf. Listings come only from real
   student posts in the `items` table (see js/items.js). */

import { fetchShelfItems } from "./items.js";

(() => {
  const $ = (id) => document.getElementById('ea-' + id);
  const fields = ['category', 'condition', 'status'];
  let items = [];
  let loadState = 'loading';
  let lastTrigger = null;

  function availLabel(value) {
    const v = String(value || 'free').toLowerCase();
    if (v === 'both') return 'Free / Swap';
    if (v === 'swap' || v === 'exchange') return 'Swap';
    return 'Free';
  }

  function toItem(row) {
    return {
      id: row.id,
      name: row.title || '',
      category: row.category || '',
      condition: row.condition || '',
      status: row.status || 'Available',
      offer: availLabel(row.availability),
      campus: row.campus || '',
      pickup: row.pickup || '',
      description: row.description || '',
      extra: row.details || '',
      image: row.image_url || ''
    };
  }

  function make(tag, className, text) {
    const node = document.createElement(tag);
    node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // The student's own uploaded photo when present; a plain icon placeholder otherwise.
  function picture(item) {
    const wrap = make('div', 'ea-pic');
    const fallback = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    fallback.setAttribute('viewBox', '0 0 24 24');
    fallback.setAttribute('aria-hidden', 'true');
    fallback.setAttribute('class', 'ea-pic__fallback');
    fallback.innerHTML = '<rect x="4" y="4" width="16" height="16" rx="2"/><circle cx="12" cy="12" r="3.5"/>';
    wrap.append(fallback);
    if (item.image) {
      const img = make('img', 'ea-photo');
      img.src = item.image;
      img.alt = item.name;
      img.loading = 'lazy';
      img.decoding = 'async';
      img.onerror = () => img.remove();
      wrap.append(img);
    }
    return wrap;
  }

  function card(item, expanded = false) {
    const outer = make(expanded ? 'div' : 'article', '');
    if (!expanded && ['Claimed', 'Swapped'].includes(item.status)) outer.classList.add('is-claimed');
    const body = make('div', 'info');
    const row = make('div', 'row');
    row.append(make('span', 'tag', item.offer), make('span', 'state' + (item.status === 'Reserved' ? ' held' : ''), item.status));

    const title = make('h2', '', item.name);
    if (expanded) title.id = 'ea-title';
    body.append(row, title, make('p', '', item.description));

    if (expanded) {
      const details = make('dl', '');
      for (const [label, value] of [['Category', item.category], ['Condition', item.condition], ['Campus', item.campus], ['Pickup', item.pickup]]) {
        if (!value) continue;
        const pair = make('div', '');
        pair.append(make('dt', '', label), make('dd', '', value));
        details.append(pair);
      }
      if (item.extra) body.append(details, make('p', '', item.extra));
      else body.append(details);

      if (item.status === 'Available') {
        const message = make('a', 'btn btn-primary', 'Message about this item');
        message.href = 'messages.html?item=' + encodeURIComponent('electronic:' + item.id) +
          '&title=' + encodeURIComponent(item.name);
        body.append(message);
      } else {
        body.append(make('strong', '', 'This item is currently reserved.'));
      }
    } else {
      const meta = make('div', 'row meta');
      if (item.condition) meta.append(make('span', '', item.condition));
      if (item.campus) meta.append(make('span', '', item.campus));
      const button = make('button', 'btn btn-ghost', 'View details');
      button.type = 'button';
      button.setAttribute('aria-label', 'View details for ' + item.name);
      button.onclick = () => {
        lastTrigger = button;
        $('detail').replaceChildren(card(item, true));
        $('dialog').showModal();
      };
      body.append(meta, button);
    }

    outer.append(picture(item), body);
    return outer;
  }

  function fillFilterOptions() {
    for (const key of fields) {
      const select = $(key);
      const current = select.value;
      select.length = 1;
      for (const value of new Set(items.map((item) => item[key]).filter(Boolean))) {
        select.add(new Option(value, value));
      }
      if ([...select.options].some((o) => o.value === current)) select.value = current;
    }
  }

  function matching(query, filters, sort) {
    const clean = (value) => String(value || '').toLowerCase().replace(/[^a-z0-9]/g, '');
    const words = query.replace(/\busb[ -]+([ac])\b/gi, 'usb$1').trim().split(/\s+/).map(clean).filter(Boolean);
    const results = items.filter((item) => {
      const content = [item.name, item.category, item.description, item.campus, item.offer, item.pickup]
        .map(clean).join(' ');
      return fields.every((key) => !filters[key] || filters[key] === item[key]) &&
        words.every((word) => content.includes(word));
    });
    if (sort === 'name') results.sort((a, b) => a.name.localeCompare(b.name));
    if (sort === 'free') results.sort((a, b) => a.offer.localeCompare(b.offer));
    return results;
  }

  function setEmptyState(title, text, buttonLabel, action) {
    const empty = $('empty');
    empty.querySelector('h2').textContent = title;
    empty.querySelector('p').textContent = text;
    const btn = $('reset');
    btn.textContent = buttonLabel;
    btn.dataset.action = action;
    empty.hidden = false;
    $('grid').hidden = true;
  }

  function render() {
    if (loadState === 'loading') {
      $('count').textContent = 'Loading items…';
      setEmptyState('Loading…', 'Loading items shared by students…', 'Loading…', 'none');
      return;
    }
    if (loadState === 'error') {
      items = [];
      loadState = 'ready';
    }
    if (!items.length) {
      $('count').textContent = 'Showing 0 of 0 items';
      setEmptyState('No accessories shared yet', 'No items shared in this category yet. Be the first student to post one.', 'Share an item', 'share');
      return;
    }
    const filters = Object.fromEntries(fields.map((key) => [key, $(key).value]));
    const results = matching($('q').value, filters, $('sort').value);
    $('grid').replaceChildren(...results.map((item) => card(item)));
    $('count').textContent = 'Showing ' + results.length + ' of ' + items.length + ' items';
    if (!results.length) {
      setEmptyState('No accessories found', 'Try another keyword or clear your filters.', 'Show all items', 'clear');
    } else {
      $('empty').hidden = true;
      $('grid').hidden = false;
    }
  }

  async function loadItems() {
    loadState = 'loading';
    render();
    try {
      const rows = await fetchShelfItems('electronic-accessories');
      items = rows.map(toItem);
      loadState = 'ready';
      fillFilterOptions();
    } catch (error) {
      console.error('Could not load electronic accessories:', error);
      loadState = 'error';
    }
    render();
  }

  $('filters').onsubmit = (event) => { event.preventDefault(); render(); };
  $('q').oninput = render;
  for (const key of [...fields, 'sort']) $(key).onchange = render;
  $('filters').onreset = () => {
    $('sort').value = 'recent';
    queueMicrotask(() => { render(); $('q').focus(); });
  };
  $('reset').onclick = () => {
    const action = $('reset').dataset.action;
    if (action === 'share') window.location.assign('upload.html?shelf=electronic-accessories');
    else $('filters').reset();
  };
  $('dialog').querySelector('.close').onclick = () => $('dialog').close();
  $('dialog').onclick = (event) => { if (event.target === $('dialog')) $('dialog').close(); };
  $('dialog').addEventListener('close', () => { if (lastTrigger) lastTrigger.focus(); });

  loadItems();
})();
