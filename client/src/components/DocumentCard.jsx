import { useState } from 'react';
import {
  CheckCircle2,
  Clock,
  Download,
  Edit3,
  Eye,
  HardDriveDownload,
  Home,
  KeyRound,
  Lock,
  RotateCcw,
  Share2,
  Trash2,
  Users,
  WifiOff,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { removeDocumentOffline, saveDocumentOffline } from '../offline/db.js';
import { FOLDERS } from '../utils/folders.js';
import { formatFileSize, formatShortDate } from '../utils/formatters.js';
import { DocumentPreviewModal } from './DocumentPreviewModal.jsx';

export function DocumentCard({ doc, isTrash = false, onUpdated }) {
  const { t } = useTranslation();
  const { user, isOnline, offlineDocIds, refreshOfflineIds } = useAuth();

  const [busyAction, setBusyAction] = useState('');
  const [feedback, setFeedback] = useState('');
  const [previewUrl, setPreviewUrl] = useState('');
  const [editing, setEditing] = useState(false);
  const [editTitle, setEditTitle] = useState(doc.title);
  const [editFolder, setEditFolder] = useState(doc.folder);
  const [editVisibility, setEditVisibility] = useState(doc.visibility);
  const [editExpiry, setEditExpiry] = useState(
    doc.expiryDate ? new Date(doc.expiryDate).toISOString().slice(0, 10) : ''
  );

  const isOwner = user && String(doc.ownerId?._id || doc.ownerId) === String(user._id);
  const accessGrant = isOwner ? 'owner' : doc.accessGrant || 'none';
  const hasFullAccess = accessGrant === 'owner' || accessGrant === 'always';
  const hasOnceAccess = accessGrant === 'once';

  const isSavedOffline = offlineDocIds.has(doc._id);
  const folderMeta = FOLDERS.find((f) => f.id === doc.folder) || FOLDERS[FOLDERS.length - 1];
  const FolderIcon = folderMeta.icon;

  const VisibilityIcon =
    doc.visibility === 'private' ? Lock : doc.visibility === 'household' ? Home : Users;

  const getSignedUrl = async (mode = 'download') => {
    const res = await api.get(`/api/documents/${doc._id}/download?mode=${mode}`);
    return res.data;
  };

  const handleOpen = async (mode = 'download') => {
    setFeedback('');
    setBusyAction(mode);
    try {
      const { url } = await getSignedUrl(mode);
      if (mode === 'view') {
        setPreviewUrl(url);
      } else {
        const a = document.createElement('a');
        a.href = url;
        a.download = doc.originalFilename || doc.title;
        a.rel = 'noopener noreferrer';
        document.body.appendChild(a);
        a.click();
        a.remove();
        if (hasOnceAccess) {
          onUpdated?.();
        }
      }
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not open document.');
    } finally {
      setBusyAction('');
    }
  };

  const handleClosePreview = () => {
    setPreviewUrl('');
    if (hasOnceAccess) {
      onUpdated?.();
    }
  };

  const handleRequestAccess = async () => {
    setFeedback('');
    setBusyAction('request');
    try {
      await api.post('/api/access-requests', { documentId: doc._id });
      onUpdated?.();
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not send access request.');
    } finally {
      setBusyAction('');
    }
  };

  const handleWhatsAppShare = async () => {
    setFeedback('');
    setBusyAction('share');
    try {
      if (typeof navigator !== 'undefined' && navigator.share && navigator.canShare) {
        try {
          const { url, mimeType, filename } = await getSignedUrl('download');
          const fileRes = await fetch(url);
          const blob = await fileRes.blob();
          const file = new File([blob], filename || `${doc.title}.pdf`, {
            type: mimeType || blob.type,
          });
          if (navigator.canShare({ files: [file] })) {
            await navigator.share({
              files: [file],
              title: doc.title,
              text: `${doc.title} — Kelaginamani Family Vault`,
            });
            setBusyAction('');
            return;
          }
        } catch (err) {
          if (err?.name === 'AbortError') {
            setBusyAction('');
            return;
          }
        }
      }

      const shareRes = await api.post('/api/shares', { documentId: doc._id });
      const token = shareRes.data.shareLink.token;
      const shareUrl = `${window.location.origin}/s/${token}`;
      const message = `Namaskara! Here is the document "${doc.title}" from Kelaginamani Family Vault (link valid for 24 hours): ${shareUrl}`;
      window.open(`https://wa.me/?text=${encodeURIComponent(message)}`, '_blank', 'noopener,noreferrer');
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not share document.');
    } finally {
      setBusyAction('');
    }
  };

  const handleToggleOffline = async () => {
    setFeedback('');
    setBusyAction('offline');
    try {
      if (isSavedOffline) {
        await removeDocumentOffline(doc._id);
      } else {
        const { url } = await getSignedUrl('download');
        const fileRes = await fetch(url);
        const arrayBuffer = await fileRes.arrayBuffer();
        await saveDocumentOffline(doc, arrayBuffer);
      }
      await refreshOfflineIds();
    } catch (err) {
      setFeedback(err?.message || 'Could not save offline copy.');
    } finally {
      setBusyAction('');
    }
  };

  const handleSaveEdit = async (e) => {
    e.preventDefault();
    setBusyAction('edit');
    setFeedback('');
    try {
      await api.patch(`/api/documents/${doc._id}`, {
        title: editTitle,
        folder: editFolder,
        visibility: editVisibility,
        expiryDate: editExpiry || null,
      });
      setEditing(false);
      onUpdated?.();
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not update document.');
    } finally {
      setBusyAction('');
    }
  };

  const handleDelete = async () => {
    if (!window.confirm(t('documents.confirmDelete'))) return;
    setBusyAction('delete');
    try {
      await api.delete(`/api/documents/${doc._id}`);
      onUpdated?.();
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not delete document.');
    } finally {
      setBusyAction('');
    }
  };

  const handleRestore = async () => {
    setBusyAction('restore');
    try {
      await api.post(`/api/documents/${doc._id}/restore`);
      onUpdated?.();
    } catch (err) {
      setFeedback(err?.response?.data?.error || 'Could not restore document.');
    } finally {
      setBusyAction('');
    }
  };

  return (
    <>
      <article className="animate-fade-up rounded-2xl border-2 border-[#E7DEC8] bg-white p-4 shadow-sm transition hover:border-[#C8A24A] sm:p-5">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-start sm:justify-between">
          <div className="flex min-w-0 items-start gap-3">
            <div className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border ${folderMeta.accent}`}>
              <FolderIcon className="h-6 w-6" />
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="break-words font-display text-lg font-bold text-[#1F2A5C] sm:text-xl">{doc.title}</h3>
              <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm text-slate-600">
                <span className="font-semibold text-[#1F2A5C]">{t(`folders.${doc.folder}`)}</span>
                <span>•</span>
                <span>{formatFileSize(doc.size)}</span>
                {doc.ownerId?.name && (
                  <>
                    <span>•</span>
                    <span>{t('documents.uploadedBy', { name: doc.ownerId.name })}</span>
                  </>
                )}
                {doc.expiryDate && (
                  <>
                    <span>•</span>
                    <span className="font-semibold text-amber-800">
                      {t('documents.expiresOn', { date: formatShortDate(doc.expiryDate) })}
                    </span>
                  </>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#1F2A5C]/20 bg-[#FBF8F1] px-3 py-1 text-sm font-semibold text-[#1F2A5C]">
              <VisibilityIcon className="h-4 w-4 text-[#C8A24A]" />
              <span>{t(`visibility.${doc.visibility}`)}</span>
            </span>

            {!isOwner && accessGrant === 'always' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-bold text-emerald-900">
                <CheckCircle2 className="h-3.5 w-3.5" />
                <span>{t('documents.alwaysBadge')}</span>
              </span>
            )}

            {!isOwner && accessGrant === 'once' && (
              <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
                <KeyRound className="h-3.5 w-3.5" />
                <span>{t('documents.onceBadge')}</span>
              </span>
            )}

            {isSavedOffline && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3 py-1 text-sm font-bold text-emerald-900">
                <WifiOff className="h-4 w-4" />
                <span>{t('common.offlineBadge')}</span>
              </span>
            )}
          </div>
        </div>

        {doc.tags?.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {doc.tags.map((tag) => (
              <span
                key={tag}
                className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700"
              >
                #{tag}
              </span>
            ))}
          </div>
        )}

        {feedback && (
          <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-800">
            {feedback}
          </p>
        )}

        {editing ? (
          <form onSubmit={handleSaveEdit} className="mt-4 space-y-3 rounded-xl border border-[#C8A24A]/50 bg-[#FBF8F1] p-4">
            <div>
              <label className="mb-1 block text-sm font-bold text-[#1F2A5C]">{t('upload.titleLabel')}</label>
              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                required
                className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 bg-white px-4 text-base font-medium focus:border-[#1F2A5C] focus:outline-none"
              />
            </div>
            <div className="grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-sm font-bold text-[#1F2A5C]">{t('upload.folderLabel')}</label>
                <select
                  value={editFolder}
                  onChange={(e) => setEditFolder(e.target.value)}
                  className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base"
                >
                  {FOLDERS.map((f) => (
                    <option key={f.id} value={f.id}>
                      {t(`folders.${f.id}`)}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-[#1F2A5C]">{t('upload.visibilityLabel')}</label>
                <select
                  value={editVisibility}
                  onChange={(e) => setEditVisibility(e.target.value)}
                  className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base"
                >
                  <option value="private">{t('visibility.private')}</option>
                  <option value="household">{t('visibility.household')}</option>
                  <option value="family">{t('visibility.family')}</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-sm font-bold text-[#1F2A5C]">{t('upload.expiryLabel')}</label>
                <input
                  type="date"
                  value={editExpiry}
                  onChange={(e) => setEditExpiry(e.target.value)}
                  className="min-h-[56px] w-full min-w-0 max-w-full rounded-xl border-2 border-slate-300 bg-white px-3 text-base"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <button
                type="submit"
                disabled={busyAction === 'edit'}
                className="touch-target inline-flex items-center gap-2 rounded-xl bg-[#1F2A5C] px-5 py-3 text-base font-bold text-white"
              >
                <CheckCircle2 className="h-5 w-5" />
                <span>{t('documents.saveChanges')}</span>
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="touch-target inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white px-5 py-3 text-base font-semibold text-slate-700"
              >
                <span>{t('common.cancel')}</span>
              </button>
            </div>
          </form>
        ) : isTrash ? (
          <div className="mt-4 flex flex-wrap gap-2">
            <button
              type="button"
              onClick={handleRestore}
              disabled={busyAction === 'restore'}
              className="touch-target inline-flex items-center gap-2 rounded-xl bg-[#1F2A5C] px-5 py-3 text-base font-bold text-white"
            >
              <RotateCcw className="h-5 w-5" />
              <span>{t('documents.restore')}</span>
            </button>
          </div>
        ) : hasFullAccess ? (
          <div className="mt-4 grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:gap-2.5">
            <button
              type="button"
              disabled={!isOnline || Boolean(busyAction)}
              onClick={() => handleOpen('view')}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border-2 border-[#1F2A5C] bg-white px-3 py-3 text-sm font-bold text-[#1F2A5C] transition hover:bg-[#1F2A5C]/5 disabled:opacity-50 sm:px-4 sm:text-base"
            >
              <Eye className="h-5 w-5 shrink-0" />
              <span>{t('documents.view')}</span>
            </button>

            <button
              type="button"
              disabled={!isOnline || Boolean(busyAction)}
              onClick={() => handleOpen('download')}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F2A5C] px-3 py-3 text-sm font-bold text-white transition hover:bg-[#2a3875] disabled:opacity-50 sm:px-4 sm:text-base"
            >
              <Download className="h-5 w-5 shrink-0 text-[#C8A24A]" />
              <span>{t('documents.download')}</span>
            </button>

            <button
              type="button"
              disabled={!isOnline || Boolean(busyAction)}
              onClick={handleWhatsAppShare}
              className="touch-target col-span-2 inline-flex items-center justify-center gap-2 rounded-xl bg-[#15803D] px-4 py-3 text-base font-bold text-white transition hover:bg-[#166534] disabled:opacity-50"
            >
              <Share2 className="h-5 w-5 shrink-0" />
              <span>{t('documents.whatsapp')}</span>
            </button>

            <button
              type="button"
              disabled={(!isOnline && !isSavedOffline) || Boolean(busyAction)}
              onClick={handleToggleOffline}
              className={`touch-target col-span-2 inline-flex items-center justify-center gap-2 rounded-xl border-2 px-4 py-3 text-base font-bold transition disabled:opacity-50 ${
                isSavedOffline
                  ? 'border-emerald-700 bg-emerald-50 text-emerald-900 hover:bg-emerald-100'
                  : 'border-[#C8A24A] bg-[#FFF8E6] text-[#1F2A5C] hover:bg-[#f9ecc8]'
              }`}
            >
              <HardDriveDownload className="h-5 w-5 shrink-0" />
              <span>{isSavedOffline ? t('documents.removeOffline') : t('documents.keepOffline')}</span>
            </button>

            {isOwner && (
              <>
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-semibold text-slate-800 hover:bg-slate-50 sm:px-4 sm:text-base"
                >
                  <Edit3 className="h-5 w-5 shrink-0" />
                  <span>{t('documents.edit')}</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction === 'delete'}
                  onClick={handleDelete}
                  className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-3 text-sm font-semibold text-rose-800 hover:bg-rose-100 sm:px-4 sm:text-base"
                >
                  <Trash2 className="h-5 w-5 shrink-0" />
                  <span>{t('documents.delete')}</span>
                </button>
              </>
            )}
          </div>
        ) : hasOnceAccess ? (
          <div className="mt-4">
            <button
              type="button"
              disabled={!isOnline || Boolean(busyAction)}
              onClick={() => handleOpen('view')}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl bg-[#1F2A5C] px-4 py-3 text-base font-bold text-white transition hover:bg-[#2a3875] disabled:opacity-50"
            >
              <Eye className="h-5 w-5 text-[#C8A24A]" />
              <span>{t('documents.openOnce')}</span>
            </button>
          </div>
        ) : accessGrant === 'pending' ? (
          <div className="mt-4 flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm font-bold text-amber-950">
            <Clock className="h-5 w-5 shrink-0 text-amber-700" />
            <span>{t('documents.requestSent')}</span>
          </div>
        ) : (
          <div className="mt-4 space-y-2">
            {accessGrant === 'denied' && (
              <p className="text-xs font-semibold text-rose-700">{t('documents.requestDeclined')}</p>
            )}
            <button
              type="button"
              disabled={!isOnline || Boolean(busyAction)}
              onClick={handleRequestAccess}
              className="touch-target flex w-full items-center justify-center gap-2 rounded-xl border-2 border-[#1F2A5C] bg-[#FFF8E6] px-4 py-3 text-base font-bold text-[#1F2A5C] transition hover:bg-[#f9ecc8] disabled:opacity-50"
            >
              <KeyRound className="h-5 w-5 text-[#C8A24A]" />
              <span>{t('documents.requestAccess')}</span>
            </button>
          </div>
        )}
      </article>

      <DocumentPreviewModal doc={doc} url={previewUrl} onClose={handleClosePreview} />
    </>
  );
}
