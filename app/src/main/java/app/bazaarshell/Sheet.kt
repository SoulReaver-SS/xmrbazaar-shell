package app.bazaarshell

import android.app.Activity
import android.content.DialogInterface
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.InsetDrawable
import android.graphics.drawable.RippleDrawable
import android.view.Gravity
import android.view.View
import android.view.ViewGroup
import android.view.ViewGroup.LayoutParams.MATCH_PARENT
import android.view.ViewGroup.LayoutParams.WRAP_CONTENT
import android.widget.BaseAdapter
import android.widget.Button
import android.widget.CompoundButton
import android.widget.EditText
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.RadioButton
import android.widget.SeekBar
import android.widget.TextView
import androidx.annotation.DrawableRes
import androidx.appcompat.app.AlertDialog
import androidx.core.graphics.ColorUtils
import androidx.core.view.children

/** Menus and questions in the colors of the theme, with round corners. Android's own come in the same grey for every theme. */
class Sheet(private val activity: Activity, private val theme: ShellTheme = Prefs(activity).theme) : AlertDialog.Builder(activity) {
    /** One row to tap. detail is the smaller line under it. */
    class Item(val title: String, val detail: String = "", @DrawableRes val icon: Int = 0)

    private val muted = ColorUtils.blendARGB(theme.text, theme.surface, 0.3f)

    /** Rows to tap, with a line of explanation or an icon where there is one. */
    fun rows(items: List<Item>, pick: (Int) -> Unit) = apply { setAdapter(Rows(items)) { _, i -> pick(i) } }

    override fun setItems(items: Array<out CharSequence>?, listener: DialogInterface.OnClickListener?): AlertDialog.Builder =
        setAdapter(Rows(items.orEmpty().map { Item(it.toString()) }), listener)

    override fun setSingleChoiceItems(items: Array<out CharSequence>?, checkedItem: Int, listener: DialogInterface.OnClickListener?): AlertDialog.Builder =
        setSingleChoiceItems(Rows(items.orEmpty().map { Item(it.toString()) }, checkedItem), checkedItem, listener)

    override fun show(): AlertDialog = super.show().also(::paint)

    /** Under the button at the top right, where the finger already is. */
    fun showInCorner(): AlertDialog = show().apply {
        window?.run {
            attributes = attributes.apply {
                gravity = Gravity.TOP or Gravity.END
                y = dp(44)
            }
            setLayout(minOf(dp(352), activity.resources.displayMetrics.widthPixels), WRAP_CONTENT)
        }
    }

    /** Android draws its own windows gray. This gives them the colors, corners and spacing of the theme. */
    private fun paint(dialog: AlertDialog) {
        val card = shape(theme.surface, 20).apply { setStroke(dp(1), ColorUtils.blendARGB(theme.surface, theme.text, 0.18f)) }
        dialog.window?.setBackgroundDrawable(InsetDrawable(card, dp(16), dp(24), dp(16), dp(24)))
        dialog.findViewById<TextView>(android.R.id.message)?.run {
            tint(this)
            textSize = 15f
            setTextColor(muted)
            setLineSpacing(dp(3).toFloat(), 1f)
            setPadding(paddingLeft, dp(10), paddingRight, dp(6))
        }
        dialog.findViewById<TextView>(androidx.appcompat.R.id.alertTitle)?.run {
            setTextColor(theme.text)
            setTypeface(typeface, Typeface.BOLD)
        }
        dialog.findViewById<ViewGroup>(androidx.appcompat.R.id.custom)?.let(::tint)
        dialog.listView?.run {
            selector = RippleDrawable(ColorStateList.valueOf(ColorUtils.setAlphaComponent(theme.accent, 70)), null, shape(Color.WHITE, 0))
            divider = null
            setPadding(0, dp(8), 0, dp(8))
            clipToPadding = false
        }
        listOf(DialogInterface.BUTTON_POSITIVE, DialogInterface.BUTTON_NEGATIVE, DialogInterface.BUTTON_NEUTRAL).forEach { which ->
            dialog.getButton(which)?.let { button(it, which == DialogInterface.BUTTON_POSITIVE) }
        }
        (dialog.getButton(DialogInterface.BUTTON_POSITIVE)?.parent as? LinearLayout)?.run {
            isBaselineAligned = false // it pushes buttons with a margin up, and out of view
            setPadding(dp(16), dp(10), dp(16), dp(16))
        }
    }

    /** main is the one that does what the window is about. */
    private fun button(button: Button, main: Boolean) = button.run {
        isAllCaps = false
        textSize = 15f
        letterSpacing = 0f
        minHeight = dp(44)
        minimumHeight = dp(44)
        setPadding(dp(18), dp(6), dp(18), dp(6))
        val ink = if (main) readableOn(theme.accent) else theme.text
        setTextColor(ColorStateList(arrayOf(intArrayOf(android.R.attr.state_enabled), intArrayOf()), intArrayOf(ink, ColorUtils.setAlphaComponent(ink, 110))))
        val face = if (main) shape(theme.accent, 10) else shape(theme.surface, 10).apply { setStroke(dp(1), ColorUtils.blendARGB(theme.surface, theme.text, 0.25f)) }
        background = RippleDrawable(ColorStateList.valueOf(ColorUtils.setAlphaComponent(ink, 50)), face, null)
        (layoutParams as? ViewGroup.MarginLayoutParams)?.run {
            marginStart = dp(if (visibility == View.VISIBLE) 8 else 0)
            topMargin = dp(3)
            bottomMargin = dp(3)
        }
    }

    /** Text fields, boxes and labels a question brings along. */
    private fun tint(view: View) {
        val marks = ColorStateList(arrayOf(intArrayOf(android.R.attr.state_checked), intArrayOf()), intArrayOf(theme.accent, muted))
        when (view) {
            is SeekBar -> {
                view.thumbTintList = ColorStateList.valueOf(theme.accent)
                view.progressTintList = ColorStateList.valueOf(theme.accent)
            }
            is EditText -> {
                view.setTextColor(theme.text)
                view.setHintTextColor(ColorUtils.blendARGB(theme.text, theme.surface, 0.45f))
                view.backgroundTintList = ColorStateList.valueOf(theme.accent)
                view.highlightColor = ColorUtils.setAlphaComponent(theme.accent, 90)
            }
            is CompoundButton -> {
                view.setTextColor(theme.text)
                view.buttonTintList = marks
            }
            is TextView -> {
                view.setTextColor(theme.text)
                view.setLinkTextColor(theme.accent)
            }
            is ViewGroup -> view.children.forEach(::tint)
        }
    }

    /** @param checked draws a circle in front of every row, with this one filled */
    private inner class Rows(private val items: List<Item>, private val checked: Int? = null) : BaseAdapter() {
        override fun getCount() = items.size
        override fun getItem(position: Int) = items[position]
        override fun getItemId(position: Int) = position.toLong()

        override fun getView(position: Int, old: View?, parent: ViewGroup): View = LinearLayout(activity).apply {
            val item = items[position]
            gravity = Gravity.CENTER_VERTICAL
            minimumHeight = dp(52)
            setPadding(dp(24), dp(11), dp(24), dp(11))
            if (item.icon != 0) addView(ImageView(activity).apply {
                setImageResource(item.icon)
                setColorFilter(theme.accent)
            }, LinearLayout.LayoutParams(dp(24), dp(24)).apply { marginEnd = dp(18) })
            if (checked != null) addView(RadioButton(activity).apply {
                isChecked = position == checked
                isClickable = false // the whole row is the button
                isFocusable = false
                tint(this)
            }, LinearLayout.LayoutParams(WRAP_CONTENT, WRAP_CONTENT).apply { marginEnd = dp(10) })
            addView(LinearLayout(activity).apply {
                orientation = LinearLayout.VERTICAL
                addView(TextView(activity).apply {
                    text = item.title
                    textSize = 16f
                    setTextColor(theme.text)
                })
                if (item.detail.isNotEmpty()) addView(TextView(activity).apply {
                    text = item.detail
                    textSize = 13f
                    setTextColor(muted)
                    setLineSpacing(dp(2).toFloat(), 1f)
                    setPadding(0, dp(4), 0, 0)
                })
            }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f))
        }
    }

    private fun shape(fill: Int, radius: Int) = GradientDrawable().apply {
        cornerRadius = dp(radius).toFloat()
        setColor(fill)
    }

    private fun dp(value: Int) = (value * activity.resources.displayMetrics.density).toInt()

    companion object {
        /** White or black, whichever can be read on that color. */
        fun readableOn(color: Int) = if (ColorUtils.calculateContrast(Color.WHITE, color) >= 3) Color.WHITE else Color.BLACK
    }
}
