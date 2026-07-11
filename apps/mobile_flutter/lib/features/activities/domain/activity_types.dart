import 'package:flutter/material.dart';

/// Mirrors `TYPE_LABELS`/`TYPE_ICONS` in `apps/mobile/src/app/(tabs)/activities.tsx`.
const activityTypeLabels = {
  'FOOTBALL': 'Football', 'PADEL': 'Padel', 'HIKING': 'Randonnée', 'FISHING': 'Pêche',
  'RUNNING': 'Running', 'CYCLING': 'Vélo', 'TENNIS': 'Tennis', 'SWIMMING': 'Natation',
  'BASKETBALL': 'Basketball', 'VOLLEYBALL': 'Volleyball', 'YOGA': 'Yoga', 'BOXING': 'Boxe',
  'CROSSFIT': 'CrossFit', 'DANCE': 'Danse', 'PILATES': 'Pilates', 'MUSCULATION': 'Muscu',
  'TRIATHLON': 'Triathlon', 'OTHER': 'Autre',
};

const activityTypeIcons = {
  'FOOTBALL': Icons.sports_soccer, 'PADEL': Icons.sports_tennis, 'HIKING': Icons.terrain,
  'FISHING': Icons.water, 'RUNNING': Icons.directions_run, 'CYCLING': Icons.directions_bike,
  'TENNIS': Icons.sports_tennis, 'SWIMMING': Icons.pool, 'BASKETBALL': Icons.sports_basketball,
  'VOLLEYBALL': Icons.sports_volleyball, 'YOGA': Icons.self_improvement, 'BOXING': Icons.sports_mma,
  'CROSSFIT': Icons.fitness_center, 'DANCE': Icons.music_note, 'PILATES': Icons.accessibility_new,
  'MUSCULATION': Icons.fitness_center, 'TRIATHLON': Icons.pool, 'OTHER': Icons.sports,
};

const activityVisibilityLabels = {
  'PRIVATE': 'Privé (invités uniquement)',
  'FRIENDS': 'Amis',
  'PUBLIC': 'Public',
};

const participantStatusLabels = {
  'INVITED': 'En attente',
  'ACCEPTED': 'Confirmé',
  'JOINED': 'Rejoint',
  'DECLINED': 'Décliné',
  'REMOVED': 'Retiré',
};
