/*
  Builds the parts of the site that search engines and AI assistants need:
    inventory/<slug>.html   a real, crawlable page per vehicle (pre-rendered)
    js/routes.js            id -> slug map, so the live site links to real URLs
    sitemap.xml             every page, with the newest cars first
    llms.txt                plain-language summary for AI assistants
  Run: node tools/build-static.mjs
  Needs SUPABASE_URL and SUPABASE_ANON_KEY in the environment.
*/
import { writeFile, mkdir, rm, readFile } from "node:fs/promises";
import path from "node:path";

const URL_BASE = (process.env.SITE_URL || "https://rasauto51.com").replace(/\/$/, "");
const SB = process.env.SUPABASE_URL, KEY = process.env.SUPABASE_ANON_KEY;
if (!SB || !KEY) { console.error("Set SUPABASE_URL and SUPABASE_ANON_KEY"); process.exit(1); }

const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const money = (n) => (n == null || n === "" ? "" : "$" + Number(n).toLocaleString("en-US", { maximumFractionDigits: 0 }));
const miles = (n) => (n == null || n === "" ? "" : Number(n).toLocaleString("en-US"));
const lines = (t) => String(t || "").split(/\n/).map((s) => s.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);

const seen = new Map();
function slugify(v) {
  if (seen.has(v.id)) return seen.get(v.id);
  const base = [v.year, v.make, v.model, v.trim].filter(Boolean).join(" ")
    .toLowerCase().normalize("NFD").replace(/[^\x00-\x7f]/g, "")
    .replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 70);
  /* the stock number keeps the URL readable and stable across rebuilds */
  const tail = String(v.stock || "").trim().toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")
    || String(v.id).replace(/-/g, "").slice(-6);
  let slug = (base || "vehicle") + "-" + tail, n = 2;
  const taken = new Set(seen.values());
  while (taken.has(slug)) slug = (base || "vehicle") + "-" + tail + "-" + n++;
  seen.set(v.id, slug);
  return slug;
}

async function api(q) {
  const r = await fetch(SB.replace(/\/$/, "") + "/rest/v1/" + q, { headers: { apikey: KEY, Authorization: "Bearer " + KEY } });
  if (!r.ok) throw new Error(q + " -> HTTP " + r.status + " " + (await r.text()).slice(0, 200));
  return r.json();
}

const vehicles = await api("vehicles?select=*&status=neq.draft&order=created_at.desc");
const settingsRow = await api("settings?select=data&id=eq.1").catch(() => []);
const cfgText = await readFile("js/config.js", "utf8");
const win = {};
new Function("window", cfgText)(win);
const defaults = (win.SITE_CONFIG && win.SITE_CONFIG.dealer) || {};
const S = { ...defaults, ...((settingsRow[0] && settingsRow[0].data) || {}) };

const live = vehicles.filter((v) => v.status !== "sold");
const abs = (u) => (/^https?:/.test(u) ? u : URL_BASE + "/" + String(u).replace(/^\//, ""));
const head = await readFile("vehicle.html", "utf8");

function page(v) {
  const name = [v.year, v.make, v.model, v.trim].filter(Boolean).join(" ");
  const short = [v.year, v.make, v.model].filter(Boolean).join(" ");
  const sold = v.status === "sold";
  const photos = (v.photos || []).filter((p) => p && p.url);
  const feats = lines(v.features);
  const specs = [["Mileage", v.mileage ? miles(v.mileage) + " miles" : ""], ["Trim", v.trim], ["Drivetrain", v.drivetrain],
    ["Engine", v.engine], ["Transmission", v.transmission], ["Body style", v.body_style], ["Fuel", v.fuel],
    ["Exterior", v.ext_color], ["Interior", v.int_color], ["Title", v.title_status], ["Stock #", v.stock], ["VIN", v.vin]].filter(([, x]) => x);
  const title = (sold ? "SOLD: " : "Used ") + name + " for Sale in " + S.city + ", " + S.state + " | " + S.name;
  const desc = name + (v.mileage ? ", " + miles(v.mileage) + " miles" : "") + (v.price ? ", " + money(v.price) : "") + ". " +
    (v.as_is ? "Sold as-is." : "Financing with SSN or ITIN. 3-Month / 3,000-Mile Drivetrain Warranty, extended warranties available when you finance.") +
    " " + S.name + ", " + S.city + ". Hablamos español.";
  const url = URL_BASE + "/inventory/" + slugify(v) + ".html";

  const ld = {
    "@context": "https://schema.org", "@type": "Car", name,
    vehicleIdentificationNumber: v.vin || undefined,
    brand: { "@type": "Brand", name: v.make }, model: v.model, vehicleModelDate: String(v.year || ""),
    vehicleConfiguration: v.trim || undefined, bodyType: v.body_style || undefined, color: v.ext_color || undefined,
    driveWheelConfiguration: v.drivetrain || undefined, vehicleTransmission: v.transmission || undefined,
    vehicleEngine: v.engine ? { "@type": "EngineSpecification", name: v.engine } : undefined,
    fuelType: v.fuel || undefined, itemCondition: "https://schema.org/UsedCondition",
    mileageFromOdometer: v.mileage ? { "@type": "QuantitativeValue", value: Number(v.mileage), unitCode: "SMI" } : undefined,
    image: photos.map((p) => abs(p.url)), description: desc, url,
    offers: { "@type": "Offer", price: v.price ? Number(v.price) : undefined, priceCurrency: "USD",
      availability: sold ? "https://schema.org/SoldOut" : "https://schema.org/InStock",
      url, seller: { "@type": "AutoDealer", name: S.name, telephone: S.phone } }
  };
  const crumbs = {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [
      { "@type": "ListItem", position: 1, name: "Inventory", item: URL_BASE + "/#inventory" },
      { "@type": "ListItem", position: 2, name: short, item: url }
    ]
  };

  /* Pre-rendered body: what a crawler reads before any script runs.
     public.js replaces it with the live version for people. */
  /* The pre-rendered body is what a crawler reads before any script runs, so it
     mirrors the live page: same facts, same links, same order. */
  const cfxCode = (S.carfaxPartner || "").trim();
  const cfx = v.vin && cfxCode
    ? "https://www.carfax.com/VehicleHistory/p/Report.cfx?partner=" + encodeURIComponent(cfxCode) + "&vin=" + encodeURIComponent(v.vin)
    : "";
  const mpg = v.mpg_city && v.mpg_hwy ? v.mpg_city + " CITY / " + v.mpg_hwy + " HWY" : "";
  const bodyLine = [v.body_style, v.seats ? v.seats + " SEATS" : ""].filter(Boolean).join(", ");
  const specCards = [
    ["Mileage", v.mileage ? miles(v.mileage) + " mi" : ""], ["VIN", v.vin, true], ["Trim", v.trim],
    ["Engine", v.engine], ["Transmission", v.transmission], ["Drivetrain", v.drivetrain],
    ["EPA economy", mpg], ["Fuel type", v.fuel], ["Exterior color", v.ext_color],
    ["Interior color", v.int_color], ["Body", bodyLine], ["Title", v.title_status]
  ].filter((r) => r[1]);

  /* Same history facts the live page shows, so a crawler sees them too. */
  const cfxFacts = [];
  const owners = Number(v.cfx_owners) || 0;
  const oneOwner = owners === 1;
  /* The 1-Owner decal says it better than a line of text would. */
  if (owners > 1) cfxFacts.push([owners + " previous owners", ""]);
  const acc = String(v.cfx_accidents || "").trim().toLowerCase();
  const accN = Number(v.cfx_accident_count) || 0;
  if (acc === "none") cfxFacts.push(["No accidents or damage reported", "good"]);
  else if (acc === "accident") {
    cfxFacts.push([accN > 1 ? accN + " accidents reported" : "1 accident reported", "warn"]);
  } else if (acc) {
    const word = acc === "minor" ? "minor damage" : acc + " damage";
    cfxFacts.push([accN > 1 ? accN + " " + word + " reports" : "Damage reported: " + word, "warn"]);
  }
  if (Number(v.cfx_service)) cfxFacts.push([Number(v.cfx_service) + " service history records", ""]);
  if (v.cfx_use) cfxFacts.push([String(v.cfx_use), ""]);
  const cfxWhenM = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(v.cfx_checked || ""));
  const cfxWhen = cfxWhenM ? Number(cfxWhenM[2]) + "/" + Number(cfxWhenM[3]) + "/" + cfxWhenM[1] : "";

  /* A line ending in a colon opens a group; mirrors groupFeatures() in public.js. */
  const featGroups = [];
  let curG = null;
  feats.forEach((raw) => {
    const t = String(raw).trim();
    if (!t) return;
    if (/:$/.test(t)) { curG = { title: t.replace(/:$/, ""), items: [] }; featGroups.push(curG); return; }
    if (!curG) { curG = { title: "", items: [] }; featGroups.push(curG); }
    curG.items.push(t);
  });
  const groups = featGroups.filter((g) => g.items.length);
  const featFlat = groups.reduce((all, g) => all.concat(g.items), []);
  const trustLines = v.as_is
    ? ["Sold as-is, cash only", "Financing on our other cars, SSN or ITIN", "PA State Inspection station", "Hablamos español"]
    : ["3-Month / 3,000-Mile Drivetrain Warranty", "Financing with a SSN or an ITIN", "PA State Inspection station", "Hablamos español"];
  const tel10 = String(S.phone || "").replace(/\D/g, "").slice(-10);

  const body =
    '<main class="wrap vd"><nav class="crumbs"><a href="index.html#inventory">Inventory</a><span>/</span>' +
      (v.make ? "<span>" + esc(v.make) + "</span><span>/</span>" : "") + "<span>" + esc(short) + "</span></nav>" +
    '<div class="top2"><div class="gallery"><div class="main">' +
    (photos[0] ? '<img src="' + esc(photos[0].url) + '" alt="' + esc(name) + '" width="960" height="720">' : "") +
    "</div>" +
    (photos.length > 1 ? '<div class="thumbs">' + photos.slice(0, 12).map((p, i) => '<button aria-label="Photo ' + (i + 1) + '"><img src="' + esc(p.thumb || p.url) + '" alt="" loading="lazy"></button>').join("") + "</div>" : "") +
    "</div><aside class=\"vd-info\"><h1>" + esc(short) + "</h1>" +
    '<p class="sub">' + esc([v.trim, v.drivetrain, v.mileage ? miles(v.mileage) + " miles" : ""].filter(Boolean).join(" · ")) + "</p>" +
    '<p class="price">' + (sold ? "Sold" : v.price ? money(v.price) + "<small>plus tax, title, registration and $349 doc fee</small>" : "Call for price") + "</p>" +
    (sold ? "" : '<div class="acts">' +
      (v.as_is ? "" : '<a class="btn btn-gold" href="' + esc(S.creditAppUrl) + '" target="_blank" rel="noopener">Apply for financing</a>') +
      '<div class="two"><a class="btn btn-sm" href="tel:+1' + tel10 + '">Call ' + esc(S.phone) + "</a>" +
      (cfx ? '<a class="btn btn-sm" href="' + esc(cfx) + '" target="_blank" rel="noopener nofollow">View Carfax</a>' : "") + "</div></div>") +
    (cfxFacts.length || oneOwner || cfx ? '<section class="cfxcard">' +
      '<header><img src="assets/carfax/wordmark.webp" alt="CARFAX" width="420" height="82"><h2>Vehicle history</h2></header>' +
      '<div class="cfxbody">' +
      (cfxFacts.length ? "<ul>" +
        cfxFacts.map(([t, tone]) => "<li" + (tone ? ' class="' + tone + '"' : "") + "><span>" + esc(t) + "</span></li>").join("") + "</ul>"
        : '<p class="cfxempty">Full vehicle history report for this VIN, free to view.</p>') +
      (oneOwner ? '<img class="cfx-owner" src="assets/carfax/one-owner.webp" alt="CARFAX 1-Owner vehicle" width="560" height="563" loading="lazy">' : "") +
      (cfx ? '<a class="cfxbtn" href="' + esc(cfx) + '" target="_blank" rel="noopener nofollow">' +
        '<img src="assets/carfax/smtc.webp" alt="Show me the CARFAX" width="301" height="102" loading="lazy"></a>' : "") +
      (cfxWhen ? '<p class="cfxnote">As reported to CARFAX on ' + esc(cfxWhen) + "</p>" : "") +
      "</div></section>" : "") +
    '<ul class="trust">' + trustLines.map((t) => "<li><span>" + esc(t) + "</span></li>").join("") + "</ul>" +
    "</aside></div>" +
    (specCards.length ? '<section class="sec"><h2>The details</h2><div class="specrows">' +
      specCards.map(([k, x, keepCase]) => '<div class="specrow"><div><span>' + esc(k) + '</span><b' +
        (keepCase ? ' class="nocaps"' : "") + ">" + esc(x) + "</b></div></div>").join("") + "</div></section>" : "") +
    (featFlat.length ? '<section class="sec"><h2>Equipment</h2><ul class="eqlist">' +
      featFlat.map((f) => "<li>" + esc(f) + "</li>").join("") + "</ul></section>" : "") +
    (v.description ? '<section class="sec"><h2>About this car</h2><p class="lead">' + esc(v.description) + "</p></section>" : "") +
    (v.as_is ? "" : '<section class="sec"><h2>Why buy from us</h2><p class="lead">' + esc(S.whyBuy) + "</p></section>") +
    "</main>";

  return head
    .replace("<title>Used Car for Sale | R.A.S. Auto Sales, Pittsburgh PA</title>", "<title>" + esc(title) + "</title>")
    .replace(/<meta name="description" content="[^"]*">/, '<meta name="description" content="' + esc(desc) + '">')
    .replace(/<meta property="og:title" content="[^"]*">/, '<meta property="og:title" content="' + esc(title) + '">')
    .replace(/<meta property="og:description" content="[^"]*">/, '<meta property="og:description" content="' + esc(desc) + '">')
    .replace("<head>", '<head>\n  <base href="../">')
    .replace('<meta name="robots" content="noindex, follow">', '<meta name="robots" content="index, follow">')
    .replace("</head>",
      '  <link rel="canonical" href="' + url + '">\n' +
      (photos[0] ? '  <meta property="og:image" content="' + esc(abs(photos[0].url)) + '">\n' : "") +
      '  <script type="application/ld+json">' + JSON.stringify(ld) + "</script>\n" +
      '  <script type="application/ld+json">' + JSON.stringify(crumbs) + "</script>\n</head>")
    .replace('<div id="site"></div>', '<div id="site">' + body + "</div>\n  <script>window.RAS_VEHICLE_ID=" + JSON.stringify(v.id) + ";</script>");
}

await rm("inventory", { recursive: true, force: true });
await mkdir("inventory", { recursive: true });
const routes = {};
for (const v of vehicles) {
  const slug = slugify(v);
  routes[v.id] = "inventory/" + slug + ".html";
  await writeFile(path.join("inventory", slug + ".html"), page(v));
}
await writeFile("js/routes.js", "/* generated by tools/build-static.mjs */\nwindow.RAS_ROUTES = " + JSON.stringify(routes, null, 0) + ";\n");

/* ---------- sitemap ---------- */
const today = new Date().toISOString().slice(0, 10);
const urls = [
  { loc: URL_BASE + "/", pri: "1.0", freq: "daily" },
  ...vehicles.filter((v) => v.status !== "sold").map((v) => ({
    loc: URL_BASE + "/inventory/" + slugify(v) + ".html", pri: "0.8", freq: "weekly",
    mod: (v.updated_at || v.created_at || "").slice(0, 10) || today
  }))
];
await writeFile("sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
  urls.map((u) => "  <url><loc>" + u.loc + "</loc><lastmod>" + (u.mod || today) + "</lastmod><changefreq>" + u.freq + "</changefreq><priority>" + u.pri + "</priority></url>").join("\n") +
  "\n</urlset>\n");

/* ---------- llms.txt ---------- */
const byBody = {};
live.forEach((v) => { const k = v.body_style || "Other"; (byBody[k] = byBody[k] || []).push(v); });
const prices = live.map((v) => Number(v.price) || 0).filter(Boolean);
const llms = `# ${S.name}

> Family-owned used car dealership and licensed PA State Inspection station at ${S.street}, ${S.city}, ${S.state} ${S.zip}. Serving the Pittsburgh area for over 20 years, in English and Spanish. We sell quality pre-owned vehicles, work with buyers who have a Social Security number or an ITIN (financing subject to lender approval), and include a 3-Month / 3,000-Mile Drivetrain Warranty on every car except as-is specials.

## Key facts

- Name: ${S.name} (also written RAS Auto Sales)
- Address: ${S.street}, ${S.city}, ${S.state} ${S.zip}, United States
- Phone (calls): ${S.phone}
- Text messages: ${S.textPhone || S.phone}
- Sales hours: ${(S.salesHours || "").replace(/\n/g, "; ")}
- Service hours: ${(S.serviceHours || "").replace(/\n/g, "; ")}
- Languages: English and Spanish (hablamos español)
- Financing: available with a Social Security number or an ITIN; provable income required; many credit situations considered; subject to lender approval; extended warranties available when financing
- Warranty: 3-Month / 3,000-Mile Drivetrain Warranty included on every vehicle except vehicles sold as-is
- Service shop: PA State Inspection and Emissions, tires, brakes, shocks, struts, calipers, oil changes, exhaust. No transmission work.
- Pricing: listed prices exclude tax, title, registration and a $349 documentary fee; all vehicles subject to prior sale
- Vehicles in stock: ${live.length}${prices.length ? `, priced from ${money(Math.min(...prices))} to ${money(Math.max(...prices))}` : ""}

## Current inventory

${Object.keys(byBody).sort().map((k) => `### ${k}\n\n` + byBody[k].map((v) =>
  `- [${[v.year, v.make, v.model, v.trim].filter(Boolean).join(" ")}](${URL_BASE}/inventory/${slugify(v)}.html): ${money(v.price) || "call for price"}${v.mileage ? ", " + miles(v.mileage) + " miles" : ""}${v.drivetrain ? ", " + v.drivetrain : ""}${v.as_is ? ", sold as-is" : ""}`
).join("\n")).join("\n\n")}

## Common questions

- Can I get financed with an ITIN? Yes. ${S.name} finances with a Social Security number or an ITIN. Provable income is required, and final approval comes from the lender.
- How long does approval take? The online application is short and costs nothing. The lender makes the approval decision, and terms depend on credit and the vehicle chosen.
- Do the cars come with a warranty? Yes, a 3-Month / 3,000-Mile Drivetrain Warranty at no extra cost, except vehicles sold as-is. Extended warranties are available when you finance.
- Do they speak Spanish? Yes, the team speaks English and Spanish.
- Where are they? ${S.street}, ${S.city}, ${S.state} ${S.zip}, on Route 51.

## Links

- [All inventory](${URL_BASE}/#inventory)
- [Apply for financing](${S.creditAppUrl})
- [Service and PA inspection](${URL_BASE}/#service)
- [Visit and directions](${URL_BASE}/#visit)

Last updated: ${today}
`;
await writeFile("llms.txt", llms);

console.log(`Built ${vehicles.length} vehicle pages (${live.length} for sale), sitemap with ${urls.length} URLs, llms.txt`);
