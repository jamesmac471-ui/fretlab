// Dictionary page. The music theory terms are laid out as a path from the ground up (see
// data/theory-path.js); rhythm, technique and guitar terms sit in a separate section below.
// Search covers everything. #/glossary?term=id opens and scrolls to one entry.

import { h, setChildren } from '../ui.js';
import { GLOSSARY, GLOSSARY_BY_ID, CATEGORIES } from '../data/glossary.js';
import { THEORY, THEORY_PATH } from '../data/theory-path.js';
import { entryDetails, openTerm } from '../terms.js';

const OTHER_CATS = CATEGORIES.filter(([cat]) => GLOSSARY.some((g) => g.cat === cat && !THEORY[g.id]));

export function render(root, params) {
  const list = h('div');
  const search = h('input', {
    type: 'search', placeholder: 'Search, e.g. "fifth" or "triplet"', autocomplete: 'off',
    oninput: () => draw(search.value.trim().toLowerCase()),
  });

  const matches = (g, q) => !q || [g.term, g.short, ...(g.also || [])].some((t) => t.toLowerCase().includes(q));

  // Each entry folds open to the full explanation; its links open the popup so you can keep drilling.
  const entry = (g) => h('details', { class: 'card glossary-entry', id: `term-${g.id}` },
    h('summary', {}, h('div', {}, h('strong', {}, g.term), h('div', { class: 'muted small' }, g.short))),
    entryDetails(g.id, openTerm));

  function draw(q) {
    const theory = THEORY_PATH.map((step) => {
      const entries = step.ids.map((id) => GLOSSARY_BY_ID[id]).filter((g) => matches(g, q));
      return entries.length ? [h('h3', { class: 'path-step' }, step.title), entries.map(entry)] : null;
    });
    const other = OTHER_CATS.map(([cat, label]) => {
      const entries = GLOSSARY.filter((g) => g.cat === cat && !THEORY[g.id] && matches(g, q))
        .sort((a, b) => a.term.localeCompare(b.term));
      return entries.length ? [h('h3', { class: 'path-step' }, label), entries.map(entry)] : null;
    });

    setChildren(list,
      theory.some(Boolean) ? [
        h('h2', {}, 'Theory path'),
        h('p', { class: 'muted small' }, 'From the ground up: each idea is built from the ones above it. Open any term to see why it matters, what it\'s built from and what it leads to.'),
        theory] : null,
      other.some(Boolean) ? [h('h2', {}, 'Rhythm, technique & the guitar'), other] : null,
      !theory.some(Boolean) && !other.some(Boolean) ? h('p', { class: 'muted' }, 'No matching terms.') : null);
  }

  root.append(h('h1', {}, 'Dictionary'), search, list);
  draw('');

  // Deep link: open and scroll to one entry.
  const target = params.get('term') && document.getElementById(`term-${params.get('term')}`);
  if (target) {
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
}
