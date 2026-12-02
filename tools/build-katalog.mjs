#!/usr/bin/env node
/**
 * build-katalog.mjs
 * Membangun data/katalog.csv (untuk import Google Sheets) dan
 * data/katalog.js (snapshot cadangan untuk situs) dari:
 *   - Daftar tema di halaman Google Sites Kapulaga
 *   - Gambar mockup + URL demo dari leafitation.com
 *
 * Jalankan:  node tools/build-katalog.mjs
 */
import { writeFile, mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const UA = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0 Safari/537.36",
};
const SITES_URL = "https://sites.google.com/view/undangan-digital-kapulaga";
const IMG_DIR = "https://leafitation.com/wp-content/uploads/2026/08/";
const INVITE = "https://invite.leafitation.com";

const timeout = (ms) => AbortSignal.timeout(ms);

async function getText(url) {
  const r = await fetch(url, { headers: UA, signal: timeout(30000) });
  if (!r.ok) throw new Error(`${url} -> ${r.status}`);
  return r.text();
}

async function isImage(url) {
  try {
    const r = await fetch(url, { method: "HEAD", headers: UA, signal: timeout(15000) });
    const ct = r.headers.get("content-type") || "";
    return r.ok && ct.startsWith("image/");
  } catch {
    return false;
  }
}

/** Cek halaman demo benar-benar ada: WordPress bisa membalas 200 untuk 404,
 *  jadi divalidasi lewat <title>. */
async function demoValid(url, token) {
  try {
    const html = await getText(url);
    const t = (html.match(/<title>([^<]*)<\/title>/) || [])[1] || "";
    return t.toLowerCase().includes(token.toLowerCase());
  } catch {
    return false;
  }
}

async function pool(items, limit, fn) {
  const out = new Array(items.length);
  let i = 0;
  await Promise.all(
    Array.from({ length: Math.min(limit, items.length) }, async () => {
      while (i < items.length) {
        const idx = i++;
        out[idx] = await fn(items[idx], idx);
      }
    })
  );
  return out;
}

/* ------------------------------------------------------------------ */
/* 1. Ambil daftar tema dari Google Sites                              */
/* ------------------------------------------------------------------ */
function parseThemes(html) {
  const re =
    /<span class="jgG6ef C9DxTc[^"]*"[^>]*>([\s\S]{1,200}?)<\/span>|href="https:\/\/www\.google\.com\/url\?q=([^"]+)"/g;
  const seq = [];
  let m;
  while ((m = re.exec(html))) {
    if (m[1] !== undefined) {
      const t = m[1]
        .replace(/<[^>]+>/g, "")
        .replace(/&amp;/g, "&")
        .replace(/&#39;/g, "'")
        .replace(/&quot;/g, '"')
        .replace(/\s+/g, " ")
        .trim();
      if (t) seq.push({ type: "text", t });
    } else {
      // Nilai q ter-enkode; buang parameter redirect Google (&sa=..., &usg=...)
      const url = decodeURIComponent(m[2].split("&")[0]);
      if (url.includes("invite.leafitation.com")) {
        seq.push({ type: "link", path: new URL(url).pathname.replace(/\/+$/, "") });
      }
    }
  }
  const themes = [];
  let pending = null;
  for (const s of seq) {
    if (s.type === "text") {
      pending = s.t;
      themes.push({ nama: s.t, path: null });
    } else if (pending) {
      themes[themes.length - 1].path = s.path;
      pending = null;
    }
  }
  return themes.filter((t) => t.path);
}

function numberIn(nama) {
  const d = nama.match(/\d+/);
  return d ? d[0].padStart(2, "0") : null;
}

function classify(nama) {
  const n = nama.toLowerCase();
  if (/^minimalist elegant/.test(n)) return { gaya: "Minimalist Elegant", foto: "Dengan Foto" };
  if (/^minimalist aesthetic/.test(n)) return { gaya: "Minimalist Aesthetic", foto: "Dengan Foto" };
  if (/^minimalist tanpa foto/.test(n)) return { gaya: "Minimalist", foto: "Tanpa Foto" };
  if (/^islamic motion/.test(n)) return { gaya: "Islamic Motion", foto: "Tanpa Foto" };
  if (/^syar'?i/.test(n)) return { gaya: "Syar'i", foto: "Tanpa Foto" };
  if (/tanpa foto/.test(n)) return { gaya: "Vintage", foto: "Tanpa Foto" };
  return { gaya: "Vintage", foto: "Dengan Foto" };
}

function vintageBase(nama) {
  return nama
    .replace(/^vintage\s+/i, "")
    .replace(/\s+tanpa foto$/i, "")
    .trim()
    .toLowerCase();
}

/* Pasangan nama-file mockup [dengan foto, tanpa foto] per tema vintage */
const ALIAS = {
  "luminous gate": ["gate-foto-min", "gate-tanpa-foto-min"],
  "burgundy royale": ["burgundy-royale-foto", "burgundy-royale-tanpa-foto"],
  "ethereal bloom": ["ethereal-bloom-foto-min", "ethereal-bloom-tanpa-foto-min"],
  "elysian court": ["elysian-court-foto-min", "elysian-court-tanpa-foto-min"],
  "ocean vows": ["ocean-vows-foto", "ocean-vows-tanpa-foto"],
  "golden riviera": ["golden-riviera-foto", "golden-riviera-tanpa-foto"],
  "royal garden": ["royal-foto", "royal-tanpa-foto"],
  "fujiyama blossom": ["fujiyama-foto", "fujiyama-tanpa-foto"],
  forest: ["vintage-forest-min", "vintage-forest-tanpa-foto-min"],
  garden: ["vintage-garden-min", "vintage-garden-tanpa-foto-min"],
  fairytale: ["vintage-fairytale-min", "vintage-fairytale-tanpa-foto-min"],
  turki: ["vintage-turki-min", "vintage-turki-tanpa-foto-min"],
  korea: ["vintage-korea-min", "vintage-korea-tanpa-foto-min"],
  cina: ["vintage-cina-min", "vintage-cina-tanpa-foto-min"],
  "eternal moonlight": ["eternal-moonlight-foto", "eternal-moonlight-tanpa-foto"],
  jawa: ["vintage-jawa-min", "vintage-jawa-tanpa-foto-min"],
  "jawa 02": ["jawa-02-foto-min", "jawa-02-tanpa-foto-min"],
  "jawa 03": ["jawa-03-foto", "jawa-03-tanpa-foto"],
  "jawa 04": ["jawa-04-foto", "jawa-04-tanpa-foto"],
  "jawa 05": ["jawa-05-foto", "jawa-05-tanpa-foto"],
  "jawa sunda": ["jawa-x-sunda-foto", "jawa-x-sunda-tanpa-foto"],
  sunda: ["vintage-sunda-min", "vintage-sunda-tanpa-foto-min"],
  minang: ["vintage-minang-min", "vintage-minang-tanpa-foto-min"],
  "minang 02": ["minang-02-foto", "minang-02-tanpa-foto"],
  batak: ["vintage-batak-min", "vintage-batak-tanpa-foto-min"],
  bali: ["vintage-bali-min", "vintage-bali-tanpa-foto-min"],
  bugis: ["vintage-bugis-min", "vintage-bugis-tanpa-foto-min"],
  palembang: ["vintage-palembang-min", "vintage-palembang-tanpa-foto-min"],
  "palembang 02": ["palembang-foto-min", "palembang-tanpa-foto-min"],
  betawi: ["betawi-foto-min", "betawi-tanpa-foto-min"],
  banjar: ["banjar-foto-min", "banjar-tanpa-foto-min"],
  dayak: ["dayak-foto-min", "dayak-tanpa-foto-min"],
  melayu: ["melayu-foto-min", "melayu-tanpa-foto-min"],
  "altar garden": ["altar-garden-foto-min", "altar-garden-tanpa-foto-min"],
  "fountain garden": ["fountain-garden-foto-min", "fountain-garden-tanpa-foto-min"],
  "mansion garden": ["mansion-garden-foto-min", "mansion-garden-tanpa-foto-min"],
};

/** Pilih URL gambar: utamakan varian ringan -300x300, cadangan ukuran penuh. */
async function resolveImage(fileBase) {
  const small = `${IMG_DIR}${fileBase}-300x300.png`;
  const full = `${IMG_DIR}${fileBase}.png`;
  if (await isImage(small)) return small;
  if (await isImage(full)) return full;
  return null;
}

/* ------------------------------------------------------------------ */
/* 2. Susun baris data                                                 */
/* ------------------------------------------------------------------ */
function makeRow({ slug, nama, gaya, foto, gambar, demo, aktif }, urutan) {
  return { slug, nama, gaya, foto, gambar, demo, aktif, urutan };
}

async function main() {
  console.log("Mengambil daftar tema dari Google Sites...");
  const themes = parseThemes(await getText(SITES_URL));
  console.log(`  ditemukan: ${themes.length} tema`);

  const fixes = [];
  const missingImg = [];

  // Perbaikan tautan yang salah di situs lama
  for (const t of themes) {
    if (t.nama === "Vintage Ethereal Bloom" && t.path.includes("minimalist-aesthetic")) {
      const fix = "/vintage-ethereal-bloom-foto";
      if (await demoValid(INVITE + fix + "/", "ethereal bloom")) {
        fixes.push(`Ethereal Bloom: ${t.path} -> ${fix}`);
        t.path = fix;
      }
    }
    // Catatan: "/vintaga-jawa-05-tanpa-foto" adalah slug asli di server vendor
    // (URL ejaan benar justru tidak ada), jadi dibiarkan apa adanya.
    if (t.path.includes("vintaga-")) {
      const ok = await demoValid(INVITE + t.path + "/", "vintaga jawa");
      if (!ok) fixes.push(`PERIKSA: halaman demo ${t.path} tidak terdeteksi`);
    }
  }

  const rows = [];
  for (const [i, t] of themes.entries()) {
    const { gaya, foto } = classify(t.nama);
    const slug = t.path.split("/").pop();
    let gambar = null;

    if (gaya === "Minimalist Elegant") {
      gambar = await resolveImage(`minimalist-elegant-${numberIn(t.nama)}-min`);
    } else if (gaya === "Minimalist Aesthetic") {
      const nn = numberIn(t.nama);
      gambar = await resolveImage(`minimalist-aesthetic-${nn === "04" ? "04-1" : nn}-min`);
    } else if (gaya === "Minimalist") {
      gambar = await resolveImage(`minimalist-tanpa-foto-${numberIn(t.nama)}-min`);
    } else if (gaya === "Islamic Motion") {
      gambar = await resolveImage(`islamic-motion-${numberIn(t.nama)}-min`);
    } else if (gaya === "Syar'i") {
      gambar = await resolveImage(`syari-${numberIn(t.nama)}-min`);
    } else {
      const pair = ALIAS[vintageBase(t.nama)];
      if (pair) gambar = await resolveImage(foto === "Dengan Foto" ? pair[0] : pair[1]);
    }

    if (!gambar) missingImg.push(`${t.nama} (${slug})`);
    rows.push(makeRow({ slug, nama: t.nama, gaya, foto, gambar: gambar || "", demo: INVITE + t.path + "/", aktif: "YA" }, i + 1));
  }

  /* ---------------------------------------------------------------- */
  /* 3. Tema baru vendor (opsional, di-insert dengan aktif = TIDAK)     */
  /* ---------------------------------------------------------------- */
  const EXTRAS = [
    { nama: "Wisteria", base: "wisteria", slug: "wisteria", gaya: "Vintage" },
    { nama: "Belle Jardin", base: "belle-jardin", slug: "belle-jardin", gaya: "Vintage" },
    { nama: "Vintage Borobudur", base: "borobudur", slug: "vintage-borobudur", gaya: "Vintage" },
    { nama: "Vintage Prambanan", base: "prambanan", slug: "vintage-prambanan", gaya: "Vintage" },
    { nama: "Taman Sari", base: "taman-sari", slug: "taman-sari", gaya: "Vintage" },
  ];
  const extraRows = [];
  for (const e of EXTRAS) {
    for (const [foto, suffix, imgBase, demoPath] of [
      ["Dengan Foto", "", e.base, `/${e.slug}${e.base === e.slug ? "-foto" : "-foto"}`],
      ["Tanpa Foto", "-tanpa-foto", e.base + "-tanpa-foto", `/${e.slug}-tanpa-foto`],
    ]) {
      const demo = `${INVITE}${demoPath}/`;
      const ok = await demoValid(demo, e.nama.toLowerCase().replace(/^vintage /, "").split(" ")[0]);
      const gambar = ok ? await resolveImage(imgBase) : null;
      if (ok && gambar) {
        extraRows.push(
          makeRow(
            { slug: demoPath.slice(1), nama: `${e.nama}${suffix ? " " + "Tanpa Foto" : ""}`, gaya: e.gaya, foto, gambar, demo, aktif: "TIDAK" },
            0
          )
        );
      } else {
        console.log(`  tema baru dilewati (demo/gambar belum ada): ${e.nama} ${foto}`);
      }
    }
  }

  /* ---------------------------------------------------------------- */
  /* 4. Baris manual vendor lain (selalu di urutan teratas)             */
  /* ---------------------------------------------------------------- */
  const MANUAL = [
    {
      slug: "minimalist-video-01",
      nama: "Minimalist Video 01",
      gaya: "Dengan Video",
      foto: "Dengan Foto",
      gambar:
        "https://invitation.kapulagaplanner.my.id/assets/img/minimalist-video-01.jpg",
      demo: "https://dina-fikri.velolu.com/chandra-muhammad-adhystha-1d6294ff",
      aktif: "YA",
    },
  ];

  // Penomoran urutan final: baris manual dulu, lalu tema aktif, lalu tema baru
  const all = [...MANUAL, ...rows, ...extraRows].map((r, i) => ({ ...r, urutan: i + 1 }));

  /* ---------------------------------------------------------------- */
  /* 5. Tulis berkas                                                   */
  /* ---------------------------------------------------------------- */
  await mkdir(path.join(ROOT, "data"), { recursive: true });

  const csvEscape = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const header = ["slug", "nama", "gaya", "foto", "gambar", "demo", "aktif", "urutan"];
  const csv =
    header.map(csvEscape).join(",") +
    "\n" +
    all.map((r) => header.map((k) => csvEscape(r[k])).join(",")).join("\n") +
    "\n";
  await writeFile(path.join(ROOT, "data", "katalog.csv"), csv, "utf8");

  const snapshot =
    "// Snapshot cadangan katalog tema (dibuat oleh tools/build-katalog.mjs).\n" +
    "// Dipakai situs bila Google Sheet tidak dapat dibaca.\n" +
    "window.KATALOG_SNAPSHOT = " +
    JSON.stringify(all, null, 2) +
    ";\n";
  await writeFile(path.join(ROOT, "data", "katalog.js"), snapshot, "utf8");

  const report = {
    dibuat: new Date().toISOString(),
    total: all.length,
    aktif: rows.length,
    bonus: extraRows.length,
    perGaya: all.reduce((a, r) => ((a[r.gaya] = (a[r.gaya] || 0) + 1), a), {}),
    gambarGagal: missingImg,
    perbaikanTautan: fixes,
  };
  await writeFile(path.join(ROOT, "tools", "build-report.json"), JSON.stringify(report, null, 2), "utf8");

  console.log("---");
  console.log(`Selesai. Total baris: ${all.length} (aktif ${rows.length}, bonus ${extraRows.length})`);
  console.log("Per gaya:", JSON.stringify(report.perGaya));
  if (missingImg.length) console.log("Gambar tidak ditemukan:", missingImg.join(" | "));
  if (fixes.length) console.log("Perbaikan tautan:", fixes.join(" | "));
}

main().catch((e) => {
  console.error("BUILD GAGAL:", e);
  process.exit(1);
});
