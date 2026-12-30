package app.bazaarshell

import android.app.Activity
import android.content.DialogInterface
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.ForegroundColorSpan
import android.text.style.RelativeSizeSpan
import android.view.View
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import androidx.core.graphics.ColorUtils

/** Hiding someone, and picking where. They are never told about any of this. */
object Hiding {
    /** One line to tick, with a smaller explanation under it. */
    fun box(activity: Activity, theme: ShellTheme, title: String, detail: String = "") = CheckBox(activity).apply {
        fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
        text = SpannableStringBuilder(title).apply {
            if (detail.isEmpty()) return@apply
            append("\n").append(detail)
            setSpan(RelativeSizeSpan(0.82f), title.length + 1, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            setSpan(ForegroundColorSpan(ColorUtils.blendARGB(theme.text, theme.surface, 0.3f)), title.length + 1, length, Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
        }
        textSize = 16f
        minHeight = dp(48)
        setLineSpacing(dp(4).toFloat(), 1f)
        setPadding(dp(12), dp(8), 0, dp(8))
    }

    /** Everything is ticked at first. For someone you hide already, it starts with what is hidden now. */
    fun ask(activity: Activity, prefs: Prefs, name: String, changed: () -> Unit) {
        val before = prefs.placesHidden(name)
        val ticked = before.ifEmpty { Place.ALL }.toMutableSet()
        val theme = prefs.theme
        fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()
        fun box(title: String, detail: String = "") = box(activity, theme, title, detail)
        val all = box("Everything")
        val boxes = Place.entries.associateWith { box(it.title, it.detail) }
        val dialog = Sheet(activity, theme)
            .setTitle(if (before.isEmpty()) "Hide $name?" else "Hiding $name")
            .setMessage("Untick what you still want to see. They are not told.")
            .setView(ScrollView(activity).apply {
                addView(LinearLayout(activity).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(dp(18), dp(4), dp(18), dp(4))
                    addView(all)
                    addView(View(activity).apply { setBackgroundColor(ColorUtils.blendARGB(theme.surface, theme.text, 0.18f)) }, LinearLayout.LayoutParams(MATCH_PARENT, dp(1)))
                    boxes.values.forEach(::addView)
                })
            })
            .setPositiveButton(if (before.isEmpty()) "Hide" else "Save") { _, _ -> set(activity, prefs, name, ticked, changed) }
            .setNegativeButton("Cancel", null)
        if (before.isNotEmpty()) dialog.setNeutralButton("Stop hiding") { _, _ -> set(activity, prefs, name, emptySet(), changed) }
        val shown = dialog.show()
        /** Everything is ticked while all places are, and with no place ticked there is nothing to save. */
        fun draw() {
            all.isChecked = ticked == Place.ALL
            boxes.forEach { (place, box) -> box.isChecked = place in ticked }
            shown.getButton(DialogInterface.BUTTON_POSITIVE).isEnabled = ticked.isNotEmpty()
        }
        all.setOnClickListener {
            if (all.isChecked) ticked += Place.ALL else ticked.clear()
            draw()
        }
        boxes.forEach { (place, box) ->
            box.setOnClickListener {
                if (box.isChecked) ticked += place else ticked -= place
                draw()
            }
        }
        draw()
    }

    /** @param places nothing shows them again everywhere */
    fun set(activity: Activity, prefs: Prefs, name: String, places: Set<Place>, changed: () -> Unit) {
        prefs.setHidden(name, places)
        changed()
        val text = if (places.isEmpty()) "$name is visible again" else "$name is hidden${Place.tail(places)}. Change it on their profile or in the app settings."
        Toast.makeText(activity, text, Toast.LENGTH_LONG).show()
    }
}
