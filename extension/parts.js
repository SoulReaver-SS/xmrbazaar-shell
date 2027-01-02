// Which of the app's scripts a page of the site needs, so that it loads no others. The background part registers them by this, see
// scripts() in background.js, and page.js runs them by it. A file that is missing here or there still comes, only later.
//
// The app has the same rules in pageScripts() of MainActivity.kt. Each file also looks at its own settings. So one too many does no
// harm, and one too few would take a feature away: when a file gets something new to do, look here.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  Shell.page ||= {}; // the files, each as a function that build.py put around it

  /** What a page is made from. When it changes, the page loads again. */
  Shell.made = (from) => ({
    jsFree: from.on('js_free'), tells: from.tells, noPhoto: from.noPhoto, bare: from.on('hide_no_photo'), newListing: from.on('hide_new_listing'), stats: from.on('hide_stats'), browse: from.on('hide_browse'), headings: from.on('heading_links'),
    wide: from.wide, trollboxPlace: from.trollboxPlace, trollboxClear: from.trollboxClear, bbButtons: from.on('bb_buttons'), report: { cards: from.on('report_cards'), page: from.on('report_page'), wait: from.reportWait, black: from.on('report_black') },
    forum: { icon: from.on('forum_icon'), link: from.on('forum_link'), dots: from.on('forum_dots'), follow: from.on('forum_follow') },
    font: from.theme.font, cursor: from.fileOf('cursor', from.theme)?.at || 0, hand: from.fileOf('hand', from.theme)?.at || 0, hasMusic: from.fileOf('music', from.theme)?.at || 0,
    among: ['quiet_socket', 'map_fix'].map((key) => from.on(key)),
    paint: from.theme.paint(), season: from.theme.season, base: from.theme.base, busy: from.theme.busy, look: from.theme.look(), light: !from.theme.dark, theme: from.theme.values(),
    picture: from.pictureOf(from.theme)?.at || 0, people: from.on('show_people'), gone: from.on('hide_gone'), listingWords: from.lines('listing_words'), chat: from.chat, old: from.on('hide_old'), flagged: from.on('hide_flagged'), banner: from.on('hide_banner'),
    featured: from.on('hide_featured'), categories: from.on('hide_categories'), buttons: from.on('hide_buttons'), ad: from.on('hide_ad'), subtitles: from.on('hide_subtitles'), replies: from.on('show_replies'), reconnects: from.on('reconnect'), mentions: from.on('link_mentions'), links: from.on('link_addresses'), partialCopy: from.on('partial_copy'),
    clearButton: from.on('clear_button'), keepPhotos: from.on('keep_photos'), drafts: from.on('keep_drafts'), trollboxFull: from.on('trollbox_full'), forumSearch: from.on('forum_search'), access: from.on('access'),
    newSellers: from.on('new_sellers'), topOnly: from.on('top_only'), lookAlikes: from.on('look_alikes'), chatWarnings: from.on('chat_warnings'), reviewCheck: from.on('review_check'), scamReport: from.on('scam_report'), fitPhotos: from.on('fit_photos'),
    readNow: from.on('read_now'), log: from.raw.keep_log === true, quietVotes: from.on('quiet_votes'), postLinks: from.on('post_links'), tallBox: from.on('tall_box'),
  });

  const any = (values) => Object.values(values).some(Boolean);
  /** In the order they run. needs: when, otherwise always. pages: only there. Those among the site's own scripts are in background.js. */
  Shell.PARTS = {
    'problems.js': { needs: (now) => now.log },
    'words.js': {},
    'theme.js': { needs: (now) => now.theme },
    'font.js': { needs: (now) => now.font !== 'site' },
    'tell.js': { needs: (now) => any(now.tells) },
    'shell.js': {},
    'layout.js': {},
    'links.js': { needs: (now) => now.links },
    'browse.js': {},
    'forum.js': {},
    'write.js': { pages: '/forum*', needs: (now) => now.bbButtons },
    'report.js': { needs: (now) => now.report.cards || now.report.page },
    'people.js': {},
    'names.js': { needs: (now) => now.lookAlikes },
    'safety.js': { needs: (now) => now.chatWarnings || now.reviewCheck || now.scamReport },
    'trollbox.js': {},
    'repeats.js': { needs: ({ chat }) => chat.repeats || chat.save || chat.words.length || chat.watch.length || chat.follows },
    'drafts.js': { needs: (now) => now.drafts },
    'listing.js': { needs: (now) => now.keepPhotos || now.fitPhotos },
    'photos.js': { needs: (now) => now.noPhoto !== 'site' },
    'access.js': { pages: '/messenger*', needs: (now) => now.access },
    'player.js': { needs: (now) => now.hasMusic },
    'season.js': { needs: (now) => now.busy },
  };
  /** The names of the files for one page, in the order they run. The drawings of a theme come before season.js, which puts them up. */
  Shell.parts = (now, path) => Object.entries(Shell.PARTS)
    .filter(([, { pages, needs }]) => (!needs || needs(now)) && (!pages || (path || '').startsWith(pages.slice(0, -1))))
    .flatMap(([name]) => (name === 'season.js' && Shell.data.arts.includes(now.season) ? [`art-${now.season}.js`, name] : [name]));
  /** Everything for any page, with the extension's own files around it. What only some pages need is registered by itself. */
  Shell.pageFiles = (s) => ['data.js', 'themes.js', 'schedule.js', 'prefs.js', 'log.js', 'ui.js', 'parser.js', 'parts.js', ...Shell.parts(Shell.made(s)).map((name) => 'page/' + name), 'dialogs.js', 'page.js'];
})();
