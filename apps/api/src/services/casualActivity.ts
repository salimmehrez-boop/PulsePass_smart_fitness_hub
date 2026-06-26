import type {
  PrismaClient,
  ActivityType,
  ActivityVisibility,
  CasualActivityStatus,
  ParticipantStatus,
} from '@prisma/client';

export class CasualActivityError extends Error {
  constructor(
    message: string,
    public readonly code: 'NOT_FOUND' | 'FORBIDDEN' | 'CONFLICT' | 'INVALID' = 'INVALID'
  ) {
    super(message);
    this.name = 'CasualActivityError';
  }
}

const EXPO_PUSH_URL = 'https://exp.host/--/expo-push-notification-service/api/push/send';

async function pushToUser(
  prisma: PrismaClient,
  userId: string,
  title: string,
  body: string,
  data: Record<string, unknown> = {}
) {
  const device = await prisma.device.findFirst({
    where: { userId, pushToken: { not: null } },
    orderBy: { lastActiveAt: 'desc' },
    select: { pushToken: true },
  });
  if (!device?.pushToken) return;
  fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify([{ to: device.pushToken, title, body, data, sound: 'default' }]),
  }).catch(() => {});
}

async function pushToMany(
  prisma: PrismaClient,
  userIds: string[],
  title: string,
  body: string,
  data: Record<string, unknown> = {}
) {
  if (userIds.length === 0) return;
  const devices = await prisma.device.findMany({
    where: { userId: { in: userIds }, pushToken: { not: null } },
    orderBy: { lastActiveAt: 'desc' },
    distinct: ['userId'],
    select: { pushToken: true },
  });
  const tokens = devices.map(d => d.pushToken!);
  if (tokens.length === 0) return;
  fetch(EXPO_PUSH_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(tokens.map(to => ({ to, title, body, data, sound: 'default' }))),
  }).catch(() => {});
}

function haversineKm(lat1: number, lng1: number, lat2: number, lng2: number) {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export interface CreateCasualActivityInput {
  activityType?: ActivityType;
  customActivityLabel?: string;
  title: string;
  description?: string;
  startAt: string;
  endAt?: string;
  address?: string;
  latitude?: number;
  longitude?: number;
  maxParticipants?: number;
  visibility?: ActivityVisibility;
  coverPhotoUrl?: string;
}

export interface UpdateCasualActivityInput {
  title?: string;
  description?: string | null;
  startAt?: string;
  endAt?: string | null;
  address?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  maxParticipants?: number | null;
  visibility?: ActivityVisibility;
  coverPhotoUrl?: string | null;
}

export interface ListCasualActivitiesFilters {
  userId: string;
  activityType?: ActivityType;
  status?: CasualActivityStatus;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  startFrom?: string;
  limit?: number;
}

function formatActivity(
  activity: {
    id: string;
    organizerId: string;
    activityType: ActivityType | null;
    customActivityLabel: string | null;
    title: string;
    description: string | null;
    startAt: Date;
    endAt: Date | null;
    address: string | null;
    latitude: number | null;
    longitude: number | null;
    maxParticipants: number | null;
    visibility: ActivityVisibility;
    status: CasualActivityStatus;
    coverPhotoUrl: string | null;
    createdAt: Date;
    updatedAt: Date;
  },
  participantCount: number
) {
  return {
    id: activity.id,
    organizerId: activity.organizerId,
    activityType: activity.activityType,
    customActivityLabel: activity.customActivityLabel,
    title: activity.title,
    description: activity.description,
    startAt: activity.startAt.toISOString(),
    endAt: activity.endAt?.toISOString() ?? null,
    address: activity.address,
    latitude: activity.latitude,
    longitude: activity.longitude,
    maxParticipants: activity.maxParticipants,
    visibility: activity.visibility,
    status: activity.status,
    coverPhotoUrl: activity.coverPhotoUrl,
    participantCount,
    createdAt: activity.createdAt.toISOString(),
    updatedAt: activity.updatedAt.toISOString(),
  };
}

export function createCasualActivityService(prisma: PrismaClient) {
  async function create(organizerId: string, input: CreateCasualActivityInput) {
    if (input.activityType === 'OTHER' && !input.customActivityLabel?.trim()) {
      throw new CasualActivityError(
        'Un libellé est requis pour le type "Autre".',
        'INVALID'
      );
    }

    const startAt = new Date(input.startAt);
    if (isNaN(startAt.getTime())) {
      throw new CasualActivityError('Date de début invalide.', 'INVALID');
    }
    if (startAt <= new Date()) {
      throw new CasualActivityError('La date doit être dans le futur.', 'INVALID');
    }

    const endAt = input.endAt ? new Date(input.endAt) : undefined;
    if (endAt && endAt <= startAt) {
      throw new CasualActivityError('La date de fin doit être après la date de début.', 'INVALID');
    }

    const activity = await prisma.$transaction(async tx => {
      const created = await tx.casualActivity.create({
        data: {
          organizerId,
          activityType: input.activityType ?? null,
          customActivityLabel: input.customActivityLabel?.trim() ?? null,
          title: input.title.trim(),
          description: input.description?.trim() ?? null,
          startAt,
          endAt: endAt ?? null,
          address: input.address?.trim() ?? null,
          latitude: input.latitude ?? null,
          longitude: input.longitude ?? null,
          maxParticipants: input.maxParticipants ?? null,
          visibility: input.visibility ?? 'PRIVATE',
          coverPhotoUrl: input.coverPhotoUrl ?? null,
        },
      });

      await tx.casualActivityParticipant.create({
        data: {
          activityId: created.id,
          userId: organizerId,
          status: 'JOINED',
          respondedAt: new Date(),
        },
      });

      return created;
    });

    return formatActivity(activity, 1);
  }

  async function findById(id: string, requestingUserId: string) {
    const activity = await prisma.casualActivity.findUnique({
      where: { id },
      include: {
        organizer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        participants: {
          where: { status: { in: ['ACCEPTED', 'JOINED', 'INVITED'] } },
          include: {
            user: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
          },
        },
      },
    });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');

    const isParticipant = activity.participants.some(p => p.userId === requestingUserId);
    const isOrganizer = activity.organizerId === requestingUserId;

    if (activity.visibility === 'PRIVATE' && !isOrganizer && !isParticipant) {
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    }

    if (activity.visibility === 'FRIENDS' && !isOrganizer && !isParticipant) {
      const connection = await prisma.buddyConnection.findFirst({
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: requestingUserId, addresseeId: activity.organizerId },
            { requesterId: activity.organizerId, addresseeId: requestingUserId },
          ],
        },
      });
      if (!connection) throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    }

    const acceptedCount = activity.participants.filter(
      p => p.status === 'ACCEPTED' || p.status === 'JOINED'
    ).length;

    return {
      ...formatActivity(activity, acceptedCount),
      organizer: activity.organizer,
      participants: activity.participants.map(p => ({
        id: p.id,
        status: p.status,
        invitedAt: p.invitedAt.toISOString(),
        respondedAt: p.respondedAt?.toISOString() ?? null,
        user: p.user,
      })),
    };
  }

  async function list(filters: ListCasualActivitiesFilters) {
    const limit = Math.min(filters.limit ?? 20, 50);

    const buddyIds = await prisma.buddyConnection
      .findMany({
        where: {
          status: 'ACCEPTED',
          OR: [{ requesterId: filters.userId }, { addresseeId: filters.userId }],
        },
        select: { requesterId: true, addresseeId: true },
      })
      .then(conns =>
        conns.map(c => (c.requesterId === filters.userId ? c.addresseeId : c.requesterId))
      );

    const startFrom = filters.startFrom ? new Date(filters.startFrom) : new Date();

    let geoBounds = {};
    if (filters.lat !== undefined && filters.lng !== undefined && filters.radiusKm !== undefined) {
      const latDelta = filters.radiusKm / 111;
      const lngDelta =
        filters.radiusKm / (111 * Math.cos((filters.lat * Math.PI) / 180));
      geoBounds = {
        latitude: { gte: filters.lat - latDelta, lte: filters.lat + latDelta },
        longitude: { gte: filters.lng - lngDelta, lte: filters.lng + lngDelta },
      };
    }

    const activities = await prisma.casualActivity.findMany({
      where: {
        status: filters.status ?? { in: ['OPEN', 'FULL'] },
        startAt: { gte: startFrom },
        ...(filters.activityType ? { activityType: filters.activityType } : {}),
        ...geoBounds,
        OR: [
          { visibility: 'PUBLIC' },
          { organizerId: filters.userId },
          { visibility: 'FRIENDS', organizerId: { in: buddyIds } },
          {
            participants: {
              some: { userId: filters.userId, status: { in: ['INVITED', 'ACCEPTED', 'JOINED'] } },
            },
          },
        ],
      },
      include: {
        organizer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        _count: {
          select: {
            participants: { where: { status: { in: ['ACCEPTED', 'JOINED'] } } },
          },
        },
        participants: {
          where: buddyIds.length > 0
            ? { userId: { in: buddyIds }, status: { in: ['ACCEPTED', 'JOINED'] } }
            : { userId: 'no-match' },
          select: { userId: true, user: { select: { id: true, firstName: true, lastName: true } } },
        },
      },
      orderBy: { startAt: 'asc' },
      take: limit,
    });

    return activities
      .filter(a => {
        if (
          filters.lat !== undefined &&
          filters.lng !== undefined &&
          filters.radiusKm !== undefined &&
          a.latitude !== null &&
          a.longitude !== null
        ) {
          return haversineKm(filters.lat, filters.lng, a.latitude, a.longitude) <= filters.radiusKm;
        }
        return true;
      })
      .map(a => ({
        ...formatActivity(a, a._count.participants),
        organizer: a.organizer,
        buddyParticipants: (a.participants ?? []).map(p => p.user),
      }));
  }

  async function listMine(userId: string) {
    const activities = await prisma.casualActivity.findMany({
      where: {
        OR: [
          { organizerId: userId },
          { participants: { some: { userId, status: { in: ['ACCEPTED', 'JOINED', 'INVITED'] } } } },
        ],
      },
      include: {
        organizer: { select: { id: true, firstName: true, lastName: true, avatarUrl: true } },
        _count: {
          select: {
            participants: { where: { status: { in: ['ACCEPTED', 'JOINED'] } } },
          },
        },
      },
      orderBy: { startAt: 'asc' },
    });

    return activities.map(a => ({
      ...formatActivity(a, a._count.participants),
      organizer: a.organizer,
    }));
  }

  async function update(organizerId: string, id: string, input: UpdateCasualActivityInput) {
    const activity = await prisma.casualActivity.findUnique({ where: { id } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.organizerId !== organizerId)
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    if (activity.status === 'CANCELLED' || activity.status === 'COMPLETED')
      throw new CasualActivityError('Cette activité ne peut plus être modifiée.', 'INVALID');

    const startAt = input.startAt ? new Date(input.startAt) : activity.startAt;
    const endAt = input.endAt ? new Date(input.endAt) : activity.endAt;
    if (endAt && endAt <= startAt) {
      throw new CasualActivityError('La date de fin doit être après la date de début.', 'INVALID');
    }

    const updated = await prisma.casualActivity.update({
      where: { id },
      data: {
        ...(input.title && { title: input.title.trim() }),
        ...(input.description !== undefined && { description: input.description?.trim() ?? null }),
        ...(input.startAt && { startAt }),
        ...(input.endAt !== undefined && { endAt: input.endAt ? endAt : null }),
        ...(input.address !== undefined && { address: input.address?.trim() ?? null }),
        ...(input.latitude !== undefined && { latitude: input.latitude }),
        ...(input.longitude !== undefined && { longitude: input.longitude }),
        ...(input.maxParticipants !== undefined && { maxParticipants: input.maxParticipants }),
        ...(input.visibility && { visibility: input.visibility }),
        ...(input.coverPhotoUrl !== undefined && { coverPhotoUrl: input.coverPhotoUrl }),
      },
    });

    const count = await prisma.casualActivityParticipant.count({
      where: { activityId: id, status: { in: ['ACCEPTED', 'JOINED'] } },
    });

    return formatActivity(updated, count);
  }

  async function invite(organizerId: string, activityId: string, userIds: string[]) {
    const activity = await prisma.casualActivity.findUnique({ where: { id: activityId } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.organizerId !== organizerId)
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    if (activity.status !== 'OPEN')
      throw new CasualActivityError('Impossible d\'inviter sur une activité clôturée.', 'INVALID');

    const existing = await prisma.casualActivityParticipant.findMany({
      where: { activityId, userId: { in: userIds } },
      select: { userId: true },
    });
    const existingIds = new Set(existing.map(p => p.userId));
    const toInvite = userIds.filter(id => !existingIds.has(id) && id !== organizerId);

    if (toInvite.length > 0) {
      await prisma.casualActivityParticipant.createMany({
        data: toInvite.map(userId => ({ activityId, userId, status: 'INVITED' as ParticipantStatus })),
        skipDuplicates: true,
      });
    }

    const organizer = await prisma.user.findUnique({
      where: { id: organizerId },
      select: { firstName: true, lastName: true },
    });
    const name =
      [organizer?.firstName, organizer?.lastName].filter(Boolean).join(' ') || 'Quelqu\'un';

    pushToMany(
      prisma,
      toInvite,
      'Nouvelle invitation !',
      `${name} t'invite à "${activity.title}".`,
      { type: 'ACTIVITY_INVITED', activityId }
    );

    return { invited: toInvite.length };
  }

  async function respond(userId: string, activityId: string, accept: boolean) {
    const [activity, participant] = await Promise.all([
      prisma.casualActivity.findUnique({ where: { id: activityId } }),
      prisma.casualActivityParticipant.findUnique({
        where: { activityId_userId: { activityId, userId } },
      }),
    ]);

    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (!participant || participant.status !== 'INVITED')
      throw new CasualActivityError('Aucune invitation en attente.', 'NOT_FOUND');

    if (accept && activity.maxParticipants !== null) {
      const count = await prisma.casualActivityParticipant.count({
        where: { activityId, status: { in: ['ACCEPTED', 'JOINED'] } },
      });
      if (count >= activity.maxParticipants)
        throw new CasualActivityError('L\'activité est complète.', 'CONFLICT');
    }

    const updated = await prisma.casualActivityParticipant.update({
      where: { activityId_userId: { activityId, userId } },
      data: { status: accept ? 'ACCEPTED' : 'DECLINED', respondedAt: new Date() },
    });

    if (accept) {
      const count = await prisma.casualActivityParticipant.count({
        where: { activityId, status: { in: ['ACCEPTED', 'JOINED'] } },
      });
      if (activity.maxParticipants !== null && count >= activity.maxParticipants) {
        await prisma.casualActivity.update({
          where: { id: activityId },
          data: { status: 'FULL' },
        });
      }

      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { firstName: true, lastName: true },
      });
      const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Quelqu\'un';
      pushToUser(prisma, activity.organizerId, 'Invitation acceptée', `${name} rejoint "${activity.title}".`, {
        type: 'ACTIVITY_ACCEPTED',
        activityId,
      });
    }

    return updated;
  }

  async function join(userId: string, activityId: string) {
    const activity = await prisma.casualActivity.findUnique({ where: { id: activityId } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.visibility === 'PRIVATE')
      throw new CasualActivityError('Cette activité est sur invitation uniquement.', 'FORBIDDEN');
    if (activity.status === 'CANCELLED' || activity.status === 'COMPLETED')
      throw new CasualActivityError('Cette activité n\'est plus disponible.', 'INVALID');
    if (activity.organizerId === userId)
      throw new CasualActivityError('Vous organisez déjà cette activité.', 'CONFLICT');

    const existing = await prisma.casualActivityParticipant.findUnique({
      where: { activityId_userId: { activityId, userId } },
    });
    if (existing && existing.status !== 'DECLINED' && existing.status !== 'REMOVED')
      throw new CasualActivityError('Vous participez ou avez déjà répondu à cette activité.', 'CONFLICT');

    if (activity.visibility === 'FRIENDS') {
      const conn = await prisma.buddyConnection.findFirst({
        where: {
          status: 'ACCEPTED',
          OR: [
            { requesterId: userId, addresseeId: activity.organizerId },
            { requesterId: activity.organizerId, addresseeId: userId },
          ],
        },
      });
      if (!conn) throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    }

    if (activity.maxParticipants !== null) {
      const count = await prisma.casualActivityParticipant.count({
        where: { activityId, status: { in: ['ACCEPTED', 'JOINED'] } },
      });
      if (count >= activity.maxParticipants)
        throw new CasualActivityError('L\'activité est complète.', 'CONFLICT');
    }

    const newStatus: ParticipantStatus = activity.visibility === 'PUBLIC' ? 'JOINED' : 'INVITED';

    const participant = existing
      ? await prisma.casualActivityParticipant.update({
          where: { activityId_userId: { activityId, userId } },
          data: { status: newStatus, respondedAt: new Date() },
        })
      : await prisma.casualActivityParticipant.create({
          data: { activityId, userId, status: newStatus, respondedAt: new Date() },
        });

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { firstName: true, lastName: true },
    });
    const name = [user?.firstName, user?.lastName].filter(Boolean).join(' ') || 'Quelqu\'un';

    if (newStatus === 'JOINED') {
      pushToUser(
        prisma,
        activity.organizerId,
        'Nouveau participant',
        `${name} a rejoint "${activity.title}".`,
        { type: 'ACTIVITY_JOINED', activityId }
      );
    } else {
      pushToUser(
        prisma,
        activity.organizerId,
        'Demande de participation',
        `${name} souhaite rejoindre "${activity.title}".`,
        { type: 'ACTIVITY_JOIN_REQUEST', activityId }
      );
    }

    return participant;
  }

  async function approve(organizerId: string, activityId: string, participantId: string) {
    const activity = await prisma.casualActivity.findUnique({ where: { id: activityId } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.organizerId !== organizerId)
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');

    const participant = await prisma.casualActivityParticipant.findUnique({
      where: { id: participantId },
    });
    if (!participant || participant.activityId !== activityId)
      throw new CasualActivityError('Participant introuvable.', 'NOT_FOUND');
    if (participant.status !== 'INVITED')
      throw new CasualActivityError('Ce participant n\'est pas en attente d\'approbation.', 'INVALID');

    const updated = await prisma.casualActivityParticipant.update({
      where: { id: participantId },
      data: { status: 'ACCEPTED', respondedAt: new Date() },
    });

    pushToUser(
      prisma,
      participant.userId,
      'Participation approuvée',
      `Tu as été accepté(e) dans "${activity.title}".`,
      { type: 'ACTIVITY_APPROVED', activityId }
    );

    return updated;
  }

  async function removeParticipant(organizerId: string, activityId: string, participantUserId: string) {
    const activity = await prisma.casualActivity.findUnique({ where: { id: activityId } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.organizerId !== organizerId)
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');

    const participant = await prisma.casualActivityParticipant.findUnique({
      where: { activityId_userId: { activityId, userId: participantUserId } },
    });
    if (!participant) throw new CasualActivityError('Participant introuvable.', 'NOT_FOUND');

    await prisma.casualActivityParticipant.update({
      where: { activityId_userId: { activityId, userId: participantUserId } },
      data: { status: 'REMOVED' },
    });

    if (activity.status === 'FULL') {
      await prisma.casualActivity.update({ where: { id: activityId }, data: { status: 'OPEN' } });
    }
  }

  async function cancel(organizerId: string, activityId: string, reason?: string) {
    const activity = await prisma.casualActivity.findUnique({ where: { id: activityId } });
    if (!activity) throw new CasualActivityError('Activité introuvable.', 'NOT_FOUND');
    if (activity.organizerId !== organizerId)
      throw new CasualActivityError('Accès refusé.', 'FORBIDDEN');
    if (activity.status === 'CANCELLED')
      throw new CasualActivityError('Cette activité est déjà annulée.', 'INVALID');

    await prisma.casualActivity.update({
      where: { id: activityId },
      data: { status: 'CANCELLED' },
    });

    const participants = await prisma.casualActivityParticipant.findMany({
      where: { activityId, status: { in: ['ACCEPTED', 'JOINED'] }, userId: { not: organizerId } },
      select: { userId: true },
    });

    const body = reason
      ? `"${activity.title}" a été annulée. Raison : ${reason}`
      : `"${activity.title}" a été annulée.`;

    pushToMany(
      prisma,
      participants.map(p => p.userId),
      'Activité annulée',
      body,
      { type: 'ACTIVITY_CANCELLED', activityId }
    );
  }

  async function complete(activityId: string) {
    await prisma.casualActivity.updateMany({
      where: { id: activityId, status: { in: ['OPEN', 'FULL'] } },
      data: { status: 'COMPLETED' },
    });
  }

  async function completeExpired() {
    const cutoff = new Date(Date.now() - 2 * 60 * 60 * 1000);
    await prisma.casualActivity.updateMany({
      where: { status: { in: ['OPEN', 'FULL'] }, endAt: { lt: cutoff } },
      data: { status: 'COMPLETED' },
    });
  }

  return {
    create,
    findById,
    list,
    listMine,
    update,
    invite,
    respond,
    join,
    approve,
    removeParticipant,
    cancel,
    complete,
    completeExpired,
  };
}

export type CasualActivityService = ReturnType<typeof createCasualActivityService>;
