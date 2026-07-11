import '../../../core/network/api_client.dart';

/// Mirrors `packages/api-client/src/tournaments.ts`.
class TournamentsApi {
  TournamentsApi({required ApiClient apiClient}) : _api = apiClient;

  final ApiClient _api;

  Future<List<Map<String, dynamic>>> getTournaments({String? sport, String status = 'OPEN'}) async {
    final params = {'status': status, 'sport': ?sport};
    final query = Uri(queryParameters: params).query;
    final data = await _api.get('/tournaments?$query');
    final list = data is Map<String, dynamic> ? data['items'] as List<dynamic> : data as List<dynamic>;
    return list.cast<Map<String, dynamic>>();
  }

  Future<Map<String, dynamic>> getTournament(String id) async {
    return await _api.get('/tournaments/$id') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> getBracket(String id) async {
    return await _api.get('/tournaments/$id/bracket') as Map<String, dynamic>;
  }

  Future<Map<String, dynamic>> createTournament(Map<String, dynamic> body) async {
    return await _api.post('/tournaments', body: body) as Map<String, dynamic>;
  }

  Future<void> publishTournament(String id) async {
    await _api.post('/tournaments/$id/publish');
  }

  Future<void> joinTournament(String id) async {
    await _api.post('/tournaments/$id/join');
  }

  Future<void> withdrawTournament(String id) async {
    await _api.delete('/tournaments/$id/join');
  }

  Future<void> recordMatchScore(String tournamentId, String matchId, int homeScore, int awayScore) async {
    await _api.post('/tournaments/$tournamentId/matches/$matchId/score', body: {
      'homeScore': homeScore,
      'awayScore': awayScore,
    });
  }
}

const tournamentSports = [
  'PADEL', 'TENNIS', 'BADMINTON', 'SQUASH', 'TABLE_TENNIS', 'FOOTBALL', 'BASKETBALL', 'VOLLEYBALL',
];

const tournamentSportLabels = {
  'PADEL': 'Padel', 'TENNIS': 'Tennis', 'BADMINTON': 'Badminton', 'SQUASH': 'Squash',
  'TABLE_TENNIS': 'Tennis de table', 'FOOTBALL': 'Football', 'BASKETBALL': 'Basketball', 'VOLLEYBALL': 'Volleyball',
};

const tournamentFormats = ['ROUND_ROBIN', 'SINGLE_ELIMINATION', 'GROUPS_THEN_FINAL'];

const tournamentFormatLabels = {
  'ROUND_ROBIN': 'Championnat (tous contre tous)',
  'SINGLE_ELIMINATION': 'Élimination directe',
  'GROUPS_THEN_FINAL': 'Poules puis finale',
};

const tournamentStatusLabels = {
  'DRAFT': 'Brouillon',
  'OPEN': 'Ouvert',
  'ONGOING': 'En cours',
  'COMPLETED': 'Terminé',
  'CANCELLED': 'Annulé',
};

const matchStatusLabels = {
  'SCHEDULED': 'Programmé',
  'IN_PROGRESS': 'En cours',
  'COMPLETED': 'Terminé',
  'DISPUTED': 'Litige',
  'CANCELLED': 'Annulé',
};
