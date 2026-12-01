# Katalog Tema — Kapulaga Planner

Situs katalog tema undangan digital (bonus untuk klien). Data tema dikelola lewat
**Google Sheet**, tanpa perlu mengubah kode.

## Struktur

```
index.html                 halaman katalog
assets/css/style.css       tampilan
assets/js/config.js        URL Google Sheet + pengaturan
assets/js/app.js           logika (filter, pilih tema, salin daftar)
data/katalog.csv           data siap import ke Google Sheet
data/katalog.js            snapshot cadangan (bila Sheet tidak terjangkau)
assets/img/                placeholder & favicon
tools/build-katalog.mjs    pembuat data otomatis
PANDUAN-UPDATE.md          panduan lengkap pengelolaan
robots.txt                 melarang indeks mesin pencari
```

## Menjalankan

```bash
npx serve .
# atau: python -m http.server
```

Buka http://localhost:3000 — pastikan lewat server (bukan double-click file), agar
pengambilan Google Sheet tidak diblokir browser.

## Deploy

Situs live di GitHub Pages dengan domain sendiri:

> **https://invitation.kapulagaplanner.my.id**

URL lama (masih jalan): https://awankintonn.github.io/kapulaga-undangan-digital/ —
otomatis dialihkan ke domain utama selama `CNAME` ada di repo.

Push ke branch `main` → GitHub Pages membangun ulang otomatis (±1–2 menit).

## Update tema

Edit Google Sheet "Katalog Tema Kapulaga" (tab `Katalog`) — panduan lengkap ada di
`PANDUAN-UPDATE.md`.

## Membangun ulang data

```bash
node tools/build-katalog.mjs
```

Mengambil ulang daftar tema dari situs lama + katalog vendor, lalu menulis ulang
`data/katalog.csv` dan `data/katalog.js`.
