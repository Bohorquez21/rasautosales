/* R.A.S. Auto Sales public site: home page and vehicle pages. */
(function () {
  const { store, listing: L, ui } = window.RAS;
  const esc = ui.esc;
  const page = document.body.dataset.page;
  const root = document.getElementById("site");
  const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  let S = null;
  /* PA dealer doc fee. Listed prices do not include it, so every price shown
     carries this note. Change it here when the fee changes. */
  const DOC_FEE = 349;
  const PRICE_NOTE = "Prices exclude tax, title, registration and a $" + DOC_FEE + " documentary fee. All vehicles are subject to prior sale.";

  const digits = (p) => String(p || "").replace(/[^\d]/g, "");
  const tel = (p) => "tel:+1" + digits(p).slice(-10);
  const sms = (p, text) => "sms:+1" + digits(p).slice(-10) + (text ? "?&body=" + encodeURIComponent(text) : "");
  const mapUrl = () => "https://www.google.com/maps/dir/?api=1&destination=" + encodeURIComponent([S.street, S.city, S.state, S.zip].join(", "));

  const I = {
    phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
    sms: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20.5l1.4-5A8 8 0 1 1 21 12Z"/></svg>',
    arrow: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    left: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg>',
    right: '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>',
    shield: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/></svg>',
    wrench: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.7 6.3a4 4 0 0 0 5 5L21 13l-8 8-3-3 8-8-1.3-1.3a4 4 0 0 0-5-5L14 6Z"/><path d="M3 21l6-6"/></svg>',
    dollar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 2v20M17 6.5C17 4.6 14.8 4 12 4S7 5 7 7.5 9.5 10.5 12 11s5 1.4 5 4-2.2 3.5-5 3.5-5-.9-5-3"/></svg>',
    talk: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h11v8H8l-4 3z"/><path d="M15 9h5v8l-3-2h-6v-2"/></svg>',
    menu: '<svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16"/></svg>',
    doc: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8z"/><path d="M14 3v5h5M9 13h6M9 17h4"/></svg>',
    cal: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M8 3v4M16 3v4M3 10h18"/></svg>',
    share: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3v13M8 7l4-4 4 4"/><path d="M5 13v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6"/></svg>',
    check: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12.5l5 5L20 6.5"/></svg>',
    expand: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 9V4h5M20 15v5h-5M15 4h5v5M9 20H4v-5"/></svg>',
    close: '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>'
  };

  /* One icon per spec row. Lighter stroke than the UI icons above: these sit
     beside small text and a 2px stroke reads as a smudge at this size. */
  const SPEC = {
    gauge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="13" r="8"/><path d="M12 13l4-3M12 5V3"/></svg>',
    vin: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="7" width="18" height="10" rx="2"/><path d="M7 11v2M10 11v2M13 11v2M16 11v2"/></svg>',
    paint: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 15l2-6h14l2 6M5 15h14v3H5z"/><circle cx="8" cy="18" r="1.6"/><circle cx="16" cy="18" r="1.6"/></svg>',
    seat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 18V9a3 3 0 013-3h1v8H7zM7 18h9"/></svg>',
    badge: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="8"/><path d="M12 7v10M7 12h10"/></svg>',
    gearbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M8 5v6a4 4 0 004 4h0a4 4 0 014 4v0"/><circle cx="8" cy="4" r="1.6"/><circle cx="16" cy="20" r="1.6"/></svg>',
    engine: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="9" width="12" height="8" rx="1.5"/><path d="M16 12h3v4M7 9V7h5v2"/></svg>',
    drive: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="6" cy="7" r="2"/><circle cx="18" cy="7" r="2"/><circle cx="6" cy="17" r="2"/><circle cx="18" cy="17" r="2"/><path d="M8 7h8M8 17h8M12 7v10"/></svg>',
    fuel: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 20V8l5-4 5 4v12"/><path d="M9 20v-5h4v5"/></svg>',
    epa: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 17h18M5 17l2-7h10l2 7"/><path d="M9 10V7h6v3"/></svg>',
    doors: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 6h10v12H4z"/><path d="M14 10h4l2 3v5h-6"/></svg>',
    title: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l8 3v6c0 4.4-3.1 7.9-8 9-4.9-1.1-8-4.6-8-9V6z"/><path d="M9 12l2 2 4-4"/></svg>'
  };

  /* Two icons the history card needs that the spec set does not carry. */
  var CFX = {
    people: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19"/><circle cx="10" cy="7.5" r="3.2"/><path d="M20 19v-1.5a3.5 3.5 0 0 0-2.6-3.4"/><path d="M15.4 4.7a3.2 3.2 0 0 1 0 5.6"/></svg>',
    alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7.6v5.2"/><path d="M12 16.3h.01"/></svg>'
  };

  /* Carfax gives each dealer a partner code; the report link is that plus the VIN. */
  function carfaxUrl(v) {
    const vin = (v.vin || "").trim();
    const code = (S.carfaxPartner || "").trim();
    return vin && code ? "https://www.carfax.com/VehicleHistory/p/Report.cfx?partner=" + encodeURIComponent(code) + "&vin=" + encodeURIComponent(vin) : "";
  }

  /* The history facts a buyer scans for, straight off the Carfax report.
     Anything not filled in is simply left out rather than guessed at. */
  function cfxRows(v) {
    const rows = [];
    const owners = Number(v.cfx_owners) || 0;
    if (owners === 1) rows.push([I.check, "CARFAX 1-Owner vehicle", "good", "owner"]);
    else if (owners > 1) rows.push([CFX.people, owners + " previous owners", "", "owner"]);

    const acc = (v.cfx_accidents || "").trim().toLowerCase();
    const n = Number(v.cfx_accident_count) || 0;
    if (acc === "none") rows.push([I.check, "No accidents or damage reported", "good", "acc"]);
    else if (acc === "accident") {
      /* Carfax sometimes reports an accident without grading the damage. */
      rows.push([CFX.alert, (n > 1 ? n + " accidents reported" : "1 accident reported"), "warn", "acc"]);
    } else if (acc) {
      const word = acc === "minor" ? "minor damage" : acc + " damage";
      rows.push([CFX.alert, (n > 1 ? n + " " + word + " reports" : "Damage reported: " + word), "warn", "acc"]);
    }

    const svc = Number(v.cfx_service) || 0;
    if (svc) rows.push([I.wrench, svc + " service history records", "", "svc"]);
    if (v.cfx_use) rows.push([I.doc, String(v.cfx_use), "", "use"]);
    return rows;
  }

  /* Carfax stamps its reports M/D/YYYY, so the date we show matches theirs. */
  function cfxDate(x) {
    const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(x || ""));
    return m ? Number(m[2]) + "/" + Number(m[3]) + "/" + m[1] : "";
  }

  /* The history panel, on white on purpose: the CARFAX badges are drawn for a
     light background, and the inset reads as the official thing it is. The
     1-Owner decal replaces the 1-Owner line rather than repeating it. */
  function cfxCard(v, cfx, rows) {
    const oneOwner = Number(v.cfx_owners) === 1;
    const facts = rows.filter((r) => !(oneOwner && r[3] === "owner"));
    if (!facts.length && !oneOwner && !cfx) return "";
    const when = cfxDate(v.cfx_checked);
    return '<section class="cfxcard" aria-labelledby="cfx-title">' +
      '<header><img src="assets/carfax/wordmark.webp" alt="CARFAX" width="420" height="82">' +
        '<h2 id="cfx-title">Vehicle history</h2></header>' +
      '<div class="cfxbody">' +
      (facts.length ? "<ul>" + facts.map(([ic, t, tone]) =>
        "<li" + (tone ? ' class="' + tone + '"' : "") + ">" + ic + "<span>" + esc(t) + "</span></li>").join("") + "</ul>"
        /* Nothing typed in yet: say what the button is for rather than
           leaving a panel headed "Vehicle history" with no history in it. */
        : '<p class="cfxempty">Full vehicle history report for this VIN, free to view.</p>') +
      (oneOwner ? '<img class="cfx-owner" src="assets/carfax/one-owner.webp" alt="CARFAX 1-Owner vehicle" width="560" height="563" loading="lazy">' : "") +
      (cfx ? '<a class="cfxbtn" href="' + esc(cfx) + '" target="_blank" rel="noopener nofollow" data-ev="carfax_click">' +
        '<img src="assets/carfax/smtc.webp" alt="Show me the CARFAX" width="301" height="102" loading="lazy"></a>' : "") +
      (when ? '<p class="cfxnote">As reported to CARFAX on ' + esc(when) + "</p>" : "") +
      "</div></section>";
  }

  /* Lines ending in a colon start a new group, so one textarea in the admin
     still drives the whole grouped list. No headers means a single list. */
  function groupFeatures(lines) {
    const groups = [];
    let cur = null;
    lines.forEach((raw) => {
      const t = String(raw).trim();
      if (!t) return;
      if (/:$/.test(t)) { cur = { title: t.replace(/:$/, ""), items: [] }; groups.push(cur); return; }
      if (!cur) { cur = { title: "", items: [] }; groups.push(cur); }
      cur.items.push(t);
    });
    return groups.filter((g) => g.items.length);
  }

  /* ---------------- shared pieces ---------------- */
  function header() {
    return (
      (S.banner ? '<div class="announce">' + esc(S.banner) + "</div>" : "") +
      '<header class="top"><div class="wrap bar">' +
      '<nav class="left" aria-label="Main"><a href="index.html#inventory">Inventory</a><a href="index.html#financing">Financing</a><a href="index.html#service">Service</a><a href="index.html#visit">Visit</a></nav>' +
      '<button class="menu-btn" aria-expanded="false" aria-controls="drawer" aria-label="Open menu">' + I.menu + "</button>" +
      '<a class="lockup" href="index.html" aria-label="' + esc(S.name) + ' home"><img src="assets/brand/ras-logo-horizontal-on-dark.svg" width="800" height="130" alt="' + esc(S.name) + ': Sales and Service"></a>' +
      '<div class="right"><a class="tel" href="' + tel(S.phone) + '">' + esc(S.phone) + "</a>" +
      '<a class="btn btn-gold btn-sm" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener">Apply</a></div>' +
      "</div>" +
      '<nav class="drawer" id="drawer" aria-label="Mobile"><a href="index.html#inventory">Inventory</a><a href="index.html#financing">Financing</a><a href="index.html#service">Service</a><a href="index.html#visit">Visit</a><a href="' + tel(S.phone) + '">Call ' + esc(S.phone) + "</a></nav>" +
      "</header>"
    );
  }

  function footer() {
    const addr = S.street + "\n" + S.city + ", " + S.state + " " + S.zip;
    return (
      '<footer class="foot"><div class="wrap">' +
      '<div class="cols">' +
      "<div><strong>Visit</strong><a href=\"" + mapUrl() + '" target="_blank" rel="noopener">' + esc(addr) + "</a><a href=\"" + tel(S.phone) + '">' + esc(S.phone) + "</a></div>" +
      '<div><strong>Shop</strong><a href="index.html#inventory">All inventory</a><a href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener">Apply for financing</a><a href="index.html#service">Service and inspection</a><a href="index.html#faq">Questions</a></div>' +
      '<div><strong>Follow</strong>' + (S.facebook ? '<a href="' + esc(S.facebook) + '" target="_blank" rel="noopener">Facebook</a>' : "") + (S.instagram ? '<a href="' + esc(S.instagram) + '" target="_blank" rel="noopener">Instagram</a>' : "") + (S.textPhone ? '<a href="' + sms(S.textPhone) + '">Text ' + esc(S.textPhone) + "</a>" : "") + "</div>" +
      "<div><strong>Hours</strong><span>" + esc(S.salesHours ? "Sales\n" + S.salesHours : "Sales: call or text for today's hours") + "</span><span>" + esc(S.serviceHours ? "Service\n" + S.serviceHours : "") + "</span></div>" +
      "</div>" +
      '<div class="foot-logo"><img src="assets/brand/ras-logo-stacked-on-dark.svg" width="380" height="236" alt="' + esc(S.name) + '" loading="lazy"><p>Where value meets the road</p></div>' +
      '<div class="foot-badges"><a href="https://www.carfax.com/" target="_blank" rel="noopener nofollow" aria-label="CARFAX Advantage Dealer"><img src="assets/carfax/advantage.webp" alt="CARFAX Advantage Dealer" width="360" height="265" loading="lazy"></a></div>' +
      '<p class="disclaimer">' + esc(PRICE_NOTE) + " Financing is subject to lender approval. Vehicle information and photos are provided in good faith; please confirm details, equipment and history with a salesperson before purchase. Warranty coverage is limited to the terms provided in writing at the time of sale.</p>" +
      '<div class="legal"><span>© ' + new Date().getFullYear() + " " + esc(S.name) + ", Inc. All rights reserved. Hablamos español.</span><a href=\"admin.html\">Staff login</a></div>" +
      "</div></footer>"
    );
  }

  /* Badges that state an opinion or a quality promise ("Great Deal",
     "Great Reliability") are claims the dealership would have to back up,
     so they never show on the public site even if one is still saved on a
     car. Factual ones (New Arrival, One Owner, AWD) pass through. */
  const RISKY_BADGE = /deal|reliab|excellent|must see|homegrown|fully equipped|fuel saver|best|guarantee|perfect|like new|no issues|mint/i;
  /* A badge must agree with the Carfax facts saved on the car. "Clean
     Carfax" on a car with a damage report, or "One Owner" on a car with
     two, is the kind of thing a buyer can hold against the dealership. */
  function contradictsCarfax(b, v) {
    const acc = String(v.cfx_accidents || "").trim().toLowerCase();
    const owners = Number(v.cfx_owners) || 0;
    if (/carfax/i.test(b) && acc && acc !== "none") return true;
    if (/one owner|1 owner|1-owner/i.test(b) && owners > 1) return true;
    return false;
  }
  function stickers(v, large) {
    if (v.status === "sold") return '<div class="stickers"><span class="sticker' + (large ? " lg" : "") + ' is-sold">Sold</span></div>';
    /* One badge on a card, two on the car's own page. Status beats marketing:
       a pending or as-is car shows that first. */
    const list = [];
    if (v.status === "pending") list.push("Sale pending");
    else if (v.as_is) list.push("As-is special");
    (v.badges || []).filter((b) => b && !RISKY_BADGE.test(b) && !contradictsCarfax(b, v)).forEach((b) => list.push(b));
    const show = list.slice(0, large ? 2 : 1);
    if (!show.length) return "";
    return '<div class="stickers">' + show.map((b) => '<span class="sticker' + (large ? " lg" : "") + (b === "Sale pending" ? " is-pending" : "") + '">' + esc(b) + "</span>").join("") + "</div>";
  }

  /* A sold car stays on the grid for a while so the lot looks like it moves
     and so somebody who saw it elsewhere still lands somewhere useful. No
     sold_at means it was marked sold before we started stamping the date,
     so it stays hidden rather than showing up as if it just went. */
  function soldRecently(v) {
    if (v.status !== "sold") return false;
    const days = Number(S.soldDays);
    if (!days || !v.sold_at) return false;
    const when = Date.parse(v.sold_at);
    return !isNaN(when) && Date.now() - when < days * 86400000;
  }

  function photoOf(v) { const p = v.photos && v.photos[0]; return (p && (p.thumb || p.url)) || ui.PLACEHOLDER; }
  function titleOf(v) { return [v.year, v.make, v.model].filter(Boolean).join(" "); }

  /* A car's page: the pre-rendered URL when the last build made one,
     otherwise the hash fallback, so a car added since never 404s. */
  function carUrl(v, absolute) {
    var rel = (window.RAS_ROUTES || {})[v.id] || ("vehicle.html#v-" + v.id);
    return absolute ? String(S.siteUrl || "").replace(/\/$/, "") + "/" + rel : rel;
  }

  /* "RX 350 AWD" plus "All-Wheel Drive (AWD)" reads as a stutter on the card,
     so drop the drivetrain when the trim already says it. */
  function driveLabel(v) {
    const d = (v.drivetrain || "").trim();
    if (!d) return "";
    const abbr = (d.match(/\b(AWD|4WD|4X4|FWD|RWD|2WD)\b/i) || [])[1];
    const trim = (v.trim || "").toUpperCase();
    if (abbr && trim.includes(abbr.toUpperCase())) return "";
    if (trim.includes(d.toUpperCase())) return "";
    return abbr ? abbr.toUpperCase() : d;
  }

  function carCard(v) {
    return (
      '<a class="car' + (v.status === "sold" ? " sold" : "") + '" href="' + esc(carUrl(v)) + '">' +
      '<div class="ph"><img src="' + esc(photoOf(v)) + '" alt="' + esc(L.name(v, true)) + '" width="960" height="720" loading="lazy">' + stickers(v) + "</div>" +
      '<div class="body"><h3>' + esc(titleOf(v)) + "</h3>" +
      '<div class="meta"><span class="price">' + (v.price ? L.money(v.price) : "Call") + "</span></div>" +
      '<p class="trim">' + esc([v.trim, driveLabel(v), v.mileage ? L.miles(v.mileage) + " miles" : ""].filter(Boolean).join(" \u00B7 ")) + "</p></div></a>"
    );
  }

  const ev = (n, p) => { try { window.RAS.tracking && window.RAS.tracking.track(n, p); } catch (e) {} };

  function bindHeader() {
    const top = root.querySelector(".top");
    const onScroll = () => { if (top) top.classList.toggle("scrolled", window.scrollY > 40); };
    if (!window.__rasScroll) { window.addEventListener("scroll", () => window.__rasScroll && window.__rasScroll(), { passive: true }); }
    window.__rasScroll = onScroll; onScroll();
    const btn = root.querySelector(".menu-btn"), dr = root.querySelector("#drawer");
    if (btn) btn.addEventListener("click", () => {
      const open = dr.classList.toggle("open");
      btn.setAttribute("aria-expanded", open ? "true" : "false");
      btn.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    });
    if (dr) dr.addEventListener("click", (e) => { if (e.target.closest("a")) { dr.classList.remove("open"); btn.setAttribute("aria-expanded", "false"); } });
    root.addEventListener("click", (e) => {
      const a = e.target.closest("a[href]");
      if (!a) return;
      const h = a.getAttribute("href") || "";
      if (h.startsWith("tel:")) ev("call_click");
      else if (h.startsWith("sms:")) ev("text_click");
      else if (S.creditAppUrl && h === S.creditAppUrl) ev("apply_financing");
    });
  }

  function setJsonLd(id, obj) {
    let el = document.getElementById(id);
    if (!el) { el = document.createElement("script"); el.type = "application/ld+json"; el.id = id; document.head.appendChild(el); }
    el.textContent = JSON.stringify(obj);
  }
  function setMeta(sel, attr, val) {
    let el = document.head.querySelector(sel);
    if (!el) {
      el = document.createElement("meta");
      const m = sel.match(/\[(name|property)="([^"]+)"\]/);
      if (m) el.setAttribute(m[1], m[2]);
      document.head.appendChild(el);
    }
    el.setAttribute(attr, val);
  }

  /* ---------------- motion (GSAP, optional) ---------------- */
  function motion() {
    const g = window.gsap;
    if (!g || reduce) return;
    if (window.ScrollTrigger) g.registerPlugin(window.ScrollTrigger);
    const ST = window.ScrollTrigger;
    const heroImg = root.querySelector(".hero .hero-img img");
    if (heroImg) {
      g.fromTo(heroImg, { scale: 1.12 }, { scale: 1, duration: 2.4, ease: "power2.out" });
      if (ST) g.to(heroImg, { yPercent: 8, ease: "none", scrollTrigger: { trigger: ".hero", start: "top top", end: "bottom top", scrub: true } });
    }
    g.from(".hero .hero-logo", { y: 18, opacity: 0, filter: "blur(10px)", duration: 1.3, ease: "power3.out" });
    g.from(".hero h1, .hero .finance, .hero .hero-sub, .hero .ctas", { y: 28, opacity: 0, duration: .8, ease: "power3.out", stagger: .09, delay: .25 });
    if (!ST) return;
    root.querySelectorAll("[data-reveal]").forEach((sec) => {
      const parts = sec.querySelectorAll("h2, .lead, .reveal-item");
      if (!parts.length) return;
      g.fromTo(parts, { y: 16, opacity: 0 }, { y: 0, opacity: 1, duration: .45, ease: "power2.out", stagger: .05, clearProps: "transform,opacity", scrollTrigger: { trigger: sec, start: "top 96%", once: true } });
    });
    revealCards();
    root.querySelectorAll(".stat b").forEach((b) => {
      const m = b.textContent.match(/^(\$?)(\d+)/);
      if (!m) return;
      const end = +m[2], rest = b.textContent.slice(m[0].length), obj = { n: 0 };
      g.to(obj, { n: end, duration: 1.2, ease: "power2.out", scrollTrigger: { trigger: b, start: "top 88%", once: true },
        onUpdate: () => { b.textContent = m[1] + Math.round(obj.n) + rest; } });
    });
  }

  /* The inventory grid is rebuilt whenever the filter, sort or data changes.
     A gsap .from() that gets interrupted by that rebuild leaves its inline
     transform behind and the card sits permanently a few pixels low, which is
     what made the grid look ragged. fromTo with explicit ends plus clearProps
     means a card always lands exactly where the layout puts it, and each card
     is marked so a rebuild only animates the new ones. */
  function revealCards() {
    const g = window.gsap, ST = window.ScrollTrigger;
    const fresh = [...root.querySelectorAll(".grid .car:not([data-shown])")];
    if (!fresh.length) return;
    fresh.forEach((el) => el.setAttribute("data-shown", "1"));
    if (!g || reduce || !ST) return;
    ST.batch(fresh, {
      start: "top 92%", once: true,
      onEnter: (els) => {
        g.fromTo(els, { y: 36, opacity: 0 },
          { y: 0, opacity: 1, duration: .6, ease: "power3.out", stagger: .07, clearProps: "transform,opacity" });
        els.forEach((el) => {
          const st = el.querySelectorAll(".sticker");
          if (st.length) g.fromTo(st, { scale: 1.25, opacity: 0, rotate: -8 },
            { scale: 1, opacity: 1, rotate: 0, duration: .45, ease: "back.out(1.8)", stagger: .07, delay: .25, clearProps: "transform,opacity" });
        });
      }
    });
  }

  /* ---------------- home ---------------- */
  let live = [];
  const F = { max: null, body: "All", sort: "new" };

  function bodyGroup(v) {
    const b = (v.body_style || "").toLowerCase();
    if (b === "suv") return "SUVs";
    if (b === "truck") return "Trucks";
    if (b === "van" || b === "minivan") return "Vans";
    if (b) return "Cars";
    return "Other";
  }

  function drawGrid() {
    let list = live.filter((v) => (!F.max || !v.price || Number(v.price) <= F.max) && (F.body === "All" || bodyGroup(v) === F.body));
    const by = {
      new: (a, b) => (b.created_at || "").localeCompare(a.created_at || ""),
      low: (a, b) => (a.price || 1e9) - (b.price || 1e9),
      high: (a, b) => (b.price || 0) - (a.price || 0),
      miles: (a, b) => (a.mileage || 1e9) - (b.mileage || 1e9),
      year: (a, b) => (b.year || 0) - (a.year || 0)
    };
    list.sort(by[F.sort]);
    /* Whatever the chosen sort, everything for sale comes before anything
       sold, so the grid never opens on a car nobody can buy. */
    list.sort((a, b) => (a.status === "sold" ? 1 : 0) - (b.status === "sold" ? 1 : 0));
    const grid = root.querySelector("#grid");
    grid.innerHTML = list.length ? list.map(carCard).join("") :
      '<div class="empty"><h3>Nothing on the lot in that range right now.</h3><p class="muted">New cars come in every week. Call or text <a class="link" href="' + tel(S.phone) + '">' + esc(S.phone) + "</a> and tell us what you need.</p></div>";
    const c = root.querySelector("#count");
    const forSale = list.filter((v) => v.status !== "sold").length;
    const justSold = list.length - forSale;
    c.textContent = forSale + (forSale === 1 ? " car" : " cars") +
      (F.max && F.max < sliderMax ? " up to " + L.money(F.max) : " on the lot") +
      (justSold ? " \u00B7 " + justSold + " just sold" : "");
    revealCards();
  }

  let sliderMax = 0;
  async function renderHome() {
    const cover = "assets/brand/storefront.jpg?v=7";
    root.innerHTML = header() +
      '<main>' +
      '<section class="hero" aria-labelledby="hero-title">' +
      '<div class="hero-img"><img src="' + cover + '" alt="The R.A.S. Auto Sales showroom at 2225 Saw Mill Run Blvd with cars out front" width="1920" height="1036" fetchpriority="high"></div>' +
      '<div class="wrap copy">' +
      '<img class="hero-logo" src="assets/brand/ras-logo-stacked-on-dark.svg" width="380" height="236" alt="' + esc(S.name) + ': Sales and Service">' +
      '<h1 id="hero-title"><span>Quality used cars</span> <span>in Pittsburgh</span></h1>' +
      '<p class="finance">Financing available</p>' +
      "<p class=\"hero-sub\">Family-owned dealership and service shop on Saw Mill Run Blvd in Pittsburgh. We inspect our vehicles in our own service bays before they go on sale.</p>" +
      '<div class="ctas"><a class="btn btn-gold" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener">Apply for financing</a><a class="btn" href="#inventory">Browse the lot ' + I.arrow + "</a></div>" +
      "</div></section>" +

      '<section class="strip" aria-label="Why R.A.S."><ul>' +
      "<li>" + I.shield + "Family-owned and operated</li>" +
      "<li>" + I.cal + "20+ years in the car business</li>" +
      "<li>" + I.wrench + "Licensed PA inspection station</li>" +
      "<li>" + I.talk + "Hablamos español</li>" +
      "</ul></section>" +

      '<section class="wrap inv" id="inventory" aria-labelledby="inv-title" data-reveal>' +
      '<div class="inv-head"><div><h2 id="inv-title">On the lot</h2><p class="lead muted" style="margin-top:18px">Our current inventory. Set a budget to narrow it down.</p></div>' +
      '<div class="budget reveal-item"><label for="budget" class="row"><span>Show cars up to</span><output id="budget-out" for="budget">$-</output></label>' +
      '<input id="budget" type="range" min="0" max="0" step="500" aria-describedby="count">' +
      '<div class="ends"><span id="b-min"></span><span id="count" aria-live="polite"></span><span id="b-max"></span></div></div></div>' +
      '<div class="filters" role="group" aria-label="Body style" id="chips"></div>' +
      '<div class="grid" id="grid"><div class="empty">Loading the lot...</div></div>' +
      '<p class="price-note">' + esc(PRICE_NOTE) + "</p>" +
      "</section>" +

      '<section class="finance-sec" id="financing" aria-labelledby="fin-title" data-reveal><div class="wrap inner">' +
      '<div><h2 id="fin-title">Financing</h2>' +
      '<p class="lead">We work with buyers who have a Social Security number or an ITIN, across many credit situations. Provable income is required, and our team will walk you through every step, in English or Spanish.</p>' +
      "</div>" +
      '<div class="stats">' +
      '<div class="stat reveal-item"><b>$0</b><span>Cost to apply</span></div>' +
      '<div class="stat reveal-item"><b>Online</b><span>Secure lender application</span></div>' +
      '<div class="stat reveal-item"><b>SSN or ITIN</b><span>Both accepted</span></div>' +
      '<div class="stat reveal-item"><b>EN / ES</b><span>Help in English or Spanish</span></div>' +
      "</div>" +
      '<div class="fine reveal-item"><p>Financing is subject to lender approval. Rates and terms depend on credit and the vehicle you choose. Extended warranties are available when you finance.</p><a class="btn" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener">Start my application ' + I.arrow + "</a></div>" +
      "</div></section>" +

      '<section class="wrap shop" id="service" aria-labelledby="shop-title" data-reveal>' +
      '<div class="photo reveal-item"><img src="assets/inventory/car13.jpg" alt="A black Ford Expedition on the R.A.S. lot in front of the service bays" width="960" height="720" loading="lazy"></div>' +
      '<div><h2 id="shop-title">Our own shop</h2>' +
      '<p class="lead">We inspect our vehicles in our own service bays before they go on sale. Our shop is a licensed PA State Inspection and Emissions station.</p>' +
      '<div class="warranty reveal-item"><b>3 months<br>3,000 miles</b><p>Drivetrain warranty included at no extra cost on every car we sell, except as-is specials. Ask us for the full warranty terms. Extended warranties are available when you finance.</p></div>' +
      '<ul class="services reveal-item">' +
      "<li><strong>PA State Inspection and Emissions</strong><span>Licensed safety inspections and emissions testing</span></li>" +
      "<li><strong>Tires and brakes</strong><span>Tire sales, mounting, rotation and full brake service</span></li>" +
      "<li><strong>Shocks, struts and calipers</strong><span>Suspension and brake component repairs</span></li>" +
      "<li><strong>Oil changes and exhaust</strong><span>Routine maintenance. We don't do transmission work.</span></li>" +
      "</ul>" +
      '<div class="hours reveal-item"><span class="muted">Service: Mon to Fri, 9 AM to 5 PM</span><a class="link" href="' + sms(S.textPhone || S.phone, "Hi, I'd like to schedule a service appointment.") + '">Text us to book service ' + I.arrow + "</a></div>" +
      "</div></section>" +

      '<section class="wrap about" aria-labelledby="about-title" data-reveal><div class="grid2">' +
      '<div class="reveal-item"><p class="years" aria-hidden="true">20+<small>Years in the car business</small></p></div>' +
      '<div class="letter"><h2 id="about-title">A family business</h2>' +
      '<p class="reveal-item">At R.A.S. Auto Sales, our goal is simple: offer quality used vehicles at fair prices, and make the buying process clear and straightforward.</p>' +
      '<p class="reveal-item">We have spent more than 20 years in this business, selling cars and servicing them. That is why we inspect our vehicles in our own shop, and why our service team is here for maintenance and repairs after the sale.</p>' +
      '<p class="reveal-item">We are a family business, and we treat you like one of ours. Come by, ask anything, in English or in Spanish. We want you to make your decision with confidence.</p>' +
      '<p class="sign reveal-item">The R.A.S. family</p></div>' +
      "</div></section>" +

      '<section class="wrap faq" id="faq" aria-labelledby="faq-title" data-reveal>' +
      '<div><h2 id="faq-title">Good questions</h2><p class="lead muted" style="margin-top:18px">Still wondering? Call <a class="link" href="' + tel(S.phone) + '">' + esc(S.phone) + "</a> or text " + esc(S.textPhone || S.phone) + ".</p></div>" +
      '<div class="reveal-item">' +
      faq("Can I get financed with an ITIN?", "¿Financian con ITIN?", "Yes. We work with buyers who have a Social Security number or an ITIN. Provable income is required, and final approval comes from the lender.", true) +
      faq("How long does approval take?", "¿Cuánto tarda la aprobación?", "The online application is short and costs nothing. The lender makes the approval decision, and terms depend on your credit and the vehicle you choose. We will keep you updated along the way.") +
      faq("Do your cars come with a warranty?", "¿Los carros tienen garantía?", "Yes. Every car comes with a 3-Month / 3,000-Mile Drivetrain Warranty at no extra cost, except vehicles sold as-is. Ask us for the full warranty terms. Extended warranties are available when you finance.") +
      faq("What does your service shop do?", "¿Qué servicios ofrecen?", "PA State Inspection and Emissions, tires and brakes, shocks, struts and calipers, oil changes and exhaust work. We don't do transmission work. Service hours are Monday to Friday, 9 AM to 5 PM.") +
      faq("Do you speak Spanish?", "¿Hablan español?", "Sí. Our team speaks English and Spanish. Call or text us in whichever you prefer.") +
      faq("Is the car I saw still available?", "¿Todavía está disponible?", "Our inventory changes every week, and all vehicles are subject to prior sale. Recently sold cars stay up for a short time marked SOLD. Please call or text us to confirm before you drive over.") +
      "</div></section>" +

      '<section class="wrap visit" id="visit" aria-labelledby="visit-title" data-reveal>' +
      '<h2 id="visit-title">Come see us on Saw Mill Run</h2>' +
      '<div class="cards">' +
      '<div class="where reveal-item"><div class="photo"><img src="assets/brand/storefront-visit.jpg?v=7" alt="R.A.S. Auto Sales sign and showroom entrance at 2225 Saw Mill Run Blvd" width="1600" height="1200" loading="lazy"></div>' +
      '<div class="info"><div><h3>Address</h3><p>' + esc(S.street + "\n" + S.city + ", " + S.state + " " + S.zip) + "</p></div>" +
      "<div><h3>Call or text</h3><p>" + esc(S.phone) + (S.textPhone ? "\nText " + esc(S.textPhone) : "") + "</p></div>" +
      "<div><h3>Sales hours</h3><p>" + esc(S.salesHours || "Call or text for today's hours") + "</p></div>" +
      "<div><h3>Service hours</h3><p>" + esc(S.serviceHours) + "</p></div>" +
      '<div class="acts"><a class="btn btn-sm" href="' + mapUrl() + '" target="_blank" rel="noopener">Get directions</a><a class="btn btn-sm" href="' + tel(S.phone) + '">' + I.phone + "Call</a>" +
      (S.textPhone ? '<a class="btn btn-sm" href="' + sms(S.textPhone) + '">' + I.sms + "Text us</a>" : "") + "</div></div></div>" +
      '<div class="coupon reveal-item"><h3>Book a test drive</h3><p>Agenda tu prueba de manejo. Pick a car and a day, and we will have it ready.</p>' +
      '<form id="td-form" novalidate>' +
      '<div class="two"><div><label for="td-name">Your name</label><input id="td-name" autocomplete="name" required></div>' +
      '<div><label for="td-phone">Phone</label><input id="td-phone" type="tel" autocomplete="tel" inputmode="tel" required></div></div>' +
      '<div><label for="td-car">Car</label><select id="td-car"><option value="">Not sure yet, help me choose</option></select></div>' +
      '<div><label for="td-day">When</label><select id="td-day"><option>Today</option><option>Tomorrow</option><option>This weekend</option><option>Next week</option></select></div>' +
      '<div class="perf" aria-hidden="true"></div>' +
      '<button type="submit">Send as a text</button><p class="hint" id="td-hint">Opens your messaging app with the text ready to send. By texting us, you agree we may reply by text or call about your request.</p>' +
      "</form></div>" +
      "</div></section>" +
      "</main>" + footer();

    bindHeader();
    try { live = (await store.listVehicles(false)).filter((v) => v.status !== "sold" || soldRecently(v)); }
    catch (e) { root.querySelector("#grid").innerHTML = '<div class="empty">Inventory is not available right now. Call ' + esc(S.phone) + ".</div>"; live = []; }

    /* budget slider */
    const prices = live.map((v) => Number(v.price) || 0).filter(Boolean);
    const lo = prices.length ? Math.floor(Math.min(...prices) / 1000) * 1000 : 0;
    sliderMax = prices.length ? Math.ceil(Math.max(...prices) / 1000) * 1000 : 30000;
    const r = root.querySelector("#budget");
    r.min = Math.max(lo, 3000); r.max = sliderMax; r.value = sliderMax; F.max = sliderMax;
    root.querySelector("#b-min").textContent = L.money(r.min);
    root.querySelector("#b-max").textContent = L.money(sliderMax);
    const out = root.querySelector("#budget-out");
    const onBudget = () => { F.max = +r.value; out.textContent = L.money(F.max); drawGrid(); };
    r.addEventListener("input", onBudget);
    out.textContent = L.money(F.max);

    /* chips */
    const groups = ["All", "SUVs", "Trucks", "Cars", "Vans"].filter((gname) => gname === "All" || live.some((v) => bodyGroup(v) === gname));
    const chipBox = root.querySelector("#chips");
    chipBox.innerHTML = groups.map((gname) => '<button class="chip" type="button" aria-pressed="' + (gname === F.body) + '" data-g="' + gname + '">' + gname +
      '<span class="n">' + (gname === "All" ? live.length : live.filter((v) => bodyGroup(v) === gname).length) + "</span></button>").join("") +
      '<label class="sr-only" for="sort">Sort by</label><select id="sort"><option value="new">Newest arrivals</option><option value="low">Price: low to high</option><option value="high">Price: high to low</option><option value="miles">Lowest miles</option><option value="year">Newest year</option></select>';
    chipBox.addEventListener("click", (e) => {
      const b = e.target.closest(".chip"); if (!b) return;
      F.body = b.dataset.g;
      chipBox.querySelectorAll(".chip").forEach((c) => c.setAttribute("aria-pressed", c === b ? "true" : "false"));
      drawGrid();
    });
    chipBox.querySelector("#sort").addEventListener("change", (e) => { F.sort = e.target.value; drawGrid(); });
    drawGrid();

    /* test drive coupon */
    const sel = root.querySelector("#td-car");
    sel.insertAdjacentHTML("beforeend", live.slice().sort((a, b) => (b.year || 0) - (a.year || 0)).map((v) => '<option value="' + esc(L.name(v, false) + (v.stock ? " (stock #" + v.stock + ")" : "")) + '">' + esc(L.name(v, false)) + " · " + L.money(v.price) + "</option>").join(""));
    root.querySelector("#td-form").addEventListener("submit", (e) => {
      e.preventDefault();
      const name = root.querySelector("#td-name"), ph = root.querySelector("#td-phone"), hint = root.querySelector("#td-hint");
      if (!name.value.trim() || digits(ph.value).length < 10) {
        hint.textContent = "Add your name and a 10-digit phone number so we can confirm.";
        (name.value.trim() ? ph : name).focus(); return;
      }
      const msg = "Hi R.A.S.! I'm " + name.value.trim() + " (" + ph.value.trim() + "). I'd like to test drive " + (sel.value || "a car, can you help me choose") + ", " + root.querySelector("#td-day").value.toLowerCase() + ".";
      const num = S.textPhone || S.phone;
      ev("test_drive", { car: sel.value || "undecided" });
      const url = sms(num, msg);
      hint.innerHTML = 'Opening your messages app. If nothing opens, text ' + esc(num) + ' or call ' + esc(S.phone) + ".";
      window.location.href = url;
    });

    setJsonLd("ld-list", {
      "@context": "https://schema.org", "@type": "ItemList", name: "Used cars for sale at " + S.name,
      itemListElement: live.slice(0, 60).map((v, i) => ({ "@type": "ListItem", position: i + 1, url: carUrl(v, true), name: L.name(v, true) }))
    });
    motion();
  }

  function faq(q, es, a, open) {
    return '<details' + (open ? " open" : "") + "><summary>" + esc(q) + "<small>" + esc(es) + '</small></summary><div class="ans"><p>' + esc(a) + "</p></div></details>";
  }

  /* ---------------- vehicle page ---------------- */
  async function renderVehicle() {
    /* A pre-rendered page names its car; the hash page reads it from the URL. */
    const id = window.RAS_VEHICLE_ID || (location.hash.match(/^#v-(.+)$/) || [])[1];
    /* On a pre-rendered page the car is already on screen: leave it there while
       we fetch, so a slow or sleeping database never blanks out a real listing. */
    const prerendered = !!window.RAS_VEHICLE_ID && !!document.querySelector(".vd .vd-info");
    if (!prerendered) {
      root.innerHTML = header() + '<main class="wrap vd"><div class="empty">Loading...</div></main>' + footer();
      bindHeader();
    }
    const v = id ? await store.getVehicle(decodeURIComponent(id)).catch(() => null) : null;
    if (prerendered && !v) return;        // keep what the build published
    if (!v || v.status === "draft") {
      root.innerHTML = header() + '<main class="wrap vd"><nav class="crumbs"><a href="index.html#inventory">Inventory</a></nav><div class="empty"><h1 style="font-size:40px">This car is no longer on the lot</h1><p class="muted">It may have just sold. <a class="link" href="index.html#inventory">See what we have now</a></p></div></main>' + footer();
      bindHeader(); return;
    }
    const name = L.name(v, true), short = titleOf(v);
    const sold = v.status === "sold";
    const photos = (v.photos || []).filter((p) => p.url);
    const imgs = photos.length ? photos.map((p) => p.url) : [ui.PLACEHOLDER];
    const feats = L.lines(v.features);
    /* The category headers stay in the stored text so the admin can keep using
       them, but this layout prints one flat build-sheet column set. */
    const featFlat = groupFeatures(feats).reduce((all, g) => all.concat(g.items), []);
    const specs = [["Mileage", v.mileage ? L.miles(v.mileage) + " miles" : ""], ["Trim", v.trim], ["Drivetrain", v.drivetrain], ["Engine", v.engine],
      ["Transmission", v.transmission], ["Body style", v.body_style], ["Fuel", v.fuel], ["Exterior", v.ext_color], ["Interior", v.int_color],
      ["Title", v.title_status], ["Stock #", v.stock], ["VIN", v.vin]].filter(([, x]) => x);
    const msg = "Hi, I'm interested in the " + name + (v.stock ? " (stock #" + v.stock + ")" : "") + " listed at " + L.money(v.price) + ". Is it still available?";
    const all = await store.listVehicles(false).catch(() => []);
    const similar = all.filter((x) => x.id !== v.id && x.status !== "sold" && x.body_style === v.body_style).slice(0, 4);

    const cfx = carfaxUrl(v);
    const cfxFacts = cfxRows(v);
    const tdMsg = "Hi, I'd like to set up a test drive for the " + name + (v.stock ? " (stock #" + v.stock + ")" : "") + ". When are you free?";
    const mpg = v.mpg_city && v.mpg_hwy ? v.mpg_city + " CITY / " + v.mpg_hwy + " HWY" : "";
    const body = [v.body_style, v.seats ? v.seats + " SEATS" : ""].filter(Boolean).join(", ");
    /* icon, label, value. Values read in caps the way a build sheet prints
       them; the VIN keeps its own case because it is a serial, not a word. */
    const spec = [
      [SPEC.gauge, "Mileage", v.mileage ? L.miles(v.mileage) + " mi" : ""],
      [SPEC.vin, "VIN", v.vin, true],
      [SPEC.badge, "Trim", v.trim],
      [SPEC.engine, "Engine", v.engine],
      [SPEC.gearbox, "Transmission", v.transmission],
      [SPEC.drive, "Drivetrain", v.drivetrain],
      [SPEC.epa, "EPA economy", mpg],
      [SPEC.fuel, "Fuel type", v.fuel],
      [SPEC.paint, "Exterior color", v.ext_color],
      [SPEC.seat, "Interior color", v.int_color],
      [SPEC.doors, "Body", body],
      [SPEC.title, "Title", v.title_status]
    ].filter((r) => r[2]);
    const trust = v.as_is
      ? [[I.doc, "Sold as-is, cash only"], [I.dollar, "Financing on our other cars, SSN or ITIN"], [I.wrench, "PA State Inspection station"], [I.talk, "Hablamos español"]]
      : [[I.shield, "3-Month / 3,000-Mile Drivetrain Warranty"], [I.dollar, "Financing with a SSN or an ITIN"], [I.wrench, "PA State Inspection station"], [I.talk, "Hablamos español"]];

    root.innerHTML = header() +
      '<main class="wrap vd">' +
      '<nav class="crumbs" aria-label="Breadcrumb"><a href="index.html#inventory">Inventory</a><span aria-hidden="true">/</span>' +
        (v.make ? '<span>' + esc(v.make) + "</span><span aria-hidden=\"true\">/</span>" : "") +
        "<span>" + esc(short) + "</span></nav>" +
      '<div class="top2"><div class="gallery"><div class="main"><img id="gmain" src="' + esc(imgs[0]) + '" alt="' + esc(name) + '" width="960" height="720">' + stickers(v, true) +
      (imgs.length > 1 ? '<button class="nav prev" data-step="-1" aria-label="Previous photo">' + I.left + '</button><button class="nav next" data-step="1" aria-label="Next photo">' + I.right + '</button>' : "") +
      '<span class="count" id="gcount">1 / ' + imgs.length + "</span>" +
      '<button class="expand" id="gzoom" aria-label="View photos full screen">' + I.expand + "</button>" +
      "</div>" + (imgs.length > 1 ? '<div class="thumbs">' + imgs.map((u, i) => '<button data-i="' + i + '" aria-current="' + (i === 0) + '" aria-label="Photo ' + (i + 1) + '"><img src="' + esc(u) + '" alt="" loading="lazy"></button>').join("") + "</div>" : "") + "</div>" +
      '<aside class="vd-info">' +
      "<h1>" + esc(short) + "</h1>" +
      '<p class="sub">' + esc([v.trim, driveLabel(v), v.mileage ? L.miles(v.mileage) + " miles" : ""].filter(Boolean).join(" · ")) + "</p>" +
      '<p class="price" style="margin:0">' + (sold ? "Sold" : v.price ? L.money(v.price) + "<small>plus tax, title, registration and $" + DOC_FEE + " doc fee</small>" : "Call for price") + "</p>" +
      (sold ? '<p>This one found a new home. <a class="link" href="index.html#inventory">See what is on the lot now</a></p>' :
      '<div class="acts">' +
      (v.as_is ? "" : '<a class="btn btn-gold" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener" data-ev="apply_financing">Apply for financing</a>') +
      '<div class="two"><a class="btn btn-sm" href="' + tel(S.phone) + '">' + I.phone + "Call</a>" +
      '<a class="btn btn-sm" href="' + sms(S.textPhone || S.phone, msg) + '">' + I.sms + "Text</a></div>" +
      '<div class="two"><a class="btn btn-sm" href="' + sms(S.textPhone || S.phone, tdMsg) + '" data-ev="test_drive">' + I.cal + "Test drive</a>" +
      '<button type="button" class="btn btn-sm" id="share-btn">' + I.share + "Share</button></div>" +
      '<p class="note">Call or text us at ' + esc(S.textPhone || S.phone) + ". Hablamos español.</p></div>") +
      cfxCard(v, cfx, cfxFacts) +
      '<ul class="trust">' + trust.map(([ic, t]) => "<li>" + ic + "<span>" + esc(t) + "</span></li>").join("") + "</ul>" +
      "</aside></div>" +
      (spec.length ? '<section class="sec" data-reveal aria-labelledby="specs-title"><h2 id="specs-title">The details</h2><div class="specrows">' +
        spec.map(([ic, k, x, keepCase]) => '<div class="specrow">' + ic +
          '<div><span>' + esc(k) + '</span><b' + (keepCase ? ' class="nocaps"' : "") + ">" + esc(x) + "</b></div></div>").join("") +
        "</div></section>" : "") +
      (featFlat.length ? '<section class="sec" data-reveal aria-labelledby="feat-title"><h2 id="feat-title">Equipment</h2>' +
        '<ul class="eqlist">' + featFlat.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul></section>" : "") +
      (v.description ? '<section class="sec" data-reveal><h2>About this car</h2><p class="lead">' + esc(v.description) + "</p></section>" : "") +
      (!v.as_is ? '<section class="sec" data-reveal aria-labelledby="why-title"><h2 id="why-title">Why buy from us</h2><p class="lead">' + esc(S.whyBuy) + "</p></section>" : "") +
      (similar.length ? '<section class="sec" data-reveal aria-labelledby="sim-title"><h2 id="sim-title">More ' + esc((v.body_style || "cars").toLowerCase() + (/s$/.test(v.body_style || "") ? "" : "s")) + ' on the lot</h2><div class="grid">' + similar.map(carCard).join("") + "</div></section>" : "") +
      "</main>" +
      (sold ? "" : '<div class="mobar"><a href="' + tel(S.phone) + '">' + I.phone + "Call</a>" +
        '<a href="' + sms(S.textPhone || S.phone, msg) + '">' + I.sms + "Text</a>" +
        (v.as_is ? "" : '<a class="go" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener" data-ev="apply_financing">Apply</a>') + "</div>") +
      '<div class="lightbox" id="lightbox" hidden><button class="lb-close" aria-label="Close">' + I.close + "</button>" +
      '<button class="lb-nav prev" data-step="-1" aria-label="Previous photo">' + I.left + '</button>' +
      '<img id="lbimg" alt="" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw=="><button class="lb-nav next" data-step="1" aria-label="Next photo">' + I.right + "</button>" +
      '<span class="lb-count" id="lbcount"></span></div>' + footer();
    bindHeader();

    let cur = 0;
    const show = (i) => {
      cur = (i + imgs.length) % imgs.length;
      root.querySelector("#gmain").src = imgs[cur];
      const c = root.querySelector("#gcount"); if (c) c.textContent = cur + 1 + " / " + imgs.length;
      root.querySelectorAll(".thumbs button").forEach((b, j) => b.setAttribute("aria-current", j === cur ? "true" : "false"));
    };
    root.querySelectorAll("[data-step]").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); show(cur + +b.dataset.step); }));
    root.querySelectorAll(".thumbs [data-i]").forEach((b) => b.addEventListener("click", () => show(+b.dataset.i)));

    /* Full-screen photos. Buyers judge a used car on the pictures, so let them
       fill the screen rather than squint at a column. */
    const lb = root.querySelector("#lightbox"), lbImg = root.querySelector("#lbimg"), lbCount = root.querySelector("#lbcount");
    const paintLb = () => { if (!lb) return; lbImg.src = imgs[cur]; lbImg.alt = name + ", photo " + (cur + 1); lbCount.textContent = cur + 1 + " / " + imgs.length; };
    const openLb = () => { if (!lb) return; paintLb(); lb.hidden = false; document.body.style.overflow = "hidden"; lb.querySelector(".lb-close").focus(); };
    const closeLb = () => { if (!lb) return; lb.hidden = true; document.body.style.overflow = ""; };
    const zoom = root.querySelector("#gzoom"); if (zoom) zoom.addEventListener("click", openLb);
    const gmain = root.querySelector("#gmain"); if (gmain) { gmain.style.cursor = "zoom-in"; gmain.addEventListener("click", openLb); }
    if (lb) {
      lb.querySelector(".lb-close").addEventListener("click", closeLb);
      lb.addEventListener("click", (e) => { if (e.target === lb) closeLb(); });
      lb.querySelectorAll(".lb-nav").forEach((b) => b.addEventListener("click", (e) => { e.stopPropagation(); show(cur + +b.dataset.step); paintLb(); }));
    }
    document.addEventListener("keydown", (e) => {
      if (lb && !lb.hidden) {
        if (e.key === "Escape") closeLb();
        if (e.key === "ArrowLeft") { show(cur - 1); paintLb(); }
        if (e.key === "ArrowRight") { show(cur + 1); paintLb(); }
        return;
      }
      if (e.target && /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
      if (e.key === "ArrowLeft") show(cur - 1);
      if (e.key === "ArrowRight") show(cur + 1);
    });

    /* Share: the phone's own share sheet where it exists, clipboard otherwise. */
    const sh = root.querySelector("#share-btn");
    if (sh) sh.addEventListener("click", async () => {
      const url = location.href, title = name + " \u2014 " + S.name;
      try {
        if (navigator.share) { await navigator.share({ title, text: title, url }); return; }
        await navigator.clipboard.writeText(url);
        const was = sh.innerHTML; sh.innerHTML = I.check + "Link copied";
        setTimeout(() => { sh.innerHTML = was; }, 1800);
      } catch (err) { /* the person cancelled the share sheet */ }
    });

    root.querySelectorAll("[data-ev]").forEach((el) => el.addEventListener("click", () => ev(el.dataset.ev, { car: name, stock: v.stock || "" })));

    /* SEO */
    const title = (sold ? "SOLD: " : "Used ") + name + " for Sale in " + S.city + ", " + S.state + " | " + S.name;
    const desc = name + (v.mileage ? ", " + L.miles(v.mileage) + " miles" : "") + (v.price ? ", " + L.money(v.price) : "") + ". " +
      (v.as_is ? "Sold as-is." : "Financing with SSN or ITIN. 3-Month / 3,000-Mile Drivetrain Warranty, extended warranties available when you finance.") + " " + S.name + ", " + S.city + ". Hablamos español.";
    document.title = title;
    setMeta('meta[name="description"]', "content", desc);
    setMeta('meta[property="og:title"]', "content", title);
    setMeta('meta[property="og:description"]', "content", desc);
    const abs = (u) => /^https?:/.test(u) ? u : S.siteUrl.replace(/\/$/, "") + "/" + u.replace(/^\//, "");
    if (photos[0] && !/^data:/.test(photos[0].url)) setMeta('meta[property="og:image"]', "content", abs(photos[0].url));
    setJsonLd("ld-car", {
      "@context": "https://schema.org", "@type": "Car", name,
      vehicleIdentificationNumber: v.vin || undefined,
      brand: { "@type": "Brand", name: v.make }, model: v.model, vehicleModelDate: String(v.year || ""),
      vehicleConfiguration: v.trim || undefined, bodyType: v.body_style || undefined, color: v.ext_color || undefined,
      driveWheelConfiguration: v.drivetrain || undefined, vehicleTransmission: v.transmission || undefined,
      vehicleEngine: v.engine ? { "@type": "EngineSpecification", name: v.engine } : undefined, fuelType: v.fuel || undefined,
      itemCondition: "https://schema.org/UsedCondition",
      mileageFromOdometer: v.mileage ? { "@type": "QuantitativeValue", value: Number(v.mileage), unitCode: "SMI" } : undefined,
      image: photos.filter((p) => !/^data:/.test(p.url)).map((p) => abs(p.url)), description: desc,
      offers: { "@type": "Offer", price: v.price ? Number(v.price) : undefined, priceCurrency: "USD",
        availability: sold ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
        seller: { "@type": "AutoDealer", name: S.name, telephone: S.phone } }
    });
    ev("view_vehicle", { item_name: name, value: v.price ? Number(v.price) : undefined, currency: "USD" });
    if (window.gsap && !reduce) {
      window.gsap.from(".vd-info > *", { y: 20, opacity: 0, duration: .6, stagger: .06, ease: "power3.out" });
      window.gsap.from(".gallery .sticker", { scale: 1.25, opacity: 0, rotate: -8, duration: .45, ease: "back.out(1.8)", stagger: .08, delay: .2 });
    }
    motion();   /* section reveals and the similar-cars grid */
  }

  (async function init() {
    try { S = await store.getSettings(); } catch (e) { S = { ...window.SITE_CONFIG.dealer }; }
    if (window.RAS.tracking) window.RAS.tracking.start(S);
    if (page === "vehicle") { await renderVehicle(); window.addEventListener("hashchange", () => { renderVehicle(); window.scrollTo(0, 0); }); }
    else await renderHome();
    if (location.hash && page === "home") { const t = document.querySelector(location.hash); if (t) t.scrollIntoView(); }
  })();
})();
