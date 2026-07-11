import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../features/auth/application/auth_controller.dart';

/// Bridges Riverpod's [authControllerProvider] changes into a [Listenable]
/// so `go_router`'s `refreshListenable` re-evaluates `redirect` whenever
/// auth state changes (login/logout/bootstrap complete).
class AuthRefreshNotifier extends ChangeNotifier {
  AuthRefreshNotifier(Ref ref) {
    ref.listen(authControllerProvider, (previous, next) {
      notifyListeners();
    });
  }
}
