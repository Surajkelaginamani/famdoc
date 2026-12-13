import { useState } from 'react';
import { Eye, EyeOff, Lock, Phone, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageToggle } from '../components/LanguageToggle.jsx';

export function Login() {
  const { t } = useTranslation();
  const { user, login } = useAuth();
  const navigate = useNavigate();

  const [mobile, setMobile] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  if (user) {
    return <Navigate to={user.mustChangePassword ? '/change-password' : '/'} replace />;
  }

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const loggedIn = await login(mobile, password);
      if (loggedIn.mustChangePassword) {
        navigate('/change-password', { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    } catch (err) {
      setError(err?.response?.data?.error || t('login.errorInvalid'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="kelaginamani-border-pattern flex min-h-[calc(100dvh-68px)] items-center justify-center px-3 py-6 sm:px-4 sm:py-8">
      <div className="w-full max-w-md rounded-3xl border-4 border-[#C8A24A] bg-white p-5 shadow-vault sm:p-8">
        <div className="mb-6 flex items-center justify-between gap-2">
          <div className="flex h-14 w-14 items-center justify-center rounded-full border-2 border-[#E8C76E] bg-gradient-to-br from-[#2B3A7C] via-[#1B2554] to-[#101738] shadow-[0_0_0_3px_rgba(200,162,74,0.22)]">
            <span className="font-display bg-gradient-to-b from-[#FFF1BD] via-[#E4BA58] to-[#B88C2D] bg-clip-text text-3xl font-bold text-transparent">
              {t('brand.monogram')}
            </span>
          </div>
          <LanguageToggle />
        </div>

        <h1 className="font-display text-3xl font-bold text-[#1F2A5C]">{t('login.title')}</h1>
        <p className="mt-1.5 text-base text-slate-600">{t('login.subtitle')}</p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div>
            <label htmlFor="mobile" className="mb-1.5 flex items-center gap-2 text-base font-bold text-[#1F2A5C]">
              <Phone className="h-5 w-5 text-[#C8A24A]" />
              <span>{t('login.mobileLabel')}</span>
            </label>
            <input
              id="mobile"
              type="tel"
              inputMode="numeric"
              autoComplete="tel"
              required
              value={mobile}
              onChange={(e) => setMobile(e.target.value)}
              placeholder={t('login.mobilePlaceholder')}
              className="min-h-[58px] w-full rounded-2xl border-2 border-slate-300 px-4 text-lg font-medium focus:border-[#1F2A5C] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="password" className="mb-1.5 flex items-center gap-2 text-base font-bold text-[#1F2A5C]">
              <Lock className="h-5 w-5 text-[#C8A24A]" />
              <span>{t('login.passwordLabel')}</span>
            </label>
            <input
              id="password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={t('login.passwordPlaceholder')}
              className="min-h-[58px] w-full rounded-2xl border-2 border-slate-300 px-4 text-lg font-medium focus:border-[#1F2A5C] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="touch-target mt-2 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-[#FBF8F1] px-4 py-2 text-sm font-bold text-[#1F2A5C] hover:bg-[#FFF8E6]"
            >
              {showPassword ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
              <span>{showPassword ? t('login.hidePassword') : t('login.showPassword')}</span>
            </button>
          </div>

          {error && (
            <div className="rounded-2xl border border-rose-300 bg-rose-50 px-4 py-3 text-base font-bold text-rose-900">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="touch-target flex min-h-[60px] w-full items-center justify-center gap-2 rounded-2xl bg-[#1F2A5C] px-6 py-3 text-xl font-bold text-white shadow-md transition hover:bg-[#2a3875] disabled:opacity-60"
          >
            <ShieldCheck className="h-6 w-6 text-[#C8A24A]" />
            <span>{submitting ? t('login.signingIn') : t('login.submit')}</span>
          </button>
        </form>
      </div>
    </div>
  );
}
