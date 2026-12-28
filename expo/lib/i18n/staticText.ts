import { i18n } from './index';
import { normalizeLanguageTag } from './languageStorage';
import { staticTranslations } from './generatedResources';

export function localizedText(english: string, spanish: string): string {
  const lang = normalizeLanguageTag(i18n.language) ?? 'en';
  if (english === 'en' && spanish === 'es') return lang === 'es' ? 'es' : 'en';
  return staticTranslations[lang]?.[english] ?? (lang === 'es' ? spanish : english);
}

export function localizedArray(english: string[], spanish: string[]): string[] {
  const lang = normalizeLanguageTag(i18n.language) ?? 'en';
  if (lang === 'en') return english;
  if (lang === 'es' && !staticTranslations.es) return spanish;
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
