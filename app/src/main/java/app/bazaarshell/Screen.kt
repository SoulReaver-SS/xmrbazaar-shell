package app.bazaarshell

import android.annotation.SuppressLint
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputType
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.StyleSpan
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.HorizontalScrollView
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
import androidx.annotation.DrawableRes
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SwitchCompat
import androidx.core.graphics.ColorUtils
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.doAfterTextChanged

/** Base of the app's own screens: a list of rows and switches, drawn in the colors of a theme. */
abstract class Screen : AppCompatActivity() {
    protected lateinit var prefs: Prefs
    protected var theme = ShellTheme.DEFAULT
    private lateinit var root: LinearLayout
    private lateinit var scroll: ScrollView

    /** The theme this screen is drawn in. */
    protected open fun look(): ShellTheme = prefs.theme

    /** Stays in place above the scrolling list. */
    protected open fun top(): View? = null

    /** Puts the rows in. Runs again after every change, so a row never has to update itself. */
    protected abstract fun fill(list: LinearLayout)

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        scroll = ScrollView(this)
        root = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            addView(scroll, LinearLayout.LayoutParams(MATCH_PARENT, 0, 1f))
        }
        setContentView(root)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
    }

    override fun onResume() {
        super.onResume()
        draw()
    }

    /**
     * Rebuilds the screen, so it always shows the current settings and colors.
     * @param fromTop when something else is shown now, and not the same list again
     */
    protected fun draw(fromTop: Boolean = false) {
        theme = look()
        root.setBackgroundColor(theme.bg)
        WindowCompat.getInsetsController(window, root).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        val list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(12), dp(16), dp(32))
        }
        fill(list)
        while (root.childCount > 1) root.removeViewAt(0)
        top()?.let { root.addView(it, 0, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT)) }
        val position = if (fromTop) 0 else scroll.scrollY
        scroll.removeAllViews()
        scroll.addView(list)
        scroll.post { scroll.scrollTo(0, position) }
    }

    // ---- rows ------------------------------------------------------------------------------------

    /** Above a group of rows. Screen readers can jump from one to the next. */
    protected fun LinearLayout.heading(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 14f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setPadding(dp(4), dp(20), dp(4), dp(8))
        ViewCompat.setAccessibilityHeading(this, true)
    })

    /** An explanation between rows. */
    protected fun LinearLayout.note(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 13f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setLineSpacing(dp(2).toFloat(), 1f)
        setPadding(dp(4), dp(8), dp(4), dp(12))
    })

    /**
     * @param undo adds an arrow that puts this one setting back to how it was
     * @param icon in front, for rows that lead to a page of their own
     * @param faded for a setting that something else has taken over for now. It can still be changed.
     */
    protected fun LinearLayout.row(
        title: String, detail: String?, extra: View? = null, undo: (() -> Unit)? = null, @DrawableRes icon: Int? = null, faded: Boolean = false, onClick: () -> Unit
    ) {
        val texts = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            addView(TextView(context).apply {
                text = title
                textSize = 16f
                setTextColor(theme.text)
            })
            if (!detail.isNullOrEmpty()) addView(TextView(context).apply {
                text = Untested.label(title)?.let { labeled(it, detail) } ?: detail
                textSize = 13f
                setTextColor(ColorUtils.blendARGB(theme.text, theme.surface, 0.3f))
                setLineSpacing(dp(2).toFloat(), 1f)
                setPadding(0, dp(4), 0, 0)
            })
        }
        val row = LinearLayout(context).apply {
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(52)
            setPadding(dp(16), dp(13), dp(14), dp(13))
            background = box(theme.surface, theme.surface)
            if (icon != null) addView(image(icon, theme.accent), LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(14) })
            addView(texts, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginEnd = dp(8) })
            if (undo != null) addView(symbol(R.drawable.ic_undo, theme.text, "Undo: $title") { undo(); draw() })
            if (extra != null) addView(extra)
            if (icon != null) addView(image(R.drawable.ic_next, ColorUtils.blendARGB(theme.text, theme.surface, 0.4f)), LinearLayout.LayoutParams(dp(18), dp(18)))
            if (faded) alpha = 0.5f
            setOnClickListener { onClick() }
        }
        addView(row, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(6) })
    }

    /** For features that only automated tests have tried, see Untested. */
    private fun labeled(label: String, detail: String) = SpannableStringBuilder(label).apply {
        setSpan(StyleSpan(Typeface.BOLD), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        setSpan(ForegroundColorSpan(theme.text), 0, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        append(". ").append(detail)
    }

    private fun image(@DrawableRes image: Int, tint: Int) = ImageView(this).apply {
        setImageResource(image)
        setColorFilter(tint)
    }

    /** The name of the screen with an arrow that goes back. Stays in place above the list. */
    protected fun titleBar(title: String, below: View? = null): View = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        setBackgroundColor(theme.surface)
        addView(LinearLayout(context).apply {
            gravity = Gravity.CENTER_VERTICAL
            setPadding(dp(4), dp(4), dp(16), dp(4))
            addView(symbol(R.drawable.ic_back, theme.text, "Back") { finish() })
            addView(TextView(context).apply {
                text = title
                textSize = 20f
                setTextColor(theme.text)
                setPadding(dp(6), 0, 0, 0)
                ViewCompat.setAccessibilityHeading(this, true)
            })
        })
        if (below != null) addView(below)
        addView(View(context).apply { setBackgroundColor(ColorUtils.blendARGB(theme.surface, theme.text, 0.15f)) }, LinearLayout.LayoutParams(MATCH_PARENT, dp(1)))
    }

    /** One of two or three kinds, side by side over the whole width. */
    protected fun <T> halves(items: List<Pair<T, String>>, current: T, pick: (T) -> Unit): View = LinearLayout(this).apply {
        val edge = ColorUtils.blendARGB(theme.surface, theme.text, 0.25f)
        background = box(ColorUtils.blendARGB(theme.surface, theme.text, 0.06f), edge)
        setPadding(dp(3), dp(3), dp(3), dp(3))
        layoutParams = LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(dp(12), 0, dp(12), dp(10)) }
        items.forEach { (item, name) ->
            val on = item == current
            addView(TextView(context).apply {
                text = name
                textSize = 15f
                gravity = Gravity.CENTER
                minHeight = dp(42)
                contentDescription = name + if (on) ", selected" else ""
                typeface = if (on) Typeface.DEFAULT_BOLD else Typeface.DEFAULT
                setTextColor(if (on) theme.text else ColorUtils.blendARGB(theme.text, theme.surface, 0.3f))
                if (on) background = ColorUtils.blendARGB(theme.surface, theme.accent, 0.3f).let { box(it, theme.accent) }
                setOnClickListener { pick(item) }
            }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        }
    }

    /** Tabs in one line that can be pushed sideways. */
    protected fun <T> tabs(items: List<Pair<T, String>>, current: T, pick: (T) -> Unit): View = HorizontalScrollView(this).apply {
        isHorizontalScrollBarEnabled = false
        val line = LinearLayout(context).apply { setPadding(dp(12), 0, dp(12), dp(10)) }
        items.forEach { (item, name) ->
            val on = item == current
            line.addView(TextView(context).apply {
                text = name
                textSize = 14f
                contentDescription = name + if (on) ", selected" else ""
                setTextColor(if (on) theme.text else ColorUtils.blendARGB(theme.text, theme.surface, 0.3f))
                background = box(if (on) ColorUtils.blendARGB(theme.surface, theme.accent, 0.3f) else theme.surface, if (on) theme.accent else ColorUtils.blendARGB(theme.surface, theme.text, 0.25f), 1, 18)
                setPadding(dp(14), dp(8), dp(14), dp(8))
                setOnClickListener { pick(item) }
            }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginEnd = dp(8) })
        }
        addView(line)
    }

    /** A small button at the end of a row. */
    protected fun button(text: String, label: String, onClick: () -> Unit): View = TextView(this).apply {
        this.text = text
        textSize = 14f
        contentDescription = label
        setTextColor(theme.text)
        gravity = Gravity.CENTER
        minHeight = dp(44)
        background = box(ColorUtils.blendARGB(theme.surface, theme.accent, 0.2f), theme.accent)
        setPadding(dp(14), dp(8), dp(14), dp(8))
        setOnClickListener { onClick() }
    }

    /** @param label what a screen reader says, since there is no text */
    protected fun symbol(image: Int, tint: Int, label: String, onClick: () -> Unit) = ImageView(this).apply {
        setImageResource(image)
        setColorFilter(tint)
        contentDescription = label
        val pad = dp(10)
        setPadding(pad, pad, pad, pad)
        layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
        setOnClickListener { onClick() }
    }

    /** A row with a switch at the end. */
    protected fun LinearLayout.toggle(title: String, detail: String, on: Boolean, undo: (() -> Unit)? = null, faded: Boolean = false, save: (Boolean) -> Unit) {
        val switch = SwitchCompat(context).apply {
            isChecked = on
            isClickable = false // the whole row is the button
            isFocusable = false
            thumbTintList = ColorStateList.valueOf(if (on) theme.accent else ColorUtils.blendARGB(theme.text, theme.surface, 0.4f))
            trackTintList = ColorStateList.valueOf(ColorUtils.setAlphaComponent(if (on) theme.accent else theme.text, 90))
        }
        row(title, detail, extra = switch, undo = undo, faded = faded) {
            save(!on)
            draw()
        }
    }

    // ---- dialogs -----------------------------------------------------------------------------------

    /** One out of a list. Picking saves right away. */
    protected fun <T> choose(title: String, options: List<Pair<T, String>>, current: T, save: (T) -> Unit) {
        Sheet(this, theme)
            .setTitle(title)
            .setSingleChoiceItems(options.map { it.second }.toTypedArray(), options.indexOfFirst { it.first == current }) { dialog, i ->
                save(options[i].first)
                dialog.dismiss()
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    /** @param no also runs when you close the question without an answer */
    protected fun ask(title: String, text: String, yes: String, no: (() -> Unit)? = null, action: () -> Unit) {
        Sheet(this, theme)
            .setTitle(title)
            .setMessage(text)
            .setPositiveButton(yes) { _, _ -> action() }
            .setNegativeButton(if (no == null) "Cancel" else "Not now") { _, _ -> no?.invoke() }
            .setOnCancelListener { no?.invoke() }
            .show()
    }

    /** For a field inside a window, which would otherwise touch its edges. */
    protected fun padded(view: View) = FrameLayout(this).apply {
        setPadding(dp(20), dp(4), dp(20), 0)
        addView(view)
    }

    protected fun toast(text: String) = Toast.makeText(this, text, Toast.LENGTH_LONG).show()

    /** @param picks colors to take with one tap, above the sliders for any other */
    @SuppressLint("SetTextI18n")
    protected fun pickColor(title: String, start: Int, picks: List<Int>, done: (Int) -> Unit) {
        val hsv = FloatArray(3).also { Color.colorToHSV(start, it) }
        var color = start
        var syncing = false
        val preview = View(this)
        val code = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            hint = "#RRGGBB"
        }
        val bars = listOf("Hue" to 360, "Saturation" to 100, "Brightness" to 100).map { (name, max) ->
            name to SeekBar(this).apply {
                this.max = max
                contentDescription = name
            }
        }

        fun show(fromText: Boolean) {
            syncing = true
            preview.background = box(color, Color.GRAY, 1)
            bars[0].second.progress = hsv[0].toInt()
            bars[1].second.progress = (hsv[1] * 100).toInt()
            bars[2].second.progress = (hsv[2] * 100).toInt()
            if (!fromText) code.setText(ShellTheme.hex(color))
            syncing = false
        }

        val listener = object : SeekBar.OnSeekBarChangeListener {
            override fun onProgressChanged(bar: SeekBar, value: Int, fromUser: Boolean) {
                if (!fromUser || syncing) return
                hsv[0] = bars[0].second.progress.toFloat()
                hsv[1] = bars[1].second.progress / 100f
                hsv[2] = bars[2].second.progress / 100f
                color = Color.HSVToColor(hsv)
                show(fromText = false)
            }
            override fun onStartTrackingTouch(bar: SeekBar) = Unit
            override fun onStopTrackingTouch(bar: SeekBar) = Unit
        }
        bars.forEach { it.second.setOnSeekBarChangeListener(listener) }
        code.doAfterTextChanged {
            val typed = it.toString().trim().removePrefix("#")
            if (!syncing && typed.matches(Regex("[0-9a-fA-F]{6}"))) {
                color = Color.parseColor("#$typed")
                Color.colorToHSV(color, hsv)
                show(fromText = true)
            }
        }

        val content = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(24), dp(12), dp(24), 0)
        }
        show(fromText = false)
        var dialog: AlertDialog? = null
        picks.chunked(6).forEach { some ->
            content.addView(LinearLayout(this).apply {
                some.forEach { pick ->
                    addView(View(context).apply {
                        background = box(pick, if (pick == start) Color.GRAY else pick, 3)
                        contentDescription = "Color ${ShellTheme.hex(pick)}"
                        setOnClickListener {
                            done(pick)
                            dialog?.dismiss()
                        }
                    }, LinearLayout.LayoutParams(0, dp(44), 1f).apply { marginEnd = dp(6) })
                }
                repeat(6 - some.size) { addView(View(context), LinearLayout.LayoutParams(0, 1, 1f).apply { marginEnd = dp(6) }) }
            }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(6) })
        }
        content.addView(preview, LinearLayout.LayoutParams(MATCH_PARENT, dp(44)).apply { topMargin = dp(8) })
        bars.forEach { (name, bar) ->
            content.addView(TextView(this).apply {
                text = name
                setPadding(0, dp(12), 0, dp(4))
            })
            content.addView(bar)
        }
        content.addView(code)
        dialog = Sheet(this, theme)
            .setTitle(title)
            .setView(ScrollView(this).apply { addView(content) })
            .setPositiveButton("Use color") { _, _ -> done(color) }
            .setNegativeButton("Cancel", null)
            .show()
    }

    // ---- helpers -------------------------------------------------------------------------------------

    /** A rounded rectangle, the only shape these screens use. */
    protected fun box(fill: Int, stroke: Int, width: Int = 2, radius: Int = 8) = GradientDrawable().apply {
        cornerRadius = dp(radius).toFloat()
        setColor(fill)
        setStroke(dp(width), stroke)
    }

    /** Android draws in pixels. This makes sizes look the same on every screen. */
    protected fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}
