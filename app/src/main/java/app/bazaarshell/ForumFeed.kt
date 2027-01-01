package app.bazaarshell

import org.jsoup.Jsoup
import org.json.JSONArray
import org.json.JSONObject
import org.jsoup.nodes.Element

/**
 * Finds new forum posts while loading as little as possible. The front page says how many posts each
 * section has, so one page is enough when nothing happened. Otherwise only the topics that grew are opened.
 */
object ForumFeed {
    /** @param last number of the newest post read there, 0 when the topic was never opened */
    data class Known(val posts: Int, val last: Int)
    /** @param first whether this post started the topic */
    data class Found(val section: String, val topic: ForumPages.Topic, val page: Int, val post: ForumPages.Post, val first: Boolean) {
        /** Of the post. They only ever grow. */
        val number get() = post.id.removePrefix("post_").toIntOrNull() ?: 0
    }
    /** @param names each section as in its address, and what it is called */
    data class Look(val seen: Seen, val found: List<Found>, val names: Map<String, String>)

    /** What the forum looked like last time. */
    data class Seen(val sections: Map<String, String>, val topics: Map<Int, Known>) {
        /** Topics with a higher number were started since. */
        val newest get() = topics.keys.maxOrNull() ?: 0

        /** Kept in the settings between two checks. */
        fun save(): String = JSONObject()
            .put("sections", JSONObject(sections))
            .put("topics", JSONObject(topics.entries.associate { (id, it) -> id.toString() to JSONArray(listOf(it.posts, it.last)) }))
            .toString()

        companion object {
            /** What save() wrote. */
            fun load(text: String): Seen {
                val all = JSONObject(text)
                val sections = all.getJSONObject("sections")
                val topics = all.getJSONObject("topics")
                return Seen(
                    sections.keys().asSequence().associateWith(sections::getString),
                    topics.keys().asSequence().associate { id -> id.toInt() to topics.getJSONArray(id).let { Known(it.getInt(0), it.getInt(1)) } },
                )
            }
        }
    }

    private const val MOST_TOPICS = 15 // in one go, the rest waits for the next check
    private val SECTION = Regex("/forum/([a-z][a-z-]*)/?$")

    /** Each section with its number of posts and the time of the last one. */
    fun sections(html: String): Map<String, String> = Jsoup.parse(html).select(".forum-category").mapNotNull { row ->
        id(row)?.to(row.select(".forum-category-stat a").joinToString("|") { it.text().trim() })
    }.toMap()

    fun names(html: String): Map<String, String> = Jsoup.parse(html).select(".forum-category").mapNotNull { row ->
        id(row)?.to(row.selectFirst(".forum-category-title a[href]")!!.text().trim())
    }.toMap()

    private fun id(row: Element) = SECTION.find(row.selectFirst(".forum-category-title a[href]")?.attr("href").orEmpty())?.groupValues?.get(1)

    /**
     * A section seen for the first time is only learned, so old posts never alert. Null when the page is not recognized.
     * @param all every new post counts, because of people you follow. Otherwise only the first ones of new topics do, in the sections that...
     * @param follows says yes to
     */
    suspend fun look(before: Seen?, all: Boolean = true, follows: (String) -> Boolean = { true }, page: suspend (String) -> String): Look? {
        val front = page("")
        val now = sections(front).ifEmpty { return null }
        val sections = before?.sections.orEmpty().toMutableMap()
        val topics = before?.topics.orEmpty().toMutableMap()
        val newest = before?.newest ?: 0
        val found = mutableListOf<Found>()
        var left = MOST_TOPICS
        for ((name, state) in now) {
            if (!all && !follows(name)) {
                sections.remove(name) // learned again once it counts, so nothing from before alerts
                continue
            }
            if (sections[name] == state) continue
            var done = true
            for (topic in ForumPages.topics(page("$name/"))) {
                val known = topics[topic.id]
                if (name !in sections) {
                    topics[topic.id] = Known(topic.posts, known?.last.takeIf { known?.posts == topic.posts } ?: 0)
                    continue
                }
                if (known?.posts == topic.posts) continue
                if (!all && topic.id <= newest) {
                    topics[topic.id] = Known(topic.posts, 0)
                    continue
                }
                if (left-- <= 0) {
                    done = false
                    break
                }
                // An old topic that was never listed before came back because of its last post.
                val read = known?.posts ?: if (topic.id > newest) 0 else topic.posts - 1
                var last = known?.last ?: 0
                for (number in if (all) ForumPages.pagesToRead(minOf(read, topic.posts - 1), topic.posts) else 1..1) {
                    ForumPages.posts(page("topic/${topic.id}/page/$number/")).forEachIndexed { i, post ->
                        val id = post.id.removePrefix("post_").toIntOrNull() ?: return@forEachIndexed
                        val place = (number - 1) * ForumPages.PER_PAGE + i + 1
                        // Post numbers only go up. Places shift when someone deletes a post, so they are second best.
                        val isNew = if (known != null && known.last > 0) id > known.last else place > read
                        if (isNew && (all || place == 1)) found += Found(name, topic, number, post, place == 1)
                        last = maxOf(last, id)
                    }
                }
                topics[topic.id] = Known(topic.posts, last)
            }
            if (done) sections[name] = state
        }
        return Look(Seen(sections, topics), found, names(front))
    }
}
