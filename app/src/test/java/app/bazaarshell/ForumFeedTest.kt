package app.bazaarshell

import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class ForumFeedTest {
    /** A small forum with the live site's layout (checked Dec 23, 2026): section -> topic -> posts as number to author. */
    private class Forum(val sections: Map<String, MutableMap<Int, MutableList<Pair<Int, String>>>>) {
        val asked = mutableListOf<String>()

        fun page(path: String): String {
            asked += path
            val parts = path.trim('/').split("/")
            if (path.isEmpty()) return sections.entries.joinToString("") { (name, topics) ->
                """<div class="forum-category-container"><div class="forum-category"><div class="forum-category-info"><div class="forum-category-title">
                <a href="https://xmrbazaar.com/forum/$name/"> $name </a></div></div><div class="forum-category-stat"><span class="forum-category-stat-label"> Posts: </span>
                <a href="#"> ${topics.values.sumOf { it.size }} </a></div><div class="forum-category-stat"><span class="forum-category-stat-label"> Last post: </span>
                <a href="#"> ${topics.values.maxOf { posts -> posts.maxOf { it.first } }} </a></div></div></div>"""
            }
            if (parts[0] != "topic") return sections.getValue(parts[0]).entries.joinToString("") { (id, posts) ->
                """<div class="forum-topic"><div class="forum-topic-title"><a href="https://xmrbazaar.com/forum/topic/$id/"> Topic $id </a></div>
                <div class="forum-topic-stat"><span class="forum-topic-stat-label"> Posts: </span><a href="#"> ${posts.size} </a></div></div>"""
            }
            val posts = sections.values.firstNotNullOf { it[parts[1].toInt()] }
            return posts.chunked(20)[parts[3].toInt() - 1].joinToString("") { (id, author) ->
                """<div id="post_$id" class="forum-post "><div class="forum-post-username"><a href="#"> $author </a></div>
                <div class="forum-post-message-content"> Text $id </div></div>"""
            }
        }

        fun look(before: ForumFeed.Seen?, all: Boolean = true, vararg follows: String = arrayOf("help", "monero")) = runBlocking {
            asked.clear()
            // Every state goes through what is really stored.
            ForumFeed.look(before?.let { ForumFeed.Seen.load(it.save()) }, all, { it in follows }) { page(it) }!!
        }
    }

    private fun forum() = Forum(
        mapOf(
            "help" to mutableMapOf(5 to (1..40).map { it to "Bob" }.toMutableList(), 7 to mutableListOf(41 to "Eve")),
            "monero" to mutableMapOf(6 to mutableListOf(42 to "Bob")),
        )
    )

    private fun List<ForumFeed.Found>.brief() = map { "${it.post.author} ${it.post.id} in ${it.topic.id} page ${it.page}${if (it.first) " first" else ""}" }

    @Test fun `the first look only learns, and a quiet forum costs one page`() {
        val forum = forum()
        val (seen, found) = forum.look(null)
        assertEquals(emptyList<String>(), found.brief())
        assertEquals(listOf("", "help/", "monero/"), forum.asked)
        assertEquals(emptyList<String>(), forum.look(seen).found.brief())
        assertEquals(listOf(""), forum.asked)
    }

    @Test fun `new posts and topics are found, and only once`() {
        val forum = forum()
        var seen = forum.look(null).seen
        forum.sections.getValue("help").getValue(5).add(50 to "Alice")
        forum.sections.getValue("help")[8] = mutableListOf(51 to "Alice", 52 to "Bob")
        val (next, found) = forum.look(seen)
        assertEquals(listOf("Alice post_50 in 5 page 3", "Alice post_51 in 8 page 1 first", "Bob post_52 in 8 page 1"), found.brief())
        assertEquals(listOf("", "help/", "topic/5/page/3/", "topic/8/page/1/"), forum.asked)
        seen = next
        assertEquals(emptyList<String>(), forum.look(seen).found.brief())
    }

    @Test fun `for new threads alone only those are opened, in the sections that count`() {
        val forum = forum()
        var seen = forum.look(null, false, "help").seen
        assertEquals(listOf("", "help/"), forum.asked)
        forum.sections.getValue("help").getValue(5).add(50 to "Alice")
        forum.sections.getValue("help")[8] = mutableListOf(51 to "Alice", 52 to "Bob")
        forum.sections.getValue("monero")[9] = mutableListOf(53 to "Eve")
        forum.look(seen, false, "help").let { (next, found, names) ->
            assertEquals(listOf("Alice post_51 in 8 page 1 first"), found.brief())
            assertEquals(listOf("", "help/", "topic/8/page/1/"), forum.asked)
            assertEquals(mapOf("help" to "help", "monero" to "monero"), names)
            seen = next
        }
        assertEquals(emptyList<String>(), forum.look(seen, false, "help").found.brief())
        // A section that starts to count later alerts about nothing from before.
        assertEquals(emptyList<String>(), forum.look(seen, false, "help", "monero").found.brief())
    }

    @Test fun `deleted posts neither alert nor hide a new one`() {
        val forum = forum()
        var seen = forum.look(null).seen
        val posts = forum.sections.getValue("help").getValue(5)
        posts.add(50 to "Alice")
        seen = forum.look(seen).seen
        repeat(3) { posts.removeAt(0) }
        forum.look(seen).let { (next, found) ->
            assertEquals(emptyList<String>(), found.brief())
            seen = next
        }
        posts.removeAt(0)
        posts.add(53 to "Alice")
        posts.add(54 to "Alice")
        assertEquals(listOf("Alice post_53 in 5 page 2", "Alice post_54 in 5 page 2"), forum.look(seen).found.brief())
    }

    @Test fun `an old topic that comes back alerts about its last post only`() {
        val forum = forum()
        val seen = forum.look(null).seen
        forum.sections.getValue("monero")[2] = mutableListOf(3 to "Alice", 4 to "Alice", 60 to "Alice")
        assertEquals(listOf("Alice post_60 in 2 page 1"), forum.look(seen).found.brief())
    }

    @Test fun `a busy day is spread over several checks without losing anything`() {
        val forum = forum()
        var seen = forum.look(null).seen
        (100..119).forEach { forum.sections.getValue("help")[it] = mutableListOf(it to "Alice") }
        val found = mutableListOf<String>()
        repeat(3) { forum.look(seen).let { (next, more) -> seen = next; found += more.brief() } }
        assertEquals((100..119).map { "Alice post_$it in $it page 1 first" }, found)
    }

    @Test fun `an unknown layout changes nothing`() {
        assertNull(runBlocking { ForumFeed.look(null) { "<html><body>Down for maintenance</body></html>" } })
    }
}
