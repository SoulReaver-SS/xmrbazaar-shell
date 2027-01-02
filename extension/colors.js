// Your colors as a plain stylesheet, for JavaScript-free mode. theme.js works them out here, in the unseen page, from the site's own
// stylesheets, and the browser puts the result on the pages. So no script of ours runs there, and nothing of the site's is kept in this
// project: when its stylesheets change, the colors are made again from the new ones, see colors() in background.js.
var Shell = globalThis.Shell || (globalThis.Shell = {});
(function () {
  'use strict';
  Shell.page ||= {}; // theme.js, as build.py wrapped it
  /** A list of selectors, cut at its commas, but not at those inside brackets or quotes. */
  function split(list) {
    const parts = [''];
    let depth = 0, quote = '';
    for (const c of list) {
      if (quote) { if (c === quote) quote = ''; } else if (c === '"' || c === "'") quote = c;
      else if (c === '(' || c === '[') depth++; else if (c === ')' || c === ']') depth--;
      if (c === ',' && !depth && !quote) parts.push(''); else parts[parts.length - 1] += c;
    }
    return parts.map((part) => part.trim());
  }
  /** The same selector, but stronger than any of the site's. What a browser puts in comes before the page's own, which would win otherwise. */
  const raise = (list) => split(list).map((one) => { const at = one.search(/::[\w-]+(\([^)]*\))?$/); return at < 0 ? one + ':not(#_)' : one.slice(0, at) + ':not(#_)' + one.slice(at); }).join(',');
  const written = (rules) => [...rules].map((rule) => (rule.type === CSSRule.STYLE_RULE ? `${raise(rule.selectorText)}{${rule.style.cssText}}` : rule.type === CSSRule.MEDIA_RULE ? `@media ${rule.conditionText}{${written(rule.cssRules)}}` : '')).join('\n');
  const sheetOf = (text) => { const sheet = new CSSStyleSheet(); sheet.replaceSync(text); return sheet; };
  /** Pictures are named from where their stylesheet is, and the result is somewhere else. */
  const whole = ({ href, text }) => text.replace(/url\(\s*(['"]?)(?!data:|#)([^'")]+)\1\s*\)/g, (_, quote, address) => `url("${new URL(address.trim(), href).href}")`);

  /** @param theme from values() in themes.js  @param sheets the site's own, each as {href, text}, in their order */
  Shell.colors = (theme, sheets) => {
    let made = '';
    Shell.page['theme.js']({}, { sheets: sheets.map((sheet) => sheetOf(whole(sheet))), done: (css) => { made = css; } }, theme);
    return written(sheetOf(made).cssRules) + '\nhtml:not(#_):not(#_){animation:none}'; // ends the wait of wait-dark.css
  };
  (Shell.work ||= {}).colors = ({ colors }) => ({ css: Shell.colors(colors.theme, colors.sheets) });
})();
