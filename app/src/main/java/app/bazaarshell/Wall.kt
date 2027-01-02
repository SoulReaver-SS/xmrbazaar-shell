package app.bazaarshell

import android.webkit.WebView
import androidx.webkit.JavaScriptExecutionException
import androidx.webkit.JavaScriptExecutionWorld
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.WebViewCompat
import androidx.webkit.WebViewFeature
import androidx.webkit.WebViewOutcomeReceiver

/**
 * A wall between our code and the site's. Both see the same page, but behind it our code has a JavaScript world of its own, like a browser
 * extension: the site's code can't read our variables and can't change the functions we use. It takes a web view newer than version 145.
 * Older ones run our code among the site's, closed off in one function. DESIGN.md says what the wall keeps in and what it doesn't.
 */
object Wall {
    private const val NAME = "bazaarshell"

    /** Longer than any page should take to answer. Only for a page that went away while it was asked. */
    private const val PATIENCE = 5000L

    /** These work with the site's own functions, so they stay among its scripts also with the wall. They get no line to the app, see MainActivity.siteScript(). */
    val AMONG = setOf("among.js", "save.js", "map.js", "reconnect.js", "quiet.js", "read.js")

    /** Our code never answered from behind it, see MainActivity. Then it stays down until the app starts again. */
    var failed = false

    /** Whether the web view of this phone can do it. */
    fun possible() = WebViewFeature.isFeatureSupported(WebViewFeature.JS_INJECTION_IN_FRAME_AND_WORLD)

    fun isUp(prefs: Prefs) = prefs.wall && !failed && possible()

    fun world(web: WebView): JavaScriptExecutionWorld = WebViewCompat.getExecutionWorld(web, NAME)

    /** What WebView.evaluateJavascript does, but behind the wall: on the page that this line belongs to. The answer is null when that page is gone. */
    fun run(web: WebView, line: JavaScriptReplyProxy, code: String, done: (String?) -> Unit) {
        var waiting = true
        fun end(answer: String?) {
            if (!waiting) return
            waiting = false
            done(answer)
        }
        runCatching {
            line.executeJavaScript(code, object : WebViewOutcomeReceiver<String, JavaScriptExecutionException> {
                override fun onResult(result: String) = end(result)
                override fun onError(error: JavaScriptExecutionException) = end(null)
            })
        }.onFailure { end(null) }
        web.postDelayed({ end(null) }, PATIENCE)
    }
}
