import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/wallet.ts`.
class WalletApi {
  WalletApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<Map<String, dynamic>> getWallet() async {
    return await _api.get('/wallet') as Map<String, dynamic>;
  }

  Future<List<Map<String, dynamic>>> getCreditPackages() async {
    final data = await _api.get('/wallet/packages') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<List<Map<String, dynamic>>> getTransactions() async {
    final data = await _api.get('/wallet/transactions') as List<dynamic>;
    return data.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> createPurchaseIntent(String packageId) async {
    return await _api.post('/wallet/purchase', body: {'packageId': packageId}) as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> simulatePurchase(String packageId) async {
    return await _api.post('/wallet/simulate', body: {'packageId': packageId}) as Map<String, dynamic>;
  }
}
