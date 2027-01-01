package app.bazaarshell

import android.content.Context
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import android.webkit.WebResourceResponse
import java.io.File

/**
 * Your own files for the themes: a background, a cursor and music. Copies of them stay in the app, and pages get them from there, not
 * from the internet. Each is called KIND_SLOT, and a slot is a theme, or a theme and one of its wallpapers. The extension keeps the same in its storage.
 */
object OwnFiles {
    private const val PATH = "/__bazaar-shell/"
    private const val LARGEST_MUSIC = 60_000_000L
    val KEY = Regex("(picture|cursor|hand|music)_[a-z0-9-]{1,60}")

    private fun folder(context: Context) = File(context.filesDir, "own").also { folder ->
        if (folder.isDirectory) return@also
        folder.mkdirs()
        // Up to version 0.1.98 there was one picture, for the Lich Witch.
        File(context.filesDir, "picture.jpg").renameTo(File(folder, "picture_lich"))
    }

    fun file(context: Context, key: String): File? = File(folder(context), key).takeIf { KEY.matches(key) && it.isFile }

    fun all(context: Context): List<File> = folder(context).listFiles().orEmpty().filter { KEY.matches(it.name) }

    /** Where a page finds it, or null without one. A new file gets a new address, so no page keeps the old one. */
    fun address(context: Context, key: String): String? = file(context, key)?.let { "$PATH${it.name}/${it.lastModified()}" }

    /** What the settings page made of the picture you picked: only its pixels, in a sensible size. Where and when a photo was taken is not in there. */
    fun save(context: Context, key: String, data: String) {
        if (KEY.matches(key)) put(context, key) { it.writeBytes(Base64.decode(data.substringAfter("base64,"), Base64.DEFAULT)) }
    }

    /** @return the name of the music, or null if that did not work */
    fun saveMusic(context: Context, theme: String, from: Uri): String? = runCatching {
        val name = context.contentResolver.query(from, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null } ?: "Your music"
        put(context, "music_$theme") { file ->
            context.contentResolver.openInputStream(from)!!.use { input -> file.outputStream().use { input.copyTo(it) } }
            check(file.length() in 1..LARGEST_MUSIC)
        }
        name
    }.getOrNull()

    /** All or nothing, so a file that breaks off halfway never replaces one that works. */
    private fun put(context: Context, key: String, write: (File) -> Unit) {
        val new = File(folder(context), "new")
        try {
            write(new)
            check(new.renameTo(File(folder(context), key)))
        } finally {
            new.delete()
        }
    }

    fun remove(context: Context, key: String) = file(context, key)?.delete()

    /** What came with the app: drawings for listings without a photo (see photos.js), fonts, cursors and wallpapers of the themes. */
    private val OURS = Regex("(photos|fonts|cursors|zone)/[A-Za-z0-9_-]{1,60}\\.(svg|webp|avif|woff2|png|jpg)")

    private fun type(name: String) = when (name.substringAfterLast('.')) {
        "svg" -> "image/svg+xml"; "woff2" -> "font/woff2"; "jpg" -> "image/jpeg"; else -> "image/" + name.substringAfterLast('.')
    }

    /** Answers a page that asks for one of these files, and null for everything else. */
    fun answer(context: Context, uri: Uri): WebResourceResponse? {
        val name = uri.path?.takeIf { it.startsWith(PATH) }?.removePrefix(PATH) ?: return null
        return try {
            if (OURS.matches(name)) answer(type(name), "max-age=86400", context.assets.open(name))
            else answer(if (name.startsWith("cursor")) "image/png" else "image/jpeg", "max-age=31536000", file(context, name.substringBefore('/'))!!.inputStream())
        } catch (e: Exception) { // it is gone, or never was there
            nothing()
        }
    }

    private fun answer(type: String, keep: String, data: java.io.InputStream) =
        WebResourceResponse(type, null, 200, "OK", mapOf("Cache-Control" to "private, $keep", "Access-Control-Allow-Origin" to "https://xmrbazaar.com"), data)

    fun nothing() = WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
}
