/**
 * Konfigurasi utama Supabase dan kontak WhatsApp pemilik usaha.
 * Semua file JS lain mengambil instance `supabase` dan `WA_NUMBER` dari sini.
 * Catatan: hanya gunakan publishable/anon key di sisi frontend (JANGAN service_role).
 */
import { createClient } from "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

const SUPABASE_URL = "https://cutkykvdgpqxhbkxybcj.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_3fCBfIzhdpqE6g0hoD9yrA_X9G22jWm";
const WA_NUMBER = "6287861826050"; // GANTI dengan nomor WA pemilik, format internasional tanpa +

// Inisialisasi client Supabase v2
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export { supabase, SUPABASE_URL, SUPABASE_ANON_KEY, WA_NUMBER };
