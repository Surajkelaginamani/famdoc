import { useEffect, useState } from 'react';
import {
  BellRing,
  FolderOpen,
  HardDriveDownload,
  HelpCircle,
  Shield,
  UploadCloud,
  UserCircle,
  Users,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BigTile } from '../components/BigTile.jsx';
import { IncomingAccessRequests } from '../components/IncomingAccessRequests.jsx';
import { InstallPromptBanner } from '../components/InstallPromptBanner.jsx';
import { getFirstName } from '../utils/formatters.js';

export function Home() {
  const { t } = useTranslation();
  const { user, isOnline, offlineDocIds } = useAuth();
  const [reminders, setReminders] = useState([]);

  useEffect(() => {
    if (!isOnline || !user) return;
    api
      .get('/api/documents/expiring')
      .then((res) => setReminders(res.data.reminders || []))
      .catch(() => {});
  }, [isOnline, user]);

  const firstName = getFirstName(user?.name);

  return (
    <div className="mx-auto max-w-4xl px-3 py-5 sm:px-4 sm:py-6">
      <InstallPromptBanner />
      <IncomingAccessRequests />

      <div className="mb-5 sm:mb-6">
        <h1 className="font-display text-2xl font-bold tracking-tight text-[#1F2A5C] sm:text-4xl">
          {t('home.greeting', { name: firstName })}
        </h1>
        <div className="mt-1.5 h-1 w-16 rounded-full bg-gradient-to-r from-[#C8A24A] to-[#E9D18A]" />
        <p className="mt-2 text-base text-slate-700 sm:text-lg">{t('home.subtitle')}</p>
      </div>

      {/* 30-day Expiry Reminders */}
      {reminders.length > 0 && (
        <div className="mb-6 rounded-3xl border-2 border-amber-400 bg-amber-50 p-5 shadow-sm">
          <div className="flex items-center gap-2.5 font-display text-xl font-bold text-amber-950">
            <BellRing className="h-6 w-6 text-amber-700" />
            <span>{t('home.expiryHeading')}</span>
          </div>
          <ul className="mt-3 space-y-2">
            {reminders.map((doc) => {
              const daysLabel =
                doc.daysRemaining === 0
                  ? t('common.expiresToday')
                  : t('common.daysLeft', { count: doc.daysRemaining });
              return (
                <li
                  key={doc._id}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-white px-4 py-3 text-base font-semibold text-[#1F2A5C]"
                >
                  <span>
                    {t('home.expiryItem', {
                      title: doc.title,
                      folder: t(`folders.${doc.folder}`),
                      days: daysLabel,
                    })}
                  </span>
                  <Link
                    to="/documents"
                    className="rounded-lg bg-[#1F2A5C] px-3 py-1.5 text-sm font-bold text-white"
                  >
                    {t('home.viewDoc')}
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Four Very Large Main Tiles */}
      <div className="grid grid-cols-2 gap-3 sm:gap-4">
        <BigTile
          to="/documents"
          icon={FolderOpen}
          title={t('home.tileMyDocs')}
          description={t('home.tileMyDocsDesc')}
          accentClass="bg-white border-[#C8A24A]/60 text-[#1F2A5C]"
        />
        <BigTile
          to="/upload"
          icon={UploadCloud}
          title={t('home.tileUpload')}
          description={t('home.tileUploadDesc')}
          accentClass="bg-[#FFF8E6] border-[#C8A24A] text-[#1F2A5C]"
        />
        <BigTile
          to="/family"
          icon={Users}
          title={t('home.tileFamily')}
          description={t('home.tileFamilyDesc')}
          accentClass="bg-white border-[#C8A24A]/60 text-[#1F2A5C]"
        />
        <BigTile
          to="/help"
          icon={HelpCircle}
          title={t('home.tileHelp')}
          description={t('home.tileHelpDesc')}
          accentClass="bg-white border-[#C8A24A]/60 text-[#1F2A5C]"
        />
      </div>

      {/* Quick Utility Buttons */}
      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:mt-6 sm:grid-cols-3 sm:gap-3">
        <Link
          to="/offline"
          className="touch-target inline-flex flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 border-emerald-700/30 bg-emerald-50 px-5 py-3.5 text-base font-bold text-emerald-950 transition hover:bg-emerald-100"
        >
          <HardDriveDownload className="h-5 w-5 text-emerald-800" />
          <span>
            {t('home.savedOnPhone')} ({offlineDocIds.size})
          </span>
        </Link>

        <Link
          to="/profile"
          className="touch-target inline-flex flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 border-slate-300 bg-white px-5 py-3.5 text-base font-bold text-[#1F2A5C] transition hover:border-[#C8A24A]"
        >
          <UserCircle className="h-5 w-5 text-[#C8A24A]" />
          <span>{t('home.myActivity')}</span>
        </Link>

        {user?.role === 'admin' && (
          <Link
            to="/admin"
            className="touch-target inline-flex flex-1 items-center justify-center gap-2.5 rounded-2xl border-2 border-[#1F2A5C] bg-[#1F2A5C] px-5 py-3.5 text-base font-bold text-white transition hover:bg-[#2a3875]"
          >
            <Shield className="h-5 w-5 text-[#C8A24A]" />
            <span>{t('home.adminPanel')}</span>
          </Link>
        )}
      </div>
    </div>
  );
}
