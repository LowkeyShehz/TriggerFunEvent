/* Shared helpers (browser + node). */
(function (root) {
  function cyrb53(str, seed) {
    seed = seed || 0;
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return 4294967296 * (2097151 & h2) + (h1 >>> 0);
  }
  // Answers are compared as hashes so they are not readable in the source.
  function norm(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
  function hash(s) { return cyrb53('trg|' + norm(s)).toString(36); }
  var api = { cyrb53: cyrb53, norm: norm, hash: hash };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.TRG = api;
})(typeof window !== 'undefined' ? window : this);
