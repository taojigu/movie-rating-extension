// content.js
// Runs in the context of yfsp.tv / iyf.tv pages.
// On request from the popup, scans all movie tiles and returns:
//   [{ title, image, link }, ...]

(function () {
  'use strict';

  function getAbsoluteUrl(url) {
    if (!url) return '';
    try {
      return new URL(url, location.href).href;
    } catch (e) {
      return url;
    }
  }

  /**
   * Scan strategy:
   *   The site uses Angular components. Each movie tile is a `.v-c` (or `.video-item`) container
   *   that contains:
   *     - <a title="MovieName" href="/play/xxxx"> ... </a>
   *     - <img class="poster" src="..." alt="MovieName">
   *   Some tiles may be ads or non-movie items, so we filter to those that contain a poster image.
   */
  function scanMovies() {
    var seen = new Set(); // de-dup by title+link
    var results = [];

    // Try the most specific selector first; fall back if nothing found.
    var tiles = document.querySelectorAll('.v-c, app-video-teaser, .video-item');
    if (!tiles.length) {
      // Last resort: anchors that look like /play/<id>
      tiles = document.querySelectorAll('a[href*="/play/"]');
    }

    tiles.forEach(function (tile) {
      // Find the title-bearing anchor.
      // .v-c usually contains multiple <a>s — pick the one with a non-empty `title`.
      var anchor =
        (tile.matches && tile.matches('a[href*="/play/"]') && tile.getAttribute('title'))
          ? tile
          : tile.querySelector('a[title][href*="/play/"]') || tile.querySelector('a[title]');

      if (!anchor) return;

      var title = (anchor.getAttribute('title') || anchor.textContent || '').trim();
      if (!title) return;

      var link = getAbsoluteUrl(anchor.getAttribute('href') || '');
      // Skip ads / external links
      if (!/\/play\//.test(link)) return;

      // Find the poster image — most reliably an <img> inside the same tile.
      var imgEl =
        (tile.querySelector && tile.querySelector('img.poster')) ||
        (tile.querySelector && tile.querySelector('img[alt][src]')) ||
        (tile.querySelector && tile.querySelector('img'));
      var image = imgEl ? getAbsoluteUrl(imgEl.getAttribute('src') || imgEl.src || '') : '';

      // Try to grab status/episode info if visible (e.g. "08集全", "更新 04")
      var statusEl =
        tile.querySelector && tile.querySelector('.status-text');
      var status = statusEl ? statusEl.textContent.trim() : '';

      // Try rating
      var ratingEl =
        tile.querySelector && tile.querySelector('.rating');
      var rating = ratingEl ? ratingEl.textContent.trim() : '';

      // Genre/tag text
      var tagEl = tile.querySelector && tile.querySelector('.tag-text, .tag-text span');
      var tags = tagEl ? tagEl.textContent.trim() : '';

      var key = title + '|' + link;
      if (seen.has(key)) return;
      seen.add(key);

      results.push({
        title: title,
        image: image,
        link: link,
        status: status,
        rating: rating,
        tags: tags
      });
    });

    return results;
  }

  // Listen for scan requests from the popup.
  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (msg && msg.type === 'YFSP_SCAN') {
      try {
        var movies = scanMovies();
        sendResponse({ ok: true, movies: movies, pageUrl: location.href, pageTitle: document.title });
      } catch (e) {
        sendResponse({ ok: false, error: String(e && e.message || e) });
      }
      return true; // keep channel open for async (not strictly needed here)
    }
  });
})();
