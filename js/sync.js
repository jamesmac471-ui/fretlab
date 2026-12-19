// Cloud sync with Supabase. The app stays local-first: everything works offline,
// and when you're signed in the whole state is kept in one private row in the cloud.
//
// Every sync MERGES this device's copy with the cloud copy (see merge.js), so progress made
// on either side, signed in or not, is combined rather than one copy replacing the other.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { getState, onChange, replaceFromCloud } from './store.js';
import { mergeProgress, sameProgress } from './merge.js';

const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const PUSH_DELAY_MS = 4000;             // wait for a pause in activity before syncing

let client = null;
let pushTimer = null;
let running = null;                     // the sync in progress, so two never overlap
const statusListeners = new Set();
let status = { state: 'signed-out', email: null, lastSynced: null, error: null };

export const isConfigured = () => Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);
export const getStatus = () => status;

/** Get told whenever the sync status changes (for the settings card). */
export function onStatus(fn) {
  statusListeners.add(fn);
  return () => statusListeners.delete(fn);
}

function setStatus(patch) {
  status = { ...status, ...patch };
  for (const fn of statusListeners) fn(status);
}

// The Supabase library is loaded only when needed, so the app still starts offline.
async function getClient() {
  if (client) return client;
  const { createClient } = await import(SUPABASE_JS);
  client = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { auth: { persistSession: true, autoRefreshToken: true } });
  return client;
}

/** Call once at startup. Restores a saved sign-in and syncs. */
export async function initSync() {
  if (!isConfigured()) return;
  try {
    const sb = await getClient();
    const { data } = await sb.auth.getSession();
    if (data.session) {
      setStatus({ state: 'signed-in', email: data.session.user.email });
      await syncNow();
    }
  } catch {
    setStatus({ state: 'offline' });
  }
  onChange(scheduleSync);
  // Coming back to the app (e.g. after practising on another device): pull in the latest.
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') syncNow(); });
  window.addEventListener('online', () => syncNow());
}

export async function signUp(email, password) {
  const sb = await getClient();
  const { data, error } = await sb.auth.signUp({ email, password });
  if (error) throw error;
  if (!data.session) return 'Check your email and tap the confirmation link, then sign in here.';
  setStatus({ state: 'signed-in', email });
  await syncNow();
  return 'Account created and synced.';
}

export async function signIn(email, password) {
  const sb = await getClient();
  const { error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  setStatus({ state: 'signed-in', email, error: null });
  await syncNow();
}

export async function signOut() {
  const sb = await getClient();
  await sb.auth.signOut();
  setStatus({ state: 'signed-out', email: null, lastSynced: null });
}

function scheduleSync() {
  if (status.state !== 'signed-in') return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(syncNow, PUSH_DELAY_MS);
}

async function userId() {
  const sb = await getClient();
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}

/** Merge this device's progress with the cloud's, save the result in both places. */
export function syncNow() {
  if (!isConfigured() || status.state !== 'signed-in') return Promise.resolve();
  running ??= doSync().finally(() => { running = null; });
  return running;
}

async function doSync() {
  try {
    const sb = await getClient();
    const id = await userId();
    if (!id) { setStatus({ state: 'signed-out' }); return; }
    const { data: row, error } = await sb.from('progress').select('data').eq('user_id', id).maybeSingle();
    if (error) throw error;

    const local = getState();
    const merged = row ? mergeProgress(local, row.data) : local;

    if (!row || !sameProgress(merged, row.data)) {
      const { error: saveError } = await sb.from('progress').upsert({
        user_id: id,
        data: merged,
        updated_at: new Date().toISOString(),
      });
      if (saveError) throw saveError;
    }
    setStatus({ lastSynced: Date.now(), error: null });

    // The cloud had progress this device didn't: save it here and redraw the page with it.
    if (!sameProgress(merged, local)) {
      replaceFromCloud(merged);
      location.reload();
    }
  } catch (err) {
    setStatus({ error: navigator.onLine ? err.message : 'Offline: will sync later' });
  }
}
