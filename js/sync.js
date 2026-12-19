// Cloud sync with Supabase. The app stays local-first: everything works offline,
// and when you're signed in the whole state is copied to one private row in the cloud.
//
// Rule: the copy with the newest change wins (compared by updatedAt).
// The first time a device signs in and the cloud already has data, it asks which copy to keep.

import { SUPABASE_URL, SUPABASE_ANON_KEY } from './config.js';
import { getState, onChange, replaceFromCloud } from './store.js';

const SUPABASE_JS = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm';
const PUSH_DELAY_MS = 4000;             // wait for a pause in activity before uploading
const META_KEY = 'fretlab-sync';        // per-device info, not synced

let client = null;
let pushTimer = null;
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

const readMeta = () => JSON.parse(localStorage.getItem(META_KEY) || '{}');
const writeMeta = (patch) => localStorage.setItem(META_KEY, JSON.stringify({ ...readMeta(), ...patch }));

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
  onChange(schedulePush);
  // Coming back to the app (e.g. after practising on another device): pull the latest.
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
  writeMeta({ lastSynced: null });
  setStatus({ state: 'signed-out', email: null, lastSynced: null });
}

function schedulePush() {
  if (status.state !== 'signed-in') return;
  clearTimeout(pushTimer);
  pushTimer = setTimeout(() => push().catch(() => setStatus({ error: 'Offline: will sync later' })), PUSH_DELAY_MS);
}

async function userId() {
  const sb = await getClient();
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}

async function push() {
  const sb = await getClient();
  const id = await userId();
  if (!id) return;
  const local = getState();
  const { error } = await sb.from('progress').upsert({
    user_id: id,
    data: local,
    updated_at: new Date(local.updatedAt || Date.now()).toISOString(),
  });
  if (error) throw error;
  markSynced();
}

function markSynced() {
  const lastSynced = Date.now();
  writeMeta({ lastSynced });
  setStatus({ lastSynced, error: null });
}

/** Compare local and cloud copies and move the newer one across. */
export async function syncNow() {
  if (!isConfigured() || status.state !== 'signed-in') return;
  try {
    const sb = await getClient();
    const id = await userId();
    if (!id) { setStatus({ state: 'signed-out' }); return; }
    const { data: row, error } = await sb.from('progress').select('data').eq('user_id', id).maybeSingle();
    if (error) throw error;

    const local = getState();
    if (!row) return await push();                       // first device: upload

    const remote = row.data;
    const firstSyncHere = !readMeta().lastSynced;
    if (firstSyncHere && (local.updatedAt || 0) > (remote.updatedAt || 0)) {
      // This device has newer changes, but it has never synced: don't silently overwrite the cloud.
      const keepDevice = confirm('Your cloud account already has progress from another device.\n\nOK = keep THIS device\'s progress (replaces the cloud copy)\nCancel = use the cloud copy here');
      if (keepDevice) return await push();
      return takeRemote(remote);
    }
    if ((remote.updatedAt || 0) > (local.updatedAt || 0)) return takeRemote(remote);
    if ((local.updatedAt || 0) > (remote.updatedAt || 0)) return await push();
    markSynced();                                         // already identical
  } catch (err) {
    setStatus({ error: navigator.onLine ? err.message : 'Offline: will sync later' });
  }
}

// Use the cloud copy, then reload so every page shows it.
function takeRemote(remote) {
  replaceFromCloud(remote);
  markSynced();
  location.reload();
}
