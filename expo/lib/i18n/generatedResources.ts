import { getLearningStatic } from './learningStatic';
// Generated from explicitly reviewed catalogs; release list remains independent.
export type GeneratedLocale = {
  resources: Record<string, Record<string, unknown>>;
  static: Record<string, string>;
};
const loaders: Record<string, () => GeneratedLocale> = {
  'es': () => ({ resources: require('@/locales/generated/es/resources.json'), static: require('@/locales/generated/es/static.json') }),
  'fr': () => ({ resources: require('@/locales/generated/fr/resources.json'), static: require('@/locales/generated/fr/static.json') }),
  'de': () => ({ resources: require('@/locales/generated/de/resources.json'), static: require('@/locales/generated/de/static.json') }),
  'pt': () => ({ resources: require('@/locales/generated/pt/resources.json'), static: require('@/locales/generated/pt/static.json') }),
  'it': () => ({ resources: require('@/locales/generated/it/resources.json'), static: require('@/locales/generated/it/static.json') }),
  'ja': () => ({ resources: require('@/locales/generated/ja/resources.json'), static: require('@/locales/generated/ja/static.json') }),
  'ko': () => ({ resources: require('@/locales/generated/ko/resources.json'), static: require('@/locales/generated/ko/static.json') }),
  'zh-Hant': () => ({ resources: require('@/locales/generated/zh-Hant/resources.json'), static: require('@/locales/generated/zh-Hant/static.json') }),
  'nl': () => ({ resources: require('@/locales/generated/nl/resources.json'), static: require('@/locales/generated/nl/static.json') }),
  'sv': () => ({ resources: require('@/locales/generated/sv/resources.json'), static: require('@/locales/generated/sv/static.json') }),
  'nb': () => ({ resources: require('@/locales/generated/nb/resources.json'), static: require('@/locales/generated/nb/static.json') }),
  'da': () => ({ resources: require('@/locales/generated/da/resources.json'), static: require('@/locales/generated/da/static.json') }),
  'fi': () => ({ resources: require('@/locales/generated/fi/resources.json'), static: require('@/locales/generated/fi/static.json') }),
  'pl': () => ({ resources: require('@/locales/generated/pl/resources.json'), static: require('@/locales/generated/pl/static.json') }),
  'tr': () => ({ resources: require('@/locales/generated/tr/resources.json'), static: require('@/locales/generated/tr/static.json') }),
  'ar': () => ({ resources: require('@/locales/generated/ar/resources.json'), static: require('@/locales/generated/ar/static.json') }),
  'cs': () => ({ resources: require('@/locales/generated/cs/resources.json'), static: require('@/locales/generated/cs/static.json') }),
  'he': () => ({ resources: require('@/locales/generated/he/resources.json'), static: require('@/locales/generated/he/static.json') }),
  'ro': () => ({ resources: require('@/locales/generated/ro/resources.json'), static: require('@/locales/generated/ro/static.json') }),
  'el': () => ({ resources: require('@/locales/generated/el/resources.json'), static: require('@/locales/generated/el/static.json') }),
  'hu': () => ({ resources: require('@/locales/generated/hu/resources.json'), static: require('@/locales/generated/hu/static.json') }),
  'th': () => ({ resources: require('@/locales/generated/th/resources.json'), static: require('@/locales/generated/th/static.json') }),
  'vi': () => ({ resources: require('@/locales/generated/vi/resources.json'), static: require('@/locales/generated/vi/static.json') }),
  'id': () => ({ resources: require('@/locales/generated/id/resources.json'), static: require('@/locales/generated/id/static.json') }),
  'ms': () => ({ resources: require('@/locales/generated/ms/resources.json'), static: require('@/locales/generated/ms/static.json') }),
  'hi': () => ({ resources: require('@/locales/generated/hi/resources.json'), static: require('@/locales/generated/hi/static.json') }),
  'uk': () => ({ resources: require('@/locales/generated/uk/resources.json'), static: require('@/locales/generated/uk/static.json') }),
  'zh-Hans': () => ({ resources: require('@/locales/generated/zh-Hans/resources.json'), static: require('@/locales/generated/zh-Hans/static.json') }),
};
const cache = new Map<string, GeneratedLocale>();
export function loadGeneratedLocale(language: string): GeneratedLocale | undefined {
  if (!Object.prototype.hasOwnProperty.call(loaders, language)) return undefined;
  const cached = cache.get(language);
  if (cached) return cached;
  const locale = loaders[language]();
  cache.set(language, locale);
  return locale;
}
let keys: Record<string, string> | undefined;
export function getGeneratedStatic(language: string, english: string): string | undefined {
  const locale = loadGeneratedLocale(language);
  if (!locale) return undefined;
  const dictionary = keys ?? (keys = require('@/locales/generated/static-keys.json'));
  if (Object.prototype.hasOwnProperty.call(dictionary, english)) {
    const value = locale.static[dictionary[english]];
    if (value) return value;
  }
  return getLearningStatic(language, english);
}
