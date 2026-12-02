package com.yann.app

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.os.Build
import android.os.Bundle
import android.os.IBinder
import io.flutter.embedding.android.FlutterActivity
import io.flutter.embedding.engine.FlutterEngine
import io.flutter.plugin.common.MethodChannel
import me.leolin.shortcutbadger.ShortcutBadger

class MainActivity : FlutterActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
            splashScreen.setOnExitAnimationListener { it.remove() }
        }
        super.onCreate(savedInstanceState)
    }

    override fun configureFlutterEngine(flutterEngine: FlutterEngine) {
        super.configureFlutterEngine(flutterEngine)
        MethodChannel(flutterEngine.dartExecutor.binaryMessenger, "yann/systeme").setMethodCallHandler { call, result ->
            when (call.method) {
                // Chiffre sur l'icône (Samsung, Xiaomi, Huawei, Oppo, Vivo, Sony, HTC…).
                "pastille" -> {
                    val n = (call.argument<Int>("nombre") ?: 0).coerceAtLeast(0)
                    val ok = try {
                        if (n == 0) ShortcutBadger.removeCount(applicationContext) else ShortcutBadger.applyCount(applicationContext, n)
                    } catch (e: Exception) { false }
                    result.success(ok)
                }
                // Partage d'écran : Android exige un service au premier plan « projection média ».
                "ecranDebut" -> {
                    val i = Intent(this, ServiceEcran::class.java)
                    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) startForegroundService(i) else startService(i)
                    result.success(true)
                }
                "ecranFin" -> {
                    stopService(Intent(this, ServiceEcran::class.java))
                    result.success(true)
                }
                else -> result.notImplemented()
            }
        }
    }
}

/** Service au premier plan pendant le partage d'écran (notification « Partage d'écran en cours »). */
class ServiceEcran : Service() {
    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        val canal = "yann_partage_ecran"
        val nm = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            nm.createNotificationChannel(NotificationChannel(canal, "Partage d'écran", NotificationManager.IMPORTANCE_LOW))
        }
        val n: Notification = (if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, canal) else @Suppress("DEPRECATION") Notification.Builder(this))
            .setContentTitle("Partage d'écran en cours")
            .setContentText("Votre écran est visible par les participants de l'appel.")
            .setSmallIcon(R.drawable.ic_stat_yann)
            .setOngoing(true)
            .build()
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            startForeground(4711, n, ServiceInfo.FOREGROUND_SERVICE_TYPE_MEDIA_PROJECTION)
        } else {
            startForeground(4711, n)
        }
        return START_NOT_STICKY
    }
}
