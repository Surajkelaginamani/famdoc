import { api } from '../api/client.js';
import { listQueuedUploads, removeQueuedUpload } from './db.js';

let syncing = false;

export async function syncOfflineUploadQueue() {
  if (syncing || !navigator.onLine) return 0;
  syncing = true;
  let uploadedCount = 0;

  try {
    const queued = await listQueuedUploads();
    for (const item of queued) {
      const formData = new FormData();
      const file = new File([item.buffer], item.filename, { type: item.mimeType });
      formData.append('file', file);
      formData.append('title', item.title);
      formData.append('folder', item.folder);
      formData.append('visibility', item.visibility);
      if (item.tags) formData.append('tags', item.tags);
      if (item.expiryDate) formData.append('expiryDate', item.expiryDate);

      await api.post('/api/documents', formData);
      await removeQueuedUpload(item.localId);
      uploadedCount += 1;
    }
  } catch (err) {
    console.error('Offline queue sync error:', err?.message || err);
  } finally {
    syncing = false;
  }

  return uploadedCount;
}
