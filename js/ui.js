// Small DOM helpers shared by every section.

const SVG_NS = 'http://www.w3.org/2000/svg';

function appendChildren(el, children) {
  for (const child of children.flat(Infinity)) {
    if (child == null || child === false) continue;
    el.append(child instanceof Node ? child : String(child));
  }
}

function applyProps(el, props, isSvg) {
  for (const [key, value] of Object.entries(props || {})) {
    if (value == null || value === false) continue;
    if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2), value);
    else if (key === 'class') el.setAttribute('class', value);
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value);
    else if (!isSvg && key in el) el[key] = value;          // value, checked, disabled, href…
    else el.setAttribute(key, value === true ? '' : value);
  }
}

/** h('button', { class: 'btn', onclick }, 'Label') → <button>. Props are applied after children, so <select value> works. */
export function h(tag, props, ...children) {
  const el = document.createElement(tag);
  appendChildren(el, children);
  applyProps(el, props, false);
  return el;
}

/** Like el.replaceChildren(), but accepts arrays and skips null/false (the same rules as h()). */
export function setChildren(el, ...children) {
  el.replaceChildren();
  appendChildren(el, children);
}

/** Same as h() but for SVG elements. */
export function svg(tag, props, ...children) {
  const el = document.createElementNS(SVG_NS, tag);
  appendChildren(el, children);
  applyProps(el, props, true);
  return el;
}

export function toast(message, { actionLabel, onAction, ms = 4000 } = {}) {
  const box = document.getElementById('toasts');
  const el = h('div', { class: 'toast' }, h('span', {}, message));
  if (actionLabel) {
    el.append(h('button', { class: 'link', onclick: () => { onAction(); el.remove(); } }, actionLabel));
  }
  box.append(el);
  setTimeout(() => el.remove(), ms);
}

export const clamp = (n, lo, hi) => Math.min(hi, Math.max(lo, n));
export const choice = (list) => list[Math.floor(Math.random() * list.length)];
export const range = (from, to) => Array.from({ length: to - from + 1 }, (_, i) => from + i);

export function shuffle(list) {
  const copy = [...list];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export const uid = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`);

/** Row of toggle buttons. options: [[value, label], …]. */
export function segmented(options, current, onChange) {
  const wrap = h('div', { class: 'seg', role: 'tablist' });
  for (const [value, label] of options) {
    wrap.append(h('button', {
      class: value === current ? 'active' : '',
      type: 'button',
      onclick: (e) => {
        for (const b of wrap.children) b.classList.remove('active');
        e.currentTarget.classList.add('active');
        onChange(value);
      },
    }, label));
  }
  return wrap;
}

/** Stacked bar: mastered / in progress / unseen. */
export function progressBar({ mastered, learning, unseen, total }, label = '') {
  const pct = (n) => (total ? `${(100 * n) / total}%` : '0%');
  return h('div', { class: 'progress' },
    h('div', { class: 'progress-bar' },
      h('span', { class: 'mastered', style: { width: pct(mastered) } }),
      h('span', { class: 'learning', style: { width: pct(learning) } })),
    h('div', { class: 'progress-legend' },
      label ? h('strong', {}, label + ' ') : null,
      `${mastered} mastered · ${learning} in progress · ${unseen} unseen`));
}

/** <select> from [[value, label], …]. */
export function select(options, value, onChange, props = {}) {
  return h('select', { ...props, value: String(value), onchange: (e) => onChange(e.target.value) },
    options.map(([v, label]) => h('option', { value: String(v) }, label)));
}
