/* Small shared UI helpers (no browser alert/confirm: they are blocked in some frames). */
(function () {
  const RAS = (window.RAS = window.RAS || {});

  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  let toastTimer = null;
  function toast(msg) {
    let el = document.getElementById("toast");
    if (!el) { el = document.createElement("div"); el.id = "toast"; document.body.appendChild(el); }
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => el.classList.remove("show"), 2600);
  }

  function modal({ title, text, body, buttons }) {
    return new Promise((resolve) => {
      const back = document.createElement("div");
      back.className = "modal-back";
      back.innerHTML =
        '<div class="modal" role="dialog" aria-modal="true">' +
        '<div class="modal-head"><h2>' + esc(title) + "</h2>" + (text ? "<p>" + esc(text) + "</p>" : "") + "</div>" +
        (body ? '<div class="modal-body"></div>' : "") +
        '<div class="modal-foot"></div></div>';
      if (body) {
        const b = back.querySelector(".modal-body");
        typeof body === "string" ? (b.innerHTML = body) : b.appendChild(body);
      }
      const foot = back.querySelector(".modal-foot");
      const close = (val) => { back.remove(); document.removeEventListener("keydown", onKey); resolve(val); };
      (buttons || [{ label: "OK", value: true, cls: "btn-primary" }]).forEach((bt) => {
        const el = document.createElement("button");
        el.className = "btn " + (bt.cls || "");
        el.textContent = bt.label;
        el.addEventListener("click", async () => {
          if (bt.onClick) { const keep = await bt.onClick(el, back); if (keep === false) return; }
          close(bt.value);
        });
        foot.appendChild(el);
      });
      const onKey = (e) => { if (e.key === "Escape") close(null); };
      document.addEventListener("keydown", onKey);
      back.addEventListener("click", (e) => { if (e.target === back) close(null); });
      document.body.appendChild(back);
      const first = foot.querySelector(".btn-primary") || foot.querySelector("button");
      if (first) first.focus();
    });
  }

  function confirmBox(title, text, okLabel, danger) {
    return modal({
      title, text,
      buttons: [
        { label: "Cancel", value: false },
        { label: okLabel || "Confirm", value: true, cls: danger ? "btn-primary" : "btn-dark" }
      ]
    });
  }

  async function copyText(text, fallbackEl) {
    try { await navigator.clipboard.writeText(text); return true; }
    catch (e) {
      if (fallbackEl) {
        fallbackEl.focus(); fallbackEl.select();
        try { if (document.execCommand("copy")) return true; } catch (e2) {}
      }
      return false;
    }
  }

  const PLACEHOLDER = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 300"><rect width="400" height="300" fill="#e9ecf1"/>' +
    '<path d="M70 190c0-12 6-22 18-26l38-12 30-34c8-9 19-14 31-14h70c12 0 23 6 30 15l26 33 34 8c14 3 23 15 23 29v12c0 6-5 11-11 11h-16" fill="none" stroke="#b8bfca" stroke-width="10" stroke-linecap="round" stroke-linejoin="round"/>' +
    '<path d="M98 212H82c-7 0-12-5-12-12v-10M152 212h104" fill="none" stroke="#b8bfca" stroke-width="10" stroke-linecap="round"/>' +
    '<circle cx="125" cy="212" r="24" fill="none" stroke="#b8bfca" stroke-width="10"/><circle cx="282" cy="212" r="24" fill="none" stroke="#b8bfca" stroke-width="10"/>' +
    '<text x="200" y="270" text-anchor="middle" font-family="Arial" font-size="18" font-weight="700" fill="#9aa3b0">PHOTOS COMING SOON</text></svg>'
  );

  /* Resize + compress a photo in the browser before upload (keeps the site fast). */
  async function compressImage(file, maxSide, quality) {
    maxSide = maxSide || 1600; quality = quality || 0.82;
    let src;
    try { src = await createImageBitmap(file, { imageOrientation: "from-image" }); }
    catch (e) {
      src = await new Promise((res, rej) => {
        const img = new Image();
        img.onload = () => res(img); img.onerror = () => rej(new Error("Could not read " + file.name));
        img.src = URL.createObjectURL(file);
      });
    }
    const w = src.width, h = src.height;
    const scale = Math.min(1, maxSide / Math.max(w, h));
    const cw = Math.round(w * scale), ch = Math.round(h * scale);
    const canvas = document.createElement("canvas");
    canvas.width = cw; canvas.height = ch;
    canvas.getContext("2d").drawImage(src, 0, 0, cw, ch);
    return await new Promise((res) => canvas.toBlob(res, "image/jpeg", quality));
  }

  function statusBadge(v) {
    const s = v.status || "draft";
    const label = { available: "Available", pending: "Sale pending", sold: "Sold", draft: "Draft" }[s] || s;
    return '<span class="badge b-' + s + '">' + label + "</span>";
  }

  const ICON = {
    search: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
    plus: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    camera: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/></svg>',
    barcode: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6v12M7 6v12M11 6v12M14 6v12M17 6v12M20 6v12"/></svg>'
  };

  RAS.ui = { esc, toast, modal, confirmBox, copyText, PLACEHOLDER, compressImage, statusBadge, ICON };
})();
