package app.bazaarshell

import android.app.Activity
import android.text.InputType
import android.widget.EditText
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.RadioGroup
import java.text.DateFormat

/** Your private notes on people. */
object Notes {
    fun date(note: Prefs.Note): String = if (note.changed == 0L) "" else DateFormat.getDateInstance(DateFormat.MEDIUM).format(note.changed)

    /** Shows a note, with a way to change it. */
    fun read(activity: Activity, prefs: Prefs, name: String, changed: () -> Unit) {
        val note = prefs.noteOn(name) ?: return edit(activity, prefs, name, changed)
        val kind = if (note.kind == Prefs.Note.Kind.PLAIN) "" else " (${note.kind.inText})"
        Sheet(activity)
            .setTitle("Your note on $name$kind")
            .setMessage(listOf(note.text, date(note)).filter(String::isNotEmpty).joinToString("\n\n"))
            .setPositiveButton("Close", null)
            .setNeutralButton("Change") { _, _ -> edit(activity, prefs, name, changed) }
            .show()
    }

    /** Writes or changes one. The page only learns the kind and the text it has to show, over the private line. */
    fun edit(activity: Activity, prefs: Prefs, name: String, changed: () -> Unit) {
        if (name.isEmpty()) return
        val old = prefs.noteOn(name)
        val input = EditText(activity).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            minLines = 2
            hint = "Good buyer, pays fast"
            setText(old?.text)
        }
        val kinds = RadioGroup(activity)
        Prefs.Note.Kind.entries.forEach { kind ->
            kinds.addView(RadioButton(activity).apply {
                id = kind.ordinal + 1
                text = kind.title
                minHeight = (44 * resources.displayMetrics.density).toInt()
            })
        }
        kinds.check((old?.kind ?: Prefs.Note.Kind.PLAIN).ordinal + 1)
        val pad = (20 * activity.resources.displayMetrics.density).toInt()
        fun save(text: String, kind: Prefs.Note.Kind) {
            prefs.setNote(name, text, kind)
            changed()
        }
        val dialog = Sheet(activity)
            .setTitle("Your note on $name")
            .setMessage("Stays on this phone. Neither they nor the site can read it.")
            .setView(LinearLayout(activity).apply {
                orientation = LinearLayout.VERTICAL
                setPadding(pad, pad / 4, pad, 0)
                addView(input)
                addView(kinds)
            })
            .setPositiveButton("Save") { _, _ -> save(input.text.toString(), Prefs.Note.Kind.entries[maxOf(kinds.checkedRadioButtonId - 1, 0)]) }
            .setNegativeButton("Cancel", null)
        if (old != null) dialog.setNeutralButton("Delete") { _, _ -> save("", Prefs.Note.Kind.PLAIN) }
        dialog.show()
    }
}
