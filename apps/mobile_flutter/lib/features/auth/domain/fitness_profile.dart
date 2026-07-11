/// Mirrors the fitness enums in `packages/api-client/src/types.ts`.
enum FitnessGoal { weightLoss, muscleGain, endurance, flexibility, wellness }

enum ActivityType {
  yoga,
  padel,
  swimming,
  crossfit,
  running,
  pilates,
  musculation,
  boxing,
  dance,
}

enum FitnessLevel { beginner, intermediate, advanced, athlete }

enum Frequency { daily, threeWeek, twoWeek, weekly, occasional }

extension FitnessGoalWire on FitnessGoal {
  static const _wire = {
    FitnessGoal.weightLoss: 'WEIGHT_LOSS',
    FitnessGoal.muscleGain: 'MUSCLE_GAIN',
    FitnessGoal.endurance: 'ENDURANCE',
    FitnessGoal.flexibility: 'FLEXIBILITY',
    FitnessGoal.wellness: 'WELLNESS',
  };
  String get wire => _wire[this]!;
}

extension ActivityTypeWire on ActivityType {
  static const _wire = {
    ActivityType.yoga: 'YOGA',
    ActivityType.padel: 'PADEL',
    ActivityType.swimming: 'SWIMMING',
    ActivityType.crossfit: 'CROSSFIT',
    ActivityType.running: 'RUNNING',
    ActivityType.pilates: 'PILATES',
    ActivityType.musculation: 'MUSCULATION',
    ActivityType.boxing: 'BOXING',
    ActivityType.dance: 'DANCE',
  };
  String get wire => _wire[this]!;
}

extension FitnessLevelWire on FitnessLevel {
  static const _wire = {
    FitnessLevel.beginner: 'BEGINNER',
    FitnessLevel.intermediate: 'INTERMEDIATE',
    FitnessLevel.advanced: 'ADVANCED',
    FitnessLevel.athlete: 'ATHLETE',
  };
  String get wire => _wire[this]!;
}

extension FrequencyWire on Frequency {
  static const _wire = {
    Frequency.daily: 'DAILY',
    Frequency.threeWeek: 'THREE_WEEK',
    Frequency.twoWeek: 'TWO_WEEK',
    Frequency.weekly: 'WEEKLY',
    Frequency.occasional: 'OCCASIONAL',
  };
  String get wire => _wire[this]!;
}
