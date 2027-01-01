package app.bazaarshell

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Test

class NewsTest {
    private val site = "https://xmrbazaar.com"

    // Layout copied from the live site (checked Dec 23, 2026), with everything about real people replaced.
    private fun page(note: String) = """<html><body><div class="order-page-header"><h2 class="no-padding"> Order #AbCd from Alice </h2></div>
        <div class="order-page-info-mini"><div class="order-page-category badge-buying"> Buy XMR </div><div class="order-page-mini-title"> Gift card -&gt; Monero </div>
          <div class="order-page-price"> ${'$'}50.00 </div><div class="order-page-price-xmr"> (0.14 XMR) </div></div>
        <div class="order-page-attribute order-page-shipping"><div class="order-page-attribute-name"> Location </div><div class="order-page-attribute-value"> United States </div>
          <div class="order-page-attribute-name"> Order note </div><div class="order-page-attribute-value"><pre class="pgp-message">$note</pre></div></div>
        <div class="order-page-attribute order-page-payment"><div class="order-page-attribute-name"> Payment </div><div class="order-page-attribute-value"> Cash App </div>
          <div class="order-page-attribute-name"> Monero address </div><div class="order-page-attribute-value"> ${"8".repeat(95)} </div>
          <div class="order-page-attribute-name"> TXID </div><div class="order-page-attribute-value"></div></div>
        <div class="order-page-publisher-username"><a class="no-format text-username"> Me </a></div>
        <div class="view-order-status"><div class="view-order-status-tag"> Paid </div><div class="view-order-status-desc"> Waiting for seller to accept </div></div></body></html>"""

    @Test fun `a new order says who, what, how much and everything on its page`() {
        val words = News.order("New order #AbCd for Gift card -> Monero", Order.page(page("Ship to Main St\n  2nd floor")))
        assertEquals("New order from Alice", words.title)
        assertEquals("Gift card -> Monero, ${'$'}50.00 (0.14 XMR)", words.short)
        assertEquals(
            "Gift card -> Monero, ${'$'}50.00 (0.14 XMR)\nStatus: Paid. Waiting for seller to accept\nLocation: United States\nOrder note: Ship to Main St\n2nd floor\nPayment: Cash App",
            words.text,
        )
    }

    @Test fun `an encrypted note is not printed`() {
        val order = Order.page(page("-----BEGIN PGP MESSAGE-----\nabc\n-----END PGP MESSAGE-----"))!!
        assertEquals("encrypted, open the order to read it", order.more.toMap()["Order note"])
        assertNull(order.more.toMap()["Monero address"])
    }

    @Test fun `a changed order leads with its new status`() {
        val said = "Alice marked your order #AbCd for Sold as is, laptop as Payment confirmed"
        assertEquals(Words("Order #AbCd: Payment confirmed", said), News.order(said, null))
        val words = News.order(said, Order("Alice", "Laptop", "${'$'}9.99", "Payment confirmed", ""))
        assertEquals("$said\nPrice: ${'$'}9.99\nStatus: Payment confirmed", words.text)
        assertEquals(said, words.short)
    }

    @Test fun `anything the site words differently is shown as it is`() {
        assertEquals(Words("Order update", "Something new about your order"), News.order("Something new about your order", null))
        assertEquals(Words("New order", "New order #AbCd for Laptop"), News.order("New order #AbCd for Laptop", null))
        assertEquals(Words("Forum", "Your topic was moved"), News.forum("Your topic was moved", null))
    }

    @Test fun `another page is not an order`() = assertNull(Order.page("<html><body><h2>Login</h2></body></html>"))

    @Test fun `finds the order in the list of sales`() {
        val list = """<div class="header-notifications"><ul><li><a href="$site/order/AbCd/">New order #AbCd</a></li></ul></div><table><tr class="my-sales-tr order-status-completed"><td class="my-sales-td-guid"><a href="$site/order/zzzz/">#zzzz</a></td></tr>
            <tr class="my-sales-tr"><td class="my-sales-td-guid"> #AbCd </td><td class="my-sales-td-status"><div class="my-sales-status-tag"> Paid </div>
              <div class="my-sales-status-description"> Waiting for you </div></td><td class="my-sales-td-product"><div class="my-sales-product-img"></div><div class="my-sales-product-title"> Laptop </div></td>
              <td class="my-sales-td-price"><div class="my-sales-price"> ${'$'}9.99 </div></td><td class="my-sales-td-publisher"><div class="my-sales-publisher-username"> Alice </div></td>
              <td><a href="/order/AbCd/">View</a></td></tr></table>"""
        assertEquals(Order("Alice", "Laptop", "${'$'}9.99", "Paid", "Waiting for you"), Order.row(list, site, "$site/order/AbCd/"))
        assertNull(Order.row(list, site, "$site/order/none/"))
    }

    @Test fun `a review comes with its stars and text`() {
        fun review(name: String, stars: Int, text: String) = """<div class="review"><div class="review-header"><div class="review-username"><div><a href="/user/$name/"> $name </a></div>
            <div class="review-stats"> 5 (5) </div></div><div class="review-stars"><img><span> $stars </span></div></div><div class="review-content"> $text </div>
            <div class="review-reply"><div class="review-stars"><span> 5 </span></div><div class="review-content"> thanks </div></div></div>"""
        val said = "Alice reviewed order #AbCd for Laptop"
        assertEquals("Alice", News.reviewer(said))
        assertEquals(Words("Alice reviewed you: 4 stars", "Fast and friendly\n$said"), News.review(said, review("Bob", 5, "ok") + review("Alice", 4, "Fast and friendly") + review("Alice", 1, "old")))
        assertEquals(Words("Alice reviewed you", said), News.review(said, ""))
        assertNull(News.reviewer("Alice marked order #AbCd for a reviewed book as Paid"))
    }

    @Test fun `forum alerts quote the post`() {
        assertEquals(Words("Alice posted on the forum", "Hello there\n\nIn: Monero challenges"), News.forum("New post by Alice in subscribed topic Monero challenges", "Hello there"))
        assertEquals(Words("Alice replied to your post", "Hello\n\nIn: Shipping"), News.forum("Alice replied to your post in topic Shipping", "Hello"))
        assertEquals("2832", News.post("$site/forum/topic/347/post/2832/"))
        assertNull(News.post("$site/forum/topic/347/"))
    }

    @Test fun `messages say who and what`() {
        assertEquals(Words("Message from Alice", "Is it still available?"), Chat("Alice", "a", 1, 0, listOf("Is it still available?")).words())
        assertEquals(Words("3 messages from Alice", "• Hi\n• Still there?\n• Hello?", "Hello?"), Chat("Alice", "a", 3, 0, listOf("Hi", "Still there?", "Hello?")).words())
        assertEquals("4 earlier, then:\n• Hi\n• there", Chat("Alice", "a", 6, 0, listOf("Hi", "there")).words().text)
        assertEquals(Words("Message from Alice", "Tap to read it."), Chat("Alice", "a", 1, 0, emptyList()).words())
        assertEquals("Can't be decrypted on this phone. Tap to open the chat.", Chat("Alice", "a", 1, 0, listOf("")).words().short)
    }
}
