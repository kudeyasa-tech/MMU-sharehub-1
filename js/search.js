/**
 * Unified search across real student posts: study notes plus every
 * community shelf item. Grouped by shelf, with honest empty states.
 * Sources that fail (e.g. the items table before its migration is run)
 * are simply skipped — no substitute data is ever shown.
 */

import { getNotes } from "./database.js";
import { fetchShelfItems, postedLabel } from "./items.js";
import { createNoteCard, escapeHtml } from "./notes.js";

const form = document.getElementById("search-form");
const input = document.getElementById("search-q");
const results = document.getElementById("search-results");
const emptyWrap = document.getElementById("search-empty-wrap");
const emptyText = document.getElementById("search-empty-text");
const countEl = document.getElementById("search-count");

const SHELVES = [
  { key: "stationery", label: "Stationery", href: "stationery.html" },
  { key: "electronic-accessories", label: "Electronics", href: "electronic-accessories.html" },
  { key: "clothing", label: "Clothing", href: "clothing.html" },
  { key: "other", label: "Other", href: "other.html" },
  { key: "reference-books", label: "Reference Books", href: "reference-books.html" },
];

let notes = [];
let shelfItems = [];

function haystack(values) {
  return values.filter(Boolean).join(" ").toLowerCase();
}

function matches(query, values) {
  if (!query) return true;
  const text = haystack(values);
  return query.toLowerCase().split(/\s+/).filter(Boolean).every((word) => text.includes(word));
}

function initials(name) {
  return String(name || "?").split(/\s+/).filter(Boolean).slice(0, 2)
    .map((w) => w[0].toUpperCase()).join("") || "?";
}

function itemCard(item, shelfLabel) {
  const tags = [item.category, item.size ? `Size ${item.size}` : "", item.campus || ""]
    .filter(Boolean)
    .map((tag) => `<span class="tag">${escapeHtml(tag)}</span>`)
    .join("");
  const image = item.image_url
    ? `<img src="${escapeHtml(item.image_url)}" alt="${escapeHtml(item.title)}" loading="lazy" decoding="async" onerror="this.remove()">`
    : "";
  const messageUrl = `messages.html?item=${encodeURIComponent(item.shelf + ":" + item.id)}&title=${encodeURIComponent(item.title)}`;
  return `
    <article class="note-card search-item-card">
      ${image ? `<div class="search-item-card__img">${image}</div>` : ""}
      <div class="note-card__body">
        <div class="note-card__tags"><span class="tag tag--subtle">${escapeHtml(shelfLabel)}</span>${tags}</div>
        <h3 class="note-card__title">${escapeHtml(item.title)}</h3>
        <p class="note-card__description">${escapeHtml(item.description || "")}</p>
        <p class="note-card__faculty">${escapeHtml(item.condition || "")}${item.condition && item.pickup ? " · " : ""}${escapeHtml(item.pickup || "")}</p>
      </div>
      <div class="note-card__meta">
        <span class="avatar avatar--tone-0" aria-hidden="true">${escapeHtml(initials(item.uploader_name))}</span>
        <span class="note-card__uploader"><small>Shared by</small><strong>${escapeHtml(item.uploader_name || "Student")}</strong></span>
        <time class="note-card__date">${escapeHtml(postedLabel(item.created_at))}</time>
      </div>
      <div class="note-card__actions">
        <a class="btn btn-primary btn-sm" href="${escapeHtml(messageUrl)}">Message about this item</a>
      </div>
    </article>`;
}

function groupHtml(label, href, cards) {
  return `
    <section class="search-group" aria-label="${escapeHtml(label)} results">
      <div class="search-group__head">
        <h2>${escapeHtml(label)}</h2>
        <a class="text-link" href="${escapeHtml(href)}">Open shelf
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14m-5-5 5 5-5 5"/></svg>
        </a>
      </div>
      <div class="notes-grid">${cards.join("")}</div>
    </section>`;
}

function render() {
  const query = input.value.trim();
  const noteHits = notes.filter((note) => matches(query, [
    note.title, note.subject, note.faculty, note.year, note.description, note.uploader_name,
  ]));
  const groups = [];
  let totalShown = 0;

  if (noteHits.length) {
    groups.push(groupHtml("Study Notes", "browse.html", noteHits.map((n) => createNoteCard(n))));
    totalShown += noteHits.length;
  }
  for (const shelf of SHELVES) {
    const hits = shelfItems
      .filter((item) => item.shelf === shelf.key)
      .filter((item) => matches(query, [
        item.title, item.category, item.campus, item.description, item.subject, item.uploader_name, shelf.label,
      ]));
    if (hits.length) {
      groups.push(groupHtml(shelf.label, shelf.href, hits.map((item) => itemCard(item, shelf.label))));
      totalShown += hits.length;
    }
  }

  const totalAll = notes.length + shelfItems.length;
  countEl.textContent = `Showing ${totalShown} of ${totalAll} items`;
  results.innerHTML = groups.join("");

  const isEmpty = totalShown === 0;
  emptyWrap.hidden = !isEmpty;
  if (isEmpty) {
    emptyText.textContent = query
      ? `Nothing matched “${query}”. Try different keywords, or be the first student to post it.`
      : "No items have been shared yet. Be the first student to post one.";
  }
}

async function loadAll() {
  const [notesResult, ...shelfResults] = await Promise.allSettled([
    getNotes(),
    ...SHELVES.map((shelf) => fetchShelfItems(shelf.key)),
  ]);
  notes = notesResult.status === "fulfilled" ? notesResult.value : [];
  shelfItems = shelfResults.flatMap((r) => (r.status === "fulfilled" ? r.value : []));
  render();
}

input.value = new URLSearchParams(window.location.search).get("q") || "";
form?.addEventListener("submit", (event) => {
  event.preventDefault();
  render();
  const url = new URL(window.location.href);
  query_set(url, input.value.trim());
  window.history.replaceState({}, "", url);
});
function query_set(url, value) {
  if (value) url.searchParams.set("q", value);
  else url.searchParams.delete("q");
}
input?.addEventListener("input", render);

loadAll();
