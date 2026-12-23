package app.bazaarshell

import android.app.Activity
import android.text.InputType
import android.widget.EditText
import android.widget.FrameLayout
import androidx.appcompat.app.AlertDialog

/** Dialogs for the replies you use a lot. */
class Replies(private val activity: Activity, private val prefs: Prefs, private val changed: () -> Unit = {}) {

    /** In a chat: pick one to put into the message box. */
    fun pick(use: (String) -> Unit) {
        val replies = prefs.replies
        if (replies.isEmpty()) return edit(null) { pick(use) }
        AlertDialog.Builder(activity)
            .setTitle("Saved replies")
            .setItems(replies.map(::short).toTypedArray()) { _, i -> use(replies[i]) }
            .setPositiveButton("Edit replies") { _, _ -> manage() }
            .setNegativeButton("Cancel", null)
            .show()
    }

    fun manage() {
        val replies = prefs.replies
        if (replies.isEmpty()) return edit(null) { manage() }
        AlertDialog.Builder(activity)
            .setTitle("Tap a reply to change it")
            .setItems(replies.map(::short).toTypedArray()) { _, i -> edit(i) { manage() } }
            .setPositiveButton("Add reply") { _, _ -> edit(null) { manage() } }
            .setNegativeButton("Close", null)
            .show()
    }

    private fun edit(index: Int?, then: () -> Unit) {
        val input = EditText(activity).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            minLines = 3
            hint = "Yes, still available. Ships within 2 days."
            if (index != null) setText(prefs.replies[index])
        }
        val pad = (20 * activity.resources.displayMetrics.density).toInt()
        val dialog = AlertDialog.Builder(activity)
            .setTitle(if (index == null) "New saved reply" else "Change reply")
            .setView(FrameLayout(activity).apply {
                setPadding(pad, pad / 4, pad, 0)
                addView(input)
            })
            .setPositiveButton("Save") { _, _ ->
                val text = input.text.toString().trim()
                val list = prefs.replies.toMutableList()
                when {
                    text.isEmpty() -> return@setPositiveButton
                    index == null -> list.add(text)
                    else -> list[index] = text
                }
                save(list)
                then()
            }
            .setNegativeButton("Cancel", null)
        if (index != null) dialog.setNeutralButton("Delete") { _, _ -> save(prefs.replies.filterIndexed { i, _ -> i != index }) }
        dialog.show()
    }

    private fun save(replies: List<String>) {
        prefs.replies = replies
        changed()
    }

    private fun short(text: String) = text.replace('\n', ' ').let { if (it.length > 80) it.take(78) + "..." else it }
}
