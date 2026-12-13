import { Download, ExternalLink, FileText, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export function DocumentPreviewModal({ doc, url, onClose }) {
  const { t } = useTranslation();

  if (!doc || !url) return null;

  const isImage = doc.mimeType?.startsWith('image/') && !doc.mimeType?.includes('heic') && !doc.mimeType?.includes('heif');
  const isPdf = doc.mimeType === 'application/pdf';

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black/80 backdrop-blur-sm">
      {/* Top Bar */}
      <div className="flex items-center justify-between gap-3 border-b border-white/15 bg-[#1F2A5C] px-4 py-3 text-white">
        <div className="min-w-0">
          <h2 className="truncate font-display text-lg font-bold text-[#F5DC93]">{doc.title}</h2>
          <p className="truncate text-xs text-white/80">{doc.originalFilename || t(`folders.${doc.folder}`)}</p>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="inline-flex min-h-[44px] shrink-0 items-center gap-1.5 rounded-xl border border-white/30 bg-white/10 px-3.5 py-2 text-sm font-bold text-white hover:bg-white/20"
        >
          <X className="h-4 w-4" />
          <span>{t('common.close')}</span>
        </button>
      </div>

      {/* Viewer Body */}
      <div className="flex-1 overflow-auto bg-[#161926] p-2 sm:p-4">
        {isImage ? (
          <div className="flex min-h-full items-center justify-center">
            <img
              src={url}
              alt={doc.title}
              className="max-h-[78dvh] max-w-full rounded-xl bg-white object-contain shadow-2xl"
            />
          </div>
        ) : isPdf ? (
          <div className="mx-auto flex h-full max-w-4xl flex-col gap-3">
            <iframe
              src={url}
              title={doc.title}
              className="h-[72dvh] w-full flex-1 rounded-xl bg-white"
            />
          </div>
        ) : (
          <div className="mx-auto mt-10 max-w-md rounded-2xl bg-white p-6 text-center text-[#1F2A5C]">
            <FileText className="mx-auto h-12 w-12 text-[#C8A24A]" />
            <p className="mt-3 text-base font-semibold">{t('documents.previewUnsupported')}</p>
          </div>
        )}
      </div>

      {/* Bottom Action Bar */}
      <div className="pb-safe flex flex-wrap items-center justify-center gap-3 border-t border-white/15 bg-[#1F2A5C] px-4 py-3">
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl border border-[#C8A24A] bg-white/10 px-4 py-2.5 text-sm font-bold text-white"
        >
          <ExternalLink className="h-4 w-4 text-[#C8A24A]" />
          <span>{t('documents.openInNewTab')}</span>
        </a>

        <a
          href={url}
          download={doc.originalFilename || doc.title}
          className="inline-flex min-h-[48px] items-center gap-2 rounded-xl bg-[#C8A24A] px-5 py-2.5 text-sm font-bold text-[#1F2A5C]"
        >
          <Download className="h-4 w-4" />
          <span>{t('documents.download')}</span>
        </a>
      </div>
    </div>
  );
}
