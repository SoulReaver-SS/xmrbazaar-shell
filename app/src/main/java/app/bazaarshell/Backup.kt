package app.bazaarshell

import android.content.Context
import android.net.Uri
import org.json.JSONObject

/** Everything you set up in the app, in one file you keep yourself. */
object Backup {
    private const val APP = "xmrbazaar-shell"
    private const val LIMIT = 5_000_000

    /** Into the file you picked. False when that did not work. */
    fun write(context: Context, to: Uri): Boolean = runCatching {
        val file = JSONObject().put("app", APP).put("format", 1).put("settings", Prefs(context).export()).put("icon", AppIcon.current(context).name)
        context.contentResolver.openOutputStream(to, "wt")!!.use { it.write(file.toString(2).toByteArray()) }
    }.isSuccess

    /** The contents of a backup, or null if the file is something else. */
    fun read(context: Context, from: Uri): JSONObject? = runCatching {
        val bytes = context.contentResolver.openInputStream(from)!!.use { input ->
            val all = java.io.ByteArrayOutputStream()
            val part = ByteArray(64 * 1024)
            while (true) {
                val count = input.read(part)
                if (count < 0) break
                all.write(part, 0, count)
                check(all.size() <= LIMIT)
            }
            all.toByteArray()
        }
        JSONObject(String(bytes)).takeIf { it.optString("app") == APP && it.optInt("format") == 1 && it.optJSONObject("settings") != null }
    }.getOrNull()

    /** False if something in the file is damaged. Nothing changes then. */
    fun restore(context: Context, file: JSONObject): Boolean {
        val scratch = context.getSharedPreferences("restore", Context.MODE_PRIVATE)
        Prefs(context).restore(file.getJSONObject("settings"), scratch) ?: return false
        AppIcon.entries.firstOrNull { it.name == file.optString("icon") }?.let { if (it != AppIcon.current(context)) it.use(context) }
        BuiltInIcon.follow(context)
        Alerts.applyMode(context)
        ForumWorker.planDaily(context, Prefs(context).forumDaily)
        return true
    }
}
