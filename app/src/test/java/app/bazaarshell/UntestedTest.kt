package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Test
import java.io.File

class UntestedTest {
    @Test fun `every label belongs to a setting that exists`() {
        val code = listOf("SettingsActivity", "ThemeActivity").joinToString("") { File("src/main/java/app/bazaarshell/$it.kt").readText() }
        assertEquals(emptyList<String>(), (Untested.TITLES + Untested.EXPERIMENTS).filterNot { "\"$it\"" in code })
    }
}
