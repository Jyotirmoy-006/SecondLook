package app.secondlook.guard

import android.app.Application
import android.app.NotificationChannel
import android.app.NotificationManager
import app.secondlook.guard.data.Store

class SecondLookApp : Application() {
    lateinit var store: Store
        private set

    override fun onCreate() {
        super.onCreate()
        store = Store(this)
        val channel = NotificationChannel(
            CHANNEL_ALERTS,
            getString(R.string.channel_alerts),
            NotificationManager.IMPORTANCE_HIGH,
        ).apply { description = getString(R.string.channel_alerts_desc) }
        getSystemService(NotificationManager::class.java).createNotificationChannel(channel)
    }

    companion object {
        const val CHANNEL_ALERTS = "scam_alerts"
    }
}
