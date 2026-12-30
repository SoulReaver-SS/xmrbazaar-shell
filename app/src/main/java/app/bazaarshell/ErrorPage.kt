package app.bazaarshell

import android.content.Context
import android.net.ConnectivityManager
import org.json.JSONObject

/** Why a page didn't load. sent: it was the answer to a form. */
class Failure(val url: String, val code: String, val offline: Boolean, val sent: Boolean)

/**
 * What stands there when a page doesn't load, in the colors of your theme instead of Android's gray page.
 * It gets written into Android's own error page. That page is no part of the site, and nothing in it is asked for from anywhere.
 */
object ErrorPage {
    /** Links in the page that the app answers, see shouldOverrideUrlLoading in MainActivity.kt. */
    const val RETRY = "bazaarshell:retry"
    private const val MENU = "bazaarshell:menu"

    fun isOffline(context: Context) = context.getSystemService(ConnectivityManager::class.java).activeNetwork == null

    /** A script for the page that failed. It answers false while there is no page yet to write on. */
    fun script(theme: ShellTheme, why: Failure): String {
        val paint = theme.paint()
        fun color(key: String) = paint.getString(key)
        val title = if (why.offline) "No internet" else "This page didn't load"
        val text = if (why.offline) "The page loads by itself as soon as you are back online." else "XmrBazaar didn't answer. It may only be down for a moment."
        val sent = if (why.sent) "<p class=\"sent\">You were sending something. It may not have arrived, so have a look before you send it again.</p>" else ""
        val html = """
            <style>
            html,body{margin:0;height:100%;background:${color("bg")};color:${color("text")};font:16px/1.5 system-ui,sans-serif}
            main{box-sizing:border-box;min-height:100%;max-width:420px;margin:auto;padding:32px 24px;display:flex;flex-direction:column;justify-content:center;text-align:center}
            h1{margin:0 0 8px;font-size:22px}p{margin:0 0 16px;color:${color("muted")}}.sent{color:${color("careful")}}
            a{display:block;margin:0 0 12px;padding:13px;border-radius:10px;text-decoration:none;font-weight:600}
            .go{background:${color("fill")};color:${color("onFill")}}.more{border:1px solid ${color("border")};color:${color("text")}}
            small{color:${color("muted")};opacity:.7;font-size:12px}
            </style>
            <main><h1>$title</h1><p>$text</p>$sent<a class="go" href="$RETRY">Try again</a><a class="more" href="$MENU">App menu</a><small></small></main>"""
        // The code comes from Android, so it goes in as text.
        return "(function(){if(!document.body||document.readyState==='loading')return false;document.documentElement.innerHTML='<head><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"></head><body></body>';" +
            "document.body.innerHTML=${JSONObject.quote(html)};document.title=${JSONObject.quote(title)};document.querySelector('small').textContent=${JSONObject.quote(why.code)};return true})()"
    }
}
