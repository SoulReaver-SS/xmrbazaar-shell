package app.bazaarshell

import android.app.Application

/** Only here so that a crash gets into the log before the app closes, if you keep one. Nothing is sent anywhere. */
class App : Application() {
    override fun onCreate() {
        super.onCreate()
        val usual = Thread.getDefaultUncaughtExceptionHandler()
        Thread.setDefaultUncaughtExceptionHandler { thread, error ->
            runCatching { Logbook.crash(this, error) }
            usual?.uncaughtException(thread, error)
        }
    }
}
