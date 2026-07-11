import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_card.dart';
import '../application/explore_providers.dart';

/// Port of `apps/mobile/src/app/(tabs)/explore.tsx` (facility discovery).
/// The full filter/sort/map UI is deferred — this delivers the working list +
/// search, matching the Phase 3 "core tab shell" scope; map + filters land
/// with the facility detail/booking flow in Phase 6.
class ExploreScreen extends ConsumerStatefulWidget {
  const ExploreScreen({super.key});

  @override
  ConsumerState<ExploreScreen> createState() => _ExploreScreenState();
}

class _ExploreScreenState extends ConsumerState<ExploreScreen> {
  final _search = TextEditingController();

  @override
  void initState() {
    super.initState();
    _search.addListener(() => setState(() {}));
  }

  @override
  void dispose() {
    _search.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final facilitiesAsync = ref.watch(facilitiesProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: const PPAppHeader(title: 'EXPLORER'),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            child: TextField(
              controller: _search,
              style: AppTheme.textStyle(KineticTypographyVariant.body),
              decoration: InputDecoration(
                hintText: 'Rechercher une salle...',
                hintStyle: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant),
                prefixIcon: const Icon(Icons.search, color: KineticColors.onSurfaceVariant),
                filled: true,
                fillColor: KineticColors.surfaceContainerLow,
                border: OutlineInputBorder(
                  borderRadius: BorderRadius.circular(KineticRadius.md),
                  borderSide: const BorderSide(color: KineticColors.surfaceContainerHigh),
                ),
              ),
            ),
          ),
          Expanded(
            child: facilitiesAsync.when(
              loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
              error: (e, st) => Center(
                child: Text('Impossible de charger les salles.', style: AppTheme.textStyle(KineticTypographyVariant.body)),
              ),
              data: (facilities) {
                final query = _search.text.trim().toLowerCase();
                final filtered = query.isEmpty
                    ? facilities
                    : facilities.where((f) => (f['name'] as String).toLowerCase().contains(query)).toList();

                if (filtered.isEmpty) {
                  return Center(
                    child: Text('Aucune salle trouvée.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                  );
                }

                return RefreshIndicator(
                  onRefresh: () async => ref.invalidate(facilitiesProvider),
                  child: ListView.separated(
                    padding: const EdgeInsets.fromLTRB(
                      KineticSpacing.lg, 0, KineticSpacing.lg, KineticSpacing.lg,
                    ),
                    itemCount: filtered.length,
                    separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
                    itemBuilder: (context, i) {
                      final f = filtered[i];
                      return PPCard(
                        onTap: () => context.push('/facility/${f['id']}'),
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(f['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                                  const SizedBox(height: 2),
                                  Text(
                                    f['address'] as String,
                                    style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                                  ),
                                  if (f['distanceKm'] != null) ...[
                                    const SizedBox(height: 4),
                                    Text(
                                      '${(f['distanceKm'] as num).toStringAsFixed(1)} km',
                                      style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary).copyWith(fontSize: 11),
                                    ),
                                  ],
                                ],
                              ),
                            ),
                            const Icon(Icons.chevron_right, color: KineticColors.onSurfaceVariant),
                          ],
                        ),
                      );
                    },
                  ),
                );
              },
            ),
          ),
        ],
      ),
    );
  }
}
