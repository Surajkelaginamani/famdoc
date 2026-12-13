import { WifiOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../context/AuthContext.jsx';

export function OfflineBanner() {
  const { t } = useTranslation();
  const { isOnline } = useAuth();

  if (isOnline) return null;

  return (
    <div className="border-b-2 border-amber-400 bg-amber-100 px-4 py-3 text-amber-950">
      <div className="mx-auto flex max-w-5xl items-center gap-3 text-base font-semibold">
        <WifiOff className="h-6 w-6 shrink-0 text-amber-800" />
        <span>{t('common.noInternetBanner')}</span>
      </div>
    </div>
  );
}
