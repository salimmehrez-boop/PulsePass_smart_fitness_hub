import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/providers/core_providers.dart';
import '../data/company_api.dart';

final companyApiProvider = Provider<CompanyApi>(
  (ref) => CompanyApi(apiClient: ref.watch(apiClientProvider)),
);

final companyDashboardProvider =
    FutureProvider.family<Map<String, dynamic>, String>(
      (ref, organizationId) =>
          ref.watch(companyApiProvider).getDashboard(organizationId),
    );

final companyMembersProvider =
    FutureProvider.family<List<Map<String, dynamic>>, String>(
      (ref, organizationId) =>
          ref.watch(companyApiProvider).getMembers(organizationId),
    );
