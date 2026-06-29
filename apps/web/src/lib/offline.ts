const DB_NAME = 'pulsepass-offline';
const DB_VERSION = 1;

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB not available'));
      return;
    }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains('bookings')) {
        db.createObjectStore('bookings', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('facilities')) {
        db.createObjectStore('facilities', { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains('profile')) {
        db.createObjectStore('profile', { keyPath: 'key' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function getStore(storeName: string, mode: IDBTransactionMode = 'readonly') {
  const db = await openDB();
  const tx = db.transaction(storeName, mode);
  return tx.objectStore(storeName);
}

export async function cacheBookings(bookings: unknown[]) {
  try {
    const store = await getStore('bookings', 'readwrite');
    store.clear();
    for (const b of bookings) {
      store.put(b);
    }
  } catch {}
}

export async function getCachedBookings(): Promise<unknown[]> {
  try {
    const store = await getStore('bookings');
    return new Promise((resolve) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function cacheFacilities(facilities: unknown[]) {
  try {
    const store = await getStore('facilities', 'readwrite');
    store.clear();
    for (const f of facilities) {
      store.put(f);
    }
  } catch {}
}

export async function getCachedFacilities(): Promise<unknown[]> {
  try {
    const store = await getStore('facilities');
    return new Promise((resolve) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve([]);
    });
  } catch {
    return [];
  }
}

export async function cacheProfile(profile: unknown) {
  try {
    const store = await getStore('profile', 'readwrite');
    store.put({ key: 'user', data: profile });
  } catch {}
}

export async function getCachedProfile(): Promise<unknown | null> {
  try {
    const store = await getStore('profile');
    return new Promise((resolve) => {
      const req = store.get('user');
      req.onsuccess = () => resolve(req.result?.data ?? null);
      req.onerror = () => resolve(null);
    });
  } catch {
    return null;
  }
}
