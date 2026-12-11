import Ionicons from '@expo/vector-icons/Ionicons';
import { Link, router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, useWindowDimensions, View } from 'react-native';

import { ErrorState } from '../../components/ErrorState';
import { LoadingState } from '../../components/LoadingState';
import { PaymentRow } from '../../components/PaymentRow';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { usePayments } from '../../context/PaymentsContext';
import { useNotificationListenerStatus } from '../../hooks/useNotificationListenerStatus';
import { useTheme } from '../../theme/ThemeContext';
import { formatDayLabel, formatTime } from '../../utils/format';
import { formatMoney } from '../../utils/money';
import { filterByRange } from '../../utils/payments';

function getGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Buenos días';
  if (hour < 19) return 'Buenas tardes';
  return 'Buenas noches';
}

export default function HomeScreen() {
  const { colors, isDark } = useTheme();
  const { payments, isLoading, error, reload } = usePayments();
  const { status: notificationStatus, refresh: refreshNotificationStatus } =
    useNotificationListenerStatus();
  const [allowDisconnectedWarning, setAllowDisconnectedWarning] = useState(false);
  const { width } = useWindowDimensions();

  // Se revalida al volver a la pestaña y mientras está visible: Android puede
  // revocar el permiso o desenlazar el servicio sin avisar. El aviso de
  // desconexión espera un momento para no parpadear al arrancar, mientras el
  // sistema termina de enlazar el servicio.
  useFocusEffect(
    useCallback(() => {
      refreshNotificationStatus();
      setAllowDisconnectedWarning(false);
      const grace = setTimeout(() => setAllowDisconnectedWarning(true), 2000);
      const id = setInterval(refreshNotificationStatus, 3000);

      return () => {
        clearTimeout(grace);
        clearInterval(id);
      };
    }, [refreshNotificationStatus])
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

  // Inicio solo muestra cobros de hoy: el último en la tarjeta grande y hasta
  // cinco más debajo. Los pagos de días anteriores quedan solo en Historial.
  const todaysPayments = filterByRange(payments, 'today');
  const lastPayment = todaysPayments[0] ?? null;
  const previousPayments = todaysPayments.slice(1, 6);

  const notificationWarning = (() => {
    if (!notificationStatus) return null;

    if (!notificationStatus.enabled) {
      return {
        icon: 'notifications-off-outline',
        title: 'Acceso a notificaciones desactivado',
        description: 'Toca para revisarlo en Ajustes.',
      };
    }

    if (!notificationStatus.connected && allowDisconnectedWarning) {
      return {
        icon: 'sync-outline',
        title: 'Servicio de notificaciones desconectado',
        description: 'Toca para reconectar desde Ajustes.',
      };
    }

    return null;
  })();

  // Medimos el texto disponible para que el monto sea lo más grande posible sin
  // cortarse. adjustsFontSizeToFit no es confiable en Android, así que se calcula.
  const cardWidth = Math.min(width - 40, 520);
  const amountText = lastPayment ? `+${formatMoney(lastPayment.amount)}` : '';
  const amountFontSize = lastPayment
    ? Math.max(24, Math.min(64, Math.floor((cardWidth - 48) / (amountText.length * 0.6))))
    : 0;
  const senderFontSize = Math.max(20, Math.min(28, Math.round(amountFontSize * 0.46)));
  const accent = isDark ? colors.positive : colors.primary;

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader eyebrow={`${getGreeting()} 👋`} title="Cobros recibidos" />

        {lastPayment ? (
          <View
            style={[
              styles.hero,
              {
                backgroundColor: colors.primarySoft,
                borderColor: `${accent}33`,
                shadowColor: colors.shadow,
                shadowOpacity: isDark ? 0 : 0.1,
              },
            ]}
          >
            <View style={styles.heroTop}>
              <Text style={[styles.heroLabel, { color: accent }]}>Último cobro de hoy</Text>
              <View style={[styles.heroBadge, { backgroundColor: `${accent}18` }]}>
                <Ionicons name="time-outline" size={12} color={accent} />
                <Text numberOfLines={1} style={[styles.heroBadgeText, { color: accent }]}>
                  {formatDayLabel(lastPayment.receivedAt)} · {formatTime(lastPayment.receivedAt)}
                </Text>
              </View>
            </View>

            <Text
              numberOfLines={1}
              style={[
                styles.heroAmount,
                {
                  color: accent,
                  fontSize: amountFontSize,
                  letterSpacing: -Math.round(amountFontSize * 0.03),
                },
              ]}
            >
              {amountText}
            </Text>

            <View style={styles.heroPayer}>
              <View
                style={[
                  styles.heroAvatar,
                  { backgroundColor: `${accent}1F`, borderColor: `${accent}40` },
                ]}
              >
                <Text style={[styles.heroAvatarText, { color: accent }]}>
                  {lastPayment.sender.charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={styles.heroPayerInfo}>
                <Text
                  numberOfLines={2}
                  style={[
                    styles.heroPayerName,
                    {
                      color: colors.text,
                      fontSize: senderFontSize,
                      lineHeight: Math.round(senderFontSize * 1.2),
                    },
                  ]}
                >
                  {lastPayment.sender}
                </Text>
                <Text numberOfLines={1} style={[styles.heroPayerMeta, { color: colors.textMuted }]}>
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
              { backgroundColor: colors.primarySoft, borderColor: `${accent}33` },
            ]}
          >
            <View style={[styles.emptyHeroIcon, { backgroundColor: `${accent}18` }]}>
              <Ionicons name="receipt-outline" size={26} color={accent} />
            </View>
            <Text style={[styles.emptyHeroTitle, { color: colors.text }]}>
              Aún no hay cobros hoy
            </Text>
            <Text style={[styles.emptyHeroText, { color: colors.textMuted }]}>
              Cuando llegue un pago hoy, lo verás aquí con monto, banco y hora.
            </Text>
          </View>
        )}

        {notificationWarning ? (
          <Pressable
            onPress={() => router.navigate('/settings')}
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
              <Ionicons name={notificationWarning.icon} size={20} color={colors.danger} />
            </View>
            <View style={styles.warningText}>
              <Text style={[styles.warningTitle, { color: colors.text }]}>
                {notificationWarning.title}
              </Text>
              <Text style={[styles.warningDescription, { color: colors.textMuted }]}>
                {notificationWarning.description}
              </Text>
            </View>
            <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} />
          </Pressable>
        ) : null}

        {previousPayments.length > 0 ? (
          <View>
            <View style={styles.sectionHeader}>
              <Text style={[styles.sectionTitle, { color: colors.text }]}>Más cobros de hoy</Text>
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
    gap: 10,
    borderWidth: 1,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 6 },
    elevation: 4,
  },
  heroTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 12,
  },
  heroLabel: {
    fontSize: 13,
    fontWeight: '700',
    letterSpacing: 0.4,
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
    fontWeight: '800',
    fontVariant: ['tabular-nums'],
  },
  heroPayer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 2,
  },
  heroAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroAvatarText: {
    fontSize: 18,
    fontWeight: '800',
  },
  heroPayerInfo: {
    flex: 1,
    minWidth: 0,
    gap: 3,
  },
  heroPayerName: {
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
