import {
  View,
  StyleSheet,
  ScrollView,
  ActivityIndicator,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { Card, Typography, kineticTokens } from '@pulsepass/ui';
import { useEffect, useState } from 'react';
import { AppHeader } from '../../components/AppHeader';
import { getBadges, type Badge, type BadgeCriteriaType } from '../../lib/auth';

const CRITERIA_ICONS: Record<BadgeCriteriaType, string> = {
  CHECKIN_COUNT: '🏅',
  ACTIVITY_VARIETY: '🎯',
  WEEK_STREAK: '🔥',
};

const CRITERIA_LABELS: Record<BadgeCriteriaType, (value: number) => string> = {
  CHECKIN_COUNT: v => `${v} check-in${v > 1 ? 's' : ''}`,
  ACTIVITY_VARIETY: v => `${v} activités différentes`,
  WEEK_STREAK: v => `${v} semaines consécutives`,
};

function formatDate(iso: string): string {
  return new Date(iso).toLocaleDateString('fr-FR', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  });
}

function BadgeCard({ badge }: { badge: Badge }) {
  const icon = CRITERIA_ICONS[badge.criteria.type];
  const criteriaLabel = CRITERIA_LABELS[badge.criteria.type](badge.criteria.value);

  return (
    <Card
      style={
        badge.earned
          ? styles.badgeCard
          : ({ ...styles.badgeCard, ...styles.badgeCardLocked } as ViewStyle)
      }
    >
      <View style={styles.badgeHeader}>
        <Typography
          variant="headline"
          style={
            badge.earned
              ? styles.badgeIcon
              : ({ ...styles.badgeIcon, ...styles.lockedIcon } as TextStyle)
          }
        >
          {badge.earned ? icon : '🔒'}
        </Typography>
        <View style={styles.badgeTitleBlock}>
          <Typography
            variant="title"
            color={
              badge.earned
                ? kineticTokens.colors['on-surface']
                : kineticTokens.colors['on-surface-variant']
            }
          >
            {badge.name}
          </Typography>
          {badge.creditReward > 0 && (
            <Typography
              variant="label"
              color={
                badge.earned
                  ? kineticTokens.colors.primary
                  : kineticTokens.colors['on-surface-variant']
              }
            >
              +{badge.creditReward} crédits
            </Typography>
          )}
        </View>
      </View>

      <Typography
        variant="body"
        color={
          badge.earned
            ? kineticTokens.colors['on-surface']
            : kineticTokens.colors['on-surface-variant']
        }
      >
        {badge.description}
      </Typography>

      <Typography variant="label" color={kineticTokens.colors['on-surface-variant']}>
        Objectif : {criteriaLabel}
      </Typography>

      {badge.earned && badge.earnedAt && (
        <Typography variant="label" color={kineticTokens.colors.success}>
          Obtenu le {formatDate(badge.earnedAt)}
        </Typography>
      )}
    </Card>
  );
}

export default function BadgesScreen() {
  const [badges, setBadges] = useState<Badge[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    getBadges()
      .then(setBadges)
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const earned = badges.filter(b => b.earned);
  const locked = badges.filter(b => !b.earned);

  return (
    <View style={styles.screen}>
      <AppHeader title="BADGES" />
      <ScrollView style={styles.container} contentContainerStyle={styles.content}>

      {loading ? (
        <ActivityIndicator color={kineticTokens.colors.primary} style={styles.loader} />
      ) : (
        <>
          <View style={styles.progressRow}>
            <Card style={styles.progressCard}>
              <Typography variant="display" style={styles.progressValue}>
                {earned.length}
              </Typography>
              <Typography variant="caption">obtenus</Typography>
            </Card>
            <Card style={styles.progressCard}>
              <Typography
                variant="display"
                style={{ ...styles.progressValue, ...styles.lockedValue } as TextStyle}
              >
                {locked.length}
              </Typography>
              <Typography variant="caption">à débloquer</Typography>
            </Card>
          </View>

          {earned.length > 0 && (
            <>
              <Typography variant="title">Mes badges</Typography>
              {earned.map(badge => (
                <BadgeCard key={badge.id} badge={badge} />
              ))}
            </>
          )}

          {locked.length > 0 && (
            <>
              <Typography variant="title">À débloquer</Typography>
              {locked.map(badge => (
                <BadgeCard key={badge.id} badge={badge} />
              ))}
            </>
          )}
        </>
      )}
    </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: kineticTokens.colors.background,
  },
  container: {
    flex: 1,
  },
  content: {
    padding: kineticTokens.spacing.lg,
    gap: kineticTokens.spacing.lg,
    paddingBottom: kineticTokens.spacing.xl * 2,
  },
  loader: {
    marginTop: kineticTokens.spacing.xl,
  },
  progressRow: {
    flexDirection: 'row',
    gap: kineticTokens.spacing.md,
  },
  progressCard: {
    flex: 1,
    alignItems: 'center',
    gap: kineticTokens.spacing.xs,
  },
  progressValue: {
    color: kineticTokens.colors.primary,
  },
  lockedValue: {
    color: kineticTokens.colors['on-surface-variant'],
  },
  badgeCard: {
    gap: kineticTokens.spacing.sm,
  },
  badgeCardLocked: {
    opacity: 0.6,
  },
  badgeHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: kineticTokens.spacing.md,
  },
  badgeIcon: {
    fontSize: 36,
    lineHeight: 44,
  },
  lockedIcon: {
    opacity: 0.5,
  },
  badgeTitleBlock: {
    flex: 1,
    gap: kineticTokens.spacing.xs,
  },
});
