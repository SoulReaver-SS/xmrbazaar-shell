package app.bazaarshell

import android.annotation.SuppressLint
import android.content.Context
import android.os.Bundle
import android.os.SystemClock
import android.view.MotionEvent
import android.view.View
import android.view.ViewConfiguration
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.webkit.WebView
import android.widget.FrameLayout
import androidx.swiperefreshlayout.widget.SwipeRefreshLayout
import androidx.webkit.JavaScriptReplyProxy
import androidx.webkit.ScriptHandler
import kotlin.math.abs

/** One page on the way you came. */
class Tab {
    /** Null while it sleeps, see Tabs. */
    var web: WebView? = null
    var url = ""
    var state: Bundle? = null

    /** The app's line into the page. */
    var line: JavaScriptReplyProxy? = null
    var scripts = emptyList<ScriptHandler>()
    var installed: String? = null

    /** Where our code runs in this web view, and where it finds the line to the app. NONE in JavaScript-free mode. */
    enum class Way { NONE, AMONG, WALL }
    var way = Way.NONE

    /** A page began to load that has to say something from behind the wall. */
    var expects = false

    /** Who the page is about, empty for nobody. */
    var person = ""

    /** False while a touch belongs to something on the page that scrolls by itself. */
    var pulls = true

    /** Set while Android's error page stands here instead of the page, see ErrorPage. */
    var failure: Failure? = null
    /** The address that was loaded again without the form it answered, so that this happens only once. */
    var again = ""

    /** The trollbox covers the screen. */
    var full = false
    var fromSearch = false
    var leftAt = 0L
    var cookies = ""
}

/**
 * Makes Back instant. The site tells browsers to keep none of its pages, so each one gets its own web
 * view, and the last few wait behind the open one, exactly as you left them. Older ones only remember
 * where they were and load again.
 */
class Tabs(
    private val frame: FrameLayout,
    private val keep: Int,
    private val build: (Tab) -> WebView,
    private val cookies: () -> String,
    private val shown: (Tab) -> Unit,
    /** For a page that was still there and didn't load. */
    private val kept: (Tab) -> Unit,
) {
    private val stack = ArrayList<Tab>()
    private var coming: Tab? = null

    val current: Tab get() = stack[stack.lastIndex]
    val isEmpty get() = stack.isEmpty()

    /** The addresses of everything behind the open page. */
    val trail: List<String> get() = stack.dropLast(1).map { it.web?.url ?: it.url }

    /** trail are pages from before the app was closed. They only load if you go back to them. */
    fun start(trail: List<String>, load: (WebView) -> Unit) {
        trail.forEach { stack.add(Tab().apply { url = it }) }
        val tab = Tab()
        stack.add(tab)
        load(wake(tab))
        shown(tab)
    }

    /** Loads a page behind the open one, which stays on screen until there is something to see. */
    fun open(url: String, from: String?, fromSearch: Boolean = false) {
        discard()
        val tab = Tab()
        tab.fromSearch = fromSearch
        coming = tab
        wake(tab).loadUrl(url, if (from == null) emptyMap() else mapOf("Referer" to from))
    }

    /** The first part of a page is there. */
    fun arrived(tab: Tab) {
        if (tab !== coming) return
        coming = null
        val old = current
        stack.add(tab)
        old.web?.let {
            old.leftAt = SystemClock.elapsedRealtime()
            old.cookies = cookies()
            it.visibility = View.INVISIBLE
            it.onPause()
        }
        tab.web?.requestFocus()
        stack.dropLast(keep + 1).forEach(::sleep)
        shown(tab)
    }

    /** Drops a page that never arrived, for example because the link was a download. */
    fun discard(tab: Tab? = coming) {
        if (tab == null || tab !== coming) return
        coming = null
        sleep(tab)
    }

    /** False when there is nowhere to go back to. */
    fun back(): Boolean {
        if (coming != null) {
            discard()
            return true
        }
        current.web?.let {
            if (it.canGoBack()) {
                it.goBack()
                return true
            }
        }
        if (stack.size < 2) return false
        val left = stack.removeAt(stack.lastIndex)
        val tab = current
        val there = tab.web
        if (there == null) {
            val state = tab.state
            val web = wake(tab)
            if (state == null || web.restoreState(state) == null) web.loadUrl(tab.url)
        } else {
            there.visibility = View.VISIBLE
            there.onResume()
            // Prices, badges and the like should not get too old, and a page from before you logged in is wrong.
            if (SystemClock.elapsedRealtime() - tab.leftAt > FRESH || tab.cookies != cookies()) there.reload()
            else kept(tab)
        }
        sleep(left)
        tab.web?.requestFocus()
        shown(tab)
        return true
    }

    /** Lets every page behind the open one go, to free memory or because they no longer look right. */
    fun dropKept() = stack.dropLast(1).forEach(::sleep)

    /** The app is closing. */
    fun close() {
        discard()
        stack.forEach(::sleep)
    }

    /** Gives a page a WebView again. */
    private fun wake(tab: Tab): WebView = build(tab).also {
        tab.web = it
        tab.state = null
        // Behind the open page, but visible to Android, or it would not get drawn.
        frame.addView(it, 0, FrameLayout.LayoutParams(MATCH_PARENT, MATCH_PARENT))
    }

    /** Takes the WebView of a page away to save memory, and remembers enough to bring the page back. */
    private fun sleep(tab: Tab) {
        val web = tab.web ?: return
        tab.url = web.url ?: tab.url
        tab.state = Bundle().also { web.saveState(it) }
        tab.web = null
        tab.line = null
        tab.scripts = emptyList()
        tab.installed = null
        frame.removeView(web)
        web.destroy()
    }

    companion object {
        private const val FRESH = 10 * 60_000L

        /** Pages worth keeping: lists and things you read. Never chats, orders, forms or your account. */
        private val KEPT = setOf("", "search", "search-category", "search-tag", "search-mediators", "forum", "user", "listing", "wishlist", "fundraiser", "faq")

        /** Pages that may open in front of a kept one. Anything unknown could be an action, like logging out. */
        private val OPENED = KEPT + setOf("messenger", "order", "notifications", "dashboard", "new-listing", "edit-listing", "map", "about", "terms", "changelog", "contact")

        /** The first part of an address on the site, like forum. Null for anything that is not on the site. */
        private fun section(url: String?): String? =
            url?.let { Regex("^https://xmrbazaar\\.com(?:/([^/?#]*))?").find(it) }?.let { it.groupValues[1] }

        fun canKeep(url: String?) = section(url) in KEPT
        fun canOpen(url: String) = section(url) in OPENED
    }
}

/** Pull down from the top to refresh, unless the finger mostly moves sideways or the page needs the touch. */
class PullLayout(context: Context) : SwipeRefreshLayout(context) {
    private val slop = ViewConfiguration.get(context).scaledTouchSlop
    private var x = 0f
    private var y = 0f
    private var sideways = false

    @SuppressLint("ClickableViewAccessibility")
    override fun onInterceptTouchEvent(event: MotionEvent): Boolean {
        when (event.actionMasked) {
            MotionEvent.ACTION_DOWN -> {
                x = event.x
                y = event.y
                sideways = false
            }
            MotionEvent.ACTION_MOVE -> if (abs(event.x - x) > slop && abs(event.x - x) > abs(event.y - y)) sideways = true
        }
        return !sideways && super.onInterceptTouchEvent(event)
    }
}
