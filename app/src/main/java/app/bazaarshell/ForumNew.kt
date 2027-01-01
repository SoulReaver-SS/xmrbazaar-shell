package app.bazaarshell

import org.json.JSONArray
import org.json.JSONObject

/**
 * Something new on the forum that you wanted to hear about: a thread in a section you follow, or a post by someone you follow. It turns
 * the forum's icon red until you opened that topic, see forum.js. The site's own notifications are not in here, those stay behind the bell.
 * @property post its number, 0 when only a page of the forum said that the thread is there
 * @property thread whether the whole thread is new
 */
data class ForumNew(val topic: Int, val title: String, val section: String, val who: String, val page: Int, val post: Int, val thread: Boolean, val at: Long) {
    fun save() = JSONObject().put("topic", topic).put("title", title).put("section", section).put("who", who).put("page", page).put("post", post).put("thread", thread).put("at", at)

    companion object {
        private const val MOST = 60

        /** What nobody told you about yet and you haven't read either. @param read the newest post you saw, by topic */
        fun untold(found: List<ForumFeed.Found>, told: Set<Int>, read: Map<Int, Int>) = found.filter { it.number !in told && it.number > (read[it.topic.id] ?: 0) }

        fun of(found: ForumFeed.Found, at: Long) = found.run { ForumNew(topic.id, topic.title, section, post.author, page, post.id.removePrefix("post_").toIntOrNull() ?: 0, first, at) }

        fun load(text: String): List<ForumNew> = JSONArray(text).let { list ->
            List(list.length()) { list.getJSONObject(it) }.map {
                ForumNew(it.getInt("topic"), it.optString("title"), it.optString("section"), it.optString("who"), it.optInt("page", 1), it.optInt("post"), it.optBoolean("thread"), it.optLong("at"))
            }
        }

        /** One for each topic, the newest first. */
        fun save(list: List<ForumNew>): String = JSONArray(list.sortedByDescending { it.at }.distinctBy { it.topic }.take(MOST).map { it.save() }).toString()

        /** Threads a page of the forum has that no check has seen yet. That text comes from a page, so only what it should be gets through. */
        fun fromPage(text: String, at: Long): List<ForumNew> = runCatching { load(text) }.getOrDefault(emptyList()).take(MOST)
            .filter { it.topic > 0 && it.section.matches(Regex("[a-z][a-z-]{0,60}")) }.map { it.copy(title = it.title.take(200), who = "", page = 1, post = 0, thread = true, at = at) }
    }
}
