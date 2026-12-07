import { NativeModule } from 'expo';
import type {
  NotificationListenerEvents,
  NotificationListenerStatus,
  NotificationPayload,
  SpeechStatus,
} from './NotificationListener.types';

class NotificationListenerModule extends NativeModule<NotificationListenerEvents> {
  isEnabled() {
    return false;
  }
  requestPermission() {
    // Not supported on web
  }
  openSettings() {
    // Not supported on web
  }
  setEnabledBanks() {
    // Not supported on web
  }
  getPendingNotifications(): NotificationPayload[] {
    return [];
  }
  removePendingNotifications() {
    // Not supported on web
  }
  getStatus(): NotificationListenerStatus {
    return {
      enabled: false,
      connected: false,
    };
  }
  requestRebind() {
    return false;
  }
  isSpeechEnabled() {
    return false;
  }
  setSpeechEnabled() {
    return false;
  }
  speakSample() {
    // Not supported on web
  }
  getSpeechDelayMs() {
    return 1000;
  }
  setSpeechDelayMs() {
    return 1000;
  }
  getSpeechStatus(): SpeechStatus {
    return {
      enabled: false,
      available: false,
      initializing: false,
      spanishVoice: false,
      language: null,
      engine: null,
    };
  }
}

export default new NotificationListenerModule();
export type {
  NotificationPayload,
  NotificationListenerStatus,
  NotificationListenerEvents,
  SpeechStatus,
} from './NotificationListener.types';
