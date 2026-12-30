import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { i18n, ensureLanguageResources, SupportedLanguage } from '@/lib/i18n';
import { Alert, I18nManager, Platform } from 'react-native';
import { isRtlLanguage } from '@/lib/i18n/languages';
import { LOCALIZATION_QA } from '@/lib/i18n/releaseLanguages';
import {
  DEFAULT_LANGUAGE,
  isLanguageSelectable,
  LanguageSource,
  resolveInitialLanguage,
  setStoredLanguageOverride,
} from '@/lib/i18n/languageStorage';

type LocalizationContextValue = {
  language: SupportedLanguage;
  source: LanguageSource;
  isReady: boolean;
  setLanguage: (language: SupportedLanguage) => Promise<void>;
};

function syncQADirection(language: SupportedLanguage): boolean {
  if (!LOCALIZATION_QA || Platform.OS === 'web') return false;
  const rtl = isRtlLanguage(language);
  I18nManager.allowRTL(rtl);
  I18nManager.forceRTL(rtl);
  return I18nManager.isRTL !== rtl;
}

const LocalizationContext = createContext<LocalizationContextValue | null>(null);

export function LocalizationProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<SupportedLanguage>(DEFAULT_LANGUAGE);
  const [source, setSource] = useState<LanguageSource>('fallback');
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    let mounted = true;
    void resolveInitialLanguage()
      .then(async (resolved) => {
        const usable = ensureLanguageResources(resolved.language) ? resolved.language : DEFAULT_LANGUAGE;
        await i18n.changeLanguage(usable);
        syncQADirection(usable);
        if (!mounted) return;
        setLanguageState(usable);
        setSource(usable === resolved.language ? resolved.source : 'fallback');
      })
      .finally(() => {
        if (mounted) setIsReady(true);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const setLanguage = useCallback(async (nextLanguage: SupportedLanguage) => {
    const selectableLanguage = isLanguageSelectable(nextLanguage) && ensureLanguageResources(nextLanguage) ? nextLanguage : DEFAULT_LANGUAGE;
    await i18n.changeLanguage(selectableLanguage);
    setLanguageState(selectableLanguage);
    setSource('manual');
    await setStoredLanguageOverride(selectableLanguage);
    if (syncQADirection(selectableLanguage)) {
      Alert.alert('Localization QA', 'Close and reopen this test app to apply the layout direction.');
    }
  }, []);

  const value = useMemo<LocalizationContextValue>(() => ({
    language,
    source,
    isReady,
    setLanguage,
  }), [isReady, language, setLanguage, source]);

  return (
    <LocalizationContext.Provider value={value}>
      {children}
    </LocalizationContext.Provider>
  );
}

export function useLocalization(): LocalizationContextValue {
  const value = useContext(LocalizationContext);
  if (!value) {
    throw new Error('useLocalization must be used within LocalizationProvider');
  }
  return value;
}
