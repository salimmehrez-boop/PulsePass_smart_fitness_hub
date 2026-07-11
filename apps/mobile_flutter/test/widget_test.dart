import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:mobile_flutter/app.dart';
import 'package:mobile_flutter/core/providers/core_providers.dart';
import 'package:mobile_flutter/core/providers/network_status_provider.dart';
import 'package:mobile_flutter/core/storage/token_storage.dart';

/// In-memory stand-in for [TokenStorage] so widget tests don't touch the
/// real Keychain/Keystore platform channel (unavailable under `flutter test`).
class _FakeTokenStorage implements TokenStorage {
  String? _access;
  String? _refresh;

  @override
  Future<String?> getAccessToken() async => _access;

  @override
  Future<String?> getRefreshToken() async => _refresh;

  @override
  Future<void> saveTokens(String accessToken, String refreshToken) async {
    _access = accessToken;
    _refresh = refreshToken;
  }

  @override
  Future<void> clearTokens() async {
    _access = null;
    _refresh = null;
  }
}

void main() {
  testWidgets('App boots, bootstraps as unauthenticated, and shows the welcome screen',
      (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tokenStorageProvider.overrideWithValue(_FakeTokenStorage()),
          isOfflineProvider.overrideWith((ref) => Stream.value(false)),
        ],
        child: const PulsePassApp(),
      ),
    );

    // Bootstrap resolves (no stored token) -> welcome screen.
    await tester.pumpAndSettle();
    expect(find.text('PulsePass'), findsOneWidget);
    expect(find.text('Commencer →'), findsOneWidget);
  });
}
