package app.bazaarshell

import org.jsoup.Jsoup

/** Reads the public forum pages. */
object ForumPages {
    const val PER_PAGE = 20

    /** @param posts how many it has, which tells whether there is something new */
    data class Topic(val id: Int, val title: String, val posts: Int)
    /** @param id as in the page, like post_1972, so a link can lead right to it */
    data class Post(val id: String, val author: String, val text: String)

    private val SECTION = Regex("^https://xmrbazaar\\.com/forum/([a-z][a-z-]*)/$")
    private val TOPIC = Regex("/forum/topic/(\\d+)/")

    /** The names in the forum's addresses, like suggestions. */
    fun sections(html: String, baseUrl: String): List<String> = Jsoup.parse(html, baseUrl).select("a[href]")
        .mapNotNull { SECTION.find(it.absUrl("href"))?.groupValues?.get(1) }
        .filterNot { it.startsWith("sort-") || it.endsWith("-view") } // the same topics in another order
        .distinct()

    /** One page of a section. A row that looks different is skipped, not guessed. */
    fun topics(html: String): List<Topic> = Jsoup.parse(html).select(".forum-topic").mapNotNull { row ->
        val link = row.selectFirst(".forum-topic-title a[href]") ?: return@mapNotNull null
        val id = TOPIC.find(link.attr("href"))?.groupValues?.get(1)?.toIntOrNull() ?: return@mapNotNull null
        val posts = row.select(".forum-topic-stat").firstOrNull { it.selectFirst(".forum-topic-stat-label")?.text() == "Posts:" }
            ?.selectFirst("a")?.text()?.trim()?.toIntOrNull()
        Topic(id, link.text().trim(), posts ?: 1)
    }

    /** One page of a topic. */
    fun posts(html: String): List<Post> = Jsoup.parse(html).select(".forum-post[id^=post_]").mapNotNull { post ->
        val content = post.selectFirst(".forum-post-message-content") ?: return@mapNotNull null
        // The @ of a name that the site recognized is only drawn by its stylesheet.
        content.select(".forum-mention").forEach { if (!it.text().startsWith("@")) it.prependText("@") }
        val text = content.text().trim()
        Post(post.id(), post.selectFirst(".forum-post-username a")?.text()?.trim().orEmpty(), text)
    }

    /** Pages that can hold something new, given how many posts were already read. */
    fun pagesToRead(read: Int, posts: Int): IntRange = read / PER_PAGE + 1..maxOf(1, (posts + PER_PAGE - 1) / PER_PAGE)
}
