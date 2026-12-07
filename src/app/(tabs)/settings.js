import Ionicons from '@expo/vector-icons/Ionicons';
import Constants from 'expo-constants';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import NotificationListenerModule from '../../../modules/notification-listener';
import { Chip } from '../../components/Chip';
import { InfoBanner } from '../../components/InfoBanner';
import { Screen } from '../../components/Screen';
import { ScreenHeader } from '../../components/ScreenHeader';
import { APP_NAME, CURRENCY } from '../../config';
import {
  readNotificationListenerStatus,
  useNotificationListenerStatus,
} from '../../hooks/useNotificationListenerStatus';
import { THEME_OPTIONS, useTheme } from '../../theme/ThemeContext';

const APP_VERSION = Constants.expoConfig?.version ?? 'desconocida';
const DEFAULT_SPEECH_DELAY = 1000;
const SPEECH_DELAY_OPTIONS = [
  { value: 500, label: '0.5 s' },
  { value: 1000, label: '1 s' },
  { value: 1500, label: '1.5 s' },
];

function StatusPill({ label, tone = 'neutral' }) {
  const { colors } = useTheme();
  const color =
    tone === 'good' ? colors.positive : tone === 'bad' ? colors.danger : colors.textMuted;

  return (
    <View style={[styles.statusPill, { backgroundColor: `${color}18` }]}>
      <View style={[styles.statusDot, { backgroundColor: color }]} />
      <Text style={[styles.statusPillText, { color }]}>{label}</Text>
    </View>
  );
}

function SettingRow({ icon, title, description, action, onPress, showChevron = true }) {
  const { colors } = useTheme();
  const content = (
    <>
      <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
        <Ionicons name={icon} size={18} color={colors.primary} />
      </View>
      <View style={styles.rowText}>
        <Text style={[styles.rowTitle, { color: colors.text }]}>{title}</Text>
        {description ? <Text style={[styles.rowDescription, { color: colors.textMuted }]}>{description}</Text> : null}
      </View>
      {action ? <View style={styles.rowAction}>{action}</View> : null}
      {showChevron ? <Ionicons name="chevron-forward" size={18} color={colors.textSubtle} /> : null}
    </>
  );

  if (!onPress) {
    return <View style={[styles.row, { backgroundColor: colors.surface, borderColor: colors.border }]}>{content}</View>;
  }

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        { backgroundColor: colors.surface, borderColor: colors.border, opacity: pressed ? 0.7 : 1 },
      ]}
    >
      {content}
    </Pressable>
  );
}

export default function SettingsScreen() {
  const { colors, mode, setMode } = useTheme();
  const { status: notificationStatus, refresh: refreshNotificationStatus } =
    useNotificationListenerStatus();
  const reconnectTimer = useRef(null);

  useEffect(
    () => () => {
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    },
    []
  );

  // Mientras Ajustes está visible se refresca el estado real: el sistema puede
  // desenlazar el servicio sin cambiar el permiso.
  useFocusEffect(
    useCallback(() => {
      refreshNotificationStatus();
      const id = setInterval(refreshNotificationStatus, 2000);
      return () => clearInterval(id);
    }, [refreshNotificationStatus])
  );

  const speechSupported =
    Platform.OS === 'android' &&
    typeof NotificationListenerModule.isSpeechEnabled === 'function' &&
    typeof NotificationListenerModule.setSpeechEnabled === 'function';

  const speechDelaySupported =
    speechSupported &&
    typeof NotificationListenerModule.getSpeechDelayMs === 'function' &&
    typeof NotificationListenerModule.setSpeechDelayMs === 'function';

  const [speechEnabled, setSpeechEnabled] = useState(() => {
    if (!speechSupported) return true;

    try {
      return NotificationListenerModule.isSpeechEnabled();
    } catch (error) {
      console.warn('No se pudo leer el ajuste de voz', error);
      return true;
    }
  });
  const [speechDelay, setSpeechDelay] = useState(() => {
    if (!speechDelaySupported) return DEFAULT_SPEECH_DELAY;

    try {
      return NotificationListenerModule.getSpeechDelayMs() ?? DEFAULT_SPEECH_DELAY;
    } catch (error) {
      console.warn('No se pudo leer el retardo del anuncio', error);
      return DEFAULT_SPEECH_DELAY;
    }
  });
  const [speechStatus, setSpeechStatus] = useState(null);

  const refreshSpeechStatus = useCallback(() => {
    if (typeof NotificationListenerModule.getSpeechStatus !== 'function') return;

    try {
      setSpeechStatus(NotificationListenerModule.getSpeechStatus());
    } catch (error) {
      console.warn('No se pudo consultar el estado de la voz', error);
    }
  }, []);

  useEffect(() => {
    if (!speechSupported) return undefined;

    // El motor de voz tarda en inicializar; se consulta al abrir y otra vez
    // un par de segundos después. Diferido para no encadenar renders.
    const initial = setTimeout(refreshSpeechStatus, 0);
    const delayed = setTimeout(refreshSpeechStatus, 2000);

    return () => {
      clearTimeout(initial);
      clearTimeout(delayed);
    };
  }, [refreshSpeechStatus, speechSupported]);

  const handleToggleSpeech = (value) => {
    setSpeechEnabled(value);

    try {
      NotificationListenerModule.setSpeechEnabled?.(value);
      refreshSpeechStatus();
    } catch (error) {
      console.warn('No se pudo guardar el ajuste de voz', error);
      setSpeechEnabled(!value);
      Alert.alert('No se pudo cambiar el ajuste', 'Intenta de nuevo.');
    }
  };

  const handleTestSpeech = () => {
    if (typeof NotificationListenerModule.speakSample !== 'function') {
      Alert.alert(
        'Módulo no disponible',
        'Este build no incluye el anuncio por voz. Genera un nuevo development build.'
      );
      return;
    }

    try {
      NotificationListenerModule.speakSample();
    } catch (error) {
      console.warn('No se pudo probar la voz', error);
      Alert.alert(
        'Voz no disponible',
        'Revisa que tu teléfono tenga un motor de voz con español instalado.'
      );
    }
  };

  const handleChangeSpeechDelay = (value) => {
    const previous = speechDelay;
    setSpeechDelay(value);

    try {
      NotificationListenerModule.setSpeechDelayMs?.(value);
    } catch (error) {
      console.warn('No se pudo guardar el retardo del anuncio', error);
      setSpeechDelay(previous);
      Alert.alert('No se pudo cambiar el retardo', 'Intenta de nuevo.');
    }
  };

  const speechWarning = (() => {
    if (!speechSupported || !speechStatus || speechStatus.initializing) return null;

    if (!speechStatus.available) {
      return 'No se encontró un motor de voz. Instala "Speech Services by Google" desde Play Store.';
    }

    if (!speechStatus.spanishVoice) {
      return 'No se encontró una voz en español. El anuncio puede sonar en otro idioma.';
    }

    return null;
  })();

  // Reconexión manual para depurar: pide al sistema volver a enlazar el
  // servicio y comprueba el resultado un momento después.
  const handleReconnect = () => {
    if (typeof NotificationListenerModule.requestRebind !== 'function') {
      Alert.alert(
        'Módulo no disponible',
        'Este build no incluye la reconexión del servicio. Genera un nuevo development build.'
      );
      return;
    }

    try {
      NotificationListenerModule.requestRebind();
    } catch (error) {
      console.warn('No se pudo solicitar la reconexión del servicio', error);
    }

    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    reconnectTimer.current = setTimeout(() => {
      reconnectTimer.current = null;

      const next = readNotificationListenerStatus();
      refreshNotificationStatus();

      if (next?.connected) {
        Alert.alert('Servicio conectado', 'Android volvió a enlazar el servicio de notificaciones.');
        return;
      }

      Alert.alert(
        'Sigue desconectado',
        'Revisa que Pay Notifier tenga el Autoarranque activado y la batería sin restricciones. Si el problema continúa, reinicia el teléfono.'
      );
    }, 1500);
  };

  const handleCheckNotificationAccess = () => {
    if (Platform.OS !== 'android') {
      Alert.alert('Solo Android', 'La lectura de notificaciones bancarias solo está disponible en Android con un development build.');
      return;
    }

    try {
      if (typeof NotificationListenerModule.getStatus === 'function') {
        const status = NotificationListenerModule.getStatus();

        if (!status.enabled) {
          Alert.alert(
            'Acceso necesario',
            'Para leer las notificaciones de tus bancos debes activar el "Acceso a notificaciones" para Pay Notifier.',
            [
              { text: 'Cancelar', style: 'cancel' },
              {
                text: 'Abrir ajustes',
                onPress: () => NotificationListenerModule.openSettings?.(),
              },
            ]
          );
          return;
        }

        if (!status.connected) {
          Alert.alert(
            'Servicio desconectado',
            'El permiso está concedido, pero Android no tiene enlazado el servicio de notificaciones.',
            [
              { text: 'Cancelar', style: 'cancel' },
              { text: 'Conectar', onPress: handleReconnect },
            ]
          );
          return;
        }

        Alert.alert(
          'Servicio funcionando',
          'Acceso concedido y servicio enlazado. Los cobros se guardarán automáticamente.'
        );
        return;
      }

      if (typeof NotificationListenerModule.isEnabled !== 'function') {
        Alert.alert('Módulo no disponible', 'Este build no incluye el lector de notificaciones. Genera un nuevo development build con el módulo actualizado.');
        return;
      }

      const enabled = NotificationListenerModule.isEnabled();
      if (enabled) {
        Alert.alert('Acceso concedido', 'Pay Notifier ya tiene acceso a las notificaciones. Los cobros de BNB, BMSC, Banco Unión, Banco Bisa, BCP Bolivia, Banco Económico y BancoSol, y de las billeteras Yape, Yasta, Altoke, ZAS, Tigo Money y YOLO se guardarán automáticamente.');
      } else {
        Alert.alert(
          'Acceso necesario',
          'Para leer las notificaciones de tus bancos debes activar el "Acceso a notificaciones" para Pay Notifier.',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Abrir ajustes', onPress: () => NotificationListenerModule.openSettings?.() },
          ]
        );
      }
    } catch (error) {
      console.warn('Error al verificar acceso a notificaciones', error);
      NotificationListenerModule.openSettings?.();
    }
  };

  const notificationStatusDescription = (() => {
    if (!notificationStatus) {
      return 'Actívalo para detectar cobros desde las apps de bancos y billeteras de Bolivia';
    }

    if (!notificationStatus.enabled) {
      return 'Permiso desactivado. Toca para abrirlo en los ajustes del sistema.';
    }

    if (!notificationStatus.connected) {
      return 'El permiso está concedido, pero el servicio no está enlazado. Toca para conectar.';
    }

    return 'Permiso concedido y servicio enlazado.';
  })();

  const notificationStatusPill = (() => {
    if (!notificationStatus) return null;

    if (!notificationStatus.enabled) {
      return <StatusPill label="Desactivado" tone="bad" />;
    }

    if (!notificationStatus.connected) {
      return <StatusPill label="Desconectado" tone="bad" />;
    }

    return <StatusPill label="Conectado" tone="good" />;
  })();

  return (
    <Screen>
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <ScreenHeader title="Ajustes" subtitle="Tema, avisos y detalles de la app" />

        <InfoBanner>
          El tema y los datos son locales. El anuncio por voz funciona incluso con la app cerrada;
          si no suena, revisa que tu teléfono tenga un motor de voz con español instalado y que el volumen de notificaciones esté activado.
        </InfoBanner>

        <Text style={[styles.sectionTitle, { color: colors.textSubtle }]}>Apariencia</Text>
        <View style={[styles.group, { backgroundColor: colors.surface, borderColor: colors.border }]}>
          {THEME_OPTIONS.map((option, index) => {
            const selected = mode === option.value;
            return (
              <Pressable
                key={option.value}
                onPress={() => setMode(option.value)}
                style={({ pressed }) => [
                  styles.themeRow,
                  index < THEME_OPTIONS.length - 1 && { borderBottomColor: colors.border, borderBottomWidth: StyleSheet.hairlineWidth },
                  { opacity: pressed ? 0.7 : 1 },
                ]}
              >
                <View style={styles.themeInfo}>
                  <Ionicons
                    name={option.value === 'dark' ? 'moon-outline' : option.value === 'light' ? 'sunny-outline' : 'phone-portrait-outline'}
                    size={18}
                    color={colors.text}
                  />
                  <Text style={[styles.themeLabel, { color: colors.text }]}>{option.label}</Text>
                </View>
                {selected ? <Ionicons name="checkmark" size={18} color={colors.primary} /> : null}
              </Pressable>
            );
          })}
        </View>

        <Text style={[styles.sectionTitle, { color: colors.textSubtle }]}>Notificaciones bancarias</Text>
        <View style={styles.group}>
          <SettingRow
            icon="notifications-outline"
            title="Acceso a notificaciones"
            description={notificationStatusDescription}
            action={notificationStatusPill}
            onPress={handleCheckNotificationAccess}
          />
          <SettingRow
            icon="scan-circle-outline"
            title="Bancos y billeteras detectados"
            description={'Bancos: BNB • BMSC • Banco Unión • Banco Bisa • BCP Bolivia • Banco Económico • BancoSol\nBilleteras: Yape • Yasta • Altoke • ZAS • Tigo Money • YOLO'}
            showChevron={false}
          />
          <SettingRow
            icon="volume-high-outline"
            title="Anunciar cobros por voz"
            description={
              speechSupported
                ? 'Escucha el monto apenas llega el pago, aunque la app esté cerrada'
                : 'Solo en Android con un development build'
            }
            showChevron={false}
            action={
              <Switch
                value={speechEnabled}
                onValueChange={handleToggleSpeech}
                disabled={!speechSupported}
                trackColor={{ false: colors.border, true: colors.primary }}
                thumbColor={colors.surface}
              />
            }
          />
          {speechDelaySupported ? (
            <View
              style={[
                styles.delayRow,
                { backgroundColor: colors.surface, borderColor: colors.border },
              ]}
            >
              <View style={styles.delayHeader}>
                <View style={[styles.iconWrap, { backgroundColor: colors.primarySoft }]}>
                  <Ionicons name="timer-outline" size={18} color={colors.primary} />
                </View>
                <View style={styles.rowText}>
                  <Text style={[styles.rowTitle, { color: colors.text }]}>
                    Retardo del anuncio
                  </Text>
                  <Text style={[styles.rowDescription, { color: colors.textMuted }]}>
                    Espera antes de hablar para no pisar el sonido del banco
                  </Text>
                </View>
              </View>
              <View style={styles.delayOptions}>
                {SPEECH_DELAY_OPTIONS.map((option) => (
                  <Chip
                    key={option.value}
                    label={option.label}
                    active={speechDelay === option.value}
                    onPress={() => handleChangeSpeechDelay(option.value)}
                  />
                ))}
              </View>
            </View>
          ) : null}
          <SettingRow
            icon="play-circle-outline"
            title="Probar voz"
            description={
              speechSupported
                ? 'Escucha cómo se anuncian los cobros: “20 bolivianos recibidos”'
                : 'Requiere un development build en Android'
            }
            onPress={handleTestSpeech}
            showChevron={false}
          />
        </View>
        {speechWarning ? (
          <Text style={[styles.hint, { color: colors.textMuted }]}>{speechWarning}</Text>
        ) : null}
        {speechSupported ? (
          <Text style={[styles.hint, { color: colors.textMuted }]}>
            La voz usa el volumen de notificaciones. En modo silencio o con notificaciones en
            cero no sonará.
          </Text>
        ) : null}

        <Text style={[styles.sectionTitle, { color: colors.textSubtle }]}>Acerca de</Text>
        <View style={styles.group}>
          <SettingRow icon="phone-portrait-outline" title={APP_NAME} description={`Moneda: ${CURRENCY}`} showChevron={false} />
          <SettingRow
            icon="person-circle-outline"
            title="Desarrollado por: Ismael Jancko"
            onPress={() => router.push('/developer')}
          />
        </View>

        <Text style={[styles.footerText, { color: colors.textSubtle }]}>
          Versión {APP_VERSION}
        </Text>
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: 16,
    paddingBottom: 32,
  },
  sectionTitle: {
    fontSize: 12,
    fontWeight: '600',
    letterSpacing: 0.8,
    textTransform: 'uppercase',
    marginTop: 8,
  },
  group: {
    borderRadius: 16,
    overflow: 'hidden',
    gap: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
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
  rowTitle: {
    fontSize: 15,
    fontWeight: '600',
  },
  rowDescription: {
    fontSize: 12.5,
    lineHeight: 18,
  },
  rowAction: {
    marginRight: 4,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  statusPillText: {
    fontSize: 11,
    fontWeight: '700',
  },
  delayRow: {
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderWidth: StyleSheet.hairlineWidth,
  },
  delayHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  delayOptions: {
    flexDirection: 'row',
    gap: 8,
    paddingLeft: 46,
  },
  themeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  themeInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  themeLabel: {
    fontSize: 15,
    fontWeight: '500',
  },
  footerText: {
    textAlign: 'center',
    fontSize: 12,
  },
  hint: {
    fontSize: 12.5,
    lineHeight: 18,
    paddingHorizontal: 4,
  },
});
