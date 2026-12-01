/* Katalog Tema — Kapulaga Planner
 * Sumber data: Google Sheet (utama) -> localStorage (cache) -> snapshot (cadangan)
 */
(function () {
  "use strict";

  var CONFIG = window.KATALOG_CONFIG;
  var PLACEHOLDER = "assets/img/placeholder.svg";

  var GAYA_ORDER = [
    "Minimalist Elegant",
    "Minimalist Aesthetic",
    "Vintage",
    "Minimalist",
    "Islamic Motion",
    "Syar'i",
  ];

  /* ---------- util ---------- */
  function $(sel) { return document.querySelector(sel); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function store(key, val) {
    try {
      if (val === undefined) return localStorage.getItem(key);
      if (val === null) localStorage.removeItem(key);
      else localStorage.setItem(key, val);
    } catch (e) { /* mode privat */ }
    return null;
  }

  /* Variante ringan -300x300 untuk gambar WordPress */
  function lightImg(u) {
    if (!u) return "";
    try {
      var url = new URL(u, location.href);
      if (url.origin !== location.origin && !/wp-content\/uploads/.test(url.pathname)) return u;
      if (/-\d+x\d+\.[a-z]+$/i.test(url.pathname)) return u;
      url.pathname = url.pathname.replace(/(\.(png|jpe?g|webp))$/i, "-300x300$1");
      return url.href;
    } catch (e) { return u; }
  }

  /* ---------- parser CSV (RFC4180 sederhana) ---------- */
  function parseCSV(text) {
    var rows = [], row = [], cur = "", inQ = false, i, c;
    for (i = 0; i < text.length; i++) {
      c = text[i];
      if (inQ) {
        if (c === '"') {
          if (text[i + 1] === '"') { cur += '"'; i++; }
          else inQ = false;
        } else cur += c;
      } else if (c === '"') inQ = true;
      else if (c === ",") { row.push(cur); cur = ""; }
      else if (c === "\n") { row.push(cur); rows.push(row); row = []; cur = ""; }
      else if (c !== "\r") cur += c;
    }
    if (cur !== "" || row.length) { row.push(cur); rows.push(row); }
    return rows;
  }

  function normGaya(v) {
    var s = String(v || "").trim();
    if (!s) return "Lainnya";
    var l = s.toLowerCase();
    if (l.indexOf("elegant") >= 0) return "Minimalist Elegant";
    if (l.indexOf("aesthetic") >= 0) return "Minimalist Aesthetic";
    if (l.indexOf("islamic") >= 0) return "Islamic Motion";
    if (l.indexOf("syar") >= 0) return "Syar'i";
    if (l.indexOf("vintage") >= 0) return "Vintage";
    if (l.indexOf("minimal") >= 0) return "Minimalist";
    return s;
  }
  function isAktif(v) {
    var s = String(v || "").trim().toLowerCase();
    if (!s) return true;
    return !/^(tidak|no|false|0|hide|sembunyi)/.test(s);
  }

  function normalizeItems(matrix) {
    if (!matrix || matrix.length < 2) return [];
    var head = matrix[0].map(function (h) { return String(h).trim().toLowerCase(); });
    function col(name) { return head.indexOf(name); }
    var cSlug = col("slug"), cNama = col("nama"), cGaya = col("gaya"), cFoto = col("foto"),
        cImg = col("gambar"), cDemo = col("demo"), cAktif = col("aktif"), cUrut = col("urutan");
    if (cNama < 0 && cDemo < 0) return [];

    var items = [], seen = {};
    for (var r = 1; r < matrix.length; r++) {
      var row = matrix[r];
      if (!row || row.every(function (x) { return !String(x).trim(); })) continue;
      function get(i) { return i >= 0 && row[i] ? String(row[i]).trim() : ""; }
      var demo = get(cDemo);
      var slug = get(cSlug) || (demo ? demo.replace(/\/+$/, "").split("/").pop() : "") ||
                 get(cNama).toLowerCase().replace(/[^a-z0-9]+/g, "-");
      if (!slug || !demo) continue;
      if (seen[slug]) continue;
      seen[slug] = 1;
      var urut = parseInt(get(cUrut), 10);
      items.push({
        slug: slug,
        nama: get(cNama) || slug,
        gaya: normGaya(get(cGaya)),
        foto: /tanpa/i.test(get(cFoto)) ? "Tanpa Foto" : "Dengan Foto",
        gambar: get(cImg),
        demo: demo,
        aktif: isAktif(get(cAktif)),
        urutan: isNaN(urut) ? items.length + 1 : urut,
      });
    }
    return items;
  }

  /* ---------- state ---------- */
  var state = { q: "", gaya: "Semua", foto: "Semua" };
  var selected = null; // slug tema terpilih (klien hanya boleh memilih satu)
  var items = [];
  var bySlug = {};

  try {
    var saved = JSON.parse(store(CONFIG.PILIH_KEY) || "null");
    selected = typeof saved === "string" ? saved : null;
  } catch (e) { selected = null; }

  function saveSelected() { store(CONFIG.PILIHK_KEY, JSON.stringify(selected)); }

  /* ---------- render ---------- */
  function cardHTML(it) {
    var isSel = selected === it.slug;
    var img = lightImg(it.gambar) || PLACEHOLDER;
    return (
      '<article class="card' + (isSel ? " selected" : "") + '" data-slug="' + esc(it.slug) + '">' +
        '<div class="thumb">' +
          '<img loading="lazy" decoding="async" width="300" height="300" alt="Preview tema ' + esc(it.nama) + '" src="' + esc(img) + '"' + (it.gambar ? ' data-full="' + esc(it.gambar) + '"' : "") + ">" +
          '<span class="badge">' + (it.foto === "Tanpa Foto" ? "Tanpa Foto" : "Dengan Foto") + "</span>" +
        "</div>" +
        '<div class="card-body">' +
          '<h3 class="card-title">' + esc(it.nama) + "</h3>" +
          '<span class="chip">' + esc(it.gaya) + "</span>" +
        "</div>" +
        '<div class="card-actions">' +
          '<button type="button" class="btn pick' + (isSel ? " on" : "") + '" aria-pressed="' + (isSel ? "true" : "false") + '">' +
            (isSel ? "&#10003; Dipilih" : "Pilih") +
          "</button>" +
          '<a class="btn demo" href="' + esc(it.demo) + '" target="_blank" rel="noopener">Demo <span aria-hidden="true">&#8599;</span></a>' +
        "</div>" +
      "</article>"
    );
  }

  function applyImgFallback(gridEl) {
    var imgs = gridEl.querySelectorAll("img[data-full]");
    Array.prototype.forEach.call(imgs, function (img) {
      img.addEventListener("error", function () {
        var full = img.getAttribute("data-full");
        if (full && img.getAttribute("src") !== full) { img.src = full; }
        else { img.src = PLACEHOLDER; }
      });
    });
  }

  function gayaList() {
    var found = {};
    items.forEach(function (i) { found[i.gaya] = 1; });
    var list = GAYA_ORDER.filter(function (g) { return found[g]; });
    Object.keys(found).sort().forEach(function (g) {
      if (GAYA_ORDER.indexOf(g) < 0) list.push(g);
    });
    return list;
  }

  function renderChips() {
    var box = $("#chips");
    var list = ["Semua"].concat(gayaList());
    box.innerHTML = list.map(function (g) {
      var on = state.gaya === g;
      return '<button type="button" data-gaya="' + esc(g) + '" aria-pressed="' + on + '">' + esc(g) + "</button>";
    }).join("");
  }

  function filtered() {
    var q = state.q.toLowerCase();
    return items.filter(function (it) {
      if (state.gaya !== "Semua" && it.gaya !== state.gaya) return false;
      if (state.foto !== "Semua" && it.foto !== state.foto) return false;
      if (q && (it.nama + " " + it.slug).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function renderGrid() {
    var grid = $("#grid"), empty = $("#empty");
    var list = filtered().sort(function (a, b) { return a.urutan - b.urutan; });
    grid.innerHTML = list.map(cardHTML).join("");
    applyImgFallback(grid);
    empty.hidden = list.length !== 0;
    grid.hidden = list.length === 0;
    $("#count").textContent = "Menampilkan " + list.length + " dari " + items.length + " tema";
  }

  function renderBar() {
    var n = selected ? 1 : 0;
    var bar = $("#bar");
    bar.classList.toggle("show", n > 0);
    $("#barCount").textContent = n > 0 ? "1 tema dipilih" : "";
    $("#copy").disabled = n === 0;
  }

  function renderAll() {
    renderChips();
    renderGrid();
    renderBar();
  }

  /* ---------- interaksi ---------- */
  function bind() {
    $("#q").addEventListener("input", function () {
      state.q = this.value.trim();
      renderGrid();
    });

    $("#chips").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-gaya]");
      if (!b) return;
      state.gaya = b.getAttribute("data-gaya");
      renderChips();
      renderGrid();
    });

    $("#segFoto").addEventListener("click", function (e) {
      var b = e.target.closest("button[data-foto]");
      if (!b) return;
      state.foto = b.getAttribute("data-foto");
      Array.prototype.forEach.call(this.querySelectorAll("button"), function (x) {
        x.setAttribute("aria-pressed", x === b ? "true" : "false");
      });
      renderGrid();
    });

    $("#grid").addEventListener("click", function (e) {
      var b = e.target.closest(".pick");
      if (!b) return;
      var card = b.closest(".card");
      var slug = card.getAttribute("data-slug");

      function setUI(el, on) {
        if (!el) return;
        el.classList.toggle("selected", on);
        var btn = el.querySelector(".pick");
        if (btn) {
          btn.classList.toggle("on", on);
          btn.setAttribute("aria-pressed", on ? "true" : "false");
          btn.innerHTML = on ? "&#10003; Dipilih" : "Pilih";
        }
      }

      // Lepas pilihan sebelumnya (kartu lain yang sedang tampil)
      if (selected && selected !== slug) {
        Array.prototype.forEach.call(
          $("#grid").querySelectorAll(".card.selected"),
          function (el) { setUI(el, false); }
        );
      }

      if (selected === slug) { selected = null; setUI(card, false); }
      else { selected = slug; setUI(card, true); }
      saveSelected();
      renderBar();
    });

    $("#reset").addEventListener("click", function () {
      state.q = ""; state.gaya = "Semua"; state.foto = "Semua";
      $("#q").value = "";
      renderAll();
    });

    $("#clear").addEventListener("click", function () {
      selected = null;
      saveSelected();
      renderAll();
    });

    $("#copy").addEventListener("click", function () {
      var it = selected ? bySlug[selected] : null;
      if (!it) return;
      var text = "Pilihan tema undangan saya:\n\n" +
        "1. " + it.nama + " (" + it.foto + ")\n   " + it.demo +
        "\n\nMohon diproses, terima kasih.";
      copyText(text).then(function (ok) {
        toast(ok ? "Pilihan tersalin — tempel di WhatsApp admin" : "Gagal menyalin, coba lagi");
      });
    });
  }

  function copyText(t) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      return navigator.clipboard.writeText(t).then(
        function () { return true; },
        function () { return legacyCopy(t); }
      );
    }
    return Promise.resolve(legacyCopy(t));
  }
  function legacyCopy(t) {
    var ta = document.createElement("textarea");
    ta.value = t;
    ta.setAttribute("readonly", "");
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta);
    ta.select();
    var ok = false;
    try { ok = document.execCommand("copy"); } catch (e) {}
    document.body.removeChild(ta);
    return ok;
  }

  var toastTimer;
  function toast(msg) {
    var el = $("#toast");
    el.textContent = msg;
    el.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { el.classList.remove("show"); }, 2600);
  }

  /* ---------- sumber data ---------- */
  function useItems(list, label) {
    items = list.filter(function (i) { return i.aktif; })
      .sort(function (a, b) { return a.urutan - b.urutan; });
    items.forEach(function (i, idx) { if (i.urutan == null || isNaN(i.urutan)) i.urutan = idx + 1; });
    bySlug = {};
    items.forEach(function (i) { bySlug[i.slug] = i; });
    $("#sumber").textContent = label;
    renderAll();
  }

  function snapshotItems() {
    return normalizeItems(
      [["slug", "nama", "gaya", "foto", "gambar", "demo", "aktif", "urutan"]].concat(
        (CONFIG.SNAPSHOT || []).map(function (r) {
          return [r.slug, r.nama, r.gaya, r.foto, r.gambar, r.demo, r.aktif, String(r.urutan)];
        })
      )
    );
  }

  async function loadSheet() {
    var url = CONFIG.SHEET_CSV_URL + (CONFIG.SHEET_CSV_URL.indexOf("?") >= 0 ? "&" : "?") + "t=" + Date.now();
    var opts = {};
    if (typeof AbortSignal !== "undefined" && AbortSignal.timeout) opts.signal = AbortSignal.timeout(15000);
    var r = await fetch(url, opts);
    if (!r.ok) throw new Error("HTTP " + r.status);
    var text = await r.text();
    var list = normalizeItems(parseCSV(text));
    if (!list.length) throw new Error("Sheet kosong / tidak valid");
    return list;
  }

  function boot() {
    $("#y").textContent = new Date().getFullYear();

    var cached = null;
    try {
      cached = JSON.parse(store(CONFIG.CACHE_KEY) || "null");
    } catch (e) {}

    if (cached && cached.rows && cached.rows.length) {
      useItems(cached.rows, "sumber: Google Sheet (cache)");
      if (Date.now() - (cached.ts || 0) > CONFIG.CACHE_TTL) revalidate();
    } else {
      useItems(snapshotItems(), "sumber: snapshot cadangan");
      revalidate();
    }

    function revalidate() {
      loadSheet().then(function (fresh) {
        useItems(fresh, "sumber: Google Sheet (langsung)");
        store(CONFIG.CACHE_KEY, JSON.stringify({ ts: Date.now(), rows: fresh }));
      }).catch(function (err) {
        $("#sumber").textContent = "sumber: snapshot cadangan (Sheet tidak terjangkau)";
        console.warn("[Kapulaga] Sheet gagal dimuat:", err && err.message);
      });
    }
  }

  document.addEventListener("DOMContentLoaded", function () {
    boot();
    bind();
  });
})();
