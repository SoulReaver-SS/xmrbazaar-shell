package app.bazaarshell

import org.json.JSONObject
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.io.File

/** The same examples as tests/brave/search.py, so that the app and the extension find the same things in the same order. */
class ForumQueryTest {
    private data class Post(val author: String, val text: String, val title: String) {
        val tokens = ForumQuery.tokens(text)
    }

    private val examples = JSONObject(File("../tests/search.json").readText())
    private val posts = examples.getJSONArray("posts").let { list ->
        List(list.length()) { i -> list.getJSONObject(i).run { Post(getString("author"), getString("text"), getString("title")) } }
    }
    private val known = posts.flatMap { it.tokens.map(ForumQuery.Token::plain).distinct() }.groupingBy { it }.eachCount()

    /** What ForumIndex does with its database. */
    private fun search(typed: String): Pair<List<Int>, List<String>> {
        var query = ForumQuery.parse(typed)
        if (query.isEmpty) return emptyList<Int>() to emptyList()
        fun having(word: String) = posts.count { post -> post.tokens.any { it.plain.startsWith(word) } }
        val meant = query.words.filter { having(it) == 0 }.mapNotNull { word -> ForumQuery.meant(word, known.toList().asSequence())?.let { word to it } }
        query = query.copy(words = query.words.map { meant.toMap()[it] ?: it }.distinct())
        val rarity = query.words.map(::having).plus(query.phrases.map { phrase -> posts.count { query.copy(words = emptyList(), phrases = listOf(phrase)).spots(it.tokens).isNotEmpty() } })
            .map { ForumQuery.rarity(posts.size, it) }
        val found = posts.mapIndexedNotNull { i, post ->
            val spots = query.find(post.author, post.tokens) ?: return@mapIndexedNotNull null
            i to query.score(spots, post.text.length, posts.map { it.text.length }.average(), query.spots(ForumQuery.tokens(post.title)), rarity, 0.0)
        }
        return found.sortedByDescending { it.second }.map { it.first } to meant.flatMap { it.toList() }
    }

    @Test fun `finds the examples in the right order`() {
        val list = examples.getJSONArray("searches")
        repeat(list.length()) { i ->
            val example = list.getJSONObject(i)
            val (found, meant) = search(example.getString("typed"))
            val name = "${example.getString("typed")}: ${example.getString("why")}"
            assertEquals(name, example.getJSONArray("found").let { a -> List(a.length(), a::getInt) }, found)
            assertEquals(name, example.optJSONArray("meant")?.let { a -> List(a.length(), a::getString) }.orEmpty(), meant)
        }
    }

    @Test fun `shows the words around what was found`() {
        val list = examples.getJSONArray("parts")
        repeat(list.length()) { i ->
            val example = list.getJSONObject(i)
            val text = example.getString("text")
            val query = ForumQuery.parse(example.getString("typed"))
            val (from, to) = query.around(text, query.spots(ForumQuery.tokens(text)))
            assertTrue(text.substring(from, to), text.substring(from, to).startsWith(example.getString("from")))
        }
    }

    @Test fun `typed text cannot break the search table`() {
        assertEquals("push* notif*", ForumQuery.parse(" Push, NOTIF* ").match())
        assertEquals("a* \"or b\"", ForumQuery.parse("a \"OR b\" -c").match())
        assertEquals(null, ForumQuery.parse("by:someone").match())
    }
}
