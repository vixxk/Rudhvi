package com.rudhvi.app

import android.app.Activity
import android.app.PendingIntent
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.media.AudioAttributes
import android.media.MediaPlayer
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.VibrationEffect
import android.os.Vibrator
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.WindowManager
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import com.facebook.drawee.backends.pipeline.Fresco
import com.facebook.drawee.generic.RoundingParams
import com.facebook.drawee.view.SimpleDraweeView
import org.json.JSONObject

/**
 * The WhatsApp-style incoming-call screen shown by the full-screen intent.
 *
 * Renders a compact card at the top ~10-15% of the screen (just below the
 * notification bar) with the caller's avatar, "Incoming Audio/Video Call",
 * the caller's name and Accept / Decline buttons. While it is visible it plays
 * the bundled ringtone in a loop (a notification sound only plays once, which
 * is not a ringtone) and vibrates.
 *
 * The activity is also the target of the notification's Accept/Decline action
 * buttons: when it receives an intent with [IncomingCallNotifications.EXTRA_ACTION]
 * it performs that action immediately (Accept/Open launch MainActivity — cold
 * start if the app was killed; Decline forwards to JS when the app is alive)
 * instead of showing the UI.
 */
class IncomingCallActivity : Activity() {

    private var ringtonePlayer: MediaPlayer? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        IncomingCallNotifications.registerActivity(this)

        val payloadStr = intent.getStringExtra(IncomingCallNotifications.EXTRA_PAYLOAD)
        if (payloadStr == null) {
            finish()
            return
        }
        val payload = JSONObject(payloadStr)
        val action = intent.getStringExtra(IncomingCallNotifications.EXTRA_ACTION)

        if (action != null) {
            // Tapped an Accept/Decline/Open action button (or re-delivered intent).
            IncomingCallNotifications.handleCardAction(this, action, payload)
            finish()
            return
        }

        // Wake + show over the lock screen / any app (like a real phone call).
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
            setShowWhenLocked(true)
            setTurnScreenOn(true)
        }
        window.addFlags(
            WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_TURN_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON or
                WindowManager.LayoutParams.FLAG_DISMISS_KEYGUARD
        )
        window.statusBarColor = Color.TRANSPARENT
        window.setLayout(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.MATCH_PARENT)

        setContentView(buildUi(payload))
        startRinging(payload)
        startVibrating()

        // The notification channel plays the ringtone sound once for the
        // heads-up fallback. Now that IncomingCallActivity is open and playing
        // its own looping ringtone, re-post the notification silently so the
        // channel sound stops and doesn't overlap.
        silenceChannelNotification(payload)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        val action = intent.getStringExtra(IncomingCallNotifications.EXTRA_ACTION)
        val payloadStr = intent.getStringExtra(IncomingCallNotifications.EXTRA_PAYLOAD)
        if (action != null && payloadStr != null) {
            IncomingCallNotifications.handleCardAction(this, action, JSONObject(payloadStr))
            finish()
        }
    }

    override fun onStop() {
        super.onStop()
        stopRinging()
        stopVibrating()
    }

    override fun onDestroy() {
        stopRinging()
        stopVibrating()
        IncomingCallNotifications.registerActivity(null)
        super.onDestroy()
    }

    // ── Ringtone + vibration ─────────────────────────────────────

    private fun startRinging(payload: JSONObject) {
        val customUrl = payload.optString("customRingtoneUrl")
        if (customUrl.isNotBlank()) {
            try {
                val parsed = Uri.parse(customUrl)
                if (parsed.scheme == "http" || parsed.scheme == "https") {
                    ringtonePlayer = MediaPlayer().apply {
                        setAudioAttributes(
                            AudioAttributes.Builder()
                                .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                                .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                                .build()
                        )
                        setDataSource(this@IncomingCallActivity, parsed)
                        isLooping = true
                        setOnErrorListener { _, _, _ ->
                            playBundledRingtone()
                            true
                        }
                        setOnPreparedListener { start() }
                        prepareAsync()
                    }
                    return
                }
            } catch (e: Exception) {
                // Fall back to bundled ringtone
            }
        }
        playBundledRingtone()
    }

    private fun playBundledRingtone() {
        try {
            stopRinging()
            val uri = IncomingCallNotifications.getBundledRingtoneUri(this)
            ringtonePlayer = MediaPlayer().apply {
                setAudioAttributes(
                    AudioAttributes.Builder()
                        .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                        .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                        .build()
                )
                setDataSource(this@IncomingCallActivity, uri)
                isLooping = true
                prepare()
                start()
            }
        } catch (e: Exception) {
            // Final fallback to system default ringtone
            try {
                val defaultUri = android.media.RingtoneManager.getDefaultUri(android.media.RingtoneManager.TYPE_RINGTONE)
                ringtonePlayer = MediaPlayer().apply {
                    setAudioAttributes(
                        AudioAttributes.Builder()
                            .setUsage(AudioAttributes.USAGE_NOTIFICATION_RINGTONE)
                            .setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION)
                            .build()
                    )
                    setDataSource(this@IncomingCallActivity, defaultUri)
                    isLooping = true
                    prepare()
                    start()
                }
            } catch (_: Exception) {
                ringtonePlayer = null
            }
        }
    }

    private fun stopRinging() {
        try {
            ringtonePlayer?.stop()
        } catch (e: Exception) {
            // ignore
        }
        ringtonePlayer?.release()
        ringtonePlayer = null
    }

    private fun startVibrating() {
        try {
            val vibrator = getSystemService(VIBRATOR_SERVICE) as Vibrator
            val pattern = longArrayOf(0, 1000, 1000)
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                vibrator.vibrate(VibrationEffect.createWaveform(pattern, 0))
            } else {
                @Suppress("DEPRECATION")
                vibrator.vibrate(pattern, 0)
            }
        } catch (e: Exception) {
            // ignore
        }
    }

    private fun stopVibrating() {
        try {
            val vibrator = getSystemService(VIBRATOR_SERVICE) as Vibrator
            vibrator.cancel()
        } catch (e: Exception) {
            // ignore
        }
    }

    /**
     * Re-posts the call notification silently to cut the channel's one-shot
     * ringtone sound. The activity's MediaPlayer loop is already running, so
     * we don't want both playing at once.
     */
    private fun silenceChannelNotification(payload: JSONObject) {
        try {
            val callerName = payload.optString("callerName", "Rudhvi")
            val callType = payload.optString("callType", "audio")
            val title = "Incoming ${if (callType == "video") "Video" else "Audio"} Call"

            val openPending = PendingIntent.getActivity(
                this, 102,
                IncomingCallNotifications.buildMainActivityIntent(this, IncomingCallNotifications.ACTION_OPEN, payload),
                PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
            )

            val builder = NotificationCompat.Builder(this, IncomingCallNotifications.CHANNEL_ID)
                .setSmallIcon(R.mipmap.ic_launcher)
                .setContentTitle(title)
                .setContentText("$callerName is calling you")
                .setCategory(NotificationCompat.CATEGORY_CALL)
                .setPriority(NotificationCompat.PRIORITY_MAX)
                .setVisibility(NotificationCompat.VISIBILITY_PUBLIC)
                .setAutoCancel(false)
                .setOngoing(true)
                .setSilent(true)
                .setContentIntent(openPending)
                .setColor(0xFFA855F7.toInt())

            NotificationManagerCompat.from(this).notify(IncomingCallNotifications.NOTIFICATION_ID, builder.build())
        } catch (e: Exception) {
            // Silencing failed — the channel sound will play its one-shot and stop.
        }
    }

    // ── UI ───────────────────────────────────────────────────────

    private fun buildUi(payload: JSONObject): View {
        val callerName = payload.optString("callerName", "Devotee")
        val callType = payload.optString("callType", "audio")
        val isVideo = callType == "video"
        val dp = resources.displayMetrics.density
        val screenWidth = resources.displayMetrics.widthPixels
        val screenHeight = resources.displayMetrics.heightPixels

        val keyguardManager = getSystemService(KEYGUARD_SERVICE) as? android.app.KeyguardManager
        val isLocked = keyguardManager?.isKeyguardLocked == true

        val root = FrameLayout(this).apply {
            setBackgroundColor(if (isLocked) 0xEB120406.toInt() else Color.TRANSPARENT)
        }

        // Top floating overlay card styled with Rudhvi deep maroon + gold
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            val padH = (16 * dp).toInt()
            val padV = (16 * dp).toInt()
            setPadding(padH, padV, padH, padV)
            background = GradientDrawable(
                GradientDrawable.Orientation.TOP_BOTTOM,
                intArrayOf(0xFA2B070C.toInt(), 0xFA1B0508.toInt())
            ).apply {
                cornerRadius = 22 * dp
                setStroke((1.5f * dp).toInt(), 0xFFD99426.toInt())
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.LOLLIPOP) {
                elevation = 18 * dp
            }
        }

        // Header strip inside floating card: logo + incoming call pill
        val topStrip = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }

        val brandRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
        }
        val logoImage = android.widget.ImageView(this).apply {
            scaleType = android.widget.ImageView.ScaleType.FIT_CENTER
            try {
                var resId = resources.getIdentifier("rudhvi_logo", "drawable", packageName)
                if (resId == 0) {
                    resId = resources.getIdentifier("mingo_logo", "drawable", packageName)
                }
                if (resId != 0) {
                    setImageResource(resId)
                }
            } catch (_: Exception) {}
        }
        brandRow.addView(logoImage, LinearLayout.LayoutParams((20 * dp).toInt(), (20 * dp).toInt()))

        val brandText = TextView(this).apply {
            text = "RUDHVI"
            setTextColor(0xFFF3C669.toInt())
            textSize = 11f
            typeface = Typeface.DEFAULT_BOLD
            letterSpacing = 0.08f
            setPadding((6 * dp).toInt(), 0, 0, 0)
        }
        brandRow.addView(brandText)

        topStrip.addView(
            brandRow,
            LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f)
        )

        val typePill = TextView(this).apply {
            text = if (isVideo) "● Video Call" else "● Audio Call"
            setTextColor(0xFF4ADE80.toInt())
            textSize = 11.5f
            typeface = Typeface.DEFAULT_BOLD
            setPadding((10 * dp).toInt(), (4 * dp).toInt(), (10 * dp).toInt(), (4 * dp).toInt())
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = 12 * dp
                setColor(0x2210B981)
                setStroke((1 * dp).toInt(), 0x5510B981)
            }
        }
        topStrip.addView(typePill)
        card.addView(topStrip, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        // Caller info row: Avatar + Name + Subtitle
        val infoRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            setPadding(0, (14 * dp).toInt(), 0, (16 * dp).toInt())
        }

        val avatarSizePx = (60 * dp).toInt()
        val avatarView = buildAvatar(callerName, avatarSizePx, dp, payload.optString("callerPhoto"))
        infoRow.addView(avatarView, LinearLayout.LayoutParams(avatarSizePx, avatarSizePx))

        val textCol = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding((14 * dp).toInt(), 0, 0, 0)
        }
        val nameView = TextView(this).apply {
            text = callerName
            setTextColor(Color.WHITE)
            textSize = 19f
            typeface = Typeface.DEFAULT_BOLD
            maxLines = 1
        }
        val subtitleView = TextView(this).apply {
            text = if (isVideo) "Incoming video consultation..." else "Incoming audio consultation..."
            setTextColor(0xFFD6C7C2.toInt())
            textSize = 13f
            maxLines = 1
            setPadding(0, (3 * dp).toInt(), 0, 0)
        }
        textCol.addView(nameView)
        textCol.addView(subtitleView)
        infoRow.addView(textCol, LinearLayout.LayoutParams(0, ViewGroup.LayoutParams.WRAP_CONTENT, 1f))
        card.addView(infoRow, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        // Action row: Decline + Accept pill buttons
        val btnRow = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
        }

        val declineBtn = TextView(this).apply {
            text = "✕  Decline"
            setTextColor(Color.WHITE)
            textSize = 14.5f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = 14 * dp
                setColor(0xFFDC2626.toInt())
            }
            setOnClickListener {
                IncomingCallNotifications.handleCardAction(
                    this@IncomingCallActivity,
                    IncomingCallNotifications.ACTION_DECLINE,
                    payload
                )
                finish()
            }
        }
        val acceptBtn = TextView(this).apply {
            text = if (isVideo) "📹  Accept" else "📞  Accept"
            setTextColor(Color.WHITE)
            textSize = 14.5f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
            background = GradientDrawable().apply {
                shape = GradientDrawable.RECTANGLE
                cornerRadius = 14 * dp
                setColor(0xFF15803D.toInt())
            }
            setOnClickListener {
                IncomingCallNotifications.handleCardAction(
                    this@IncomingCallActivity,
                    IncomingCallNotifications.ACTION_ACCEPT,
                    payload
                )
                finish()
            }
        }

        val btnHeight = (46 * dp).toInt()
        val declineParams = LinearLayout.LayoutParams(0, btnHeight, 1f).apply {
            marginEnd = (8 * dp).toInt()
        }
        val acceptParams = LinearLayout.LayoutParams(0, btnHeight, 1f).apply {
            marginStart = (8 * dp).toInt()
        }
        btnRow.addView(declineBtn, declineParams)
        btnRow.addView(acceptBtn, acceptParams)
        card.addView(btnRow, LinearLayout.LayoutParams(ViewGroup.LayoutParams.MATCH_PARENT, ViewGroup.LayoutParams.WRAP_CONTENT))

        val cardMarginH = (screenWidth * 0.04f).toInt()
        val cardParams = FrameLayout.LayoutParams(
            FrameLayout.LayoutParams.MATCH_PARENT,
            FrameLayout.LayoutParams.WRAP_CONTENT
        ).apply {
            leftMargin = cardMarginH
            rightMargin = cardMarginH
            topMargin = if (isLocked) (screenHeight * 0.14f).toInt() else (screenHeight * 0.055f).toInt()
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
        }
        root.addView(card, cardParams)

        return root
    }

    private fun buildAvatar(name: String, sizePx: Int, dp: Float, photoUrl: String): View {
        val ring = FrameLayout(this)
        ring.background = GradientDrawable().apply {
            shape = GradientDrawable.OVAL
            setColor(0xFF2B070C.toInt())
            setStroke((2 * dp).toInt(), 0xFFD99426.toInt())
        }
        val innerSize = (sizePx * 0.90f).toInt()

        val circle = FrameLayout(this).apply {
            background = GradientDrawable().apply {
                shape = GradientDrawable.OVAL
                setColor(0xFF4A0D12.toInt())
            }
        }
        val letter = TextView(this).apply {
            text = name.firstOrNull()?.uppercase() ?: "?"
            setTextColor(0xFFF3C669.toInt())
            textSize = 22f
            typeface = Typeface.DEFAULT_BOLD
            gravity = Gravity.CENTER
        }
        circle.addView(letter, FrameLayout.LayoutParams(innerSize, innerSize, Gravity.CENTER))

        if (photoUrl.isNotBlank()) {
            try {
                if (!Fresco.hasBeenInitialized()) {
                    Fresco.initialize(this)
                }
                val photo = SimpleDraweeView(this).apply {
                    hierarchy?.setRoundingParams(RoundingParams.asCircle())
                }
                photo.setImageURI(Uri.parse(photoUrl))
                circle.addView(photo, FrameLayout.LayoutParams(innerSize, innerSize, Gravity.CENTER))
            } catch (_: Exception) {}
        }

        ring.addView(circle, FrameLayout.LayoutParams(innerSize, innerSize, Gravity.CENTER))
        return ring
    }
}
