// Reviewed learning-copy addendum; no customer data or runtime API calls.
const loaders: Record<string, () => Record<string, string>> = {
  'es': () => require('@/locales/generated/learning-final/es.json'),
  'fr': () => require('@/locales/generated/learning-final/fr.json'),
  'de': () => require('@/locales/generated/learning-final/de.json'),
  'pt': () => require('@/locales/generated/learning-final/pt.json'),
  'it': () => require('@/locales/generated/learning-final/it.json'),
  'ja': () => require('@/locales/generated/learning-final/ja.json'),
  'ko': () => require('@/locales/generated/learning-final/ko.json'),
  'zh-Hant': () => require('@/locales/generated/learning-final/zh-Hant.json'),
  'nl': () => require('@/locales/generated/learning-final/nl.json'),
  'sv': () => require('@/locales/generated/learning-final/sv.json'),
  'nb': () => require('@/locales/generated/learning-final/nb.json'),
  'da': () => require('@/locales/generated/learning-final/da.json'),
  'fi': () => require('@/locales/generated/learning-final/fi.json'),
  'pl': () => require('@/locales/generated/learning-final/pl.json'),
  'tr': () => require('@/locales/generated/learning-final/tr.json'),
  'ar': () => require('@/locales/generated/learning-final/ar.json'),
  'cs': () => require('@/locales/generated/learning-final/cs.json'),
  'he': () => require('@/locales/generated/learning-final/he.json'),
  'ro': () => require('@/locales/generated/learning-final/ro.json'),
  'el': () => require('@/locales/generated/learning-final/el.json'),
  'hu': () => require('@/locales/generated/learning-final/hu.json'),
  'th': () => require('@/locales/generated/learning-final/th.json'),
  'vi': () => require('@/locales/generated/learning-final/vi.json'),
  'id': () => require('@/locales/generated/learning-final/id.json'),
  'ms': () => require('@/locales/generated/learning-final/ms.json'),
  'hi': () => require('@/locales/generated/learning-final/hi.json'),
  'uk': () => require('@/locales/generated/learning-final/uk.json'),
  'zh-Hans': () => require('@/locales/generated/learning-final/zh-Hans.json'),
};
let keys: Record<string, string> | undefined;
const cache = new Map<string, Record<string, string>>();
export function getLearningStatic(language: string, english: string): string | undefined {
  if (!Object.prototype.hasOwnProperty.call(loaders, language)) return undefined;
  const dictionary = keys ?? (keys = require('@/locales/generated/learning-final/keys.json'));
  if (!Object.prototype.hasOwnProperty.call(dictionary, english)) return undefined;
  const locale = cache.get(language) ?? loaders[language]();
  cache.set(language, locale);
  return locale[dictionary[english]];
}
