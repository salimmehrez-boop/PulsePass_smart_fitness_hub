import { useEffect, useState } from 'react';
import { useRouter } from 'expo-router';
import {
  StyleSheet,
  ScrollView,
  View,
  Text,
  TouchableOpacity,
  ActivityIndicator,
} from 'react-native';
import { MaterialIcons } from '@expo/vector-icons';
import type { ComponentProps } from 'react';
import { getCreditPackages, getWallet, type CreditPackage } from '../lib/auth';
import { useWalletStore } from '../stores/wallet';

const BG = '#031427';
const SURFACE = '#0b1c30';
const SURFACE_HIGH = '#1b2b3f';
const LIME = '#c3f400';
const ON_PRIMARY = '#1a2400';
const ON_SURFACE = '#d3e4fe';
const ON_VARIANT = '#8a95a8';

interface PackTier {
  label: string;
  icon: string;
  tag?: string;
  highlight?: boolean;
}

const PACK_TIERS: PackTier[] = [
  { label: 'ENTRY LEVEL', icon: 'explore' },
  { label: 'RECOMMENDED', icon: 'star', tag: 'MEILLEUR CHOIX', highlight: true },
  { label: 'POWER USER', icon: 'shield' },
];

const PACK_NAMES = ['Pack Découverte', 'Pack Performance', 'Elite Command'];

const PACK_DESCRIPTIONS = [
  'Parfait pour tester nos installations premium ou pour une session occasionnelle.',
  'Le choix des athlètes réguliers qui optimisent leur progression hebdomadaire.',
  'Conçu pour ceux qui vivent la performance. Le meilleur coût par crédit possible.',
];

const PACK_FEATURES: string[][] = [
  ['Validité 1 an', 'Toutes activités'],
  ['Validité 1 an', 'Accès Priority Pass', 'Économie de 15%'],
  ['Validité 1 an', 'Coach privé inclus (1 session)', 'Économie de 30%'],
];

function formatPrice(price: number, currency: string): string {
  const value = price / 100;
  return new Intl.NumberFormat('fr-FR', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

export default function PurchaseCreditsScreen() {
  const router = useRouter();
  const { balance, setBalance } = useWalletStore();
  const [packages, setPackages] = useState<CreditPackage[]>([]);
  const [_selected, setSelected] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      getCreditPackages()
        .then(data => {
          setPackages(data);
          if (data.length > 0 && data[1]) setSelected(data[1].id);
        })
        .catch(() => setError('Impossible de charger les forfaits.')),
      getWallet()
        .then(w => setBalance(w.balance))
        .catch(() => {}),
    ]).finally(() => setIsLoading(false));
  }, [setBalance]);

  function handleBuy(pkg: CreditPackage) {
    setSelected(pkg.id);
    router.push({ pathname: '/checkout', params: { packageId: pkg.id } });
  }

  return (
    <View style={styles.screen}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity style={styles.backBtn} onPress={() => router.back()}>
          <MaterialIcons name="arrow-back" size={22} color={ON_SURFACE} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>PulsePass</Text>
        <TouchableOpacity style={styles.notifBtn}>
          <MaterialIcons name="notifications-none" size={22} color={ON_SURFACE} />
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.scroll} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        {/* Hero */}
        <View style={styles.heroSection}>
          <View style={styles.heroBg} />
          <Text style={styles.heroTitle}>Acheter des Crédits</Text>
          <View style={styles.balancePill}>
            <MaterialIcons name="bolt" size={14} color={LIME} />
            <Text style={styles.balanceText}>Solde Actuel : {balance} Crédits</Text>
          </View>
        </View>

        {/* Loading / Error */}
        {isLoading && <ActivityIndicator color={LIME} style={{ marginTop: 24 }} />}
        {error && <Text style={styles.errorText}>{error}</Text>}

        {/* Packages */}
        {packages.map((pkg, idx) => {
          const tier = PACK_TIERS[idx] ?? PACK_TIERS[0];
          const name = PACK_NAMES[idx] ?? pkg.credits + ' crédits';
          const description = PACK_DESCRIPTIONS[idx] ?? '';
          const features = PACK_FEATURES[idx] ?? [];
          return (
            <View key={pkg.id} style={[styles.packageWrap, tier.highlight && styles.packageHighlightWrap]}>
              {tier.tag && (
                <View style={styles.topTag}>
                  <Text style={styles.topTagText}>— {tier.tag} —</Text>
                </View>
              )}
              <TouchableOpacity
                style={[styles.packageCard, tier.highlight && styles.packageCardHighlight]}
                onPress={() => setSelected(pkg.id)}
                activeOpacity={0.85}
              >
                {/* Tier label */}
                <View style={styles.tierRow}>
                  <Text style={styles.tierLabel}>{tier.label}</Text>
                  <MaterialIcons
                    name={tier.icon as ComponentProps<typeof MaterialIcons>['name']}
                    size={18}
                    color={tier.highlight ? LIME : ON_VARIANT}
                  />
                </View>

                {/* Pack name */}
                <Text style={[styles.packName, tier.highlight && styles.packNameHighlight]}>
                  {name}
                </Text>
                <Text style={styles.packDesc}>{description}</Text>

                {/* Credits */}
                <View style={styles.creditsRow}>
                  <Text style={[styles.creditsNum, tier.highlight && styles.creditsNumHighlight]}>
                    {pkg.credits + (pkg.bonusCredits > 0 ? pkg.bonusCredits : 0)}
                  </Text>
                  <Text style={styles.creditsLabel}>crédits</Text>
                </View>

                {/* Features */}
                <View style={styles.featureList}>
                  {features.map(f => (
                    <View key={f} style={styles.featureItem}>
                      <MaterialIcons name="check-circle" size={14} color={LIME} />
                      <Text style={styles.featureText}>{f}</Text>
                    </View>
                  ))}
                </View>

                {/* Price + CTA */}
                <Text style={styles.price}>{formatPrice(pkg.price, pkg.currency)}</Text>
                <TouchableOpacity
                  style={[styles.buyBtn, tier.highlight && styles.buyBtnHighlight]}
                  onPress={() => handleBuy(pkg)}
                >
                  <Text style={[styles.buyBtnText, tier.highlight && styles.buyBtnTextHighlight]}>
                    ACHETER
                  </Text>
                </TouchableOpacity>
              </TouchableOpacity>
            </View>
          );
        })}

        {/* FAQ */}
        <View style={styles.faqSection}>
          <View style={styles.faqHeader}>
            <View style={styles.sectionAccent} />
            <Text style={styles.faqTitle}>Questions Fréquentes</Text>
          </View>

          {[
            {
              q: 'Comment utiliser mes crédits ?',
              a: "Utilisez-les pour réserver n'importe quel cours ou accès libre directement via l'onglet \"Explorer\".",
            },
            {
              q: 'Les crédits expirent-ils ?',
              a: 'Tous nos packs de crédits sont valables pendant 12 mois à compter de la date d\'achat.',
            },
            {
              q: 'Puis-je partager mes crédits ?',
              a: 'Les crédits sont personnels et liés à votre compte PulsePass.',
            },
          ].map(item => (
            <View key={item.q} style={styles.faqItem}>
              <Text style={styles.faqQuestion}>{item.q}</Text>
              <Text style={styles.faqAnswer}>{item.a}</Text>
            </View>
          ))}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: BG,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 48,
    paddingBottom: 12,
  },
  backBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontFamily: 'Montserrat',
    fontSize: 18,
    fontWeight: '800',
    color: ON_SURFACE,
    textAlign: 'center',
  },
  notifBtn: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: { flex: 1 },
  content: {
    padding: 20,
    gap: 20,
    paddingBottom: 80,
  },
  heroSection: {
    borderRadius: 16,
    overflow: 'hidden',
    backgroundColor: '#071e35',
    padding: 24,
    gap: 12,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  heroBg: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: '#071e35',
  },
  heroTitle: {
    fontFamily: 'Montserrat',
    fontSize: 26,
    fontWeight: '800',
    color: ON_SURFACE,
  },
  balancePill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: '#1a2400',
    alignSelf: 'flex-start',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: LIME,
  },
  balanceText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 12,
    fontWeight: '600',
    color: LIME,
    letterSpacing: 0.5,
  },
  errorText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: '#ffb4ab',
    textAlign: 'center',
  },
  packageWrap: {
    position: 'relative',
  },
  packageHighlightWrap: {
    marginTop: 8,
  },
  topTag: {
    position: 'absolute',
    top: -12,
    alignSelf: 'center',
    zIndex: 1,
    backgroundColor: LIME,
    borderRadius: 8,
    paddingHorizontal: 14,
    paddingVertical: 4,
  },
  topTagText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '700',
    color: ON_PRIMARY,
    letterSpacing: 1,
  },
  packageCard: {
    backgroundColor: SURFACE,
    borderRadius: 16,
    padding: 20,
    gap: 10,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  packageCardHighlight: {
    borderColor: LIME,
    borderWidth: 2,
  },
  tierRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  tierLabel: {
    fontFamily: 'JetBrains Mono',
    fontSize: 10,
    fontWeight: '600',
    color: ON_VARIANT,
    letterSpacing: 1.5,
  },
  packName: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '800',
    color: ON_SURFACE,
  },
  packNameHighlight: {
    color: ON_SURFACE,
  },
  packDesc: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_VARIANT,
    lineHeight: 20,
  },
  creditsRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    marginTop: 4,
  },
  creditsNum: {
    fontFamily: 'Montserrat',
    fontSize: 42,
    fontWeight: '800',
    color: ON_SURFACE,
    lineHeight: 50,
  },
  creditsNumHighlight: {
    color: ON_SURFACE,
  },
  creditsLabel: {
    fontFamily: 'Inter',
    fontSize: 14,
    color: ON_VARIANT,
  },
  featureList: {
    gap: 6,
    marginTop: 4,
  },
  featureItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  featureText: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_SURFACE,
  },
  price: {
    fontFamily: 'Montserrat',
    fontSize: 22,
    fontWeight: '700',
    color: ON_SURFACE,
    marginTop: 4,
  },
  buyBtn: {
    backgroundColor: SURFACE_HIGH,
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
    marginTop: 4,
  },
  buyBtnHighlight: {
    backgroundColor: LIME,
  },
  buyBtnText: {
    fontFamily: 'JetBrains Mono',
    fontSize: 13,
    fontWeight: '700',
    color: ON_SURFACE,
    letterSpacing: 2,
  },
  buyBtnTextHighlight: {
    color: ON_PRIMARY,
  },
  faqSection: {
    gap: 16,
    marginTop: 8,
  },
  faqHeader: {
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
  faqTitle: {
    fontFamily: 'JetBrains Mono',
    fontSize: 13,
    fontWeight: '700',
    color: ON_SURFACE,
    letterSpacing: 1,
  },
  faqItem: {
    backgroundColor: SURFACE,
    borderRadius: 14,
    padding: 16,
    gap: 8,
    borderWidth: 1,
    borderColor: SURFACE_HIGH,
  },
  faqQuestion: {
    fontFamily: 'Montserrat',
    fontSize: 15,
    fontWeight: '700',
    color: ON_SURFACE,
  },
  faqAnswer: {
    fontFamily: 'Inter',
    fontSize: 13,
    color: ON_VARIANT,
    lineHeight: 20,
  },
});
