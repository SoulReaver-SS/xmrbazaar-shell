package app.bazaarshell

import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.text.InputFilter
import android.text.InputType
import android.view.Gravity
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.TextView
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.graphics.ColorUtils

/** Everything you can change about one theme. Opens when you hold it in the settings. */
class ThemeActivity : Screen() {
    private val id by lazy { intent.getStringExtra(THEME) ?: prefs.themeId }

    private val kind get() = if (theme.season == null) "color scheme" else "theme"

    private val pickPicture = registerForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri == null) return@registerForActivityResult
        toast(if (OwnPicture.save(this, uri)) "This is your background now" else "That picture could not be opened")
        draw()
    }

    override fun look() = prefs.themeOf(id)

    /** Null takes the change back. */
    private fun set(key: String, value: String?) {
        prefs.change(id, key, value)
        draw()
    }

    override fun fill(list: LinearLayout) {
        val own = theme.changes
        if (prefs.themeId != id) list.row("Use this $kind", "You are looking at it without using it yet.") {
            prefs.themeId = id
            draw()
        }

        if (!theme.recolor) list.note("This one leaves the site's own colors alone, so only the text size and the weather can change.")
        if (theme.recolor) {
            list.heading("Colors")
            Shade.entries.forEach { shade ->
                val color = shade.of(theme)
                val swatch = View(this).apply {
                    background = box(color, ColorUtils.blendARGB(theme.surface, theme.text, 0.35f), 1)
                    layoutParams = LinearLayout.LayoutParams(dp(40), dp(28))
                }
                val undo = if (shade.key in own) ({ prefs.change(id, shade.key, null) }) else null
                list.row(shade.title, shade.detail, extra = swatch, undo = undo) {
                    pickColor(shade.title, color, shade.picks(theme.isDark)) { set(shade.key, ShellTheme.hex(it)) }
                }
            }
        }

        // What belongs to the scene stands together, also what several of them have.
        theme.choices.groupBy { if (it.season == null || it.season == "weather") it.season else theme.season }.forEach { (season, choices) ->
            list.heading(when (season) {
                null -> "Text and shape"
                "weather" -> "Snow and rain"
                else -> "What shows"
            })
            if (season == "lich") {
                val own = OwnPicture.exists(this)
                list.row(if (own) "Change your picture" else "Choose a picture", "Any picture from your phone as the background, art of the game for example. A copy of it stays in this app and is not part of a backup.") {
                    pickPicture.launch(arrayOf("image/*"))
                }
                if (own) list.row("Remove your picture", "Brings back the ruined tower.") {
                    OwnPicture.remove(this)
                    draw()
                }
            }
            choices.forEach { choice ->
                val now = theme.chosen(choice)
                val undo = if (choice.key in own) ({ prefs.change(id, choice.key, null) }) else null
                if (choice.isSwitch) list.toggle(choice.title, choice.detail, now != "off", undo) {
                    prefs.change(id, choice.key, if (it) null else "off")
                } else {
                    val name = choice.options.firstOrNull { it.first == now }?.second.orEmpty()
                    list.row(choice.title, listOf(name, choice.detail).filter(String::isNotEmpty).joinToString(". ")
                        .replace(". .", "."), undo = undo) {
                        choose(choice.title, choice.options, now) { prefs.change(id, choice.key, it.takeIf { picked -> picked != theme.usual(choice) }) }
                    }
                }
            }
            if (season != null && season != "weather") list.note("In your messages it stays behind the text. Orders and forms always stay clear.")
        }

        list.heading("This $kind")
        if (theme.recolor) list.row("Save as a copy", "Keeps the way it looks now under its own name, so you can have both.") { copy() }
        if (own.isNotEmpty()) list.row("Reset this $kind", if (prefs.isCopy(id)) "Back to the ${prefs.themeOf(theme.base).name} it was copied from." else "Back to exactly how it came.") {
            ask("Reset ${theme.name}?", "Everything you changed about this $kind goes away. Your other ones stay as they are.", "Reset") {
                prefs.resetTheme(id)
                draw()
            }
        }
        if (prefs.isCopy(id)) list.row("Delete this copy", "The $kind it was copied from stays.") {
            ask("Delete ${theme.name}?", "This cannot be undone.", "Delete") {
                prefs.deleteCopy(id)
                finish()
            }
        }
    }

    /** A theme of your own that starts out as this one. */
    private fun copy() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            filters = arrayOf(InputFilter.LengthFilter(24))
            hint = "Name"
            setText("My ${theme.name}".take(24))
            selectAll()
        }
        Sheet(this, theme)
            .setTitle("Save as a copy")
            .setView(padded(input))
            .setPositiveButton("Save") { _, _ ->
                prefs.copyTheme(theme, input.text.toString().trim().ifEmpty { "My $kind" })
                toast("Saved, and in use now")
                finish()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    /** A small stand in for the site, so every change shows at once. */
    override fun top(): View {
        val size = theme.textSize / 100f
        val corners = when (theme.chosen(Choice.CORNERS)) { "square" -> 0; "round" -> 18; else -> 6 }
        val accentBar = theme.chosen(Choice.BAR) == "accent"
        val barColor = if (accentBar) theme.accent else theme.surface
        val onAccent = Sheet.readableOn(theme.accent)
        val line = if (theme.chosen(Choice.BORDERS) == "off") theme.surface else ColorUtils.blendARGB(theme.surface, theme.text, 0.2f)
        fun text(value: String, sp: Float, color: Int, bold: Boolean = false) = TextView(this).apply {
            text = value
            textSize = sp * size
            setTextColor(color)
            if (bold) setTypeface(typeface, Typeface.BOLD)
        }
        val bar = LinearLayout(this).apply {
            gravity = Gravity.CENTER_VERTICAL
            setBackgroundColor(barColor)
            setPadding(dp(14), dp(10), dp(14), dp(10))
            addView(text("xmr", 17f, if (accentBar) onAccent else theme.accent, true))
            addView(text("bazaar", 17f, if (accentBar) onAccent else theme.text, true), LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
            addView(text(theme.name, 13f, if (accentBar) onAccent else ColorUtils.blendARGB(theme.text, theme.surface, 0.3f)))
        }
        val card = LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            background = box(theme.surface, line, 1, corners)
            setPadding(dp(14), dp(10), dp(14), dp(12))
            addView(text("ThinkPad X220, coreboot", 16f, theme.text, true))
            addView(LinearLayout(context).apply {
                addView(text("0.35 XMR, by ", 14f, ColorUtils.blendARGB(theme.text, theme.surface, 0.3f)))
                addView(text("@seller", 14f, theme.link ?: theme.accent).apply { paint.isUnderlineText = true })
            })
            addView(text("Buy", 14f, onAccent, true).apply {
                gravity = Gravity.CENTER
                background = GradientDrawable().apply { setColor(theme.accent); cornerRadius = dp(corners).toFloat() }
                setPadding(dp(24), dp(7), dp(24), dp(7))
            }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { topMargin = dp(8) })
        }
        return LinearLayout(this).apply {
            orientation = LinearLayout.VERTICAL
            setBackgroundColor(theme.bg)
            contentDescription = "Preview"
            addView(bar, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT))
            addView(card, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { setMargins(dp(16), dp(10), dp(16), dp(10)) })
            addView(View(context).apply { setBackgroundColor(ColorUtils.blendARGB(theme.bg, theme.text, 0.2f)) }, LinearLayout.LayoutParams(MATCH_PARENT, dp(1)))
        }
    }

    companion object {
        private const val THEME = "theme"
        fun open(context: Context, id: String) = context.startActivity(Intent(context, ThemeActivity::class.java).putExtra(THEME, id))
    }
}
