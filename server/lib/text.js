'use strict';
// Keyword helpers shared by the grievance extractor and the scheme matcher.
// Latin keywords match on a word *prefix* (so "farmer" matches "farmers" but "old" never matches "gold");
// Tamil / Hindi keywords use plain substring matching because \b does not work on those scripts.
const LATIN = /^[\x00-\x7F]+$/;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function matches(text, list) {
  const t = String(text || '').toLowerCase();
  return list.filter((k) => {
    const key = k.toLowerCase();
    return LATIN.test(key) ? new RegExp('(^|[^a-z])' + esc(key)).test(t) : t.includes(key);
  });
}
const has = (text, list) => matches(text, list).length > 0;

module.exports = { matches, has };
