/*
  Data layer. Same API in demo mode (IndexedDB in this browser)
  and live mode (Supabase: database, login and photo storage).
*/
(function () {
  const C = window.SITE_CONFIG;
  const RAS = (window.RAS = window.RAS || {});
  const isDemo = !(C.supabaseUrl && C.supabaseAnonKey);
  let sb = null;

  /* ---------- helpers ---------- */
  function uid() {
    try { return crypto.randomUUID(); } catch (e) {
      return "id-" + Date.now().toString(36) + Math.random().toString(36).slice(2, 10);
    }
  }
  function nowIso() { return new Date().toISOString(); }

  /* ---------- demo storage (IndexedDB with in-memory fallback) ---------- */
  const mem = {};
  let dbp = null;
  function openIdb() {
    return new Promise((resolve, reject) => {
      try {
        const r = indexedDB.open("ras-demo-v2", 1);
        r.onupgradeneeded = () => r.result.createObjectStore("kv");
        r.onsuccess = () => resolve(r.result);
        r.onerror = () => reject(r.error);
      } catch (e) { reject(e); }
    });
  }
  async function kvGet(k) {
    try {
      dbp = dbp || openIdb();
      const db = await dbp;
      return await new Promise((res, rej) => {
        const q = db.transaction("kv").objectStore("kv").get(k);
        q.onsuccess = () => res(q.result === undefined ? mem[k] : q.result);
        q.onerror = () => rej(q.error);
      });
    } catch (e) { return mem[k]; }
  }
  async function kvSet(k, v) {
    mem[k] = v;
    try {
      dbp = dbp || openIdb();
      const db = await dbp;
      await new Promise((res, rej) => {
        const tx = db.transaction("kv", "readwrite");
        tx.objectStore("kv").put(v, k);
        tx.oncomplete = res;
        tx.onerror = () => rej(tx.error);
      });
    } catch (e) { /* memory only */ }
  }

  const SEED = window.RAS_SEED || [];

  async function demoVehicles() {
    let list = await kvGet("vehicles");
    if (!Array.isArray(list)) {
      list = SEED.map((v, i) => ({
        ...v, id: "demo-" + (v.stock || i),
        created_at: new Date(Date.now() - i * 86400000).toISOString(),
        updated_at: nowIso(), sold_at: v.sold_at || null
      }));
      await kvSet("vehicles", list);
    }
    return list;
  }

  /* ---------- Supabase ---------- */
  function loadScript(src) {
    return new Promise((res, rej) => {
      const s = document.createElement("script");
      s.src = src; s.onload = res; s.onerror = () => rej(new Error("Could not load " + src));
      document.head.appendChild(s);
    });
  }
  async function client() {
    if (sb) return sb;
    if (!window.supabase) {
      await loadScript("https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/dist/umd/supabase.min.js");
    }
    sb = window.supabase.createClient(C.supabaseUrl, C.supabaseAnonKey);
    return sb;
  }
  function check(res) {
    if (res.error) throw new Error(res.error.message);
    return res.data;
  }

  /* ---------- demo login (session only) ---------- */
  let demoUser = null;
  function demoSessionGet() {
    try { return sessionStorage.getItem("ras-demo-user") || demoUser; } catch (e) { return demoUser; }
  }
  function demoSessionSet(v) {
    demoUser = v;
    try { v ? sessionStorage.setItem("ras-demo-user", v) : sessionStorage.removeItem("ras-demo-user"); } catch (e) {}
  }

  const clean = (v) => {
    const out = { ...v };
    /* Every integer column: an empty admin field has to reach Postgres as null,
       not as "", or the upsert is rejected. */
    ["year", "mileage", "mpg_city", "mpg_hwy", "seats",
     "cfx_owners", "cfx_accident_count", "cfx_service"].forEach((k) => {
      const n = parseInt(out[k], 10);
      out[k] = out[k] === "" || out[k] == null || isNaN(n) ? null : n;
    });
    out.price = out.price === "" || out.price == null ? null : Number(out.price);
    /* Date columns reject "" the same way integer columns do. */
    ["cfx_checked"].forEach((k) => { if (out[k] === "") out[k] = null; });
    return out;
  };

  RAS.store = {
    isDemo,
    uid,

    async session() {
      if (isDemo) { const u = demoSessionGet(); return u ? { email: u } : null; }
      const c = await client();
      const s = check(await c.auth.getSession()).session;
      return s ? { email: s.user.email } : null;
    },
    async signIn(email, password) {
      if (isDemo) {
        if (!email) throw new Error("Enter any email to try the demo.");
        demoSessionSet(email); return { email };
      }
      const c = await client();
      const d = check(await c.auth.signInWithPassword({ email, password }));
      return { email: d.user.email };
    },
    async signOut() {
      if (isDemo) { demoSessionSet(null); return; }
      const c = await client(); await c.auth.signOut();
    },

    /* includeDrafts=true for admin. Public pages never see drafts. */
    async listVehicles(includeDrafts) {
      let list;
      if (isDemo) list = await demoVehicles();
      else {
        const c = await client();
        let q = c.from("vehicles").select("*").order("created_at", { ascending: false });
        if (!includeDrafts) q = q.neq("status", "draft");
        list = check(await q);
      }
      if (!includeDrafts) list = list.filter((v) => v.status !== "draft");
      return list.slice().sort((a, b) => (b.created_at || "").localeCompare(a.created_at || ""));
    },
    async getVehicle(id) {
      if (isDemo) return (await demoVehicles()).find((v) => v.id === id) || null;
      const c = await client();
      return check(await c.from("vehicles").select("*").eq("id", id).maybeSingle());
    },
    async saveVehicle(v) {
      v = clean(v);
      v.updated_at = nowIso();
      if (v.status === "sold" && !v.sold_at) v.sold_at = nowIso();
      if (v.status !== "sold") v.sold_at = null;
      if (isDemo) {
        const list = await demoVehicles();
        if (!v.id) { v.id = uid(); v.created_at = nowIso(); list.unshift(v); }
        else {
          const i = list.findIndex((x) => x.id === v.id);
          if (i >= 0) list[i] = v; else list.unshift(v);
        }
        await kvSet("vehicles", list);
        return v;
      }
      const c = await client();
      const row = { ...v };
      if (!row.id) delete row.id;
      if (!row.created_at) delete row.created_at;
      return check(await c.from("vehicles").upsert(row).select().single());
    },
    async deleteVehicle(id) {
      if (isDemo) {
        const list = (await demoVehicles()).filter((v) => v.id !== id);
        await kvSet("vehicles", list); return;
      }
      const c = await client();
      const v = await this.getVehicle(id);
      check(await c.from("vehicles").delete().eq("id", id));
      const paths = ((v && v.photos) || []).flatMap((p) => [p.path, p.thumbPath]).filter(Boolean);
      if (paths.length) await c.storage.from(C.photoBucket).remove(paths);
    },

    /* { full, thumb } blobs -> { url, path, thumb, thumbPath } */
    async uploadPhoto(full, thumb) {
      if (isDemo) {
        const toUrl = (blob) => new Promise((res, rej) => {
          const r = new FileReader();
          r.onload = () => res(r.result); r.onerror = () => rej(r.error);
          r.readAsDataURL(blob);
        });
        return { url: await toUrl(full), path: null, thumb: thumb ? await toUrl(thumb) : null, thumbPath: null };
      }
      const c = await client();
      const base = new Date().toISOString().slice(0, 7) + "/" + uid();
      const put = async (path, blob) => {
        check(await c.storage.from(C.photoBucket).upload(path, blob, { contentType: "image/jpeg", cacheControl: "31536000" }));
        return c.storage.from(C.photoBucket).getPublicUrl(path).data.publicUrl;
      };
      const url = await put(base + ".jpg", full);
      const out = { url, path: base + ".jpg", thumb: null, thumbPath: null };
      if (thumb) { out.thumb = await put(base + "-t.jpg", thumb); out.thumbPath = base + "-t.jpg"; }
      return out;
    },

    /* Free up storage: sold more than `days` ago -> keep only the cover thumbnail. Live mode only. */
    async cleanupSoldPhotos(days) {
      if (isDemo) return 0;
      const c = await client();
      const cutoff = new Date(Date.now() - (days || 30) * 86400000).toISOString();
      const rows = check(await c.from("vehicles").select("id, photos").eq("status", "sold").lt("sold_at", cutoff));
      let removed = 0;
      for (const r of rows || []) {
        const ph = r.photos || [];
        if (!ph.length) continue;
        const cover = ph[0];
        const keep = cover.thumb ? [{ url: cover.thumb, path: cover.thumbPath, thumb: cover.thumb, thumbPath: cover.thumbPath }] : [];
        const drop = ph.flatMap((p, i) => (i === 0 && cover.thumb ? [p.path] : [p.path, p.thumbPath])).filter(Boolean);
        if (!drop.length) continue;
        await c.storage.from(C.photoBucket).remove(drop);
        check(await c.from("vehicles").update({ photos: keep }).eq("id", r.id));
        removed += drop.length;
      }
      return removed;
    },

    async exportBackup() {
      const vehicles = await this.listVehicles(true);
      const settings = await this.getSettings();
      return { exported_at: nowIso(), source: isDemo ? "demo" : C.supabaseUrl, settings, vehicles };
    },

    async getSettings() {
      let saved = null;
      if (isDemo) saved = await kvGet("settings");
      else {
        const c = await client();
        const row = check(await c.from("settings").select("data").eq("id", 1).maybeSingle());
        saved = row && row.data;
      }
      return { ...C.dealer, ...(saved || {}) };
    },
    async saveSettings(s) {
      if (isDemo) { await kvSet("settings", s); return s; }
      const c = await client();
      check(await c.from("settings").upsert({ id: 1, data: s }));
      return s;
    },

    async resetDemo() {
      if (!isDemo) return;
      await kvSet("vehicles", undefined);
      await kvSet("settings", undefined);
      delete mem.vehicles; delete mem.settings;
    }
  };
})();
