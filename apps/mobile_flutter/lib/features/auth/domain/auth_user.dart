/// Mirrors the `User` shape in `apps/mobile/src/stores/auth.ts` (subset of
/// `UserProfile` from `packages/api-client/src/types.ts`).
class AuthUser {
  const AuthUser({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.role,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: json['id'] as String,
      email: json['email'] as String,
      firstName: json['firstName'] as String?,
      lastName: json['lastName'] as String?,
      role: json['role'] as String,
    );
  }

  final String id;
  final String email;
  final String? firstName;
  final String? lastName;
  final String role;
}
