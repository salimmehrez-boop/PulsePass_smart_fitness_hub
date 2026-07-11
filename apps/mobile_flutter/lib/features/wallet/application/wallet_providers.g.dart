// GENERATED CODE - DO NOT MODIFY BY HAND

part of 'wallet_providers.dart';

// **************************************************************************
// RiverpodGenerator
// **************************************************************************

String _$walletApiHash() => r'4e957948d70e70c66f65441bb8abbe0d06fdff15';

/// See also [walletApi].
@ProviderFor(walletApi)
final walletApiProvider = AutoDisposeProvider<WalletApi>.internal(
  walletApi,
  name: r'walletApiProvider',
  debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
      ? null
      : _$walletApiHash,
  dependencies: null,
  allTransitiveDependencies: null,
);

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef WalletApiRef = AutoDisposeProviderRef<WalletApi>;
String _$walletBalanceHash() => r'2d315c7861a732dfad15ebfd6688c282e455cca4';

/// See also [walletBalance].
@ProviderFor(walletBalance)
final walletBalanceProvider =
    AutoDisposeFutureProvider<Map<String, dynamic>>.internal(
      walletBalance,
      name: r'walletBalanceProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$walletBalanceHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef WalletBalanceRef = AutoDisposeFutureProviderRef<Map<String, dynamic>>;
String _$creditPackagesHash() => r'779341bb4cde9d3b9e60d88f9ee4c208f37a7fc8';

/// See also [creditPackages].
@ProviderFor(creditPackages)
final creditPackagesProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      creditPackages,
      name: r'creditPackagesProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$creditPackagesHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef CreditPackagesRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
String _$transactionsHash() => r'3f94830ce1fabdb099c23605411a7b7382e04bda';

/// See also [transactions].
@ProviderFor(transactions)
final transactionsProvider =
    AutoDisposeFutureProvider<List<Map<String, dynamic>>>.internal(
      transactions,
      name: r'transactionsProvider',
      debugGetCreateSourceHash: const bool.fromEnvironment('dart.vm.product')
          ? null
          : _$transactionsHash,
      dependencies: null,
      allTransitiveDependencies: null,
    );

@Deprecated('Will be removed in 3.0. Use Ref instead')
// ignore: unused_element
typedef TransactionsRef =
    AutoDisposeFutureProviderRef<List<Map<String, dynamic>>>;
// ignore_for_file: type=lint
// ignore_for_file: subtype_of_sealed_class, invalid_use_of_internal_member, invalid_use_of_visible_for_testing_member, deprecated_member_use_from_same_package
