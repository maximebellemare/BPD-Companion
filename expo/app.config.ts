import type { ConfigContext } from 'expo/config';
import appJsonSource from './app.json';
import RELEASE_LANGUAGES from './lib/i18n/releaseLanguages.json';
import QA_LANGUAGES from './lib/i18n/qaLanguages.json';

const localizationQA = process.env.EAS_BUILD_PROFILE === 'localization-testflight' || process.env.BPD_LOCALIZATION_QA_LOCAL === '1';

const META_APP_ID = '1546153426837970';
const META_CLIENT_TOKEN = process.env.META_CLIENT_TOKEN;

type ExpoConfigLike = Record<string, unknown> & {
  android?: Record<string, unknown>;
  extra?: Record<string, unknown>;
  ios?: Record<string, unknown>;
  plugins?: unknown[];
};

const appJson = appJsonSource as { expo: ExpoConfigLike };

function withoutPlugin(plugins: unknown, pluginName: string): unknown[] {
  if (!Array.isArray(plugins)) return [];

  return plugins.filter((plugin) => {
    if (plugin === pluginName) return false;
    return !Array.isArray(plugin) || plugin[0] !== pluginName;
  });
}

export default ({ config }: ConfigContext) => {
  const configLike = config as ExpoConfigLike;
  const expo = {
    ...configLike,
    ...appJson.expo,
    ios: {
      ...(configLike.ios || {}),
      ...(appJson.expo.ios || {}),
      googleServicesFile: './GoogleService-Info.plist',
    },
    android: {
      ...(configLike.android || {}),
      ...(appJson.expo.android || {}),
      googleServicesFile: './google-services.json',
    },
    extra: {
      ...(configLike.extra || {}),
      ...(appJson.expo.extra || {}),
      localizationQA,
    },
  };
  const configuredPlugins = [
    'react-native-fbsdk-next',
    'expo-localization',
    'expo-build-properties',
    '@react-native-firebase/app',
    '@react-native-firebase/analytics',
  ].reduce<unknown[]>(
    (plugins, pluginName) => withoutPlugin(plugins, pluginName),
    Array.isArray(expo.plugins) ? expo.plugins : [],
  );

  return {
    ...expo,
    ...(localizationQA ? { version: '1.1.20', updates: { enabled: false } } : {}),
    plugins: [
      ...configuredPlugins,
      // Must precede expo-localization so its Gradle mod runs after locale generation.
      './plugins/with-android-locale-resource-qualifiers.cjs',
      ['expo-localization', { supportedLocales: localizationQA ? QA_LANGUAGES : RELEASE_LANGUAGES, supportsRTL: localizationQA || RELEASE_LANGUAGES.some(language => language === 'ar' || language === 'he') }],
      [
        'expo-build-properties',
        {
          ios: {
            useFrameworks: 'static',
            forceStaticLinking: [
              'RNFBApp',
              'RNFBAnalytics',
            ],
          },
        },
      ],
      '@react-native-firebase/app',
      [
        '@react-native-firebase/analytics',
        {
          ios: {
            withoutAdIdSupport: true,
          },
        },
      ],
      [
        'react-native-fbsdk-next',
        {
          appID: META_APP_ID,
          ...(META_CLIENT_TOKEN ? { clientToken: META_CLIENT_TOKEN } : {}),
          displayName: 'BPD Companion',
          scheme: `fb${META_APP_ID}`,
          autoLogAppEventsEnabled: false,
          advertiserIDCollectionEnabled: false,
          isAutoInitEnabled: true,
          iosUserTrackingPermission: false,
        },
      ],
    ],
  };
};
