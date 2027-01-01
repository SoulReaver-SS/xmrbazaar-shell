// How a page is laid out: parts of the homepage you don't want to see, headings that open their list, and pages as
// wide as the window. What is hidden only goes away for you. Nothing here asks the site for anything.
//
// Expects prefs = {newListing, stats, banner, categories, buttons, ad, featured, subtitles, browse: booleans, true hides
// it, headings: a boolean, on unless false, wide: the parts of the site from the list below that go wide}.
(function () {
  'use strict';
  if (window.top !== window || window.__bazaarShellLayout) return;
  window.__bazaarShellLayout = true;
  var sheet = new CSSStyleSheet();
  document.adoptedStyleSheets = document.adoptedStyleSheets.concat(sheet);
  /** One rule at a time, because a browser that does not know a selector drops the whole rule. */
  function rule(text) { try { sheet.insertRule(text, sheet.cssRules.length); } catch (e) { /* web view too old for :has */ } }
  function hide(selector) { rule(selector + '{display:none!important}'); }

  // ---- parts of the homepage, in the order of the page -----------------------------------------
  var GROUP = '.homepage-listings-group-cats', LAST = GROUP + ' > .listings-gallery-view-all';
  if (prefs.newListing) hide('.header .header-nav-link-new-listing-desktop');
  if (prefs.stats) hide('.homepage-stats');
  if (prefs.banner) hide('.home-banner');
  // The header and the search bar each have a line of their own. Where they meet, only the header's stays.
  // They always meet on the search pages, and on the homepage once the strip and the banner are both gone.
  rule('.current-search .search-page-searchbar{border-top-color:transparent!important}');
  if (prefs.stats && prefs.banner) rule('.current-home .search-page-searchbar{border-top-color:transparent!important}');
  // The heading Shop with Monero and the row of icons. The buttons under them are in the same box and stay.
  if (prefs.categories) ['.listings-gallery-title', '.listings-gallery-subtitle', '.homepage-subcategories-icons'].forEach(function (part) { hide(GROUP + ' > ' + part); });
  // Buy & Sell, Map and Forum, and the ad right under them. That goes by its place, whoever advertises there.
  if (prefs.buttons) hide(LAST + (prefs.ad ? '' : ' a.button'));
  if (prefs.ad) hide(LAST + ' a.listings-gallery-text-mini');
  // With all three gone, their box and the site's empty line above it would leave a gap.
  if (prefs.categories && prefs.buttons && prefs.ad) { hide(GROUP); hide('.main br:has(+ .homepage)'); }
  if (prefs.featured) hide('.homepage-listings-group-boosted');
  if (prefs.subtitles) hide('.homepage .listings-gallery-subtitle');
  if (prefs.browse) hide('.homepage-listings-group:not(' + GROUP + ') > .listings-gallery-view-all');

  // ---- as wide as the window -------------------------------------------------------------------
  // The site stops at 1600 pixels.
  var PARTS = { home: /^\/(home\/?)?$/, search: /^\/(search|category)/, user: /^\/user\//, listing: /^\/listing\//, forum: /^\/forum(\/|$)/ };
  if ((prefs.wide || []).some(function (part) { return PARTS[part] && PARTS[part].test(location.pathname); })) {
    rule('html body,html .full-width-container,html .padded-container,html .footer,html .search-page-searchbar,html .search-page-categories{max-width:none!important}');
    rule('html .header{max-width:100%!important}');
    // The banner is a picture 1600 pixels wide, which would start over beside itself.
    rule('html .home-banner-desktop{max-width:1600px;left:50%!important;transform:translateX(-50%);-webkit-mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent);mask-image:linear-gradient(90deg,transparent,#000 9%,#000 91%,transparent)}');
    rule('html .view-listing-main-photo-background{object-fit:cover}');
    // Lines of text stay short enough to find the next one.
    rule('.forum-post-message-content,.view-listing-description,.view-profile-bio,.comment-content,.review-content{max-width:115ch}');
  }

  // ---- headings that open their list -----------------------------------------------------------
  function linkHeadings() {
    document.querySelectorAll('.homepage-listings-group:not(' + GROUP + ')').forEach(function (group) {
      var title = group.querySelector('h2.listings-gallery-title'), button = group.querySelector('.listings-gallery-view-all > a.button');
      if (!title || !button || title.querySelector('a')) return;
      var link = document.createElement('a');
      link.href = button.href;
      link.title = button.textContent.replace(/\s+/g, ' ').trim();
      link.className = 'bazaar-shell-heading';
      while (title.firstChild) link.append(title.firstChild);
      title.append(link);
    });
  }
  if (prefs.headings !== false) {
    rule('.bazaar-shell-heading{color:inherit!important;text-decoration:none!important}');
    document.addEventListener('DOMContentLoaded', linkHeadings);
  }
})();
