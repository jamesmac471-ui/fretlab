# Guitar Practice

A static PWA: plain JavaScript modules, no build step, no dependencies.

## Run it locally

```
python -m http.server 8765 --bind 127.0.0.1
```
Then open http://127.0.0.1:8765. (It needs a server; opening index.html directly won't load the modules.)

## Put it on your iPhone

1. Host the folder on any static host (GitHub Pages, Netlify drop, Vercel). It must be **https**.
2. Open the URL in Safari → Share → **Add to Home Screen**.
3. If there's no sound, flip the ring/silent switch off.
4. In Rhythm, tap **Calibrate** once per device and per pair of headphones (Bluetooth adds delay).

## Where things are

| File | What it does |
|---|---|
| `js/app.js` | Nav bar and hash router. Each section exports `render(root, params)` and optional `cleanup()`. |
| `js/store.js` | All saved data (localStorage), streak, backup export/import. |
| `js/srs.js` | Shared spaced repetition: Leitner boxes 0-5, `record()` and `pick()`. |
| `js/music.js` | Theory and guitar maths: note spelling, keys, chords, the box rule. No DOM. |
| `js/audio.js` | Web Audio: synth voices, drums, and the lookahead `StepLoop` scheduler. |
| `js/fretboard.js` | The interactive fretboard component. |
| `js/notation.js` | Rhythm bar generator and SVG notation drawing. |
| `js/ui.js` | Tiny DOM helpers (`h()`, `svg()`, `setChildren()`, toast, segmented buttons…). |
| `js/metronome.js` | The global metronome in the top bar. |
| `js/circle.js` | Circle of fifths wheel (used in Keys and Jam). |
| `js/why.js` | "Why?" buttons and the explainer popup. |
| `js/steps-quiz.js` | Step-pattern questions for the Scales page. |
| `js/sections/*.js` | One file per page. |
| `js/data/*.js` | Licks, theory questions, song suggestions. Easy to extend. |
| `sw.js` | Offline support (network first, cache fallback). |
| `tools/make_icons.py` | Regenerates the PNG icons. |

## Adding content

- **Dictionary word:** append to `js/data/glossary.js`. It shows on the Dictionary page and is auto-underlined (tap to define) wherever it appears in explanations, prompts and feedback (`js/terms.js`).
- **Theory waterfall:** music theory terms also get a "why it matters" line and "built from" links in `js/data/theory-path.js`, which sets their order on the Dictionary page. "Leads to" links are worked out from those.
- **"Why?" card:** add an entry to `js/data/explain.js`, then use `whyButton('your-id')` anywhere.
- **Theory question:** append to `js/data/theory.js`. The first choice is the correct one; the app shuffles.
- **Lick:** append to `js/data/licks.js` using `n(string, fret, beats, { bend, h, vib, release })`.
- **New file?** Add it to the `APP_FILES` list in `sw.js` so it works offline.

## Cloud sync (Supabase)

- `js/config.js` holds the project URL and the publishable key (safe to be public).
- `js/sync.js` keeps the whole app state in one row per user. Every sync merges this device's copy with the cloud's (`js/merge.js`), so nothing is overwritten.
- `supabase/schema.sql` creates the table and the "only your own row" rules. Run it once in the SQL Editor.
- Sign in from the Sync card on Today. Without signing in, everything still works on that device only.
