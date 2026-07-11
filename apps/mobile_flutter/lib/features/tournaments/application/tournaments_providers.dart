import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:riverpod_annotation/riverpod_annotation.dart';

import '../../../core/providers/core_providers.dart';
import '../data/tournaments_api.dart';

part 'tournaments_providers.g.dart';

@riverpod
TournamentsApi tournamentsApi(Ref ref) => TournamentsApi(apiClient: ref.watch(apiClientProvider));

@riverpod
Future<List<Map<String, dynamic>>> tournamentsList(Ref ref, {String? sport}) =>
    ref.watch(tournamentsApiProvider).getTournaments(sport: sport);

@riverpod
Future<Map<String, dynamic>> tournamentDetail(Ref ref, String id) =>
    ref.watch(tournamentsApiProvider).getTournament(id);

@riverpod
Future<Map<String, dynamic>> tournamentBracket(Ref ref, String id) =>
    ref.watch(tournamentsApiProvider).getBracket(id);
