package app.bazaarshell

import android.content.Intent
import android.net.Uri
import android.os.Bundle
import android.text.InputType
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.view.WindowManager
import android.view.inputmethod.EditorInfo
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.delay
import kotlinx.coroutines.launch
import kotlinx.coroutines.withContext
import java.io.IOException

class ForumSearchActivity : AppCompatActivity() {
    private lateinit var prefs: Prefs
    private lateinit var index: ForumIndex
    private lateinit var input: EditText
    private lateinit var status: TextView
    private lateinit var results: LinearLayout
    private val theme by lazy { prefs.theme }
    private val faint by lazy { ColorUtils.blendARGB(theme.text, theme.bg, 0.3f) }
    private var searching: Job? = null
    private var updating: Job? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        index = ForumIndex(this)
        val pad = dp(16)
        input = EditText(this).apply {
            hint = "Search the forum"
            inputType = InputType.TYPE_CLASS_TEXT
            imeOptions = EditorInfo.IME_ACTION_SEARCH
            setTextColor(theme.text)
            setHintTextColor(faint)
            doAfterTextChanged { search() }
        }
        status = text("", 13f, faint).apply {
            minimumHeight = dp(48)
            setPadding(dp(4), dp(12), dp(4), dp(12))
            setOnClickListener { if (updating?.isActive != true) update() }
        }
        results = LinearLayout(this).apply { orientation = LinearLayout.VERTICAL }
        val page = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            addView(input, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(status, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(ScrollView(context).apply { addView(results) }, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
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

        if (index.isEmpty()) {
            status.text = "Tap here to download the forum first."
            AlertDialog.Builder(this)
                .setTitle("Download the forum?")
                .setMessage(
                    "The site has no forum search, so the app reads the public forum once and searches it on this phone. " +
                        "What you search for never leaves the phone.\n\nThe first time takes about 5 minutes and 8 MB, with this " +
                        "screen open. You can leave and continue later. After that it only fetches what is new."
                )
                .setPositiveButton("Download") { _, _ -> update() }
                .setNegativeButton("Not now", null)
                .show()
        } else update()
    }

    override fun onDestroy() {
        super.onDestroy()
        updating?.cancel()
    }

    private fun update() {
        updating = lifecycleScope.launch {
            window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            val result = try {
                index.update(prefs) { line -> withContext(Dispatchers.Main) { status.text = line } }
                "Up to date. Tap to check for new posts."
            } catch (e: CancellationException) {
                throw e
            } catch (e: IOException) {
                "Stopped: could not reach the site. Tap to continue."
            }
            window.clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)
            status.text = result
            search()
        }
    }

    private fun search() {
        searching?.cancel()
        searching = lifecycleScope.launch {
            delay(250) // until you stop typing
            val typed = input.text.toString()
            val hits = withContext(Dispatchers.IO) { index.search(typed, prefs.hidden) }
            results.removeAllViews()
            if (hits.isEmpty() && typed.isNotBlank()) results.addView(text("Nothing found.", 15f, faint))
            hits.forEach { hit -> results.addView(row(hit)) }
        }
    }

    private fun row(hit: ForumIndex.Hit) = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        minimumHeight = dp(48)
        setPadding(dp(4), dp(10), dp(4), dp(10))
        addView(text(hit.title, 16f, theme.accent))
        if (hit.author.isNotEmpty()) addView(text("${hit.author}: ${hit.text}", 14f, theme.text))
        setOnClickListener {
            startActivity(Intent(Intent.ACTION_VIEW, Uri.parse(hit.link), context, MainActivity::class.java))
        }
    }

    private fun text(value: String, size: Float, color: Int) = TextView(this).apply {
        text = value
        textSize = size
        setTextColor(color)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}
