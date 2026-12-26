package app.bazaarshell

import org.jsoup.Jsoup
import org.jsoup.parser.Parser

/** A new listing from the site's RSS feed, which carries the newest 100. */
data class Listing(val id: String, val title: String, val seller: String, val price: String, val text: String, val link: String)

/** Reads the feed, and decides which listings you want to hear about. */
object ListingFeed {
    private val ID = Regex("^https://xmrbazaar\\.com/listing/(\\w+)/$")
    private val SPACE = Regex("\\s+")

    /** The feed has the seller and the price only inside the description, as text with fixed words before them. */
    fun parse(xml: String): List<Listing> = Jsoup.parse(xml, "", Parser.xmlParser()).select("item").mapNotNull { item ->
        val link = item.selectFirst("link")?.text().orEmpty().trim()
        val id = ID.find(link)?.groupValues?.get(1) ?: return@mapNotNull null
        val text = Jsoup.parse(item.selectFirst("description")?.text().orEmpty()).text()
        /** What stands between two of those words. */
        fun field(name: String, next: String) = text.substringAfter("$name: ", "").substringBefore(" $next:").trim()
        Listing(
            id = id,
            title = item.selectFirst("title")?.text().orEmpty().trim(),
            seller = field("Publisher", "Description").substringBefore(" ("),
            price = field("Price", "Location"),
            text = text.substringAfter("Description: ", ""),
            link = link,
        )
    }

    /** Every word has to appear in the title or description. A word starting with - must not. */
    fun matches(listing: Listing, search: String): Boolean {
        val words = search.lowercase().split(SPACE).filter { it.trimStart('-').isNotEmpty() }
        val (without, with) = words.partition { it.startsWith("-") }
        val text = "${listing.title} ${listing.text}".lowercase()
        return with.isNotEmpty() && with.all { it in text } && without.none { it.drop(1) in text }
    }

    /** What to alert about: unseen, not from someone hidden, and followed or searched for. Followed sellers come first. */
    fun wanted(
        listings: List<Listing>, seen: Set<String>, searches: List<String>, followed: List<String>, hidden: List<String>
    ): List<Listing> {
        fun List<String>.has(name: String) = any { it.equals(name, ignoreCase = true) }
        return listings
            .filter { it.id !in seen && !hidden.has(it.seller) }
            .filter { listing -> followed.has(listing.seller) || searches.any { matches(listing, it) } }
            .sortedByDescending { followed.has(it.seller) }
    }
}
