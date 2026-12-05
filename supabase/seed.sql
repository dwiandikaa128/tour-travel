-- ============================================================================
-- DATA CONTOH (SEED) PAKET WISATA
-- Jalankan isi file ini di SQL Editor Supabase jika tabel packages masih kosong.
-- Gambar menggunakan URL placeholder Unsplash yang dapat diganti lewat menu Admin.
-- ============================================================================

insert into public.packages (
  name,
  slug,
  destination,
  duration_days,
  price,
  short_description,
  description,
  itinerary,
  includes,
  excludes,
  image_url,
  is_active
)
values
(
  'Pesona Nusa Penida & Ubud Bali',
  'pesona-nusa-penida-ubud-bali',
  'Bali',
  4,
  3450000,
  'Nikmati tebing ikonik Kelingking Beach, snorkeling di Crystal Bay, serta suasana sawah terasering Ubud yang menenangkan.',
  'Paket wisata 4 hari 3 malam yang memadukan keindahan pantai barat Nusa Penida dengan nuansa seni dan alam Ubud. Cocok untuk liburan keluarga, pasangan, maupun rombongan kecil dengan fasilitas hotel nyaman dan pemandu lokal berpengalaman.',
  E'Hari 1: Penjemputan Bandara Ngurah Rai - Check-in Hotel Ubud - Makan Malam di Jimbaran\nHari 2: Wisata Nusa Penida Barat (Kelingking Beach, Broken Beach, Angel''s Billabong, Crystal Bay)\nHari 3: Tegallalang Rice Terrace - Kintamani View - Pura Tirta Empul - Oleh-oleh Krisna\nHari 4: Waktu Bebas - Check-out Hotel - Pengantaran ke Bandara',
  E'Hotel bintang 3 (3 malam, sekamar berdua)\nTransportasi AC selama tur + BBM & driver\nTiket fast boat PP Sanur - Nusa Penida\nTiket masuk seluruh objek wisata\nMakan siang 3x & makan malam 1x\nAir mineral harian & dokumentasi standar',
  E'Tiket pesawat PP dari kota asal\nPengeluaran pribadi & laundry\nTipping driver/guide (sukarela)\nAsuransi perjalanan pribadi',
  'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1000&q=80',
  true
),
(
  'Sailing Komodo & Labuan Bajo',
  'sailing-komodo-labuan-bajo',
  'Labuan Bajo',
  3,
  4850000,
  'Berlayar mengarungi Taman Nasional Komodo, mendaki Pulau Padar, dan bersantai di Pink Beach yang memesona.',
  'Rasakan pengalaman berlayar menggunakan kapal phinisi nyaman selama 3 hari 2 malam di perairan Labuan Bajo. Anda akan mengunjungi spot terbaik seperti Pulau Padar, Pulau Komodo, Pink Beach, Manta Point, dan Pulau Kelor.',
  E'Hari 1: Penjemputan Bandara Komodo - Pelabuhan Labuan Bajo - Pulau Kelor - Menjerite - Pulau Kalong\nHari 2: Sunrise Trekking Pulau Padar - Pink Beach - Pulau Komodo - Taka Makassar - Manta Point\nHari 3: Pulau Kanawa - Kembali ke Labuan Bajo - Pengantaran ke Bandara',
  E'Kabin kapal phinisi AC selama 3H2M\nMakan selama berlayar (7x) + kopi, teh & camilan\nAlat snorkeling & pelampung\nPemandu lokal (ranger) Taman Nasional\nAntar-jemput Bandara Komodo - Pelabuhan\nDokumentasi drone & mirrorless',
  E'Tiket pesawat menuju Labuan Bajo\nTiket masuk Taman Nasional Komodo (WNI/WNA)\nHotel tambahan sebelum/sesudah sailing\nKeperluan pribadi selama di kapal',
  'https://images.unsplash.com/photo-1518509562904-e7ef99cdcc86?auto=format&fit=crop&w=1000&q=80',
  true
),
(
  'Eksplorasi Bromo Sunrise & Kawah Ijen',
  'eksplorasi-bromo-sunrise-kawah-ijen',
  'Jawa Timur',
  3,
  1950000,
  'Saksikan matahari terbit keemasan di Penanjakan Bromo dan fenomena api biru (Blue Fire) di Kawah Ijen.',
  'Perjalanan petualangan alam Jawa Timur yang populer. Menggunakan Jeep 4x4 menjelajahi lautan pasir Bromo, Bukit Teletubbies, dan Kawah Bromo, dilanjutkan pendakian ringan menuju Kawah Ijen untuk melihat Blue Fire yang langka.',
  E'Hari 1: Penjemputan Malang/Surabaya - Perjalanan menuju kawasan Bromo - Check-in Homestay\nHari 2: Jeep Bromo Sunrise (Penanjakan, Kawah Bromo, Pasir Berbisik, Savana) - Menuju Bondowoso/Banyuwangi\nHari 3: Trekking Kawah Ijen (Blue Fire & Danau Kawah) - Kembali ke Surabaya/Ketapang',
  E'Transportasi wisata AC (Hiace/Avanza)\nSewa Jeep 4x4 Bromo\nPenginapan 2 malam (Bromo & Ijen area)\nTiket masuk TNBTS & TWA Kawah Ijen\nMasker gas & senter untuk Ijen\nPemandu lokal berpengalaman',
  E'Makan di luar jadwal sarapan penginapan\nSewa kuda di area Bromo\nSewa jaket tebal atau troli di Ijen\nTiket kereta/pesawat ke titik temu',
  'https://images.unsplash.com/photo-1588668214407-6ea9a6d8c272?auto=format&fit=crop&w=1000&q=80',
  true
),
(
  'Jelajah Budaya & Alam Yogyakarta',
  'jelajah-budaya-alam-yogyakarta',
  'Yogyakarta',
  3,
  1650000,
  'Wisata lengkap ke Candi Prambanan, Lava Tour Merapi, Goa Pindul, dan menikmati senja di Tebing Breksi.',
  'Paket liburan santai dan edukatif di Daerah Istimewa Yogyakarta. Mengajak Anda menelusuri sejarah candi megah, serunya naik jeep di lereng Gunung Merapi, menyusuri sungai bawah tanah, hingga berburu kuliner khas Malioboro.',
  E'Hari 1: Penjemputan Stasiun/Bandara YIA - Tebing Breksi - Candi Prambanan - Malioboro\nHari 2: Sunrise Punthuk Setumbu - Lava Tour Jeep Merapi - Taman Sari - Keraton Yogyakarta\nHari 3: Cave Tubing Goa Pindul - Pantai Indrayanti - Belanja Bakpia - Drop Stasiun/Bandara',
  E'Hotel bintang 3 di area pusat kota (2 malam)\nMobil wisata AC + driver ramah\nSewa Jeep Lava Tour Merapi & perlengkapan Goa Pindul\nTiket masuk seluruh destinasi sesuai jadwal\nSarapan hotel 2x & air mineral',
  E'Tiket kereta api / pesawat PP\nMakan siang dan makan malam (bebas pilih kuliner)\nPengeluaran pribadi & oleh-oleh',
  'https://images.unsplash.com/photo-1596402184320-417e7178b2cd?auto=format&fit=crop&w=1000&q=80',
  true
),
(
  'Surga Tersembunyi Raja Ampat Wayag',
  'surga-tersembunyi-raja-ampat-wayag',
  'Papua Barat',
  4,
  7950000,
  'Nikmati gugusan pulau karst ikonik Piaynemo, Kali Biru, dan terumbu karang terbaik dunia di Raja Ampat.',
  'Paket eksklusif menjelajahi keindahan bahari Raja Ampat selama 4 hari 3 malam dari Sorong. Anda akan diajak mengunjungi puncak Piaynemo, Telaga Bintang, Desa Wisata Arborek, Pasir Timbul, dan berenang di jernihnya Kali Biru.',
  E'Hari 1: Penjemputan Bandara Sorong - Fast Boat ke Waisai - Check-in Resort/Homestay\nHari 2: Eksplorasi Piaynemo - Telaga Bintang - Desa Arborek - Pasir Timbul Mansuar\nHari 3: Kali Biru Warsambin - Friwen Beach - Snorkeling Spot Terumbu Karang\nHari 4: Check-out - Fast Boat ke Sorong - Belanja Oleh-oleh - Drop Bandara Sorong',
  E'Resort/Homestay pinggir pantai AC (3 malam)\nSpeedboat khusus selama island hopping\nTiket kapal cepat PP Sorong - Waisai\nMakan 3x sehari selama tur\nAlat snorkeling lengkap & pemandu lokal',
  E'Tiket pesawat ke Sorong (SOQ)\nKartu Jasa Lingkungan (PIN) Raja Ampat\nSewa alat selam (diving) tambahan\nKeperluan pribadi',
  'https://images.unsplash.com/photo-1516690561799-46d8f74f9abf?auto=format&fit=crop&w=1000&q=80',
  true
)
on conflict (slug) do nothing;
