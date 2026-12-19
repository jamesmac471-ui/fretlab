// Tap-to-define: any dictionary term inside explanation text becomes a dotted-underlined button
// that opens a popup with its definition. Works on every page without the pages knowing about it:
// a MutationObserver watches for new text in the containers listed in LINKABLE.

import { h } from './ui.js';
import { GLOSSARY, GLOSSARY_BY_ID } from './data/glossary.js';
import { THEORY, leadsTo } from './data/theory-path.js';

// Text inside these gets linked. Answer buttons, links and inputs are never touched.
const LINKABLE = '.explain, .feedback, .tap-caption, .why-section p, .prompt, .term-body, [data-terms]';
const SKIP = 'button, a, input, select, textarea, svg, label, .term';

// Every spelling → entry id, longest first so "dominant 7 chord" wins over "dominant 7".
const SPELLINGS = GLOSSARY
  .filter((g) => g.link !== false)
  .flatMap((g) => [g.term, ...(g.also || [])].map((text) => ({ text, id: g.id })))
  .sort((a, b) => b.text.length - a.text.length);
const ID_BY_SPELLING = new Map(SPELLINGS.map((s) => [s.text.toLowerCase(), s.id]));

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
// Match whole words only: not preceded or followed by a letter or digit.
const PATTERN = new RegExp(`(?<![\\p{L}\\p{N}])(${SPELLINGS.map((s) => escapeRe(s.text)).join('|')})(?![\\p{L}\\p{N}])`, 'giu');

/**
 * Wrap terms found in the text of `container`, linking each term once per container.
 * A container with data-self="id" (a definition) doesn't link to its own entry.
 */
export function linkTerms(container) {
  const seen = new Set([...container.querySelectorAll('.term')].map((el) => el.dataset.term));
  if (container.dataset.self) seen.add(container.dataset.self);

  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode: (node) => (node.parentElement.closest(SKIP) ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_ACCEPT),
  });
  const textNodes = [];
  while (walker.nextNode()) textNodes.push(walker.currentNode);

  for (const node of textNodes) {
    const text = node.nodeValue;
    const parts = [];
    let last = 0;
    for (const match of text.matchAll(PATTERN)) {
      const id = ID_BY_SPELLING.get(match[0].toLowerCase());
      if (!id || seen.has(id)) continue;
      seen.add(id);
      parts.push(text.slice(last, match.index), termButton(match[0], id));
      last = match.index + match[0].length;
    }
    if (!parts.length) continue;
    parts.push(text.slice(last));
    node.replaceWith(...parts);
  }
}

const termButton = (label, id) => h('button', { type: 'button', class: 'term', 'data-term': id }, label);

const chips = (label, ids, onPick) => (ids.length
  ? h('div', { class: 'term-links' },
      h('span', { class: 'term-links-label' }, label),
      ids.map((id) => h('button', { class: 'chip', onclick: () => onPick(id) }, GLOSSARY_BY_ID[id].term)))
  : null);

/**
 * The explanation of one entry: why it matters, what it is, and the waterfall links
 * (Built from = one level down, Leads to = one level up). onPick(id) is called when a link is tapped.
 * Used by the popup and the Dictionary page.
 */
export function entryDetails(id, onPick) {
  const g = GLOSSARY_BY_ID[id];
  const theory = THEORY[id];
  const valid = (ids) => (ids || []).filter((x) => GLOSSARY_BY_ID[x]);
  const body = h('p', { class: 'term-body', 'data-self': id }, g.body);
  linkTerms(body);
  return [
    theory ? h('div', { class: 'term-why' }, h('span', { class: 'term-links-label' }, 'Why it matters'), h('p', {}, theory.why)) : null,
    body,
    theory ? chips('Built from ↓', valid(theory.builds), onPick) : null,
    theory ? chips('Leads to ↑', valid(leadsTo(id)), onPick) : null,
    theory ? null : chips('Related', valid(g.see), onPick),
  ];
}

/** Open the definition popup. Links inside it move within the same popup, with a Back button. */
export function openTerm(id) {
  const dialog = h('dialog', { class: 'why term-dialog' });
  const history = [];

  const show = (entryId) => {
    const g = GLOSSARY_BY_ID[entryId];
    if (!g) return;
    history.push(entryId);
    const back = history.length > 1
      ? h('button', { class: 'link', style: { padding: 0 }, onclick: () => { history.pop(); show(history.pop()); } },
          `‹ ${GLOSSARY_BY_ID[history.at(-2)].term}`)
      : null;
    dialog.replaceChildren(h('div', { class: 'why-inner' },
      back,
      h('h2', { style: { marginTop: back ? '4px' : 0 } }, g.term),
      h('p', {}, h('strong', {}, g.short)),
      entryDetails(entryId, show),
      h('div', { class: 'row', style: { marginTop: '14px' } },
        h('button', { class: 'btn primary', onclick: () => dialog.close() }, 'Got it'),
        h('a', { class: 'btn', href: `#/glossary?term=${entryId}`, onclick: () => dialog.close() }, '📚 Dictionary'))));
    dialog.scrollTop = 0;
  };

  show(id);
  // Underlined words inside the popup move within it too, instead of stacking another popup.
  dialog.addEventListener('click', (e) => {
    if (e.target === dialog) return dialog.close();
    const term = e.target.closest('.term');
    if (!term) return;
    e.stopPropagation();          // keep the page-wide handler from opening a second popup
    show(term.dataset.term);
  });
  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  dialog.showModal();
}

/** Call once at startup: link terms in everything that appears, and handle taps on them. */
export function initTerms() {
  document.addEventListener('click', (e) => {
    const term = e.target.closest('.term');
    if (term) openTerm(term.dataset.term);
  });

  const scan = (node) => {
    const el = node.nodeType === Node.TEXT_NODE ? node.parentElement : node;
    if (!(el instanceof Element)) return;
    const containers = new Set(el.querySelectorAll(LINKABLE));
    const outer = el.closest(LINKABLE);
    if (outer) containers.add(outer);
    containers.forEach((c) => linkTerms(c));
  };
  new MutationObserver((mutations) => {
    for (const m of mutations) m.addedNodes.forEach(scan);
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
}
