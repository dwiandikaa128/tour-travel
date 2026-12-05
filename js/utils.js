/**
 * Kumpulan fungsi utilitas bersama untuk halaman publik dan admin.
 */

/**
 * Mengubah angka menjadi format mata uang Rupiah (contoh: Rp 1.500.000).
 * @param {number|string} angka - Nominal harga
 * @returns {string} String terformat Rupiah
 */
export function formatRupiah(angka) {
  const nominal = Number(angka);
  if (Number.isNaN(nominal)) return "Rp 0";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(nominal);
}

/**
 * Memformat string tanggal (YYYY-MM-DD atau ISO) menjadi format tanggal Indonesia.
 * Contoh: "2026-12-20" -> "20 Desember 2026".
 * @param {string} tanggalStr - String tanggal
 * @returns {string} Tanggal dalam format lokal Indonesia
 */
export function formatTanggal(tanggalStr) {
  if (!tanggalStr) return "-";
  // Tangani format YYYY-MM-DD agar tidak bergeser karena zona waktu UTC
  const cocok = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggalStr).trim());
  const tanggal = cocok
    ? new Date(Number(cocok[1]), Number(cocok[2]) - 1, Number(cocok[3]))
    : new Date(tanggalStr);

  if (Number.isNaN(tanggal.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(tanggal);
}

/**
 * Meng-escape karakter HTML berbahaya untuk mencegah serangan XSS
 * saat merender data dari database atau input pengguna ke dalam HTML.
 * @param {unknown} nilai - Teks yang akan ditampilkan
 * @returns {string} Teks aman untuk disisipkan ke DOM
 */
export function escapeHTML(nilai) {
  if (nilai === null || nilai === undefined) return "";
  return String(nilai)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/**
 * Membuat kode booking unik dengan format TRV-YYYYMMDD-XXXX (4 digit acak).
 * @returns {string} Kode booking baru
 */
export function generateBookingCode() {
  const sekarang = new Date();
  const tahun = sekarang.getFullYear();
  const bulan = String(sekarang.getMonth() + 1).padStart(2, "0");
  const hari = String(sekarang.getDate()).padStart(2, "0");
  const acak = String(Math.floor(1000 + Math.random() * 9000));
  return `TRV-${tahun}${bulan}${hari}-${acak}`;
}

/**
 * Mengubah teks (misal nama paket) menjadi slug URL yang rapi.
 * @param {string} teks - Teks sumber
 * @returns {string} Slug huruf kecil dengan tanda hubung
 */
export function slugify(teks) {
  return String(teks || "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

/**
 * Menormalkan nomor telepon Indonesia ke format internasional WhatsApp (628...).
 * @param {string} nomor - Nomor telepon (contoh: 08123456789 atau +628123456789)
 * @returns {string} Nomor berawalan 628 tanpa tanda + atau spasi
 */
export function formatNomorWA(nomor) {
  let bersih = String(nomor || "").replace(/\D/g, "");
  if (bersih.startsWith("0")) {
    bersih = "62" + bersih.slice(1);
  }
  return bersih;
}

/**
 * Membuat URL WhatsApp (wa.me) lengkap dengan pesan yang sudah di-encode.
 * @param {string} nomor - Nomor tujuan
 * @param {string} pesan - Isi pesan teks
 * @returns {string} URL siap pakai
 */
export function buatLinkWhatsApp(nomor, pesan = "") {
  const nomorValid = formatNomorWA(nomor);
  const query = pesan ? `?text=${encodeURIComponent(pesan)}` : "";
  return `https://wa.me/${nomorValid}${query}`;
}

/**
 * Mengambil nilai parameter query dari URL saat ini.
 * @param {string} nama - Nama parameter query
 * @returns {string|null} Nilai parameter atau null jika tidak ada
 */
export function getQueryParam(nama) {
  return new URLSearchParams(window.location.search).get(nama);
}
