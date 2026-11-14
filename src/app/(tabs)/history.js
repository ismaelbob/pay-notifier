import Ionicons from '@expo/vector-icons/Ionicons';
import { useMemo, useState } from 'react';
import { SectionList, StyleSheet, Text, View } from 'react-native';

import { Chip } from '../../components/Chip';
import { ErrorState } from '../../components/ErrorState';
import { LoadingState } from '../../components/LoadingState';
import { PaymentRow } from '../../components/PaymentRow';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { usePayments } from '../../context/PaymentsContext';
import { useTheme } from '../../theme/ThemeContext';
import { formatMoney } from '../../utils/money';
import { filterByRange, getTotals, groupByDay } from '../../utils/payments';

const RANGES = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: '7 días' },
  { value: 'all', label: 'Todo' },
];

export default function HistoryScreen() {
  const { colors, isDark } = useTheme();
  const { payments, isLoading, error, reload } = usePayments();
  const [range, setRange] = useState('all');

  const totals = useMemo(() => getTotals(payments), [payments]);
  const filtered = useMemo(() => filterByRange(payments, range), [payments, range]);
  const sections = useMemo(() => groupByDay(filtered), [filtered]);

  if (isLoading) {
    return (
      <Screen>
        <LoadingState />
      </Screen>
    );
  }

  if (error) {
    return (
      <Screen>
        <ErrorState message={error} onRetry={reload} />
      </Screen>
    );
  }

  return (
    <Screen>
      <View style={styles.header}>
        <ScreenHeader eyebrow="Cobros recibidos" title="Historial" />

        <View
          style={[
            styles.hero,
            {
              backgroundColor: colors.hero,
              shadowColor: colors.shadow,
              shadowOpacity: isDark ? 0 : 0.18,
            },
          ]}
        >
          <View style={styles.heroTop}>
            <Text style={[styles.heroLabel, { color: colors.heroMuted }]}>Recibido hoy</Text>
            <View style={[styles.heroBadge, { backgroundColor: colors.heroOverlay }]}>
              <Ionicons name="arrow-down" size={12} color={colors.heroText} />
              <Text style={[styles.heroBadgeText, { color: colors.heroText }]}>
                {totals.countToday} {totals.countToday === 1 ? 'cobro' : 'cobros'}
              </Text>
            </View>
          </View>

          <Text
            numberOfLines={1}
            adjustsFontSizeToFit
            style={[styles.heroAmount, { color: colors.heroText }]}
          >
            {formatMoney(totals.today)}
          </Text>

          <View style={[styles.heroDivider, { backgroundColor: colors.heroOverlay }]} />

          <View style={styles.heroStats}>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatLabel, { color: colors.heroMuted }]}>
                Últimos 7 días
              </Text>
              <Text style={[styles.heroStatValue, { color: colors.heroText }]}>
                {formatMoney(totals.week)}
              </Text>
            </View>
            <View style={styles.heroStat}>
              <Text style={[styles.heroStatLabel, { color: colors.heroMuted }]}>
                Total recibido
              </Text>
              <Text style={[styles.heroStatValue, { color: colors.heroText }]}>
                {formatMoney(totals.all)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.filters}>
          {RANGES.map((option) => (
            <Chip
              key={option.value}
              label={option.label}
              active={range === option.value}
              onPress={() => setRange(option.value)}
            />
          ))}
        </View>
      </View>

      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        showsVerticalScrollIndicator={false}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <View
            style={[styles.itemCard, { backgroundColor: colors.surface, borderColor: colors.border }]}
          >
            <PaymentRow payment={item} />
          </View>
        )}
        renderSectionHeader={({ section }) => (
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.textMuted }]}>{section.title}</Text>
            <Text style={[styles.sectionTotal, { color: colors.textSubtle }]}>
              {formatMoney(section.total)}
            </Text>
          </View>
        )}
        ListEmptyComponent={
          <View style={styles.empty}>
            <View style={[styles.emptyIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="receipt-outline" size={26} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyTitle, { color: colors.text }]}>Sin cobros en este período</Text>
            <Text style={[styles.emptyText, { color: colors.textMuted }]}>
              Los cobros recibidos aparecerán aquí cuando lleguen.
            </Text>
          </View>
        }
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingTop: 8,
    gap: 14,
  },
  filters: {
    flexDirection: 'row',
    gap: 8,
  },
  hero: {
    borderRadius: 24,
    padding: 20,
    gap: 12,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 10 },
    elevation: 6,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
  },
  heroBadgeText: {
    fontSize: 11.5,
    fontWeight: '700',
  },
  heroAmount: {
    fontSize: 40,
    fontWeight: '800',
    letterSpacing: -1.2,
    fontVariant: ['tabular-nums'],
  },
  heroDivider: {
    height: StyleSheet.hairlineWidth,
    marginVertical: 2,
  },
  heroStats: {
    flexDirection: 'row',
    gap: 24,
  },
  heroStat: {
    flex: 1,
    gap: 2,
  },
  heroStatLabel: {
    fontSize: 11.5,
    fontWeight: '600',
  },
  heroStatValue: {
    fontSize: 16,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  listContent: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 32,
    flexGrow: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: 4,
    marginBottom: 8,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    letterSpacing: 0.6,
    textTransform: 'uppercase',
  },
  sectionTotal: {
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  itemCard: {
    borderRadius: 16,
    borderWidth: 1,
    marginBottom: 8,
  },
  empty: {
    alignItems: 'center',
    justifyContent: 'center',
    flex: 1,
    paddingHorizontal: 32,
    paddingTop: 48,
    gap: 8,
  },
  emptyIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
});
