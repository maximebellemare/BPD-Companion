import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import { DEFAULT_LANGUAGE, SUPPORTED_LANGUAGES } from './languageStorage';
import { loadGeneratedLocale } from './generatedResources';
import { getLanguageInfo, getIntlLocale } from './languages';
import { i18nNamespaces, i18nResources, SupportedLanguage } from './resources';

void i18n
  .use(initReactI18next)
  .init({
    resources: i18nResources,
    lng: DEFAULT_LANGUAGE,
    fallbackLng: DEFAULT_LANGUAGE,
    supportedLngs: SUPPORTED_LANGUAGES,
    ns: i18nNamespaces,
    defaultNS: 'common',
    interpolation: {
      escapeValue: false,
    },
    returnEmptyString: false,
    saveMissing: __DEV__,
    missingKeyHandler: (_languages, namespace, key) => {
      if (__DEV__) {
        console.warn('[i18n] Missing translation key', { namespace, key });
      }
    },
    parseMissingKeyHandler: (key, defaultValue) => defaultValue ?? (__DEV__ ? key : ''),
    compatibilityJSON: 'v4',
  });

const loadedLanguages = new Set<string>(['en']);
export function ensureLanguageResources(language: SupportedLanguage): boolean {
  if (loadedLanguages.has(language)) return true;
  const generated = loadGeneratedLocale(language);
  if (!generated) return language === 'es';
  for (const [namespace, bundle] of Object.entries(generated.resources)) {
    i18n.addResourceBundle(language, namespace, bundle, true, true);
  }
  loadedLanguages.add(language);
  return true;
}
export { i18n };
export type { SupportedLanguage };

export function isSpanish(language: SupportedLanguage): boolean {
  return language === 'es';
}

export function getAiLanguageInstruction(language: SupportedLanguage): string | null {
  if (language === 'en') return null;
  if (language === 'es') return i18n.t('companion:aiLanguageInstruction', { lng: 'es' });
  return 'Respond naturally in ' + getLanguageInfo(language)[2] + '. Keep the same safety boundaries. Do not diagnose or replace professional care. Use region-appropriate crisis guidance only when verified.';
}

export function formatDateForLanguage(
  timestamp: number | null | undefined,
  language: SupportedLanguage,
  options: Intl.DateTimeFormatOptions = { month: 'short', day: 'numeric', year: 'numeric' },
): string | null {
  if (!timestamp) return null;
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return null;
  return new Intl.DateTimeFormat(getIntlLocale(language), options).format(date);
}
