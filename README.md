# WebGIS Pemetaan Zona Prioritas Pengendalian Vektor Malaria dan DBD — Kabupaten Pesawaran

**Kelompok IK-11** — Mata Kuliah Sistem Informasi Geografis (Semester 5)  
Program Studi S1 Ilmu Komputer, FMIPA Universitas Lampung (2026)

| NIM | Nama Anggota | Pembagian Modul Kode |
| :--- | :--- | :--- |
| `2417051030` | Fiki Sulistiawan | Peta Leaflet, Layer P1–P5, Legenda & Integrasi Geospasial (`js/map.js`, `database/seed.sql`) |
| `2417051033` | Dinda Shaumi Salsabila | Database PostgreSQL/PostGIS & CRUD Dinamis (`database/schema.sql`, `js/db.js`, `js/crud.js`) |
| `2417051048` | Iqlima Juliana | Analisis Spasial Buffer/Radius, Skoring DSS & Grafik Chart.js (`js/analysis.js`, `js/charts.js`) |

**Link Hosting Publik:** *(Tempel link Vercel / GitHub Pages kamu di sini setelah deploy)*

---

## 1. Latar Belakang & Tujuan (DSS)
Kabupaten Pesawaran merupakan salah satu wilayah endemis Malaria dan DBD di Provinsi Lampung dengan lonjakan signifikan pada tahun 2025 (43.348 kasus Malaria dan 549 kasus DBD menurut BPS/Dinkes Pesawaran 2026). WebGIS ini dibangun sebagai **Decision Support System (DSS)** bagi **Dinas Kesehatan dan Puskesmas Kabupaten Pesawaran** untuk memetakan zona prioritas fogging, larvasidasi, dan PSN 3M Plus secara objektif berbasis 5 parameter spasial-temporal:
1. **30%** — Luas permukiman terpapar buffer 500 m dari habitat fisik vektor (analisis spasial UTM 48S)
2. **25%** — Incidence Rate (IR) gabungan Malaria & DBD per 10.000 penduduk
3. **20%** — Curah hujan tahunan CHIRPS v3.0 (dinamis multi-periode 2021–2025 + input periode baru)
4. **15%** — Kepadatan penduduk per kecamatan (jiwa/km²)
5. **10%** — Invers indeks perilaku hidup bersih & sehat / CTPS-PHBS (%)

## 2. Fitur Utama
- **5 Peta Wajib (P1–P5):** Switcher peta sesuai kaidah kartografi ITC lengkap dengan legenda dinamis, skala bar, arah utara, dan basemap (Carto Light, OSM, Satelit Esri).
- **Time Slider & Grafik Tren Multi-Periode (Chart.js):** Visualisasi perubahan curah hujan dan skor prioritas 2021–2025 (minimal 5 periode berurutan) dengan tombol animasi Play/Pause.
- **CRUD Dinamis Terhubung Database (Supabase PostgreSQL/PostGIS):** Tambah, ubah, dan hapus data periode baru (misal demo live tahun **2026**) serta titik laporan survei lapangan secara langsung lewat web—warna peta dan grafik langsung berubah real-time.
- **Query / Analisis Spasial Interaktif:** Klik lokasi mana saja di peta untuk menjalankan buffer radius (500 m – 2.000 m), *point-in-polygon* kecamatan, dan perhitungan jumlah serta luas habitat vektor di dalam radius menggunakan **PostGIS (`ST_DWithin`, `ST_Contains`)**.

## 3. Sumber Data
- **Batas Administrasi 11 Kecamatan & Unsur Fisik (Tambak, Empang, Rawa, Sungai, Permukiman):** [RBI BIG Skala 1:50.000 (Ina-Geoportal)](https://tanahair.indonesia.go.id/portal-web/)
- **Kependudukan, Kasus Malaria/DBD, dan CTPS-PHBS (2024–2025):** [BPS Kabupaten Pesawaran Dalam Angka 2026](https://pesawarankab.bps.go.id/id) & Dinas Kesehatan Kabupaten Pesawaran
- **Curah Hujan Spasial Tahunan (2021–2025):** [CHIRPS v3.0 (UCSB)](https://www.chc.ucsb.edu/data/chirps3) & validasi [BMKG Data Online](https://dataonline.bmkg.go.id/dataonline-home)
- **Digitasi Mandiri (26 Objek):** 26 poligon Tambak Telantar pesisir Teluk Pandan oleh Kelompok IK-11.

## 4. Struktur Folder
```text
webgis-pesawaran-ik11/
├── index.html
├── css/style.css
├── js/
│   ├── config.js          # Konfigurasi Supabase URL & Anon Key
│   ├── db.js              # Koneksi & operasi CRUD Supabase PostgreSQL/PostGIS
│   ├── map.js             # Peta Leaflet, switcher P1-P5, legenda, popup
│   ├── analysis.js        # Perhitungan skor berbobot DSS & query spasial
│   ├── charts.js          # Grafik tren Chart.js & breakdown 5 parameter
│   ├── crud.js            # Antarmuka Tambah/Ubah/Hapus periode & titik laporan
│   └── data_fallback.js   # Data cadangan lokal jika Supabase belum diisi
├── database/
│   ├── schema.sql         # Skema tabel PostGIS, trigger, fungsi RPC spasial, & RLS
│   └── seed.sql           # Data 11 kecamatan, 55 baris periode (2021-2025), & 176 habitat
└── data/
    ├── pesawaran_11kecamatan_final.geojson
    └── habitat_vektor_ringan.geojson
```

## 5. Cara Instalasi & Hosting Online (Gratis 100%)

### Langkah 1 — Setup Database Online di Supabase (PostgreSQL + PostGIS)
1. Buat akun gratis di [https://supabase.com](https://supabase.com) dan buat **New Project** (pilih region Singapore).
2. Buka menu **SQL Editor** > klik **New query** > salin seluruh isi file `database/schema.sql` > klik **Run**.
3. Buat query baru > salin seluruh isi file `database/seed.sql` > klik **Run**.
4. Buka **Project Settings** > **API**, salin **Project URL** dan **anon public key**.
5. Buka file `js/config.js`, isi `SUPABASE_URL` dan `SUPABASE_ANON_KEY` dengan nilai tersebut.

### Langkah 2 — Upload ke GitHub & Deploy ke Vercel / GitHub Pages
1. Buat repository publik baru di GitHub (misal `webgis-pesawaran-ik11`) dan push seluruh isi folder ini.
2. **Deploy via Vercel (paling cepat):** Masuk ke [https://vercel.com](https://vercel.com) dengan akun GitHub > **Add New Project** > pilih repo `webgis-pesawaran-ik11` > klik **Deploy**.
3. *(Alternatif GitHub Pages)*: Di repo GitHub, buka **Settings** > **Pages** > **Source: Deploy from a branch** (`main` / root) > **Save**.
4. Buka link publik yang dihasilkan dan pastikan badge di pojok kanan atas bertuliskan **`🟢 Terhubung ke Supabase PostGIS`**.

## 6. Screenshot Aplikasi
*(Tambahkan screenshot tampilan Peta P4, Analisis Radius, dan Demo Input 2026 di folder `screenshots/` lalu tampilkan di sini sebelum pengumpulan akhir.)*
