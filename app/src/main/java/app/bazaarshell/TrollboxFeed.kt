package app.bazaarshell

import org.json.JSONArray
import org.json.JSONObject
import java.io.Closeable
import java.io.DataInputStream
import java.io.EOFException
import java.io.IOException
import java.io.InputStream
import java.io.OutputStream
import java.net.InetSocketAddress
import java.net.Socket
import java.security.MessageDigest
import java.security.SecureRandom
import java.util.Base64
import javax.net.ssl.SSLSocket
import javax.net.ssl.SSLSocketFactory

/**
 * Reads the newest messages of the trollbox, the way the site's own page asks for them as a guest. So it says nothing about
 * you, and no cookie goes along. It connects, asks, and hangs up again.
 */
object TrollboxFeed {
    private const val HOST = "xmrbazaar.com"
    private const val FIRST = 30 // enough when nothing much happened
    private const val MORE = 90 // what the site's own page asks for
    private const val PAGES = 5

    /**
     * The messages since the one you know, the oldest first. After a long break that can take a few more questions.
     * @param known number of the newest message from last time. Null asks once, to learn where things are.
     * @param ask gives the answer to a question like "fetch_messages 30 0"
     */
    fun since(known: Long?, ask: (String) -> String): List<ChatStore.Said> {
        val found = sortedMapOf<Long, ChatStore.Said>()
        var from = 0
        repeat(PAGES + 1) { page ->
            val count = if (page == 0) FIRST else MORE
            val some = parse(ask("fetch_messages $count $from"))
            some.forEach { found[it.id] = it }
            from += count
            if (known == null || some.size < count || some.any { it.id <= known }) return found.values.filter { known == null || it.id > known }
        }
        return found.values.toList()
    }

    /** Names and texts the way the page shows them. */
    fun parse(answer: String): List<ChatStore.Said> {
        val message = JSONObject(answer)
        val all = (message.opt("message") as? JSONObject)?.opt("content") ?: message.opt("content")
        val list = all as? JSONArray ?: throw IOException("the trollbox answered something else")
        return List(list.length()) { list.optJSONObject(it) }.mapNotNull { one ->
            val id = one?.optLong("id") ?: 0
            val name = one?.optString("username").orEmpty()
            if (id <= 0 || name.isEmpty()) null else ChatStore.Said(id, one!!.optLong("date"), name, one.optString("content"))
        }
    }

    fun question(content: String, id: Int): String = JSONObject().put("id", id).put("recipient", "server").put("content", content)
        .put("user_guid", "guest").put("session_token", "guest").put("date", System.currentTimeMillis() / 1000).toString()

    /** Connects, and runs something that asks. */
    fun <T> connected(userAgent: String?, work: ((String) -> String) -> T): T {
        val plain = Socket().apply { connect(InetSocketAddress(HOST, 443), 20_000) }
        val socket = (SSLSocketFactory.getDefault() as SSLSocketFactory).createSocket(plain, HOST, 443, true) as SSLSocket // closes the plain one too
        return socket.use {
            socket.soTimeout = 20_000
            // Without this, Java takes the certificate of any other site as well.
            socket.sslParameters = socket.sslParameters.apply { endpointIdentificationAlgorithm = "HTTPS" }
            socket.startHandshake()
            val line = Line(socket.inputStream, socket.outputStream)
            line.open(HOST, "/ws/tb/", userAgent)
            work { content ->
                val id = SecureRandom().nextInt(899_998) + 100_000
                line.send(question(content, id))
                line.answerTo(id)
            }.also { line.close() }
        }
    }

    /** As much of a WebSocket (RFC 6455) as one question and its answer need. Android has none of its own. */
    class Line(input: InputStream, private val output: OutputStream) : Closeable {
        private val input = DataInputStream(input.buffered())
        private val random = SecureRandom()

        fun open(host: String, path: String, userAgent: String?) {
            val key = Base64.getEncoder().encodeToString(ByteArray(16).also(random::nextBytes))
            val lines = listOfNotNull(
                "GET $path HTTP/1.1", "Host: $host", "Upgrade: websocket", "Connection: Upgrade", "Sec-WebSocket-Key: $key", "Sec-WebSocket-Version: 13",
                "Origin: https://$host", userAgent?.let { "User-Agent: $it" },
            )
            output.write((lines.joinToString("\r\n") + "\r\n\r\n").toByteArray(Charsets.ISO_8859_1))
            output.flush()
            val status = header()
            if (!Regex("HTTP/1\\.1 101\\b.*").matches(status)) throw IOException("the trollbox answered ${status.take(40)}")
            var accepted = false
            while (true) {
                val next = header()
                if (next.isEmpty()) break
                val (name, value) = next.split(':', limit = 2).let { it[0].trim() to it.getOrElse(1) { "" }.trim() }
                if (name.equals("Sec-WebSocket-Accept", ignoreCase = true)) accepted = value == accept(key)
            }
            if (!accepted) throw IOException("the trollbox did not accept the connection")
        }

        private fun header(): String {
            val line = StringBuilder()
            while (true) {
                val next = input.read()
                if (next < 0) throw EOFException("the trollbox hung up")
                if (next == '\n'.code) return line.toString().trimEnd('\r')
                if (line.length > 8_000) throw IOException("the trollbox answered something else")
                line.append(next.toChar())
            }
        }

        fun send(text: String) = frame(TEXT, text.toByteArray())

        /** Everything a client sends is scrambled with a key of its own, or servers hang up. */
        private fun frame(kind: Int, content: ByteArray) {
            val size = content.size
            val key = ByteArray(4).also(random::nextBytes)
            val head = byteArrayOf((0x80 or kind).toByte()) + when {
                size < 126 -> byteArrayOf((0x80 or size).toByte())
                size < 65_536 -> byteArrayOf((0x80 or 126).toByte(), (size shr 8).toByte(), size.toByte())
                else -> throw IOException("too long")
            }
            output.write(head + key + ByteArray(size) { (content[it].toInt() xor key[it % 4].toInt()).toByte() })
            output.flush()
        }

        /** The next message, put together if it came in pieces. */
        fun receive(): String {
            var all = ByteArray(0)
            while (true) {
                val first = input.readUnsignedByte()
                val second = input.readUnsignedByte()
                val size = when (val short = second and 0x7f) {
                    126 -> input.readUnsignedShort().toLong()
                    127 -> input.readLong()
                    else -> short.toLong()
                }
                if (size !in 0..MOST || all.size + size > MOST) throw IOException("the trollbox sent too much")
                val key = if (second and 0x80 != 0) ByteArray(4).also(input::readFully) else null
                val content = ByteArray(size.toInt()).also(input::readFully)
                if (key != null) content.indices.forEach { content[it] = (content[it].toInt() xor key[it % 4].toInt()).toByte() }
                when (first and 0x0f) {
                    PING -> frame(PONG, content)
                    CLOSE -> throw EOFException("the trollbox hung up")
                    0, TEXT -> {
                        all += content
                        if (first and 0x80 != 0) return String(all, Charsets.UTF_8)
                    }
                }
            }
        }

        /** Skips what the site tells everyone meanwhile, like how many are online. */
        fun answerTo(id: Int): String {
            repeat(200) {
                val text = receive()
                if (runCatching { JSONObject(text) }.getOrNull()?.optInt("id") == id) return text
            }
            throw IOException("the trollbox did not answer")
        }

        override fun close() {
            runCatching { frame(CLOSE, byteArrayOf(0x03, 0xe8.toByte())) } // 1000, done
        }

        companion object {
            private const val TEXT = 1
            private const val CLOSE = 8
            private const val PING = 9
            private const val PONG = 10
            private const val MOST = 2_000_000L

            fun accept(key: String): String = Base64.getEncoder().encodeToString(
                MessageDigest.getInstance("SHA-1").digest((key + "258EAFA5-E914-47DA-95CA-C5AB0DC85B11").toByteArray())
            )
        }
    }
}
