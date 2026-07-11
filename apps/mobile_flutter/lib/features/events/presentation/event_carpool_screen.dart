import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../auth/application/auth_controller.dart';
import '../application/events_providers.dart';

/// Port of `apps/mobile/src/app/events/[id]/carpool.tsx`. Departure date/time
/// is a raw "YYYY-MM-DDTHH:MM" text field (parsed via `DateTime.parse`),
/// matching the RN app's lack of a native date picker there.
class EventCarpoolScreen extends ConsumerStatefulWidget {
  const EventCarpoolScreen({super.key, required this.eventId});

  final String eventId;

  @override
  ConsumerState<EventCarpoolScreen> createState() => _EventCarpoolScreenState();
}

class _EventCarpoolScreenState extends ConsumerState<EventCarpoolScreen> {
  List<Map<String, dynamic>>? _offers;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    final offers = await ref.read(eventsApiProvider).getCarpoolOffers(widget.eventId);
    if (mounted) setState(() => _offers = offers);
  }

  Future<void> _openCreateSheet() async {
    final city = TextEditingController();
    final departure = TextEditingController();
    final seats = TextEditingController(text: '3');
    var acceptsBike = false;

    await showModalBottomSheet(
      context: context,
      isScrollControlled: true,
      backgroundColor: KineticColors.surfaceContainer,
      builder: (context) => StatefulBuilder(
        builder: (context, setSheetState) => Padding(
          padding: EdgeInsets.only(
            left: KineticSpacing.lg,
            right: KineticSpacing.lg,
            top: KineticSpacing.lg,
            bottom: MediaQuery.of(context).viewInsets.bottom + KineticSpacing.lg,
          ),
          child: Column(
            mainAxisSize: MainAxisSize.min,
            crossAxisAlignment: CrossAxisAlignment.start,
            children: [
              Text('Proposer un trajet', style: AppTheme.textStyle(KineticTypographyVariant.title)),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: city, label: 'Ville de départ', placeholder: 'Ex: Casablanca'),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: departure, label: 'Départ', placeholder: 'AAAA-MM-JJTHH:MM'),
              const SizedBox(height: KineticSpacing.md),
              PPInput(controller: seats, label: 'Places disponibles', placeholder: '1-8', keyboardType: TextInputType.number),
              const SizedBox(height: KineticSpacing.md),
              SwitchListTile(
                value: acceptsBike,
                onChanged: (v) => setSheetState(() => acceptsBike = v),
                activeThumbColor: KineticColors.primary,
                contentPadding: EdgeInsets.zero,
                title: Text('Accepte les vélos', style: AppTheme.textStyle(KineticTypographyVariant.body)),
              ),
              const SizedBox(height: KineticSpacing.md),
              PPButton(
                title: 'Publier',
                onPressed: () async {
                  final departureAt = DateTime.tryParse(departure.text);
                  if (city.text.isEmpty || departureAt == null) return;
                  await ref.read(eventsApiProvider).createCarpoolOffer(widget.eventId, {
                    'departureCity': city.text,
                    'departureAt': departureAt.toUtc().toIso8601String(),
                    'seats': int.tryParse(seats.text) ?? 3,
                    'acceptsBike': acceptsBike,
                  });
                  if (context.mounted) Navigator.pop(context);
                  _load();
                },
              ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final myId = ref.watch(authControllerProvider).user?.id;

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(title: 'COVOITURAGE', showBack: true, onBack: () => context.pop()),
      floatingActionButton: FloatingActionButton(
        backgroundColor: KineticColors.primary,
        onPressed: _openCreateSheet,
        child: const Icon(Icons.add, color: KineticColors.onPrimary),
      ),
      body: _offers == null
          ? const Center(child: CircularProgressIndicator(color: KineticColors.primary))
          : _offers!.isEmpty
              ? Center(
                  child: Text('Aucune offre de covoiturage.', style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
                )
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.separated(
                    padding: const EdgeInsets.all(KineticSpacing.lg),
                    itemCount: _offers!.length,
                    separatorBuilder: (_, _) => const SizedBox(height: KineticSpacing.sm),
                    itemBuilder: (context, i) {
                      final offer = _offers![i];
                      final driver = offer['driver'] as Map<String, dynamic>;
                      final isMine = driver['id'] == myId;
                      final name = '${driver['firstName'] ?? ''} ${driver['lastName'] ?? ''}'.trim();

                      return PPCard(
                        child: Row(
                          children: [
                            Expanded(
                              child: Column(
                                crossAxisAlignment: CrossAxisAlignment.start,
                                children: [
                                  Text(offer['departureCity'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
                                  Text(name.isNotEmpty ? name : 'Sportif', style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant)),
                                  Text(
                                    '${offer['seats']} places · ${offer['acceptsBike'] == true ? 'vélos OK' : 'sans vélo'}',
                                    style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.onSurfaceVariant),
                                  ),
                                ],
                              ),
                            ),
                            if (isMine)
                              IconButton(
                                icon: const Icon(Icons.delete_outline, color: KineticColors.error),
                                onPressed: () async {
                                  await ref.read(eventsApiProvider).deleteCarpoolOffer(widget.eventId, offer['id'] as String);
                                  _load();
                                },
                              )
                            else
                              IconButton(
                                icon: const Icon(Icons.chat_bubble_outline, color: KineticColors.primary),
                                onPressed: () async {
                                  await ref.read(eventsApiProvider).contactDriver(widget.eventId, offer['id'] as String);
                                  if (context.mounted) context.push('/messages/${driver['id']}');
                                },
                              ),
                          ],
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
