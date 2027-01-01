// Reads what the alerts and the forum search need out of the site's pages. In Chromium the extension's background part has no
// way to read HTML itself, so it opens a page with this, unseen, for as long as a check takes. The same rules as SiteHeader.kt,
// ListingFeed.kt, Wishlist.kt, ForumPages.kt, ForumFeed.kt and News.kt in the Android app. On the site itself page.js reads
// the header of the open page with it.
(function () {
  'use strict';
  const SITE = 'https://xmrbazaar.com';
  const page = (html) => new DOMParser().parseFromString(html, 'text/html');
  const text = (el) => (el ? el.textContent.replace(/\s+/g, ' ').trim() : '');
  /** What someone wrote. Line breaks and paragraphs keep the words on both sides of them apart. */
  function written(el) {
    el.querySelectorAll('br, p, div, li, blockquote, pre').forEach((part) => part.after(' '));
    return text(el);
  }
  /** Line by line, without empty ones. */
  function lines(el) {
    el.querySelectorAll('br').forEach((br) => br.replaceWith('\n'));
    return el.textContent.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n');
  }
  /** Addresses and transaction numbers help nobody in an alert, and an encrypted note even less. */
  function readable(value) {
    if (value.includes('BEGIN PGP MESSAGE')) return 'encrypted, open the order to read it';
    return !value || /^(-|none|n\/a)$/i.test(value) || /^\S{60,}$/.test(value) ? '' : value.slice(0, 500);
  }
  const link = (a) => { try { return new URL(a.getAttribute('href'), SITE + '/').href; } catch { return ''; } };
  const all = (from, selector) => [...from.querySelectorAll(selector)];

  const READ = {
    /** What the page header says about the account. Null when there is none, for example after a redesign. */
    header(html) {
      const header = page(html).querySelector('.header');
      if (!header) return null;
      const unread = (name) => !!header.querySelector(`.header-nav-link-${name} .icon-unread, .header-nav-link-${name} .unread-badge`);
      const loggedOut = !!header.querySelector('.header-nav-link-login');
      if (!loggedOut && !header.querySelector('.header-nav-link-notifications, .header-nav-link-messages')) return null;
      const list = header.querySelector('.header-notifications');
      let items = list ? all(list, 'li a').map((a) => ({ text: text(a), link: link(a) })).filter((i) => i.text && i.link.startsWith(SITE + '/')) : [];
      // "3 unread notifications:" with no readable list still deserves an alert.
      const count = +(text(list?.querySelector('p')).match(/(\d+) unread/) || [0, 0])[1];
      if (!items.length && count) items = [{ text: `${count} unread notifications`, link: SITE + '/notifications/' }];
      // Not from the notifications, those link to other people.
      const own = all(header, 'a[href*="/user/"]').filter((a) => !a.closest('.header-notifications')).map((a) => link(a).match(/^https:\/\/xmrbazaar\.com\/user\/(\w+)\/?$/)).find(Boolean);
      return { loggedIn: !loggedOut, messages: unread('messages'), items, count: Math.max(count, items.length), username: own ? own[1] : null };
    },

    /** The site's RSS feed with the newest 100 listings. */
    listings(xml) {
      return all(new DOMParser().parseFromString(xml, 'text/xml'), 'item').map((item) => {
        const address = text(item.querySelector('link')), id = (address.match(/^https:\/\/xmrbazaar\.com\/listing\/(\w+)\/$/) || [])[1];
        const about = text(page((item.querySelector('description')?.textContent || '').replace(/<(br|\/p|\/div|\/li)\b/gi, ' $&')).body);
        const field = (name, next) => (about.split(name + ': ')[1] || '').split(` ${next}:`)[0].trim();
        return id && { id, title: text(item.querySelector('title')), seller: field('Publisher', 'Description').split(' (')[0], price: field('Price', 'Location'), text: about.split('Description: ').slice(1).join('Description: '), link: address };
      }).filter(Boolean);
    },

    /** Null when this is not a wishlist. When you are logged out, the site answers with all listings instead. */
    wishlist(html) {
      const doc = page(html);
      if (!all(doc, 'h1, h2').some((h) => /wishlist$/i.test(text(h)))) return null;
      return all(doc, '.listings-product:not(.listings-boosted)').map((card) => {
        const a = card.querySelector('.listings-product-title a'), id = a && (link(a).match(/^https:\/\/xmrbazaar\.com\/listing\/(\w+)\/?$/) || [])[1], price = card.querySelector('.listings-product-price-value');
        return id && price && { id, title: text(card.querySelector('.listing-title-text')) || 'Listing ' + id, price: text(price) };
      }).filter(Boolean);
    },

    /** Each forum section with its number of posts and the time of the last one. */
    sections(html) {
      return Object.fromEntries(all(page(html), '.forum-category').map((row) => {
        const name = (row.querySelector('.forum-category-title a[href]')?.getAttribute('href').match(/\/forum\/([a-z][a-z-]*)\/?$/) || [])[1];
        return name && [name, all(row, '.forum-category-stat a').map(text).join('|')];
      }).filter(Boolean));
    },
    /** What each section is called. */
    names(html) {
      return Object.fromEntries(all(page(html), '.forum-category-title a[href]').map((a) => [(a.getAttribute('href').match(/\/forum\/([a-z][a-z-]*)\/?$/) || [])[1], text(a)]).filter(([id]) => id));
    },
    topics(html) {
      return all(page(html), '.forum-topic').map((row) => {
        const a = row.querySelector('.forum-topic-title a[href]'), id = a && +(a.getAttribute('href').match(/\/forum\/topic\/(\d+)\//) || [])[1];
        const stat = all(row, '.forum-topic-stat').find((el) => text(el.querySelector('.forum-topic-stat-label')) === 'Posts:');
        return id && { id, title: text(a), posts: +text(stat?.querySelector('a')).replace(/\D/g, '') || 1 };
      }).filter(Boolean);
    },
    /** @param length the most characters of each post */
    posts(html, length = 300) {
      const doc = page(html);
      // The @ of a name that the site recognized is only drawn by its stylesheet.
      all(doc, '.forum-mention').forEach((name) => { if (!name.textContent.trim().startsWith('@')) name.prepend('@'); });
      return all(doc, '.forum-post[id^=post_]').filter((p) => p.querySelector('.forum-post-message-content'))
        .map((p) => ({ id: +p.id.slice(5) || 0, author: text(p.querySelector('.forum-post-username a')), text: written(p.querySelector('.forum-post-message-content')).slice(0, length) }));
    },

    /** An order's own page. Null when it is something else. */
    order(html) {
      const doc = page(html), heading = doc.querySelector('.order-page-header'), one = (css) => text(doc.querySelector(css));
      if (!heading) return null;
      return {
        person: (text(heading).match(/ from (\w+)$/) || [])[1] || one('.order-page-publisher-username'), item: one('.order-page-mini-title'),
        price: [...new Set([one('.order-page-price'), one('.order-page-price-xmr')].filter(Boolean))].join(' '), status: one('.view-order-status-tag'), meaning: one('.view-order-status-desc'),
        more: all(doc, '.order-page-attribute-name').map((name) => {
          const value = name.nextElementSibling;
          return [text(name).replace(/:$/, ''), value?.classList.contains('order-page-attribute-value') ? readable(lines(value)) : ''];
        }).filter(([, value]) => value),
      };
    },
    /** The same order in "My sales" or "My purchases". Null if it is not on that page. */
    row(html, address) {
      const found = all(page(html), 'tr a[href*="/order/"]').find((a) => link(a) === address)?.closest('tr'), one = (part) => text(found.querySelector(`[class*="${part}"]`));
      return found ? { person: one('-publisher-username'), item: one('-product-title'), price: one('-price'), status: one('-status-tag'), meaning: one('-status-desc') } : null;
    },
    /** The newest review by that person on a public profile. */
    review(html, name) {
      const found = all(page(html), '.review').find((r) => text(r.querySelector('.review-username a')).toLowerCase() === name.toLowerCase());
      return found ? { stars: +text(found.querySelector('.review-header .review-stars span')) || 0, text: text(found.querySelector('.review-content')) } : null;
    },
  };

  (globalThis.Shell ||= {}).read = READ;
  (Shell.work ||= {}).read = ({ read, source, about }) => {
    try { return { found: READ[read](source, about) }; } catch (e) { Shell.problem?.(`when reading ${read} out of a page`, e); return { error: String(e) }; }
  };
})();
