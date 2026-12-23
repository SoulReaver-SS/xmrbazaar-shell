package app.bazaarshell

import android.Manifest
import android.annotation.SuppressLint
import android.content.Intent
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.SeekBar
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.core.graphics.ColorUtils
import androidx.core.net.toUri
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.widget.doAfterTextChanged
import androidx.lifecycle.lifecycleScope
import kotlinx.coroutines.launch

class SettingsActivity : AppCompatActivity() {
    private lateinit var prefs: Prefs
    private lateinit var scroll: ScrollView
    private var theme = ShellTheme.PRESETS.first()

    private val askNotifications = registerForActivityResult(ActivityResultContracts.RequestPermission()) { draw() }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        prefs = Prefs(this)
        scroll = ScrollView(this)
        setContentView(scroll)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        ViewCompat.setOnApplyWindowInsetsListener(scroll) { view, insets ->
            val bars = insets.getInsets(WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout())
            view.setPadding(bars.left, bars.top, bars.right, bars.bottom)
            WindowInsetsCompat.CONSUMED
        }
    }

    override fun onResume() {
        super.onResume()
        draw()
    }

    /** Rebuilds the screen, so it always previews the selected theme. */
    private fun draw() {
        theme = prefs.theme
        scroll.setBackgroundColor(theme.bg)
        WindowCompat.getInsetsController(window, scroll).apply {
            isAppearanceLightStatusBars = !theme.isDark
            isAppearanceLightNavigationBars = !theme.isDark
        }
        val list = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setPadding(dp(16), dp(12), dp(16), dp(32))
        }

        list.heading("Alerts")
        list.modeRow(AlertMode.OFF, "Off", null)
        list.modeRow(AlertMode.NORMAL, "Every 15 minutes", "Light on battery. Android may stretch this while the phone sleeps.")
        list.modeRow(AlertMode.FAST, "Every 5 minutes", "Keeps a small permanent notification.")
        if (prefs.alertMode != AlertMode.OFF) {
            list.note("Each check may make you look online on the site, which can hold back its own message alerts.")
            if (!getSystemService(PowerManager::class.java).isIgnoringBatteryOptimizations(packageName)) {
                list.row("Allow background use", "Stops Android from pausing the checks. Pick this app and choose Don't optimize.") {
                    startActivity(Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
                }
            }
            list.row("Check now", prefs.lastCheck) {
                lifecycleScope.launch {
                    Alerts.check(applicationContext)
                    draw()
                }
            }
        }
        list.row("Send a test alert", null) {
            if (!askForNotifications()) Alerts.test(this)
        }
        list.row("Notification settings", null) {
            startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            )
        }

        if (prefs.themeId == ShellTheme.CUSTOM) {
            val custom = prefs.custom
            list.heading("Custom colors")
            list.colorRow("Background", custom.bg) { prefs.custom = prefs.custom.copy(bg = it) }
            list.colorRow("Cards", custom.surface) { prefs.custom = prefs.custom.copy(surface = it) }
            list.colorRow("Text", custom.text) { prefs.custom = prefs.custom.copy(text = it) }
            list.colorRow("Accent", custom.accent) { prefs.custom = prefs.custom.copy(accent = it) }
        } else if (theme.recolor) {
            list.heading("Accent for ${theme.name}")
            list.addView(accentPicker())
        }

        (ShellTheme.PRESETS + prefs.custom).groupBy { it.group }.forEach { (group, themes) ->
            list.heading("Themes: ${group.title}")
            themes.chunked(2).forEach { list.addView(themeCards(it)) }
        }
        list.note("Bazaar Shell ${packageManager.getPackageInfo(packageName, 0).versionName}. Unofficial, not made by XmrBazaar.")

        val position = scroll.scrollY
        scroll.removeAllViews()
        scroll.addView(list)
        scroll.post { scroll.scrollTo(0, position) }
    }

    // ---- rows ------------------------------------------------------------------------------------

    private fun LinearLayout.heading(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 14f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setPadding(dp(4), dp(20), dp(4), dp(8))
        ViewCompat.setAccessibilityHeading(this, true)
    })

    private fun LinearLayout.note(text: String) = addView(TextView(context).apply {
        this.text = text
        textSize = 13f
        setTextColor(ColorUtils.blendARGB(theme.text, theme.bg, 0.3f))
        setPadding(dp(4), dp(8), dp(4), dp(8))
    })

    private fun LinearLayout.row(
        title: String, detail: String?, selected: Boolean = false, extra: View? = null, onClick: () -> Unit
    ) {
        val texts = LinearLayout(context).apply {
            orientation = LinearLayout.VERTICAL
            addView(TextView(context).apply {
                text = title
                textSize = 16f
                setTextColor(theme.text)
            })
            if (detail != null) addView(TextView(context).apply {
                text = detail
                textSize = 13f
                setTextColor(ColorUtils.blendARGB(theme.text, theme.surface, 0.3f))
            })
        }
        val row = LinearLayout(context).apply {
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(52)
            setPadding(dp(14), dp(10), dp(14), dp(10))
            background = box(theme.surface, if (selected) theme.accent else theme.surface)
            isSelected = selected
            addView(texts, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            if (extra != null) addView(extra)
            setOnClickListener { onClick() }
        }
        addView(row, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { bottomMargin = dp(6) })
    }

    /** Up to two theme cards side by side, each drawn in its own colors. */
    private fun themeCards(items: List<ShellTheme>): View {
        val line = LinearLayout(this)
        items.forEachIndexed { i, item ->
            val selected = prefs.themeId == item.id
            val card = LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(dp(12), dp(10), dp(12), dp(10))
                background = if (selected) box(item.bg, theme.text, 3)
                else box(item.bg, ColorUtils.blendARGB(item.bg, item.text, 0.25f), 1)
                contentDescription = item.name + if (selected) ", selected" else ""
                addView(TextView(context).apply {
                    text = item.name
                    textSize = 15f
                    setTextColor(item.text)
                    maxLines = 1
                })
                val bar = LinearLayout(context)
                bar.addView(View(context).apply { background = box(item.surface, item.surface) },
                    LinearLayout.LayoutParams(0, dp(16), 2f))
                bar.addView(View(context).apply { background = box(item.accent, item.accent) },
                    LinearLayout.LayoutParams(0, dp(16), 1f).apply { marginStart = dp(6) })
                addView(bar, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(8) })
                setOnClickListener {
                    prefs.themeId = item.id
                    prefs.accent = null
                    draw()
                }
            }
            line.addView(card, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply {
                bottomMargin = dp(8)
                if (i > 0) marginStart = dp(8)
            })
        }
        if (items.size == 1) line.addView(View(this), LinearLayout.LayoutParams(0, 1, 1f).apply { marginStart = dp(8) })
        return line
    }

    private fun LinearLayout.modeRow(mode: AlertMode, title: String, detail: String?) =
        row(title, detail, selected = prefs.alertMode == mode) {
            prefs.alertMode = mode
            if (mode != AlertMode.OFF) askForNotifications()
            Alerts.applyMode(this@SettingsActivity)
            draw()
        }

    private fun LinearLayout.colorRow(title: String, color: Int, save: (Int) -> Unit) {
        val swatch = View(context).apply { background = box(color, ColorUtils.blendARGB(theme.surface, theme.text, 0.3f), 1) }
        swatch.layoutParams = LinearLayout.LayoutParams(dp(40), dp(28))
        row(title, ShellTheme.hex(color), extra = swatch) {
            pickColor(title, color) {
                save(it)
                draw()
            }
        }
    }

    private fun accentPicker(): View {
        val row = LinearLayout(this)
        ShellTheme.ACCENTS.forEach { color ->
            val selected = theme.accent == color
            row.addView(View(this).apply {
                background = box(color, if (selected) theme.text else color, 3)
                contentDescription = "Accent ${ShellTheme.hex(color)}" + if (selected) ", selected" else ""
                setOnClickListener {
                    prefs.accent = color
                    draw()
                }
            }, LinearLayout.LayoutParams(0, dp(44), 1f).apply { marginEnd = dp(5) })
        }
        return row
    }

    // ---- color picker ------------------------------------------------------------------------------

    @SuppressLint("SetTextI18n")
    private fun pickColor(title: String, start: Int, done: (Int) -> Unit) {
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
            addView(preview, LinearLayout.LayoutParams(MATCH_PARENT, dp(56)))
            bars.forEach { (name, bar) ->
                addView(TextView(context).apply {
                    text = name
                    setPadding(0, dp(12), 0, dp(4))
                })
                addView(bar)
            }
            addView(code)
        }
        show(fromText = false)
        AlertDialog.Builder(this)
            .setTitle(title)
            .setView(ScrollView(this).apply { addView(content) })
            .setPositiveButton("Use color") { _, _ -> done(color) }
            .setNegativeButton("Cancel", null)
            .show()
    }

    // ---- helpers -------------------------------------------------------------------------------------

    /** True if the permission dialog had to be shown. */
    private fun askForNotifications(): Boolean {
        if (Build.VERSION.SDK_INT < 33) return false
        if (checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED) return false
        if (shouldShowRequestPermissionRationale(Manifest.permission.POST_NOTIFICATIONS)) {
            // Denied before: Android may not ask again, so go to the switch itself.
            startActivity(
                Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, "package:$packageName".toUri())
            )
        } else {
            askNotifications.launch(Manifest.permission.POST_NOTIFICATIONS)
        }
        return true
    }

    private fun box(fill: Int, stroke: Int, width: Int = 2) = GradientDrawable().apply {
        cornerRadius = dp(8).toFloat()
        setColor(fill)
        setStroke(dp(width), stroke)
    }

    private fun dp(value: Int) = (value * resources.displayMetrics.density).toInt()
}
