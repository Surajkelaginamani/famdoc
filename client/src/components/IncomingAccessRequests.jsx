import { useCallback, useEffect, useState } from 'react';
import { Bell, Check, CheckCheck, X } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export function IncomingAccessRequests({ onResponded }) {
  const { t } = useTranslation();
  const { user, isOnline } = useAuth();
  const [requests, setRequests] = useState([]);
  const [busyId, setBusyId] = useState('');

  const loadRequests = useCallback(async () => {
    if (!user || !isOnline) return;
    try {
      const res = await api.get('/api/access-requests/incoming');
      setRequests(res.data.requests || []);
    } catch {
      // Ignore transient errors
    }
  }, [user, isOnline]);

  useEffect(() => {
    loadRequests();
  }, [loadRequests]);

  const handleRespond = async (reqId, decision) => {
    setBusyId(reqId);
    try {
      await api.patch(`/api/access-requests/${reqId}/respond`, { decision });
      await loadRequests();
      onResponded?.();
    } finally {
      setBusyId('');
    }
  };

  if (requests.length === 0) return null;

  return (
    <section className="mb-6 rounded-3xl border-2 border-[#C8A24A] bg-[#FFF8E6] p-4 shadow-sm sm:p-5">
      <div className="mb-3 flex items-center gap-2 font-display text-xl font-bold text-[#1F2A5C]">
        <Bell className="h-6 w-6 shrink-0 text-[#C8A24A]" />
        <span>{t('accessRequests.heading')} ({requests.length})</span>
      </div>

      <div className="space-y-3">
        {requests.map((req) => (
          <div
            key={req._id}
            className="rounded-2xl border border-[#C8A24A]/50 bg-white p-4 shadow-sm"
          >
            <p className="text-base font-bold text-[#1F2A5C]">
              {t('accessRequests.wantsToView', {
                name: req.requesterId?.name,
                mobile: req.requesterId?.mobile,
                title: req.documentId?.title,
              })}
            </p>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap">
              <button
                type="button"
                disabled={busyId === req._id}
                onClick={() => handleRespond(req._id, 'once')}
                className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#1F2A5C] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#2a3875] disabled:opacity-50"
              >
                <Check className="h-4 w-4 text-[#C8A24A]" />
                <span>{t('accessRequests.allowOnce')}</span>
              </button>

              <button
                type="button"
                disabled={busyId === req._id}
                onClick={() => handleRespond(req._id, 'always')}
                className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-emerald-800 disabled:opacity-50"
              >
                <CheckCheck className="h-4 w-4" />
                <span>
                  {t('accessRequests.allowAlways')} ({t('accessRequests.allowAlwaysHint')})
                </span>
              </button>

              <button
                type="button"
                disabled={busyId === req._id}
                onClick={() => handleRespond(req._id, 'denied')}
                className="touch-target inline-flex items-center justify-center gap-1.5 rounded-xl border border-rose-300 bg-rose-50 px-4 py-2.5 text-sm font-bold text-rose-800 hover:bg-rose-100 disabled:opacity-50"
              >
                <X className="h-4 w-4" />
                <span>{t('accessRequests.decline')}</span>
              </button>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
