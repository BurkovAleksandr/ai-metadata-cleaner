/*
 * Optional, consent-gated analytics for the Welcome Page.
 * Nothing is sent before the visitor presses "Allow analytics" on this page.
 * The only tracked event is an anonymous welcome page open (no file names, image data,
 * page URL or personal details). Consent is stored locally on this page.
 */
(function () {
  'use strict';

  var CONSENT_KEY = 'amc_welcome_analytics_v1';
  var ID_KEY = 'amc_welcome_analytics_id_v1';
  var EVENT_NAME = 'welcome_page_opened';
  var PROJECT_API_KEY = 'phc_qKgbUgYM7sWNdpF5o74mYyA64sEYuswWmSoQAj8nxnmB';
  var CAPTURE_URL = 'https://us.i.posthog.com/capture/';

  function getStorage() {
    try {
      var k = '__amc_welcome_test__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return window.localStorage;
    } catch (e) {
      return null;
    }
  }
  function readConsent() {
    var s = getStorage();
    try { return s ? s.getItem(CONSENT_KEY) : null; } catch (e) { return null; }
  }
  function writeConsent(value) {
    var s = getStorage();
    try { if (s) s.setItem(CONSENT_KEY, value); } catch (e) { /* ignore */ }
  }
  function anonId() {
    var s = getStorage();
    try {
      var id = s ? s.getItem(ID_KEY) : null;
      if (!id) {
        id = (window.crypto && typeof window.crypto.randomUUID === 'function')
          ? window.crypto.randomUUID()
          : 'welcome-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
        if (s) s.setItem(ID_KEY, id);
      }
      return id;
    } catch (e) {
      return 'welcome-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 12);
    }
  }
  function sendWelcomeOpen() {
    var payload = {
      api_key: PROJECT_API_KEY,
      event: EVENT_NAME,
      properties: {
        distinct_id: anonId(),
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
      }).catch(function () { /* analytics must never break the page */ });
    } catch (e) { /* ignore */ }
  }

  function init() {
    var banner = document.getElementById('analyticsBanner');
    if (!banner) return;
    var allow = document.getElementById('welcomeAnalyticsAllow');
    var deny = document.getElementById('welcomeAnalyticsDeny');
    var settings = document.getElementById('welcomeAnalyticsSettings');
    function hide() { banner.hidden = true; }
    function show() { banner.hidden = false; }
    if (allow) allow.addEventListener('click', function () {
      writeConsent('granted');
      hide();
      sendWelcomeOpen();
    });
    if (deny) deny.addEventListener('click', function () {
      writeConsent('denied');
      hide();
    });
    if (settings) settings.addEventListener('click', function () { show(); });

    var current = readConsent();
    if (current === 'granted') { hide(); sendWelcomeOpen(); }
    else if (current === 'denied') { hide(); }
    else { show(); }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
