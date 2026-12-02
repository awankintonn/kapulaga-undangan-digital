# PANDUAN UPDATE — Katalog Tema Kapulaga

Panduan lengkap untuk mengelola katalog tema sendiri, tanpa bantuan developer.

---

## Ringkasan cara kerja

Situs katalog membaca data tema dari **3 sumber berurutan**:

1. **Google Sheet** (sumber utama) — berlaku juga saat Anda menambah/mengubah baris.
2. **Cache browser** pengunjung — supaya tampilan langsung muncul tanpa menunggu Sheet.
3. **Snapshot cadangan** `data/katalog.js` — dipakai bila Sheet tidak terjangkau.

Artinya: **setiap hari Anda cukup mengedit Google Sheet.** Tidak perlu menyentuh kode sama sekali.

---

## 1. Satu kali di awal: isi Sheet dengan data katalog

File `data/katalog.csv` sudah berisi **104 baris** (99 tema aktif, 1 tema video, dan
4 tema baru vendor yang sengaja disembunyikan — lihat bagian 4).

1. Buka spreadsheet `Katalog Tema Kapulaga` di tab **Katalog**.
2. Menu **File → Import → Upload** → pilih `data/katalog.csv`.
3. **Import location** pilih **Replace current sheet** → **Import data**.
4. Selesai. Baris 1 harus tetap berisi nama kolom:
   `slug, nama, gaya, foto, gambar, demo, aktif, urutan`.

## 2. Pastikan akses Sheet benar

- Tombol **Share** → **General access** = **Anyone with the link** (peran **Viewer**).
- URL yang dipakai situs (sudah terpasang di `assets/js/config.js`):

  ```
  https://docs.google.com/spreadsheets/d/1lk4cyhBG1xqZv3M2scGgWrDLjgIDEnEVc18etbgLTxM/gviz/tq?tqx=out:csv&sheet=Katalog
  ```

- **Tes cepat:** tempel URL di atas di jendela incognito. Harus muncul/terunduh isi CSV,
  bukan halaman login.

## 3. Arti tiap kolom

| Kolom | Isi | Catatan |
|---|---|---|
| `slug` | ID unik tema, mis. `vintage-jawa-03` | Jangan duplikat. Dipakai untuk mengingat pilihan klien |
| `nama` | Nama yang tampil, mis. `Vintage Jawa 03` | Bebas |
| `gaya` | `Minimalist Elegant` / `Minimalist Aesthetic` / `Vintage` / `Minimalist` / `Islamic Motion` / `Syar'i` / `Dengan Video` | Menentukan tab filter. Tulisan lain otomatis jadi tab baru; tulisan yang mengandung kata "video" masuk tab **Dengan Video** |
| `foto` | `Dengan Foto` atau `Tanpa Foto` | Kata "tanpa" → masuk filter Tanpa Foto |
| `gambar` | URL gambar mockup | Klik kanan gambar di katalog vendor → *Copy image address* → tempel apa adanya. Situs otomatis memakai varian ringan `-300x300` bila tersedia |
| `demo` | URL halaman demo, mis. `https://invite.leafitation.com/vintage-jawa-03-foto/` | Tombol **Demo** membuka ini |
| `aktif` | `YA` / `TIDAK` | `TIDAK` = disembunyikan dari katalog tanpa menghapus baris |
| `urutan` | Angka urutan tampil | Kosong = urut sesuai posisi baris |

Perubahan biasanya terlihat setelah **refresh halaman** (cache Google Sheet ±1–5 menit).
Cache browser di-refresh otomatis setiap 5 menit kunjungan berikutnya.

## 4. Empat tema bonus dari vendor (status: disembunyikan)

Vendor memiliki beberapa tema yang belum ada di katalog Anda:
**Vintage Borobudur** (dengan/tanpa foto) dan **Vintage Prambanan** (dengan/tanpa foto).
Data lengkapnya sudah disiapkan dengan `aktif = TIDAK`.

- Mau menampilkannya? Ubah kolom `aktif` menjadi `YA` pada 4 baris tersebut.
- Tidak ingin ada di sheet? Hapus barisnya, tidak mengganggu apa pun.

Tema Wisteria, Belle Jardin, dan Taman Sari **belum dimasukkan** karena halaman demonya
belum ditemukan di server vendor. Tambahkan sendiri nanti bila sudah tersedia.

### Tema video (vendor Velolu)

**Minimalist Video 01** adalah tema dari vendor lain (`velolu.com`). Tema video dikenali
dari kata "video" pada kolom `gaya`, `nama`, atau `slug`, lalu muncul di:

- tab gaya **Dengan Video**, dan
- filter media **Dengan Video** (di samping *Dengan Foto* / *Tanpa Foto*).

Tema video **tidak** ikut terhitung pada filter *Dengan Foto* maupun *Tanpa Foto*.
Karena gambar mockup-nya bukan dari WordPress vendor, thumbnail disimpan di repo:
`assets/img/minimalist-video-01.jpg` (1500×1500). URL `gambar` di Sheet mengarah ke
`https://invitation.kapulagaplanner.my.id/assets/img/minimalist-video-01.jpg`, jadi
jangan hapus berkas itu. Ganti thumbnail = timpa berkas dengan nama yang sama, lalu push.

## 5. Menambah tema baru (contoh)

Tambahkan satu baris baru di baris paling bawah:

```
slug   : vintage-prambanan-foto
nama   : Vintage Prambanan (Dengan Foto)
gaya   : Vintage
foto   : Dengan Foto
gambar : https://leafitation.com/wp-content/uploads/2026/08/prambanan.png
demo   : https://invite.leafitation.com/vintage-prambanan-foto/
aktif  : YA
urutan : 104
```

Tips mengisi `gambar`: buka `leafitation.com/catalog/`, klik kanan gambar mockup tema
yang diinginkan → **Copy image address** → tempel. Selesai.

## 6. Menjalankan ulang pembuat data (opsional)

`data/katalog.csv` dan `data/katalog.js` dibuat oleh script otomatis dari situs lama +
katalog vendor. Jalankan ulang hanya jika ingin menyegarkan keduanya:

```
node tools/build-katalog.mjs
```

Hasil build dilaporkan di `tools/build-report.json`. Setelah build ulang, **import ulang
CSV ke Google Sheet** (bagian 1) agar sheet ikut terbarui.

## 7. Memasang situs (hosting)

Situs sudah online di **GitHub Pages** dengan domain sendiri:

> https://invitation.kapulagaplanner.my.id

Alamat cadangan: https://awankintonn.github.io/kapulaga-undangan-digital/

**Alur kerja update berkas situs** (untuk perubahan kode/tampilan — *bukan* untuk data tema):

1. Ubah berkas di folder proyek.
2. Di dalam folder proyek, jalankan:
   ```
   git add -A
   git commit -m "keterangan perubahan"
   git push
   ```
3. GitHub Pages membangun ulang otomatis (±1–2 menit), lalu situs ikut berubah.

> Data tema **tidak perlu** alur di atas — cukup edit Google Sheet (bagian 3–5).
>
> Catatan: preview dengan membuka file `index.html` langsung dari folder (double-click,
> `file://`) dapat memblokir pengambilan Google Sheet karena aturan keamanan browser —
> snapshot cadangan tetap tampil. Untuk hasil penuh, gunakan server lokal
> (`node tools/serve.mjs` / ekstensi *Live Server*).

## 8. Melihat hasil sebelum online

```
npx serve .
```

lalu buka `http://localhost:3000`.

## 9. Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Footer tertulis "sumber: snapshot cadangan (Sheet tidak terjangkau)" | Akses Sheet belum *Anyone with the link*, atau URL salah — ulangi bagian 2 |
| Perubahan Sheet tidak muncul | Tunggu 1–5 menit (cache Google), lalu refresh. Cache browser sendiri menyegarkan tiap 5 menit |
| Kartu tema tampil kotak polos | Gambar di kolom `gambar` rusak/terhapus — periksa URL-nya di browser |
| Tema tidak muncul padahal datanya ada | Kolom `aktif` berisi `TIDAK`, atau ada kolom wajib kosong (`nama`/`demo`) |
| Nomor tema ganda/acak | Ada `slug` duplikat — buat unik |

## 10. Berkas penting

```
index.html                 halaman katalog
assets/js/config.js        URL Google Sheet + pengaturan
assets/js/app.js           logika situs (filter, pilih, salin)
data/katalog.csv           data siap import ke Google Sheet
data/katalog.js            snapshot cadangan
tools/build-katalog.mjs    pembuat data otomatis
PANDUAN-UPDATE.md          dokumen ini
```

Hubungi developer bila ingin mengubah tampilan/fitur — untuk **data tema**, Anda
sudah mandiri lewat Google Sheet.
