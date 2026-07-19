import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/auth_api.dart';
import '../domain/auth_state.dart';

part 'auth_controller.g.dart';

@Riverpod(keepAlive: true)
AuthApi authApi(Ref ref) {
  return AuthApi(
    apiClient: ref.watch(apiClientProvider),
    tokenStorage: ref.watch(tokenStorageProvider),
  );
}

/// Mirrors `useAuthStore` (`apps/mobile/src/stores/auth.ts`) combined with the
/// bootstrap flow from `useAuthInit.ts`: on app start, if a stored access
/// token exists, fetch `/users/me`; otherwise stop loading unauthenticated.
@Riverpod(keepAlive: true)
class AuthController extends _$AuthController {
  @override
  AuthState build() {
    Future.microtask(_bootstrap);
    return const AuthState.initial();
  }

  Future<void> _bootstrap() async {
    final tokenStorage = ref.read(tokenStorageProvider);
    final accessToken = await tokenStorage.getAccessToken();

    if (accessToken == null) {
      state = state.copyWith(isLoading: false, clearUser: true);
      return;
    }

    try {
      final user = await ref.read(authApiProvider).fetchCurrentUser();
      state = AuthState(isLoading: false, user: user);
    } catch (_) {
      state = state.copyWith(isLoading: false, clearUser: true);
    }
  }

  Future<void> login({required String email, required String password}) async {
    await ref.read(authApiProvider).login(email: email, password: password);
    final user = await ref.read(authApiProvider).fetchCurrentUser();
    state = AuthState(isLoading: false, user: user);
  }

  Future<void> register({
    required String email,
    required String password,
    String? firstName,
    String? lastName,
    String? invitationToken,
  }) async {
    await ref
        .read(authApiProvider)
        .register(
          email: email,
          password: password,
          firstName: firstName,
          lastName: lastName,
          invitationToken: invitationToken,
        );
    final user = await ref.read(authApiProvider).fetchCurrentUser();
    state = AuthState(isLoading: false, user: user);
  }

  Future<void> oauthSignIn({
    required String idToken,
    required String provider,
  }) async {
    await ref.read(authApiProvider).oauth(idToken: idToken, provider: provider);
    final user = await ref.read(authApiProvider).fetchCurrentUser();
    state = AuthState(isLoading: false, user: user);
  }

  Future<void> logout() async {
    await ref.read(authApiProvider).logout();
    state = const AuthState(isLoading: false, user: null);
  }

  Future<void> updateProfile({
    String? firstName,
    String? lastName,
    String? phone,
    String? preferredLanguage,
  }) async {
    final user = await ref
        .read(authApiProvider)
        .updateUser(
          firstName: firstName,
          lastName: lastName,
          phone: phone,
          preferredLanguage: preferredLanguage,
        );
    state = state.copyWith(user: user);
  }
}
