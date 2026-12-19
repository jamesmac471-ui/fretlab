// Songs: your repertoire list with status, search, edit and undoable delete.
// Ultimate Guitar is links only: no scraping or importing.

import { h, setChildren, toast, uid, select } from '../ui.js';
import { getState, update, todayStr } from '../store.js';
import { SONG_SUGGESTIONS } from '../data/song-suggestions.js';

export const STATUSES = [
  ['want', 'Want to learn'],
  ['learning', 'Learning'],
  ['can', 'Can play'],
  ['nailed', 'Nailed it'],
];
const TUNINGS = ['Standard', 'Drop D', 'Half-step down', 'Other'];
const statusLabel = (v) => STATUSES.find(([s]) => s === v)?.[1] ?? v;

let filter = 'all';
let query = '';
let listEl = null;
let suggestionsEl = null;

export function isHttpsUrl(text) {
  try {
    return new URL(text).protocol === 'https:';
  } catch {
    return false;
  }
}

const songs = () => getState().songs;

export function render(root) {
  listEl = h('div');
  suggestionsEl = h('div', { class: 'card' });

  const filters = h('div', { class: 'row' },
    [['all', 'All'], ...STATUSES].map(([value, label]) =>
      h('button', {
        class: `chip${filter === value ? ' on' : ''}`,
        onclick: (e) => {
          filter = value;
          for (const c of filters.children) c.classList.remove('on');
          e.currentTarget.classList.add('on');
          renderList();
        },
      }, label)));

  root.append(
    h('div', { class: 'row spread' },
      h('h1', {}, 'Songs'),
      h('button', { class: 'btn primary', onclick: () => openEditor(null) }, '+ Add song')),
    h('input', {
      type: 'search', placeholder: 'Search title or artist', value: query,
      oninput: (e) => { query = e.target.value; renderList(); },
    }),
    h('div', { style: { margin: '10px 0' } }, filters),
    listEl,
    h('h2', {}, 'Quick add'),
    suggestionsEl,
  );
  renderList();
}

function renderList() {
  const q = query.trim().toLowerCase();
  const order = STATUSES.map(([s]) => s);
  const shown = songs()
    .filter((s) => filter === 'all' || s.status === filter)
    .filter((s) => !q || `${s.title} ${s.artist}`.toLowerCase().includes(q))
    .sort((a, b) => order.indexOf(a.status) - order.indexOf(b.status) || a.title.localeCompare(b.title));

  setChildren(listEl,
    shown.length ? shown.map(songCard) : h('p', { class: 'muted' }, songs().length ? 'No songs match.' : 'No songs yet. Add one, or tap a suggestion below.'));
  renderSuggestions();
}

function songCard(song) {
  const meta = [
    song.key && `Key ${song.key}`,
    song.capo ? `Capo ${song.capo}` : null,
    song.tuning && song.tuning !== 'Standard' ? (song.tuning === 'Other' ? song.tuningOther || 'Other tuning' : song.tuning) : null,
    song.lastPracticed ? `Practiced ${song.lastPracticed}` : 'Not practiced yet',
  ].filter(Boolean).join(' · ');

  return h('div', { class: 'card song' },
    h('div', { class: 'row spread' },
      h('div', {},
        h('div', { class: 'title' }, song.title),
        h('div', { class: 'meta' }, song.artist || '')),
      h('span', { class: `pill ${song.status}` }, statusLabel(song.status))),
    h('div', { class: 'meta' }, meta),
    song.notes ? h('div', { class: 'notes' }, song.notes) : null,
    h('div', { class: 'row' },
      isHttpsUrl(song.tabUrl) ? h('a', { class: 'btn', href: song.tabUrl, target: '_blank', rel: 'noopener noreferrer' }, 'Tab ↗') : null,
      h('button', { class: 'btn', onclick: () => practicedToday(song.id) }, 'Practiced today'),
      h('button', { class: 'btn', onclick: () => openEditor(song) }, 'Edit'),
      h('button', { class: 'btn danger', onclick: () => remove(song.id) }, 'Delete')));
}

function practicedToday(id) {
  update((st) => {
    const song = st.songs.find((s) => s.id === id);
    song.lastPracticed = todayStr();
    song.updatedAt = Date.now();
  });
  renderList();
}

// Deleted ids are remembered so cloud sync doesn't bring the song back from another device's copy.
function remove(id) {
  const index = songs().findIndex((s) => s.id === id);
  const [removed] = songs().slice(index, index + 1);
  update((st) => {
    st.songs.splice(index, 1);
    st.deletedSongs.push(id);
  });
  renderList();
  toast(`Deleted "${removed.title}"`, {
    actionLabel: 'Undo',
    onAction: () => {
      update((st) => {
        st.songs.splice(index, 0, { ...removed, updatedAt: Date.now() });
        st.deletedSongs = st.deletedSongs.filter((d) => d !== id);
      });
      renderList();
    },
  });
}

function addSuggestion(suggestion) {
  update((st) => st.songs.push({ id: uid(), status: 'want', capo: 0, tuning: 'Standard', key: '', notes: '', tabUrl: '', ...suggestion, updatedAt: Date.now() }));
  toast(`Added "${suggestion.title}"`);
  renderList();
}

function renderSuggestions() {
  const have = new Set(songs().map((s) => s.title.toLowerCase()));
  const remaining = SONG_SUGGESTIONS.filter((s) => !have.has(s.title.toLowerCase()));
  setChildren(suggestionsEl,
    remaining.length
      ? remaining.map((s) => h('div', { class: 'suggestion' },
          h('div', {},
            h('strong', {}, s.title), h('span', { class: 'muted' }, ` · ${s.artist}`),
            s.notes ? h('div', { class: 'muted small' }, s.notes) : null),
          h('button', { class: 'btn', 'aria-label': `Add ${s.title}`, onclick: () => addSuggestion(s) }, '+')))
      : h('p', { class: 'muted' }, 'All suggestions added.'));
}

// ---------- Add / edit dialog ----------

function openEditor(song) {
  const draft = song
    ? { ...song }
    : { id: uid(), title: '', artist: '', key: '', capo: 0, tuning: 'Standard', tuningOther: '', status: 'want', notes: '', tabUrl: '', lastPracticed: '' };

  const field = (label, input) => h('label', { class: 'field' }, label, input);
  const text = (name, props = {}) => h('input', { type: 'text', value: draft[name] ?? '', oninput: (e) => { draft[name] = e.target.value; }, ...props });

  const otherTuning = text('tuningOther', { placeholder: 'e.g. DADGAD' });
  const showOther = () => otherTuning.parentElement.classList.toggle('hidden', draft.tuning !== 'Other');
  const error = h('div', { class: 'bad small' });

  const dialog = h('dialog', {},
    h('form', {
      class: 'stack',
      onsubmit: (e) => {
        e.preventDefault();
        if (!draft.title.trim()) { error.textContent = 'Title is required.'; return; }
        if (draft.tabUrl && !isHttpsUrl(draft.tabUrl)) { error.textContent = 'Tab link must start with https://'; return; }
        save(draft, Boolean(song));
        dialog.close();
      },
    },
      h('h2', { style: { margin: 0 } }, song ? 'Edit song' : 'Add song'),
      field('Title', text('title', { required: true })),
      field('Artist', text('artist')),
      h('div', { class: 'grid-2' },
        field('Key', text('key', { placeholder: 'e.g. A, F#m' })),
        field('Capo', h('input', { type: 'number', min: 0, max: 12, value: draft.capo, oninput: (e) => { draft.capo = Number(e.target.value) || 0; } }))),
      field('Tuning', select(TUNINGS.map((t) => [t, t]), draft.tuning, (v) => { draft.tuning = v; showOther(); })),
      field('Other tuning', otherTuning),
      field('Status', select(STATUSES, draft.status, (v) => { draft.status = v; })),
      field('Tab link (https only)', text('tabUrl', { type: 'url', placeholder: 'https://…' })),
      field('Last practiced', h('input', { type: 'date', value: draft.lastPracticed || '', oninput: (e) => { draft.lastPracticed = e.target.value; } })),
      field('Notes', h('textarea', { value: draft.notes || '', oninput: (e) => { draft.notes = e.target.value; } })),
      error,
      h('div', { class: 'row' },
        h('button', { class: 'btn primary', type: 'submit' }, 'Save'),
        h('button', { class: 'btn', type: 'button', onclick: () => dialog.close() }, 'Cancel'))));

  dialog.addEventListener('close', () => dialog.remove());
  document.body.append(dialog);
  showOther();
  dialog.showModal();
}

function save(draft, isEdit) {
  draft.updatedAt = Date.now();
  update((st) => {
    if (isEdit) {
      const i = st.songs.findIndex((s) => s.id === draft.id);
      st.songs[i] = draft;
    } else {
      st.songs.push(draft);
    }
  });
  renderList();
}
