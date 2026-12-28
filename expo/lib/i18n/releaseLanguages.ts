import { SUPPORTED_LANGUAGES, type SupportedLanguage } from './languages';
import configured from './releaseLanguages.json';
import qaLanguages from './qaLanguages.json';
import Constants from 'expo-constants';

export const LOCALIZATION_QA = Constants.expoConfig?.extra?.localizationQA === true;
/** One allow-list shared by native build configuration and application runtime. */
export const RELEASE_LANGUAGES: readonly SupportedLanguage[] = SUPPORTED_LANGUAGES.filter(language => (LOCALIZATION_QA ? qaLanguages : configured).includes(language));
