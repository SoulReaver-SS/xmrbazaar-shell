package app.bazaarshell

import android.content.ActivityNotFoundException
import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import android.view.View
import android.widget.LinearLayout
import androidx.activity.result.contract.ActivityResultContracts
import androidx.core.net.toUri
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.lifecycleScope
import androidx.lifecycle.repeatOnLifecycle
import kotlinx.coroutines.launch

/** Check for updates: looks for a newer version as soon as it opens, and installs it when you press Update. */
class UpdateActivity : Screen() {
    private var looking = false
    private var answer = ""
    private val allow = registerForActivityResult(ActivityResultContracts.StartActivityForResult()) {
        if (packageManager.canRequestPackageInstalls()) Updates.install(this) else toast("Not allowed, so nothing was changed")
    }

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        if (savedInstanceState == null && Updates.step.value.let { it is Updates.Step.None || it is Updates.Step.Failed }) search()
        lifecycleScope.launch {
            repeatOnLifecycle(Lifecycle.State.RESUMED) {
                Updates.step.collect { step ->
                    if (step is Updates.Step.Confirm) {
                        Updates.step.value = Updates.Step.Installing // asked once
                        startActivity(step.question)
                    }
                    draw()
                }
            }
        }
    }

    /** Asks GitHub for the newest version. */
    private fun search() {
        looking = true
        Updates.step.value = Updates.Step.None
        lifecycleScope.launch {
            answer = Updates.look(applicationContext, now = true).orEmpty()
            looking = false
            draw()
        }
    }

    override fun top(): View = titleBar("Check for updates")

    override fun fill(list: LinearLayout) {
        val waiting = Updates.waiting(this, prefs)
        val step = Updates.step.value
        when {
            step is Updates.Step.Loading -> list.row("Downloading version ${waiting.orEmpty()}", "${step.percent}%") {}
            step is Updates.Step.Confirm || step is Updates.Step.Installing ->
                list.row("Installing version ${waiting.orEmpty()}", "The app closes when it is done. Then open it again. If nothing happens for a minute, tap here to start over.", onClick = ::again)
            looking -> list.row("Looking for a new version", "Asking GitHub, where the versions are published") {}
            waiting != null -> {
                list.row(
                    "Version $waiting is out",
                    "You have ${Updates.mine(this)}. Update downloads the new one and installs it over this one. Your settings, notes and login stay. " +
                        "The app closes when it is done. Then open it again.",
                    extra = button("Update", "Update to version $waiting", ::update),
                    onClick = ::update,
                )
                list.row("See what is new", "Opens the page of this version on GitHub.") { browse(Updates.PAGE) }
            }
            else -> list.row(answer.ifEmpty { "You have version ${Updates.mine(this)}." }, null, extra = button("Look again", "Look again", ::again), onClick = ::again)
        }
        if (step is Updates.Step.Failed) {
            list.note("The update did not work: ${step.why}. Nothing was changed.")
            list.row("Download it in your browser instead", "Then open the file. It installs over this one too.") { browse(Updates.FILE) }
        }
        list.note("Updates come from this app's page on GitHub. Android only installs one that is signed with the same key as the version you have.")
    }

    private fun again() {
        search()
        draw()
    }

    /** Android asks once for each app whether it may install others. */
    private fun update() {
        if (packageManager.canRequestPackageInstalls()) return Updates.install(this)
        ask(
            "Allow updates",
            "Android wants you to allow this once. On the next page turn on the switch or pick Always allow, then go back. The update starts by itself.",
            "Go there",
        ) {
            try {
                allow.launch(Intent(Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, "package:$packageName".toUri()))
            } catch (e: ActivityNotFoundException) {
                Updates.step.value = Updates.Step.Failed("your phone has no page to allow it")
            }
        }
    }

    /** The release page, for those who would rather download it themselves. */
    private fun browse(address: String) = try {
        startActivity(Intent(Intent.ACTION_VIEW, address.toUri()))
    } catch (e: ActivityNotFoundException) {
        toast("There is no browser to open it with")
    }
}
