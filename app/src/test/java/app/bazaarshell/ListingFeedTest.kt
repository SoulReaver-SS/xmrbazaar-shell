package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test

class ListingFeedTest {
    // Same layout as the live feed (checked Dec 23, 2026).
    private val feed = """<?xml version='1.0' encoding='UTF-8'?>
        <rss version='2.0'><channel><title>XmrBazaar</title><link>https://xmrbazaar.com</link>
        <pubDate>2026-12-23 12:00:51</pubDate>
        <item>
          <title>ThinkPad X230 &amp; dock</title>
          <pubDate>2026-12-23 10:07:35</pubDate>
          <link>https://xmrbazaar.com/listing/MCSi/</link>
          <description><![CDATA[
            <img src="https://xmrbazaar.com/img/listings/a.jpeg" alt=""/><br/>
            Price: ${'$'}120.00 (≈ 0.4 XMR)<br/>
            Location: Germany<br/>
            Publisher: Some_Seller (5.00 stars, 3 reviews)<br/>
            Description: Clean laptop, coreboot installed...<br/>
          ]]></description>
        </item>
        <item><title>Elsewhere</title><link>https://example.com/listing/abcd/</link><description>x</description></item>
        </channel></rss>"""

    private val listing = ListingFeed.parse(feed).single()

    @Test fun `fields are read and other sites ignored`() {
        assertEquals("MCSi", listing.id)
        assertEquals("ThinkPad X230 & dock", listing.title)
        assertEquals("Some_Seller", listing.seller)
        assertEquals("${'$'}120.00 (≈ 0.4 XMR)", listing.price)
        assertEquals("https://xmrbazaar.com/listing/MCSi/", listing.link)
    }

    @Test fun `all words must match, in the title or the description`() {
        assertTrue(ListingFeed.matches(listing, "thinkpad"))
        assertTrue(ListingFeed.matches(listing, "COREBOOT x230"))
        assertFalse(ListingFeed.matches(listing, "thinkpad t480"))
    }

    @Test fun `a minus excludes, and is not enough alone`() {
        assertFalse(ListingFeed.matches(listing, "thinkpad -dock"))
        assertTrue(ListingFeed.matches(listing, "thinkpad -broken"))
        assertFalse(ListingFeed.matches(listing, "-broken"))
        assertFalse(ListingFeed.matches(listing, "  "))
    }

    private fun by(seller: String, id: String) = listing.copy(id = id, seller = seller)

    private fun wanted(
        seen: Set<String> = emptySet(), searches: List<String> = emptyList(),
        followed: List<String> = emptyList(), hidden: List<String> = emptyList(),
    ) = ListingFeed.wanted(listOf(by("Ann", "a1"), by("Bob", "b1"), by("bobby", "c1")), seen, searches, followed, hidden).map { it.id }

    @Test fun `only new listings of followed sellers alert, whatever the case of the name`() {
        assertEquals(emptyList<String>(), wanted())
        assertEquals(listOf("b1"), wanted(followed = listOf("BOB")))
        assertEquals(emptyList<String>(), wanted(followed = listOf("Bob"), seen = setOf("b1")))
    }

    @Test fun `followed sellers come before search results, and hidden people never alert`() {
        assertEquals(listOf("b1", "a1", "c1"), wanted(followed = listOf("Bob"), searches = listOf("thinkpad")))
        assertEquals(listOf("a1", "c1"), wanted(searches = listOf("thinkpad"), hidden = listOf("bob")))
    }
}
