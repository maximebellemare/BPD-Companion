import { useTranslation } from 'react-i18next';
import { i18n } from '@/lib/i18n';
import { normalizeLanguageTag } from '@/lib/i18n/languages';
import { staticTranslations } from '@/lib/i18n/generatedResources';

/** Subscription to language context ensures inline JSX re-renders on a locale change. */
export default function StaticCopy({ english, lookup }: { english: string; lookup: string }) {
  useTranslation('common', { useSuspense: false });
  const language = normalizeLanguageTag(i18n.language) ?? 'en';
  if (language === 'en') return english;
  const translated = staticTranslations[language]?.[lookup];
  if (!translated) return english;
  const start = english.match(/^\s*/)?.[0] ?? '';
  const end = english.match(/\s*$/)?.[0] ?? '';
  return start + translated + end;
}
