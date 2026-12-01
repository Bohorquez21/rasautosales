/*
  VIN tools: validation, decode (free NHTSA vPIC API, offline fallback),
  and reading a VIN barcode from a photo.
*/
(function () {
  const RAS = (window.RAS = window.RAS || {});

  const TRANS = { A:1,B:2,C:3,D:4,E:5,F:6,G:7,H:8,J:1,K:2,L:3,M:4,N:5,P:7,R:9,S:2,T:3,U:4,V:5,W:6,X:7,Y:8,Z:9 };
  const WEIGHTS = [8,7,6,5,4,3,2,10,0,9,8,7,6,5,4,3,2];
  const YEAR_CODES = "ABCDEFGHJKLMNPRSTVWXY123456789";

  // Common manufacturer codes (first 3 chars, then first 2) for offline decode.
  const WMI3 = {
    "1G1":"Chevrolet","1GC":"Chevrolet","1GN":"Chevrolet","2G1":"Chevrolet","3GN":"Chevrolet","3GC":"Chevrolet","3G1":"Chevrolet","KL7":"Chevrolet","KL8":"Chevrolet","1GB":"Chevrolet",
    "1GT":"GMC","1GK":"GMC","2GK":"GMC","3GK":"GMC","3GT":"GMC","1GY":"Cadillac","1G6":"Cadillac","5GA":"Buick","1G4":"Buick","KL4":"Buick","LRB":"Buick",
    "1FA":"Ford","1FB":"Ford","1FC":"Ford","1FD":"Ford","1FM":"Ford","1FT":"Ford","2FM":"Ford","2FT":"Ford","3FA":"Ford","3FM":"Ford","1LN":"Lincoln","2LM":"Lincoln","5LM":"Lincoln",
    "1C3":"Chrysler","2C3":"Chrysler","2C4":"Chrysler","1C4":"Jeep","1J4":"Jeep","1J8":"Jeep","1C6":"Ram","3C6":"Ram","3C7":"Ram","1D7":"Dodge","2D3":"Dodge","2B3":"Dodge","3D7":"Dodge","2C7":"Dodge","3C4":"Chrysler",
    "1HG":"Honda","2HG":"Honda","5J6":"Honda","5FN":"Honda","2HK":"Honda","JHM":"Honda","19X":"Honda","19U":"Acura","JH4":"Acura","5J8":"Acura",
    "4T1":"Toyota","4T3":"Toyota","4T4":"Toyota","5TD":"Toyota","5TF":"Toyota","2T1":"Toyota","2T3":"Toyota","JTD":"Toyota","JTE":"Toyota","JTM":"Toyota","JTN":"Toyota","JTK":"Scion","JTH":"Lexus","2T2":"Lexus","JTJ":"Lexus","58A":"Lexus",
    "1N4":"Nissan","1N6":"Nissan","3N1":"Nissan","3N6":"Nissan","5N1":"Nissan","JN1":"Nissan","JN8":"Nissan","JNK":"Infiniti","5N3":"Infiniti",
    "KM8":"Hyundai","5NM":"Hyundai","5NP":"Hyundai","KMH":"Hyundai","KND":"Kia","KNA":"Kia","5XY":"Kia","5XX":"Kia","3KP":"Kia",
    "JM1":"Mazda","JM3":"Mazda","3MZ":"Mazda","JF1":"Subaru","JF2":"Subaru","4S3":"Subaru","4S4":"Subaru","JA3":"Mitsubishi","JA4":"Mitsubishi","ML3":"Mitsubishi",
    "WBA":"BMW","WBS":"BMW","5UX":"BMW","5UJ":"BMW","WMW":"MINI","WDD":"Mercedes-Benz","WDB":"Mercedes-Benz","WDC":"Mercedes-Benz","4JG":"Mercedes-Benz","W1K":"Mercedes-Benz","W1N":"Mercedes-Benz",
    "WAU":"Audi","WA1":"Audi","WVW":"Volkswagen","WVG":"Volkswagen","3VW":"Volkswagen","1VW":"Volkswagen","YV1":"Volvo","YV4":"Volvo","SAL":"Land Rover","SAJ":"Jaguar","5YJ":"Tesla","7SA":"Tesla",
    "1HD":"Harley-Davidson","JYA":"Yamaha","JKA":"Kawasaki","JS1":"Suzuki","JH2":"Honda","4XA":"Polaris","3NS":"Polaris","4JG":"Mercedes-Benz"
  };

  function clean(v) { return String(v || "").toUpperCase().replace(/[^A-Z0-9]/g, "").replace(/[IOQ]/g, (c) => ({ I: "1", O: "0", Q: "0" }[c])); }

  function checkDigitOk(vin) {
    if (vin.length !== 17) return false;
    let sum = 0;
    for (let i = 0; i < 17; i++) {
      const ch = vin[i];
      const val = /\d/.test(ch) ? +ch : TRANS[ch];
      if (val === undefined) return false;
      sum += val * WEIGHTS[i];
    }
    const r = sum % 11;
    return vin[8] === (r === 10 ? "X" : String(r));
  }

  function offlineYear(vin) {
    const idx = YEAR_CODES.indexOf(vin[9]);
    if (idx < 0) return null;
    let y = 1980 + idx;
    const maxYear = new Date().getFullYear() + 1;
    // 2010+ North American VINs have a letter in position 7.
    if (/[A-Z]/.test(vin[6]) && y + 30 <= maxYear) y += 30;
    return y;
  }

  function titleCase(s) {
    if (!s) return "";
    const keepUpper = { BMW: 1, GMC: 1, MINI: 1, AMC: 1 };
    return String(s).split(/(\s|-)/).map((w) =>
      keepUpper[w.toUpperCase()] ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()
    ).join("");
  }

  function mapBody(bc) {
    const b = (bc || "").toLowerCase();
    if (!b) return "";
    if (b.includes("pickup")) return "Truck";
    if (b.includes("sport utility") || b.includes("crossover") || b.includes("suv")) return "SUV";
    if (b.includes("minivan")) return "Minivan";
    if (b.includes("van")) return "Van";
    if (b.includes("convertible") || b.includes("cabriolet")) return "Convertible";
    if (b.includes("coupe")) return "Coupe";
    if (b.includes("hatchback")) return "Hatchback";
    if (b.includes("wagon")) return "Wagon";
    if (b.includes("sedan") || b.includes("saloon")) return "Sedan";
    if (b.includes("motorcycle")) return "Motorcycle";
    if (b.includes("off-road") || b.includes("atv")) return "ATV";
    return bc;
  }

  function mapDrive(d) {
    const s = (d || "").toUpperCase();
    if (!s) return "";
    if (s.includes("AWD") || s.includes("ALL-WHEEL") || s.includes("ALL WHEEL")) return "AWD";
    if (s.includes("4WD") || s.includes("4X4") || s.includes("4-WHEEL") || s.includes("FOUR")) return "4WD";
    if (s.includes("FWD") || s.includes("FRONT")) return "FWD";
    if (s.includes("RWD") || s.includes("REAR")) return "RWD";
    return d;
  }

  function engineText(r) {
    const parts = [];
    const disp = parseFloat(r.DisplacementL);
    if (disp) parts.push(disp.toFixed(1) + "L");
    const cyl = parseInt(r.EngineCylinders, 10);
    if (cyl) {
      const cfg = (r.EngineConfiguration || "").toLowerCase();
      const letter = cfg.includes("v-shaped") ? "V" : cfg.includes("in-line") ? "I" : cfg.includes("horizontally") ? "H" : cfg.includes("w-shaped") ? "W" : "";
      parts.push(letter ? letter + cyl : cyl + "-Cyl");
    }
    if (/yes/i.test(r.Turbo || "")) parts.push("Turbo");
    const el = r.ElectrificationLevel || "";
    if (/hybrid/i.test(el)) parts.push(/plug/i.test(el) ? "Plug-In Hybrid" : "Hybrid");
    if (/BEV/i.test(el) || /electric/i.test(r.FuelTypePrimary || "") && !disp) return "Electric";
    return parts.join(" ");
  }

  function transText(r) {
    const style = r.TransmissionStyle || "";
    const spd = parseInt(r.TransmissionSpeeds, 10);
    if (!style) return "";
    if (/continuously/i.test(style) || /cvt/i.test(style)) return "CVT";
    const base = /manual/i.test(style) ? "Manual" : /dual|dct/i.test(style) ? "Dual-Clutch Automatic" : "Automatic";
    return spd ? spd + "-Speed " + base : base;
  }

  async function decodeNhtsa(vin) {
    const ctrl = typeof AbortController !== "undefined" ? new AbortController() : null;
    const t = ctrl ? setTimeout(() => ctrl.abort(), 9000) : null;
    try {
      const res = await fetch("https://vpic.nhtsa.dot.gov/api/vehicles/DecodeVinValuesExtended/" + vin + "?format=json", ctrl ? { signal: ctrl.signal } : {});
      if (!res.ok) throw new Error("HTTP " + res.status);
      const j = await res.json();
      const r = j.Results && j.Results[0];
      if (!r || !r.Make) throw new Error(r && r.ErrorText ? r.ErrorText : "No data for this VIN");
      const fuel = r.FuelTypePrimary || "";
      return {
        source: "nhtsa",
        warning: r.ErrorCode && r.ErrorCode !== "0" ? (r.ErrorText || "").split(";")[0] : "",
        fields: {
          year: parseInt(r.ModelYear, 10) || "",
          make: titleCase(r.Make),
          model: r.Model || "",
          trim: r.Trim || r.Series || "",
          body_style: mapBody(r.BodyClass),
          engine: engineText(r),
          transmission: transText(r),
          drivetrain: mapDrive(r.DriveType),
          fuel: /gasoline/i.test(fuel) ? "Gasoline" : fuel
        }
      };
    } finally { if (t) clearTimeout(t); }
  }

  function decodeOffline(vin) {
    const make = WMI3[vin.slice(0, 3)] || "";
    return {
      source: "offline",
      warning: "Could not reach the VIN database, so only year" + (make ? " and make were" : " was") + " filled in. Fill in the rest by hand." + (window.RAS.store && window.RAS.store.isDemo ? " (Expected in the demo preview link, which can't reach outside sites. The live site fills in everything.)" : ""),
      fields: { year: offlineYear(vin) || "", make }
    };
  }

  /* ---------- barcode from photo ---------- */
  let zxingP = null;
  function loadZxing() {
    if (window.ZXing) return Promise.resolve();
    zxingP = zxingP || new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/@zxing/library@0.21.3/umd/index.min.js";
      s.onload = res; s.onerror = () => rej(new Error("Scanner failed to load"));
      document.head.appendChild(s);
    });
    return zxingP;
  }
  function findVin(text) {
    const t = String(text || "").toUpperCase().replace(/\s/g, "");
    const m = t.match(/[A-HJ-NPR-Z0-9]{17}/g);
    if (!m) return null;
    return m.find(checkDigitOk) || m[0];
  }
  async function scanFromFile(file) {
    const url = URL.createObjectURL(file);
    try {
      if ("BarcodeDetector" in window) {
        try {
          const img = await createImageBitmap(file);
          const det = new window.BarcodeDetector({ formats: ["code_39", "code_128", "data_matrix", "qr_code", "pdf417"] });
          const codes = await det.detect(img);
          for (const c of codes) { const v = findVin(c.rawValue); if (v) return v; }
        } catch (e) { /* fall through to ZXing */ }
      }
      await loadZxing();
      const Z = window.ZXing;
      const hints = new Map();
      hints.set(Z.DecodeHintType.POSSIBLE_FORMATS, [Z.BarcodeFormat.CODE_39, Z.BarcodeFormat.CODE_128, Z.BarcodeFormat.DATA_MATRIX, Z.BarcodeFormat.QR_CODE, Z.BarcodeFormat.PDF_417]);
      hints.set(Z.DecodeHintType.TRY_HARDER, true);
      const reader = new Z.BrowserMultiFormatReader(hints);
      const result = await reader.decodeFromImageUrl(url);
      const v = findVin(result && result.getText());
      if (!v) throw new Error("Found a barcode, but it is not a VIN.");
      return v;
    } catch (e) {
      if (e && /NotFound/i.test(e.name || e.message || "")) throw new Error("No barcode found. Get closer, keep it straight and well lit, and try again.");
      throw e;
    } finally { URL.revokeObjectURL(url); }
  }

  RAS.vin = {
    clean,
    checkDigitOk,
    async decode(raw) {
      const vin = clean(raw);
      if (vin.length !== 17) throw new Error("A VIN has 17 characters. This one has " + vin.length + ".");
      let out;
      try { out = await decodeNhtsa(vin); }
      catch (e) { out = decodeOffline(vin); }
      if (!checkDigitOk(vin)) out.warning = (out.warning ? out.warning + " " : "") + "Double-check the VIN: the check digit does not match (normal for some imports).";
      return out;
    },
    scanFromFile,
    _offlineYear: offlineYear,
    _titleCase: titleCase
  };
})();
