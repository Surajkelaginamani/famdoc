import { useState } from 'react';
import { KeyRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';
import { initOfflineUserKey } from '../offline/db.js';

export function ChangePassword() {
  const { t } = useTranslation();
  const { user, setUser } = useAuth();
  const navigate = useNavigate();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 8) {
      setError(t('changePassword.tooShort'));
      return;
    }
    if (newPassword !== confirmPassword) {
      setError(t('changePassword.mismatch'));
      return;
    }

    setSaving(true);
    try {
      const res = await api.post('/api/auth/change-password', {
        currentPassword,
        newPassword,
      });
      setUser(res.data.user);
      localStorage.setItem('kfv_user', JSON.stringify(res.data.user));
      await initOfflineUserKey(res.data.user._id, newPassword).catch(() => {});
      navigate('/', { replace: true });
    } catch (err) {
      setError(err?.response?.data?.error || 'Could not update password.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-md px-4 py-8">
      <div className="rounded-3xl border-2 border-[#C8A24A] bg-white p-6 shadow-vault sm:p-8">
        <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-[#1F2A5C] text-[#C8A24A]">
          <KeyRound className="h-6 w-6" />
        </div>
        <h1 className="font-display text-2xl font-bold text-[#1F2A5C]">{t('changePassword.title')}</h1>
        <p className="mt-1 text-base text-slate-600">{t('changePassword.subtitle')}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {!user?.mustChangePassword && (
            <div>
              <label className="mb-1 block text-base font-bold text-[#1F2A5C]">
                {t('changePassword.currentLabel')}
              </label>
              <input
                type="password"
                required
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-lg"
              />
            </div>
          )}

          <div>
            <label className="mb-1 block text-base font-bold text-[#1F2A5C]">
              {t('changePassword.newLabel')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-lg"
            />
          </div>

          <div>
            <label className="mb-1 block text-base font-bold text-[#1F2A5C]">
              {t('changePassword.confirmLabel')}
            </label>
            <input
              type="password"
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              className="min-h-[56px] w-full rounded-xl border-2 border-slate-300 px-4 text-lg"
            />
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 px-4 py-3 text-base font-bold text-rose-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={saving}
            className="touch-target min-h-[58px] w-full rounded-2xl bg-[#1F2A5C] px-6 py-3 text-lg font-bold text-white"
          >
            {saving ? t('common.loading') : t('changePassword.submit')}
          </button>
        </form>
      </div>
    </div>
  );
}
