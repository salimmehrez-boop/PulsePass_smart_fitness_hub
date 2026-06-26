import type {
  PrismaClient,
  Tournament,
  TournamentParticipant,
  TournamentMatch,
} from '@prisma/client';

export class TournamentError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'BAD_REQUEST' = 'BAD_REQUEST'
  ) {
    super(message);
    this.name = 'TournamentError';
  }
}

export interface CreateTournamentInput {
  name: string;
  description?: string;
  sport: string;
  format: string;
  maxParticipants: number;
  registrationDeadline: Date;
  startAt: Date;
  endAt: Date;
  address?: string;
  latitude?: number;
  longitude?: number;
  price?: number;
}

export interface RecordScoreInput {
  homeScore: number;
  awayScore: number;
}

export interface TournamentFilters {
  sport?: string;
  status?: string;
  search?: string;
  cursor?: string;
  limit?: number;
}

const SUPPORTED_SPORTS = new Set([
  'PADEL',
  'TENNIS',
  'BADMINTON',
  'SQUASH',
  'TABLE_TENNIS',
  'FOOTBALL',
  'BASKETBALL',
  'VOLLEYBALL',
]);

function assertSport(sport: string): asserts sport is NonNullable<Tournament['sport']> {
  if (!SUPPORTED_SPORTS.has(sport)) {
    throw new TournamentError(`Sport non supporté : ${sport}.`, 'BAD_REQUEST');
  }
}

function assertFormat(format: string): asserts format is NonNullable<Tournament['format']> {
  if (!['ROUND_ROBIN', 'SINGLE_ELIMINATION', 'GROUPS_THEN_FINAL'].includes(format)) {
    throw new TournamentError(`Format non supporté : ${format}.`, 'BAD_REQUEST');
  }
}

function validateDates(registrationDeadline: Date, startAt: Date, endAt: Date, allowPast = false) {
  const now = new Date();
  if (!allowPast && registrationDeadline < now) {
    throw new TournamentError(
      "La date limite d'inscription doit être dans le futur.",
      'BAD_REQUEST'
    );
  }
  if (registrationDeadline > startAt) {
    throw new TournamentError(
      "La date limite d'inscription doit être avant le début.",
      'BAD_REQUEST'
    );
  }
  if (startAt >= endAt) {
    throw new TournamentError('La date de fin doit être après la date de début.', 'BAD_REQUEST');
  }
}

function nextPowerOfTwo(n: number): number {
  return Math.pow(2, Math.ceil(Math.log2(n)));
}

function buildByePositions(slots: number, participants: number): number[] {
  const byes = slots - participants;
  if (byes <= 0) return [];

  // Standard seeding positions for a single-elimination bracket with byes.
  // We assign the bye slots to the highest seeds (1..byes) in balanced positions.
  const positions = Array.from({ length: slots }, (_, i) => i + 1);

  function collectByes(range: number[], count: number): number[] {
    if (count === 0) return [];
    if (count === range.length) return range;
    const half = Math.floor(range.length / 2);
    const first = range.slice(0, half);
    const second = range.slice(half);
    const firstByes = collectByes(first, Math.min(count, Math.ceil(count / 2)));
    const remaining = count - firstByes.length;
    const secondByes = remaining > 0 ? collectByes(second, remaining) : [];
    return [...firstByes, ...secondByes];
  }

  return collectByes(positions, byes);
}

export function createTournamentService(prisma: PrismaClient) {
  async function getTournamentEntity(
    tournamentId: string,
    includeMatches = false
  ): Promise<
    Tournament & {
      participants: (TournamentParticipant & {
        user: { id: string; firstName: string | null; lastName: string | null };
      })[];
      matches?: TournamentMatch[];
    }
  > {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true } },
        participants: {
          where: { status: 'ACTIVE' },
          include: {
            user: { select: { id: true, firstName: true, lastName: true } },
          },
          orderBy: { seed: 'asc' },
        },
        matches: includeMatches
          ? {
              include: {
                homeParticipant: {
                  include: { user: { select: { id: true, firstName: true, lastName: true } } },
                },
                awayParticipant: {
                  include: { user: { select: { id: true, firstName: true, lastName: true } } },
                },
              },
              orderBy: [{ round: 'asc' }, { position: 'asc' }],
            }
          : undefined,
      },
    });

    if (!tournament) {
      throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');
    }

    return tournament as Tournament & {
      participants: (TournamentParticipant & {
        user: { id: string; firstName: string | null; lastName: string | null };
      })[];
      matches?: TournamentMatch[];
    };
  }

  async function createTournament(creatorId: string, input: CreateTournamentInput) {
    assertSport(input.sport);
    assertFormat(input.format);

    if (input.maxParticipants < 4 || input.maxParticipants > 128) {
      throw new TournamentError(
        'Le nombre de participants doit être entre 4 et 128.',
        'BAD_REQUEST'
      );
    }

    validateDates(input.registrationDeadline, input.startAt, input.endAt);

    return prisma.tournament.create({
      data: {
        creatorId,
        name: input.name.trim(),
        description: input.description?.trim(),
        sport: input.sport,
        format: input.format,
        maxParticipants: input.maxParticipants,
        registrationDeadline: input.registrationDeadline,
        startAt: input.startAt,
        endAt: input.endAt,
        address: input.address,
        latitude: input.latitude,
        longitude: input.longitude,
        price: input.price ?? 0,
        status: 'DRAFT',
      },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true } },
        participants: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
    });
  }

  async function publishTournament(userId: string, tournamentId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: {
        participants: {
          where: { status: 'ACTIVE' },
          orderBy: { createdAt: 'asc' },
        },
      },
    });

    if (!tournament) throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');
    if (tournament.creatorId !== userId) {
      throw new TournamentError('Seul le créateur peut publier le tournoi.', 'FORBIDDEN');
    }
    if (tournament.status !== 'DRAFT') {
      throw new TournamentError('Le tournoi a déjà été publié.', 'CONFLICT');
    }

    const minParticipants = tournament.format === 'GROUPS_THEN_FINAL' ? 4 : 2;
    if (tournament.participants.length < minParticipants) {
      throw new TournamentError(
        `Il faut au moins ${minParticipants} inscrits pour publier ce format.`,
        'CONFLICT'
      );
    }

    // Assign seeds based on registration order if not already set
    const unseeded = tournament.participants.filter(p => p.seed === null);
    if (unseeded.length > 0) {
      await prisma.$transaction(
        unseeded.map((p, index) =>
          prisma.tournamentParticipant.update({
            where: { id: p.id },
            data: { seed: index + 1 },
          })
        )
      );
    }

    const participants = await prisma.tournamentParticipant.findMany({
      where: { tournamentId, status: 'ACTIVE' },
      orderBy: { seed: 'asc' },
    });

    const matchData = generateMatches(tournament.format, participants);

    await prisma.$transaction(async tx => {
      const createdMatches = await Promise.all(
        matchData.map(data =>
          tx.tournamentMatch.create({
            data,
            include: {
              homeParticipant: true,
              awayParticipant: true,
            },
          })
        )
      );

      // Auto-complete first-round bye matches and advance the participant.
      if (tournament.format === 'SINGLE_ELIMINATION') {
        const firstRound = createdMatches.filter(m => m.round === 1);
        for (const match of firstRound) {
          if (
            (match.homeParticipantId === null && match.awayParticipantId !== null) ||
            (match.awayParticipantId === null && match.homeParticipantId !== null)
          ) {
            const winnerId = (match.homeParticipantId ?? match.awayParticipantId)!;
            await tx.tournamentMatch.update({
              where: { id: match.id },
              data: { status: 'COMPLETED' },
            });
            await advanceWinnerInTx(tx, match, winnerId);
          }
        }
      }

      await tx.tournament.update({
        where: { id: tournamentId },
        data: { status: 'OPEN' },
      });
    });

    return getTournamentEntity(tournamentId, true);
  }

  function generateMatches(
    format: Tournament['format'],
    participants: TournamentParticipant[]
  ): {
    tournamentId: string;
    round: number;
    position: number;
    homeParticipantId: string | null;
    awayParticipantId: string | null;
    scheduledAt: Date | null;
  }[] {
    const base = {
      tournamentId: participants[0].tournamentId,
      scheduledAt: null as Date | null,
    };

    if (format === 'ROUND_ROBIN') {
      const matches: {
        tournamentId: string;
        round: number;
        position: number;
        homeParticipantId: string | null;
        awayParticipantId: string | null;
        scheduledAt: Date | null;
      }[] = [];
      for (let i = 0; i < participants.length; i++) {
        for (let j = i + 1; j < participants.length; j++) {
          matches.push({
            ...base,
            round: 1,
            position: matches.length + 1,
            homeParticipantId: participants[i].id,
            awayParticipantId: participants[j].id,
          });
        }
      }
      return matches;
    }

    if (format === 'SINGLE_ELIMINATION') {
      const n = participants.length;
      const slots = nextPowerOfTwo(n);
      const byePositions = new Set(buildByePositions(slots, n));

      // Fill all bracket slots. Empty slots are byes (null).
      const orderedParticipantIds: (string | null)[] = new Array(slots).fill(null);
      let seedIndex = 0;
      for (let pos = 1; pos <= slots; pos++) {
        if (!byePositions.has(pos)) {
          orderedParticipantIds[pos - 1] = participants[seedIndex].id;
          seedIndex++;
        }
      }

      const matches: {
        tournamentId: string;
        round: number;
        position: number;
        homeParticipantId: string | null;
        awayParticipantId: string | null;
        scheduledAt: Date | null;
      }[] = [];
      let round = 1;
      let currentRoundParticipants = [...orderedParticipantIds];

      while (currentRoundParticipants.length > 1) {
        const nextRoundParticipants: (string | null)[] = [];
        for (let i = 0; i < currentRoundParticipants.length; i += 2) {
          const home = currentRoundParticipants[i];
          const away = currentRoundParticipants[i + 1] ?? null;
          const position = matches.filter(m => m.round === round).length + 1;

          matches.push({
            ...base,
            round,
            position,
            homeParticipantId: home,
            awayParticipantId: away,
          });
          nextRoundParticipants.push(null);
        }
        currentRoundParticipants = nextRoundParticipants;
        round++;
      }

      return matches;
    }

    if (format === 'GROUPS_THEN_FINAL') {
      if (participants.length % 2 !== 0) {
        throw new TournamentError(
          'Le format groupes nécessite un nombre pair de participants.',
          'CONFLICT'
        );
      }

      const half = participants.length / 2;
      const groupA = participants.slice(0, half);
      const groupB = participants.slice(half);

      const matches: {
        tournamentId: string;
        round: number;
        position: number;
        homeParticipantId: string | null;
        awayParticipantId: string | null;
        scheduledAt: Date | null;
      }[] = [];
      const addGroupMatches = (group: TournamentParticipant[], groupOffset: number) => {
        for (let i = 0; i < group.length; i++) {
          for (let j = i + 1; j < group.length; j++) {
            matches.push({
              ...base,
              round: 1,
              position: matches.length + 1 + groupOffset,
              homeParticipantId: group[i].id,
              awayParticipantId: group[j].id,
            });
          }
        }
      };

      addGroupMatches(groupA, 0);
      addGroupMatches(groupB, 1000);

      // Final placeholder
      matches.push({
        ...base,
        round: 2,
        position: 1,
        homeParticipantId: null,
        awayParticipantId: null,
      });

      return matches;
    }

    return [];
  }

  async function joinTournament(userId: string, tournamentId: string) {
    const tournament = await prisma.tournament.findUnique({
      where: { id: tournamentId },
      include: { _count: { select: { participants: { where: { status: 'ACTIVE' } } } } },
    });

    if (!tournament) throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');
    if (tournament.status !== 'DRAFT') {
      throw new TournamentError('Les inscriptions sont closes.', 'CONFLICT');
    }
    if (new Date() > tournament.registrationDeadline) {
      throw new TournamentError("La date limite d'inscription est passée.", 'CONFLICT');
    }
    if (tournament._count.participants >= tournament.maxParticipants) {
      throw new TournamentError('Le tournoi est plein.', 'CONFLICT');
    }

    const existing = await prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });

    if (existing) {
      if (existing.status === 'ACTIVE') {
        throw new TournamentError('Vous êtes déjà inscrit.', 'CONFLICT');
      }
      // Re-join after withdrawal
      return prisma.tournamentParticipant.update({
        where: { id: existing.id },
        data: { status: 'ACTIVE' },
        include: { user: { select: { id: true, firstName: true, lastName: true } } },
      });
    }

    const seed = tournament._count.participants + 1;
    return prisma.tournamentParticipant.create({
      data: { tournamentId, userId, seed },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async function withdrawTournament(userId: string, tournamentId: string) {
    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');

    const participant = await prisma.tournamentParticipant.findUnique({
      where: { tournamentId_userId: { tournamentId, userId } },
    });

    if (!participant || participant.status !== 'ACTIVE') {
      throw new TournamentError("Vous n'êtes pas inscrit à ce tournoi.", 'CONFLICT');
    }

    if (tournament.status === 'ONGOING' || tournament.status === 'COMPLETED') {
      throw new TournamentError(
        'Impossible de se désister une fois le tournoi commencé.',
        'CONFLICT'
      );
    }

    return prisma.tournamentParticipant.update({
      where: { id: participant.id },
      data: { status: 'WITHDRAWN' },
      include: { user: { select: { id: true, firstName: true, lastName: true } } },
    });
  }

  async function recordScore(
    userId: string,
    tournamentId: string,
    matchId: string,
    input: RecordScoreInput
  ) {
    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        homeParticipant: true,
        awayParticipant: true,
        scores: { include: { participant: true } },
      },
    });

    if (!match || match.tournamentId !== tournamentId) {
      throw new TournamentError('Match introuvable.', 'NOT_FOUND');
    }

    if (match.status === 'COMPLETED' || match.status === 'CANCELLED') {
      throw new TournamentError('Le score de ce match est déjà finalisé.', 'CONFLICT');
    }

    const isHome = match.homeParticipant?.userId === userId;
    const isAway = match.awayParticipant?.userId === userId;

    if (!isHome && !isAway) {
      throw new TournamentError('Vous ne participez pas à ce match.', 'FORBIDDEN');
    }

    const participantId = isHome ? match.homeParticipantId! : match.awayParticipantId!;

    // Normalize the reported score to the match's home/away perspective.
    // The reporter always enters their own score as homeScore and the opponent's as awayScore.
    const normalizedHomeScore = isHome ? input.homeScore : input.awayScore;
    const normalizedAwayScore = isHome ? input.awayScore : input.homeScore;

    await prisma.tournamentScore.create({
      data: {
        matchId,
        participantId,
        homeScore: normalizedHomeScore,
        awayScore: normalizedAwayScore,
      },
    });

    const otherParticipantId = isHome ? match.awayParticipantId : match.homeParticipantId;
    const otherScore = match.scores.find(s => s.participantId === otherParticipantId);

    if (isHome) {
      await prisma.tournamentMatch.update({
        where: { id: matchId },
        data: { validatedByHome: true },
      });
    } else {
      await prisma.tournamentMatch.update({
        where: { id: matchId },
        data: { validatedByAway: true },
      });
    }

    // If both sides have reported, compare the normalized scores.
    if (otherScore) {
      const agreed =
        normalizedHomeScore === otherScore.homeScore &&
        normalizedAwayScore === otherScore.awayScore;

      if (agreed) {
        await prisma.tournamentMatch.update({
          where: { id: matchId },
          data: {
            status: 'COMPLETED',
            homeScore: normalizedHomeScore,
            awayScore: normalizedAwayScore,
          },
        });

        // Advance winner for single elimination
        if (tournament.format === 'SINGLE_ELIMINATION') {
          await advanceWinner(prisma, match, normalizedHomeScore, normalizedAwayScore);
        } else if (tournament.format === 'GROUPS_THEN_FINAL') {
          await tryAdvanceGroupsToFinal(match.tournamentId);
        }
      } else {
        await prisma.tournamentMatch.update({
          where: { id: matchId },
          data: {
            status: 'DISPUTED',
            disputedReason: 'Désaccord sur le score',
          },
        });
      }
    }

    return prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        homeParticipant: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
        awayParticipant: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
        scores: true,
      },
    });
  }

  type PrismaLike = {
    tournamentMatch: {
      findFirst: PrismaClient['tournamentMatch']['findFirst'];
      update: PrismaClient['tournamentMatch']['update'];
    };
  };

  async function advanceWinnerInTx(
    prismaTx: PrismaLike,
    match: Pick<TournamentMatch, 'tournamentId' | 'round' | 'position'>,
    winnerId: string
  ) {
    const nextRound = match.round + 1;
    const nextPosition = Math.ceil(match.position / 2);

    const nextMatch = await prismaTx.tournamentMatch.findFirst({
      where: { tournamentId: match.tournamentId, round: nextRound, position: nextPosition },
    });

    if (!nextMatch) return;

    const isHomeSlot = match.position % 2 === 1;
    await prismaTx.tournamentMatch.update({
      where: { id: nextMatch.id },
      data: isHomeSlot ? { homeParticipantId: winnerId } : { awayParticipantId: winnerId },
    });
  }

  async function advanceWinner(
    prismaTx: PrismaClient,
    match: TournamentMatch & {
      homeParticipant: TournamentParticipant | null;
      awayParticipant: TournamentParticipant | null;
    },
    homeScore: number,
    awayScore: number
  ) {
    if (!match.homeParticipantId || !match.awayParticipantId) return;

    const winnerId = homeScore > awayScore ? match.homeParticipantId : match.awayParticipantId;
    await advanceWinnerInTx(prismaTx, match, winnerId);
  }

  function computeGroupWinner(matches: TournamentMatch[]): string | null {
    const stats = new Map<string, { points: number; goalsFor: number; goalsAgainst: number }>();

    for (const match of matches) {
      if (match.status !== 'COMPLETED' || !match.homeParticipantId || !match.awayParticipantId) {
        continue;
      }
      const hs = match.homeScore ?? 0;
      const as_ = match.awayScore ?? 0;
      const home = stats.get(match.homeParticipantId) ?? { points: 0, goalsFor: 0, goalsAgainst: 0 };
      const away = stats.get(match.awayParticipantId) ?? { points: 0, goalsFor: 0, goalsAgainst: 0 };
      home.goalsFor += hs;
      home.goalsAgainst += as_;
      away.goalsFor += as_;
      away.goalsAgainst += hs;
      if (hs > as_) { home.points += 3; }
      else if (hs < as_) { away.points += 3; }
      else { home.points += 1; away.points += 1; }
      stats.set(match.homeParticipantId, home);
      stats.set(match.awayParticipantId, away);
    }

    if (stats.size === 0) return null;

    return [...stats.entries()].sort(([, a], [, b]) => {
      const dPoints = b.points - a.points;
      if (dPoints !== 0) return dPoints;
      return (b.goalsFor - b.goalsAgainst) - (a.goalsFor - a.goalsAgainst);
    })[0][0];
  }

  async function tryAdvanceGroupsToFinal(tournamentId: string) {
    const round1Matches = await prisma.tournamentMatch.findMany({
      where: { tournamentId, round: 1 },
    });

    // Group A: position < 1000 ; Group B: position >= 1001 (see generateMatches)
    const groupA = round1Matches.filter(m => m.position < 1000);
    const groupB = round1Matches.filter(m => m.position >= 1001);

    const finalMatch = await prisma.tournamentMatch.findFirst({
      where: { tournamentId, round: 2, position: 1 },
    });
    if (!finalMatch) return;

    const updates: Record<string, string> = {};

    if (groupA.every(m => m.status === 'COMPLETED') && finalMatch.homeParticipantId === null) {
      const winner = computeGroupWinner(groupA);
      if (winner) updates.homeParticipantId = winner;
    }
    if (groupB.every(m => m.status === 'COMPLETED') && finalMatch.awayParticipantId === null) {
      const winner = computeGroupWinner(groupB);
      if (winner) updates.awayParticipantId = winner;
    }

    if (Object.keys(updates).length > 0) {
      await prisma.tournamentMatch.update({ where: { id: finalMatch.id }, data: updates });
    }
  }

  async function resolveDispute(
    userId: string,
    tournamentId: string,
    matchId: string,
    finalHomeScore: number,
    finalAwayScore: number
  ) {
    const tournament = await prisma.tournament.findUnique({ where: { id: tournamentId } });
    if (!tournament) throw new TournamentError('Tournoi introuvable.', 'NOT_FOUND');
    if (tournament.creatorId !== userId) {
      throw new TournamentError('Seul le créateur peut résoudre un litige.', 'FORBIDDEN');
    }

    const match = await prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: { homeParticipant: true, awayParticipant: true },
    });
    if (!match || match.tournamentId !== tournamentId) {
      throw new TournamentError('Match introuvable.', 'NOT_FOUND');
    }
    if (match.status !== 'DISPUTED') {
      throw new TournamentError("Ce match n'est pas en litige.", 'CONFLICT');
    }

    await prisma.tournamentMatch.update({
      where: { id: matchId },
      data: {
        status: 'COMPLETED',
        homeScore: finalHomeScore,
        awayScore: finalAwayScore,
        disputedReason: null,
      },
    });

    if (tournament.format === 'SINGLE_ELIMINATION') {
      await advanceWinner(prisma, match, finalHomeScore, finalAwayScore);
    } else if (tournament.format === 'GROUPS_THEN_FINAL') {
      await tryAdvanceGroupsToFinal(match.tournamentId);
    }

    return prisma.tournamentMatch.findUnique({
      where: { id: matchId },
      include: {
        homeParticipant: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
        awayParticipant: {
          include: { user: { select: { id: true, firstName: true, lastName: true } } },
        },
        scores: true,
      },
    });
  }

  async function getTournament(tournamentId: string) {
    const tournament = await getTournamentEntity(tournamentId, true);
    const ranking = computeRanking(tournament);

    return {
      ...tournament,
      ranking,
      placesLeft: tournament.maxParticipants - tournament.participants.length,
    };
  }

  function computeRanking(
    tournament: Tournament & {
      participants: (TournamentParticipant & {
        user: { id: string; firstName: string | null; lastName: string | null };
      })[];
      matches?: TournamentMatch[];
    }
  ) {
    const matches = tournament.matches ?? [];

    if (tournament.format === 'SINGLE_ELIMINATION') {
      // Simple bracket-based ranking: last round winner first
      const final = matches.filter(m => m.round === Math.max(...matches.map(mm => mm.round))).pop();
      if (final && final.status === 'COMPLETED') {
        const winnerId =
          (final.homeScore ?? 0) > (final.awayScore ?? 0)
            ? final.homeParticipantId
            : final.awayParticipantId;
        return tournament.participants
          .map(p => ({ ...p, isChampion: p.id === winnerId }))
          .sort((a, b) => (a.isChampion === b.isChampion ? 0 : a.isChampion ? -1 : 1));
      }
      return tournament.participants;
    }

    const stats = new Map<
      string,
      {
        played: number;
        wins: number;
        draws: number;
        losses: number;
        pointsFor: number;
        pointsAgainst: number;
        points: number;
      }
    >();

    for (const participant of tournament.participants) {
      stats.set(participant.id, {
        played: 0,
        wins: 0,
        draws: 0,
        losses: 0,
        pointsFor: 0,
        pointsAgainst: 0,
        points: 0,
      });
    }

    for (const match of matches) {
      if (match.status !== 'COMPLETED') continue;
      if (!match.homeParticipantId || !match.awayParticipantId) continue;
      const home = stats.get(match.homeParticipantId);
      const away = stats.get(match.awayParticipantId);
      if (!home || !away) continue;

      const hs = match.homeScore ?? 0;
      const aws = match.awayScore ?? 0;

      home.played++;
      away.played++;
      home.pointsFor += hs;
      home.pointsAgainst += aws;
      away.pointsFor += aws;
      away.pointsAgainst += hs;

      if (hs > aws) {
        home.wins++;
        home.points += 3;
        away.losses++;
      } else if (hs < aws) {
        away.wins++;
        away.points += 3;
        home.losses++;
      } else {
        home.draws++;
        away.draws++;
        home.points += 1;
        away.points += 1;
      }
    }

    return tournament.participants
      .map(p => ({
        ...p,
        stats: stats.get(p.id) ?? {
          played: 0,
          wins: 0,
          draws: 0,
          losses: 0,
          pointsFor: 0,
          pointsAgainst: 0,
          points: 0,
        },
      }))
      .sort((a, b) => {
        const dPoints = b.stats.points - a.stats.points;
        if (dPoints !== 0) return dPoints;
        const dDiff =
          b.stats.pointsFor - b.stats.pointsAgainst - (a.stats.pointsFor - a.stats.pointsAgainst);
        if (dDiff !== 0) return dDiff;
        return b.stats.pointsFor - a.stats.pointsFor;
      });
  }

  async function getBracket(tournamentId: string) {
    const tournament = await getTournamentEntity(tournamentId, true);
    const matches = tournament.matches ?? [];

    const rounds = new Map<number, typeof matches>();
    for (const match of matches) {
      const list = rounds.get(match.round) ?? [];
      list.push(match);
      rounds.set(match.round, list);
    }

    return {
      format: tournament.format,
      status: tournament.status,
      rounds: Array.from(rounds.entries())
        .sort(([a], [b]) => a - b)
        .map(([round, ms]) => ({
          round,
          matches: ms.sort((a, b) => a.position - b.position),
        })),
    };
  }

  async function listTournaments(filters: TournamentFilters) {
    const limit = filters.limit && filters.limit > 0 ? Math.min(filters.limit, 50) : 20;

    const where: {
      sport?: { equals: Tournament['sport'] };
      status?: { equals: Tournament['status'] };
      name?: { contains: string; mode: 'insensitive' };
      id?: { gt: string };
    } = {};

    if (filters.sport && SUPPORTED_SPORTS.has(filters.sport)) {
      where.sport = { equals: filters.sport as Tournament['sport'] };
    }
    if (
      filters.status &&
      ['DRAFT', 'OPEN', 'ONGOING', 'COMPLETED', 'CANCELLED'].includes(filters.status)
    ) {
      where.status = { equals: filters.status as Tournament['status'] };
    }
    if (filters.search) {
      where.name = { contains: filters.search.trim(), mode: 'insensitive' };
    }
    if (filters.cursor) {
      where.id = { gt: filters.cursor };
    }

    const items = await prisma.tournament.findMany({
      where,
      take: limit + 1,
      orderBy: { createdAt: 'desc' },
      include: {
        creator: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { participants: { where: { status: 'ACTIVE' } } } },
      },
    });

    const hasMore = items.length > limit;
    const sliced = hasMore ? items.slice(0, limit) : items;
    const nextCursor = hasMore ? sliced[sliced.length - 1].id : undefined;

    return {
      items: sliced.map(t => ({
        ...t,
        placesLeft: t.maxParticipants - t._count.participants,
      })),
      nextCursor,
    };
  }

  return {
    createTournament,
    publishTournament,
    joinTournament,
    withdrawTournament,
    recordScore,
    resolveDispute,
    getTournament,
    getBracket,
    listTournaments,
  };
}

export type TournamentService = ReturnType<typeof createTournamentService>;
