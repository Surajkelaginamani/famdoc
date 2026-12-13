import { useEffect, useState } from 'react';
import { AlertTriangle, Download, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useParams } from 'react-router-dom';
import { api } from '../api/client.js';
import { formatFileSize, formatShortDate } from '../utils/formatters.js';

export function PublicShare() {
  const { t } = useTranslation();
  const { token } = useParams();

  const [doc, setDoc] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [downloading, setDownloading] = useState(false);

  useEffect(() => {
    api
      .get(`/api/shares/public/${token}`)
      .then((res) => setDoc(res.data.document))
      .catch(() => setError(true))
      .finally(() => setLoading(false));
  }, [token]);

  const handleDownload = async () => {
    setDownloading(true);
    try {
      const res = await api.get(`/api/shares/public/${token}/download`);
      window.open(res.data.url, '_blank', 'noopener,noreferrer');
    } catch {
      setError(true);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-lg px-4 py-10">
      <div className="rounded-3xl border-4 border-[#C8A24A] bg-white p-7 text-center shadow-vault">
        {loading ? (
          <p className="text-lg font-semibold text-[#1F2A5C]">{t('common.loading')}</p>
        ) : error || !doc ? (
          <div>
            <AlertTriangle className="mx-auto h-14 w-14 text-amber-600" />
            <h1 className="mt-3 font-display text-2xl font-bold text-[#1F2A5C]">
              {t('publicShare.expiredTitle')}
            </h1>
            <p className="mt-2 text-base text-slate-600">{t('publicShare.expiredDesc')}</p>
          </div>
        ) : (
          <div>
            <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-[#1F2A5C] text-[#C8A24A]">
              <FileText className="h-9 w-9" />
            </div>
            <div className="text-sm font-bold uppercase tracking-wider text-[#C8A24A]">
              {t('publicShare.title')}
            </div>
            <h1 className="mt-1 font-display text-3xl font-bold text-[#1F2A5C]">{doc.title}</h1>
            <p className="mt-2 text-base text-slate-600">{t('publicShare.subtitle')}</p>
            <div className="mt-3 text-sm font-semibold text-slate-700">
              {t(`folders.${doc.folder}`)} • {formatFileSize(doc.size)}
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {t('publicShare.expiresAt', { date: formatShortDate(doc.expiresAt) })}
            </p>

            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="touch-target mt-6 flex min-h-[60px] w-full items-center justify-center gap-3 rounded-2xl bg-[#1F2A5C] px-6 py-4 text-xl font-bold text-white shadow-lg hover:bg-[#2a3875]"
            >
              <Download className="h-6 w-6 text-[#C8A24A]" />
              <span>{downloading ? t('common.loading') : t('publicShare.downloadBtn')}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
