package app.bazaarshell

import android.app.Activity
import android.text.InputType
import android.widget.EditText
import android.widget.FrameLayout
import androidx.appcompat.app.AlertDialog

/** Your private notes on people. */
object Notes {
    fun edit(activity: Activity, prefs: Prefs, name: String, changed: () -> Unit) {
        if (name.isEmpty()) return
        val old = prefs.noteOn(name)
        val input = EditText(activity).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            minLines = 2
            hint = "Good buyer, pays fast"
            setText(old)
        }
        val pad = (20 * activity.resources.displayMetrics.density).toInt()
        fun save(text: String) {
            prefs.setNote(name, text)
            changed()
        }
        val dialog = AlertDialog.Builder(activity)
            .setTitle("Your note on $name")
            .setMessage("Stays on this phone. Neither they nor the site can see it.")
            .setView(FrameLayout(activity).apply {
                setPadding(pad, pad / 4, pad, 0)
                addView(input)
            })
            .setPositiveButton("Save") { _, _ -> save(input.text.toString()) }
            .setNegativeButton("Cancel", null)
        if (old != null) dialog.setNeutralButton("Delete") { _, _ -> save("") }
        dialog.show()
    }
}
