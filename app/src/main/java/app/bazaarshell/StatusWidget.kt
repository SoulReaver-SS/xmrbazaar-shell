package app.bazaarshell

import android.app.PendingIntent
import android.appwidget.AppWidgetManager
import android.appwidget.AppWidgetProvider
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.widget.RemoteViews
import androidx.core.graphics.ColorUtils
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager

/** Home screen widget with what the last check found. It never checks by itself. */
class StatusWidget : AppWidgetProvider() {
    override fun onUpdate(context: Context, manager: AppWidgetManager, ids: IntArray) = update(context)

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != CHECK) return super.onReceive(context, intent)
        WorkManager.getInstance(context).enqueueUniqueWork(
            "widget", ExistingWorkPolicy.KEEP,
            OneTimeWorkRequestBuilder<AlertWorker>()
                .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
                .build()
        )
    }

    companion object {
        private const val CHECK = "app.bazaarshell.CHECK"

        fun component(context: Context) = ComponentName(context, StatusWidget::class.java)

        /** Draws it from what the last check wrote down. Called after each check and when the theme changes. */
        fun update(context: Context) {
            val manager = AppWidgetManager.getInstance(context) ?: return
            val ids = manager.getAppWidgetIds(component(context))
            if (ids.isEmpty()) return
            val prefs = Prefs(context)
            val theme = prefs.theme
            val faint = ColorUtils.blendARGB(theme.text, theme.surface, 0.3f)
            val status = prefs.status
            val views = RemoteViews(context.packageName, R.layout.widget_status).apply {
                setInt(R.id.box, "setColorFilter", theme.surface)
                fun cell(value: Int, label: Int, shown: String, news: Boolean) {
                    setTextViewText(value, shown)
                    setTextColor(value, if (news) theme.accent else theme.text)
                    setTextColor(label, faint)
                }
                cell(R.id.messages, R.id.messages_label, if (status == null) "?" else if (status.messages) "New" else "0", status?.messages == true)
                cell(R.id.orders, R.id.orders_label, status?.orders?.toString() ?: "?", (status?.orders ?: 0) > 0)
                cell(R.id.other, R.id.other_label, status?.other?.toString() ?: "?", (status?.other ?: 0) > 0)
                setTextViewText(R.id.checked, if (prefs.accountOff) "Off, see Dev in the settings" else if (status == null) "Tap to check now" else "${prefs.lastCheck.substringBefore(": ")}, tap to check now")
                setTextColor(R.id.checked, faint)
                setOnClickPendingIntent(R.id.messages_cell, Alerts.openIntent(context, "${Alerts.SITE}/messenger/"))
                setOnClickPendingIntent(R.id.orders_cell, Alerts.openIntent(context, "${Alerts.SITE}/notifications/"))
                setOnClickPendingIntent(R.id.other_cell, Alerts.openIntent(context, "${Alerts.SITE}/notifications/"))
                setOnClickPendingIntent(
                    R.id.checked,
                    PendingIntent.getBroadcast(context, 0, Intent(CHECK).setComponent(component(context)), PendingIntent.FLAG_IMMUTABLE)
                )
            }
            manager.updateAppWidget(ids, views)
        }
    }
}
