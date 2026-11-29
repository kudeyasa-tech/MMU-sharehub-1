'use strict';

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

const LISTINGS = [
  { id: 'l1', category: 'writing', title: 'Gel pens, 8 colors', description: 'Barely used, all still write smoothly. Bought for a project and no longer need them.', condition: 'Like new', availability: 'free', image: '', student: { name: 'Lina A.', info: 'Computing, Year 1' }, posted: 'Today' },
  { id: 'l2', category: 'writing', title: 'Mechanical pencils (3) with spare leads', description: '0.5 mm pencils and two tubes of lead. One grip is a little worn.', condition: 'Good', availability: 'exchange', wanted: 'A scientific calculator cover or graph paper', image: '', student: { name: 'Omar K.', info: 'Engineering, Year 2' }, posted: '2 days ago' },
  { id: 'l3', category: 'writing', title: 'Highlighters, set of 5', description: 'Pastel colors. Two are still full, the rest are about half used.', condition: 'Good', availability: 'both', wanted: 'Sticky notes or index tabs', image: '', student: { name: 'Sara M.', info: 'Business, Year 3' }, posted: '4 days ago' },
  { id: 'l4', category: 'writing', title: 'Colored pencils, 24 pack', description: 'Used a few times for art class. Some are shorter, none are broken.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Yusuf T.', info: 'Design, Year 2' }, posted: '1 week ago' },

  { id: 'l5', category: 'paper', title: 'A5 notebooks (2), mostly blank', description: 'Lined, 80 pages each. First few pages have notes torn out.', condition: 'Good', availability: 'free', image: '', student: { name: 'Nour H.', info: 'Law, Year 1' }, posted: 'Today' },
  { id: 'l6', category: 'paper', title: 'Sketchbook A4, half used', description: 'Thick paper, suitable for pencil and ink. Last 40 pages are clean.', condition: 'Good', availability: 'exchange', wanted: 'Drawing pencils or a kneaded eraser', image: '', student: { name: 'Adam R.', info: 'Architecture, Year 2' }, posted: '3 days ago' },
  { id: 'l7', category: 'paper', title: 'Sticky notes and index tabs bundle', description: 'Assorted sizes, around 10 pads in total. Some pads are partly used.', condition: 'Fair', availability: 'both', wanted: 'Any pens that work', image: '', student: { name: 'Maya S.', info: 'Medicine, Year 1' }, posted: '5 days ago' },
  { id: 'l8', category: 'paper', title: 'Loose printer paper, about 150 sheets', description: 'Clean A4 sheets in a folder. Good for drafts and printing.', condition: 'Like new', availability: 'free', image: '', student: { name: 'Karim D.', info: 'Computing, Year 3' }, posted: '1 week ago' },

  { id: 'l9', category: 'desk', title: 'Stapler with box of staples', description: 'Works well, no jams. The box is about two thirds full.', condition: 'Good', availability: 'free', image: '', student: { name: 'Hana B.', info: 'Business, Year 2' }, posted: 'Yesterday' },
  { id: 'l10', category: 'desk', title: '30 cm ruler and small set square', description: 'Clear plastic, no cracks. Handy for drawing and technical work.', condition: 'Like new', availability: 'exchange', wanted: 'Compass or protractor', image: '', student: { name: 'Ali J.', info: 'Engineering, Year 1' }, posted: '3 days ago' },
  { id: 'l11', category: 'desk', title: 'Scissors and two rolls of tape', description: 'Medium scissors that cut cleanly, plus clear tape and masking tape.', condition: 'Good', availability: 'both', wanted: 'Paper clips or binder clips', image: '', student: { name: 'Dana F.', info: 'Education, Year 2' }, posted: '6 days ago' },
  { id: 'l12', category: 'desk', title: 'Binder clips and paper clips, mixed', description: 'A big handful in different sizes, stored in a small tin.', condition: 'Good', availability: 'free', image: '', student: { name: 'Zaid P.', info: 'Science, Year 3' }, posted: '1 week ago' },

  { id: 'l13', category: 'correction', title: 'Correction tape (2 rolls)', description: 'One is new, the other is about half used. Both work fine.', condition: 'Like new', availability: 'free', image: '', student: { name: 'Rima N.', info: 'Law, Year 2' }, posted: 'Today' },
  { id: 'l14', category: 'correction', title: 'Erasers and metal sharpener', description: 'Three soft erasers and a double-hole sharpener with a spare blade.', condition: 'Good', availability: 'both', wanted: 'HB pencils', image: '', student: { name: 'Tariq L.', info: 'Design, Year 1' }, posted: '2 days ago' },
  { id: 'l15', category: 'correction', title: 'Correction fluid, 2 bottles', description: 'Both have brushes that still work. One is nearly full.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Leen G.', info: 'Business, Year 3' }, posted: '5 days ago' },

  { id: 'l16', category: 'storage', title: 'Canvas pencil case', description: 'Large with two zip compartments. Clean inside, small ink mark on the outside.', condition: 'Good', availability: 'free', image: '', student: { name: 'Mina E.', info: 'Architecture, Year 1' }, posted: 'Yesterday' },
  { id: 'l17', category: 'storage', title: 'Desk organizer with 4 slots', description: 'Fits pens, scissors and a phone. Light scratches on the base.', condition: 'Fair', availability: 'exchange', wanted: 'A notebook or desk lamp', image: '', student: { name: 'Faisal W.', info: 'Computing, Year 2' }, posted: '4 days ago' },
  { id: 'l18', category: 'storage', title: 'Pen holder cup and document folders (5)', description: 'Metal mesh holder plus five A4 snap folders in different colors.', condition: 'Like new', availability: 'both', wanted: 'Highlighters', image: '', student: { name: 'Jana O.', info: 'Medicine, Year 2' }, posted: '1 week ago' }
];

const ICONS = {
  pen: '<path d="M4 20l1-4L17 4l3 3L8 19z"/><path d="M14 7l3 3"/>',
  paper: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 8h6M9 12h6M9 16h3"/>',
  ruler: '<rect x="3" y="8" width="18" height="8" rx="1.5"/><path d="M7 8v3M11 8v4M15 8v3M19 8v4"/>',
  eraser: '<path d="M4 16l8-9 8 8-4 4H8z"/><path d="M9 11l7 7"/>',
  box: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>'
};

const root = document.getElementById('stationery');
const tabs = root.querySelector('#stn-tabs');
const chips = root.querySelector('#stn-chips');
const grid = root.querySelector('#stn-grid');
const desc = root.querySelector('#stn-desc');
const search = root.querySelector('#stn-q');
let active = CATEGORIES[0].id;
let avail = 'all';

function esc(value) {
  return String(value == null ? '' : value).replace(/[&<>"']/g, (char) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[char]);
}

function categoryOf(id) {
  return CATEGORIES.find((category) => category.id === id);
}

function initials(name) {
  return String(name).split(/\s+/).filter(Boolean).slice(0, 2)
    .map((word) => word[0].toUpperCase()).join('');
}

function matchesFilters(listing, ignoreCategory) {
  if (!ignoreCategory && listing.category !== active) return false;
  if (avail !== 'all' && listing.availability !== avail && listing.availability !== 'both') return false;
  const query = search.value.trim().toLowerCase();
  if (!query) return true;
  const haystack = [listing.title, listing.description, listing.wanted, listing.student.name, listing.student.info]
    .join(' ').toLowerCase();
  return haystack.includes(query);
}

function renderTabs() {
  tabs.innerHTML = CATEGORIES.map((category) => {
    const count = LISTINGS.filter((listing) => listing.category === category.id && matchesFilters(listing, true)).length;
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
    ? `<img src="${esc(listing.image)}" alt="${esc(listing.title)}" loading="lazy">`
    : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg>`;
  const level = CONDITIONS.indexOf(listing.condition);
  const filled = level < 0 ? 0 : CONDITIONS.length - level;
  const dots = CONDITIONS.map((_, index) => `<i class="${index < filled ? 'on' : ''}"></i>`).join('');
  const firstName = String(listing.student.name).split(' ')[0];

  return `<article class="stn-card">` +
    `<div class="stn-img"><span class="stn-avail is-${esc(listing.availability)}">${esc(AVAILABILITY[listing.availability])}</span>${image}</div>` +
    `<div class="stn-body">` +
      `<h2 class="stn-name">${esc(listing.title)}</h2>` +
      `<p class="stn-text">${esc(listing.description)}</p>` +
      `<div class="stn-meta">` +
        `<span class="stn-cond" title="Condition"><span class="stn-dots" aria-hidden="true">${dots}</span>${esc(listing.condition)}</span>` +
        (listing.wanted ? `<span class="stn-want">Wants: <b>${esc(listing.wanted)}</b></span>` : '') +
      `</div>` +
      `<div class="stn-foot">` +
        `<span class="stn-avatar" aria-hidden="true">${esc(initials(listing.student.name))}</span>` +
        `<div class="stn-who"><strong>${esc(listing.student.name)}</strong><span>${esc(listing.student.info)}${listing.posted ? ' · ' + esc(listing.posted) : ''}</span></div>` +
        `<button class="btn btn-ghost btn-sm" type="button" data-contact="${esc(listing.id)}" aria-label="Contact ${esc(firstName)} about ${esc(listing.title)}">Contact</button>` +
      `</div>` +
    `</div>` +
  `</article>`;
}

function renderGrid() {
  const category = categoryOf(active);
  const list = LISTINGS.filter((listing) => matchesFilters(listing, false));
  desc.textContent = `${category.desc} ${list.length} ${list.length === 1 ? 'listing' : 'listings'}.`;
  grid.innerHTML = list.length
    ? list.map((listing) => renderCard(listing, category)).join('')
    : '<p class="stn-empty">No listings match yet. Try another category, clear the search, or post an item of your own.</p>';
}

function render() {
  renderTabs();
  renderChips();
  renderGrid();
}

function selectCategory(id, focusTab) {
  active = id;
  render();
  if (focusTab) tabs.querySelector(`[data-cat="${id}"]`).focus();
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

grid.addEventListener('click', (event) => {
  const button = event.target.closest('[data-contact]');
  if (!button) return;
  const listing = LISTINGS.find((item) => item.id === button.dataset.contact);
  root.dispatchEvent(new CustomEvent('stationery:contact', { bubbles: true, detail: { listing } }));
  if (listing.contact) window.open(listing.contact, '_blank', 'noopener');
});

root.querySelector('#stn-post').addEventListener('click', () => {
  root.dispatchEvent(new CustomEvent('stationery:post-item', { bubbles: true, detail: { category: active } }));
});

render();
