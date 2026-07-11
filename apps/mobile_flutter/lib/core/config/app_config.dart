/// Runtime config, mirroring `EXPO_PUBLIC_API_URL` from `apps/mobile/app.config.js`.
/// Override at build time: `flutter run --dart-define=API_URL=https://api.pulsepass.app`.
class AppConfig {
  const AppConfig._();

  static const apiUrl = String.fromEnvironment(
    'API_URL',
    // 10.0.2.2 is the Android emulator's alias for the host machine's localhost.
    defaultValue: 'http://10.0.2.2:3000',
  );
}
