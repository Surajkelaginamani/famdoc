import { useTranslation } from 'react-i18next';
import { UploadSheet } from '../components/UploadSheet.jsx';

export function Upload() {
  const { t } = useTranslation();

  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <div className="mb-5">
        <h1 className="font-display text-3xl font-bold text-[#1F2A5C]">{t('upload.pageTitle')}</h1>
        <p className="mt-1 text-base text-slate-600">{t('upload.pageSubtitle')}</p>
      </div>
      <UploadSheet />
    </div>
  );
}
