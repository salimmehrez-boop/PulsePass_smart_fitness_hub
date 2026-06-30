import { api } from './client';

export type TournamentSport = 'PADEL' | 'TENNIS' | 'BADMINTON' | 'SQUASH' | 'TABLE_TENNIS' | 'FOOTBALL' | 'BASKETBALL' | 'VOLLEYBALL';
export type TournamentFormat = 'ROUND_ROBIN' | 'SINGLE_ELIMINATION' | 'GROUPS_THEN_FINAL';
export type TournamentStatus = 'DRAFT' | 'OPEN' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type MatchStatus = 'SCHEDULED' | 'IN_PROGRESS' | 'COMPLETED' | 'DISPUTED' | 'CANCELLED';

export interface Tournament {
  id: string;
  name: string;
  description: string | null;
  sport: TournamentSport;
  format: TournamentFormat;
  maxParticipants: number;
  currentParticipants: number;
  status: TournamentStatus;
  registrationDeadline: string;
  startAt: string;
  endAt: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  price: number;
  joined: boolean;
  createdAt: string;
}

export interface TournamentMatch {
  id: string;
  round: number;
  homeParticipant: { id: string; name: string } | null;
  awayParticipant: { id: string; name: string } | null;
  homeScore: number | null;
  awayScore: number | null;
  status: MatchStatus;
  scheduledAt: string | null;
}

export interface TournamentDetail extends Tournament {
  matches: TournamentMatch[];
}

export interface TournamentFilters {
  sport?: TournamentSport;
  status?: TournamentStatus;
  search?: string;
  limit?: number;
}

export async function getTournaments(filters: TournamentFilters = {}): Promise<Tournament[]> {
  const p = new URLSearchParams();
  for (const [k, v] of Object.entries(filters)) { if (v != null && v !== '') p.append(k, String(v)); }
  const res = (await api.get(`/tournaments?${p.toString()}`)) as { items: Tournament[] } | Tournament[];
  return Array.isArray(res) ? res : res.items;
}

export async function getTournament(id: string): Promise<TournamentDetail> {
  return api.get(`/tournaments/${id}`) as Promise<TournamentDetail>;
}

export async function createTournament(input: Record<string, unknown>): Promise<Tournament> {
  return api.post('/tournaments', input) as Promise<Tournament>;
}

export async function publishTournament(id: string): Promise<void> {
  await api.post(`/tournaments/${id}/publish`);
}

export async function joinTournament(id: string): Promise<void> {
  await api.post(`/tournaments/${id}/join`);
}

export async function withdrawTournament(id: string): Promise<void> {
  await api.delete(`/tournaments/${id}/join`);
}

export async function recordMatchScore(tournamentId: string, matchId: string, homeScore: number, awayScore: number): Promise<void> {
  await api.post(`/tournaments/${tournamentId}/matches/${matchId}/score`, { homeScore, awayScore });
}

export async function getBracket(tournamentId: string): Promise<TournamentMatch[]> {
  return api.get(`/tournaments/${tournamentId}/bracket`) as Promise<TournamentMatch[]>;
}
