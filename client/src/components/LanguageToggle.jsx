import { Languages } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';

export function LanguageToggle({ className = '' }) {
  const { t } = useTranslation();
  const { toggleLanguage } = useAuth();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#E5BE62] bg-gradient-to-b from-[#FFFDF7] to-[#F8EED3] px-3 py-2 text-sm font-bold text-[#1F2A5C] shadow-sm transition hover:brightness-105 active:scale-[0.98] ${className}`}
    >
      <Languages className="h-4 w-4 shrink-0 text-[#9A7422]" />
      <span className="whitespace-nowrap">{t('common.languageToggle')}</span>
    </button>
  );
}
