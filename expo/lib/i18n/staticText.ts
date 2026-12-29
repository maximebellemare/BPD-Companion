import { i18n } from './index';
import { normalizeLanguageTag } from './languageStorage';
import { getGeneratedStatic, loadGeneratedLocale } from './generatedResources';
import { getSupplementalStatic } from './supplementalStatic';

export function localizedText(english: string, spanish: string): string {
  const lang = normalizeLanguageTag(i18n.language) ?? 'en';
  if (english === 'en' && spanish === 'es') return lang === 'es' ? 'es' : 'en';
  return getGeneratedStatic(lang, english) ?? getSupplementalStatic(lang, english) ?? (lang === 'es' ? spanish : english);
}

export function localizedArray(english: string[], spanish: string[]): string[] {
  const lang = normalizeLanguageTag(i18n.language) ?? 'en';
  if (lang === 'en') return english;
  if (lang === 'es' && !loadGeneratedLocale('es')) return spanish;
  return english.map((value, index) => localizedText(value, spanish[index] ?? value));
}

export function localizedArrayProxy(english: string[], spanish: string[]): string[] {
  return new Proxy(english, {
    get(_target, prop, receiver) {
      const source = localizedArray(english, spanish);
      const value = Reflect.get(source, prop, receiver);
      return typeof value === 'function' ? value.bind(source) : value;
    },
    ownKeys() {
      return Reflect.ownKeys(localizedArray(english, spanish));
    },
    getOwnPropertyDescriptor(_target, prop) {
      return Object.getOwnPropertyDescriptor(
        localizedArray(english, spanish),
        prop,
      );
    },
  }) as string[];
}

export function localizedField<T extends object>(
  item: T,
  field: string,
  english: string,
  spanish: string,
): T {
  return Object.defineProperty(item, field, {
    enumerable: true,
    configurable: true,
    get: () => localizedText(english, spanish),
  });
}

export function localizedFields<T extends object>(
  item: T,
  fields: Record<string, { en: string; es: string }>,
): T {
  for (const [field, copy] of Object.entries(fields)) {
    localizedField(item, field, copy.en, copy.es);
  }
  return item;
}

/** Locale-safe interpolation: values are runtime data, never part of a translated catalog. */
export function localizedTemplate(parts: string[], values: unknown[], spanish: string): string {
  let english = parts[0] ?? '';
  let pattern = english;
  for (let i = 0; i < values.length; i++) {
    english += String(values[i]) + (parts[i + 1] ?? '');
    pattern += '{{v' + i + '}}' + (parts[i + 1] ?? '');
  }
  const language = normalizeLanguageTag(i18n.language) ?? 'en';
  const translation = getGeneratedStatic(language, pattern);
  if (translation) {
    return translation.replace(/\{\{v(\d+)\}\}/g, (match, index: string) =>
      Number(index) < values.length ? String(values[Number(index)]) : match);
  }
  return language === 'es' ? spanish : english;
}

/** Preserve current English/Spanish fallbacks; use independently translated count-neutral copy
 * for other languages rather than English plural suffixes. Runtime values never leave device. */
export function localizedNeutral(pattern: string, values: unknown[], english: string, spanish: string): string {
  const language = normalizeLanguageTag(i18n.language) ?? 'en';
  const translated = getGeneratedStatic(language, pattern);
  if (!translated) return language === 'es' ? spanish : english;
  return translated.replace(/\{\{v(\d+)\}\}/g, (token, index: string) =>
    Number(index) < values.length ? String(values[Number(index)]) : token);
}
