/*
 * Anonymous install counter for the Welcome Page.
 *
 * Sends one event each time the page opens, unless the visitor has turned the counter off
 * for this browser. No cookies, no persistent analytics identifier, no file or personal data.
 * The only stored values are the local on/off preference and a "notice dismissed" flag.
 */
(function () {
  'use strict';

  var OPTOUT_KEY = 'amc_welcome_install_count_optout_v1';
  var ACK_KEY = 'amc_welcome_install_count_ack_v1';
  var EVENT_NAME = 'welcome_page_opened';
  var PROJECT_API_KEY = 'phc_qKgbUgYM7sWNdpF5o74mYyA64sEYuswWmSoQAj8nxnmB';
  var CAPTURE_URL = 'https://us.i.posthog.com/capture/';

  function storage() {
    try {
      var k = '__amc_install_count_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) { return null; }
  }
  function read(key) {
    var s = storage();
    try { return s ? s.getItem(key) : null; } catch (e) { return null; }
  }
  function write(key, value) {
    var s = storage();
    try { if (s) s.setItem(key, value); } catch (e) { /* ignore */ }
  }
  function optedOut() { return read(OPTOUT_KEY) === '1'; }

  function sendWelcomeOpen() {
    if (optedOut()) return;
    var payload = {
      api_key: PROJECT_API_KEY,
      event: EVENT_NAME,
      properties: {
        // Fixed, non-identifying marker: no persistent visitor/installation ID is used on this page.
        distinct_id: 'welcome-page-anonymous',
        $process_person_profile: false,
        $geoip_disable: true,
        $lib: 'ai-metadata-cleaner-welcome',
        source: 'welcome_page'
      },
      timestamp: new Date().toISOString()
    };
    try {
      if (typeof window.fetch !== 'function') return;
      window.fetch(CAPTURE_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
        keepalive: true,
        mode: 'cors'
      }).catch(function () { /* counting must never break the page */ });
    } catch (e) { /* ignore */ }
  }

  function init() {
    var banner = document.getElementById('installCountBanner');
    if (!banner) return;
    var toggle = document.getElementById('installCountToggle');
    var close = document.getElementById('installCountClose');
    var settings = document.getElementById('installCountSettings');
    function show() { banner.hidden = false; }
    function hide() { banner.hidden = true; }
    function updateToggleLabel() {
      if (toggle) toggle.textContent = optedOut() ? 'Turn on install counting' : 'Turn off install counting';
    }

    // The count is sent on every page open unless it was turned off for this browser.
    sendWelcomeOpen();
    updateToggleLabel();

    if (optedOut() || read(ACK_KEY) === '1') hide(); else show();

    if (toggle) toggle.addEventListener('click', function () {
      if (optedOut()) {
        write(OPTOUT_KEY, '0');
      } else {
        write(OPTOUT_KEY, '1');
      }
      write(ACK_KEY, '1');
      updateToggleLabel();
      hide();
    });
    if (close) close.addEventListener('click', function () {
      write(ACK_KEY, '1');
      hide();
    });
    if (settings) settings.addEventListener('click', function () {
      updateToggleLabel();
      show();
    });
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
