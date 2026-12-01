/* Konfigurasi Katalog Tema Kapulaga Planner */
window.KATALOG_CONFIG = {
  /* Google Sheet sebagai sumber data utama.
     Ganti tab "Katalog" di URL bila nama tab sheet diubah. */
  SHEET_CSV_URL:
    "https://docs.google.com/spreadsheets/d/1lk4cyhBG1xqZv3M2scGgWrDLjgIDEnEVc18etbgLTxM/gviz/tq?tqx=out:csv&sheet=Katalog",

  /* Snapshot cadangan (dibuat oleh tools/build-katalog.mjs).
     Getter agar tetap terbaca berapa pun urutan pemuatan skrip. */
  get SNAPSHOT() { return window.KATALOG_SNAPSHOT || []; },

  /* Kunci penyimpanan browser */
  CACHE_KEY: "kapulaga.katalog.v1",
  PILIH_KEY: "kapulaga.pilihan.v2",

  /* Nomor WhatsApp admin (format internasional tanpa +) */
  WHATSAPP: "628112538789",

  /* Cache sheet dianggap segar selama (ms); setelah itu tetap dipakai
     namun dimuat ulang di belakang layar. */
  CACHE_TTL: 5 * 60 * 1000,
};
