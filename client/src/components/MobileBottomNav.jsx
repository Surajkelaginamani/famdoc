import { FolderOpen, HardDriveDownload, Home, UploadCloud, Users } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

export function MobileBottomNav() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const location = useLocation();

  if (!user || location.pathname === '/login' || location.pathname.startsWith('/s/')) {
    return null;
  }

  const items = [
    { to: '/', icon: Home, label: t('common.navHome') },
    { to: '/documents', icon: FolderOpen, label: t('common.navDocs') },
    { to: '/upload', icon: UploadCloud, label: t('common.navUpload'), highlight: true },
    { to: '/family', icon: Users, label: t('common.navFamily') },
    { to: '/offline', icon: HardDriveDownload, label: t('common.navOffline') },
  ];

  return (
    <nav
      aria-label="Mobile navigation"
      className="fixed bottom-0 left-0 right-0 z-40 border-t-2 border-[#C8A24A]/50 bg-[#1F2A5C] text-white shadow-[0_-4px_20px_rgba(0,0,0,0.18)] sm:hidden"
    >
      <div className="pb-safe grid grid-cols-5 items-stretch">
        {items.map((item) => {
          const Icon = item.icon;
          const active = location.pathname === item.to;
          return (
            <Link
              key={item.to}
              to={item.to}
              className={`flex min-h-[60px] flex-col items-center justify-center gap-0.5 px-1 py-1.5 text-center transition active:scale-95 ${
                item.highlight
                  ? 'bg-[#C8A24A] font-bold text-[#1F2A5C]'
                  : active
                  ? 'bg-white/15 font-bold text-[#C8A24A]'
                  : 'text-white/90 hover:bg-white/10'
              }`}
            >
              <Icon className="h-5 w-5 shrink-0" />
              <span className="max-w-full truncate text-[11px] font-bold leading-tight">
                {item.label}
              </span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
