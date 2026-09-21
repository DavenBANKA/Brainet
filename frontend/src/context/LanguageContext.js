import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import SETTINGS_I18N from '../i18n/settingsStrings';
import UI_I18N from '../i18n/uiStrings';
import { useAuth } from './AuthContext';

const LanguageContext = createContext({
  language: 'fr',
  setLanguage: () => {},
  t: (key) => key
});

export function LanguageProvider({ children }) {
  const { user } = useAuth();

  const [language, setLanguageState] = useState(() => {
    if (typeof localStorage === 'undefined') return 'fr';
    const ls = localStorage.getItem('language');
    return ls === 'en' ? 'en' : 'fr';
  });

  useEffect(() => {
    const sl = user?.settings?.language;
    if (sl === 'en' || sl === 'fr') setLanguageState(sl);
  }, [user?.settings?.language]);

  useEffect(() => {
    const lang = language === 'en' ? 'en' : 'fr';
    document.documentElement.lang = lang === 'en' ? 'en' : 'fr';
    localStorage.setItem('language', lang);
  }, [language]);

  const setLanguage = useCallback((lang) => {
    setLanguageState(lang === 'en' ? 'en' : 'fr');
  }, []);

  const t = useCallback(
    (key) => {
      // Chercher dans uiStrings d'abord, puis settingsStrings
      const uiPack = UI_I18N[language] || UI_I18N.fr;
      if (uiPack[key] !== undefined) return uiPack[key];
      const pack = SETTINGS_I18N[language] || SETTINGS_I18N.fr;
      return pack[key] ?? SETTINGS_I18N.fr[key] ?? UI_I18N.fr[key] ?? key;
    },
    [language]
  );

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      t
    }),
    [language, setLanguage, t]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
