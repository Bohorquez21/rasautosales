/* RAS Auto Sales admin: add, edit and sell vehicles. */
(function () {
  const { store, vin: VIN, listing: L, ui } = window.RAS;
  const { esc, toast, modal, confirmBox, copyText, PLACEHOLDER, compressImage, statusBadge, ICON } = ui;
  const app = document.getElementById("app");

  const S = {
    user: null, settings: null, vehicles: [],
    filter: "available", q: "",
    ed: null, dirty: false, decodedVin: "", decodeNote: null, decoding: false, filled: {}
  };

  const BODY_STYLES = ["Sedan", "SUV", "Truck", "Coupe", "Hatchback", "Minivan", "Van", "Wagon", "Convertible", "Motorcycle", "ATV"];
  const TITLE_STATUS = ["Clean", "Rebuilt", "Reconstructed", "Salvage"];

  function blankVehicle() {
    return {
      id: null, stock: "", vin: "", year: "", make: "", model: "", trim: "", body_style: "", engine: "",
      transmission: "", drivetrain: "", fuel: "Gasoline", ext_color: "", int_color: "", mileage: "", price: "",
      mpg_city: "", mpg_hwy: "", seats: "", cfx_owners: "", cfx_accidents: "", cfx_accident_count: "", cfx_service: "", cfx_use: "", cfx_checked: "",
      title_status: "Clean", as_is: false, descriptors: ["", "", ""], badges: [], features: "", description: "",
      photos: [], status: "available"
    };
  }

  /* ---------------- routing ---------------- */
  function go(hash) { if (location.hash !== "#" + hash) location.hash = hash; else route(); }
  window.addEventListener("hashchange", () => route());
  window.addEventListener("beforeunload", (e) => { if (S.dirty) { e.preventDefault(); e.returnValue = ""; } });

  async function route() {
    if (!S.user) return renderLogin();
    const h = location.hash.replace(/^#/, "");
    if (h === "settings") return renderSettings();
    if (h === "add") { openEditor(null); return; }
    if (h.startsWith("edit-")) { openEditor(h.slice(5)); return; }
    renderList();
  }

  /* ---------------- shell ---------------- */
  function shell(active, inner) {
    const demo = store.isDemo
      ? '<div class="demo-bar"><strong>Demo mode.</strong> Changes are saved only in this browser. <button data-act="reset-demo">Reset demo data</button></div>'
      : "";
    return (
      '<header class="admin-top"><div class="wrap">' +
      '<a class="brand" href="#inventory"><img class="brand-logo" src="assets/brand/ras-icon-180.png" alt="" width="40" height="40"><span class="brand-name">' + esc(S.settings.name) + "<small>Admin</small></span></a>" +
      '<nav class="admin-nav">' +
      '<button data-go="inventory" class="' + (active === "inventory" ? "on" : "") + '">Inventory</button>' +
      '<button data-go="settings" class="' + (active === "settings" ? "on" : "") + '">Settings</button>' +
      '<a href="index.html" target="_blank" rel="noopener" class="hide-sm">View site</a>' +
      '<button data-act="logout" class="hide-sm">Sign out</button>' +
      "</nav></div></header>" + demo +
      '<main class="admin-main">' + inner + "</main>"
    );
  }

  document.addEventListener("click", async (e) => {
    const g = e.target.closest("[data-go]");
    if (g) { e.preventDefault(); if (await leaveOk()) { S.dirty = false; go(g.dataset.go); } return; }
    const a = e.target.closest("[data-act]");
    if (!a) return;
    const act = a.dataset.act;
    if (act === "logout") { if (!(await leaveOk())) return; await store.signOut(); S.user = null; S.dirty = false; renderLogin(); }
    if (act === "reset-demo") {
      if (await confirmBox("Reset demo data?", "This puts the three sample cars back and removes anything you added in this browser.", "Reset", true)) {
        await store.resetDemo(); S.settings = await store.getSettings(); S.dirty = false; toast("Demo data reset"); go("inventory");
      }
    }
  });

  async function leaveOk() {
    if (!S.dirty) return true;
    return await confirmBox("Leave without saving?", "You have changes on this vehicle that are not saved yet.", "Leave", true);
  }

  /* ---------------- login ---------------- */
  function renderLogin() {
    app.innerHTML =
      '<div class="login-wrap"><div class="login">' +
      '<img class="login-logo" src="assets/brand/ras-logo-badge-400.png" alt="R.A.S. Auto Sales" width="132" height="132">' +
      "<h1>Sign in</h1><p>" + (store.isDemo ? "Demo mode: enter any email and password to look around." : "Staff only. Use the email and password you were given.") + "</p>" +
      '<form id="login-form">' +
      '<div class="field"><label for="em">Email</label><input id="em" type="email" autocomplete="username" required></div>' +
      '<div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="current-password" ' + (store.isDemo ? "" : "required") + "></div>" +
      '<div id="login-err"></div>' +
      '<button class="btn btn-primary btn-block" type="submit">Sign in</button>' +
      "</form></div></div>";
    const f = document.getElementById("login-form");
    if (store.isDemo) { f.em.value = "demo@rasauto51.com"; }
    f.addEventListener("submit", async (e) => {
      e.preventDefault();
      const btn = f.querySelector("button"); btn.disabled = true; btn.textContent = "Signing in...";
      try {
        S.user = await store.signIn(f.em.value.trim(), f.pw.value);
        if (!location.hash || location.hash === "#") location.hash = "inventory";
        route();
      } catch (err) {
        document.getElementById("login-err").innerHTML = '<div class="note note-err">' + esc(err.message || "Sign in failed") + "</div>";
        btn.disabled = false; btn.textContent = "Sign in";
      }
    });
  }

  /* ---------------- inventory list ---------------- */
  async function renderList() {
    S.dirty = false;
    app.innerHTML = shell("inventory", '<div class="empty">Loading inventory...</div>');
    if (!S.cleaned && !store.isDemo) {
      S.cleaned = true;
      store.cleanupSoldPhotos(30).then((n) => { if (n) toast("Cleaned up " + n + " old photos from sold cars"); }).catch(() => {});
    }
    try { S.vehicles = await store.listVehicles(true); }
    catch (e) { app.innerHTML = shell("inventory", '<div class="note note-err">Could not load inventory: ' + esc(e.message) + "</div>"); return; }
    drawList();
  }

  function drawList() {
    const counts = { available: 0, pending: 0, sold: 0, draft: 0, all: S.vehicles.length };
    S.vehicles.forEach((v) => { counts[v.status] = (counts[v.status] || 0) + 1; });
    const chip = (k, label) => '<button class="chip ' + (S.filter === k ? "on" : "") + '" data-filter="' + k + '">' + label + '<span class="n">' + (counts[k] || 0) + "</span></button>";

    const q = S.q.toLowerCase();
    const list = S.vehicles.filter((v) => (S.filter === "all" || v.status === S.filter) &&
      (!q || [v.year, v.make, v.model, v.trim, v.stock, v.vin, v.ext_color].join(" ").toLowerCase().includes(q)));

    const rows = list.map((v) => {
      const img = (v.photos && v.photos[0] && (v.photos[0].thumb || v.photos[0].url)) || PLACEHOLDER;
      const acts = [];
      acts.push('<button class="btn btn-sm" data-edit="' + v.id + '">Edit</button>');
      if (v.status !== "sold" && v.status !== "draft") acts.push('<button class="btn btn-sm" data-fb="' + v.id + '">FB text</button>');
      if (v.status === "available") acts.push('<button class="btn btn-sm" data-status="pending" data-id="' + v.id + '">Pending</button>');
      if (v.status === "pending") acts.push('<button class="btn btn-sm" data-status="available" data-id="' + v.id + '">Available</button>');
      if (v.status === "available" || v.status === "pending") acts.push('<button class="btn btn-sm btn-dark" data-status="sold" data-id="' + v.id + '">Mark sold</button>');
      if (v.status === "sold") acts.push('<button class="btn btn-sm" data-status="available" data-id="' + v.id + '">Relist</button>');
      if (v.status === "draft") acts.push('<button class="btn btn-sm btn-primary" data-status="available" data-id="' + v.id + '">Publish</button>');
      return (
        '<article class="vrow ' + (v.status === "sold" ? "is-sold" : "") + '">' +
        '<img class="thumb" src="' + esc(img) + '" alt="" loading="lazy">' +
        "<div><h3>" + esc(L.name(v, true) || "Untitled vehicle") + "</h3>" +
        '<div class="meta"><span class="price">' + (v.price ? L.money(v.price) : "No price") + "</span>" + statusBadge(v) +
        (v.as_is ? '<span class="badge b-asis">As-is</span>' : "") +
        (v.badges || []).slice(0, 3).map((b) => '<span class="pc-sticker sm">' + esc(b) + "</span>").join("") +
        (v.mileage ? "<span>" + L.miles(v.mileage) + " mi</span>" : "") +
        (v.stock ? "<span>Stock #" + esc(v.stock) + "</span>" : "") +
        "<span>" + (v.photos ? v.photos.length : 0) + " photos</span></div></div>" +
        '<div class="actions">' + acts.join("") + "</div></article>"
      );
    }).join("");

    const inner =
      '<div class="page-head"><div><h1>Inventory</h1><p>' + counts.available + " for sale, " + counts.pending + " pending, " + counts.sold + " sold</p></div>" +
      '<button class="btn btn-primary" data-go="add">' + ICON.plus + "Add vehicle</button></div>" +
      '<div class="toolbar"><div class="search">' + ICON.search + '<input class="input" id="q" type="search" placeholder="Search year, make, model, stock # or VIN" value="' + esc(S.q) + '"></div></div>' +
      '<div class="toolbar"><div class="chips">' + chip("available", "For sale") + chip("pending", "Pending") + chip("sold", "Sold") + chip("draft", "Drafts") + chip("all", "All") + "</div></div>" +
      '<div class="vlist">' + (rows || '<div class="empty">No vehicles here yet.' + (S.filter === "available" ? ' Tap <strong>Add vehicle</strong> to list your first one.' : "") + "</div>") + "</div>" +
      '<button class="btn btn-primary fab" data-go="add">' + ICON.plus + "Add vehicle</button>";
    app.innerHTML = shell("inventory", inner);

    const qi = document.getElementById("q");
    qi.addEventListener("input", () => { S.q = qi.value; const pos = qi.selectionStart; drawList(); const n = document.getElementById("q"); n.focus(); n.setSelectionRange(pos, pos); });
    app.querySelectorAll("[data-filter]").forEach((b) => b.addEventListener("click", () => { S.filter = b.dataset.filter; drawList(); }));
    app.querySelectorAll("[data-edit]").forEach((b) => b.addEventListener("click", () => go("edit-" + b.dataset.edit)));
    app.querySelectorAll("[data-fb]").forEach((b) => b.addEventListener("click", () => {
      const v = S.vehicles.find((x) => x.id === b.dataset.fb); if (v) showListing(v, false);
    }));
    app.querySelectorAll("[data-status]").forEach((b) => b.addEventListener("click", () => changeStatus(b.dataset.id, b.dataset.status)));
  }

  async function changeStatus(id, status) {
    const v = S.vehicles.find((x) => x.id === id);
    if (!v) return;
    const name = L.name(v, false);
    if (status === "sold") {
      const ok = await confirmBox("Mark as sold?", name + " will come off the website right away. You can relist it later.", "Mark sold", true);
      if (!ok) return;
    }
    if (status === "available" && v.status === "draft") {
      const probs = problems(v, true);
      if (probs.length) { modal({ title: "Can't publish yet", text: probs.join(" ") }); return; }
    }
    try {
      await store.saveVehicle({ ...v, status });
      toast({ sold: "Marked sold. It's off the site.", pending: "Marked sale pending", available: v.status === "draft" ? "Published" : "Back on the site" }[status]);
      renderList();
    } catch (e) { modal({ title: "Could not save", text: e.message }); }
  }

  /* ---------------- listing text modal ---------------- */
  function showListing(v, justPublished) {
    const text = L.facebook(v, S.settings);
    const ta = document.createElement("textarea");
    ta.className = "listing-text"; ta.value = text; ta.readOnly = false; ta.spellcheck = false;
    return modal({
      title: justPublished ? "Published! Here's your Facebook listing" : "Facebook Marketplace text",
      text: "Copy and paste this into Marketplace or your groups. No VIN, no emojis, no em dashes.",
      body: ta,
      buttons: [
        { label: "Close", value: true },
        { label: "Copy text", cls: "btn-primary", onClick: async (btn) => {
            const ok = await copyText(ta.value, ta);
            btn.textContent = ok ? "Copied!" : "Select all and copy";
            if (!ok) { ta.focus(); ta.select(); }
            setTimeout(() => (btn.textContent = "Copy text"), 1800);
            return false;
          } }
      ]
    });
  }

  /* ---------------- editor ---------------- */
  async function openEditor(id) {
    S.decodeNote = null; S.filled = {}; S.dirty = false;
    if (id) {
      app.innerHTML = shell("inventory", '<div class="empty">Loading vehicle...</div>');
      const v = await store.getVehicle(id).catch(() => null);
      if (!v) { app.innerHTML = shell("inventory", '<div class="empty">That vehicle was not found. <a href="#inventory">Back to inventory</a></div>'); return; }
      S.ed = { ...blankVehicle(), ...v, descriptors: [...(v.descriptors || []), "", "", ""].slice(0, 3), badges: [...(v.badges || [])], photos: [...(v.photos || [])] };
      S.decodedVin = VIN.clean(v.vin);
    } else {
      S.ed = blankVehicle();
      S.decodedVin = "";
    }
    drawEditor();
  }

  function fld(key, label, opts) {
    opts = opts || {};
    const val = S.ed[key] == null ? "" : S.ed[key];
    const filled = S.filled[key] ? " filled" : "";
    const id = "f-" + key;
    let input;
    if (opts.options) {
      input = '<select id="' + id + '" data-f="' + key + '">' +
        opts.options.map((o) => '<option value="' + esc(o) + '"' + (String(o) === String(val) ? " selected" : "") + ">" + esc(o || "Select...") + "</option>").join("") +
        (val && !opts.options.includes(val) ? '<option selected value="' + esc(val) + '">' + esc(val) + "</option>" : "") + "</select>";
    } else if (opts.textarea) {
      input = '<textarea id="' + id + '" data-f="' + key + '" placeholder="' + esc(opts.ph || "") + '">' + esc(val) + "</textarea>";
    } else {
      input = '<input id="' + id + '" data-f="' + key + '"' + (opts.date ? ' type="date"' : "") +
        ' value="' + esc(val) + '" placeholder="' + esc(opts.ph || "") + '"' +
        (opts.numeric ? ' inputmode="numeric"' : "") + (opts.list ? ' list="' + opts.list + '"' : "") + ' autocomplete="off">';
    }
    return '<div class="field' + filled + '"><label for="' + id + '">' + esc(label) + "</label>" + input + (opts.hint ? '<span class="hint">' + esc(opts.hint) + "</span>" : "") + "</div>";
  }

  function drawEditor() {
    const v = S.ed;
    const isNew = !v.id;
    const note = S.decodeNote ? '<div class="note note-' + S.decodeNote.kind + '">' + esc(S.decodeNote.text) + "</div>" : "";

    const inner =
      '<div class="page-head"><div><h1>' + (isNew ? "Add a vehicle" : esc(L.name(v, false) || "Edit vehicle")) + "</h1>" +
      "<p>" + (isNew ? "Start with the VIN. Most details fill in for you." : "Changes go live as soon as you save.") + "</p></div>" +
      '<button class="btn btn-ghost" data-go="inventory">Back to inventory</button></div>' +
      '<div class="editor"><div>' +

      /* 1. VIN + details */
      '<section class="panel"><h2><span class="step">1</span>Vehicle</h2><div class="stack">' +
      '<div class="field"><label for="f-vin">VIN</label><div class="vin-row">' +
      '<input id="f-vin" data-f="vin" maxlength="20" value="' + esc(v.vin) + '" placeholder="17 characters" autocomplete="off" autocapitalize="characters" spellcheck="false">' +
      '<button class="btn btn-dark" id="decode-btn" type="button">' + (S.decoding ? "Decoding..." : "Decode") + "</button>" +
      '<label class="btn" for="scan-input" title="Take a photo of the VIN barcode (door jamb or windshield)">' + ICON.barcode + "Scan barcode</label>" +
      '<input type="file" id="scan-input" accept="image/*" capture="environment" hidden>' +
      '</div><span class="hint">Type it, or take a photo of the barcode on the door jamb sticker. Details fill in when the VIN is complete.</span></div>' +
      '<div id="decode-note">' + note + "</div>" +
      '<div class="grid-3 keep">' + fld("year", "Year", { numeric: true }) + fld("make", "Make") + fld("model", "Model") + "</div>" +
      '<div class="grid-3">' + fld("trim", "Trim", { ph: "LT, XLE, Sport..." }) + fld("body_style", "Body style", { options: [""].concat(BODY_STYLES) }) + fld("drivetrain", "Drivetrain", { options: ["", "FWD", "RWD", "AWD", "4WD"] }) + "</div>" +
      '<div class="grid-3">' + fld("engine", "Engine", { ph: "2.0L I4 Turbo" }) + fld("transmission", "Transmission", { ph: "Automatic" }) + fld("fuel", "Fuel", { options: ["Gasoline", "Diesel", "Hybrid", "Plug-In Hybrid", "Electric", "Flex Fuel"] }) + "</div>" +
      '<div class="grid-3">' + fld("ext_color", "Exterior color") + fld("int_color", "Interior color") + fld("stock", "Stock #") + "</div>" +
      '<div class="grid-3">' + fld("mpg_city", "MPG city", { numeric: true, ph: "25" }) + fld("mpg_hwy", "MPG highway", { numeric: true, ph: "32" }) + fld("seats", "Seats", { numeric: true, ph: "5" }) + "</div>" +
      "</div></section>" +

      /* Vehicle history, copied off the Carfax report. Blank fields are left
         off the listing rather than guessed at. */
      '<section class="panel"><h2><span class="step">\u2605</span>Vehicle history (Carfax)</h2><div class="stack">' +
      '<p class="hint" style="color:var(--muted);font-size:13px;margin:0">Open the Carfax report for this VIN and copy the numbers across. Anything you leave blank is simply left off the listing.</p>' +
      '<div class="grid-3">' + fld("cfx_owners", "Owners", { numeric: true, ph: "1" }) +
        fld("cfx_accidents", "Accidents", { options: ["", "none", "accident", "minor", "moderate", "severe"] }) +
        fld("cfx_accident_count", "How many", { numeric: true, ph: "0" }) + "</div>" +
      '<div class="grid-3">' + fld("cfx_service", "Service records", { numeric: true, ph: "26" }) +
        fld("cfx_use", "Use", { options: ["", "Personal Vehicle", "Corporate Vehicle", "Personal Lease", "Personal Lease, Personal", "Rental Vehicle", "Government Vehicle"] }) +
        fld("cfx_checked", "Report pulled", { date: true, hint: "Shown on the listing so buyers know how current it is" }) + "</div>" +
      "</div></section>" +

      /* 2. Price */
      '<section class="panel"><h2><span class="step">2</span>Price and miles</h2><div class="stack">' +
      '<div class="grid-3">' + fld("price", "Price ($)", { numeric: true, ph: "8995" }) + fld("mileage", "Mileage", { numeric: true, ph: "98450" }) + fld("title_status", "Title", { options: TITLE_STATUS }) + "</div>" +
      '<label class="check"><input type="checkbox" data-f="as_is"' + (v.as_is ? " checked" : "") + '><span><strong>Sold as-is, cash only</strong><br><span class="hint" style="color:var(--muted);font-size:13px">No warranty, no financing. Uses the as-is listing template.</span></span></label>' +
      "</div></section>" +

      /* 3. Photos */
      '<section class="panel"><h2><span class="step">3</span>Photos</h2><div class="stack">' +
      '<label class="dropzone" id="dropzone" for="photo-input">' + ICON.camera + "<strong>Add photos</strong><span>Tap to take or choose photos, or drag them here. Drag a photo to reorder it. The first one is the cover.</span></label>" +
      '<input type="file" id="photo-input" accept="image/*" multiple hidden>' +
      '<div class="photos" id="photos"></div>' +
      "</div></section>" +

      /* 4. Listing */
      '<section class="panel"><h2><span class="step">4</span>Listing details</h2><div class="stack">' +
      '<div class="field"><label>Headline words</label><div class="grid-3 keep">' +
      [0, 1, 2].map((i) => '<input data-d="' + i + '" value="' + esc(v.descriptors[i] || "") + '" placeholder="' + ["Sporty", "Efficient", "All-Weather Ready"][i] + '">').join("") +
      '</div><span class="hint">Shown in the Facebook title: "2016 Chevrolet Trax LTZ AWD - Sporty • Efficient • All-Weather Ready". <a href="#" id="suggest">Suggest for me</a></span></div>' +
      '<div class="field"><label>Stickers on the photo</label><div class="badge-pick" id="badge-pick"></div>' +
      '<div class="badge-add"><input id="badge-new" maxlength="22" placeholder="Make your own, e.g. Tax Season Deal" autocomplete="off"><button type="button" class="btn" id="badge-add-btn">Add</button></div>' +
      '<span class="hint">Tap to put a sticker on this car. Up to 3 show on the website photo.</span></div>' +
      fld("features", "Features (one per line)", { textarea: true, ph: "Backup camera\nHeated seats\nBluetooth\nRemote start" }) +
      fld("description", "Extra notes (optional)", { textarea: true, ph: "Anything else buyers should know. Shown on the website and the listing." }) +
      "</div></section>" +
      "</div>" +

      /* side */
      '<aside class="side-sticky">' +
      '<div class="panel preview-card" id="preview"></div>' +
      '<div class="panel"><h2 style="font-size:18px;margin-bottom:10px">Status</h2><div class="status-pick">' +
      ["available", "pending", "sold", "draft"].map((s) => '<label><input type="radio" name="status" value="' + s + '"' + (v.status === s ? " checked" : "") + "><span>" + { available: "For sale", pending: "Pending", sold: "Sold", draft: "Draft" }[s] + "</span></label>").join("") +
      '</div><p class="hint" style="font-size:12px;color:var(--muted);margin:10px 0 0">Drafts and sold cars are hidden from the website.</p>' +
      (isNew ? "" : '<button class="btn btn-sm btn-ghost btn-danger" id="del-btn" style="margin-top:10px">Delete vehicle</button>') +
      "</div></aside></div>" +

      '<div class="savebar"><div class="wrap"><span class="grow" id="save-hint"></span>' +
      '<button class="btn" data-go="inventory">Cancel</button>' +
      '<button class="btn btn-primary" id="save-btn">' + (isNew ? "Publish" : "Save changes") + "</button></div></div>";

    app.innerHTML = shell("inventory", inner);
    drawPhotos(); drawBadges(); drawPreview(); bindEditor();
  }

  function drawPreview() {
    const v = S.ed;
    const first = v.photos.find((p) => p.url) || {};
    const img = first.thumb || first.url || PLACEHOLDER;
    const el = document.getElementById("preview");
    if (!el) return;
    const st = (v.badges || []).slice(0, 3);
    el.innerHTML =
      '<div class="pc-ph"><img src="' + esc(img) + '" alt="">' + (st.length ? '<div class="pc-stickers">' + st.map((b) => '<span class="pc-sticker">' + esc(b) + "</span>").join("") + "</div>" : "") + "</div>" +
      '<div class="pc-body"><div class="pc-price">' + (v.price ? L.money(v.price) : "$ -") + "</div>" +
      '<div class="pc-name">' + esc(L.name(v, true) || "Year Make Model") + "</div>" +
      '<div class="pc-meta">' + [v.mileage ? L.miles(v.mileage) + " miles" : "", v.ext_color, v.drivetrain].filter(Boolean).map(esc).join(" · ") + "</div></div>";
    const hint = document.getElementById("save-hint");
    if (hint) hint.textContent = S.dirty ? "Unsaved changes" : "";
  }

  function drawBadges() {
    const box = document.getElementById("badge-pick");
    if (!box) return;
    const presets = (window.SITE_CONFIG.badgePresets || []);
    const all = presets.concat(S.ed.badges.filter((b) => !presets.includes(b)));
    box.innerHTML = all.map((b) => {
      const on = S.ed.badges.includes(b);
      return '<button type="button" class="badge-chip' + (on ? " on" : "") + '" aria-pressed="' + on + '" data-badge="' + esc(b) + '">' + (on ? "\u2713 " : "+ ") + esc(b) + "</button>";
    }).join("");
    box.querySelectorAll("[data-badge]").forEach((b) => b.addEventListener("click", () => {
      const name = b.dataset.badge, i = S.ed.badges.indexOf(name);
      if (i >= 0) S.ed.badges.splice(i, 1); else S.ed.badges.push(name);
      S.dirty = true; drawBadges(); drawPreview();
    }));
  }

  function drawPhotos() {
    const box = document.getElementById("photos");
    if (!box) return;
    box.innerHTML = S.ed.photos.map((p, i) => {
      if (p.uploading) return '<div class="photo uploading">Uploading...</div>';
      return '<div class="photo ' + (i === 0 ? "cover" : "") + '">' +
        '<img src="' + esc(p.thumb || p.url) + '" alt="Photo ' + (i + 1) + '" draggable="false">' + (i === 0 ? '<span class="tag">Cover</span>' : "") +
        '<span class="grip" title="Drag to reorder" aria-hidden="true">\u2059</span>' +
        '<div class="tools">' +
        '<button type="button" title="Move left" data-ph="left" data-i="' + i + '">‹</button>' +
        (i === 0 ? "<span></span>" : '<button type="button" title="Make cover photo" data-ph="cover" data-i="' + i + '">★</button>') +
        '<button type="button" title="Remove" data-ph="del" data-i="' + i + '">✕</button>' +
        '<button type="button" title="Move right" data-ph="right" data-i="' + i + '">›</button>' +
        "</div></div>";
    }).join("");
    box.querySelectorAll("[data-ph]").forEach((b) => b.addEventListener("click", () => {
      const i = +b.dataset.i, ph = S.ed.photos, act = b.dataset.ph;
      if (act === "left" && i > 0) [ph[i - 1], ph[i]] = [ph[i], ph[i - 1]];
      if (act === "right" && i < ph.length - 1) [ph[i + 1], ph[i]] = [ph[i], ph[i + 1]];
      if (act === "cover") ph.unshift(ph.splice(i, 1)[0]);
      if (act === "del") ph.splice(i, 1);
      S.dirty = true; drawPhotos(); drawPreview();
    }));
    enableDragSort(box);
  }

  /* Drag photos into order. Pointer events so it works with a mouse and with a
     finger; on touch the drag starts from the grip so the page can still scroll. */
  function enableDragSort(box) {
    /* drawPhotos() rewrites the tiles on every change but keeps the same
       container, so bind once or each redraw stacks another set of handlers
       and they undo each other. */
    if (box.dataset.dragReady) return;
    box.dataset.dragReady = "1";
    let drag = null;
    const tiles = () => [...box.children];

    box.addEventListener("pointerdown", (e) => {
      if (e.target.closest("[data-ph]")) return;                 // let the buttons work
      const el = e.target.closest(".photo");
      if (!el || el.classList.contains("uploading")) return;
      if (e.pointerType !== "mouse" && !e.target.closest(".grip")) return;
      drag = { el, from: tiles().indexOf(el), id: e.pointerId, x: e.clientX, y: e.clientY, moved: false };
      el.setPointerCapture(e.pointerId);
    });

    box.addEventListener("pointermove", (e) => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!drag.moved) { drag.moved = true; drag.el.classList.add("dragging"); }
      e.preventDefault();
      const over = tiles().find((c) => {
        if (c === drag.el) return false;
        const r = c.getBoundingClientRect();
        return e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom;
      });
      if (over) {
        const list = tiles();
        box.insertBefore(drag.el, list.indexOf(over) > list.indexOf(drag.el) ? over.nextSibling : over);
      }
    });

    const finish = (e) => {
      if (!drag || (e.pointerId != null && e.pointerId !== drag.id)) return;
      const { el, from, moved } = drag;
      drag = null;
      el.classList.remove("dragging");
      if (!moved) return;
      const to = tiles().indexOf(el);
      if (to < 0 || to === from) { drawPhotos(); return; }
      const ph = S.ed.photos;
      ph.splice(to, 0, ph.splice(from, 1)[0]);
      S.dirty = true; drawPhotos(); drawPreview();
    };
    box.addEventListener("pointerup", finish);
    box.addEventListener("pointercancel", finish);
  }

  async function addPhotos(files) {
    files = Array.from(files || []).filter((f) => /^image\//.test(f.type) || /\.(heic|heif|jpe?g|png|webp)$/i.test(f.name));
    if (!files.length) return;
    S.dirty = true;
    const slots = files.map(() => { const s = { uploading: true, key: store.uid() }; S.ed.photos.push(s); return s; });
    drawPhotos();
    let failed = 0;
    await Promise.all(files.map(async (file, i) => {
      const slot = slots[i];
      try {
        const blob = await compressImage(file, 1600, 0.82);
        const small = await compressImage(file, 640, 0.74);
        const up = await store.uploadPhoto(blob, small);
        const idx = S.ed.photos.indexOf(slot);
        if (idx >= 0) S.ed.photos[idx] = up;
      } catch (e) {
        failed++;
        const idx = S.ed.photos.indexOf(slot);
        if (idx >= 0) S.ed.photos.splice(idx, 1);
      }
      drawPhotos(); drawPreview();
    }));
    if (failed) toast(failed + " photo" + (failed > 1 ? "s" : "") + " could not be added. Try JPG or PNG.");
    else toast(files.length + " photo" + (files.length > 1 ? "s" : "") + " added");
  }

  async function decode(force) {
    const raw = VIN.clean(S.ed.vin);
    if (S.decoding) return;
    if (raw.length !== 17) {
      S.decodeNote = { kind: "err", text: "A VIN has 17 characters. This one has " + raw.length + "." };
      document.getElementById("decode-note").innerHTML = '<div class="note note-err">' + esc(S.decodeNote.text) + "</div>";
      return;
    }
    if (!force && raw === S.decodedVin) return;
    S.decoding = true;
    const btn = document.getElementById("decode-btn"); if (btn) btn.textContent = "Decoding...";
    try {
      const r = await VIN.decode(raw);
      S.ed.vin = raw; S.decodedVin = raw; S.filled = {};
      Object.entries(r.fields).forEach(([k, val]) => { if (val !== "" && val != null) { S.ed[k] = val; S.filled[k] = true; } });
      if (!S.ed.descriptors.some((d) => d && d.trim())) S.ed.descriptors = L.suggestDescriptors(S.ed);
      const n = Object.keys(S.filled).length;
      S.decodeNote = r.warning
        ? { kind: "warn", text: (r.source === "nhtsa" ? "Filled in " + n + " details. " : "") + r.warning }
        : { kind: "ok", text: "Filled in " + n + " details from the VIN. Double-check the trim." };
      S.dirty = true;
    } catch (e) {
      S.decodeNote = { kind: "err", text: e.message || "Could not decode this VIN." };
    }
    S.decoding = false;
    const y = window.scrollY; drawEditor(); window.scrollTo(0, y);
  }

  function bindEditor() {
    const root = app.querySelector(".editor");
    root.addEventListener("input", (e) => {
      const t = e.target;
      if (t.dataset.f) {
        S.ed[t.dataset.f] = t.type === "checkbox" ? t.checked : t.value;
        delete S.filled[t.dataset.f]; t.closest(".field") && t.closest(".field").classList.remove("filled");
        if (t.dataset.f === "vin") {
          const c = VIN.clean(t.value);
          if (c.length === 17 && c !== S.decodedVin) decode(false);
        }
      } else if (t.dataset.d != null) {
        S.ed.descriptors[+t.dataset.d] = t.value;
      } else if (t.name === "status") {
        S.ed.status = t.value;
      } else return;
      S.dirty = true; drawPreview();
    });
    root.addEventListener("change", (e) => {
      if (e.target.name === "status") { S.ed.status = e.target.value; S.dirty = true; }
    });
    document.getElementById("decode-btn").addEventListener("click", () => decode(true));
    document.getElementById("suggest").addEventListener("click", (e) => {
      e.preventDefault(); S.ed.descriptors = L.suggestDescriptors(S.ed); S.dirty = true;
      app.querySelectorAll("[data-d]").forEach((inp) => (inp.value = S.ed.descriptors[+inp.dataset.d] || ""));
    });
    document.getElementById("scan-input").addEventListener("change", async (e) => {
      const f = e.target.files && e.target.files[0]; e.target.value = "";
      if (!f) return;
      document.getElementById("decode-note").innerHTML = '<div class="note note-warn">Reading barcode...</div>';
      try {
        const found = await VIN.scanFromFile(f);
        S.ed.vin = found; document.getElementById("f-vin").value = found;
        decode(true);
      } catch (err) {
        document.getElementById("decode-note").innerHTML = '<div class="note note-err">' + esc(err.message || "Could not read the barcode.") + " You can also type the VIN.</div>";
      }
    });
    const pin = document.getElementById("photo-input");
    pin.addEventListener("change", () => { addPhotos(pin.files); pin.value = ""; });
    const dz = document.getElementById("dropzone");
    ["dragenter", "dragover"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.add("over"); }));
    ["dragleave", "drop"].forEach((ev) => dz.addEventListener(ev, (e) => { e.preventDefault(); dz.classList.remove("over"); }));
    dz.addEventListener("drop", (e) => addPhotos(e.dataTransfer.files));
    const addBadge = () => {
      const inp = document.getElementById("badge-new"); const val = inp.value.trim().replace(/\s+/g, " ");
      if (!val) return;
      if (!S.ed.badges.includes(val)) S.ed.badges.push(val);
      inp.value = ""; S.dirty = true; drawBadges(); drawPreview();
    };
    document.getElementById("badge-add-btn").addEventListener("click", addBadge);
    document.getElementById("badge-new").addEventListener("keydown", (e) => { if (e.key === "Enter") { e.preventDefault(); addBadge(); } });
    document.getElementById("save-btn").addEventListener("click", save);
    const del = document.getElementById("del-btn");
    if (del) del.addEventListener("click", async () => {
      if (!(await confirmBox("Delete this vehicle?", "This removes it and its photos for good. To take it off the site but keep the record, mark it sold instead.", "Delete", true))) return;
      try { await store.deleteVehicle(S.ed.id); S.dirty = false; toast("Vehicle deleted"); go("inventory"); }
      catch (e) { modal({ title: "Could not delete", text: e.message }); }
    });
  }

  function problems(v, publishing) {
    const p = [];
    if (!v.year || !v.make || !v.model) p.push("Add the year, make and model (decoding the VIN fills these in).");
    if (publishing && !v.price) p.push("Add a price.");
    if (publishing && (v.mileage === "" || v.mileage == null)) p.push("Add the mileage.");
    return p;
  }

  async function save() {
    const v = S.ed;
    if (v.photos.some((p) => p.uploading)) { toast("Wait for the photos to finish uploading"); return; }
    v.price = String(v.price || "").replace(/[^\d.]/g, "");
    v.mileage = String(v.mileage || "").replace(/[^\d]/g, "");
    v.year = String(v.year || "").replace(/[^\d]/g, "");
    v.vin = VIN.clean(v.vin);
    const publishing = v.status === "available" || v.status === "pending";
    const probs = problems(v, publishing);
    if (probs.length) { modal({ title: publishing ? "Almost there" : "Missing info", text: probs.join(" ") }); return; }
    if (publishing && !v.photos.length) {
      const ok = await confirmBox("Publish without photos?", "Cars with photos get far more clicks. You can add them later.", "Publish anyway");
      if (!ok) return;
    }
    const btn = document.getElementById("save-btn"); btn.disabled = true; btn.textContent = "Saving...";
    const wasNew = !v.id;
    try {
      const saved = await store.saveVehicle({ ...v, photos: v.photos.map((p) => ({ url: p.url, path: p.path || null, thumb: p.thumb || null, thumbPath: p.thumbPath || null })) });
      S.dirty = false;
      if (wasNew && publishing) { await showListing(saved, true); }
      else toast(publishing ? "Saved. Live on the site." : saved.status === "sold" ? "Saved as sold" : "Draft saved");
      go("inventory");
    } catch (e) {
      btn.disabled = false; btn.textContent = wasNew ? "Publish" : "Save changes";
      modal({ title: "Could not save", text: e.message });
    }
  }

  /* ---------------- settings ---------------- */
  function renderSettings() {
    const s = S.settings;
    const f = (k, label, opts) => {
      opts = opts || {};
      const id = "s-" + k, val = esc(s[k] || "");
      return '<div class="field"><label for="' + id + '">' + label + "</label>" +
        (opts.textarea ? '<textarea id="' + id + '" data-s="' + k + '">' + val + "</textarea>" : '<input id="' + id + '" data-s="' + k + '" value="' + val + '">') +
        (opts.hint ? '<span class="hint">' + esc(opts.hint) + "</span>" : "") + "</div>";
    };
    const inner =
      '<div class="page-head"><div><h1>Settings</h1><p>Business info used on the website and in listings.</p></div>' +
      '<div style="display:flex;gap:8px"><a class="btn" href="index.html" target="_blank" rel="noopener">View site</a><button class="btn" type="button" data-act="logout">Sign out</button></div></div>' +
      '<form id="settings-form">' +
      '<section class="panel"><h2>Business</h2><div class="stack">' +
      '<div class="grid-2">' + f("name", "Dealership name") + f("phone", "Main phone (website)") + "</div>" +
      '<div class="grid-2">' + f("whatsapp", "WhatsApp number") + f("listingPhone", "Phone on Facebook listings") + "</div>" +
      '<div class="grid-2">' + f("listingContact", "Name on listings", { hint: "Shown as \"Name, Dealership\" at the bottom of Facebook listings." }) + f("siteUrl", "Website address") + "</div>" +
      f("street", "Street address") +
      '<div class="grid-3 keep">' + f("city", "City") + f("state", "State") + f("zip", "ZIP") + "</div>" +
      '<div class="grid-2">' + f("salesHours", "Sales hours", { textarea: true, hint: "Leave empty to show \"Call or text for today's hours\"." }) + f("serviceHours", "Service hours", { textarea: true }) + "</div>" +
      '<div class="grid-2">' + f("facebook", "Facebook page link") + f("instagram", "Instagram link") + "</div>" +
      "</div></section>" +
      '<section class="panel"><h2>Website</h2><div class="stack">' +
      f("banner", "Announcement banner", { hint: "Optional. Shows across the top of the site, e.g. \"Tax season specials all month!\" Leave empty to hide." }) +
      f("creditAppUrl", "Financing application link", { hint: "Where the \"Apply for financing\" button goes." }) +
      f("whyBuy", "\"Why buy from us?\" text", { textarea: true, hint: "Used on vehicle pages and in Facebook listings." }) +
      "</div></section>" +
      '<section class="panel"><h2>Analytics and verification</h2><div class="stack">' +
      '<p style="margin:0">Paste the IDs here and they switch on across the site. Leave one blank to turn it off. Visitors see a cookie notice and nothing tracking loads until they accept.</p>' +
      '<div class="grid-2">' + f("ga4Id", "Google Analytics (GA4) ID", { hint: "Looks like G-XXXXXXXXXX. From analytics.google.com > Admin > Data streams." }) + f("gtmId", "Google Tag Manager ID", { hint: "Looks like GTM-XXXXXXX. Only if you use Tag Manager." }) + "</div>" +
      '<div class="grid-2">' + f("metaPixelId", "Meta (Facebook) Pixel ID", { hint: "15 or 16 digits, from Meta Events Manager." }) + f("gscVerify", "Google Search Console code", { hint: "The content value of the HTML tag Google gives you." }) + "</div>" +
      '<div class="grid-2">' + f("fbVerify", "Facebook domain verification") + f("pinterestVerify", "Pinterest domain verification") + "</div>" +
      "</div></section>" +
      '<section class="panel"><h2>Backup</h2><div class="stack"><p style="margin:0">Download a copy of every vehicle and these settings as a file. Do this once a week while on the free plan.</p>' +
      '<div><button type="button" class="btn" id="backup-btn">Download backup</button></div></div></section>' +
      '<div class="savebar"><div class="wrap"><span class="grow"></span><button class="btn btn-primary" type="submit">Save settings</button></div></div>' +
      "</form>";
    app.innerHTML = shell("settings", inner);
    document.getElementById("backup-btn").addEventListener("click", async () => {
      try {
        const data = await store.exportBackup();
        const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = "ras-backup-" + new Date().toISOString().slice(0, 10) + ".json";
        document.body.appendChild(a); a.click(); a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 4000);
        toast("Backup downloaded");
      } catch (e) { modal({ title: "Backup failed", text: e.message }); }
    });
    const form = document.getElementById("settings-form");
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      const next = { ...S.settings };
      form.querySelectorAll("[data-s]").forEach((el) => (next[el.dataset.s] = el.value.trim()));
      try { S.settings = await store.saveSettings(next); toast("Settings saved"); }
      catch (err) { modal({ title: "Could not save", text: err.message }); }
    });
  }

  /* ---------------- start ---------------- */
  (async function init() {
    try { S.settings = await store.getSettings(); } catch (e) { S.settings = { ...window.SITE_CONFIG.dealer }; }
    try { S.user = await store.session(); } catch (e) { S.user = null; }
    route();
  })();
})();
