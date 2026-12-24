package app.bazaarshell

import android.content.Context
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONException
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/**
 * Tells you when a newer version of the app is out. It asks GitHub, where the versions are published, once a day. That is
 * the only time the app itself talks to anyone but XmrBazaar, and you can turn it off. It installs nothing.
 */
object Updates {
    private const val RELEASES = "SoulReaver-SS/xmrbazaar-shell/releases/latest"
    const val PAGE = "https://github.com/$RELEASES"
    private const val DAY = 24 * 3_600_000L
    private val NUMBER = Regex("\\d+(\\.\\d+)+")

    /** The number in a version's name, as in v0.1.46-alpha. */
    fun number(name: String): String? = NUMBER.find(name)?.value

    fun isNewer(latest: String, mine: String): Boolean {
        val a = latest.split('.').map(String::toInt)
        val b = mine.split('.').map(String::toInt)
        val at = a.indices.firstOrNull { a[it] != b.getOrElse(it) { 0 } } ?: return false
        return a[at] > b.getOrElse(at) { 0 }
    }

    fun mine(context: Context): String = number(context.packageManager.getPackageInfo(context.packageName, 0).versionName.orEmpty()) ?: "0"

    /** The version that is out, or null while you have the newest one. */
    fun waiting(context: Context, prefs: Prefs): String? = prefs.versionOut?.takeIf { prefs.newVersion && isNewer(it, mine(context)) }

    /**
     * Alerts once about each version.
     * @param now also when the last time was less than a day ago
     * @return a line for the settings, or null when it did not ask
     */
    suspend fun look(context: Context, now: Boolean = false): String? {
        val prefs = Prefs(context)
        val time = System.currentTimeMillis()
        if (!prefs.newVersion || !now && time - prefs.versionAsked in 0 until DAY) return null
        prefs.versionAsked = time // first, so a failure is not repeated at every check
        val mine = mine(context)
        val latest = try {
            withContext(Dispatchers.IO) { ask() }
        } catch (e: IOException) {
            return "Could not ask GitHub (${e.message ?: e.javaClass.simpleName})"
        }
        prefs.versionOut = latest
        if (!isNewer(latest, mine)) return "You have the newest version, $mine"
        if (prefs.versionTold != latest) {
            Alerts.newVersion(context, latest, mine)
            prefs.versionTold = latest
        }
        return "Version $latest is out. You have $mine."
    }

    private fun ask(): String {
        val connection = URL("https://api.github.com/repos/$RELEASES").openConnection() as HttpURLConnection
        try {
            connection.connectTimeout = 20_000
            connection.readTimeout = 20_000
            // Android would send the model of your phone here.
            connection.setRequestProperty("User-Agent", "xmrbazaar-shell")
            if (connection.responseCode != 200) throw IOException("HTTP ${connection.responseCode}")
            val answer = connection.inputStream.bufferedReader().use { it.readText() }
            return number(JSONObject(answer).getString("tag_name")) ?: throw IOException("no version in the answer")
        } catch (e: JSONException) {
            throw IOException("answer not understood", e)
        } finally {
            connection.disconnect()
        }
    }
}
