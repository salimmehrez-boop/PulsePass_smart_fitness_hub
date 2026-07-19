import 'package:flutter/material.dart';
import 'package:flutter/services.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/theme/app_theme.dart';
import '../../../core/theme/tokens.dart';
import '../../../shared/widgets/pp_app_header.dart';
import '../../../shared/widgets/pp_button.dart';
import '../../../shared/widgets/pp_card.dart';
import '../../../shared/widgets/pp_input.dart';
import '../../auth/application/auth_controller.dart';
import '../application/company_providers.dart';

class CompanyInvitationScreen extends ConsumerStatefulWidget {
  const CompanyInvitationScreen({super.key});

  @override
  ConsumerState<CompanyInvitationScreen> createState() =>
      _CompanyInvitationScreenState();
}

class _CompanyInvitationScreenState
    extends ConsumerState<CompanyInvitationScreen> {
  final _email = TextEditingController();
  String? _link;
  String? _error;
  bool _loading = false;

  @override
  void dispose() {
    _email.dispose();
    super.dispose();
  }

  Future<void> _create() async {
    final organization = ref.read(authControllerProvider).user?.organization;
    if (organization == null || !_email.text.contains('@')) return;
    setState(() {
      _loading = true;
      _error = null;
      _link = null;
    });
    try {
      final result = await ref
          .read(companyApiProvider)
          .createInvitation(organization.id, _email.text.trim().toLowerCase());
      final token = result['invitationToken'] as String;
      setState(
        () => _link = Uri(
          scheme: 'pulsepass',
          host: 'app',
          path: '/register',
          queryParameters: {
            'invitationToken': token,
            'email': _email.text.trim().toLowerCase(),
          },
        ).toString(),
      );
      ref.invalidate(companyDashboardProvider(organization.id));
    } catch (_) {
      setState(() => _error = 'Impossible de créer cette invitation.');
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) => Scaffold(
    backgroundColor: KineticColors.background,
    appBar: const PPAppHeader(title: 'INVITER'),
    body: ListView(
      padding: const EdgeInsets.all(KineticSpacing.lg),
      children: [
        Text(
          'Inviter un employé',
          style: AppTheme.textStyle(KineticTypographyVariant.headline),
        ),
        const SizedBox(height: KineticSpacing.xs),
        Text(
          'Saisissez uniquement son email. Aucun transfert de données RH n’est nécessaire.',
          style: AppTheme.textStyle(
            KineticTypographyVariant.body,
            color: KineticColors.onSurfaceVariant,
          ),
        ),
        const SizedBox(height: KineticSpacing.lg),
        PPInput(
          controller: _email,
          label: 'Email professionnel',
          placeholder: 'employe@entreprise.ma',
          keyboardType: TextInputType.emailAddress,
        ),
        const SizedBox(height: KineticSpacing.md),
        PPButton(
          title: 'Générer le lien',
          onPressed: _create,
          loading: _loading,
        ),
        if (_error != null) ...[
          const SizedBox(height: KineticSpacing.md),
          Text(
            _error!,
            style: AppTheme.textStyle(
              KineticTypographyVariant.body,
              color: KineticColors.error,
            ),
          ),
        ],
        if (_link != null) ...[
          const SizedBox(height: KineticSpacing.lg),
          PPCard(
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  'Lien prêt',
                  style: AppTheme.textStyle(KineticTypographyVariant.title),
                ),
                const SizedBox(height: KineticSpacing.sm),
                SelectableText(
                  _link!,
                  style: AppTheme.textStyle(
                    KineticTypographyVariant.caption,
                    color: KineticColors.onSurfaceVariant,
                  ),
                ),
                const SizedBox(height: KineticSpacing.md),
                PPButton(
                  title: 'Copier le lien',
                  variant: PPButtonVariant.secondary,
                  onPressed: () =>
                      Clipboard.setData(ClipboardData(text: _link!)),
                ),
              ],
            ),
          ),
        ],
      ],
    ),
  );
}
