package app.bazaarshell

import android.Manifest
import android.content.Intent
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.text.InputType
import android.text.SpannableString
import android.text.Spanned
import android.text.style.BackgroundColorSpan
import android.text.style.StyleSpan
import android.view.Gravity
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import androidx.work.WorkInfo
import androidx.work.WorkManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext

class ForumSearchActivity : AppCompatActivity() {
    private lateinit var prefs: Prefs
    private lateinit var index: ForumIndex
    private lateinit var input: EditText
    private lateinit var status: TextView
    private lateinit var orders: List<TextView>
    private lateinit var scroll: ScrollView
    private lateinit var results: LinearLayout
    private val theme by lazy { prefs.theme }
    private val faint by lazy { ColorUtils.blendARGB(theme.text, theme.bg, 0.3f) }
    private var searching: Job? = null
    private var state: WorkInfo.State? = null
    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { ForumWorker.start(this) }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        index = ForumIndex.of(this)
        val pad = dp(16)
        input = EditText(this).apply {
            hint = "Search the forum"
            inputType = InputType.TYPE_CLASS_TEXT
            imeOptions = EditorInfo.IME_ACTION_SEARCH
            setTextColor(theme.text)
            setHintTextColor(faint)
            setSelectAllOnFocus(true)
            setText(lastTyped)
            doAfterTextChanged {
                lastTyped = it.toString()
                search(wait = 250) // until you stop typing
            }
        }
        status = text("", 13f, faint).apply {
            minimumHeight = dp(48)
            setPadding(dp(4), dp(12), dp(4), dp(12))
            setOnClickListener { if (state?.isFinished != false) download() else askToStop() }
        }
        orders = listOf(false to "Best match", true to "Newest").map { (newest, name) ->
            text(name, 14f, theme.text).apply {
                minHeight = dp(40)
                gravity = Gravity.CENTER
                setPadding(dp(14), 0, dp(14), 0)
                setOnClickListener {
                    prefs.forumNewest = newest
                    showOrder()
                    search()
                }
            }
        }
        showOrder()
        results = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        scroll = ScrollView(this).apply { addView(results) }
        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            addView(input, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(LinearLayout(context).apply {
                orders.forEach { addView(it, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginEnd = dp(8); topMargin = dp(4) }) }
            })
            addView(status, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(scroll, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
        }
        setContentView(page)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, page).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        ViewCompat.setOnApplyWindowInsetsListener(page) { view, insets ->
            val bars = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime()
            )
            view.setPadding(bars.left + pad, bars.top + dp(8), bars.right + pad, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }

        if (lastTyped.isNotBlank()) search(scrollTo = lastScroll)
        lifecycleScope.launch {
            WorkManager.getInstance(applicationContext).getWorkInfosForUniqueWorkFlow(ForumWorker.WORK).collect { show(it.firstOrNull()) }
        }
        when {
            !index.isEmpty() -> ForumWorker.start(this)
            savedInstanceState == null -> Sheet(this)
                .setTitle("Download the forum?")
                .setMessage(
                    "The site has no forum search, so the app reads the public forum once and searches it on this phone. " +
                        "What you search for never leaves the phone.\n\nThe first time takes about 5 minutes and 8 MB. It keeps going in the " +
                        "background, with a notification that shows how far it is. After that it only fetches what is new."
                )
                .setPositiveButton("Download") { _, _ -> download() }
                .setNegativeButton("Not now", null)
                .show()
        }
    }

    override fun onPause() {
        lastScroll = scroll.scrollY
        super.onPause()
    }

    /** Goes on in ForumWorker when you leave this screen. */
    private fun download() {
        if (Build.VERSION.SDK_INT >= 33 && index.isEmpty()) askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        else ForumWorker.start(this)
    }

    /** Nothing is lost by stopping, the next run goes on from there. */
    private fun askToStop() {
        Sheet(this)
            .setTitle("Stop the download?")
            .setMessage("What it has so far stays, and next time it goes on from there.")
            .setPositiveButton("Stop") { _, _ -> ForumWorker.stop(this) }
            .setNegativeButton("Keep going", null)
            .show()
    }

    /** How the download is doing. */
    private fun show(work: WorkInfo?) {
        val before = state
        state = work?.state
        status.text = when (work?.state) {
            WorkInfo.State.RUNNING -> work?.progress?.getString(ForumWorker.LINE) ?: "Looking for new posts..."
            WorkInfo.State.ENQUEUED, WorkInfo.State.BLOCKED -> "Waiting for a connection. It goes on by itself."
            WorkInfo.State.SUCCEEDED -> "Up to date. Tap to check for new posts."
            WorkInfo.State.FAILED -> "Could not reach the site. Tap to try again."
            WorkInfo.State.CANCELLED -> "Stopped. Tap to go on."
            null -> if (index.isEmpty()) "Tap here to download the forum first." else "Tap to check for new posts."
        }
        if (work?.state == WorkInfo.State.SUCCEEDED && before == WorkInfo.State.RUNNING) search(scrollTo = scroll.scrollY)
    }

    /** @param wait milliseconds, in which another key replaces this search */
    private fun search(wait: Long = 0, scrollTo: Int = 0) {
        searching?.cancel()
        searching = lifecycleScope.launch {
            delay(wait)
            val typed = input.text.toString()
            val found = withContext(Dispatchers.IO) { index.search(typed, prefs.hiddenIn(Place.FORUM), prefs.forumNewest) }
            results.removeAllViews()
            results.addView(text(line(typed, found), 14f, faint).apply { setPadding(dp(4), 0, dp(4), dp(6)) })
            found.hits.forEach { hit -> results.addView(row(hit)) }
            if (typed.isBlank()) {
                results.addView(text("How this search works", 15f, theme.text).apply { setPadding(dp(4), dp(18), dp(4), dp(4)) })
                results.addView(text(HOW, 14f, faint).apply { setPadding(dp(4), 0, dp(4), dp(16)); setLineSpacing(dp(2).toFloat(), 1f) })
            }
            scroll.post { scroll.scrollTo(0, scrollTo) }
        }
    }

    private fun line(typed: String, found: ForumIndex.Found): String {
        if (typed.isBlank()) return "Every word has to be in the same post or title. \"Words in quotes\" are looked up exactly like that, -word leaves a word out, and by:name finds one person's posts."
        val meant = found.meant.joinToString("") { (typed, meant) -> "Nobody wrote \"$typed\", so this is for \"$meant\". " }
        return meant + when {
            found.total == 0 -> "Nothing found."
            found.total > found.hits.size -> "The first ${found.hits.size} of ${found.total} results."
            else -> "${found.total} ${if (found.total == 1) "result" else "results"}."
        }
    }

    /** Which of the two orders is on. */
    private fun showOrder() = orders.forEachIndexed { i, button ->
        val on = prefs.forumNewest == (i == 1)
        button.contentDescription = "${button.text}${if (on) ", selected" else ""}"
        button.background = GradientDrawable().apply {
            cornerRadius = dp(8).toFloat()
            setColor(if (on) ColorUtils.blendARGB(theme.bg, theme.accent, 0.3f) else theme.bg)
            setStroke(dp(1), if (on) theme.accent else ColorUtils.blendARGB(theme.bg, theme.text, 0.25f))
        }
    }

    /** What was found stands out, by color and by weight. */
    private fun marked(before: String, text: ForumIndex.Text) = SpannableString(before + text.text).apply {
        text.marks.forEach { (from, to) ->
            setSpan(StyleSpan(Typeface.BOLD), before.length + from, before.length + to, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            setSpan(BackgroundColorSpan(ColorUtils.blendARGB(theme.bg, theme.accent, 0.25f)), before.length + from, before.length + to, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
    }

    /** One result: the topic, who wrote, and the words around what was found. */
    private fun row(hit: ForumIndex.Hit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        minimumHeight = dp(48)
        setPadding(dp(4), dp(10), dp(4), dp(10))
        addView(text(marked("", hit.title), 16f, theme.accent))
        if (hit.author.isNotEmpty()) addView(text(marked("${hit.author}: ", hit.text), 14f, theme.text))
        setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(hit.link), context, MainActivity::class.java).putExtra(MainActivity.FROM_SEARCH, true))
        }
    }

    private fun text(value: CharSequence, size: Float, color: Int) = TextView(this).apply {
        text = value
        textSize = size
        setTextColor(color)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()

    /** Opening a result closes this screen, so going back finds everything as it was. Never written down anywhere. */
    private companion object {
        const val HOW = "The site has no forum search, so a copy of every public post is kept on this phone and searched right here. What you type is never sent anywhere.\n\nEvery result gets a score, with BM25, a formula many search engines use: rare words count more than common ones, and a word in a short post more than in a long one. A word in the title counts extra, so do words that stand close together, and newer posts win when two fit equally well. The beginning of a word is enough, so ship also finds shipping. If nobody wrote a word, it looks for the most similar one instead."
        var lastTyped = ""
        var lastScroll = 0
    }
}
