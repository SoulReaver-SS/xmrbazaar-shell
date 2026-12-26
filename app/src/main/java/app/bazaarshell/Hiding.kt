package app.bazaarshell

import android.app.Activity
import android.text.SpannableStringBuilder
import android.text.Spanned
import android.text.style.RelativeSizeSpan
import android.widget.CheckBox
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.Toast
import androidx.appcompat.app.AlertDialog

/** Hiding someone, and picking where. They are never told about any of this. */
object Hiding {
    /** Everything is ticked at first. For someone you hide already, it starts with what is hidden now. */
    fun ask(activity: Activity, prefs: Prefs, name: String, changed: () -> Unit) {
        val before = prefs.placesHidden(name)
        val ticked = before.ifEmpty { Place.ALL }.toMutableSet()
        val pad = (16 * activity.resources.displayMetrics.density).toInt()
        fun box(title: String, detail: String = "") = CheckBox(activity).apply {
            text = SpannableStringBuilder(title).apply {
                if (detail.isNotEmpty()) append("\n").append(detail, RelativeSizeSpan(0.8f), Spanned.SPAN_EXCLUSIVE_EXCLUSIVE)
            }
            textSize = 16f
            minHeight = pad * 3
        }
        val all = box("Everything")
        val boxes = Place.entries.associateWith { box(it.title, it.detail) }
        val dialog = AlertDialog.Builder(activity)
            .setTitle(if (before.isEmpty()) "Hide $name?" else "Hiding $name")
            .setMessage("Untick what you still want to see. They are not told.")
            .setView(ScrollView(activity).apply {
                addView(LinearLayout(activity).apply {
                    orientation = LinearLayout.VERTICAL
                    setPadding(pad, 0, pad, 0)
                    addView(all)
                    boxes.values.forEach(::addView)
                })
            })
            .setPositiveButton(if (before.isEmpty()) "Hide" else "Save") { _, _ -> set(activity, prefs, name, ticked, changed) }
            .setNegativeButton("Cancel", null)
        if (before.isNotEmpty()) dialog.setNeutralButton("Stop hiding") { _, _ -> set(activity, prefs, name, emptySet(), changed) }
        val shown = dialog.show()
        fun draw() {
            all.isChecked = ticked == Place.ALL
            boxes.forEach { (place, box) -> box.isChecked = place in ticked }
            shown.getButton(AlertDialog.BUTTON_POSITIVE).isEnabled = ticked.isNotEmpty()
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
