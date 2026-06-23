export default {
  expo: {
    name: 'PulsePass',
    slug: 'pulsepass',
    version: '0.1.0',
    orientation: 'portrait',
    icon: './assets/icon.png',
    userInterfaceStyle: 'dark',
    splash: {
      image: './assets/splash.png',
      resizeMode: 'contain',
      backgroundColor: '#031427',
    },
    assetBundlePatterns: ['**/*'],
    scheme: 'pulsepass',
    ios: {
      supportsTablet: true,
      bundleIdentifier: 'app.pulsepass.mobile',
      config: {
        googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY ?? '',
      },
      infoPlist: {
        NSHealthShareUsageDescription:
          "PulsePass lit tes données d'activité (pas, entraînements, calories) pour enrichir ton tableau de bord fitness.",
        NSHealthUpdateUsageDescription:
          "PulsePass peut enregistrer des données d'activité si tu le souhaites.",
        NFCReaderUsageDescription:
          "PulsePass utilise le NFC pour présenter et lire les pass d'accès sans QR code.",
        UIBackgroundModes: ['fetch', 'processing'],
      },
      entitlements: {
        'com.apple.developer.nfc.readersession.formats': ['NDEF'],
      },
    },
    android: {
      adaptiveIcon: {
        foregroundImage: './assets/adaptive-icon.png',
        backgroundColor: '#031427',
      },
      package: 'app.pulsepass.mobile',
      config: {
        googleMapsApiKey: process.env.GOOGLE_MAPS_API_KEY ?? '',
      },
      permissions: ['android.permission.NFC'],
    },
    web: {
      bundler: 'metro',
      output: 'static',
    },
    plugins: [
      [
        'expo-router',
        {
          root: './src/app',
        },
      ],
      'expo-secure-store',
      [
        'expo-location',
        {
          locationWhenInUsePermission:
            'PulsePass a besoin de ta position pour trouver les salles proches de toi.',
        },
      ],
      [
        'expo-camera',
        {
          cameraPermission:
            'PulsePass a besoin de la caméra pour scanner les QR codes de check-in.',
          microphonePermission: false,
        },
      ],
      'react-native-nfc-manager',
      'react-native-health-connect',
    ],
    experiments: {
      typedRoutes: true,
    },
    extra: {
      apiUrl: process.env.EXPO_PUBLIC_API_URL,
    },
  },
};
