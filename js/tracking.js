/*
  Analytics, pixels and cookie consent.
  Every ID is set by staff in Admin > Settings; nothing loads until the
  visitor accepts cookies, so the site stays usable with no consent at all.
  Search Console verification and the Facebook domain tag are not tracking,
  so they go in immediately.
*/
(function () {
  const RAS = (window.RAS = window.RAS || {});
  const KEY = "ras-consent";
  let settings = null;
  let loaded = false;

  function store(v) { try { localStorage.setItem(KEY, v); } catch (e) {} }
  function stored() { try { return localStorage.getItem(KEY); } catch (e) { return null; } }

  function meta(name, content, prop) {
    if (!content) return;
    const el = document.createElement("meta");
    el.setAttribute(prop ? "property" : "name", name);
    el.setAttribute("content", content);
    document.head.appendChild(el);
  }

  /* verification tags: no cookies, no consent needed */
  function verification(s) {
    meta("google-site-verification", s.gscVerify);
    meta("facebook-domain-verification", s.fbVerify);
    meta("p:domain_verify", s.pinterestVerify);
  }

  function script(src, attrs) {
    const el = document.createElement("script");
    el.async = true; el.src = src;
    Object.entries(attrs || {}).forEach(([k, v]) => el.setAttribute(k, v));
    document.head.appendChild(el);
    return el;
  }

  function loadTrackers(s) {
    if (loaded) return;
    loaded = true;

    if (s.ga4Id) {
      window.dataLayer = window.dataLayer || [];
      window.gtag = function () { window.dataLayer.push(arguments); };
      window.gtag("js", new Date());
      window.gtag("config", s.ga4Id, { anonymize_ip: true });
      script("https://www.googletagmanager.com/gtag/js?id=" + encodeURIComponent(s.ga4Id));
    }

    if (s.gtmId) {
      window.dataLayer = window.dataLayer || [];
      window.dataLayer.push({ "gtm.start": Date.now(), event: "gtm.js" });
      script("https://www.googletagmanager.com/gtm.js?id=" + encodeURIComponent(s.gtmId));
    }

    if (s.metaPixelId) {
      /* Meta's standard loader, trimmed */
      const n = (window.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      });
      if (!window._fbq) window._fbq = n;
      n.push = n; n.loaded = true; n.version = "2.0"; n.queue = [];
      script("https://connect.facebook.net/en_US/fbevents.js");
      window.fbq("init", s.metaPixelId);
      window.fbq("track", "PageView");
    }
  }

  /* events the dealership actually cares about */
  function track(name, params) {
    try {
      if (window.gtag) window.gtag("event", name, params || {});
      if (window.fbq) {
        const map = { apply_financing: "Lead", call_click: "Contact", text_click: "Contact", test_drive: "Lead", view_vehicle: "ViewContent" };
        if (map[name]) window.fbq("track", map[name], params || {});
      }
    } catch (e) {}
  }

  function banner() {
    const el = document.createElement("div");
    el.className = "cookie-bar";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-label", "Cookies");
    el.innerHTML =
      '<p>We use cookies to see how people find our cars. Nothing personal, and the site works either way.</p>' +
      '<div class="cookie-acts">' +
      '<button type="button" class="btn btn-sm" data-c="no">Decline</button>' +
      '<button type="button" class="btn btn-sm btn-gold" data-c="yes">Accept</button>' +
      "</div>";
    document.body.appendChild(el);
    requestAnimationFrame(() => el.classList.add("show"));
    el.addEventListener("click", (e) => {
      const b = e.target.closest("[data-c]");
      if (!b) return;
      const yes = b.dataset.c === "yes";
      store(yes ? "yes" : "no");
      el.classList.remove("show");
      setTimeout(() => el.remove(), 300);
      if (yes) loadTrackers(settings);
    });
  }

  RAS.tracking = {
    start(s) {
      settings = s || {};
      verification(settings);
      const anyTracker = settings.ga4Id || settings.gtmId || settings.metaPixelId;
      if (!anyTracker) return;            // nothing to consent to
      const choice = stored();
      if (choice === "yes") loadTrackers(settings);
      else if (choice !== "no") banner();
    },
    track
  };
})();
