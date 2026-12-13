import { Download, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';

export function InstallPromptBanner() {
  const { t } = useTranslation();
  const { installPromptEvent, installDismissed, triggerInstall, dismissInstallPrompt } = useAuth();

  if (!installPromptEvent || installDismissed) return null;

  return (
    <div className="mb-5 rounded-2xl border-2 border-[#C8A24A] bg-[#FFF8E6] p-4 shadow-sm">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h3 className="font-display text-lg font-bold text-[#1F2A5C]">
            {t('common.installAppTitle')}
          </h3>
          <p className="mt-0.5 text-sm text-slate-700">{t('common.installAppDesc')}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={triggerInstall}
            className="touch-target inline-flex items-center gap-2 rounded-xl bg-[#1F2A5C] px-4 py-2.5 text-base font-bold text-white transition hover:bg-[#2a3875]"
          >
            <Download className="h-5 w-5 text-[#C8A24A]" />
            <span>{t('common.installAppButton')}</span>
          </button>
          <button
            type="button"
            onClick={dismissInstallPrompt}
            className="touch-target inline-flex items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            <X className="h-4 w-4" />
            <span>{t('common.dismiss')}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
