package com.rudhvi.app.notification

import androidx.annotation.Keep
import com.rudhvi.app.IncomingCallNotifications
import com.onesignal.notifications.INotificationReceivedEvent
import com.onesignal.notifications.INotificationServiceExtension
import org.json.JSONObject

/**
 * OneSignal Android Notification Service Extension.
 *
 * Intercepts push notifications before OneSignal displays them so incoming
 * audio/video calls show the WhatsApp-style full-screen card with a looping
 * ringtone even while the app is backgrounded or killed (the in-app
 * IncomingCallPopup already handles the foreground case).
 *
 * - `incoming_call`: replaces OneSignal's plain notification with our card.
 * - `call_cancelled`: the caller gave up — stop ringing and dismiss the card.
 * - anything else: left untouched, OneSignal displays it normally.
 *
 * Requires @Keep so R8 (minify is enabled in release builds) does not rename
 * the class — OneSignal resolves it by name via the manifest meta-data.
 */
@Keep
class IncomingCallNotificationService : INotificationServiceExtension {

    override fun onNotificationReceived(event: INotificationReceivedEvent) {
        val type: String
        try {
            type = event.notification.additionalData?.optString("type", "") ?: ""
        } catch (e: Exception) {
            return // Let OneSignal display normally.
        }
        val isIncoming = type == "incoming_call"
        val isCancel = type == "call_cancelled" || type == "call_ended" || type == "call_rejected" || type == "call_auto_ended"
        if (!isIncoming && !isCancel) return

        // We own these notifications from here on.
        event.preventDefault()

        try {
            val data = event.notification.additionalData
            when {
                isIncoming -> {
                    if (data == null) return
                    val payload = JSONObject()
                    for (key in INCOMING_CALL_KEYS) {
                        if (data.has(key) && !data.isNull(key)) {
                            payload.put(key, data.opt(key))
                        }
                    }
                    if (!payload.has("callId") && payload.has("sessionId")) {
                        payload.put("callId", payload.optString("sessionId"))
                    }
                    if (!payload.has("callId")) return
                    if (IncomingCallNotifications.appInForeground) {
                        IncomingCallNotifications.emitActionToJs?.invoke("show", payload.toString())
                        return
                    }
                    IncomingCallNotifications.showIncomingCall(event.context, payload)
                }
                isCancel -> {
                    IncomingCallNotifications.stopIncomingCall(event.context)
                    if (IncomingCallNotifications.appInForeground && data != null) {
                        IncomingCallNotifications.emitActionToJs?.invoke("cancel", data.toString())
                    }
                }
            }
        } catch (e: Exception) {
            // Never crash the notification pipeline; the push is simply dropped.
        }
    }

    private companion object {
        val INCOMING_CALL_KEYS = arrayOf(
            "callId", "sessionId", "roomId", "callerId", "callerName", "avatarIndex", "gender",
            "callerPhoto", "callType", "ratePerMin", "customRingtoneUrl",
            "agoraAppId", "agoraToken", "agoraChannel", "agoraUid", "rejectUrl", "baseUrl"
        )
    }
}
