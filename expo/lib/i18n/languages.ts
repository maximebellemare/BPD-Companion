/** Approved launch scope; never expose a locale until translation and device QA pass. */
export const LANGUAGES = [
  ['en','English','English','en-US'], ['es','Español','neutral Latin American Spanish','es-MX'],
  ['fr','Français','French','fr-FR'], ['de','Deutsch','German','de-DE'],
  ['pt','Português','Brazilian Portuguese','pt-BR'], ['it','Italiano','Italian','it-IT'],
  ['ja','日本語','Japanese','ja-JP'], ['ko','한국어','Korean','ko-KR'],
  ['zh-Hant','繁體中文','Traditional Chinese (Taiwan)','zh-TW'],
  ['nl','Nederlands','Dutch','nl-NL'], ['sv','Svenska','Swedish','sv-SE'],
  ['nb','Norsk','Norwegian Bokmål','nb-NO'], ['da','Dansk','Danish','da-DK'],
  ['fi','Suomi','Finnish','fi-FI'], ['pl','Polski','Polish','pl-PL'],
  ['tr','Türkçe','Turkish','tr-TR'], ['ar','العربية','Modern Standard Arabic','ar-SA'],
  ['cs','Čeština','Czech','cs-CZ'], ['he','עברית','Hebrew','he-IL'],
  ['ro','Română','Romanian','ro-RO'], ['el','Ελληνικά','Greek','el-GR'],
  ['hu','Magyar','Hungarian','hu-HU'], ['th','ไทย','Thai','th-TH'],
  ['vi','Tiếng Việt','Vietnamese','vi-VN'], ['id','Bahasa Indonesia','Indonesian','id-ID'],
  ['ms','Bahasa Melayu','Malay','ms-MY'], ['hi','हिन्दी','Hindi','hi-IN'],
  ['uk','Українська','Ukrainian','uk-UA'],
  ['zh-Hans','简体中文','Simplified Chinese (Singapore)','zh-SG'],
] as const;
export type SupportedLanguage = typeof LANGUAGES[number][0];
export const SUPPORTED_LANGUAGES = LANGUAGES.map(item => item[0]);
export const getLanguageInfo = (language: SupportedLanguage) => LANGUAGES.find(item => item[0] === language)!;
export const getLanguageLabel = (language: SupportedLanguage) => getLanguageInfo(language)[1];
export const getIntlLocale = (language: SupportedLanguage) => getLanguageInfo(language)[3];
export const isRtlLanguage = (language: SupportedLanguage) => language === 'ar' || language === 'he';
export function normalizeLanguageTag(tag?: string | null): SupportedLanguage | null {
  const normalized = tag?.trim().toLowerCase().replace(/_/g,'-');
  if (!normalized) return null;
  const parts = normalized.split('-');
  const base = parts[0];
  if (base === 'zh') {
    if (parts.includes('hant')) return 'zh-Hant';
    if (parts.includes('hans')) return 'zh-Hans';
    return parts.some(p=>['tw','hk','mo'].includes(p)) ? 'zh-Hant' : 'zh-Hans';
  }
  const alias: Record<string,string> = {no:'nb',nn:'nb',iw:'he',in:'id'};
  const key = alias[base] ?? base;
  return SUPPORTED_LANGUAGES.find(code => code.toLowerCase() === key) ?? null;
}
