import { useEffect, useState } from 'react';
import { Activity, KeyRound, Link2Off, LogOut, Share2, User } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { formatShortDate } from '../utils/formatters.js';

export function Profile() {
  const { t } = useTranslation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [logs, setLogs] = useState([]);
  const [links, setLinks] = useState([]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const loadData = async () => {
    try {
      const [actRes, linksRes] = await Promise.all([
        api.get('/api/auth/activity'),
        api.get('/api/shares/mine'),
      ]);
      setLogs(actRes.data.logs || []);
      setLinks(linksRes.data.links || []);
    } catch {
      // Ignore transient errors
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleRevoke = async (linkId) => {
    await api.patch(`/api/shares/${linkId}/revoke`);
    await loadData();
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 px-4 py-6">
      <div className="rounded-3xl border-2 border-[#C8A24A] bg-white p-6 shadow-vault">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#1F2A5C] text-[#C8A24A]">
              <User className="h-7 w-7" />
            </div>
            <div>
              <h1 className="font-display text-2xl font-bold text-[#1F2A5C]">{user?.name}</h1>
              <p className="text-base text-slate-600">
                {t('profile.mobile')}: {user?.mobile} • {t('profile.household')}:{' '}
                {user?.householdId?.name || '—'} • {t('profile.role')}: {user?.role}
              </p>
            </div>
          </div>

          <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
            <Link
              to="/change-password"
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl bg-[#1F2A5C] px-4 py-3 text-base font-bold text-white"
            >
              <KeyRound className="h-5 w-5 text-[#C8A24A]" />
              <span>{t('profile.changePasswordBtn')}</span>
            </Link>

            <button
              type="button"
              onClick={handleLogout}
              className="touch-target inline-flex items-center justify-center gap-2 rounded-xl border-2 border-rose-300 bg-rose-50 px-4 py-3 text-base font-bold text-rose-800 hover:bg-rose-100"
            >
              <LogOut className="h-5 w-5" />
              <span>{t('common.logout')}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Share links */}
      <section className="rounded-3xl border-2 border-[#E7DEC8] bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold text-[#1F2A5C]">
          <Share2 className="h-6 w-6 text-[#C8A24A]" />
          <span>{t('profile.activeLinksTitle')}</span>
        </h2>

        {links.length === 0 ? (
          <p className="text-base text-slate-600">{t('profile.noLinks')}</p>
        ) : (
          <div className="space-y-3">
            {links.map((link) => {
              const expired = new Date(link.expiresAt) <= new Date();
              return (
                <div
                  key={link._id}
                  className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-[#FBF8F1] p-4"
                >
                  <div>
                    <div className="font-bold text-[#1F2A5C]">
                      {link.documentId?.title || 'Document'}
                    </div>
                    <div className="text-sm text-slate-600">
                      {t('profile.linkExpires', { date: formatShortDate(link.expiresAt) })}
                    </div>
                  </div>
                  {link.revoked || expired ? (
                    <span className="rounded-xl bg-slate-200 px-3 py-1.5 text-sm font-bold text-slate-700">
                      {t('profile.linkTurnedOff')}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleRevoke(link._id)}
                      className="touch-target inline-flex items-center gap-2 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2 text-sm font-bold text-rose-800"
                    >
                      <Link2Off className="h-4 w-4" />
                      <span>{t('profile.turnOffLink')}</span>
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Activity log */}
      <section className="rounded-3xl border-2 border-[#E7DEC8] bg-white p-6 shadow-sm">
        <h2 className="mb-4 flex items-center gap-2 font-display text-2xl font-bold text-[#1F2A5C]">
          <Activity className="h-6 w-6 text-[#C8A24A]" />
          <span>{t('profile.activityTitle')}</span>
        </h2>

        {logs.length === 0 ? (
          <p className="text-base text-slate-600">{t('profile.noActivity')}</p>
        ) : (
          <ul className="divide-y divide-slate-200">
            {logs.map((item) => (
              <li key={item._id} className="flex flex-wrap items-center justify-between gap-2 py-3 text-base">
                <div>
                  <span className="mr-2 rounded-lg bg-[#1F2A5C]/10 px-2.5 py-0.5 text-sm font-bold uppercase text-[#1F2A5C]">
                    {item.action.replace('_', ' ')}
                  </span>
                  <span className="font-semibold text-slate-800">{item.documentTitle || 'Document'}</span>
                </div>
                <span className="text-sm text-slate-500">
                  {new Date(item.timestamp).toLocaleString('en-IN')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
