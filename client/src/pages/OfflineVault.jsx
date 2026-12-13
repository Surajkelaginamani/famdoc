import { useCallback, useEffect, useState } from 'react';
import { ExternalLink, HardDriveDownload, Share2, Trash2, UploadCloud, WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';
import {
  getDecryptedOfflineDoc,
  listQueuedUploads,
  listSavedOfflineDocs,
  removeDocumentOffline,
} from '../offline/db.js';
import { formatFileSize, formatShortDate } from '../utils/formatters.js';
import { DocumentPreviewModal } from '../components/DocumentPreviewModal.jsx';

export function OfflineVault() {
  const { t } = useTranslation();
  const { refreshOfflineIds } = useAuth();
  const [savedDocs, setSavedDocs] = useState([]);
  const [queuedUploads, setQueuedUploads] = useState([]);
  const [previewDoc, setPreviewDoc] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [error, setError] = useState('');

  const loadOffline = useCallback(async () => {
    try {
      const [docs, queued] = await Promise.all([listSavedOfflineDocs(), listQueuedUploads()]);
      setSavedDocs(docs);
      setQueuedUploads(queued);
    } catch (err) {
      setError(err?.message || 'Could not read offline storage.');
    }
  }, []);

  useEffect(() => {
    loadOffline();
  }, [loadOffline]);

  const handleOpen = async (docId) => {
    setError('');
    try {
      const { meta, blob } = await getDecryptedOfflineDoc(docId);
      const url = URL.createObjectURL(blob);
      setPreviewDoc(meta);
      setPreviewUrl(url);
    } catch (err) {
      setError(err?.message || 'Could not decrypt offline file.');
    }
  };

  const handleClosePreview = () => {
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewDoc(null);
    setPreviewUrl('');
  };

  const handleShare = async (docId) => {
    setError('');
    try {
      const { meta, blob } = await getDecryptedOfflineDoc(docId);
      const file = new File([blob], meta.originalFilename || `${meta.title}.pdf`, {
        type: meta.mimeType || blob.type,
      });
      if (navigator.share && navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          files: [file],
          title: meta.title,
        });
      } else {
        setError('Offline file sharing is supported on mobile browsers. Opening file instead.');
        await handleOpen(docId);
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        setError(err?.message || 'Could not share offline file.');
      }
    }
  };

  const handleRemove = async (docId) => {
    await removeDocumentOffline(docId);
    await refreshOfflineIds();
    await loadOffline();
  };

  return (
    <div className="mx-auto max-w-4xl px-3 py-5 sm:px-4 sm:py-6">
      <div className="mb-6">
        <div className="inline-flex items-center gap-2 rounded-full bg-emerald-100 px-3.5 py-1 text-sm font-bold text-emerald-900">
          <WifiOff className="h-4 w-4" />
          <span>{t('common.offlineBadge')}</span>
        </div>
        <h1 className="mt-2 font-display text-2xl font-bold text-[#1F2A5C] sm:text-3xl">{t('offline.title')}</h1>
        <p className="mt-1 text-base text-slate-700">{t('offline.subtitle')}</p>
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 font-bold text-rose-900">
          {error}
        </div>
      )}

      {queuedUploads.length > 0 && (
        <div className="mb-6 rounded-3xl border-2 border-amber-300 bg-amber-50 p-5">
          <div className="flex items-center gap-2 font-display text-xl font-bold text-amber-950">
            <UploadCloud className="h-6 w-6" />
            <span>{t('offline.pendingUploads')} ({queuedUploads.length})</span>
          </div>
          <ul className="mt-3 space-y-2">
            {queuedUploads.map((q) => (
              <li key={q.localId} className="rounded-xl bg-white px-4 py-2.5 font-semibold text-[#1F2A5C]">
                {q.title} — {t(`folders.${q.folder}`)}
              </li>
            ))}
          </ul>
        </div>
      )}

      {savedDocs.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-[#C8A24A] bg-white p-8 text-center">
          <HardDriveDownload className="mx-auto h-12 w-12 text-[#C8A24A]" />
          <h2 className="mt-3 font-display text-2xl font-bold text-[#1F2A5C]">{t('offline.emptyTitle')}</h2>
          <p className="mt-1 text-base text-slate-600">{t('offline.emptyDesc')}</p>
        </div>
      ) : (
        <div className="space-y-4">
          {savedDocs.map((doc) => (
            <article
              key={doc._id}
              className="rounded-2xl border-2 border-emerald-200 bg-white p-5 shadow-sm"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="break-words font-display text-xl font-bold text-[#1F2A5C]">{doc.title}</h2>
                  <p className="mt-1 text-sm text-slate-600">
                    {t(`folders.${doc.folder}`)} • {formatFileSize(doc.size)} • Saved {formatShortDate(doc.savedAt)}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">
                  <WifiOff className="h-4 w-4" />
                  <span>{t('common.offlineBadge')}</span>
                </span>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
                <button
                  type="button"
                  onClick={() => handleOpen(doc._id)}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F2A5C] px-4 py-3 text-base font-bold text-white"
                >
                  <ExternalLink className="h-5 w-5 text-[#C8A24A]" />
                  <span>{t('offline.openFile')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleShare(doc._id)}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-base font-bold text-white"
                >
                  <Share2 className="h-5 w-5" />
                  <span>{t('offline.shareFile')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleRemove(doc._id)}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-base font-bold text-rose-800"
                >
                  <Trash2 className="h-5 w-5" />
                  <span>{t('offline.removeFile')}</span>
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      <DocumentPreviewModal doc={previewDoc} url={previewUrl} onClose={handleClosePreview} />
    </div>
  );
}
