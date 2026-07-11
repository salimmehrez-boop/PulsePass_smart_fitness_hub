import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'core/bootstrap/app_bootstrap.dart';
import 'core/router/app_router.dart';
import 'core/theme/app_theme.dart';
import 'shared/widgets/pp_offline_banner.dart';

class PulsePassApp extends ConsumerWidget {
  const PulsePassApp({super.key});

  @override
  Widget build(BuildContext context, WidgetRef ref) {
    final router = ref.watch(appRouterProvider);

    return MaterialApp.router(
      title: 'PulsePass',
      debugShowCheckedModeBanner: false,
      theme: AppTheme.material(),
      darkTheme: AppTheme.material(),
      themeMode: ThemeMode.dark,
      routerConfig: router,
      builder: (context, child) {
        return AppBootstrap(
          child: Column(
            children: [
              const PPOfflineBanner(),
              Expanded(child: child ?? const SizedBox.shrink()),
            ],
          ),
        );
      },
    );
  }
}
