// Expo SDK 54 writes BCP-47 tags directly into Gradle resourceConfigurations.
// Keep BCP-47 in locales_config.xml, but use Android resource qualifiers in Gradle.
// Register this plugin BEFORE expo-localization: Expo runs mods in reverse registration order.
function normalizeAndroidLocaleResources(contents) {
  return contents.replace(
    /(\bresourceConfigurations\s*\+=\s*\[)([^\]]*)(\])/g,
    (_, start, entries, end) => start + entries.replace(
      /(["'])([a-z]{2,3}(?:-[A-Za-z0-9]{2,8})+)\1/g,
      (_, quote, locale) => quote + 'b+' + locale.replace(/-/g, '+') + quote
    ) + end
  );
}

module.exports = function withAndroidLocaleResourceQualifiers(config) {
  const { withAppBuildGradle } = require('expo/config-plugins');
  return withAppBuildGradle(config, mod => {
    if (mod.modResults.language !== 'groovy') {
      throw new Error('BPD locale resource qualifier fix requires Groovy app/build.gradle');
    }
    mod.modResults.contents = normalizeAndroidLocaleResources(mod.modResults.contents);
    return mod;
  });
};

module.exports.normalizeAndroidLocaleResources = normalizeAndroidLocaleResources;
