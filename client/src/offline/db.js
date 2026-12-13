import { decryptBuffer, deriveUserCryptoKey, encryptBuffer, generateSalt } from './crypto.js';

const DB_NAME = 'kelaginamani_vault_offline';
const DB_VERSION = 1;

const STORE_KEYSTORE = 'keystore';
const STORE_SAVED_DOCS = 'savedDocs';
const STORE_UPLOAD_QUEUE = 'uploadQueue';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (event) => {
      const db = event.target.result;
      if (!db.objectStoreNames.contains(STORE_KEYSTORE)) {
        db.createObjectStore(STORE_KEYSTORE, { keyPath: 'id' });
      }
      if (!db.objectStoreNames.contains(STORE_SAVED_DOCS)) {
        db.createObjectStore(STORE_SAVED_DOCS, { keyPath: '_id' });
      }
      if (!db.objectStoreNames.contains(STORE_UPLOAD_QUEUE)) {
        db.createObjectStore(STORE_UPLOAD_QUEUE, { keyPath: 'localId' });
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function withStore(storeName, mode, fn) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(storeName, mode);
    const store = tx.objectStore(storeName);
    const result = fn(store);
    tx.oncomplete = () => resolve(result instanceof IDBRequest ? result.result : result);
    tx.onerror = () => reject(tx.error);
  });
}

export async function initOfflineUserKey(userId, password) {
  const salt = generateSalt();
  const key = await deriveUserCryptoKey(password, salt);
  await withStore(STORE_KEYSTORE, 'readwrite', (store) =>
    store.put({ id: 'activeKey', userId, salt, key })
  );
}

export async function getActiveOfflineKey() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_KEYSTORE, 'readonly');
    const req = tx.objectStore(STORE_KEYSTORE).get('activeKey');
    req.onsuccess = () => resolve(req.result || null);
    req.onerror = () => reject(req.error);
  });
}

export async function saveDocumentOffline(docMeta, arrayBuffer) {
  const keyRecord = await getActiveOfflineKey();
  if (!keyRecord?.key) {
    throw new Error('Offline encryption key not ready. Please sign in again.');
  }

  const { iv, cipherBuffer } = await encryptBuffer(keyRecord.key, arrayBuffer);
  const record = {
    _id: docMeta._id,
    title: docMeta.title,
    folder: docMeta.folder,
    mimeType: docMeta.mimeType,
    originalFilename: docMeta.originalFilename || docMeta.title,
    size: docMeta.size,
    visibility: docMeta.visibility,
    savedAt: new Date().toISOString(),
    iv,
    cipherBuffer,
  };

  await withStore(STORE_SAVED_DOCS, 'readwrite', (store) => store.put(record));
  return record;
}

export async function listSavedOfflineDocs() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_SAVED_DOCS, 'readonly');
    const req = tx.objectStore(STORE_SAVED_DOCS).getAll();
    req.onsuccess = () => {
      const items = (req.result || []).map(({ cipherBuffer, iv, ...meta }) => meta);
      resolve(items);
    };
    req.onerror = () => reject(req.error);
  });
}

export async function getDecryptedOfflineDoc(docId) {
  const [keyRecord, record] = await Promise.all([
    getActiveOfflineKey(),
    withStore(STORE_SAVED_DOCS, 'readonly', (store) => store.get(docId)),
  ]);

  if (!record) {
    throw new Error('Document is not saved on this phone.');
  }
  if (!keyRecord?.key) {
    throw new Error('Encryption key unavailable. Please sign in again.');
  }

  const plainBuffer = await decryptBuffer(keyRecord.key, record.iv, record.cipherBuffer);
  const blob = new Blob([plainBuffer], { type: record.mimeType || 'application/octet-stream' });
  return { meta: record, blob };
}

export async function removeDocumentOffline(docId) {
  await withStore(STORE_SAVED_DOCS, 'readwrite', (store) => store.delete(docId));
}

export async function queueOfflineUpload(payload) {
  const record = {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    title: payload.title,
    folder: payload.folder,
    visibility: payload.visibility,
    tags: payload.tags || '',
    expiryDate: payload.expiryDate || '',
    filename: payload.file.name,
    mimeType: payload.file.type,
    buffer: await payload.file.arrayBuffer(),
    createdAt: new Date().toISOString(),
  };

  await withStore(STORE_UPLOAD_QUEUE, 'readwrite', (store) => store.put(record));
  return record;
}

export async function listQueuedUploads() {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_UPLOAD_QUEUE, 'readonly');
    const req = tx.objectStore(STORE_UPLOAD_QUEUE).getAll();
    req.onsuccess = () => resolve(req.result || []);
    req.onerror = () => reject(req.error);
  });
}

export async function removeQueuedUpload(localId) {
  await withStore(STORE_UPLOAD_QUEUE, 'readwrite', (store) => store.delete(localId));
}

export async function clearAllOfflineData() {
  const db = await openDB();
  const stores = [STORE_KEYSTORE, STORE_SAVED_DOCS, STORE_UPLOAD_QUEUE];
  await Promise.all(
    stores.map(
      (name) =>
        new Promise((resolve, reject) => {
          const tx = db.transaction(name, 'readwrite');
          tx.objectStore(name).clear();
          tx.oncomplete = () => resolve();
          tx.onerror = () => reject(tx.error);
        })
    )
  );
}
