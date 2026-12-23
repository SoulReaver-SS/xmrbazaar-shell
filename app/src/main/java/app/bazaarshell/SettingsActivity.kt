package app.bazaarshell

import android.Manifest
import android.annotation.SuppressLint
import android.app.TimePickerDialog
import android.appwidget.AppWidgetManager
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Color
import android.graphics.drawable.GradientDrawable
import android.os.Build
import android.os.Bundle
import android.os.PowerManager
import android.provider.Settings
import android.text.InputFilter
import android.text.InputType
import android.text.format.DateFormat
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
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AlertDialog
import androidx.appcompat.app.AppCompatActivity
import androidx.appcompat.widget.SwitchCompat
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
    private var theme = ShellTheme.DEFAULT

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

        list.note(
            "ALPHA, very experimental. Many features have never been tested on a real phone and may fail or miss messages. " +
                "Do not rely on this app alone for anything important.\n\nCheck the code yourself and use it at your own risk. " +
                "We accept no responsibility for anything that goes wrong."
        )
        drawAlerts(list)
        drawBrowsing(list)

        list.heading("App icon")
        AppIcon.entries.groupBy { it.set }.forEach { (set, icons) ->
            list.note(set)
            icons.chunked(4).forEach { list.addView(iconRow(it)) }
        }

        if (theme.season != null) {
            list.heading("Decorations")
            list.toggle("Moving decorations", "Chats, orders and forms always stay calm.", prefs.motion) { prefs.motion = it }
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
        list.note("${getString(R.string.app_name)} ${packageManager.getPackageInfo(packageName, 0).versionName}. Unofficial, not made by or affiliated with XmrBazaar.")

        val position = scroll.scrollY
        scroll.removeAllViews()
        scroll.addView(list)
        scroll.post { scroll.scrollTo(0, position) }
    }

    private fun drawAlerts(list: LinearLayout) {
        list.heading("Alerts")
        val every = prefs.checkEvery
        val speed = when {
            every == 0 -> "Off. You only see news when you open the app."
            prefs.instant -> "Instant messages, the rest every minute. Permanent notification, uses the most battery."
            prefs.needsService -> "Every ${minutes(every)}. Permanent notification, more battery, about ${dailyData(every)} MB a day."
            else -> "Every ${minutes(every)}, light on battery. Android may run a check a little late."
        }
        list.row("How fast", speed) { pickSpeed() }
        if (prefs.needsService) {
            // Android only lets you flip this one yourself, so go straight to its switch.
            val shown = Alerts.serviceNotificationShown(this)
            list.row(
                if (shown) "Hide the permanent notification" else "Show the permanent notification",
                if (shown) "Turn off the switch on the next screen. The checks keep running."
                else "It is hidden, and the checks keep running.",
            ) {
                startActivity(
                    Intent(Settings.ACTION_CHANNEL_NOTIFICATION_SETTINGS)
                        .putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
                        .putExtra(Settings.EXTRA_CHANNEL_ID, Alerts.CHANNEL_SERVICE)
                )
            }
        }
        if (every != 0) {
            val remind = prefs.remindEvery
            list.row("Remind me until I read it", if (remind == 0) "Off. Repeats the alert for messages and orders you have not read yet." else "Messages and orders, every ${minutes(remind)}") {
                choose("Remind me", listOf(0, 5, 10, 15, 30, 60, 120).map { it to if (it == 0) "Off" else "Every ${minutes(it)}" }, remind) {
                    prefs.remindEvery = it
                }
            }
            val quiet = prefs.quiet
            list.row(
                "Quiet hours",
                if (quiet == null) "Off. Pick the hours when alerts arrive without a sound." else "${QuietHours.clock(quiet.from)} to ${QuietHours.clock(quiet.to)}. Alerts arrive without a sound.",
            ) { pickQuietHours() }
            val feedCost = "Looks every 30 minutes at most, about 4 MB a day."
            val searches = prefs.searches
            list.row("Watch for new listings", if (searches.isEmpty()) "Off. Alerts you when a new listing has your words in it. $feedCost" else searches.joinToString(", ")) { editSearches() }
            val followed = prefs.followed
            list.row("Followed sellers", if (followed.isEmpty()) "Nobody. Hold a username on any page, and you get an alert when they post a new listing. $feedCost" else followed.joinToString(", ")) {
                showPeople("Followed sellers", "unfollow them", "Follow", { prefs.followed }, prefs::setFollowed)
            }
            list.toggle("Price drops on my wishlist", "Alerts you when a seller lowers a price. Looks every 6 hours, under 1 MB a day.", prefs.watchPrices) {
                prefs.watchPrices = it
            }
            val auto = when {
                !prefs.autoReply -> "Off. Answers new messages in your name while you are away. Needs Instant messages."
                !prefs.instant -> "On, but it only works with Instant messages. Pick that under How fast."
                else -> "On: ${prefs.autoReplyText}" + if (prefs.lastAutoReply == 0L) "" else
                    "\nLast sent ${java.text.DateFormat.getDateTimeInstance(java.text.DateFormat.SHORT, java.text.DateFormat.SHORT).format(prefs.lastAutoReply)}"
            }
            list.row("Auto reply", auto) { editAutoReply() }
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
        list.row("Home screen widget", "Shows unread messages, orders and the rest as of the last check. Uses no extra data.") { addWidget() }
        list.row("Send a test alert", "Shows whether alerts reach you, without waiting for a real one.") {
            if (!askForNotifications()) Alerts.test(this)
        }
        list.row("Sounds and muting", "Messages, orders, forum and listings each have their own switch.") {
            startActivity(
                Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName)
            )
        }
        if (every != 0) {
            list.note("Each check may make you look online on the site, and the site can hold back its own email and push alerts while you look online.")
        }
    }

    private fun drawBrowsing(list: LinearLayout) {
        list.heading("Browsing")
        val hidden = prefs.hidden
        list.row("Hidden people", if (hidden.isEmpty()) "Nobody. Hold a username on any page to hide them." else hidden.joinToString(", ")) {
            showPeople("Hidden people", "show them again", "Hide", { prefs.hidden }, prefs::setHidden)
        }
        list.toggle("Private notes on people", "Shown above their profile, listings and chat. They stay on this phone, the site never sees them, and uninstalling deletes them.", prefs.showNotes) {
            prefs.showNotes = it
        }
        if (prefs.showNotes) {
            val notes = prefs.notes.values.sortedBy { it.name.lowercase() }
            list.row("Your notes", if (notes.isEmpty()) "None yet. Hold a username on any page to write one." else notes.joinToString(", ") { it.name }) {
                if (notes.isEmpty()) return@row
                AlertDialog.Builder(this)
                    .setTitle("Your notes")
                    .setItems(notes.map { "${it.name}: ${it.text}".take(100) }.toTypedArray()) { _, i -> Notes.edit(this, prefs, notes[i].name, ::draw) }
                    .setNegativeButton("Close", null)
                    .show()
            }
        }
        list.toggle("Hide sellers gone for 30 days", "Listings of sellers not seen for 30 days. Looks up each seller once while you scroll, which uses a little data.", prefs.hideGone) {
            prefs.hideGone = it
        }
        list.toggle("Hide listings older than 30 days", "By the date they were posted. Reads those dates once, under 1 MB. Boosted listings stay.", prefs.hideOld) {
            prefs.hideOld = it
        }
        list.toggle("Hide comments from flagged people", "People the site itself marks with a warning badge.", prefs.hideFlagged) {
            prefs.hideFlagged = it
        }
        list.toggle("Hide the homepage banner", "The artwork and sponsor at the top, so listings come first.", prefs.hideBanner) { prefs.hideBanner = it }
        list.toggle("Hide the featured section", "The homepage block with listings that sellers paid to boost. They still show in search.", prefs.hideFeatured) { prefs.hideFeatured = it }

        list.heading("Extras")
        list.toggle("Reconnect chats", "When the messenger or trollbox drops, it comes back by itself once you use the page again. Off works like the website.", prefs.reconnect) { prefs.reconnect = it }
        list.toggle("Saved replies button", "Above the message box in a chat. Fills in a message you wrote before, and you still press send.", prefs.showReplies) { prefs.showReplies = it }
        if (prefs.showReplies) {
            val replies = prefs.replies.size
            list.row("Edit saved replies", if (replies == 0) "None yet" else "$replies saved") { Replies(this, prefs, ::draw).manage() }
        }
        list.toggle("Clear all button", "Under the bell when something is unread. Marks it all as read on the site.", prefs.clearButton) {
            prefs.clearButton = it
        }
        list.toggle("Copy part of a note", "Select just one piece, like an address. Off selects the whole order note at once, like the website.", prefs.partialCopy) {
            prefs.partialCopy = it
        }
        list.toggle("Keep listing photos", "Tells you what is missing before you publish, and puts your photos back if the site refuses the listing.", prefs.keepPhotos) {
            prefs.keepPhotos = it
        }
        list.toggle("Forum search button", "At the top of forum pages. Search is also in the parrot menu. It downloads the forum once, about 8 MB, and asks before it starts.", prefs.forumSearch) {
            prefs.forumSearch = it
        }
        list.toggle("Names for screen readers", "For TalkBack: names the messenger's buttons, chats and messages. You notice nothing otherwise.", prefs.access) {
            prefs.access = it
        }
        list.toggle("Link @mentions", "Turns @names in forum posts and comments into links to their profile.", prefs.linkMentions) { prefs.linkMentions = it }
    }

    // ---- choices ---------------------------------------------------------------------------------

    private fun minutes(value: Int) = when {
        value == 1 -> "minute"
        value == 60 -> "hour"
        value > 60 -> "${value / 60} hours"
        else -> "$value minutes"
    }

    /** One check is about 7 KB. */
    private fun dailyData(every: Int) = maxOf(1, (24 * 60 / every * 7 + 500) / 1000)

    private fun <T> choose(title: String, options: List<Pair<T, String>>, current: T, save: (T) -> Unit) {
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

    private fun pickSpeed() {
        val instant = -1
        val options = buildList {
            add(0 to "Off")
            if (InstantListener.supported()) add(instant to "Instant messages (experimental)")
            listOf(1, 2, 3, 5, 10).forEach { add(it to "Every ${minutes(it)}") }
            add(15 to "Every 15 minutes, light on battery")
            listOf(30, 60).forEach { add(it to "Every ${minutes(it)}") }
        }
        choose("How fast", options, if (prefs.instant && prefs.checkEvery != 0) instant else prefs.checkEvery) {
            val apply = {
                prefs.instant = it == instant
                prefs.checkEvery = if (it == instant) 1 else it
                if (it != 0) askForNotifications()
                Alerts.applyMode(this)
            }
            if (it != instant && (it == 0 || it >= 15)) return@choose apply()
            val permanent = "It puts a permanent notification in your status bar, because Android only allows checks this " +
                "often while one is there. You can hide it with the option that appears below."
            AlertDialog.Builder(this)
                .setTitle(if (it == instant) "Instant messages" else "Every ${minutes(it)}")
                .setMessage(
                    if (it == instant) {
                        "Keeps the site's messenger connected in the background, so every message alerts right away with " +
                            "the sender's name. Orders and the rest are checked every minute.\n\n$permanent\n\nIt uses the " +
                            "most battery. You look online all the time, so the site will hold back its own message " +
                            "alerts. It needs your messenger to be set up in this app.\n\nThis is experimental."
                    } else {
                        "$permanent\n\nIt uses more battery and about ${dailyData(it)} MB of data a day.\n\n" +
                            "At 15 minutes or slower there is no permanent notification."
                    }
                )
                .setPositiveButton("Turn on") { _, _ ->
                    apply()
                    draw()
                }
                .setNegativeButton("Cancel", null)
                .show()
        }
    }

    private fun editAutoReply() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_CAP_SENTENCES
            minLines = 3
            hint = "Thanks for your message! I am away and will answer within a day."
            filters = arrayOf(InputFilter.LengthFilter(2000)) // the site's own limit
            setText(prefs.autoReplyText)
        }
        val dialog = AlertDialog.Builder(this)
            .setTitle("Auto reply")
            .setMessage(
                "The app sends this in your name when someone messages you. Each person gets it once in ${AutoReply.AGAIN_HOURS} hours at most, " +
                    "and nobody does until ${AutoReply.AFTER_USE_MINUTES} minutes after you last used the messenger here. Groups and hidden people " +
                    "never get it.\n\nIt needs Instant messages, and your phone has to be on and online."
            )
            .setView(padded(input))
            .setPositiveButton("Turn on") { _, _ ->
                prefs.autoReplyText = input.text.toString().trim()
                prefs.autoReply = prefs.autoReplyText.isNotEmpty()
                draw()
            }
            .setNegativeButton("Cancel", null)
        if (prefs.autoReply) dialog.setNeutralButton("Turn off") { _, _ ->
            prefs.autoReply = false
            draw()
        }
        dialog.show()
    }

    private fun addWidget() {
        val widgets = AppWidgetManager.getInstance(this)
        if (widgets.isRequestPinAppWidgetSupported && widgets.requestPinAppWidget(StatusWidget.component(this), null, null)) return
        Toast.makeText(this, "Hold an empty spot on your home screen, tap Widgets and pick ${getString(R.string.app_name)}", Toast.LENGTH_LONG).show()
    }

    private fun pickQuietHours() {
        val current = prefs.quiet
        fun time(title: String, start: Int, done: (Int) -> Unit) = TimePickerDialog(
            this, { _, hour, minute -> done(hour * 60 + minute) }, start / 60, start % 60, DateFormat.is24HourFormat(this)
        ).apply { setTitle(title) }.show()
        fun ask() = time("Quiet from", current?.from ?: (23 * 60)) { from ->
            time("Quiet until", current?.to ?: (8 * 60)) { to ->
                prefs.quiet = if (from == to) null else QuietHours(from, to)
                draw()
            }
        }
        if (current == null) return ask()
        AlertDialog.Builder(this)
            .setTitle("Quiet hours")
            .setPositiveButton("Change") { _, _ -> ask() }
            .setNegativeButton("Turn off") { _, _ ->
                prefs.quiet = null
                draw()
            }
            .show()
    }

    private fun editSearches() {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_MULTI_LINE or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            minLines = 3
            hint = "thinkpad\ngift card -amazon"
            setText(prefs.searches.joinToString("\n"))
        }
        AlertDialog.Builder(this)
            .setTitle("Watch for new listings")
            .setMessage("One search per line. All its words must appear, and a word with - in front must not. Looks every 30 minutes at most.")
            .setView(padded(input))
            .setPositiveButton("Save") { _, _ ->
                prefs.searches = input.text.lines().map(String::trim).filter(String::isNotEmpty)
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    /** A list of people to remove from by tapping, or to add to by name. */
    private fun showPeople(title: String, undo: String, verb: String, names: () -> List<String>, set: (String, Boolean) -> Unit) {
        val list = names()
        val dialog = AlertDialog.Builder(this)
            .setPositiveButton("Add someone") { _, _ -> addPerson(verb, set) }
            .setNegativeButton("Close", null)
        if (list.isEmpty()) {
            dialog.setTitle(title).setMessage("Hold a username on any page, or add a name here.")
        } else {
            dialog.setTitle("Tap a name to $undo").setItems(list.toTypedArray()) { _, i ->
                set(list[i], false)
                draw()
            }
        }
        dialog.show()
    }

    private fun addPerson(verb: String, set: (String, Boolean) -> Unit) {
        val input = EditText(this).apply {
            inputType = InputType.TYPE_CLASS_TEXT or InputType.TYPE_TEXT_FLAG_NO_SUGGESTIONS
            hint = "Username"
        }
        AlertDialog.Builder(this)
            .setTitle("$verb someone")
            .setView(padded(input))
            .setPositiveButton(verb) { _, _ ->
                val name = input.text.toString().trim().removePrefix("@")
                if (name.matches(Regex("[A-Za-z0-9_]{1,40}"))) set(name, true)
                else Toast.makeText(this, "That is not a username", Toast.LENGTH_LONG).show()
                draw()
            }
            .setNegativeButton("Cancel", null)
            .show()
    }

    private fun padded(view: View) = FrameLayout(this).apply {
        setPadding(dp(20), dp(4), dp(20), 0)
        addView(view)
    }

    private fun iconRow(icons: List<AppIcon>): View {
        val current = AppIcon.current(this)
        val line = LinearLayout(this)
        icons.forEach { icon ->
            val selected = icon == current
            line.addView(LinearLayout(this).apply {
                orientation = LinearLayout.VERTICAL
                gravity = Gravity.CENTER_HORIZONTAL
                setPadding(dp(4), dp(10), dp(4), dp(8))
                background = box(theme.surface, if (selected) theme.accent else theme.surface)
                contentDescription = "${icon.set}, ${icon.title}" + if (selected) ", selected" else ""
                addView(ImageView(context).apply { setImageResource(icon.image) }, LinearLayout.LayoutParams(dp(52), dp(52)))
                addView(TextView(context).apply {
                    text = icon.title
                    textSize = 12f
                    gravity = Gravity.CENTER
                    maxLines = 1
                    setTextColor(theme.text)
                }, LinearLayout.LayoutParams(MATCH_PARENT, WRAP_CONTENT).apply { topMargin = dp(6) })
                setOnClickListener {
                    if (selected) return@setOnClickListener
                    icon.use(this@SettingsActivity)
                    Toast.makeText(context, "Your home screen may take a few seconds to show the new icon", Toast.LENGTH_LONG).show()
                    draw()
                }
            }, LinearLayout.LayoutParams(0, WRAP_CONTENT, 1f).apply {
                marginEnd = dp(3)
                marginStart = dp(3)
                bottomMargin = dp(6)
            })
        }
        return line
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

    private fun LinearLayout.toggle(title: String, detail: String, on: Boolean, save: (Boolean) -> Unit) {
        val switch = SwitchCompat(context).apply {
            isChecked = on
            isClickable = false // the whole row is the button
            isFocusable = false
            thumbTintList = ColorStateList.valueOf(if (on) theme.accent else ColorUtils.blendARGB(theme.text, theme.surface, 0.4f))
            trackTintList = ColorStateList.valueOf(ColorUtils.setAlphaComponent(if (on) theme.accent else theme.text, 90))
        }
        row(title, detail, extra = switch) {
            save(!on)
            draw()
        }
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
