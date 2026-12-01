#!/usr/bin/env node
/**
 * Uji data & konsistensi berkas:
 *   node tools/test-data.mjs
 * Mengekstrak fungsi parser ASLI dari assets/js/app.js agar diuji apa adanya.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const read = (p) => readFile(path.join(ROOT, p), "utf8");

function extractFn(src, name) {
  const start = src.indexOf(`function ${name}(`);
  if (start < 0) throw new Error(`Fungsi ${name} tidak ditemukan di app.js`);
  let depth = 0, i = src.indexOf("{", start);
  for (let j = i; j < src.length; j++) {
    if (src[j] === "{") depth++;
    else if (src[j] === "}") { depth--; if (depth === 0) { i = j + 1; break; } }
  }
  return src.slice(start, i);
}

const app = await read("assets/js/app.js");
const sandbox = new Function(
  extractFn(app, "parseCSV") + "\n" +
  extractFn(app, "normGaya") + "\n" +
  extractFn(app, "isAktif") + "\n" +
  extractFn(app, "normalizeItems") + "\n" +
  "return { parseCSV, normalizeItems };"
)();

const csv = await read("data/katalog.csv");
const snapshot = await read("data/katalog.js");

const results = [];
const ok = (name, cond, detail = "") =>
  results.push({ name, pass: !!cond, detail });

// 1) CSV ter-parse & divalidasi dengan kode app yang sebenarnya
const matrix = sandbox.parseCSV(csv);
const items = sandbox.normalizeItems(matrix);
ok("CSV header benar", matrix[0].join(",") === "slug,nama,gaya,foto,gambar,demo,aktif,urutan", matrix[0].join(","));
ok("CSV = 103 tema", items.length === 103, `dapat ${items.length}`);
ok("Semua baris punya slug unik", new Set(items.map(i => i.slug)).size === items.length);
ok("Semua baris punya nama, demo, gambar", items.every(i => i.nama && i.demo && i.gambar));
ok("Demo = domain vendor", items.every(i => i.demo.startsWith("https://invite.leafitation.com/")));
ok("Gambar = domain vendor", items.every(i => i.gambar.startsWith("https://leafitation.com/")));
ok("Tidak ada sisa param redirect Google", items.every(i => !/[?&]sa=D|usg=/.test(i.demo + i.slug)));
ok("Aktif = 99", items.filter(i => i.aktif).length === 99, `${items.filter(i => i.aktif).length}`);
ok("Urutan aktif = 1..99", items.filter(i => i.aktif).map(i => i.urutan).every((u, idx) => u === idx + 1));
ok("Foto hanya 2 nilai", items.every(i => i.foto === "Dengan Foto" || i.foto === "Tanpa Foto"));
ok("Gaya terkenal", items.every(i => ["Minimalist Elegant","Minimalist Aesthetic","Vintage","Minimalist","Islamic Motion","Syar'i"].includes(i.gaya)));

// 2) Snapshot konsisten dengan CSV
const window = {};
new Function("window", snapshot)(window);
const snap = window.KATALOG_SNAPSHOT || [];
ok("Snapshot = 103 tema", snap.length === 103, `dapat ${snap.length}`);
ok("Snapshot & CSV slug sama", JSON.stringify(snap.map(s => s.slug)) === JSON.stringify(items.map(i => i.slug)));
ok("Snapshot & CSV gambar sama", JSON.stringify(snap.map(s => s.gambar)) === JSON.stringify(items.map(i => i.gambar)));

// 3) Berkas yang dirujuk index.html ada
for (const f of ["assets/css/style.css", "assets/js/config.js", "assets/js/app.js", "data/katalog.js", "assets/img/placeholder.svg", "assets/img/favicon.svg", "robots.txt"]) {
  try { await readFile(path.join(ROOT, f)); ok(`Berkas ada: ${f}`, true); }
  catch { ok(`Berkas ada: ${f}`, false, "hilang"); }
}

// 4) Konfigurasi memuat sheet ID yang benar
const cfg = await read("assets/js/config.js");
ok("Sheet ID terpasang di config", cfg.includes("1lk4cyhBG1xqZv3M2scGgWrDLjgIDEnEVc18etbgLTxM"));

// 5) Getter snapshot harus tahan urutan skrip apa pun (bug lama: config
//    dimuat sebelum data/katalog.js sehingga SNAPSHOT tersimpan kosong)
{
  const w = {};
  new Function("window", cfg)(w);      // config dulu…
  new Function("window", snapshot)(w); // …snapshot belakangan
  ok("Config.SNAPSHOT terbaca walau config dimuat lebih dulu", w.KATALOG_CONFIG.SNAPSHOT.length === 103,
    `dapat ${w.KATALOG_CONFIG.SNAPSHOT.length}`);
  ok("Config.SNAPSHOT aktif = 99", w.KATALOG_CONFIG.SNAPSHOT.filter(s => String(s.aktif).trim().toUpperCase() !== "TIDAK").length === 99);
}

// 6) index.html: urutan skrip snapshot sebelum config
{
  const html = await read("index.html");
  const iSnap = html.indexOf("data/katalog.js");
  const iCfg = html.indexOf("assets/js/config.js");
  ok("index.html memuat katalog.js sebelum config.js", iSnap >= 0 && iCfg >= 0 && iSnap < iCfg);
}

const failed = results.filter(r => !r.pass);
for (const r of results) console.log(`${r.pass ? "PASS" : "GAGAL"}  ${r.name}${r.pass ? "" : "  -> " + r.detail}`);
console.log(failed.length ? `\n${failed.length} uji GAGAL` : "\nSemua uji lulus ✔");
process.exit(failed.length ? 1 : 0);
