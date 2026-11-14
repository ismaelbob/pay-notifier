import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { ErrorState } from '../../components/ErrorState';
import { LoadingState } from '../../components/LoadingState';
import { PaymentRow } from '../../components/PaymentRow';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { usePayments } from '../../context/PaymentsContext';
import { BANK_COLORS } from '../../data/payments';
import { useTheme } from '../../theme/ThemeContext';
import { formatDayLabel, formatTime } from '../../utils/format';
import { formatMoney } from '../../utils/money';
import NotificationListenerModule from '../../../modules/notification-listener';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { payments, isLoading, error, reload } = usePayments();
  const [notificationsEnabled, setNotificationsEnabled] = useState(null);

  // Se revalida al volver a la pestaña: Android puede revocar el acceso al
  // reinstalar la app y el usuario necesita enterarse.
  useFocusEffect(
    useCallback(() => {
      if (Platform.OS !== 'android') return;
      if (typeof NotificationListenerModule.isEnabled !== 'function') return;

      try {
        setNotificationsEnabled(NotificationListenerModule.isEnabled());
      } catch (cause) {
        console.warn('No se pudo consultar el acceso a notificaciones', cause);
        setNotificationsEnabled(null);
      }
    }, [])
  );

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

  const lastPayment = payments[0] ?? null;
  const previousPayments = payments.slice(1, 5);
  const bankColor = lastPayment
    ? (BANK_COLORS[lastPayment.bank] ?? { light: colors.primary, dark: colors.primary })
    : null;
  const payerColor = bankColor ? (isDark ? bankColor.dark : bankColor.light) : colors.primary;
  const showNotificationWarning = notificationsEnabled === false;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow={`${getGreeting()} 👋`} title="Cobros recibidos" />

        {lastPayment ? (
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
              <Text style={[styles.heroLabel, { color: colors.heroMuted }]}>Último cobro</Text>
              <View style={[styles.heroBadge, { backgroundColor: colors.heroOverlay }]}>
                <Ionicons name="time-outline" size={12} color={colors.heroText} />
                <Text
                  numberOfLines={1}
                  style={[styles.heroBadgeText, { color: colors.heroText }]}
                >
                  {formatDayLabel(lastPayment.receivedAt)} · {formatTime(lastPayment.receivedAt)}
                </Text>
              </View>
            </View>

            <Text
              numberOfLines={1}
              adjustsFontSizeToFit
              style={[styles.heroAmount, { color: colors.heroText }]}
            >
              +{formatMoney(lastPayment.amount)}
            </Text>

            <View style={[styles.heroDivider, { backgroundColor: colors.heroOverlay }]} />

            <View style={styles.heroPayer}>
              <View
                style={[
                  styles.heroAvatar,
                  { backgroundColor: `${payerColor}33`, borderColor: `${payerColor}66` },
                ]}
              >
                <Text style={[styles.heroAvatarText, { color: payerColor }]}>
                  {lastPayment.sender.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.heroPayerInfo}>
                <Text
                  numberOfLines={1}
                  style={[styles.heroPayerName, { color: colors.heroText }]}
                >
                  {lastPayment.sender}
                </Text>
                <Text
                  numberOfLines={1}
                  style={[styles.heroPayerMeta, { color: colors.heroMuted }]}
                >
                  {lastPayment.bank}
                  {lastPayment.reference ? ` · Ref. ${lastPayment.reference}` : ''}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <View
            style={[
              styles.emptyHero,
              { backgroundColor: colors.surface, borderColor: colors.border },
            ]}
          >
            <View style={[styles.emptyHeroIcon, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="receipt-outline" size={26} color={colors.textMuted} />
            </View>
            <Text style={[styles.emptyHeroTitle, { color: colors.text }]}>Aún no hay cobros</Text>
            <Text style={[styles.emptyHeroText, { color: colors.textMuted }]}>
              Cuando llegue tu primer pago, lo verás aquí con monto, banco y hora.
            </Text>
          </View>
        )}

        {showNotificationWarning ? (
          <Pressable
            onPress={() => NotificationListenerModule.openSettings?.()}
            accessibilityRole="button"
            style={({ pressed }) => [
              styles.warningCard,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <View style={[styles.warningIcon, { backgroundColor: `${colors.danger}18` }]}>
              <Ionicons name="notifications-off-outline" size={20} color={colors.danger} />
            </View>
            <View style={styles.warningText}>
              <Text style={[styles.warningTitle, { color: colors.text }]}>
                Acceso a notificaciones desactivado
              </Text>
              <Text style={[styles.warningDescription, { color: colors.textMuted }]}>
                Actívalo para detectar cobros automáticamente.
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
          </Pressable>
        ) : null}

        {previousPayments.length > 0 ? (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Cobros anteriores</Text>
              <Link href="/history" asChild>
                <Pressable hitSlop={8} style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })}>
                  <Text style={[styles.link, { color: colors.primary }]}>Ver todo</Text>
                </Pressable>
              </Link>
            </View>

            <View
              style={[
                styles.listCard,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              {previousPayments.map((payment, index) => (
                <PaymentRow
                  key={payment.id}
                  payment={payment}
                  showDivider={index < previousPayments.length - 1}
                />
              ))}
            </View>
          </View>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 20,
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
    gap: 12,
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
    flexShrink: 1,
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
  heroPayer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  heroAvatar: {
    width: 42,
    height: 42,
    borderRadius: 21,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: {
    fontSize: 17,
    fontWeight: '800',
  },
  heroPayerInfo: {
    flex: 1,
    gap: 2,
  },
  heroPayerName: {
    fontSize: 15,
    fontWeight: '700',
  },
  heroPayerMeta: {
    fontSize: 12.5,
  },
  emptyHero: {
    alignItems: 'center',
    gap: 8,
    padding: 24,
    borderRadius: 24,
    borderWidth: 1,
  },
  emptyHeroIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  emptyHeroTitle: {
    fontSize: 16,
    fontWeight: '700',
  },
  emptyHeroText: {
    fontSize: 13,
    lineHeight: 19,
    textAlign: 'center',
  },
  warningCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  warningIcon: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  warningText: {
    flex: 1,
    gap: 2,
  },
  warningTitle: {
    fontSize: 14,
    fontWeight: '700',
  },
  warningDescription: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 17,
    fontWeight: '700',
  },
  link: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  listCard: {
    borderRadius: 20,
    borderWidth: 1,
    overflow: 'hidden',
  },
});
