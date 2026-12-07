package expo.modules.notificationlistener

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.util.Log
import androidx.core.app.NotificationManagerCompat
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

class NotificationListenerModule : Module() {
  companion object {
    @Volatile
    var instance: NotificationListenerModule? = null

    private const val TAG = "NotificationListenerModule"
  }

  override fun definition() = ModuleDefinition {
    Name("NotificationListener")

    Events("onBankNotification")

    OnCreate {
      instance = this@NotificationListenerModule
    }

    OnDestroy {
      if (instance == this@NotificationListenerModule) {
        instance = null
      }
    }

    Function("isEnabled") {
      val context = appContext.reactContext ?: return@Function false
      isNotificationAccessEnabled(context)
    }

    // Estado real del servicio, más allá del permiso marcado en Ajustes.
    Function("getStatus") {
      val context = appContext.reactContext ?: return@Function emptyMap<String, Any?>()
      mapOf(
        "enabled" to isNotificationAccessEnabled(context),
        "connected" to BankNotificationListenerService.isConnected
      )
    }

    // Reconexión manual desde Ajustes cuando el servicio quedó desenlazado.
    Function("requestRebind") {
      val context = appContext.reactContext ?: return@Function false
      requestListenerRebind(context)
    }

    Function("requestPermission") {
      // `Function` sin argumentos espera `Any?`: un return sin valor devuelve
      // Unit y Kotlin no lo convierte implícitamente.
      val context = appContext.reactContext ?: return@Function null
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("openSettings") {
      val context = appContext.reactContext ?: return@Function null
      val intent = Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS)
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      context.startActivity(intent)
    }

    Function("setEnabledBanks") { banks: List<String> ->
      // Banks are filtered in the service; method kept for API parity
      banks
    }

    // Notificaciones capturadas mientras el runtime de JS no estaba activo.
    Function("getPendingNotifications") {
      val context = appContext.reactContext ?: return@Function emptyList<Map<String, Any?>>()
      BankNotificationStore.all(context).map { payloadToMap(it) }
    }

    // Confirma que una notificación pendiente ya fue procesada por JS.
    Function("removePendingNotifications") { ids: List<String> ->
      val context = appContext.reactContext ?: return@Function
      BankNotificationStore.remove(context, ids)
    }

    // --- Anuncio por voz ---

    Function("isSpeechEnabled") {
      val context = appContext.reactContext ?: return@Function true
      SpeechPreferences.isEnabled(context)
    }

    Function("setSpeechEnabled") { enabled: Boolean ->
      val context = appContext.reactContext ?: return@Function false
      SpeechPreferences.setEnabled(context, enabled)
      enabled
    }

    // Retardo configurable (0.5 s, 1 s o 1.5 s) para no pisar el tono del banco.
    Function("getSpeechDelayMs") {
      val context = appContext.reactContext ?: return@Function SpeechPreferences.DEFAULT_DELAY_MS.toInt()
      SpeechPreferences.getDelayMs(context).toInt()
    }

    Function("setSpeechDelayMs") { delayMs: Int ->
      val context = appContext.reactContext ?: return@Function SpeechPreferences.DEFAULT_DELAY_MS.toInt()
      SpeechPreferences.setDelayMs(context, delayMs.toLong())
      SpeechPreferences.getDelayMs(context).toInt()
    }

    // Botón "Probar voz": usa el mismo motor que el servicio.
    Function("speakSample") {
      val context = appContext.reactContext ?: return@Function null
      PaymentAnnouncer.getInstance(context).speakSample()
      null
    }

    // Estado del motor de voz para avisar en Ajustes si falta el idioma.
    Function("getSpeechStatus") {
      val context = appContext.reactContext ?: return@Function emptyMap<String, Any?>()
      PaymentAnnouncer.getInstance(context).status()
    }
  }

  fun sendBankNotification(payload: BankNotificationPayload) {
    sendEvent("onBankNotification", payloadToMap(payload))
  }

  private fun isNotificationAccessEnabled(context: Context): Boolean =
    NotificationManagerCompat.getEnabledListenerPackages(context).contains(context.packageName)

  private fun requestListenerRebind(context: Context): Boolean =
    try {
      NotificationListenerService.requestRebind(
        ComponentName(context, BankNotificationListenerService::class.java)
      )
      true
    } catch (cause: Throwable) {
      Log.w(TAG, "No se pudo solicitar la reconexión del servicio", cause)
      false
    }

  private fun payloadToMap(payload: BankNotificationPayload): Map<String, Any?> = mapOf(
    "appPackage" to payload.appPackage,
    "bank" to payload.bank,
    "title" to payload.title,
    "text" to payload.text,
    "subText" to payload.subText,
    "bigText" to payload.bigText,
    "postedTime" to payload.postedTime,
    "pendingId" to payload.pendingId.ifEmpty { null }
  )
}
