import { useCallback, useEffect, useState } from 'react';
import { FolderOpen, Search, Trash2, UploadCloud, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { FOLDERS } from '../utils/folders.js';
import { DocumentCard } from './DocumentCard.jsx';
import { LoadingSkeleton } from './LoadingSkeleton.jsx';

export function DocumentBrowser({ title, defaultScope = 'mine', showTrashTab = false }) {
  const { t } = useTranslation();
  const [scope, setScope] = useState(defaultScope);
  const [selectedFolder, setSelectedFolder] = useState('');
  const [search, setSearch] = useState('');
  const [documents, setDocuments] = useState([]);
  const [folderCounts, setFolderCounts] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDocuments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { scope };
      if (selectedFolder) params.folder = selectedFolder;
      if (search.trim()) params.search = search.trim();

      const res = await api.get('/api/documents', { params });
      setDocuments(res.data.documents || []);
      setFolderCounts(res.data.folderCounts || {});
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not load documents.');
    } finally {
      setLoading(false);
    }
  }, [scope, selectedFolder, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchDocuments();
    }, 200);
    return () => clearTimeout(timer);
  }, [fetchDocuments]);

  return (
    <div className="mx-auto max-w-5xl px-3 py-5 sm:px-4 sm:py-6">
      <div className="mb-4 flex flex-col gap-3 sm:mb-5 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <h1 className="font-display text-2xl font-bold text-[#1F2A5C] sm:text-3xl">{title}</h1>

        {showTrashTab && (
          <div className="grid grid-cols-2 gap-2 sm:flex">
            <button
              type="button"
              onClick={() => setScope(defaultScope)}
              className={`touch-target inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition sm:px-4 sm:text-base ${
                scope !== 'trash'
                  ? 'bg-[#1F2A5C] text-white'
                  : 'border border-slate-300 bg-white text-[#1F2A5C]'
              }`}
            >
              <FolderOpen className="h-5 w-5 shrink-0" />
              <span className="truncate">{t('documents.activeTab')}</span>
            </button>
            <button
              type="button"
              onClick={() => setScope('trash')}
              className={`touch-target inline-flex items-center justify-center gap-2 rounded-xl px-3 py-2.5 text-sm font-bold transition sm:px-4 sm:text-base ${
                scope === 'trash'
                  ? 'bg-rose-800 text-white'
                  : 'border border-slate-300 bg-white text-slate-700'
              }`}
            >
              <Trash2 className="h-5 w-5 shrink-0" />
              <span className="truncate">{t('documents.trashTab')}</span>
            </button>
          </div>
        )}
      </div>

      {/* Search Bar */}
      <div className="relative mb-4 sm:mb-5">
        <Search className="pointer-events-none absolute left-3.5 top-1/2 h-5 w-5 -translate-y-1/2 text-[#1F2A5C]/60 sm:left-4 sm:h-6 sm:w-6" />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('common.searchPlaceholder')}
          className="min-h-[56px] w-full rounded-2xl border-2 border-[#C8A24A]/60 bg-white pl-11 pr-20 text-base shadow-sm focus:border-[#1F2A5C] focus:outline-none sm:pl-12 sm:text-lg"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch('')}
            className="absolute right-2.5 top-1/2 inline-flex -translate-y-1/2 items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-semibold text-slate-700 sm:text-sm"
          >
            <X className="h-4 w-4" />
            <span>{t('common.close')}</span>
          </button>
        )}
      </div>

      {/* Ready-made Folder Tiles (horizontal swipe on phones, grid on larger screens) */}
      <div className="no-scrollbar mb-5 flex gap-2.5 overflow-x-auto pb-1 sm:mb-6 sm:grid sm:grid-cols-3 sm:overflow-visible sm:pb-0 md:grid-cols-6">
        <button
          type="button"
          onClick={() => setSelectedFolder('')}
          className={`touch-target flex min-w-[112px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition sm:min-w-0 ${
            selectedFolder === ''
              ? 'border-[#1F2A5C] bg-[#1F2A5C] text-white shadow'
              : 'border-slate-200 bg-white text-[#1F2A5C] hover:border-[#C8A24A]'
          }`}
        >
          <FolderOpen className="h-6 w-6 text-[#C8A24A]" />
          <span className="mt-1 text-xs font-bold sm:text-sm">{t('common.allFolders')}</span>
        </button>

        {FOLDERS.map((f) => {
          const Icon = f.icon;
          const active = selectedFolder === f.id;
          const count = folderCounts[f.id] || 0;
          return (
            <button
              key={f.id}
              type="button"
              onClick={() => setSelectedFolder(active ? '' : f.id)}
              className={`touch-target flex min-w-[112px] shrink-0 flex-col items-center justify-center rounded-2xl border-2 p-3 text-center transition sm:min-w-0 ${
                active
                  ? 'border-[#1F2A5C] bg-[#1F2A5C] text-white shadow'
                  : 'border-slate-200 bg-white text-[#1F2A5C] hover:border-[#C8A24A]'
              }`}
            >
              <Icon className={`h-6 w-6 ${active ? 'text-[#C8A24A]' : 'text-[#1F2A5C]'}`} />
              <span className="mt-1 text-xs font-bold leading-tight sm:text-sm">
                {t(`folders.${f.id}`)} ({count})
              </span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mb-4 rounded-2xl border border-rose-300 bg-rose-50 p-4 font-bold text-rose-900">
          {error}
        </div>
      )}

      {loading ? (
        <LoadingSkeleton count={3} />
      ) : documents.length === 0 ? (
        <div className="rounded-3xl border-2 border-dashed border-[#C8A24A] bg-white p-8 text-center">
          <FolderOpen className="mx-auto h-12 w-12 text-[#C8A24A]" />
          <h2 className="mt-3 font-display text-2xl font-bold text-[#1F2A5C]">
            {t('documents.emptyTitle')}
          </h2>
          <p className="mt-1 text-base text-slate-600">{t('documents.emptyDesc')}</p>
          <Link
            to="/upload"
            className="touch-target mt-5 inline-flex items-center gap-2 rounded-2xl bg-[#1F2A5C] px-6 py-3.5 text-lg font-bold text-white"
          >
            <UploadCloud className="h-5 w-5 text-[#C8A24A]" />
            <span>{t('home.tileUpload')}</span>
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {documents.map((doc) => (
            <DocumentCard
              key={doc._id}
              doc={doc}
              isTrash={scope === 'trash'}
              onUpdated={fetchDocuments}
            />
          ))}
        </div>
      )}
    </div>
  );
}
