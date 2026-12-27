package app.bazaarshell

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.ImageDecoder
import android.net.Uri
import android.os.Build
import android.webkit.WebResourceResponse
import java.io.File
import java.io.IOException

/** The background you picked yourself. A copy of it stays in the app, and pages get it from there, not from the internet. */
object OwnPicture {
    private const val PATH = "/__bazaar-shell/picture"
    private const val LARGEST = 2000 // pixels on the longer side

    private fun file(context: Context) = File(context.filesDir, "picture.jpg")

    fun exists(context: Context) = file(context).exists()

    /** Where a page finds it, or null without one. A new picture gets a new address, so no page keeps the old one. */
    fun address(context: Context): String? = file(context).takeIf(File::exists)?.let { "$PATH-${it.lastModified()}.jpg" }

    /** Only the pixels are kept, in a sensible size. Where and when a photo was taken is not. */
    fun save(context: Context, from: Uri): Boolean = runCatching {
        val picture = if (Build.VERSION.SDK_INT >= 28) {
            ImageDecoder.decodeBitmap(ImageDecoder.createSource(context.contentResolver, from)) { decoder, info, _ ->
                val scale = minOf(1f, LARGEST.toFloat() / maxOf(info.size.width, info.size.height))
                decoder.setTargetSize(maxOf(1, (info.size.width * scale).toInt()), maxOf(1, (info.size.height * scale).toInt()))
                decoder.allocator = ImageDecoder.ALLOCATOR_SOFTWARE
            }
        } else {
            val size = BitmapFactory.Options().apply { inJustDecodeBounds = true }
            context.contentResolver.openInputStream(from)!!.use { BitmapFactory.decodeStream(it, null, size) }
            val shrink = BitmapFactory.Options().apply { while (maxOf(size.outWidth, size.outHeight) / (inSampleSize.coerceAtLeast(1) * 2) >= LARGEST / 2) inSampleSize = inSampleSize.coerceAtLeast(1) * 2 }
            context.contentResolver.openInputStream(from)!!.use { BitmapFactory.decodeStream(it, null, shrink) }!!
        }
        val new = File(context.filesDir, "picture.new")
        new.outputStream().use { check(picture.compress(Bitmap.CompressFormat.JPEG, 88, it)) }
        check(new.renameTo(file(context)))
    }.isSuccess

    /** Back to the background that comes with the theme. */
    fun remove(context: Context) = file(context).delete()

    /** The drawings for listings without a photo, see photos.js. They come with the app. */
    private val DRAWING = Regex("/__bazaar-shell/photo/([a-z]+_\\d_(?:light|night)\\.(svg|webp))")

    /** Answers a page that asks for one of these pictures, and null for everything else. */
    fun answer(context: Context, uri: Uri): WebResourceResponse? {
        DRAWING.matchEntire(uri.path.orEmpty())?.let { found ->
            val (name, type) = found.destructured
            return runCatching {
                WebResourceResponse(
                    if (type == "svg") "image/svg+xml" else "image/webp", null, 200, "OK", mapOf("Cache-Control" to "private, max-age=86400"), context.assets.open("photos/$name")
                )
            }.getOrNull()
        }
        if (uri.path?.startsWith(PATH) != true) return null
        return try {
            WebResourceResponse("image/jpeg", null, 200, "OK", mapOf("Cache-Control" to "private, max-age=31536000"), file(context).inputStream())
        } catch (e: IOException) {
            WebResourceResponse("text/plain", "utf-8", 404, "Not Found", emptyMap(), "".byteInputStream())
        }
    }
}
