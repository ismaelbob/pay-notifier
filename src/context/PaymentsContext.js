import { useSQLiteContext } from 'expo-sqlite';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { Platform } from 'react-native';

import { insertPayment, listPayments } from '../db/paymentsRepository';
import NotificationListenerModule from '../../modules/notification-listener';
import { parseBankNotification } from '../utils/notificationParser';
import { sortPaymentsDesc } from '../utils/payments';

const PaymentsContext = createContext({
  payments: [],
  isLoading: true,
  error: null,
  reload: async () => {},
  addPaymentFromNotification: async () => {},
});

export function PaymentsProvider({ children }) {
  const db = useSQLiteContext();
  const [payments, setPayments] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // El orden de las pantallas no depende de cómo se hayan insertado los
  // cobros: siempre se exponen del más reciente al más antiguo.
  const sortedPayments = useMemo(() => sortPaymentsDesc(payments), [payments]);

  const load = useCallback(async () => {
    try {
      const stored = await listPayments(db);
      setPayments(stored);
      setError(null);
    } catch (cause) {
      console.warn('No se pudieron cargar los cobros', cause);
      setError('No se pudieron cargar los cobros guardados.');
    }
  }, [db]);

  useEffect(() => {
    let active = true;

    listPayments(db)
      .then((stored) => {
        if (!active) return;
        setPayments(stored);
        setError(null);
      })
      .catch((cause) => {
        console.warn('No se pudieron cargar los cobros', cause);
        if (active) setError('No se pudieron cargar los cobros guardados.');
      })
      .finally(() => {
        if (active) setIsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [db]);

  const reload = useCallback(async () => {
    setIsLoading(true);
    await load();
    setIsLoading(false);
  }, [load]);

  const addPaymentFromNotification = useCallback(async (parsed) => {
    const payment = {
      id: `notif-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      sender: parsed.sender,
      bank: parsed.bank,
      amount: parsed.amount,
      receivedAt: parsed.receivedAt,
      reference: parsed.reference || null,
      sourceKey: parsed.sourceKey || null,
    };

    const { payment: stored, inserted } = await insertPayment(db, payment);

    // `source_key` es único: si la notificación ya estaba guardada, la
    // inserción se ignora y no se vuelve a mostrar.
    if (inserted) {
      setPayments((current) => {
        if (current.some((p) => p.id === stored.id)) return current;
        return [...current, stored];
      });
    }

    return { payment: stored, inserted };
  }, [db]);

  const value = useMemo(
    () => ({
      payments: sortedPayments,
      isLoading,
      error,
      reload,
      addPaymentFromNotification,
    }),
    [sortedPayments, isLoading, error, reload, addPaymentFromNotification]
  );

  return <PaymentsContext.Provider value={value}>{children}</PaymentsContext.Provider>;
}

export function usePayments() {
  return useContext(PaymentsContext);
}

// Hook to listen for bank notifications and auto-add payments

export function useBankNotificationListener() {
  const { addPaymentFromNotification, isLoading } = usePayments();

  const handlePayload = useCallback(
    async (payload) => {
      const pendingId = payload?.pendingId;

      try {
        const parsed = parseBankNotification(payload);

        // `null` significa que la notificación no es un cobro: se confirma
        // igual para no reintentarla en cada arranque.
        if (parsed) {
          // El ID nativo incluye postedTime y la clave de la notificación, así que
          // distingue dos cobros iguales recibidos cerca en el tiempo. Usarlo como
          // source_key evita que la ventana de 2 minutos de buildSourceKey() los
          // fusione al insertar en la base de datos.
          const sourceKey =
            pendingId && !parsed.reference ? `pending:${pendingId}` : parsed.sourceKey;
          await addPaymentFromNotification({ ...parsed, sourceKey });
        }

        if (pendingId) {
          NotificationListenerModule.removePendingNotifications([pendingId]);
        }
      } catch (cause) {
        // Sin confirmar: la notificación sigue pendiente y se reintenta luego.
        console.warn('No se pudo procesar la notificación del banco', cause);
      }
    },
    [addPaymentFromNotification]
  );

  useEffect(() => {
    if (Platform.OS !== 'android') return undefined;
    // Espera a que la lista inicial esté cargada para no pisar el estado.
    if (isLoading) return undefined;
    if (typeof NotificationListenerModule.addListener !== 'function') return undefined;

    let active = true;

    const subscription = NotificationListenerModule.addListener('onBankNotification', (payload) => {
      handlePayload(payload);
    });

    // Recupera lo capturado mientras la app estaba cerrada o en segundo plano.
    // Se hace después de adjuntar el listener para no perder eventos que lleguen
    // durante la lectura; el `source_key` evita insertarlos dos veces.
    (async () => {
      try {
        const pending = NotificationListenerModule.getPendingNotifications();

        for (const payload of pending) {
          if (!active) return;
          await handlePayload(payload);
        }
      } catch (cause) {
        console.warn('No se pudieron leer las notificaciones pendientes', cause);
      }
    })();

    return () => {
      active = false;
      if (subscription && typeof subscription.remove === 'function') {
        subscription.remove();
      }
    };
  }, [handlePayload, isLoading]);
}
