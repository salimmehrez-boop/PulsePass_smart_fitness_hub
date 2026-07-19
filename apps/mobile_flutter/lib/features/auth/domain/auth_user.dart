/// Mirrors the `User` shape in `apps/mobile/src/stores/auth.ts` (subset of
/// `UserProfile` from `packages/api-client/src/types.ts`).
class AuthUser {
  const AuthUser({
    required this.id,
    required this.email,
    required this.firstName,
    required this.lastName,
    required this.role,
    required this.portalRole,
    this.organization,
  });

  factory AuthUser.fromJson(Map<String, dynamic> json) {
    return AuthUser(
      id: json['id'] as String,
      email: json['email'] as String,
      firstName: json['firstName'] as String?,
      lastName: json['lastName'] as String?,
      role: json['role'] as String,
      portalRole:
          json['portalRole'] as String? ??
          (json['role'] == 'PARTNER' ? 'GYM' : 'EMPLOYEE'),
      organization: json['organization'] == null
          ? null
          : AuthOrganization.fromJson(
              json['organization'] as Map<String, dynamic>,
            ),
    );
  }

  final String id;
  final String email;
  final String? firstName;
  final String? lastName;
  final String role;
  final String portalRole;
  final AuthOrganization? organization;

  bool get isEmployee => portalRole == 'EMPLOYEE';
  bool get isCompany => portalRole == 'COMPANY';
  bool get isGym => portalRole == 'GYM';
}

class AuthOrganization {
  const AuthOrganization({
    required this.id,
    required this.name,
    required this.employerContribution,
    required this.employeeContribution,
    required this.monthlyWalletCap,
    this.logoUrl,
    this.primaryColor,
  });

  factory AuthOrganization.fromJson(Map<String, dynamic> json) =>
      AuthOrganization(
        id: json['id'] as String,
        name: json['name'] as String,
        employerContribution: json['employerContribution'] as int,
        employeeContribution: json['employeeContribution'] as int,
        monthlyWalletCap: json['monthlyWalletCap'] as int,
        logoUrl: json['logoUrl'] as String?,
        primaryColor: json['primaryColor'] as String?,
      );

  final String id;
  final String name;
  final int employerContribution;
  final int employeeContribution;
  final int monthlyWalletCap;
  final String? logoUrl;
  final String? primaryColor;
}
