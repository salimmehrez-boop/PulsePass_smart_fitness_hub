import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/partner_providers.dart';

/// Port of `apps/mobile/src/app/partner/facilities.tsx`. `openingHours` is
/// not editable in this form — matches the RN app (supported by the API,
/// unused by the UI).
class PartnerFacilitiesScreen extends ConsumerWidget {
  const PartnerFacilitiesScreen({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final facilitiesAsync = ref.watch(partnerFacilitiesProvider);

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'MES SALLES', showBack: true, onBack: () => context.pop()),
      body: facilitiesAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(child: Text('Impossible de charger tes salles.', style: AppTheme.textStyle(KineticTypographyVariant.body))),
        data: (facilities) {
          if (facilities.isEmpty) {
            return Center(child: Text('Aucune salle rattachée.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)));
          }
          return ListView.separated(
            padding: const EdgeInsets.all(KineticSpacing.lg),
            itemCount: facilities.length,
            separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
            itemBuilder: (context, i) {
              final f = facilities[i];
              return PPCard(
                onTap: () => _openEditSheet(context, ref, f),
                child: Row(
                  children: [
                    Expanded(
                      child: Column(
                        crossAxisAlignment: CrossAxisAlignment.start,
                        children: [
                          Text(f['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                          Text(f['address'] as String, style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
                        ],
                      ),
                    ),
                    const Icon(Icons.edit, color: KineticColors.onSurfaceVariant),
                  ],
                ),
              );
            },
          );
        },
      ),
    );
  }

  Future<void> _openEditSheet(BuildContext context, WidgetRef ref, Map<String, dynamic> facility) async {
    final description = TextEditingController(text: facility['description'] as String? ?? '');
    final address = TextEditingController(text: facility['address'] as String? ?? '');
    final amenities = TextEditingController(text: (facility['amenities'] as List).join(', '));
    final radius = TextEditingController(text: '${facility['geofencingRadius'] ?? 100}');

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => Padding(
        padding: EdgeInsets.only(
          left: KineticSpacing.lg,
          right: KineticSpacing.lg,
          top: KineticSpacing.lg,
          bottom: MediaQuery.of(context).viewInsets.bottom + KineticSpacing.lg,
        ),
        child: SingleChildScrollView(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text(facility['name'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: description, label: 'Description', multiline: true),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: address, label: 'Adresse'),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: amenities, label: 'Équipements (séparés par des virgules)'),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: radius, label: 'Rayon de géorepérage (m)', keyboardType: TextInputType.number),
              const SizedBox(height: KineticSpacing.lg),
              PPButton(
                title: 'Enregistrer',
                onPressed: () async {
                  await ref.read(partnerApiProvider).updateFacility(facility['id'] as String, {
                    'description': description.text,
                    'address': address.text,
                    'amenities': amenities.text.split(',').map((s) => s.trim()).where((s) => s.isNotEmpty).toList(),
                    'geofencingRadius': int.tryParse(radius.text) ?? 100,
                  });
                  ref.invalidate(partnerFacilitiesProvider);
                  if (context.mounted) Navigator.pop(context);
                },
              ),
            ],
          ),
        ),
      ),
    );
  }
}
