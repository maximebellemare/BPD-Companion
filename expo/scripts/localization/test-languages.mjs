import assert from 'node:assert/strict';
import { LANGUAGES, normalizeLanguageTag, getIntlLocale, isRtlLanguage } from '../../lib/i18n/languages.ts';
assert.equal(LANGUAGES.length,29);
assert.equal(new Set(LANGUAGES.map(x=>x[0])).size,29);
for(const [id,, ,locale] of LANGUAGES) {
 assert.equal(normalizeLanguageTag(locale),id,locale);
 assert.doesNotThrow(()=>new Intl.DateTimeFormat(getIntlLocale(id)));
}
for(const [input,expected] of Object.entries({'zh-Hant-HK':'zh-Hant','zh-Hans-SG':'zh-Hans','zh-HK':'zh-Hant','zh_TW':'zh-Hant','zh-CN':'zh-Hans','fr-CA':'fr','es-ES':'es','pt-PT':'pt','no-NO':'nb','iw-IL':'he','in-ID':'id','xx-YY':null})) assert.equal(normalizeLanguageTag(input),expected);
assert(isRtlLanguage('ar') && isRtlLanguage('he') && !isRtlLanguage('de'));
console.log('29 locale identifiers, device language mapping and locale formatting checks passed.');
