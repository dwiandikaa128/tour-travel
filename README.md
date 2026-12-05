# NusantaraTrip — Website Tour & Travel

Website Tour & Travel statis yang dibangun menggunakan **HTML**, **Tailwind CSS (CDN)**, **Vanilla JavaScript (ES Modules)**, dan **Supabase** sebagai backend database, autentikasi admin, dan penyimpanan gambar.

## Fitur Utama

### Pengunjung Publik (Tanpa Login)
- **Beranda (`index.html`)**: Hero dengan pencarian cepat, daftar paket wisata unggulan, keunggulan layanan, kontak, dan tombol WhatsApp melayang.
- **Katalog Paket (`paket.html`)**: Daftar seluruh paket aktif dengan pencarian kata kunci dan filter destinasi secara real-time.
- **Detail Paket (`detail.html`)**: Informasi lengkap paket, timeline itinerary, daftar *Include* & *Exclude*, serta tombol pemesanan.
- **Formulir Booking (`booking.html`)**: Validasi input lengkap, kalkulasi total harga otomatis (*live*), proteksi anti-spam (*honeypot* & pencegahan klik ganda), dan pembuatan kode booking unik `TRV-YYYYMMDD-XXXX`.
- **Halaman Sukses (`sukses.html`)**: Menampilkan kode booking, ringkasan pesanan, dan tombol **Konfirmasi via WhatsApp** dengan format pesan otomatis.

### Admin / Pemilik Usaha (Wajib Login)
- **Login Admin (`admin/login.html`)**: Autentikasi email & password menggunakan Supabase Auth (tanpa fitur registrasi publik).
- **Dashboard (`admin/dashboard.html`)**: Ringkasan booking pending, total booking, estimasi omzet (`confirmed` + `completed`), 5 booking terbaru, dan peringkat paket terlaris.
- **Kelola Booking (`admin/booking.html`)**: Tabel booking dengan filter status, filter rentang tanggal berangkat, pencarian nama/kode/HP, ubah status langsung, modal detail, tombol **Hubungi Pelanggan** via WhatsApp, dan **Export CSV**.
- **Kelola Paket (`admin/paket.html`)**: Tambah, edit, aktif/nonaktifkan, hapus paket wisata, serta upload gambar ke Supabase Storage bucket `package-images`.

---

## Struktur Proyek

```text
.
├── index.html              # Beranda publik
├── paket.html              # Daftar seluruh paket wisata aktif
├── detail.html             # Detail paket (?slug=...)
├── booking.html            # Formulir pemesanan (?slug=...)
├── sukses.html             # Ringkasan booking & tombol konfirmasi WhatsApp
├── favicon.svg             # Ikon website
├── netlify.toml            # Konfigurasi static site Netlify
├── vercel.json             # Konfigurasi static site Vercel
├── .gitignore              # Daftar file yang diabaikan Git
├── README.md               # Dokumentasi proyek
├── admin/
│   ├── login.html          # Halaman login admin
│   ├── dashboard.html      # Dashboard ringkasan admin
│   ├── booking.html        # Kelola data booking & export CSV
│   └── paket.html          # CRUD paket wisata & upload gambar
├── supabase/
│   ├── schema.sql          # Dokumentasi skema tabel, RLS policy, dan storage bucket
│   └── seed.sql            # Data contoh 5 paket wisata
└── js/
    ├── supabase.js         # Konfigurasi client Supabase & nomor WhatsApp
    ├── utils.js            # Format Rupiah, tanggal, escapeHTML, kode booking, slug, link WA
    ├── public.js           # Logika seluruh halaman publik
    └── admin.js            # Guard sesi & logika seluruh halaman admin
```

---

## Cara Mengisi Konfigurasi

1. Buka file `js/supabase.js`:
   ```js
   const SUPABASE_URL = "https://cutkykvdgpqxhbkxybcj.supabase.co";
   const SUPABASE_ANON_KEY = "sb_publishable_3fCBfIzhdpqE6g0hoD9yrA_X9G22jWm";
   const WA_NUMBER = "628XXXXXXXXXX"; // GANTI dengan nomor WA pemilik, format internasional tanpa +
   ```
2. Pastikan `SUPABASE_URL` dan `SUPABASE_ANON_KEY` sesuai dengan project Supabase Anda (hanya gunakan **anon/publishable key**, jangan pernah menaruh `service_role` key di frontend).
3. Ganti `WA_NUMBER` dengan nomor WhatsApp pemilik usaha berawalan kode negara tanpa tanda `+` (contoh: `6281234567890`).
4. Jika tabel `packages` masih kosong, buka **SQL Editor** di dashboard Supabase lalu jalankan isi file `supabase/seed.sql` untuk mengisi 5 paket contoh. (Referensi struktur tabel dan RLS lengkap tersedia di `supabase/schema.sql`).

---

## Cara Membuat Akun Admin

Karena website tidak menyediakan halaman registrasi publik, akun admin dibuat langsung dari dashboard Supabase:

1. Buka project Anda di [Supabase Dashboard](https://supabase.com/dashboard).
2. Masuk ke menu **Authentication** -> **Users**.
3. Klik **Add user** -> **Create new user**.
4. Masukkan **Email** dan **Password** admin, centang **Auto Confirm User**, lalu simpan.
5. Gunakan email dan password tersebut untuk login melalui `admin/login.html`.

---

## Cara Menjalankan Lokal

Proyek ini menggunakan **ES Modules** (`<script type="module">`), sehingga harus dijalankan melalui HTTP server lokal (tidak bisa langsung dibuka lewat `file://`).

Pilih salah satu cara berikut di folder utama proyek:

- **Menggunakan Python:**
  ```bash
  python -m http.server 8080
  ```
  Lalu buka `http://localhost:8080` di browser.

- **Menggunakan VS Code Live Server:**
  Klik kanan pada `index.html` -> **Open with Live Server**.

- **Menggunakan Node.js (`serve`):**
  ```bash
  npx serve .
  ```

---

## Cara Deploy ke Netlify atau Vercel

Karena proyek ini adalah static site murni tanpa build step, proses deploy sangat cepat dan gratis.

### Deploy ke Netlify
1. Upload folder proyek ke GitHub/GitLab/Bitbucket (atau drag-and-drop folder proyek di [Netlify Drop](https://app.netlify.com/drop)).
2. Jika memakai Git repository:
   - Klik **Add new site** -> **Import an existing project**.
   - Pilih repository proyek Anda.
   - **Build command:** kosongkan (otomatis terbaca dari `netlify.toml`).
   - **Publish directory:** `.`
3. Klik **Deploy site**.

### Deploy ke Vercel
1. Push folder proyek ke GitHub/GitLab/Bitbucket.
2. Buka [Vercel Dashboard](https://vercel.com), klik **Add New...** -> **Project**, lalu pilih repository Anda.
3. Pada bagian **Build and Output Settings**:
   - **Framework Preset:** `Other`
   - **Build Command:** kosongkan
   - **Output Directory:** `.`
4. Klik **Deploy**.
