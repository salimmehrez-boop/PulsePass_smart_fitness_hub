import { View, Text, StyleSheet, ScrollView, TouchableOpacity } from 'react-native';
import { useRouter } from 'expo-router';
import { MaterialIcons } from '@expo/vector-icons';
import { AppHeader } from '../../components/AppHeader';
import { useAuthStore } from '../../stores/auth';
import { logout, getWallet, getBookings, getBadges } from '../../lib/auth';
import { useWalletStore } from '../../stores/wallet';
import { useEffect, useState } from 'react';
import type { Booking, Badge } from '../../lib/auth';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';
const ERROR = '#ffb4ab';

const ACTIVITY_LABELS: Record<string, string> = {
  YOGA: 'Yoga',
  PADEL: 'Padel',
  SWIMMING: 'Natation',
  CROSSFIT: 'CrossFit',
  RUNNING: 'Running',
  PILATES: 'Pilates',
  MUSCULATION: 'Musculation',
  BOXING: 'Boxe',
  DANCE: 'Danse',
};

const ACTIVITY_ICONS: Record<string, string> = {
  YOGA: 'self-improvement',
  PADEL: 'sports-tennis',
  SWIMMING: 'pool',
  CROSSFIT: 'fitness-center',
  RUNNING: 'directions-run',
  PILATES: 'accessibility-new',
  MUSCULATION: 'fitness-center',
  BOXING: 'sports-mma',
  DANCE: 'music-note',
};

function formatShortDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function memberSince(createdAt?: string | null): string {
  if (!createdAt) return '';
  const d = new Date(createdAt);
  return `Membre depuis ${d.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' })}`;
}

export default function ProfileScreen() {
  const router = useRouter();
  const { user, logout: logoutStore } = useAuthStore();
  const { balance, setBalance } = useWalletStore();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);

  useEffect(() => {
    Promise.all([
      getWallet().then(w => setBalance(w.balance)).catch(() => {}),
      getBookings().then(setBookings).catch(() => {}),
      getBadges().then(setBadges).catch(() => {}),
    ]);
  }, [setBalance]);

  async function handleLogout() {
    await logout();
    logoutStore();
    router.replace('/(auth)/login');
  }

  const firstName = user?.firstName ?? '';
  const lastName = user?.lastName ?? '';
  const fullName = [firstName, lastName].filter(Boolean).join(' ') || user?.email?.split('@')[0] || 'Sportif';
  const initials = ([firstName.charAt(0), lastName.charAt(0)].filter(Boolean).join('') || '?').toUpperCase();
  const earnedBadges = badges.filter(b => b.earned);
  const checkedIn = bookings.filter(b => b.status === 'CHECKED_IN');
  const recentActivity = [...checkedIn]
    .sort((a, b) => new Date(b.slot.startAt).getTime() - new Date(a.slot.startAt).getTime())
    .slice(0, 4);
  const totalWorkouts = checkedIn.length;
  const activeMinutes = totalWorkouts * 55;
  const calories = totalWorkouts * 420;

  return (
    <View style={styles.screen}>
      <AppHeader title="PulsePass" rightIcon="notifications-none" />
      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>

        {/* Profile header */}
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
          <View style={styles.eliteBadge}>
            <MaterialIcons name="star" size={10} color={LIME} />
            <Text style={styles.eliteBadgeText}>ELITE</Text>
          </View>
          <Text style={styles.profileName}>{fullName}</Text>
          <View style={styles.profileMeta}>
            <View style={styles.metaItem}>
              <MaterialIcons name="email" size={12} color={ON_VARIANT} />
              <Text style={styles.metaText}>{user?.email ?? ''}</Text>
            </View>
            {(user as any)?.createdAt && (
              <View style={styles.metaItem}>
                <MaterialIcons name="calendar-today" size={12} color={ON_VARIANT} />
                <Text style={styles.metaText}>{memberSince((user as any).createdAt)}</Text>
              </View>
            )}
          </View>
          <View style={styles.profileActions}>
            <TouchableOpacity style={styles.editBtn} onPress={() => router.push('/edit-profile')}>
              <Text style={styles.editBtnText}>MODIFIER</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.shareBtn}>
              <MaterialIcons name="share" size={18} color={ON_SURFACE} />
            </TouchableOpacity>
          </View>
        </View>

        {/* Fitness Statistics */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.sectionTitle}>STATISTIQUES FITNESS</Text>
            <Text style={styles.sectionPeriod}>30 derniers jours</Text>
          </View>

          {[
            { icon: 'fitness-center', label: 'Total séances', value: totalWorkouts.toString(), unit: '' },
            { icon: 'local-fire-department', label: 'Calories brûlées', value: calories.toLocaleString('fr-FR'), unit: 'KCAL' },
            { icon: 'timer', label: 'Minutes actives', value: activeMinutes.toLocaleString('fr-FR'), unit: 'MINS' },
          ].map(stat => (
            <View key={stat.label} style={styles.statCard}>
              <View style={styles.statIconWrap}>
                <MaterialIcons name={stat.icon as any} size={20} color={LIME} />
              </View>
              <Text style={styles.statLabel}>{stat.label}</Text>
              <View style={styles.statValueRow}>
                <Text style={styles.statValue}>{stat.value}</Text>
                {stat.unit ? <Text style={styles.statUnit}>{stat.unit}</Text> : null}
              </View>
              <View style={styles.miniBarRow}>
                {[0.3, 0.5, 0.4, 0.7, 0.6, 0.8, 1.0].map((h, i) => (
                  <View key={i} style={[styles.miniBar, { height: h * 32, opacity: i === 6 ? 1 : 0.35 + h * 0.3 }]} />
                ))}
              </View>
            </View>
          ))}
        </View>

        {/* Credit balance */}
        <View style={styles.creditRow}>
          <View style={styles.creditIcon}><MaterialIcons name="bolt" size={22} color={LIME} /></View>
          <View style={styles.creditInfo}>
            <Text style={styles.creditLabel}>Solde Actuel</Text>
            <Text style={styles.creditValue}>{balance} Crédits</Text>
          </View>
          <TouchableOpacity style={styles.rechargeBtn} onPress={() => router.push('/purchase-credits')}>
            <Text style={styles.rechargeBtnText}>Recharger</Text>
          </TouchableOpacity>
        </View>

        {/* Achievements & Badges */}
        {earnedBadges.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>RÉALISATIONS & BADGES</Text>
            </View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.hScroll}>
              {earnedBadges.map(badge => (
                <View key={badge.id} style={styles.badgeCard}>
                  <View style={styles.badgeIcon}>
                    <MaterialIcons name="military-tech" size={26} color="#ffa500" />
                  </View>
                  <Text style={styles.badgeName}>{badge.name}</Text>
                  <Text style={styles.badgeDesc} numberOfLines={2}>{badge.description}</Text>
                </View>
              ))}
            </ScrollView>
          </View>
        )}

        {/* Recent Activity */}
        {recentActivity.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionAccent} />
              <Text style={styles.sectionTitle}>ACTIVITÉ RÉCENTE</Text>
              <TouchableOpacity onPress={() => router.push('/my-bookings')}>
                <Text style={styles.viewAll}>VOIR HISTORIQUE</Text>
              </TouchableOpacity>
            </View>
            {recentActivity.map(b => (
              <View key={b.id} style={styles.activityItem}>
                <View style={styles.activityIcon}>
                  <MaterialIcons
                    name={(ACTIVITY_ICONS[b.slot.activityType] ?? 'directions-run') as any}
                    size={20}
                    color={LIME}
                  />
                </View>
                <View style={styles.activityInfo}>
                  <Text style={styles.activityType}>
                    {ACTIVITY_LABELS[b.slot.activityType] ?? b.slot.activityType}
                  </Text>
                  <View style={styles.activityFacilityRow}>
                    <MaterialIcons name="place" size={12} color={ON_VARIANT} />
                    <Text style={styles.activityFacility}>{b.slot.facility.name}</Text>
                  </View>
                  <View style={styles.activityMeta}>
                    <Text style={styles.activityMetaText}>Durée: 60 Mins</Text>
                    <Text style={styles.activityMetaText}>Date: {formatShortDate(b.slot.startAt)}</Text>
                  </View>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Settings */}
        <View style={styles.settingsSection}>
          {([
            { label: 'Profil fitness', icon: 'fitness-center', route: '/edit-fitness' },
            { label: 'Appareils connectés', icon: 'watch', route: '/wearables' },
            { label: 'Mes messages', icon: 'message', route: '/messages' },
            { label: 'Historique wallet', icon: 'account-balance-wallet', route: '/wallet-history' },
            { label: 'Mes réservations', icon: 'event-note', route: '/my-bookings' },
            { label: 'Mes billets événements', icon: 'confirmation-number', route: '/my-tickets' },
            ...(user?.role === 'PARTNER' || user?.role === 'ADMIN'
              ? [{ label: 'Espace partenaire', icon: 'business', route: '/partner/dashboard' }]
              : []),
          ] as const).map((item, i, arr) => (
            <TouchableOpacity
              key={item.route}
              style={[styles.settingsItem, i === arr.length - 1 && styles.settingsItemLast]}
              onPress={() => router.push(item.route as never)}
            >
              <MaterialIcons name={item.icon as any} size={20} color={ON_VARIANT} />
              <Text style={styles.settingsLabel}>{item.label}</Text>
              <MaterialIcons name="chevron-right" size={20} color={ON_VARIANT} />
            </TouchableOpacity>
          ))}
        </View>

        <TouchableOpacity style={styles.logoutBtn} onPress={handleLogout}>
          <MaterialIcons name="logout" size={18} color={ERROR} />
          <Text style={styles.logoutText}>Se déconnecter</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: BG },
  scroll: { flex: 1 },
  content: { paddingBottom: 80, gap: 20 },

  profileHeader: {
    alignItems: 'center',
    paddingTop: 24,
    paddingHorizontal: 20,
    gap: 8,
  },
  avatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    backgroundColor: '#1b2b3f',
    borderWidth: 3,
    borderColor: LIME,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontFamily: 'Montserrat',
    fontSize: 32,
    fontWeight: '800',
    color: LIME,
  },
  eliteBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: '#1a2400',
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
    borderColor: LIME,
    alignSelf: 'flex-end',
    marginTop: -20,
    marginRight: -60,
  },
  eliteBadgeText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '700',
    color: LIME,
    letterSpacing: 1.5,
  },
  profileName: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '800',
    color: ON_SURFACE,
    textAlign: 'center',
    marginTop: 12,
  },
  profileMeta: {
    gap: 4,
    alignItems: 'center',
  },
  metaItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  metaText: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: ON_VARIANT,
  },
  profileActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  editBtn: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: 10,
    backgroundColor: LIME,
  },
  editBtnText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    fontWeight: '700',
    color: ON_PRIMARY,
    letterSpacing: 1,
  },
  shareBtn: {
    width: 42,
    height: 42,
    borderRadius: 10,
    backgroundColor: SURFACE_HIGH,
    alignItems: 'center',
    justifyContent: 'center',
  },

  section: { paddingHorizontal: 20, gap: 12 },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionAccent: {
    width: 4,
    height: 18,
    backgroundColor: LIME,
    borderRadius: 2,
  },
  sectionTitle: {
    fontFamily: 'JetBrains Mono',
    fontSize: 12,
    fontWeight: '700',
    color: ON_SURFACE,
    letterSpacing: 1.5,
    flex: 1,
  },
  sectionPeriod: {
    fontFamily: 'Inter',
    fontSize: 11,
    color: ON_VARIANT,
  },
  viewAll: {
    fontFamily: 'JetBrains Mono',
    fontSize: 9,
    fontWeight: '600',
    color: LIME,
    letterSpacing: 1,
  },

  statCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    gap: 4,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  statIconWrap: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#1a2400',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  statLabel: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: ON_VARIANT,
  },
  statValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 6,
  },
  statValue: {
    fontFamily: 'Montserrat',
    fontSize: 28,
    fontWeight: '800',
    color: ON_SURFACE,
    lineHeight: 36,
  },
  statUnit: {
    fontFamily: 'JetBrains Mono',
    fontSize: 11,
    color: ON_VARIANT,
    letterSpacing: 0.5,
  },
  miniBarRow: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    gap: 4,
    height: 36,
    marginTop: 8,
  },
  miniBar: {
    flex: 1,
    backgroundColor: LIME,
    borderRadius: 2,
  },

  creditRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    marginHorizontal: 20,
    gap: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  creditIcon: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: '#1a2400',
    alignItems: 'center',
    justifyContent: 'center',
  },
  creditInfo: { flex: 1 },
  creditLabel: { fontFamily: 'Inter', fontSize: 11, color: ON_VARIANT },
  creditValue: { fontFamily: 'Montserrat', fontSize: 16, fontWeight: '700', color: LIME },
  rechargeBtn: {
    backgroundColor: LIME,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  rechargeBtnText: {
    fontFamily: 'Montserrat',
    fontSize: 12,
    fontWeight: '700',
    color: ON_PRIMARY,
  },

  hScroll: {
    marginHorizontal: -20,
    paddingHorizontal: 20,
  },
  badgeCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 16,
    alignItems: 'center',
    gap: 8,
    width: 120,
    marginRight: 12,
    borderWidth: 1,
    borderColor: '#7a4f00',
  },
  badgeIcon: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#2a1500',
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: '#ffa500',
  },
  badgeName: {
    fontFamily: 'Montserrat',
    fontSize: 12,
    fontWeight: '700',
    color: ON_SURFACE,
    textAlign: 'center',
  },
  badgeDesc: {
    fontFamily: 'Inter',
    fontSize: 10,
    color: ON_VARIANT,
    textAlign: 'center',
  },

  activityItem: {
    flexDirection: 'row',
    backgroundColor: SURFACE,
    borderRadius: 14,
    padding: 14,
    gap: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  activityIcon: {
    width: 40,
    height: 40,
    borderRadius: 12,
    backgroundColor: '#1a2400',
    alignItems: 'center',
    justifyContent: 'center',
  },
  activityFacilityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  activityInfo: { flex: 1, gap: 2 },
  activityType: {
    fontFamily: 'Montserrat',
    fontSize: 14,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  activityFacility: {
    fontFamily: 'Inter',
    fontSize: 12,
    color: ON_VARIANT,
    flex: 1,
  },
  activityMeta: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 4,
  },
  activityMetaText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    color: ON_VARIANT,
    letterSpacing: 0.3,
  },

  settingsSection: {
    marginHorizontal: 20,
    backgroundColor: SURFACE,
    borderRadius: 16,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  settingsItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: SURFACE_HIGH,
  },
  settingsItemLast: {
    borderBottomWidth: 0,
  },
  settingsLabel: {
    flex: 1,
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_SURFACE,
  },

  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginHorizontal: 20,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
    borderColor: '#3d1515',
  },
  logoutText: {
    fontFamily: 'Montserrat',
    fontSize: 14,
    fontWeight: '600',
    color: ERROR,
  },
});
