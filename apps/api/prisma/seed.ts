import { PrismaClient, ActivityType } from '@prisma/client';
import { hashPassword } from '../src/lib/passwords.js';
import crypto from 'crypto';

const prisma = new PrismaClient();

const ACTIVITIES: ActivityType[] = [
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

const PARIS_CENTER = { lat: 48.8566, lng: 2.3522 };

function randomOffset(maxKm: number): { lat: number; lng: number } {
  const kmPerDegreeLat = 111;
  const kmPerDegreeLng = 111 * Math.cos((PARIS_CENTER.lat * Math.PI) / 180);

  const offsetLat = (Math.random() * 2 - 1) * (maxKm / kmPerDegreeLat);
  const offsetLng = (Math.random() * 2 - 1) * (maxKm / kmPerDegreeLng);

  return {
    lat: PARIS_CENTER.lat + offsetLat,
    lng: PARIS_CENTER.lng + offsetLng,
  };
}

const FACILITIES = [
  {
    name: 'Iron Pulse Paris',
    description: 'Salle premium de musculation et CrossFit au cœur de Paris.',
    address: '12 Rue de la Paix, 75002 Paris',
    amenities: ['Poids libres', 'Machines', 'Douches', 'Casiers'],
    basePrice: 300,
  },
  {
    name: 'Zen Studio Montmartre',
    description: 'Studio dédié au yoga, pilates et au bien-être.',
    address: '45 Rue Lepic, 75018 Paris',
    amenities: ['Tapis', 'Bol tibétain', 'Sauna', 'Thé'],
    basePrice: 250,
  },
  {
    name: 'Aqua Dome Bastille',
    description: 'Centre aquatique avec piscine olympique et cours de natation.',
    address: '8 Boulevard Bourdon, 75004 Paris',
    amenities: ['Piscine', 'Bassin', 'Vestiaires', 'Parking'],
    basePrice: 350,
  },
  {
    name: 'Padel Club XV',
    description: '4 terrains de padel couverts dans le 15ème arrondissement.',
    address: '102 Rue de la Convention, 75015 Paris',
    amenities: ['Terrains couverts', 'Boutique', 'Snack', 'Parking'],
    basePrice: 400,
  },
  {
    name: 'Run Base Nation',
    description: 'Espace running et boxe pour les sportifs exigeants.',
    address: '2 Place de la Nation, 75011 Paris',
    amenities: ['Ring', 'Tapis de course', 'Douches', 'Casiers'],
    basePrice: 280,
  },
  {
    name: 'Dance Factory République',
    description: 'Studio de danse moderne, hip-hop et contemporain.',
    address: '15 Boulevard Voltaire, 75011 Paris',
    amenities: ['Miroirs', 'Barres', 'Son pro', 'Vestiaires'],
    basePrice: 260,
  },
  {
    name: 'CrossFit Le Marais',
    description: 'Box CrossFit avec coaching personnalisé et communauté active.',
    address: '28 Rue de Bretagne, 75003 Paris',
    amenities: ['Rack', 'Rameurs', 'Kettlebells', 'Douches'],
    basePrice: 320,
  },
  {
    name: 'Oasis Piscine Saint-Germain',
    description: 'Piscine chauffée et cours aquagym dans le 6ème.',
    address: '6 Rue de Seine, 75006 Paris',
    amenities: ['Piscine', 'Bain bouillonnant', 'Vestiaires', 'Sauna'],
    basePrice: 380,
  },
  {
    name: 'Sunset Yoga Buttes-Chaumont',
    description: 'Cours de yoga en plein air et en studio près du parc.',
    address: '1 Rue Botzaris, 75019 Paris',
    amenities: ['Tapis', 'Parc', 'Thé', 'Vestiaires'],
    basePrice: 220,
  },
  {
    name: 'Elite Boxing Defense',
    description: 'Salle de boxe française et anglaise avec coachs diplômés.',
    address: '33 Avenue de Clichy, 75017 Paris',
    amenities: ['Ring', 'Sacs', 'Douches', 'Casiers'],
    basePrice: 290,
  },
  {
    name: 'Muscle District Bercy',
    description: 'Grande salle de musculation ouverte 24/7.',
    address: '51 Rue de Bercy, 75012 Paris',
    amenities: ['Machines', 'Poids libres', 'Sauna', 'Parking'],
    basePrice: 270,
  },
  {
    name: 'Nirvana Pilates Etoile',
    description: 'Studio haut de gamme de Pilates reformer.',
    address: '10 Avenue de Wagram, 75008 Paris',
    amenities: ['Reformers', 'Petit matériel', 'Douches', 'Casiers'],
    basePrice: 340,
  },
  {
    name: 'Terre de Padel Neuilly',
    description: 'Terrains de padel en extérieur et en intérieur.',
    address: '25 Avenue Charles de Gaulle, 92200 Neuilly-sur-Seine',
    amenities: ['Terrains', 'Boutique', 'Parking', 'Snack'],
    basePrice: 420,
  },
  {
    name: 'Vitalité Aquatique Passy',
    description: 'Centre aquatique familial avec cours pour tous niveaux.',
    address: '78 Rue de Passy, 75016 Paris',
    amenities: ['Piscine', 'Toboggans', 'Vestiaires', 'Parking'],
    basePrice: 360,
  },
  {
    name: 'Momentum Fitness Belleville',
    description: 'Salle de fitness et cours collectifs dans une ambiance urbaine.',
    address: '5 Rue de Belleville, 75020 Paris',
    amenities: ['Machines', 'Espace cours', 'Douches', 'Casiers'],
    basePrice: 240,
  },
  {
    name: 'Harmonie Yoga Luxembourg',
    description: 'Cours de yoga et méditation près du jardin du Luxembourg.',
    address: '21 Rue Vavin, 75006 Paris',
    amenities: ['Tapis', 'Coussins', 'Thé', 'Vestiaires'],
    basePrice: 300,
  },
  {
    name: 'Strike CrossFit Gobelins',
    description: 'Box CrossFit avec séances en petits groupes.',
    address: '60 Avenue des Gobelins, 75013 Paris',
    amenities: ['Rack', 'Haltères', 'Rope', 'Douches'],
    basePrice: 310,
  },
  {
    name: 'Pulse Dance Canal',
    description: 'Studio de danse au bord du canal Saint-Martin.',
    address: '40 Quai de Jemmapes, 75010 Paris',
    amenities: ['Miroirs', 'Son', 'Vestiaires', 'Bar'],
    basePrice: 250,
  },
  {
    name: 'Iron Will Boxing Oberkampf',
    description: 'Boxe, kickboxing et MMA dans une ambiance underground.',
    address: '12 Rue Saint-Maur, 75011 Paris',
    amenities: ['Ring', 'Sacs', 'Tapis', 'Douches'],
    basePrice: 300,
  },
  {
    name: 'Respire Padel La Défense',
    description: 'Complexe de padel moderne aux pieds des tours.',
    address: '5 Le Parvis, 92000 La Défense',
    amenities: ['Terrains', 'Parking', 'Restaurant', 'Boutique'],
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

  const partnerPassword = await hashPassword('partner123');
  const partner = await prisma.user.upsert({
    where: { email: 'partner@pulsepass.app' },
    create: {
      email: 'partner@pulsepass.app',
      password: partnerPassword,
      firstName: 'Partner',
      lastName: 'Demo',
      role: 'PARTNER',
      emailVerified: new Date(),
    },
    update: { password: partnerPassword },
  });

  const userPassword = await hashPassword('user123');
  const demoUser = await prisma.user.upsert({
    where: { email: 'user@pulsepass.app' },
    create: {
      email: 'user@pulsepass.app',
      password: userPassword,
      firstName: 'Demo',
      lastName: 'User',
      role: 'USER',
      emailVerified: new Date(),
      wallet: {
        create: { balance: 100 },
      },
    },
    update: {
      password: userPassword,
      wallet: {
        upsert: {
          create: { balance: 100 },
          update: { balance: 100 },
        },
      },
    },
  });

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  for (let i = 0; i < FACILITIES.length; i++) {
    const data = FACILITIES[i];
    const coords = randomOffset(8);
    const activity = activityForFacility(i);

    const facility = await prisma.facility.create({
      data: {
        partnerId: partner.id,
        name: data.name,
        description: data.description,
        address: data.address,
        latitude: coords.lat,
        longitude: coords.lng,
        photos: [`https://picsum.photos/seed/${encodeURIComponent(data.name)}/400/300`],
        amenities: data.amenities,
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
}

main()
  .catch(error => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
