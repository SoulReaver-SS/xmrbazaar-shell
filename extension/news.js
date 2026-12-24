// What an alert says: turns the site's one sentence about something into the whole story. The same rules as News.kt in the
// Android app. Each returns {title, text}.
(function () {
  'use strict';
  const NEW_ORDER = /^New order #(\w+)(?: for (.+))?$/, MARKED = /^(\w+) marked (?:your )?order #(\w+) .*\bas ([^"]{2,40}?)\.?$/;
  const REVIEWED = /^(\w+) reviewed .*order #(\w+)/, POSTED = /^New post by (\w+) in (?:subscribed )?topic (.+)$/;
  const REPLIED = /^(\w+) (replied to your .+?|mentioned you|quoted you)(?: in (?:topic )?(.+))?$/;
  const some = (...parts) => [...new Set(parts.filter(Boolean))];

  (globalThis.Shell ||= {}).news = {
    /** Someone with unread messages. The texts were decrypted in this browser, the newest is last. */
    chat({ name, count, texts }) {
      const title = count > 1 ? `${count} messages from ${name}` : `Message from ${name}`;
      if (!texts.length) return { title, text: `Click to read ${count > 1 ? 'them' : 'it'}.` };
      const lines = texts.map((t) => t.trim() || "Can't be decrypted in this browser. Click to open the chat."), earlier = count - lines.length;
      return { title, text: (earlier > 0 ? `${earlier} earlier, then:\n` : '') + (count === 1 ? lines.at(-1) : lines.map((l) => '• ' + l).join('\n')) };
    },
    /** Who reviewed, when the sentence is about a review. */
    reviewer: (said) => (said.match(REVIEWED) || [])[1],
    /** @param order what the order's page says, see parser.js, or null */
    order(said, order) {
      const fresh = said.match(NEW_ORDER), marked = said.match(MARKED);
      const title = fresh ? (order?.person ? `New order from ${order.person}` : 'New order') : marked ? `Order #${marked[2]}: ${marked[3]}` : 'Order update';
      if (!order) return { title, text: said };
      const status = some(order.status, order.meaning).join('. ');
      return { title, text: [
        (fresh && some(order.item || fresh[2], order.price).join(', ')) || said,
        !fresh && order.price && `Price: ${order.price}`,
        status && `Status: ${status}`,
        ...(order.more || []).map(([name, value]) => `${name}: ${value}`),
      ].filter(Boolean).join('\n') };
    },
    /** @param found your newest review by that person: {stars, text}, or null */
    review(said, found) {
      const name = this.reviewer(said), stars = found?.stars;
      return { title: `${name} reviewed you` + (stars ? `: ${stars} ${stars === 1 ? 'star' : 'stars'}` : ''), text: some(found?.text, said).join('\n') };
    },
    /** Which post a forum notification is about. */
    post: (link) => +(link.match(/\/post\/(\d+)\//) || [])[1] || 0,
    forum(said, post) {
      const posted = said.match(POSTED), replied = said.match(REPLIED), topic = posted ? posted[2] : replied?.[3];
      return { title: posted ? `${posted[1]} posted on the forum` : replied ? `${replied[1]} ${replied[2]}` : 'Forum', text: post ? post + (topic ? `\n\nIn: ${topic}` : '') : said };
    },
  };
})();
