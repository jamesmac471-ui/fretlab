// Dictionary page: every term, grouped by topic, with search. #/glossary?term=id opens and scrolls to one.

import { h, setChildren } from '../ui.js';
import { GLOSSARY, GLOSSARY_BY_ID, CATEGORIES } from '../data/glossary.js';
import { openTerm } from '../terms.js';

export function render(root, params) {
  const list = h('div');
  const search = h('input', {
    type: 'search', placeholder: 'Search, e.g. "dominant" or "triplet"', autocomplete: 'off',
    oninput: () => draw(search.value.trim().toLowerCase()),
  });

  const matches = (g, q) => !q || [g.term, g.short, ...(g.also || [])].some((t) => t.toLowerCase().includes(q));

  const entry = (g) => h('details', { class: 'card glossary-entry', id: `term-${g.id}` },
    h('summary', {}, h('div', {}, h('strong', {}, g.term), h('div', { class: 'muted small' }, g.short))),
    h('p', { class: 'term-body', 'data-self': g.id }, g.body),
    g.see?.length ? h('div', { class: 'row' },
      h('span', { class: 'muted small' }, 'Related:'),
      g.see.filter((s) => GLOSSARY_BY_ID[s]).map((s) =>
        h('button', { class: 'chip', onclick: () => openTerm(s) }, GLOSSARY_BY_ID[s].term))) : null);

  function draw(q) {
    const groups = CATEGORIES.map(([cat, label]) => {
      const entries = GLOSSARY.filter((g) => g.cat === cat && matches(g, q))
        .sort((a, b) => a.term.localeCompare(b.term));
      return entries.length ? [h('h2', {}, label), entries.map(entry)] : null;
    });
    setChildren(list, groups.some(Boolean) ? groups : h('p', { class: 'muted' }, 'No matching terms.'));
  }

  root.append(
    h('h1', {}, 'Dictionary'),
    h('p', { class: 'muted small' }, 'Tap any dotted-underlined word anywhere in the app to see its definition here.'),
    search,
    list);
  draw('');

  // Deep link: open and scroll to one entry.
  const target = params.get('term') && document.getElementById(`term-${params.get('term')}`);
  if (target) {
    target.open = true;
    requestAnimationFrame(() => target.scrollIntoView({ block: 'start' }));
  }
}
