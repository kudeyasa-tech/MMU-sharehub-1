'use strict';

/* MMU ShareHub — Other page listings and filters. */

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

const LISTINGS = [
  { id: 'o1', category: 'everyday', title: 'Insulated water bottle, 750 ml', description: 'Stainless steel, keeps drinks cold through a long lecture. Clean, with no leaks or dents.', condition: 'Like new', availability: 'free', image: '', student: { name: 'Lina A.', info: 'Computing, Year 1' }, posted: 'Today' },
  { id: 'o2', category: 'everyday', title: 'Compact folding umbrella', description: 'Small enough for a backpack and handy during sudden rain between blocks. Opens and closes smoothly.', condition: 'Good', availability: 'both', wanted: 'A phone stand or small notebook', image: '', student: { name: 'Omar K.', info: 'Engineering, Year 2' }, posted: '2 days ago' },
  { id: 'o3', category: 'everyday', title: 'Lunch box with cutlery', description: 'Two compartments with a fork and spoon included. Well used but washed and in good shape.', condition: 'Good', availability: 'free', image: '', student: { name: 'Nour H.', info: 'Law, Year 1' }, posted: 'Yesterday' },
  { id: 'o4', category: 'everyday', title: 'Reusable face masks, pack of 4', description: 'Washable cotton masks in assorted colours. Worn a handful of times and freshly laundered.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Sara M.', info: 'Business, Year 3' }, posted: '1 week ago' },

  { id: 'o5', category: 'bags', title: 'Canvas tote bag', description: 'Sturdy bag for carrying books between classes. Lightly used, with no tears or stains.', condition: 'Good', availability: 'free', image: '', student: { name: 'Maya S.', info: 'Design, Year 1' }, posted: 'Today' },
  { id: 'o6', category: 'bags', title: 'Padded laptop sleeve, 14 inch', description: 'Slim sleeve with a front pocket for a charger. Fits most 13 to 14 inch laptops.', condition: 'Like new', availability: 'exchange', wanted: 'A 15 inch sleeve or a small backpack', image: '', student: { name: 'Adam R.', info: 'Computing, Year 2' }, posted: '3 days ago' },
  { id: 'o7', category: 'bags', title: 'Small daypack', description: 'Lightweight backpack with two zip pockets. Some wear on the straps, zips work well.', condition: 'Fair', availability: 'both', wanted: 'A reusable water bottle', image: '', student: { name: 'Yusuf T.', info: 'Architecture, Year 2' }, posted: '5 days ago' },

  { id: 'o8', category: 'home', title: 'LED desk lamp', description: 'Adjustable lamp with three brightness settings. Perfect for late-night study in a shared room.', condition: 'Good', availability: 'exchange', wanted: 'A small desk fan or extension cord', image: '', student: { name: 'Hana B.', info: 'Education, Year 2' }, posted: 'Today' },
  { id: 'o9', category: 'home', title: 'Fleece blanket, single bed', description: 'Soft and warm, freshly washed. A few small marks that are barely visible.', condition: 'Like new', availability: 'free', image: '', student: { name: 'Leen G.', info: 'Medicine, Year 1' }, posted: '2 days ago' },
  { id: 'o10', category: 'home', title: 'Storage boxes, set of 3', description: 'Foldable fabric boxes in neutral colours. Ideal for keeping a desk or wardrobe tidy.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Karim D.', info: 'Science, Year 3' }, posted: '1 week ago' },

  { id: 'o11', category: 'sports', title: 'Yoga mat, 6 mm', description: 'Good grip and light signs of use. Comes with a simple carrying strap.', condition: 'Good', availability: 'both', wanted: 'Resistance bands', image: '', student: { name: 'Dana F.', info: 'Psychology, Year 2' }, posted: '4 days ago' },
  { id: 'o12', category: 'sports', title: 'Adjustable dumbbells, pair', description: 'A compact set that adjusts up to 10 kg each. Slight scratches on the plates only.', condition: 'Good', availability: 'exchange', wanted: 'A skipping rope or gym bag', image: '', student: { name: 'Ali J.', info: 'Engineering, Year 1' }, posted: '6 days ago' },
  { id: 'o13', category: 'sports', title: 'Football, size 5', description: 'Holds air well and has plenty of life left. Great for a casual game on the field.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Tariq L.', info: 'Business, Year 3' }, posted: '1 week ago' },

  { id: 'o14', category: 'campus', title: 'Cork notice board, A3', description: 'Neat frame with a few pin marks. Useful for timetables, reminders and photos.', condition: 'Good', availability: 'free', image: '', student: { name: 'Jana O.', info: 'Design, Year 2' }, posted: 'Yesterday' },
  { id: 'o15', category: 'campus', title: 'Poster frames, A3 (2)', description: 'Simple black frames with clear fronts. One clip is missing but they still hang fine.', condition: 'Like new', availability: 'both', wanted: 'A whiteboard marker set', image: '', student: { name: 'Faisal W.', info: 'Architecture, Year 1' }, posted: '3 days ago' },
  { id: 'o16', category: 'campus', title: 'Foldable laundry basket', description: 'Lightweight and easy to store when not in use. Clean and ready to go.', condition: 'Fair', availability: 'free', image: '', student: { name: 'Mina E.', info: 'Law, Year 2' }, posted: '5 days ago' },
  { id: 'o17', category: 'campus', title: 'Small desk fan', description: 'Quiet on the low setting and folds flat for travel. Ideal for a warm study room.', condition: 'Good', availability: 'exchange', wanted: 'An LED desk lamp', image: '', student: { name: 'Zaid P.', info: 'Computing, Year 3' }, posted: 'Today' }
];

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
    const haystack = [
      listing.title, listing.description, listing.wanted,
      listing.student.name, listing.student.info,
      listing.condition, categoryOf(listing.category).name
    ].join(' ').toLowerCase();
    return haystack.includes(query);
  }

  function renderTabs() {
    tabs.innerHTML = CATEGORIES.map((category) => {
      const count = LISTINGS.filter((listing) => listing.category === category.id && matchesFilters(listing, true)).length;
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
      ? `<img src="${esc(listing.image)}" alt="${esc(listing.title)}" loading="lazy">`
      : `<svg viewBox="0 0 24 24" aria-hidden="true">${ICONS[category.icon]}</svg>`;
    const level = CONDITIONS.indexOf(listing.condition);
    const filled = level < 0 ? 0 : CONDITIONS.length - level;
    const dots = CONDITIONS.map((_, index) => `<i class="${index < filled ? 'on' : ''}"></i>`).join('');
    const firstName = String(listing.student.name).split(' ')[0];

    return `<article class="oth-card">` +
      `<div class="oth-img"><span class="oth-badge is-${esc(listing.availability)}">${esc(AVAILABILITY[listing.availability])}</span>${image}</div>` +
      `<div class="oth-body">` +
        `<h2 class="oth-name">${esc(listing.title)}</h2>` +
        `<p class="oth-text">${esc(listing.description)}</p>` +
        `<div class="oth-meta">` +
          `<span class="oth-cond" title="Condition"><span class="oth-dots" aria-hidden="true">${dots}</span>${esc(listing.condition)}</span>` +
          (listing.wanted ? `<span class="oth-want">Wants: <b>${esc(listing.wanted)}</b></span>` : '') +
        `</div>` +
        `<div class="oth-foot">` +
          `<span class="oth-avatar" aria-hidden="true">${esc(initials(listing.student.name))}</span>` +
          `<div class="oth-who"><strong>${esc(listing.student.name)}</strong><span>${esc(listing.student.info)}${listing.posted ? ' · ' + esc(listing.posted) : ''}</span></div>` +
          `<button class="btn btn-ghost btn-sm" type="button" data-contact="${esc(listing.id)}" data-demo-action="contact" data-demo-title="${esc(listing.title)}" aria-label="Contact ${esc(firstName)} about ${esc(listing.title)}">Contact</button>` +
        `</div>` +
      `</div>` +
    `</article>`;
  }

  function renderGrid() {
    const category = categoryOf(active);
    const list = LISTINGS.filter((listing) => matchesFilters(listing, false));
    desc.textContent = `${category.desc} ${list.length} ${list.length === 1 ? 'listing' : 'listings'}.`;
    grid.innerHTML = list.length
      ? list.map(renderCard).join('')
      : '<p class="oth-empty"><strong>No listings match yet.</strong> Try another category, clear the search, or <a href="upload.html">post an item</a> of your own.</p>';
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

  grid.addEventListener('click', (event) => {
    const button = event.target.closest('[data-contact]');
    if (!button) return;
    const listing = LISTINGS.find((item) => item.id === button.dataset.contact);
    root.dispatchEvent(new CustomEvent('other:contact', { bubbles: true, detail: { listing } }));
  });

  const count = document.querySelector('[data-other-count]');
  if (count) count.textContent = `${LISTINGS.length} community listings`;

  render();
}
