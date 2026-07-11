import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/wallet_api.dart';

part 'wallet_providers.g.dart';

@riverpod
WalletApi walletApi(Ref ref) => WalletApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<Map<String, dynamic>> walletBalance(Ref ref) => ref.watch(walletApiProvider).getWallet();

@riverpod
Future<List<Map<String, dynamic>>> creditPackages(Ref ref) => ref.watch(walletApiProvider).getCreditPackages();

@riverpod
Future<List<Map<String, dynamic>>> transactions(Ref ref) => ref.watch(walletApiProvider).getTransactions();
