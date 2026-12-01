/*
  Facebook Marketplace listing text, following the RAS Auto Sales templates.
  Rules: no emojis, no em dashes, no VIN in the listing body.
*/
(function () {
  const RAS = (window.RAS = window.RAS || {});

  const num = (n) => Number(String(n == null ? "" : n).replace(/[^\d.]/g, ""));
  const money = (n) => (n == null || n === "" || isNaN(num(n)) ? "" : "$" + num(n).toLocaleString("en-US", { maximumFractionDigits: 0 }));
  const miles = (n) => (n == null || n === "" || isNaN(num(n)) ? "" : num(n).toLocaleString("en-US"));

  function scrub(text) {
    return String(text || "")
      .replace(/[—–]/g, "-")
      .replace(/--/g, "-")
      .replace(/[\u{1F000}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, "")
      .replace(/[ \t]+\n/g, "\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim();
  }

  function name(v, withDrive) {
    const parts = [v.year, v.make, v.model, v.trim];
    const t = (v.trim || "").toUpperCase();
    if (withDrive && v.drivetrain && !t.includes(v.drivetrain.toUpperCase())) parts.push(v.drivetrain);
    return parts.filter(Boolean).join(" ");
  }

  function lines(text) {
    return String(text || "").split(/\n/).map((s) => s.replace(/^\s*[-*•]\s*/, "").trim()).filter(Boolean);
  }

  function suggestDescriptors(v) {
    const out = [];
    const body = (v.body_style || "").toLowerCase();
    const drive = (v.drivetrain || "").toUpperCase();
    const eng = (v.engine || "").toLowerCase();
    if (body === "truck") out.push("Tough", "Work Ready");
    else if (body === "suv") out.push("Spacious", "Family Friendly");
    else if (body === "sedan") out.push("Reliable", "Fuel Efficient");
    else if (body === "coupe" || body === "convertible") out.push("Sporty", "Fun to Drive");
    else if (body === "minivan" || body === "van") out.push("Roomy", "Family Ready");
    else if (body === "hatchback") out.push("Practical", "Fuel Efficient");
    else out.push("Reliable", "Clean");
    if (drive === "AWD" || drive === "4WD") out.push("All-Weather Ready");
    else if (eng.includes("hybrid")) out.push("Great on Gas");
    else if (eng.includes("turbo")) out.push("Turbocharged");
    else out.push("Ready to Drive");
    return out.slice(0, 3);
  }

  function standard(v, s) {
    const d = (v.descriptors || []).map((x) => (x || "").trim()).filter(Boolean);
    const title = name(v, true) + (d.length ? " - " + d.join(" • ") : "");
    const specs = [
      ["Mileage", v.mileage != null && v.mileage !== "" ? miles(v.mileage) + " miles" : ""],
      ["Engine", v.engine], ["Transmission", v.transmission], ["Drivetrain", v.drivetrain],
      ["Body Style", v.body_style], ["Trim", v.trim]
    ].filter(([, val]) => val).map(([k, val]) => k + ": " + val);

    const feats = lines(v.features);
    const title_status = (v.title_status || "Clean").trim();
    const titleLine = /^clean$/i.test(title_status) ? "Clean title" : title_status + " title";
    if (!feats.some((f) => /title/i.test(f))) feats.push(titleLine);

    const out = [
      title,
      "Price: " + money(v.price) + " (Plus taxes & applicable fees)",
      ...specs,
      "FINANCING AVAILABLE",
      "",
      "Why buy from us?",
      s.whyBuy,
      "",
      "What's included:",
      ...feats
    ];
    if (v.description && v.description.trim()) out.push("", v.description.trim());
    out.push(
      "",
      "For more information or if you're interested in financing this vehicle, give me a call or a text at " + (s.listingPhone || s.phone),
      [s.listingContact, s.name].filter(Boolean).join(", "),
      [s.street, s.city].filter(Boolean).join(", ") + ", " + stateName(s.state) + " " + s.zip,
      "¡HABLAMOS ESPAÑOL TAMBIÉN!"
    );
    return scrub(out.join("\n"));
  }

  function asIs(v, s) {
    const n = name(v, false);
    const p = money(v.price);
    const intro = v.description && v.description.trim()
      ? v.description.trim()
      : "Project vehicle for a mechanic, flipper or parts buyer. Starts and runs but needs work. Issues shown in photos. Price is firm, sold exactly as it sits.";
    const specs = [
      [v.year, v.make, v.model, v.body_style].filter(Boolean).join(" "),
      v.engine, v.drivetrain,
      v.mileage != null && v.mileage !== "" ? miles(v.mileage) + "+ miles" : "",
      (v.title_status || "Clean") + " title"
    ].filter(Boolean).join(" | ");
    const feats = lines(v.features);
    const out = [
      n + " | " + p + " | SOLD AS-IS",
      p + " CASH. AS-IS, NO WARRANTY.",
      "",
      intro,
      "",
      "Specs: " + specs,
      "",
      "Please read before you message:",
      "SOLD AS-IS, NO WARRANTY of any kind, written or implied",
      "Runs, but needs mechanical work (see photos)",
      "Not a daily driver as it sits; plan to tow or fix first",
      "No financing on this one, cash only",
      "Welcome to come look and hear it run before buying"
    ];
    if (feats.length) out.push("", "Features:", ...feats);
    out.push(
      "",
      s.name,
      [shortStreet(s.street), s.city].filter(Boolean).join(", ") + ", " + s.state + " " + s.zip,
      "Call or text: " + (s.listingPhone || s.phone),
      "Se habla español. ¡Vendido tal como está, sin garantía!"
    );
    return scrub(out.join("\n"));
  }

  function stateName(st) { return { PA: "Pennsylvania", OH: "Ohio", WV: "West Virginia", NY: "New York", NJ: "New Jersey", MD: "Maryland" }[st] || st; }
  function shortStreet(st) { return String(st || "").replace(/\bBoulevard\b/i, "Blvd").replace(/\bStreet\b/i, "St").replace(/\bAvenue\b/i, "Ave").replace(/\bRoad\b/i, "Rd"); }

  RAS.listing = {
    facebook(v, settings) { return v.as_is ? asIs(v, settings) : standard(v, settings); },
    name,
    money,
    miles,
    suggestDescriptors,
    lines
  };
})();
