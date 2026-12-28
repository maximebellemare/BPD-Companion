import { SUPPORTED_LANGUAGES, type SupportedLanguage } from './languages';
import configured from './releaseLanguages.json';
/** One allow-list shared by native build configuration and application runtime. */
export const RELEASE_LANGUAGES: readonly SupportedLanguage[] = SUPPORTED_LANGUAGES.filter(language => configured.includes(language));
