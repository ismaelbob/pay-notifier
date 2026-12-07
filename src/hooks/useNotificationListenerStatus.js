import { useCallback, useEffect, useState } from 'react';
import { Platform } from 'react-native';

import NotificationListenerModule from '../../modules/notification-listener';

export const notificationStatusSupported =
  Platform.OS === 'android' &&
  (typeof NotificationListenerModule.getStatus === 'function' ||
    typeof NotificationListenerModule.isEnabled === 'function');

/**
 * Lee el estado real del servicio nativo de notificaciones.
 *
 * En builds antiguos, sin `getStatus`, se usa `isEnabled` y se asume conectado
 * para no mostrar un aviso falso de desconexión.
 */
export function readNotificationListenerStatus() {
  if (Platform.OS !== 'android') return null;

  try {
    if (typeof NotificationListenerModule.getStatus === 'function') {
      return NotificationListenerModule.getStatus() ?? null;
    }

    if (typeof NotificationListenerModule.isEnabled === 'function') {
      return { enabled: NotificationListenerModule.isEnabled(), connected: true };
    }
  } catch (cause) {
    console.warn('No se pudo consultar el estado del servicio de notificaciones', cause);
  }

  return null;
}

/**
 * `pollMs > 0` refresca automáticamente; con 0 solo se actualiza al montar o
 * cuando se llama a `refresh()`.
 */
export function useNotificationListenerStatus({ pollMs = 0 } = {}) {
  const [status, setStatus] = useState(() => readNotificationListenerStatus());

  const refresh = useCallback(() => {
    setStatus(readNotificationListenerStatus());
  }, []);

  useEffect(() => {
    if (!notificationStatusSupported) return undefined;

    // El primer refresco se difiere para no encadenar renders al montar.
    const initial = setTimeout(refresh, 0);
    if (!pollMs) return () => clearTimeout(initial);

    const id = setInterval(refresh, pollMs);
    return () => {
      clearTimeout(initial);
      clearInterval(id);
    };
  }, [pollMs, refresh]);

  return { status, refresh, supported: notificationStatusSupported };
}
