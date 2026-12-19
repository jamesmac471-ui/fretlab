// "Why?" buttons: tap to open a short explainer card from data/explain.js.

import { h } from './ui.js';
import { EXPLAIN } from './data/explain.js';

/** A small "Why?" button that opens the card with this id. */
export function whyButton(id, label = 'Why?') {
  if (!EXPLAIN[id]) return null;
  return h('button', { class: 'why-btn', type: 'button', onclick: () => openWhy(id) }, `? ${label}`);
}

export function openWhy(id) {
  const card = EXPLAIN[id];
  if (!card) return;
  const dialog = h('dialog', { class: 'why' },
    h('div', { class: 'why-inner' },     // inner wrapper so a tap on the backdrop (not the card) closes it
      h('h2', { style: { marginTop: 0 } }, card.title),
      card.sections.map(([heading, text]) => h('div', { class: 'why-section' }, h('h3', {}, heading), h('p', {}, text))),
      h('button', { class: 'btn primary wide', onclick: () => dialog.close() }, 'Got it')));
  dialog.addEventListener('close', () => dialog.remove());
  // Tapping the dark backdrop closes it too.
  dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  document.body.append(dialog);
  dialog.showModal();
}
