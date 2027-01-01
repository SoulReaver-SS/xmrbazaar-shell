package app.bazaarshell

import org.json.JSONArray
import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertThrows
import org.junit.Test
import java.io.ByteArrayOutputStream
import java.io.DataInputStream
import java.io.IOException
import java.io.PipedInputStream
import java.io.PipedOutputStream
import kotlin.concurrent.thread

class TrollboxFeedTest {
    /** A trollbox with this many messages, numbered from 1. Answers like the site's, which the page shows the oldest first. */
    private class Box(private val messages: Int) {
        val asked = mutableListOf<String>()
        fun ask(question: String): String {
            asked += question
            val (count, from) = question.split(' ').drop(1).map { it.toInt() }
            val some = (1..messages).toList().dropLast(from).takeLast(count)
            return JSONObject().put("status", "success").put("message", JSONObject().put("content", JSONArray(some.map {
                JSONObject().put("id", it).put("sender", "x$it").put("username", "user$it").put("content", "Text $it").put("date", 1_700_000_000 + it)
            }))).toString()
        }
    }

    @Test fun `one small question when little happened`() {
        val box = Box(500)
        val found = TrollboxFeed.since(480, box::ask)
        assertEquals((481L..500L).toList(), found.map { it.id })
        assertEquals(ChatStore.Said(481, 1_700_000_481, "user481", "Text 481"), found.first())
        assertEquals(listOf("fetch_messages 30 0"), box.asked)
    }

    @Test fun `reads back after a long break, but not forever`() {
        val box = Box(1000)
        assertEquals((801L..1000L).toList(), TrollboxFeed.since(800, box::ask).map { it.id })
        assertEquals(listOf("fetch_messages 30 0", "fetch_messages 90 30", "fetch_messages 90 120"), box.asked)
        box.asked.clear()
        assertEquals(480, TrollboxFeed.since(1, box::ask).size)
        assertEquals(6, box.asked.size)
    }

    @Test fun `the first look asks once`() {
        val box = Box(500)
        assertEquals(500, TrollboxFeed.since(null, box::ask).last().id)
        assertEquals(1, box.asked.size)
        assertEquals(emptyList<ChatStore.Said>(), TrollboxFeed.since(null, Box(0)::ask))
    }

    @Test fun `something else is no answer`() {
        assertThrows(IOException::class.java) { TrollboxFeed.parse("""{"message":{"content":"busy"}}""") }
    }

    // ---- the connection --------------------------------------------------------------------------

    private fun frame(first: Int, content: ByteArray) = ByteArrayOutputStream().apply {
        write(first)
        if (content.size < 126) write(content.size) else {
            write(126)
            write(content.size shr 8)
            write(content.size)
        }
        write(content)
    }.toByteArray()

    /** What a client sent, unscrambled. */
    private fun DataInputStream.frame(): Pair<Int, String> {
        val kind = readUnsignedByte() and 0x0f
        val size = (readUnsignedByte() and 0x7f).let { if (it == 126) readUnsignedShort() else it }
        val key = ByteArray(4).also(::readFully)
        return kind to String(ByteArray(size).also(::readFully).mapIndexed { i, b -> (b.toInt() xor key[i % 4].toInt()).toByte() }.toByteArray())
    }

    /** Runs a server on the other end of a line. */
    private fun connected(server: (DataInputStream, PipedOutputStream) -> Unit, client: (TrollboxFeed.Line) -> Unit) {
        val there = PipedInputStream(100_000)
        val back = PipedInputStream(100_000)
        val fromClient = PipedOutputStream(there)
        val fromServer = PipedOutputStream(back)
        val other = thread { runCatching { server(DataInputStream(there), fromServer) } }
        client(TrollboxFeed.Line(back, fromClient))
        other.join(5_000)
    }

    private fun greet(input: DataInputStream, output: PipedOutputStream, accept: (String) -> String = TrollboxFeed.Line::accept): List<String> {
        @Suppress("DEPRECATION") val lines = generateSequence { input.readLine()?.ifEmpty { null } }.toList()
        val key = lines.first { it.startsWith("Sec-WebSocket-Key: ") }.substringAfter(": ")
        output.write("HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nsec-websocket-accept: ${accept(key)}\r\n\r\n".toByteArray())
        output.flush()
        return lines
    }

    @Test fun `greets, asks, skips the others, answers a ping and puts pieces together`() {
        // The example of RFC 6455.
        assertEquals("s3pPLMBiTxaQ9kYGzzhZRbK+xOo=", TrollboxFeed.Line.accept("dGhlIHNhbXBsZSBub25jZQ=="))
        val heard = mutableListOf<Pair<Int, String>>()
        var greeting = emptyList<String>()
        connected({ input, output ->
            greeting = greet(input, output)
            heard += input.frame()
            val id = JSONObject(heard[0].second).getInt("id")
            output.write(frame(0x81, """{"id":999999,"content":"online_12"}""".toByteArray()))
            output.write(frame(0x89, "still there?".toByteArray()))
            val answer = """{"id":$id,"message":{"content":"${"ü".repeat(300)}"}}""".toByteArray()
            output.write(frame(0x01, answer.copyOf(200)))
            output.write(frame(0x80, answer.copyOfRange(200, answer.size)))
            output.flush()
            heard += input.frame()
            heard += input.frame()
        }) { line ->
            line.open("xmrbazaar.com", "/ws/tb/", "Test")
            line.send(TrollboxFeed.question("fetch_messages 30 0", 123_456))
            assertEquals("ü".repeat(300), JSONObject(line.answerTo(123_456)).getJSONObject("message").getString("content"))
            line.close()
        }
        assertEquals("GET /ws/tb/ HTTP/1.1", greeting.first())
        assertEquals(emptyList<String>(), greeting.filter { it.startsWith("Cookie") })
        val question = JSONObject(heard[0].second)
        assertEquals(listOf("guest", "guest", "server"), listOf("user_guid", "session_token", "recipient").map(question::getString))
        assertEquals(10 to "still there?", heard[1])
        assertEquals(8, heard[2].first)
    }

    @Test fun `another server than a WebSocket one is no connection`() {
        connected({ input, output -> greet(input, output) { "wrong" } }) { line ->
            assertThrows(IOException::class.java) { line.open("xmrbazaar.com", "/ws/tb/", null) }
        }
    }
}
