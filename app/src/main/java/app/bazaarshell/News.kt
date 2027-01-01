package app.bazaarshell

import org.jsoup.Jsoup
import org.jsoup.nodes.Element

/**
 * What an alert says.
 * @param short the one line you see before you open it up
 */
data class Words(val title: String, val text: String, val short: String = text.lineSequence().first())

/** Someone with unread messages, as the site's messenger lists them. The texts were decrypted on this phone, the newest is last. */
data class Chat(val name: String, val id: String, val count: Int, val at: Long, val texts: List<String>) {
    fun words(): Words {
        val title = if (count > 1) "$count messages from $name" else "Message from $name"
        if (texts.isEmpty()) return Words(title, "Tap to read ${if (count > 1) "them" else "it"}.")
        val lines = texts.map { it.ifBlank { "Can't be decrypted on this phone. Tap to open the chat." } }
        val earlier = count - lines.size
        val text = if (count == 1) lines.last() else lines.joinToString("\n") { "• $it" }
        return Words(title, (if (earlier > 0) "$earlier earlier, then:\n" else "") + text, lines.last().replace('\n', ' '))
    }
}

/** What the site shows about an order, read from the order's page or from your list of sales and purchases. */
data class Order(
    val person: String?,
    val item: String,
    val price: String,
    val status: String,
    /** What the status means, in the site's words. */
    val meaning: String,
    /** Everything else with a name, like payment, location and the order note. */
    val more: List<Pair<String, String>> = emptyList(),
) {
    companion object {
        private val FROM = Regex(" from (\\w+)\\s*$")
        private const val LONGEST = 500

        /** Null when it is not an order page, for example because you are logged out. */
        fun page(html: String): Order? {
            val page = Jsoup.parse(html)
            val heading = page.selectFirst(".order-page-header")?.text() ?: return null
            fun text(css: String) = page.selectFirst(css)?.text()?.trim().orEmpty()
            return Order(
                person = FROM.find(heading)?.groupValues?.get(1) ?: text(".order-page-publisher-username").ifEmpty { null },
                item = text(".order-page-mini-title"),
                price = listOf(text(".order-page-price"), text(".order-page-price-xmr")).filter { it.isNotEmpty() }.distinct().joinToString(" "),
                status = text(".view-order-status-tag"),
                meaning = text(".view-order-status-desc"),
                more = page.select(".order-page-attribute-name").mapNotNull { name ->
                    val value = name.nextElementSibling()?.takeIf { it.hasClass("order-page-attribute-value") } ?: return@mapNotNull null
                    readable(value)?.let { name.text().trim().trimEnd(':') to it }
                },
            )
        }

        /** Addresses and transaction numbers help nobody in an alert, and an encrypted note even less. */
        private fun readable(value: Element): String? {
            val text = value.wholeText().lines().map { it.trim().replace(Regex("\\s+"), " ") }.filter { it.isNotEmpty() }.joinToString("\n")
            return when {
                "BEGIN PGP MESSAGE" in text -> "encrypted, open the order to read it"
                text.isEmpty() || text.lowercase() in setOf("-", "none", "n/a") -> null
                text.none { it.isWhitespace() } && text.length >= 60 -> null
                else -> text.take(LONGEST)
            }
        }

        /** The same order in "My sales" or "My purchases". Null if it is not on that page. The bell in the header links to it as well. */
        fun row(html: String, baseUrl: String, link: String): Order? {
            val row = Jsoup.parse(html, baseUrl).select("tr a[href*=/order/]").firstOrNull { it.absUrl("href") == link }?.closest("tr") ?: return null
            fun text(part: String) = row.selectFirst("[class*=$part]")?.text()?.trim().orEmpty()
            return Order(
                person = text("-publisher-username").ifEmpty { null }, item = text("-product-title"), price = text("-price"),
                status = text("-status-tag"), meaning = text("-status-desc"),
            )
        }
    }
}

/** Turns the site's one sentence about something into an alert that tells the whole story. */
object News {
    private val NEW_ORDER = Regex("^New order #(\\w+)(?: for (.+))?$")
    private val MARKED = Regex("^(\\w+) marked (?:your )?order #(\\w+) .*\\bas ([^\"]{2,40}?)\\.?$")
    private val REVIEWED = Regex("^(\\w+) reviewed .*order #(\\w+)")
    private val POSTED = Regex("^New post by (\\w+) in (?:subscribed )?topic (.+)$")
    private val REPLIED = Regex("^(\\w+) (replied to your .+?|mentioned you|quoted you)(?: in (?:topic )?(.+))?$")
    private val POST = Regex("/post/(\\d+)/")

    /** Who reviewed, when the sentence is about a review. */
    fun reviewer(said: String): String? = REVIEWED.find(said)?.groupValues?.get(1)

    /** said is the site's own sentence. It still has to do when the order's page could not be read. */
    fun order(said: String, order: Order?): Words {
        val new = NEW_ORDER.find(said)
        val marked = MARKED.find(said)
        val title = when {
            new != null -> if (order?.person == null) "New order" else "New order from ${order.person}"
            marked != null -> "Order #${marked.groupValues[2]}: ${marked.groupValues[3]}"
            else -> "Order update"
        }
        if (order == null) return Words(title, said)
        val first = if (new != null) listOf(order.item.ifEmpty { new.groupValues[2] }, order.price).filter { it.isNotEmpty() }.joinToString(", ").ifEmpty { said } else said
        val status = listOf(order.status, order.meaning).filter { it.isNotEmpty() }.distinct().joinToString(". ")
        val lines = listOfNotNull(
            first,
            "Price: ${order.price}".takeIf { new == null && order.price.isNotEmpty() },
            "Status: $status".takeIf { status.isNotEmpty() },
        ) + order.more.map { (name, value) -> "$name: $value" }
        return Words(title, lines.joinToString("\n"))
    }

    /** Your newest review by that person, from your public profile. */
    fun review(said: String, profile: String): Words {
        val name = reviewer(said) ?: return Words("New review", said)
        val review = Jsoup.parse(profile).select(".review").firstOrNull { it.selectFirst(".review-username a")?.text()?.trim().equals(name, ignoreCase = true) }
        val stars = review?.selectFirst(".review-header .review-stars span")?.text()?.trim()?.toIntOrNull()
        val text = review?.selectFirst(".review-content")?.text()?.trim().orEmpty()
        val title = "$name reviewed you" + if (stars == null) "" else ": $stars ${if (stars == 1) "star" else "stars"}"
        return Words(title, listOf(text, said).filter { it.isNotEmpty() }.joinToString("\n"))
    }

    /** Which post a forum notification is about. */
    fun post(link: String): String? = POST.find(link)?.groupValues?.get(1)

    /** The same for a topic, a reply or a mention on the forum. */
    fun forum(said: String, post: String?): Words {
        val posted = POSTED.find(said)
        val replied = REPLIED.find(said)
        val title = when {
            posted != null -> "${posted.groupValues[1]} posted on the forum"
            replied != null -> "${replied.groupValues[1]} ${replied.groupValues[2]}"
            else -> "Forum"
        }
        val topic = posted?.groupValues?.get(2) ?: replied?.groupValues?.get(3)?.ifEmpty { null }
        if (post.isNullOrEmpty()) return Words(title, said)
        return Words(title, post + if (topic == null) "" else "\n\nIn: $topic")
    }
}
