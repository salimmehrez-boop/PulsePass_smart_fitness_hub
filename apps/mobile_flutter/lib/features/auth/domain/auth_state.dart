import 'auth_user.dart';

/// Mirrors `AuthState` in `apps/mobile/src/stores/auth.ts`.
class AuthState {
  const AuthState({required this.isLoading, this.user});

  const AuthState.initial() : this(isLoading: true, user: null);

  final bool isLoading;
  final AuthUser? user;

  bool get isAuthenticated => user != null;

  AuthState copyWith({bool? isLoading, AuthUser? user, bool clearUser = false}) {
    return AuthState(
      isLoading: isLoading ?? this.isLoading,
      user: clearUser ? null : (user ?? this.user),
    );
  }
}
