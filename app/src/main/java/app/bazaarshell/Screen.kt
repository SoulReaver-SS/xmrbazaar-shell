package app.bazaarshell

import android.annotation.SuppressLint
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Bundle
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import android.widget.Toast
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

    /** Rebuilds the screen, so it always shows the current settings and colors. */
    protected fun draw() {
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
        val position = scroll.scrollY
        scroll.removeAllViews()
        scroll.addView(list)
        scroll.post { scroll.scrollTo(0, position) }
    }

    // ---- rows ------------------------------------------------------------------------------------

    protected fun LinearLayout.heading(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 14f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setPadding(dp(4), dp(20), dp(4), dp(8))
        ViewCompat.setAccessibilityHeading(this, true)
    })

    protected fun LinearLayout.note(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 13f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setPadding(dp(4), dp(8), dp(4), dp(8))
    })

    /** @param undo adds an arrow that puts this one setting back to how it was */
    protected fun LinearLayout.row(title: String, detail: String?, extra: View? = null, undo: (() -> Unit)? = null, onClick: () -> Unit) {
        val texts = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            addView(TextView(context).apply {
                text = title
                textSize = 16f
                setTextColor(theme.text)
            })
            if (!detail.isNullOrEmpty()) addView(TextView(context).apply {
                text = detail
                textSize = 13f
                setTextColor(ColorUtils.blendARGB(theme.text, theme.surface, 0.3f))
            })
        }
        val row = LinearLayout(context).apply {
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(52)
            setPadding(dp(14), dp(10), dp(14), dp(10))
            background = box(theme.surface, theme.surface)
            addView(texts, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply { marginEnd = dp(8) })
            if (undo != null) addView(symbol(R.drawable.ic_undo, theme.text, "Undo: $title") { undo(); draw() })
            if (extra != null) addView(extra)
            setOnClickListener { onClick() }
        }
        addView(row, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(6) })
    }

    protected fun symbol(image: Int, tint: Int, label: String, onClick: () -> Unit) = ImageView(this).apply {
        setImageResource(image)
        setColorFilter(tint)
        contentDescription = label
        val pad = dp(10)
        setPadding(pad, pad, pad, pad)
        layoutParams = LinearLayout.LayoutParams(dp(44), dp(44))
        setOnClickListener { onClick() }
    }

    protected fun LinearLayout.toggle(title: String, detail: String, on: Boolean, undo: (() -> Unit)? = null, save: (Boolean) -> Unit) {
        val switch = SwitchCompat(context).apply {
            isChecked = on
            isClickable = false // the whole row is the button
            isFocusable = false
            thumbTintList = ColorStateList.valueOf(if (on) theme.accent else ColorUtils.blendARGB(theme.text, theme.surface, 0.4f))
            trackTintList = ColorStateList.valueOf(ColorUtils.setAlphaComponent(if (on) theme.accent else theme.text, 90))
        }
        row(title, detail, extra = switch, undo = undo) {
            save(!on)
            draw()
        }
    }

    // ---- dialogs -----------------------------------------------------------------------------------

    protected fun <T> choose(title: String, options: List<Pair<T, String>>, current: T, save: (T) -> Unit) {
        AlertDialog.Builder(this)
            .setTitle(title)
            .setSingleChoiceItems(options.map { it.second }.toTypedArray(), options.indexOfFirst { it.first == current }) { dialog, i ->
                save(options[i].first)
                dialog.dismiss()
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    protected fun ask(title: String, text: String, yes: String, action: () -> Unit) {
        AlertDialog.Builder(this)
            .setTitle(title)
            .setMessage(text)
            .setPositiveButton(yes) { _, _ -> action() }
            .setNegativeButton("Cancel", null)
            .show()
    }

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
        val dialog = AlertDialog.Builder(this)
            .setTitle(title)
            .setView(ScrollView(this).apply { addView(content) })
            .setPositiveButton("Use color") { _, _ -> done(color) }
            .setNegativeButton("Cancel", null)
            .create()
        picks.chunked(6).forEach { some ->
            content.addView(LinearLayout(this).apply {
                some.forEach { pick ->
                    addView(View(context).apply {
                        background = box(pick, if (pick == start) Color.GRAY else pick, 3)
                        contentDescription = "Color ${ShellTheme.hex(pick)}"
                        setOnClickListener {
                            done(pick)
                            dialog.dismiss()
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
        dialog.show()
    }

    // ---- helpers -------------------------------------------------------------------------------------

    protected fun box(fill: Int, stroke: Int, width: Int = 2, radius: Int = 8) = GradientDrawable().apply {
        cornerRadius = dp(radius).toFloat()
        setColor(fill)
        setStroke(dp(width), stroke)
    }

    protected fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}
