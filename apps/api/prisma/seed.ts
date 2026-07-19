import { PrismaClient } from '@prisma/client';
import type { ActivityType } from '@prisma/client';
import { hashPassword } from '../src/lib/passwords.js';
import crypto from 'crypto';

const prisma = new PrismaClient();

const CASA_CENTER = { lat: 33.5731, lng: -7.5898 };

function randomOffset(maxKm: number): { lat: number; lng: number } {
  const kmPerDegreeLat = 111;
  const kmPerDegreeLng = 111 * Math.cos((CASA_CENTER.lat * Math.PI) / 180);

  const offsetLat = (Math.random() * 2 - 1) * (maxKm / kmPerDegreeLat);
  const offsetLng = (Math.random() * 2 - 1) * (maxKm / kmPerDegreeLng);

  return {
    lat: CASA_CENTER.lat + offsetLat,
    lng: CASA_CENTER.lng + offsetLng,
  };
}

import type {
  EquipmentType,
  AmenityType,
  EventCategory,
  EventLevel,
  ActivityType as PrismaActivityType,
} from '@prisma/client';

const FACILITIES: {
  name: string;
  description: string;
  address: string;
  equipment: EquipmentType[];
  amenities: AmenityType[];
  superficie: number;
  basePrice: number;
}[] = [
  {
    name: 'Iron Pulse Casablanca',
    description: 'Salle premium de musculation et CrossFit au cœur de Casablanca.',
    address: '12 Rue Mohammed V, Casablanca',
    equipment: ['FREE_WEIGHTS', 'MACHINES', 'CROSSFIT'],
    amenities: ['SHOWERS', 'LOCKERS'],
    superficie: 800,
    basePrice: 300,
  },
  {
    name: 'Zen Studio Montmartre',
    description: 'Studio dédié au yoga, pilates et au bien-être.',
    address: '45 Rue Allal Ben Abdellah, Casablanca',
    equipment: ['MAT_AREA', 'PILATES'],
    amenities: ['SAUNA', 'SHOWERS', 'TOWEL_SERVICE'],
    superficie: 350,
    basePrice: 250,
  },
  {
    name: 'Aqua Dome Bastille',
    description: 'Centre aquatique avec piscine olympique et cours de natation.',
    address: '8 Boulevard Zerktouni, Casablanca',
    equipment: ['SWIMMING_LANE', 'CARDIO'],
    amenities: ['POOL', 'SHOWERS', 'LOCKERS', 'PARKING'],
    superficie: 2500,
    basePrice: 350,
  },
  {
    name: 'Padel Club XV',
    description: '4 terrains de padel couverts dans le 15ème arrondissement.',
    address: "102 Boulevard d'Anfa, Casablanca",
    equipment: ['MAT_AREA'],
    amenities: ['SHOP', 'BAR', 'PARKING', 'SHOWERS'],
    superficie: 1200,
    basePrice: 400,
  },
  {
    name: 'Run Base Nation',
    description: 'Espace running et boxe pour les sportifs exigeants.',
    address: '2 Place Mohammed V, Casablanca',
    equipment: ['BOXING', 'CARDIO'],
    amenities: ['SHOWERS', 'LOCKERS'],
    superficie: 600,
    basePrice: 280,
  },
  {
    name: 'Dance Factory République',
    description: 'Studio de danse moderne, hip-hop et contemporain.',
    address: '15 Boulevard Voltaire, 75011 Casablanca',
    equipment: ['MAT_AREA'],
    amenities: ['SHOWERS'],
    superficie: 400,
    basePrice: 260,
  },
  {
    name: 'CrossFit Le Marais',
    description: 'Box CrossFit avec coaching personnalisé et communauté active.',
    address: '28 Rue de Bretagne, 75003 Casablanca',
    equipment: ['CROSSFIT', 'FREE_WEIGHTS'],
    amenities: ['SHOWERS', 'LOCKERS'],
    superficie: 700,
    basePrice: 320,
  },
  {
    name: 'Oasis Piscine Saint-Germain',
    description: 'Piscine chauffée et cours aquagym dans le 6ème.',
    address: '6 Rue de Seine, 75006 Casablanca',
    equipment: ['SWIMMING_LANE'],
    amenities: ['POOL', 'JACUZZI', 'SAUNA', 'SHOWERS'],
    superficie: 1800,
    basePrice: 380,
  },
  {
    name: 'Sunset Yoga Buttes-Chaumont',
    description: 'Cours de yoga en plein air et en studio près du parc.',
    address: '1 Rue Botzaris, 75019 Casablanca',
    equipment: ['MAT_AREA'],
    amenities: ['SHOWERS', 'BAR'],
    superficie: 300,
    basePrice: 220,
  },
  {
    name: 'Elite Boxing Defense',
    description: 'Salle de boxe française et anglaise avec coachs diplômés.',
    address: '33 Avenue de Clichy, 75017 Casablanca',
    equipment: ['BOXING', 'MAT_AREA'],
    amenities: ['SHOWERS', 'LOCKERS'],
    superficie: 550,
    basePrice: 290,
  },
  {
    name: 'Muscle District Bercy',
    description: 'Grande salle de musculation ouverte 24/7.',
    address: '51 Rue de Bercy, 75012 Casablanca',
    equipment: ['MACHINES', 'FREE_WEIGHTS', 'CARDIO'],
    amenities: ['SAUNA', 'LOCKERS', 'PARKING'],
    superficie: 1500,
    basePrice: 270,
  },
  {
    name: 'Nirvana Pilates Etoile',
    description: 'Studio haut de gamme de Pilates reformer.',
    address: '10 Avenue de Wagram, 75008 Casablanca',
    equipment: ['PILATES', 'MAT_AREA'],
    amenities: ['SHOWERS', 'LOCKERS', 'TOWEL_SERVICE'],
    superficie: 280,
    basePrice: 340,
  },
  {
    name: 'Terre de Padel Neuilly',
    description: 'Terrains de padel en extérieur et en intérieur.',
    address: '25 Avenue Charles de Gaulle, 92200 Neuilly-sur-Seine',
    equipment: ['MAT_AREA'],
    amenities: ['SHOP', 'BAR', 'PARKING', 'SHOWERS'],
    superficie: 1600,
    basePrice: 420,
  },
  {
    name: 'Vitalité Aquatique Passy',
    description: 'Centre aquatique familial avec cours pour tous niveaux.',
    address: '78 Rue de Passy, 75016 Casablanca',
    equipment: ['SWIMMING_LANE'],
    amenities: ['POOL', 'SHOWERS', 'LOCKERS', 'PARKING', 'CHILDCARE'],
    superficie: 3000,
    basePrice: 360,
  },
  {
    name: 'Momentum Fitness Belleville',
    description: 'Salle de fitness et cours collectifs dans une ambiance urbaine.',
    address: '5 Rue de Belleville, 75020 Casablanca',
    equipment: ['MACHINES', 'CARDIO', 'MAT_AREA'],
    amenities: ['SHOWERS', 'LOCKERS', 'WIFI'],
    superficie: 900,
    basePrice: 240,
  },
  {
    name: 'Harmonie Yoga Luxembourg',
    description: 'Cours de yoga et méditation près du jardin du Luxembourg.',
    address: '21 Rue Vavin, 75006 Casablanca',
    equipment: ['MAT_AREA'],
    amenities: ['SHOWERS', 'BAR', 'TOWEL_SERVICE'],
    superficie: 250,
    basePrice: 300,
  },
  {
    name: 'Strike CrossFit Gobelins',
    description: 'Box CrossFit avec séances en petits groupes.',
    address: '60 Avenue des Gobelins, 75013 Casablanca',
    equipment: ['CROSSFIT', 'FREE_WEIGHTS'],
    amenities: ['SHOWERS'],
    superficie: 650,
    basePrice: 310,
  },
  {
    name: 'Pulse Dance Canal',
    description: 'Studio de danse au bord du canal Saint-Martin.',
    address: '40 Quai de Jemmapes, 75010 Casablanca',
    equipment: ['MAT_AREA'],
    amenities: ['SHOWERS', 'BAR'],
    superficie: 320,
    basePrice: 250,
  },
  {
    name: 'Iron Will Boxing Oberkampf',
    description: 'Boxe, kickboxing et MMA dans une ambiance underground.',
    address: '12 Rue Saint-Maur, 75011 Casablanca',
    equipment: ['BOXING', 'MAT_AREA', 'FREE_WEIGHTS'],
    amenities: ['SHOWERS', 'LOCKERS'],
    superficie: 480,
    basePrice: 300,
  },
  {
    name: 'Respire Padel La Défense',
    description: 'Complexe de padel moderne aux pieds des tours.',
    address: '5 Le Parvis, 92000 La Défense',
    equipment: ['MAT_AREA', 'CARDIO'],
    amenities: ['PARKING', 'RESTAURANT', 'SHOP', 'SHOWERS', 'HAMMAM'],
    superficie: 2200,
    basePrice: 450,
  },
];

function activityForFacility(index: number): ActivityType {
  const activities: ActivityType[] = [
    'MUSCULATION',
    'YOGA',
    'SWIMMING',
    'PADEL',
    'RUNNING',
    'DANCE',
    'CROSSFIT',
    'SWIMMING',
    'YOGA',
    'BOXING',
    'MUSCULATION',
    'PILATES',
    'PADEL',
    'SWIMMING',
    'MUSCULATION',
    'YOGA',
    'CROSSFIT',
    'DANCE',
    'BOXING',
    'PADEL',
  ];
  return activities[index % activities.length];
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

  for (let i = 0; i < FACILITIES.length; i++) {
    const data = FACILITIES[i];
    const coords = randomOffset(8);
    const activity = activityForFacility(i);

    const facility = await prisma.facility.create({
      data: {
        partnerId: gymUser.id,
        name: data.name,
        description: data.description,
        address: data.address,
        latitude: coords.lat,
        longitude: coords.lng,
        photos: [`https://picsum.photos/seed/${encodeURIComponent(data.name)}/400/300`],
        equipment: data.equipment,
        amenities: data.amenities,
        superficie: data.superficie,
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

    const slots = [];
    for (let day = 0; day < 7; day++) {
      for (let hour = 7; hour < 22; hour += 2) {
        const startAt = setTime(addDays(today, day), hour, 0);
        const endAt = setTime(addDays(today, day), hour + 1, 30);
        const capacity = 6 + Math.floor(Math.random() * 14);
        const creditCost = Math.round(data.basePrice / 100 + Math.floor(Math.random() * 3));

        slots.push({
          facilityId: facility.id,
          activityType: activity,
          startAt,
          endAt,
          capacity,
          creditCost,
        });
      }
    }

    await prisma.timeSlot.createMany({ data: slots });
  }

  console.log(`Seeded ${FACILITIES.length} facilities with slots.`);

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
        latitude: CASA_CENTER.lat + (Math.random() - 0.5) * 0.1,
        longitude: CASA_CENTER.lng + (Math.random() - 0.5) * 0.1,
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
