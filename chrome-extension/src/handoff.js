// Passes one file from the popup to the full-tab studio. A popup closes the moment it loses
// focus, which would kill a long video job, so video work runs in a tab instead.
// The file is stored only for this hand-off and removed as soon as it is read.

const DB = "bellix-handoff";
const STORE = "files";
const MAX_AGE_MS = 5 * 60 * 1000;

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE);
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  try {
    return await new Promise((resolve, reject) => {
      const t = db.transaction(STORE, mode);
      const result = fn(t.objectStore(STORE));
      t.oncomplete = () => resolve(result?.result);
      t.onerror = () => reject(t.error);
      t.onabort = () => reject(t.error);
    });
  } finally {
    db.close();
  }
}

export async function putHandoff(file) {
  await purgeStale();
  await tx("readwrite", (s) => s.put({ file, at: Date.now() }, "pending"));
}

/** Reads and deletes the pending file. Returns null when none (or it is stale). */
export async function takeHandoff() {
  const entry = await tx("readonly", (s) => s.get("pending"));
  await tx("readwrite", (s) => s.delete("pending"));
  if (!entry || Date.now() - entry.at > MAX_AGE_MS) return null;
  return entry.file;
}

export async function purgeStale() {
  try {
    const entry = await tx("readonly", (s) => s.get("pending"));
    if (entry && Date.now() - entry.at > MAX_AGE_MS) await tx("readwrite", (s) => s.delete("pending"));
  } catch {
    /* IndexedDB unavailable: nothing to purge */
  }
}
