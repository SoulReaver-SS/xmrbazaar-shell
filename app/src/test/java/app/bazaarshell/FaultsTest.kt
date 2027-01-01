package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.IOException

class FaultsTest {
    @Test fun `words in quotes, addresses and keys never get into the log`() {
        assertEquals("Value [...] of type String", Faults.words("Value \"hello Bob\" of type String"))
        assertEquals("no answer from [...]", Faults.words("no answer from https://xmrbazaar.com/order/AbCd/?x=1"))
        assertEquals("key [...] refused", Faults.words("key abcdefghijklmnop0123 refused"))
        assertEquals("Cannot read properties of null (reading link)", Faults.words("Cannot read properties of null (reading 'link')"))
        assertEquals("open [...]", Faults.words("open \"not closed Bob"))
    }

    @Test fun `an error says what it was, what was behind it and where`() {
        val line = Faults.why(IOException("no answer", IllegalStateException("for 'Bob'")))
        assertTrue(line, line.startsWith("IOException: no answer, because of IllegalStateException: for [...], FaultsTest.kt line "))
    }

    @Test fun `a line of the whole page code is a line of one of its files`() {
        val starts = listOf("problems.js" to 2, "words.js" to 50, "theme.js" to 90)
        assertEquals("words.js line 1:7", Faults.place(starts, 50, 7))
        assertEquals("theme.js line 11:3", Faults.place(starts, 100, 3))
        assertEquals("line 1:0", Faults.place(starts, 1, 0))
    }

    @Test fun `the same error again only counts`() {
        val counter = Faults.Counter(most = 2)
        assertEquals("a", counter.line("a"))
        assertEquals(List(8) { null }, List(8) { counter.line("a") })
        assertEquals("a (10 times by now)", counter.line("a"))
        assertEquals("b", counter.line("b"))
        assertEquals(2 to 11, counter.count())
        assertEquals(listOf("10 times: a"), counter.repeated())
        counter.line("c")
        assertEquals("only the newest are remembered", 2, counter.count().first)
    }
}
