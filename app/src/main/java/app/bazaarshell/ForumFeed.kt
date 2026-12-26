package app.bazaarshell

import org.jsoup.Jsoup
import org.json.JSONArray
import org.json.JSONObject

/**
 * Finds new forum posts while loading as little as possible. The front page says how many posts each
 * section has, so one page is enough when nothing happened. Otherwise only the topics that grew are opened.
 */
object ForumFeed {
    /** @param last number of the newest post read there, 0 when the topic was never opened */
    data class Known(val posts: Int, val last: Int)
    /** @param first whether this post started the topic */
    data class Found(val topic: ForumPages.Topic, val page: Int, val post: ForumPages.Post, val first: Boolean)

    /** What the forum looked like last time. */
    data class Seen(val sections: Map<String, String>, val topics: Map<Int, Known>) {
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
        val name = SECTION.find(row.selectFirst(".forum-category-title a[href]")?.attr("href").orEmpty())?.groupValues?.get(1)
        name?.to(row.select(".forum-category-stat a").joinToString("|") { it.text().trim() })
    }.toMap()

    /** A section seen for the first time is only learned, so old posts never alert. Null when the page is not recognized. */
    suspend fun look(before: Seen?, page: suspend (String) -> String): Pair<Seen, List<Found>>? {
        val now = sections(page("")).ifEmpty { return null }
        val sections = before?.sections.orEmpty().toMutableMap()
        val topics = before?.topics.orEmpty().toMutableMap()
        val newest = topics.keys.maxOrNull() ?: 0 // topics with a higher number were started since
        val found = mutableListOf<Found>()
        var left = MOST_TOPICS
        for ((name, state) in now) {
            if (sections[name] == state) continue
            var done = true
            for (topic in ForumPages.topics(page("$name/"))) {
                val known = topics[topic.id]
                if (name !in sections) {
                    if (known == null) topics[topic.id] = Known(topic.posts, 0)
                    continue
                }
                if (known?.posts == topic.posts) continue
                if (left-- <= 0) {
                    done = false
                    break
                }
                // An old topic that was never listed before came back because of its last post.
                val read = known?.posts ?: if (topic.id > newest) 0 else topic.posts - 1
                var last = known?.last ?: 0
                for (number in ForumPages.pagesToRead(minOf(read, topic.posts - 1), topic.posts)) {
                    ForumPages.posts(page("topic/${topic.id}/page/$number/")).forEachIndexed { i, post ->
                        val id = post.id.removePrefix("post_").toIntOrNull() ?: return@forEachIndexed
                        val place = (number - 1) * ForumPages.PER_PAGE + i + 1
                        // Post numbers only go up. Places shift when someone deletes a post, so they are second best.
                        val isNew = if (known != null && known.last > 0) id > known.last else place > read
                        if (isNew) found += Found(topic, number, post, place == 1)
                        last = maxOf(last, id)
                    }
                }
                topics[topic.id] = Known(topic.posts, last)
            }
            if (done) sections[name] = state
        }
        return Seen(sections, topics) to found
    }
}
