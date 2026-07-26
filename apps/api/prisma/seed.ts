import { PrismaClient } from '@prisma/client';
import type {
  ActivityType,
  EquipmentType,
  AmenityType,
  EventCategory,
  EventLevel,
  ActivityType as PrismaActivityType,
} from '@prisma/client';
import { hashPassword } from '../src/lib/passwords.js';
import crypto from 'crypto';
import { readFile } from 'node:fs/promises';

const prisma = new PrismaClient();

const GYM_MARKET_PATH = new URL('./data/gym-market-verified.json', import.meta.url);
const DEMO_GYM_LOCATION_ID = 'PP-GYM-0005';
const DEFAULT_DEMO_SLOT_PRICE_MAD = 35;
const DEMO_GYM_VISIT_PRICE_MAD = 50;
const DEMO_EVENT_CENTER = { latitude: 33.5731, longitude: -7.5898 };

interface GymMarketRecord {
  sourceRow: number;
  locationId: string;
  name: string;
  brand: string | null;
  city: string;
  district: string | null;
  venueType: string | null;
  address: string;
  latitude: number;
  longitude: number;
  googleRating: number | null;
  reviewCount: number | null;
  mapsOpenStatusSnapshot: string | null;
  activities: string[];
  amenities: string[];
  phone: string | null;
  website: string | null;
  legacyPricingNotes: string | null;
  partnerEntryPriceMad: number | null;
  openSlotModel: string | null;
  partnershipPriority: string | null;
  commercialStatus: string | null;
  googleMapsUrl: string | null;
  sourceUrl: string | null;
  sourceType: string | null;
  lastVerified: string | null;
  verificationStatus: string;
  notes: string | null;
}

interface GymMarketSnapshot {
  source: {
    workbook: string;
    sheet: string;
    workbookSha256: string;
    selectionRule: string;
    sourceRecordCount: number;
    selectedRecordCount: number;
    commercialDisclaimer: string;
  };
  records: GymMarketRecord[];
}

async function loadGymMarketSnapshot(): Promise<GymMarketSnapshot> {
  const snapshot = JSON.parse(await readFile(GYM_MARKET_PATH, 'utf8')) as GymMarketSnapshot;

  if (snapshot.records.length !== snapshot.source.selectedRecordCount) {
    throw new Error('Gym market snapshot record count does not match its metadata.');
  }

  const locationIds = new Set(snapshot.records.map(item => item.locationId));
  if (locationIds.size !== snapshot.records.length) {
    throw new Error('Gym market snapshot contains duplicate location IDs.');
  }

  const demoGym = snapshot.records.find(item => item.locationId === DEMO_GYM_LOCATION_ID);
  if (!demoGym) {
    throw new Error(`Demo gym ${DEMO_GYM_LOCATION_ID} is missing from the market snapshot.`);
  }

  return snapshot;
}

function normalizedMarketText(record: GymMarketRecord): string {
  return [record.name, record.brand, record.venueType, ...record.activities, ...record.amenities]
    .filter(Boolean)
    .join(' ')
    .toLowerCase();
}

function activitiesForMarketFacility(record: GymMarketRecord): ActivityType[] {
  const text = normalizedMarketText(record);
  const activities: ActivityType[] = [];
  const add = (activity: ActivityType) => {
    if (!activities.includes(activity)) activities.push(activity);
  };

  if (/gym|fitness|musculation|barbell|body/.test(text)) add('MUSCULATION');
  if (/pool|piscine|swim|aqua/.test(text)) add('SWIMMING');
  if (/boxing|boxe|fight|mma|kickbox|muay|bjj/.test(text)) add('BOXING');
  if (/crossfit|hyrox/.test(text)) add('CROSSFIT');
  if (/yoga/.test(text)) add('YOGA');
  if (/pilates/.test(text)) add('PILATES');
  if (/padel/.test(text)) add('PADEL');
  if (/running|course/.test(text)) add('RUNNING');
  if (/dance|danse/.test(text)) add('DANCE');
  if (/cycling|spinning|vélo|velo/.test(text)) add('CYCLING');
  if (/tennis/.test(text)) add('TENNIS');
  if (/football|soccer/.test(text)) add('FOOTBALL');
  if (/basket/.test(text)) add('BASKETBALL');
  if (/volley/.test(text)) add('VOLLEYBALL');
  if (activities.length === 0) add('MUSCULATION');

  return activities;
}

function equipmentForMarketFacility(activities: ActivityType[]): EquipmentType[] {
  const equipment = new Set<EquipmentType>();
  for (const activity of activities) {
    if (activity === 'MUSCULATION') {
      equipment.add('CARDIO');
      equipment.add('FREE_WEIGHTS');
      equipment.add('MACHINES');
    }
    if (activity === 'SWIMMING') equipment.add('SWIMMING_LANE');
    if (activity === 'BOXING') {
      equipment.add('BOXING');
      equipment.add('MAT_AREA');
    }
    if (activity === 'CROSSFIT') {
      equipment.add('CROSSFIT');
      equipment.add('FREE_WEIGHTS');
    }
    if (['YOGA', 'DANCE'].includes(activity)) equipment.add('MAT_AREA');
    if (activity === 'PILATES') {
      equipment.add('PILATES');
      equipment.add('MAT_AREA');
    }
    if (activity === 'CYCLING') {
      equipment.add('CYCLING');
      equipment.add('CARDIO');
    }
  }
  return Array.from(equipment);
}

function amenitiesForMarketFacility(record: GymMarketRecord): AmenityType[] {
  const text = normalizedMarketText(record);
  const amenities = new Set<AmenityType>();
  const mappings: Array<[RegExp, AmenityType]> = [
    [/pool|piscine/, 'POOL'],
    [/sauna/, 'SAUNA'],
    [/hammam/, 'HAMMAM'],
    [/jacuzzi/, 'JACUZZI'],
    [/spa/, 'SPA'],
    [/shower|douche|vestiaire/, 'SHOWERS'],
    [/locker|casier/, 'LOCKERS'],
    [/parking/, 'PARKING'],
    [/wifi|wi-fi/, 'WIFI'],
    [/bar|juice|café|cafe|snack/, 'BAR'],
    [/restaurant/, 'RESTAURANT'],
    [/shop|boutique/, 'SHOP'],
    [/childcare|garderie/, 'CHILDCARE'],
    [/towel|serviette/, 'TOWEL_SERVICE'],
    [/physio|kiné|kine/, 'PHYSIO'],
  ];
  for (const [pattern, amenity] of mappings) {
    if (pattern.test(text)) amenities.add(amenity);
  }
  return Array.from(amenities);
}

function marketFacilityDescription(record: GymMarketRecord): string {
  const type = record.venueType ?? 'Salle de sport';
  const rating =
    record.googleRating == null
      ? ''
      : ` Note Google Maps : ${record.googleRating.toFixed(1)}/5${record.reviewCount ? ` (${record.reviewCount} avis)` : ''}.`;
  return (
    `${type} à ${record.city} — référence ${record.locationId} issue de la base de marché PulsePass.` +
    rating +
    ' Données de démonstration : partenariat et créneaux à confirmer avant mise en production.'
  );
}

function marketFacilityAddress(record: GymMarketRecord): string {
  return record.address.toLowerCase().includes(record.city.toLowerCase())
    ? record.address
    : `${record.address}, ${record.city}`;
}

function demoSlotPrice(record: GymMarketRecord): number {
  if (record.partnerEntryPriceMad != null) return record.partnerEntryPriceMad;
  if (record.locationId === DEMO_GYM_LOCATION_ID) return 50;
  return DEFAULT_DEMO_SLOT_PRICE_MAD;
}

function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

function setTime(date: Date, hour: number, minute: number): Date {
  const result = new Date(date);
  result.setHours(hour, minute, 0, 0);
  return result;
}

const BADGES = [
  {
    name: 'Premier Pas',
    description: 'Effectue ton premier check-in dans une salle partenaire.',
    creditReward: 10,
    criteria: { type: 'CHECKIN_COUNT', value: 1 },
  },
  {
    name: 'Régulier',
    description: '5 check-ins complétés. La régularité paye !',
    creditReward: 25,
    criteria: { type: 'CHECKIN_COUNT', value: 5 },
  },
  {
    name: 'Athlète Confirmé',
    description: '10 check-ins. Tu es sur la bonne voie.',
    creditReward: 50,
    criteria: { type: 'CHECKIN_COUNT', value: 10 },
  },
  {
    name: 'Elite',
    description: '25 check-ins. Un vrai champion PulsePass.',
    creditReward: 100,
    criteria: { type: 'CHECKIN_COUNT', value: 25 },
  },
  {
    name: 'Explorateur',
    description: 'Essaie 3 activités différentes.',
    creditReward: 30,
    criteria: { type: 'ACTIVITY_VARIETY', value: 3 },
  },
  {
    name: 'Polyvalent',
    description: "Maîtrise 5 types d'activités distincts.",
    creditReward: 60,
    criteria: { type: 'ACTIVITY_VARIETY', value: 5 },
  },
  {
    name: 'Semainier',
    description: '2 semaines consécutives avec au moins une séance chaque semaine.',
    creditReward: 40,
    criteria: { type: 'WEEK_STREAK', value: 2 },
  },
];

async function main() {
  console.log('Start seeding...');

  await prisma.gymPayable.deleteMany();
  await prisma.booking.deleteMany();
  await prisma.timeSlot.deleteMany();
  await prisma.facility.deleteMany();

  await prisma.userBadge.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.badge.createMany({ data: BADGES });
  console.log(`Seeded ${BADGES.length} badges.`);

  const gymPassword = await hashPassword('Gym123');
  const gymUser = await prisma.user.upsert({
    where: { email: 'gym@pulsepass.app' },
    create: {
      email: 'gym@pulsepass.app',
      password: gymPassword,
      firstName: 'Atlas',
      lastName: 'Fitness',
      role: 'PARTNER',
      emailVerified: new Date(),
    },
    update: { password: gymPassword, role: 'PARTNER', isActive: true },
  });

  const catalogPassword = await hashPassword('Catalog123');
  const catalogPartner = await prisma.user.upsert({
    where: { email: 'catalog@pulsepass.internal' },
    create: {
      email: 'catalog@pulsepass.internal',
      password: catalogPassword,
      firstName: 'PulsePass',
      lastName: 'Catalog',
      role: 'PARTNER',
      emailVerified: new Date(),
    },
    update: { password: catalogPassword, role: 'PARTNER', isActive: true },
  });

  const employeePassword = await hashPassword('Employee123');
  const demoUser = await prisma.user.upsert({
    where: { email: 'employee@pulsepass.app' },
    create: {
      email: 'employee@pulsepass.app',
      password: employeePassword,
      firstName: 'Amine',
      lastName: 'Employé',
      role: 'USER',
      emailVerified: new Date(),
      wallet: {
        create: { balance: 400, employerBalance: 250, employeeBalance: 150 },
      },
    },
    update: {
      password: employeePassword,
      role: 'USER',
      isActive: true,
      wallet: {
        upsert: {
          create: { balance: 400, employerBalance: 250, employeeBalance: 150 },
          update: { balance: 400, employerBalance: 250, employeeBalance: 150 },
        },
      },
    },
  });

  const companyPassword = await hashPassword('Company123');
  const companyUser = await prisma.user.upsert({
    where: { email: 'company@pulsepass.app' },
    create: {
      email: 'company@pulsepass.app',
      password: companyPassword,
      firstName: 'Nadia',
      lastName: 'RH Demo',
      role: 'USER',
      emailVerified: new Date(),
    },
    update: { password: companyPassword, role: 'USER', isActive: true },
  });

  const demoOrganization = await prisma.organization.upsert({
    where: { slug: 'pulsepass-demo' },
    create: {
      name: 'Atlas Corporate Demo',
      slug: 'pulsepass-demo',
      status: 'PILOT',
      allowedEmailDomains: ['pulsepass.app'],
      employerContribution: 250,
      employeeContribution: 150,
      monthlyWalletCap: 400,
    },
    update: {
      name: 'Atlas Corporate Demo',
      status: 'PILOT',
      allowedEmailDomains: ['pulsepass.app'],
      employerContribution: 250,
      employeeContribution: 150,
      monthlyWalletCap: 400,
    },
  });

  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: { organizationId: demoOrganization.id, userId: demoUser.id },
    },
    create: {
      organizationId: demoOrganization.id,
      userId: demoUser.id,
      role: 'EMPLOYEE',
      status: 'ACTIVE',
    },
    update: { role: 'EMPLOYEE', status: 'ACTIVE', eligibleUntil: null },
  });
  await prisma.organizationMember.upsert({
    where: {
      organizationId_userId: { organizationId: demoOrganization.id, userId: companyUser.id },
    },
    create: {
      organizationId: demoOrganization.id,
      userId: companyUser.id,
      role: 'ADMIN',
      status: 'ACTIVE',
    },
    update: { role: 'ADMIN', status: 'ACTIVE', eligibleUntil: null },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const gymMarketSnapshot = await loadGymMarketSnapshot();
  let gymFacilityId: string | null = null;
  for (const data of gymMarketSnapshot.records) {
    const isDemoGym = data.locationId === DEMO_GYM_LOCATION_ID;
    const activities = activitiesForMarketFacility(data);
    const equipment = equipmentForMarketFacility(activities);
    const amenities = amenitiesForMarketFacility(data);
    const slotPrice = demoSlotPrice(data);

    const facility = await prisma.facility.create({
      data: {
        partnerId: isDemoGym ? gymUser.id : catalogPartner.id,
        name: data.name,
        description: marketFacilityDescription(data),
        address: marketFacilityAddress(data),
        latitude: data.latitude,
        longitude: data.longitude,
        photos: [],
        equipment,
        amenities,
        partnershipStatus: isDemoGym ? 'PILOT' : 'MARKET_LEAD',
        openingHours: {
          monday: '06:00-23:00',
          tuesday: '06:00-23:00',
          wednesday: '06:00-23:00',
          thursday: '06:00-23:00',
          friday: '06:00-23:00',
          saturday: '08:00-22:00',
          sunday: '08:00-20:00',
        },
      },
    });

    if (isDemoGym) gymFacilityId = facility.id;

    const slots = [];
    for (let day = 0; day < 7; day++) {
      for (const [slotIndex, hour] of [7, 12, 17, 20].entries()) {
        const startAt = setTime(addDays(today, day), hour, 0);
        const endAt = setTime(addDays(today, day), hour + 1, 30);

        slots.push({
          facilityId: facility.id,
          activityType: activities[(day + slotIndex) % activities.length],
          startAt,
          endAt,
          capacity: 12,
          creditCost: slotPrice,
          gymPayoutMad: slotPrice,
          cancellationWindowHours: 24,
        });
      }
    }

    await prisma.timeSlot.createMany({ data: slots });
  }

  console.log(
    `Seeded ${gymMarketSnapshot.records.length} Excel-backed facilities with demo slots ` +
      `from ${gymMarketSnapshot.source.workbook} / ${gymMarketSnapshot.source.sheet}.`
  );

  if (gymFacilityId) {
    const visitSpecs = [
      { daysAgo: 8, status: 'PAID' as const, paid: true },
      { daysAgo: 2, status: 'ELIGIBLE' as const, paid: false },
    ];

    for (const visit of visitSpecs) {
      const startAt = setTime(addDays(today, -visit.daysAgo), 18, 0);
      const endAt = setTime(addDays(today, -visit.daysAgo), 19, 0);
      const slot = await prisma.timeSlot.create({
        data: {
          facilityId: gymFacilityId,
          activityType: 'MUSCULATION',
          startAt,
          endAt,
          capacity: 12,
          currentBookings: 1,
          creditCost: DEMO_GYM_VISIT_PRICE_MAD,
          gymPayoutMad: DEMO_GYM_VISIT_PRICE_MAD,
        },
      });
      const booking = await prisma.booking.create({
        data: {
          userId: demoUser.id,
          slotId: slot.id,
          status: 'CHECKED_IN',
          qrToken: crypto.randomUUID(),
          creditsDeducted: DEMO_GYM_VISIT_PRICE_MAD,
          organizationId: demoOrganization.id,
          employerCreditsDeducted: 30,
          employeeCreditsDeducted: 20,
          gymPayoutMad: DEMO_GYM_VISIT_PRICE_MAD,
          netGymPayableMad: DEMO_GYM_VISIT_PRICE_MAD,
          checkedInAt: new Date(startAt.getTime() + 10 * 60 * 1000),
        },
      });
      await prisma.gymPayable.create({
        data: {
          bookingId: booking.id,
          partnerId: gymUser.id,
          facilityId: gymFacilityId,
          grossAmountMad: DEMO_GYM_VISIT_PRICE_MAD,
          commissionMad: 0,
          netAmountMad: DEMO_GYM_VISIT_PRICE_MAD,
          status: visit.status,
          eligibleAt: endAt,
          paidAt: visit.paid ? new Date(endAt.getTime() + 24 * 60 * 60 * 1000) : null,
        },
      });
    }
  }

  // Create a demo booking for the demo user
  const futureSlot = await prisma.timeSlot.findFirst({
    where: {
      startAt: { gt: new Date() },
    },
    orderBy: { startAt: 'asc' },
  });

  if (futureSlot) {
    const existingBooking = await prisma.booking.findFirst({
      where: {
        userId: demoUser.id,
        slotId: futureSlot.id,
      },
    });

    if (existingBooking) {
      await prisma.booking.update({
        where: { id: existingBooking.id },
        data: {
          status: 'CONFIRMED',
          qrToken: crypto.randomUUID(),
          creditsDeducted: futureSlot.creditCost,
        },
      });
    } else {
      await prisma.booking.create({
        data: {
          userId: demoUser.id,
          slotId: futureSlot.id,
          status: 'CONFIRMED',
          qrToken: crypto.randomUUID(),
          creditsDeducted: futureSlot.creditCost,
        },
      });
    }

    console.log('Seeded 1 demo booking.');
  }

  await seedEvents(gymUser.id);
}

const EVENTS: {
  title: string;
  description: string;
  category: EventCategory;
  level: EventLevel;
  activityType: PrismaActivityType;
  address: string;
  capacity: number;
  price: number;
  requiresMedical: boolean;
  daysFromNow: number;
  durationHours: number;
}[] = [
  {
    title: 'Nocturnal City Run — Casablanca Centre',
    description:
      "Courez Casablanca de nuit dans une ambiance électrique. 10 km chronométrés à travers les plus beaux monuments de la capitale. Départ place de la République à 21h, arrivée place de la Bastille. Dossard, t-shirt officiel et ravitaillement inclus dans les frais d'inscription.",
    category: 'OFFICIAL_COMPETITION',
    level: 'INTERMEDIATE',
    activityType: 'RUNNING',
    address: 'Place de la République, 75011 Casablanca',
    capacity: 500,
    price: 4500,
    requiresMedical: true,
    daysFromNow: 14,
    durationHours: 3,
  },
  {
    title: "Ligue Amateur Padel — Tournoi d'Automne",
    description:
      "Rejoignez l'élite régionale pour le tournoi phare de la saison. 64 équipes sur 3 jours de compétition intense. Phase de poules vendredi-samedi, tableau final à élimination directe dimanche. Dotation totale : 2 500€. Format double hommes / mixte.",
    category: 'OFFICIAL_COMPETITION',
    level: 'INTERMEDIATE',
    activityType: 'PADEL',
    address: 'Padel Arena Casablanca, 75015 Casablanca',
    capacity: 128,
    price: 4500,
    requiresMedical: false,
    daysFromNow: 21,
    durationHours: 72,
  },
  {
    title: 'Misty Peak Expedition — Randonnée Collective',
    description:
      'Sortie sociale en groupe dans la forêt de Fontainebleau. 18 km de sentiers balisés, dénivelé positif 450m. Accessible aux débutants motivés. Guide expérimenté inclus, point de ravitaillement au km 9. Transport organisé depuis Casablanca Gare de Lyon.',
    category: 'SOCIAL_LEISURE',
    level: 'BEGINNER',
    activityType: 'HIKING',
    address: 'Forêt de Fontainebleau, 77300 Fontainebleau',
    capacity: 40,
    price: 0,
    requiresMedical: false,
    daysFromNow: 7,
    durationHours: 8,
  },
  {
    title: 'CrossFit Open Box — Compétition Inter-Salles',
    description:
      "Défi inter-salles CrossFit ouvert à tous les athlètes de la région parisienne. 5 WODs sur la journée, scoring live sur tableau d'affichage. Catégories Rx et Scaled. Ambiance compétitive mais bienveillante. Café et nutrition sportive offerts.",
    category: 'OFFICIAL_COMPETITION',
    level: 'EXPERT',
    activityType: 'CROSSFIT',
    address: 'CrossFit Le Marais, 28 Rue de Bretagne, 75003 Casablanca',
    capacity: 80,
    price: 2000,
    requiresMedical: true,
    daysFromNow: 30,
    durationHours: 10,
  },
  {
    title: 'Yoga au Lever du Soleil — Buttes-Chaumont',
    description:
      'Séance collective de yoga Hatha en plein air au bord du lac des Buttes-Chaumont. Idéal pour démarrer la semaine avec sérénité. Tapis fournis. Café et thé offerts à la fin. Inscription requise pour limiter le groupe à 30 personnes.',
    category: 'SOCIAL_LEISURE',
    level: 'BEGINNER',
    activityType: 'YOGA',
    address: 'Parc des Buttes-Chaumont, 75019 Casablanca',
    capacity: 30,
    price: 0,
    requiresMedical: false,
    daysFromNow: 3,
    durationHours: 2,
  },
];

async function seedEvents(organizerId: string) {
  await prisma.eventRegistration.deleteMany();
  await prisma.eventWallPost.deleteMany();
  await prisma.carpoolOffer.deleteMany();
  await prisma.event.deleteMany();

  const now = new Date();

  for (const data of EVENTS) {
    const startAt = new Date(now.getTime() + data.daysFromNow * 24 * 60 * 60 * 1000);
    startAt.setHours(9, 0, 0, 0);
    const endAt = new Date(startAt.getTime() + data.durationHours * 60 * 60 * 1000);

    await prisma.event.create({
      data: {
        organizerId,
        title: data.title,
        description: data.description,
        category: data.category,
        level: data.level,
        activityType: data.activityType,
        startAt,
        endAt,
        address: data.address,
        latitude: DEMO_EVENT_CENTER.latitude + (Math.random() - 0.5) * 0.1,
        longitude: DEMO_EVENT_CENTER.longitude + (Math.random() - 0.5) * 0.1,
        capacity: data.capacity,
        price: data.price,
        requiresMedical: data.requiresMedical,
        status: 'PUBLISHED',
      },
    });
  }

  console.log(`Seeded ${EVENTS.length} events.`);
}

main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
