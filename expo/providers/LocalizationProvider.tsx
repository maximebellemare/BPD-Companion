import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { i18n, ensureLanguageResources, SupportedLanguage } from '@/lib/i18n';
import { Alert, I18nManager, Platform } from 'react-native';
import { isRtlLanguage } from '@/lib/i18n/languages';
import { RELEASE_LANGUAGES } from '@/lib/i18n/releaseLanguages';

const RESTART_COPY: Record<SupportedLanguage, string> = {
  "en": "Close and reopen the app to apply the new layout.",
  "es": "Cierra y vuelve a abrir la aplicación para aplicar el nuevo diseño.",
  "fr": "Fermez et rouvrez l’application pour appliquer la nouvelle disposition.",
  "de": "Schließe die App und öffne sie erneut, um das neue Layout anzuwenden.",
  "pt": "Feche e reabra o aplicativo para aplicar o novo layout.",
  "it": "Chiudi e riapri l’app per applicare il nuovo layout.",
  "ja": "新しいレイアウトを適用するには、アプリを閉じて開き直してください。",
  "ko": "새로운 화면 배치를 적용하려면 앱을 닫았다가 다시 열어 주세요.",
  "zh-Hant": "請關閉並重新開啟應用程式，以套用新的版面配置。",
  "nl": "Sluit de app en open deze opnieuw om de nieuwe indeling toe te passen.",
  "sv": "Stäng appen och öppna den igen för att tillämpa den nya layouten.",
  "nb": "Lukk appen og åpne den på nytt for å bruke den nye layouten.",
  "da": "Luk appen, og åbn den igen for at anvende det nye layout.",
  "fi": "Ota uusi asettelu käyttöön sulkemalla sovellus ja avaamalla se uudelleen.",
  "pl": "Zamknij i ponownie otwórz aplikację, aby zastosować nowy układ.",
  "tr": "Yeni düzeni uygulamak için uygulamayı kapatıp yeniden açın.",
  "ar": "أغلق التطبيق وأعد فتحه لتطبيق تخطيط الواجهة الجديد.",
  "cs": "Zavřete a znovu otevřete aplikaci, aby se použilo nové rozložení.",
  "he": "יש לסגור את האפליקציה ולפתוח אותה מחדש כדי להחיל את הפריסה החדשה.",
  "ro": "Închide și redeschide aplicația pentru a aplica noul aspect.",
  "el": "Κλείστε και ανοίξτε ξανά την εφαρμογή για να εφαρμοστεί η νέα διάταξη.",
  "hu": "Az új elrendezés alkalmazásához zárd be, majd nyisd meg újra az alkalmazást.",
  "th": "ปิดแอปแล้วเปิดใหม่เพื่อใช้รูปแบบการจัดวางใหม่",
  "vi": "Đóng và mở lại ứng dụng để áp dụng bố cục mới.",
  "id": "Tutup dan buka kembali aplikasi untuk menerapkan tata letak baru.",
  "ms": "Tutup dan buka semula aplikasi untuk menggunakan susun atur baharu.",
  "hi": "नया लेआउट लागू करने के लिए ऐप बंद करके फिर से खोलें।",
  "uk": "Закрийте та знову відкрийте застосунок, щоб застосувати нове розташування елементів.",
  "zh-Hans": "请关闭并重新打开应用，以应用新的界面布局。"
};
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

function syncLayoutDirection(language: SupportedLanguage): boolean {
  if (Platform.OS === 'web' || !RELEASE_LANGUAGES.some(isRtlLanguage)) return false;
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
        const directionChanged = syncLayoutDirection(usable);
        if (!mounted) return;
        setLanguageState(usable);
        setSource(usable === resolved.language ? resolved.source : 'fallback');
        if (directionChanged) Alert.alert('BPD Companion', RESTART_COPY[usable]);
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
    if (syncLayoutDirection(selectableLanguage)) {
      Alert.alert('BPD Companion', RESTART_COPY[selectableLanguage]);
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
