import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:mobile_flutter/app.dart';
import 'package:mobile_flutter/core/providers/core_providers.dart';
import 'package:mobile_flutter/core/providers/network_status_provider.dart';
import 'package:mobile_flutter/core/storage/token_storage.dart';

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
  testWidgets('Welcome -> login -> register navigation works', (tester) async {
    await tester.pumpWidget(
      ProviderScope(
        overrides: [
          tokenStorageProvider.overrideWithValue(_FakeTokenStorage()),
          isOfflineProvider.overrideWith((ref) => Stream.value(false)),
        ],
        child: const PulsePassApp(),
      ),
    );
    await tester.pumpAndSettle();

    // Welcome -> login via "Se connecter" link (a RichText span — find.text
    // needs findRichText:true to match TextSpan-based widgets, not plain Text).
    await tester.tap(find.textContaining('Se connecter', findRichText: true));
    await tester.pumpAndSettle();
    expect(find.text('Connexion'), findsOneWidget);

    // Login -> register via "S'inscrire" link (scroll it into the test viewport first).
    await tester.ensureVisible(find.text("S'inscrire"));
    await tester.pumpAndSettle();
    await tester.tap(find.text("S'inscrire"));
    await tester.pumpAndSettle();
    expect(find.text('Créer un compte'), findsOneWidget);
    expect(find.text("S'INSCRIRE"), findsOneWidget);
  });
}
