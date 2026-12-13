import { ArrowLeft, LogOut, Sparkles, Type } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { LanguageToggle } from './LanguageToggle.jsx';

export function Header() {
  const { t } = useTranslation();
  const { user, logout, largeText, setLargeText } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const isHome = location.pathname === '/';

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-30 border-b-2 border-[#C8A24A]/65 bg-gradient-to-b from-[#192352] via-[#1F2A5C] to-[#151E47] text-white shadow-[0_6px_24px_rgba(18,24,58,0.28)]">
      {/* Subtle top gold heritage hairline */}
      <div className="h-1 w-full bg-gradient-to-r from-[#8C6A22] via-[#F2D583] to-[#8C6A22]" />

      {/* Row 1: Rich Brand Crest & Full Title */}
      <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-3.5 py-3 sm:px-5 sm:py-3.5">
        <Link to={user ? '/' : '/login'} className="flex min-w-0 items-center gap-3 focus:outline-none">
          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full border-2 border-[#E8C76E] bg-gradient-to-br from-[#2B3A7C] via-[#1B2554] to-[#101738] shadow-[0_0_0_3px_rgba(200,162,74,0.22),inset_0_1px_4px_rgba(255,255,255,0.2)] sm:h-14 sm:w-14">
            <span className="font-display bg-gradient-to-b from-[#FFF1BD] via-[#E4BA58] to-[#B88C2D] bg-clip-text text-2xl font-bold text-transparent sm:text-3xl">
              {t('brand.monogram')}
            </span>
          </div>

          <div className="min-w-0 leading-tight">
            <div className="flex items-center gap-1.5">
              <span className="font-display bg-gradient-to-r from-[#FFF4CC] via-[#E8C060] to-[#FFF1BD] bg-clip-text text-[20px] font-bold tracking-wide text-transparent sm:text-2xl">
                {t('brand.name')}
              </span>
            </div>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs font-medium tracking-wide text-[#EBD9A8] sm:text-sm">
              <Sparkles className="h-3 w-3 shrink-0 text-[#D9B45A]" />
              <span>{t('brand.tagline')}</span>
            </div>
          </div>
        </Link>

        {/* Desktop inline controls */}
        <div className="hidden shrink-0 items-center gap-2 sm:flex">
          <button
            type="button"
            onClick={() => setLargeText((v) => !v)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#C8A24A]/45 bg-white/10 px-3.5 py-2 text-sm font-semibold text-[#FFF7DF] transition hover:bg-white/20"
          >
            <Type className="h-4 w-4 text-[#E5BE62]" />
            <span>{largeText ? t('common.normalText') : t('common.largerText')}</span>
          </button>

          <LanguageToggle />

          {user && !isHome && (
            <Link
              to="/"
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-gradient-to-b from-[#E7C66C] to-[#C8A24A] px-3.5 py-2 text-sm font-bold text-[#1A2352] shadow transition hover:brightness-105"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>{t('common.backHome')}</span>
            </Link>
          )}

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-rose-300/45 bg-rose-950/50 px-3.5 py-2 text-sm font-semibold text-rose-100 transition hover:bg-rose-800"
            >
              <LogOut className="h-4 w-4" />
              <span>{t('common.logout')}</span>
            </button>
          )}
        </div>
      </div>

      {/* Row 2: Mobile Action Bar with full clear labels (never truncated, always visible) */}
      <div className="border-t border-[#C8A24A]/25 bg-[#12193B]/80 px-3 py-2 sm:hidden">
        <div className={`grid gap-2 ${user ? 'grid-cols-3' : 'grid-cols-2'}`}>
          <button
            type="button"
            onClick={() => setLargeText((v) => !v)}
            className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#C8A24A]/40 bg-white/10 px-2 py-2 text-xs font-bold text-[#FFF7DF] transition active:scale-[0.98]"
          >
            <Type className="h-4 w-4 shrink-0 text-[#E5BE62]" />
            <span className="truncate">{largeText ? t('common.normalText') : t('common.largerText')}</span>
          </button>

          <LanguageToggle className="w-full px-2 text-xs" />

          {user && (
            <button
              type="button"
              onClick={handleLogout}
              className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-rose-300/45 bg-rose-950/60 px-2 py-2 text-xs font-bold text-rose-100 transition hover:bg-rose-800 active:scale-[0.98]"
            >
              <LogOut className="h-4 w-4 shrink-0" />
              <span className="truncate">{t('common.logout')}</span>
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
