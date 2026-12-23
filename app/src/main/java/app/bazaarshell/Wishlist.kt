package app.bazaarshell

import org.jsoup.Jsoup
import java.math.BigDecimal

/** Listings on your wishlist, to notice when one gets cheaper. */
object Wishlist {
    data class Item(val id: String, val title: String, val price: String)
    data class Drop(val item: Item, val before: String)

    private val ID = Regex("^https://xmrbazaar\\.com/listing/(\\w+)/?$")
    private val NUMBER = Regex("\\d[\\d,]*(\\.\\d+)?")

    /** Null when this is not a wishlist. When you are logged out, the site answers with all listings instead. */
    fun parse(html: String, baseUrl: String): List<Item>? {
        val page = Jsoup.parse(html, baseUrl)
        if (page.select("h1, h2").none { it.text().trim().endsWith("wishlist", ignoreCase = true) }) return null
        return page.select(".listings-product:not(.listings-boosted)").mapNotNull { card ->
            val link = card.selectFirst(".listings-product-title a")?.absUrl("href").orEmpty()
            val id = ID.find(link)?.groupValues?.get(1) ?: return@mapNotNull null
            val price = card.selectFirst(".listings-product-price-value")?.text()?.trim() ?: return@mapNotNull null
            Item(id, card.selectFirst(".listing-title-text")?.text()?.trim() ?: "Listing $id", price)
        }
    }

    /** Only the seller's own price counts. The amount in XMR moves with the exchange rate all day. */
    fun drops(before: Map<String, String>, now: List<Item>): List<Drop> = now.mapNotNull { item ->
        val old = before[item.id] ?: return@mapNotNull null
        val (oldAmount, oldUnit) = split(old) ?: return@mapNotNull null
        val (amount, unit) = split(item.price) ?: return@mapNotNull null
        if (unit == oldUnit && amount < oldAmount) Drop(item, old) else null
    }

    private fun split(price: String): Pair<BigDecimal, String>? {
        val number = NUMBER.findAll(price).singleOrNull()?.value ?: return null // a range has no single price
        return number.replace(",", "").toBigDecimal() to price.replace(number, "").trim()
    }
}
