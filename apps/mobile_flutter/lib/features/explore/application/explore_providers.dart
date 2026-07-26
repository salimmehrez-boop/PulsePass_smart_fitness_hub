import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/explore_api.dart';

part 'explore_providers.g.dart';

@riverpod
ExploreApi exploreApi(Ref ref) =>
    ExploreApi(apiClient: ref.watch(apiClientProvider));

class FacilityCatalogue {
  const FacilityCatalogue({
    required this.items,
    required this.hasMore,
    this.isLoadingMore = false,
  });

  final List<Map<String, dynamic>> items;
  final bool hasMore;
  final bool isLoadingMore;

  FacilityCatalogue copyWith({
    List<Map<String, dynamic>>? items,
    bool? hasMore,
    bool? isLoadingMore,
  }) => FacilityCatalogue(
    items: items ?? this.items,
    hasMore: hasMore ?? this.hasMore,
    isLoadingMore: isLoadingMore ?? this.isLoadingMore,
  );
}

@riverpod
class Facilities extends _$Facilities {
  // The pilot catalogue currently fits in one API page. Keeping the complete
  // dataset client-side lets list and map filters always show the same gyms.
  static const _pageSize = 100;

  @override
  Future<FacilityCatalogue> build() async {
    final items = await ref
        .watch(exploreApiProvider)
        .getFacilities(limit: _pageSize);
    return FacilityCatalogue(items: items, hasMore: items.length == _pageSize);
  }

  Future<void> loadMore() async {
    final current = state.valueOrNull;
    if (current == null || !current.hasMore || current.isLoadingMore) return;

    state = AsyncData(current.copyWith(isLoadingMore: true));
    try {
      final next = await ref
          .read(exploreApiProvider)
          .getFacilities(limit: _pageSize, offset: current.items.length);
      state = AsyncData(
        FacilityCatalogue(
          items: [...current.items, ...next],
          hasMore: next.length == _pageSize,
        ),
      );
    } catch (error, stackTrace) {
      state = AsyncError(error, stackTrace);
    }
  }
}
