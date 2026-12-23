package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class WishlistTest {
    private val site = "https://xmrbazaar.com"

    // Card layout copied from the live site (checked Dec 23, 2026).
    private fun card(id: String, title: String, price: String, extra: String = "") = """
        <div class="listings-product $extra"><div class="listings-product-title">
          <a class="no-format inline" href="https://xmrbazaar.com/listing/$id/"><span class="listing-title-text"> $title </span></a></div>
          <div class="listings-product-price"><span class="listings-product-price-label"> Earn </span>
            <span class="listings-product-price-value"> $price </span>
            <span class="listings-product-exchange-rate"> (≈ 0.113 XMR) </span></div></div>"""

    private fun page(heading: String, cards: String) = "<html><body><h1>XmrBazaar</h1><h2> $heading </h2>$cards</body></html>"

    @Test fun `reads the wishlist and skips boosted ads`() {
        val items = Wishlist.parse(page("Someone’s wishlist", card("ab12", "Laptop", "${'$'}1,240.00") + card("cd34", "Ad", "${'$'}5.00", "listings-boosted")), site)
        assertEquals(listOf(Wishlist.Item("ab12", "Laptop", "${'$'}1,240.00")), items)
    }

    @Test fun `the search page that logged out people get is not a wishlist`() {
        assertNull(Wishlist.parse(page("Search Listings", card("ab12", "Laptop", "${'$'}1,240.00")), site))
    }

    private fun drops(before: String, now: String) = Wishlist.drops(mapOf("a" to before), listOf(Wishlist.Item("a", "Laptop", now))).size

    @Test fun `only a lower price in the same currency is a drop`() {
        assertEquals(1, drops("${'$'}1,240.00", "${'$'}999.99"))
        assertEquals(0, drops("${'$'}40.00", "${'$'}40.00"))
        assertEquals(0, drops("${'$'}40.00", "${'$'}45.00"))
        assertEquals(0, drops("${'$'}40.00", "€35.00"))
        assertEquals(0, drops("${'$'}10 - ${'$'}20", "${'$'}5"))
        assertEquals(0, drops("Negotiable", "${'$'}5"))
    }

    @Test fun `something new on the wishlist is not a drop`() {
        assertEquals(0, Wishlist.drops(emptyMap(), listOf(Wishlist.Item("a", "Laptop", "${'$'}5"))).size)
    }
}
