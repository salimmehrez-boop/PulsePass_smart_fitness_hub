import 'dart:io' show Platform;

import 'package:flutter/foundation.dart' show kIsWeb;
import 'package:flutter/material.dart';
import 'package:google_sign_in/google_sign_in.dart';
import 'package:sign_in_with_apple/sign_in_with_apple.dart';

import '../../core/theme/tokens.dart';

/// Port of `apps/mobile/src/components/SocialLoginButtons.tsx`.
///
/// NOTE: `google_sign_in` needs a configured OAuth client (google-services.json /
/// GoogleService-Info.plist or serverClientId) and `sign_in_with_apple` needs the
/// `com.apple.developer.applesignin` entitlement — neither is wired up yet (no
/// client IDs available in this environment). Wiring is complete; add the
/// platform config before shipping (see plan "Risques").
class PPSocialLoginButtons extends StatefulWidget {
  const PPSocialLoginButtons({super.key, required this.onIdToken, required this.onError});

  /// Called with (idToken, provider) — provider is 'GOOGLE' or 'APPLE',
  /// matching the backend `/auth/oauth` contract.
  final void Function(String idToken, String provider) onIdToken;
  final void Function(String message) onError;

  @override
  State<PPSocialLoginButtons> createState() => _PPSocialLoginButtonsState();
}

class _PPSocialLoginButtonsState extends State<PPSocialLoginButtons> {
  bool _appleLoading = false;

  Future<void> _handleGoogle() async {
    try {
      final googleSignIn = GoogleSignIn(scopes: const ['email']);
      final account = await googleSignIn.signIn();
      final auth = await account?.authentication;
      final idToken = auth?.idToken;
      if (idToken == null) {
        widget.onError('Google sign-in failed');
        return;
      }
      widget.onIdToken(idToken, 'GOOGLE');
    } catch (e) {
      widget.onError('Google sign-in failed');
    }
  }

  Future<void> _handleApple() async {
    setState(() => _appleLoading = true);
    try {
      final credential = await SignInWithApple.getAppleIDCredential(
        scopes: const [
          AppleIDAuthorizationScopes.fullName,
          AppleIDAuthorizationScopes.email,
        ],
      );
      final idToken = credential.identityToken;
      if (idToken == null) {
        widget.onError('Apple sign-in did not return an identity token.');
        return;
      }
      widget.onIdToken(idToken, 'APPLE');
    } catch (e) {
      widget.onError('Apple sign-in failed');
    } finally {
      if (mounted) setState(() => _appleLoading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    return Column(
      children: [
        Row(
          children: [
            const Expanded(child: Divider(color: KineticColors.surfaceContainerHigh)),
            Padding(
              padding: const EdgeInsets.symmetric(horizontal: 10),
              child: Text(
                'OU',
                style: TextStyle(
                  fontFamily: KineticFonts.label,
                  fontSize: 10,
                  fontWeight: FontWeight.w700,
                  color: KineticColors.onSurfaceVariant,
                  letterSpacing: 2,
                ),
              ),
            ),
            const Expanded(child: Divider(color: KineticColors.surfaceContainerHigh)),
          ],
        ),
        const SizedBox(height: KineticSpacing.md),
        Material(
          color: KineticColors.surfaceContainerLow,
          borderRadius: BorderRadius.circular(14),
          child: InkWell(
            onTap: _handleGoogle,
            borderRadius: BorderRadius.circular(14),
            child: Container(
              height: 52,
              decoration: BoxDecoration(
                borderRadius: BorderRadius.circular(14),
                border: Border.all(color: KineticColors.surfaceContainerHigh),
              ),
              child: Row(
                mainAxisAlignment: MainAxisAlignment.center,
                children: [
                  Container(
                    width: 24,
                    height: 24,
                    decoration: BoxDecoration(color: Colors.white, borderRadius: BorderRadius.circular(4)),
                    alignment: Alignment.center,
                    child: const Text('G', style: TextStyle(fontSize: 14, fontWeight: FontWeight.w800, color: Color(0xFF4285F4))),
                  ),
                  const SizedBox(width: 12),
                  Text(
                    'Continuer avec Google',
                    style: TextStyle(fontFamily: KineticFonts.body, fontSize: 14, fontWeight: FontWeight.w600, color: KineticColors.onSurface),
                  ),
                ],
              ),
            ),
          ),
        ),
        if (!kIsWeb && Platform.isIOS) ...[
          const SizedBox(height: KineticSpacing.md),
          SizedBox(
            width: double.infinity,
            height: 52,
            child: SignInWithAppleButton(
              onPressed: _appleLoading ? () {} : _handleApple,
              style: SignInWithAppleButtonStyle.whiteOutlined,
              borderRadius: BorderRadius.circular(KineticRadius.lg),
            ),
          ),
        ],
      ],
    );
  }
}
