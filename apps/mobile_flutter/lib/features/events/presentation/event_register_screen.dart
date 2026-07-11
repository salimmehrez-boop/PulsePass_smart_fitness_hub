import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import 'package:webview_flutter/webview_flutter.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_input.dart';
import '../application/events_providers.dart';
import '../domain/event_types.dart';

/// Port of `apps/mobile/src/app/events/[id]/register.tsx` — 4-step wizard
/// (Récap -> Formulaire -> Documents -> Paiement), skipping the Formulaire
/// step if the event has no `customFormFields` and the Documents step if
/// `!requiresMedical`. Payment success/failure is detected purely from the
/// CMI redirect URL (`/cmi/ok` / `/cmi/fail`) — matches the RN app exactly,
/// including the absence of a `confirmPayment` call from this screen.
class EventRegisterScreen extends ConsumerStatefulWidget {
  const EventRegisterScreen({super.key, required this.eventId});

  final String eventId;

  @override
  ConsumerState<EventRegisterScreen> createState() => _EventRegisterScreenState();
}

class _EventRegisterScreenState extends ConsumerState<EventRegisterScreen> {
  int _step = 0;
  final Map<String, TextEditingController> _formControllers = {};
  bool _medicalConfirmed = false;
  bool _isSubmitting = false;
  String? _error;
  String? _paymentUrl;
  Map<String, dynamic>? _pendingResult;
  Map<String, dynamic>? _result;

  @override
  void dispose() {
    for (final c in _formControllers.values) {
      c.dispose();
    }
    super.dispose();
  }

  List<Map<String, dynamic>> _customFields(Map<String, dynamic> event) {
    final fields = event['customFormFields'];
    if (fields is List) return fields.cast<Map<String, dynamic>>();
    return const [];
  }

  List<int> _visibleSteps(Map<String, dynamic> event) {
    final hasForm = _customFields(event).isNotEmpty;
    final requiresMedical = event['requiresMedical'] == true;
    return [0, if (hasForm) 1, if (requiresMedical) 2, 3];
  }

  Future<void> _submit() async {
    setState(() {
      _error = null;
      _isSubmitting = true;
    });
    try {
      final answers = {for (final e in _formControllers.entries) e.key: e.value.text};
      final result = await ref.read(eventsApiProvider).registerForEvent(widget.eventId, answers);
      final registration = result['registration'] as Map<String, dynamic>;
      final paymentUrl = result['paymentUrl'] as String?;

      if (registration['status'] == 'PENDING_PAYMENT' && paymentUrl != null) {
        setState(() {
          _paymentUrl = paymentUrl;
          _pendingResult = result;
        });
      } else {
        setState(() => _result = result);
      }
    } catch (_) {
      setState(() => _error = "Impossible de finaliser l'inscription. Réessaie.");
    } finally {
      if (mounted) setState(() => _isSubmitting = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    final eventAsync = ref.watch(eventProvider(widget.eventId));

    return Scaffold(
      backgroundColor: KineticColors.background,
      appBar: PPAppHeader(
        title: _result != null ? 'INSCRIPTION' : 'ÉTAPE ${_step + 1}',
        showBack: true,
        onBack: () => context.pop(),
      ),
      body: eventAsync.when(
        loading: () => const Center(child: CircularProgressIndicator(color: KineticColors.primary)),
        error: (e, st) => Center(
          child: Text("Impossible de charger l'événement.", style: AppTheme.textStyle(KineticTypographyVariant.body)),
        ),
        data: (event) {
          if (_paymentUrl != null) return _buildPaymentWebView(_paymentUrl!);
          if (_result != null) return _buildSuccess(_result!);

          final steps = _visibleSteps(event);
          final currentStepIndex = steps.indexOf(_step);

          return SafeArea(
            child: Padding(
              padding: const EdgeInsets.all(KineticSpacing.lg),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(
                    'ÉTAPE ${currentStepIndex + 1} / ${steps.length}',
                    style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.onSurfaceVariant),
                  ),
                  const SizedBox(height: KineticSpacing.md),
                  Expanded(child: SingleChildScrollView(child: _buildStep(_step, event))),
                  if (_error != null) ...[
                    Text(_error!, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.error)),
                    const SizedBox(height: KineticSpacing.sm),
                  ],
                  Row(
                    children: [
                      if (currentStepIndex > 0)
                        Expanded(
                          child: PPButton(
                            title: 'Retour',
                            variant: PPButtonVariant.ghost,
                            onPressed: () => setState(() => _step = steps[currentStepIndex - 1]),
                          ),
                        ),
                      if (currentStepIndex > 0) const SizedBox(width: KineticSpacing.sm),
                      Expanded(
                        flex: 2,
                        child: PPButton(
                          title: currentStepIndex == steps.length - 1
                              ? ((event['capacity'] as int) - (event['currentRegistrations'] as int) <= 0
                                  ? "REJOINDRE LA LISTE D'ATTENTE"
                                  : "S'INSCRIRE")
                              : 'Continuer',
                          loading: _isSubmitting,
                          onPressed: _canContinue(_step, event)
                              ? () {
                                  if (currentStepIndex == steps.length - 1) {
                                    _submit();
                                  } else {
                                    setState(() => _step = steps[currentStepIndex + 1]);
                                  }
                                }
                              : null,
                        ),
                      ),
                    ],
                  ),
                ],
              ),
            ),
          );
        },
      ),
    );
  }

  bool _canContinue(int step, Map<String, dynamic> event) {
    switch (step) {
      case 1:
        return _customFields(event).every((f) =>
            f['required'] != true || (_formControllers[f['key']]?.text.isNotEmpty ?? false));
      case 2:
        return _medicalConfirmed;
      default:
        return true;
    }
  }

  Widget _buildStep(int step, Map<String, dynamic> event) {
    switch (step) {
      case 0:
        return _recapStep(event);
      case 1:
        return _formStep(event);
      case 2:
        return _documentsStep();
      default:
        return _paymentStep(event);
    }
  }

  Widget _recapStep(Map<String, dynamic> event) {
    final placesLeft = (event['capacity'] as int) - (event['currentRegistrations'] as int);
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(event['title'] as String, style: AppTheme.textStyle(KineticTypographyVariant.title)),
        if (placesLeft <= 0) ...[
          const SizedBox(height: KineticSpacing.xs),
          Text("Liste d'attente", style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.warning)),
        ],
        const SizedBox(height: KineticSpacing.sm),
        Text(event['startAt'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
        Text(event['address'] as String, style: AppTheme.textStyle(KineticTypographyVariant.body, color: KineticColors.onSurfaceVariant)),
        const SizedBox(height: KineticSpacing.md),
        Text(formatPriceCentimes(event['price'] as num), style: AppTheme.textStyle(KineticTypographyVariant.headline, color: KineticColors.primary)),
        if (event['requiresMedical'] == true) ...[
          const SizedBox(height: KineticSpacing.md),
          Text(
            '⚠ Un certificat médical valide est requis pour cet événement.',
            style: AppTheme.textStyle(KineticTypographyVariant.caption, color: KineticColors.warning),
          ),
        ],
      ],
    );
  }

  Widget _formStep(Map<String, dynamic> event) {
    return Column(
      children: [
        for (final field in _customFields(event)) ...[
          PPInput(
            controller: _formControllers.putIfAbsent(field['key'] as String, () => TextEditingController()),
            label: field['label'] as String,
            keyboardType: field['type'] == 'number' ? TextInputType.number : TextInputType.text,
          ),
          const SizedBox(height: KineticSpacing.md),
        ],
      ],
    );
  }

  Widget _documentsStep() {
    return Column(
      crossAxisAlignment: CrossAxisAlignment.start,
      children: [
        Text(
          "Apporte l'original de ton certificat médical le jour J.",
          style: AppTheme.textStyle(KineticTypographyVariant.body),
        ),
        const SizedBox(height: KineticSpacing.md),
        CheckboxListTile(
          value: _medicalConfirmed,
          onChanged: (v) => setState(() => _medicalConfirmed = v ?? false),
          contentPadding: EdgeInsets.zero,
          activeColor: KineticColors.primary,
          title: Text(
            'Je confirme disposer d\'un certificat médical valide',
            style: AppTheme.textStyle(KineticTypographyVariant.body),
          ),
        ),
      ],
    );
  }

  Widget _paymentStep(Map<String, dynamic> event) {
    return Text(
      formatPriceCentimes(event['price'] as num) == 'Gratuit'
          ? "Inscription gratuite — confirme pour finaliser."
          : 'Tu seras redirigé vers le paiement sécurisé CMI.',
      style: AppTheme.textStyle(KineticTypographyVariant.body),
    );
  }

  Widget _buildPaymentWebView(String url) {
    final controller = WebViewController()
      ..setJavaScriptMode(JavaScriptMode.unrestricted)
      ..setNavigationDelegate(
        NavigationDelegate(
          onNavigationRequest: (request) {
            if (request.url.contains('/cmi/ok')) {
              setState(() {
                _result = _pendingResult;
                _paymentUrl = null;
              });
              return NavigationDecision.prevent;
            }
            if (request.url.contains('/cmi/fail')) {
              setState(() {
                _error = 'Paiement refusé. Veuillez réessayer.';
                _paymentUrl = null;
                _pendingResult = null;
              });
              return NavigationDecision.prevent;
            }
            return NavigationDecision.navigate;
          },
        ),
      )
      ..loadRequest(Uri.parse(url));

    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.all(KineticSpacing.md),
          child: Row(
            children: [
              Text('PAIEMENT SÉCURISÉ CMI', style: AppTheme.textStyle(KineticTypographyVariant.label, color: KineticColors.primary)),
              const Spacer(),
              IconButton(
                icon: const Icon(Icons.close, color: KineticColors.onSurface),
                onPressed: () => setState(() {
                  _error = 'Paiement annulé.';
                  _paymentUrl = null;
                  _pendingResult = null;
                }),
              ),
            ],
          ),
        ),
        Expanded(child: WebViewWidget(controller: controller)),
      ],
    );
  }

  Widget _buildSuccess(Map<String, dynamic> result) {
    final registration = result['registration'] as Map<String, dynamic>;
    final status = registration['status'] as String;

    return Center(
      child: Padding(
        padding: const EdgeInsets.all(KineticSpacing.lg),
        child: Column(
          mainAxisSize: MainAxisSize.min,
          children: [
            Icon(
              status == 'WAITLISTED' ? Icons.hourglass_top : Icons.check_circle,
              size: 64,
              color: status == 'WAITLISTED' ? KineticColors.tertiary : KineticColors.success,
            ),
            const SizedBox(height: KineticSpacing.md),
            Text(
              registrationStatusLabels[status] ?? status,
              style: AppTheme.textStyle(KineticTypographyVariant.title),
              textAlign: TextAlign.center,
            ),
            const SizedBox(height: KineticSpacing.lg),
            if (status == 'CONFIRMED')
              PPButton(title: 'Voir mon pass', onPressed: () => context.pushReplacement('/events/${widget.eventId}/pass')),
            const SizedBox(height: KineticSpacing.sm),
            PPButton(
              title: "Retour à l'événement",
              variant: PPButtonVariant.secondary,
              onPressed: () => context.go('/events/${widget.eventId}'),
            ),
          ],
        ),
      ),
    );
  }
}
