import type {
  PrismaClient,
  FitnessGoal,
  ActivityType,
  FitnessLevel,
  Frequency,
} from '@prisma/client';

export interface FitnessProfileInput {
  goals?: FitnessGoal[];
  activities?: ActivityType[];
  level?: FitnessLevel;
  frequency?: Frequency;
  injuries?: string[];
}

export interface FitnessProfileResponse {
  goals: FitnessGoal[];
  activities: ActivityType[];
  level: FitnessLevel;
  frequency: Frequency;
  injuries: string[];
}

export interface FitnessProfileService {
  getProfile(userId: string): Promise<FitnessProfileResponse | null>;
  updateProfile(userId: string, input: FitnessProfileInput): Promise<FitnessProfileResponse>;
}

const MAX_GOALS = 3;

const validGoals: FitnessGoal[] = [
  'WEIGHT_LOSS',
  'MUSCLE_GAIN',
  'ENDURANCE',
  'FLEXIBILITY',
  'WELLNESS',
];

const validActivities: ActivityType[] = [
  'YOGA',
  'PADEL',
  'SWIMMING',
  'CROSSFIT',
  'RUNNING',
  'PILATES',
  'MUSCULATION',
  'BOXING',
  'DANCE',
];

const validLevels: FitnessLevel[] = ['BEGINNER', 'INTERMEDIATE', 'ADVANCED', 'ATHLETE'];
const validFrequencies: Frequency[] = ['DAILY', 'THREE_WEEK', 'TWO_WEEK', 'WEEKLY', 'OCCASIONAL'];

function filterEnum<T extends string>(values: T[] | undefined, allowed: T[]): T[] | undefined {
  if (values === undefined) return undefined;
  return values.filter((value): value is T => allowed.includes(value));
}

export function createFitnessProfileService(prisma: PrismaClient): FitnessProfileService {
  return {
    async getProfile(userId: string) {
      const profile = await prisma.fitnessProfile.findUnique({
        where: { userId },
      });

      if (!profile) return null;

      return {
        goals: profile.goals,
        activities: profile.activities,
        level: profile.level,
        frequency: profile.frequency,
        injuries: profile.injuries,
      };
    },

    async updateProfile(userId: string, input: FitnessProfileInput) {
      const goals = filterEnum(input.goals, validGoals);
      const activities = filterEnum(input.activities, validActivities);
      const level = input.level && validLevels.includes(input.level) ? input.level : undefined;
      const frequency =
        input.frequency && validFrequencies.includes(input.frequency) ? input.frequency : undefined;
      const injuries = input.injuries;

      if (goals && goals.length > MAX_GOALS) {
        throw new FitnessProfileError(`Sélectionne maximum ${MAX_GOALS} objectifs.`);
      }

      const existing = await prisma.fitnessProfile.findUnique({
        where: { userId },
      });

      const data = {
        ...(goals !== undefined && { goals }),
        ...(activities !== undefined && { activities }),
        ...(level !== undefined && { level }),
        ...(frequency !== undefined && { frequency }),
        ...(injuries !== undefined && { injuries }),
      };

      const profile = existing
        ? await prisma.fitnessProfile.update({ where: { userId }, data })
        : await prisma.fitnessProfile.create({ data: { userId, ...data } });

      return {
        goals: profile.goals,
        activities: profile.activities,
        level: profile.level,
        frequency: profile.frequency,
        injuries: profile.injuries,
      };
    },
  };
}

export class FitnessProfileError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'FitnessProfileError';
  }
}
