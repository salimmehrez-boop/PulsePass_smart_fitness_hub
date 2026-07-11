const eventCategoryLabels = {
  'OFFICIAL_COMPETITION': 'Compétition officielle',
  'SOCIAL_LEISURE': 'Loisir social',
};

const eventLevelLabels = {
  'BEGINNER': 'Débutant',
  'INTERMEDIATE': 'Intermédiaire',
  'EXPERT': 'Expert',
};

const registrationStatusLabels = {
  'PENDING_DOCUMENTS': 'Documents en attente',
  'PENDING_PAYMENT': 'Paiement en attente',
  'CONFIRMED': 'Confirmé',
  'WAITLISTED': "Liste d'attente",
  'CANCELLED': 'Annulé',
};

String formatPriceCentimes(num price) {
  if (price == 0) return 'Gratuit';
  return '${(price / 100).toStringAsFixed(0)} MAD';
}
