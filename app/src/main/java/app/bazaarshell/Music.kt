package app.bazaarshell

import android.content.Context
import android.media.AudioAttributes
import android.media.MediaPlayer
import java.io.File

/**
 * Plays your own music for a theme, over and over, while XmrBazaar is in front. Going from page to page does not interrupt it.
 * The button on the page is in player.js, and the extension does the same with sound.js.
 */
class Music(private val context: Context) {
    private var player: MediaPlayer? = null
    private var playing: File? = null
    private var since = 0L

    /** Brings it in line with the theme, its volume and whether you stopped it. Pausing keeps the place. */
    fun play(prefs: Prefs, inFront: Boolean) {
        val theme = prefs.theme
        val file = theme.musicKeys.firstNotNullOfOrNull { OwnFiles.file(context, it) }
        if (file == null || file != playing || file.lastModified() != since) stop()
        if (file == null) return
        if (!inFront || prefs.musicOff || prefs.jsFree) { // without our code no page has the button that stops it
            runCatching { player?.pause() }
            return
        }
        val volume = theme.volume / 100f
        player?.let { ready ->
            ready.setVolume(volume, volume)
            runCatching { ready.start() }
            return
        }
        val new = MediaPlayer()
        try {
            new.setAudioAttributes(AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_MEDIA).setContentType(AudioAttributes.CONTENT_TYPE_MUSIC).build())
            new.isLooping = true
            new.setVolume(volume, volume)
            new.setOnErrorListener { _, _, _ -> stop(); true }
            new.setDataSource(file.path)
            new.prepare()
            new.start()
            player = new
            playing = file
            since = file.lastModified()
        } catch (e: Exception) { // a file Android can't play stays silent
            Logbook.wrong(context, "your music", e)
            new.release()
        }
    }

    fun stop() {
        player?.release()
        player = null
        playing = null
    }
}
