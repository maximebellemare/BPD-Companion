import type { SupportedLanguage } from './languages';
/**
 * Safety detection candidates are deliberately NOT activated from generic translation catalogs.
 * Each group needs native-language clinical review, including negation, slang, false positives,
 * indirect expressions and code-switching. Locale approval is separate from copy review.
 */
export type SafetyPhraseGroup = string;
export type ReviewedSafetyPhrases = Partial<Record<SupportedLanguage, Record<SafetyPhraseGroup, readonly string[]>>>;
export const REVIEWED_SAFETY_PHRASES: ReviewedSafetyPhrases = {};
export function getReviewedSafetyPhrases(language: SupportedLanguage, group: SafetyPhraseGroup): readonly string[] {
  return REVIEWED_SAFETY_PHRASES[language]?.[group] ?? [];
}
