import Ionicons from '@expo/vector-icons/Ionicons';
import * as Clipboard from 'expo-clipboard';
import { router } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import { Alert, Linking, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Screen } from '../components/Screen';
import { useTheme } from '../theme/ThemeContext';

const DEVELOPER_NAME = 'Ismael Jancko';
const DEVELOPER_EMAIL = 'bobismaeljg@gmail.com';
const DEVELOPER_LOCATION = 'Cochabamba - Bolivia';

const DONATION_BANK = 'BNB';
const DONATION_ACCOUNT = '3500480997'; // TODO: reemplazar por la cuenta real.
const DONATION_IS_PLACEHOLDER = true;

export default function DeveloperScreen() {
  const { colors } = useTheme();
  const [copied, setCopied] = useState(false);
  const copiedTimer = useRef(null);

  useEffect(
    () => () => {
      if (copiedTimer.current) clearTimeout(copiedTimer.current);
    },
    []
  );

  const handleEmailPress = () => {
    Linking.openURL(`mailto:${DEVELOPER_EMAIL}`).catch(() => {
      Alert.alert('No se pudo abrir el correo', `Escríbeme a ${DEVELOPER_EMAIL}`);
    });
  };

  const handleCopyAccount = async () => {
    try {
      await Clipboard.setStringAsync(DONATION_ACCOUNT);
      setCopied(true);

      if (copiedTimer.current) clearTimeout(copiedTimer.current);
      copiedTimer.current = setTimeout(() => setCopied(false), 2000);
    } catch (error) {
      console.warn('No se pudo copiar la cuenta', error);
      Alert.alert('No se pudo copiar', 'Mantén pulsado el número para copiarlo manualmente.');
    }
  };

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <View style={styles.header}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Volver"
            hitSlop={12}
            onPress={() => router.back()}
            style={({ pressed }) => [
              styles.backButton,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                opacity: pressed ? 0.6 : 1,
              },
            ]}
          >
            <Ionicons name="chevron-back" size={22} color={colors.text} />
          </Pressable>
          <Text style={[styles.headerTitle, { color: colors.text }]}>Desarrollado por</Text>
        </View>

        <View style={[styles.profileCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={[styles.avatar, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.avatarText, { color: colors.primary }]}>IJ</Text>
          </View>
          <Text style={[styles.name, { color: colors.text }]}>{DEVELOPER_NAME}</Text>
          <Text style={[styles.role, { color: colors.textMuted }]}>Desarrollador de Pay Notifier</Text>
          <View style={styles.location}>
            <Ionicons name="location-outline" size={15} color={colors.textMuted} />
            <Text style={[styles.locationText, { color: colors.textMuted }]}>{DEVELOPER_LOCATION}</Text>
          </View>
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSubtle }]}>Contacto</Text>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Enviar correo a ${DEVELOPER_EMAIL}`}
          onPress={handleEmailPress}
          style={({ pressed }) => [
            styles.card,
            {
              backgroundColor: colors.surface,
              borderColor: colors.border,
              opacity: pressed ? 0.7 : 1,
            },
          ]}
        >
          <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
            <Ionicons name="mail-outline" size={18} color={colors.primary} />
          </View>
          <View style={styles.rowText}>
            <Text style={[styles.rowLabel, { color: colors.textMuted }]}>Correo electrónico</Text>
            <Text selectable style={[styles.email, { color: colors.text }]}>
              {DEVELOPER_EMAIL}
            </Text>
          </View>
          <Ionicons name="open-outline" size={17} color={colors.textSubtle} />
        </Pressable>

        <Text style={[styles.sectionTitle, { color: colors.textSubtle }]}>Donaciones voluntarias</Text>
        <View style={[styles.donationCard, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          <View style={styles.donationIntro}>
            <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
              <Ionicons name="heart-outline" size={18} color={colors.primary} />
            </View>
            <Text style={[styles.donationText, { color: colors.textMuted }]}>
              Si te sirve la app, puedes apoyar su desarrollo con una donación voluntaria.
            </Text>
          </View>

          <View style={[styles.divider, { backgroundColor: colors.border }]} />

          <View style={styles.donationRow}>
            <View style={[styles.iconWrap, { backgroundColor: colors.surfaceMuted }]}>
              <Ionicons name="business-outline" size={18} color={colors.textMuted} />
            </View>
            <View style={styles.rowText}>
              <Text style={[styles.rowLabel, { color: colors.textMuted }]}>Banco {DONATION_BANK}</Text>
              <Text selectable style={[styles.account, { color: colors.text }]}>
                {DONATION_ACCOUNT}
              </Text>
              {DONATION_IS_PLACEHOLDER ? (
                <Text style={[styles.placeholder, { color: colors.textSubtle }]}>
                  Número de ejemplo
                </Text>
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={copied ? 'Número de cuenta copiado' : 'Copiar número de cuenta'}
              onPress={handleCopyAccount}
              style={({ pressed }) => [
                styles.copyButton,
                { backgroundColor: colors.primarySoft, opacity: pressed ? 0.7 : 1 },
              ]}
            >
              <Ionicons
                name={copied ? 'checkmark' : 'copy-outline'}
                size={15}
                color={colors.primary}
              />
              <Text style={[styles.copyLabel, { color: colors.primary }]}>
                {copied ? 'Copiado' : 'Copiar'}
              </Text>
            </Pressable>
          </View>
        </View>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 8,
    paddingBottom: 32,
    gap: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    flex: 1,
    fontSize: 22,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  profileCard: {
    alignItems: 'center',
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 20,
    padding: 24,
    gap: 6,
  },
  avatar: {
    width: 76,
    height: 76,
    borderRadius: 38,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 6,
  },
  avatarText: {
    fontSize: 27,
    fontWeight: '800',
    letterSpacing: -0.5,
  },
  name: {
    fontSize: 20,
    fontWeight: '800',
    letterSpacing: -0.4,
  },
  role: {
    fontSize: 13.5,
    textAlign: 'center',
  },
  location: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 4,
  },
  locationText: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  card: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 16,
  },
  iconWrap: {
    width: 34,
    height: 34,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowText: {
    flex: 1,
    gap: 2,
  },
  rowLabel: {
    fontSize: 12.5,
    fontWeight: '500',
  },
  email: {
    fontSize: 15,
    fontWeight: '600',
  },
  donationCard: {
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: 16,
    padding: 16,
    gap: 14,
  },
  donationIntro: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  donationText: {
    flex: 1,
    fontSize: 13,
    lineHeight: 19,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
    width: '100%',
  },
  donationRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  account: {
    fontSize: 17,
    fontWeight: '700',
    letterSpacing: 0.6,
    fontVariant: ['tabular-nums'],
  },
  copyButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 10,
    paddingVertical: 8,
    borderRadius: 10,
  },
  copyLabel: {
    fontSize: 12.5,
    fontWeight: '700',
  },
  placeholder: {
    fontSize: 11.5,
    fontWeight: '500',
    marginTop: 2,
  },
});
