import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client.js';
import { clearAllOfflineData, initOfflineUserKey, listSavedOfflineDocs } from '../offline/db.js';
import { syncOfflineUploadQueue } from '../offline/sync.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const { i18n } = useTranslation();
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem('kfv_user');
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [loading, setLoading] = useState(true);
  const [isOnline, setIsOnline] = useState(typeof navigator !== 'undefined' ? navigator.onLine : true);
  const [largeText, setLargeText] = useState(() => localStorage.getItem('kfv_large_text') === '1');
  const [offlineDocIds, setOfflineDocIds] = useState(new Set());
  const [installPromptEvent, setInstallPromptEvent] = useState(null);
  const [installDismissed, setInstallDismissed] = useState(
    () => localStorage.getItem('kfv_install_dismissed') === '1'
  );

  const refreshOfflineIds = useCallback(async () => {
    try {
      const items = await listSavedOfflineDocs();
      setOfflineDocIds(new Set(items.map((d) => d._id)));
    } catch {
      setOfflineDocIds(new Set());
    }
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('large-text', largeText);
    localStorage.setItem('kfv_large_text', largeText ? '1' : '0');
  }, [largeText]);

  useEffect(() => {
    const handleOnline = async () => {
      setIsOnline(true);
      await syncOfflineUploadQueue();
    };
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    const handler = (e) => {
      e.preventDefault();
      setInstallPromptEvent(e);
    };
    window.addEventListener('beforeinstallprompt', handler);
    return () => window.removeEventListener('beforeinstallprompt', handler);
  }, []);

  useEffect(() => {
    let active = true;
    async function verifySession() {
      await refreshOfflineIds();
      if (!navigator.onLine) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await api.get('/api/auth/me');
        if (!active) return;
        setUser(res.data.user);
        localStorage.setItem('kfv_user', JSON.stringify(res.data.user));
        if (res.data.user?.language) {
          i18n.changeLanguage(res.data.user.language);
          localStorage.setItem('kfv_lang', res.data.user.language);
        }
        await syncOfflineUploadQueue();
      } catch (err) {
        if (!active) return;
        if (err?.response?.status === 401) {
          setUser(null);
          localStorage.removeItem('kfv_user');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    verifySession();
    return () => {
      active = false;
    };
  }, [i18n, refreshOfflineIds]);

  const login = async (mobile, password) => {
    const res = await api.post('/api/auth/login', { mobile, password });
    const loggedInUser = res.data.user;
    setUser(loggedInUser);
    localStorage.setItem('kfv_user', JSON.stringify(loggedInUser));
    if (loggedInUser.language) {
      i18n.changeLanguage(loggedInUser.language);
      localStorage.setItem('kfv_lang', loggedInUser.language);
    }
    // Derive Web Crypto key from user password for offline IndexedDB encryption
    try {
      await initOfflineUserKey(loggedInUser._id, password);
    } catch (err) {
      console.error('Could not init offline crypto key:', err);
    }
    await refreshOfflineIds();
    return loggedInUser;
  };

  const logout = async () => {
    try {
      if (navigator.onLine) {
        await api.post('/api/auth/logout');
      }
    } finally {
      await clearAllOfflineData().catch(() => {});
      localStorage.removeItem('kfv_user');
      setUser(null);
      setOfflineDocIds(new Set());
    }
  };

  const toggleLanguage = async () => {
    const next = i18n.language === 'kn' ? 'en' : 'kn';
    i18n.changeLanguage(next);
    localStorage.setItem('kfv_lang', next);
    if (user && navigator.onLine) {
      try {
        const res = await api.patch('/api/auth/language', { language: next });
        setUser(res.data.user);
        localStorage.setItem('kfv_user', JSON.stringify(res.data.user));
      } catch {
        // Ignore if network drops temporarily
      }
    }
  };

  const triggerInstall = async () => {
    if (!installPromptEvent) return false;
    installPromptEvent.prompt();
    const { outcome } = await installPromptEvent.userChoice;
    if (outcome === 'accepted') {
      setInstallPromptEvent(null);
    }
    return outcome === 'accepted';
  };

  const dismissInstallPrompt = () => {
    setInstallDismissed(true);
    localStorage.setItem('kfv_install_dismissed', '1');
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        setUser,
        loading,
        isOnline,
        largeText,
        setLargeText,
        offlineDocIds,
        refreshOfflineIds,
        login,
        logout,
        toggleLanguage,
        installPromptEvent,
        installDismissed,
        triggerInstall,
        dismissInstallPrompt,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
