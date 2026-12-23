/**
 * Logika panel admin NusantaraTrip.
 * Tahap 4: Autentikasi (login tanpa registrasi), guard sesi, logout,
 * layout sidebar/navbar admin, dan dashboard ringkasan.
 */
import { supabase } from "./supabase.js";
import {
  buatLinkWhatsApp,
  escapeHTML,
  formatRupiah,
  formatTanggal,
  slugify,
} from "./utils.js";

const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=800&q=80";

function sanitizeImageUrl(url) {
  if (!url || typeof url !== "string") return FALLBACK_IMAGE;
  const trimmed = url.trim();
  if (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    trimmed.startsWith("/") ||
    trimmed.startsWith("./")
  ) {
    return trimmed;
  }
  return FALLBACK_IMAGE;
}

/* ============================================================================
 * GUARD AUTENTIKASI & LOGOUT
 * ============================================================================ */

/**
 * Memastikan admin sudah login sebelum mengakses halaman admin.
 * Jika belum login, otomatis dialihkan ke admin/login.html.
 * @returns {Promise<import("@supabase/supabase-js").Session|null>}
 */
export async function requireAdminSession() {
  try {
    const {
      data: { session },
      error,
    } = await supabase.auth.getSession();

    if (error || !session) {
      window.location.replace("login.html");
      return null;
    }
    return session;
  } catch (err) {
    console.error("Gagal memeriksa sesi admin:", err);
    window.location.replace("login.html");
    return null;
  }
}

/**
 * Keluar dari sesi admin lalu kembali ke halaman login.
 */
export async function logoutAdmin() {
  try {
    await supabase.auth.signOut();
  } catch (err) {
    console.error("Gagal logout:", err);
  } finally {
    window.location.replace("login.html");
  }
}

/* ============================================================================
 * KOMPONEN UI ADMIN (Layout, Status Badge, Loading/Error/Empty State)
 * ============================================================================ */

const STATUS_META = {
  pending: {
    label: "Pending",
    kelas: "bg-amber-100 text-amber-800 border-amber-200",
  },
  confirmed: {
    label: "Confirmed",
    kelas: "bg-emerald-100 text-emerald-800 border-emerald-200",
  },
  completed: {
    label: "Completed",
    kelas: "bg-sky-100 text-sky-800 border-sky-200",
  },
  cancelled: {
    label: "Cancelled",
    kelas: "bg-rose-100 text-rose-800 border-rose-200",
  },
};

/**
 * Menampilkan notifikasi toast mengambang di pojok kanan bawah.
 * @param {string} pesan
 * @param {'success'|'error'|'info'} tipe
 */
export function showAdminToast(pesan, tipe = "success") {
  let root = document.getElementById("admin-toast-root");
  if (!root) {
    root = document.createElement("div");
    root.id = "admin-toast-root";
    root.className = "fixed bottom-5 right-5 z-[70] flex flex-col gap-2 max-w-sm w-[calc(100%-2.5rem)]";
    document.body.appendChild(root);
  }

  const warna =
    tipe === "error"
      ? "bg-rose-600 text-white"
      : tipe === "info"
        ? "bg-slate-800 text-white"
        : "bg-emerald-600 text-white";

  const toast = document.createElement("div");
  toast.className = `${warna} px-4 py-3 rounded-xl shadow-lg text-sm font-medium flex items-center justify-between gap-3 transition-opacity duration-300`;
  toast.innerHTML = `<span>${escapeHTML(pesan)}</span>`;

  root.appendChild(toast);
  setTimeout(() => {
    toast.classList.add("opacity-0");
    setTimeout(() => toast.remove(), 300);
  }, 3500);
}

export function renderAdminEmpty(container, judul, deskripsi, actionHTML = "") {
  if (!container) return;
  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 p-10 text-center">
      <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
        </svg>
      </div>
      <h3 class="text-base font-bold text-slate-900">${escapeHTML(judul)}</h3>
      <p class="text-sm text-slate-500 mt-1">${escapeHTML(deskripsi)}</p>
      ${actionHTML}
    </div>
  `;
}

/**
 * Mengembalikan badge HTML berwarna untuk status booking.
 * @param {string} status
 */
export function renderStatusBadge(status) {
  const meta = STATUS_META[status] || {
    label: status || "Tidak Diketahui",
    kelas: "bg-slate-100 text-slate-700 border-slate-200",
  };
  return `<span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${meta.kelas}">${escapeHTML(meta.label)}</span>`;
}

export function renderAdminLoading(container, pesan = "Memuat data...") {
  if (!container) return;
  container.innerHTML = `
    <div class="bg-white rounded-2xl border border-slate-200 p-12 flex flex-col items-center justify-center text-center">
      <div class="w-10 h-10 border-4 border-teal-200 border-t-teal-600 rounded-full animate-spin mb-3"></div>
      <p class="text-sm font-medium text-slate-600">${escapeHTML(pesan)}</p>
    </div>
  `;
}

export function renderAdminError(
  container,
  pesan = "Terjadi kesalahan saat mengambil data.",
  onRetry = null
) {
  if (!container) return;
  const retryId = `admin-retry-${Math.random().toString(36).slice(2, 8)}`;
  const btnHTML = onRetry
    ? `<button type="button" id="${retryId}" class="mt-4 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-sm font-semibold transition-colors">Coba Lagi</button>`
    : "";

  container.innerHTML = `
    <div class="bg-rose-50 border border-rose-200 rounded-2xl p-8 text-center">
      <div class="w-12 h-12 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto mb-3">
        <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
          <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
        </svg>
      </div>
      <h3 class="text-base font-bold text-rose-900">Gagal Memuat Data</h3>
      <p class="text-sm text-rose-700 mt-1">${escapeHTML(pesan)}</p>
      ${btnHTML}
    </div>
  `;

  if (onRetry) {
    document.getElementById(retryId)?.addEventListener("click", onRetry);
  }
}

/**
 * Merender shell layout admin (sidebar responsif + topbar dengan email admin & logout).
 * @param {string} halamanAktif - 'dashboard' | 'booking' | 'paket'
 * @param {string} emailAdmin - Email admin yang sedang login
 * @param {string} judulHalaman - Judul yang tampil di header atas
 */
export function renderAdminLayout(
  halamanAktif = "dashboard",
  emailAdmin = "",
  judulHalaman = "Dashboard Admin"
) {
  const sidebarContainer = document.getElementById("admin-sidebar-container");
  const topbarContainer = document.getElementById("admin-topbar-container");

  const menuItems = [
    {
      id: "dashboard",
      label: "Dashboard",
      href: "dashboard.html",
      icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6" />`,
    },
    {
      id: "booking",
      label: "Booking",
      href: "booking.html",
      icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01" />`,
    },
    {
      id: "paket",
      label: "Paket",
      href: "paket.html",
      icon: `<path stroke-linecap="round" stroke-linejoin="round" d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />`,
    },
  ];

  const renderLinks = () =>
    menuItems
      .map((item) => {
        const aktif = item.id === halamanAktif;
        const kelas = aktif
          ? "bg-teal-600 text-white shadow-sm"
          : "text-slate-300 hover:bg-slate-800 hover:text-white";
        return `
          <a href="${item.href}" class="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${kelas}">
            <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              ${item.icon}
            </svg>
            <span>${escapeHTML(item.label)}</span>
          </a>
        `;
      })
      .join("");

  if (sidebarContainer) {
    sidebarContainer.innerHTML = `
      <!-- Backdrop mobile -->
      <div id="admin-sidebar-backdrop" class="hidden fixed inset-0 z-40 bg-slate-900/50 lg:hidden"></div>

      <aside id="admin-sidebar" class="fixed inset-y-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transform -translate-x-full lg:translate-x-0 transition-transform duration-200">
        <div class="h-16 px-5 flex items-center justify-between border-b border-slate-800">
          <a href="dashboard.html" class="flex items-center gap-2.5">
            <span class="w-9 h-9 rounded-xl bg-gradient-to-br from-teal-500 to-sky-600 flex items-center justify-center text-white font-bold">
              BG
            </span>
            <div class="leading-tight">
              <span class="block text-base font-bold">Bali Guide <span class="text-teal-400">Together</span></span>
              <span class="block text-[11px] text-slate-400">Panel Admin</span>
            </div>
          </a>
          <button type="button" id="btn-close-sidebar" aria-label="Tutup menu" class="lg:hidden p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800">
            <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav class="flex-1 p-4 space-y-1.5 overflow-y-auto" aria-label="Navigasi Admin">
          ${renderLinks()}
          <div class="pt-4 mt-4 border-t border-slate-800">
            <a href="../index.html" target="_blank" rel="noopener noreferrer" class="flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-slate-300 hover:bg-slate-800 hover:text-white transition-colors">
              <svg class="w-5 h-5 shrink-0" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                <path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" />
              </svg>
              <span>Lihat Website</span>
            </a>
          </div>
        </nav>

        <div class="p-4 border-t border-slate-800">
          <div class="px-3 py-2 mb-2 rounded-xl bg-slate-800/70">
            <span class="block text-[11px] text-slate-400 uppercase tracking-wider">Login sebagai</span>
            <span class="block text-xs font-semibold text-white truncate">${escapeHTML(emailAdmin || "Admin")}</span>
          </div>
          <button
            type="button"
            id="btn-logout-sidebar"
            class="w-full flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600/90 hover:bg-rose-600 text-white text-sm font-semibold transition-colors"
          >
            <svg class="w-4 h-4" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
            </svg>
            Logout
          </button>
        </div>
      </aside>
    `;
  }

  if (topbarContainer) {
    topbarContainer.innerHTML = `
      <header class="sticky top-0 z-30 h-16 bg-white border-b border-slate-200 px-4 sm:px-6 lg:px-8 flex items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <button
            type="button"
            id="btn-open-sidebar"
            aria-label="Buka menu admin"
            class="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100"
          >
            <svg class="w-6 h-6" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
              <path stroke-linecap="round" stroke-linejoin="round" d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <h1 class="text-lg sm:text-xl font-bold text-slate-900 truncate">${escapeHTML(judulHalaman)}</h1>
        </div>

        <div class="flex items-center gap-3">
          <div class="hidden sm:flex items-center gap-2 px-3 py-1.5 rounded-full bg-slate-100 text-xs font-medium text-slate-700">
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            <span class="max-w-[180px] truncate">${escapeHTML(emailAdmin || "Admin")}</span>
          </div>
          <button
            type="button"
            id="btn-logout-topbar"
            class="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-rose-50 hover:border-rose-200 hover:text-rose-700 text-slate-700 text-xs sm:text-sm font-semibold transition-colors"
          >
            Logout
          </button>
        </div>
      </header>
    `;
  }

  // Event toggle sidebar mobile & tombol logout
  const sidebar = document.getElementById("admin-sidebar");
  const backdrop = document.getElementById("admin-sidebar-backdrop");
  const openBtn = document.getElementById("btn-open-sidebar");
  const closeBtn = document.getElementById("btn-close-sidebar");

  function bukaSidebar() {
    sidebar?.classList.remove("-translate-x-full");
    backdrop?.classList.remove("hidden");
  }
  function tutupSidebar() {
    sidebar?.classList.add("-translate-x-full");
    backdrop?.classList.add("hidden");
  }

  openBtn?.addEventListener("click", bukaSidebar);
  closeBtn?.addEventListener("click", tutupSidebar);
  backdrop?.addEventListener("click", tutupSidebar);

  document.getElementById("btn-logout-sidebar")?.addEventListener("click", logoutAdmin);
  document.getElementById("btn-logout-topbar")?.addEventListener("click", logoutAdmin);
}

/* ============================================================================
 * HALAMAN LOGIN ADMIN (admin/login.html)
 * ============================================================================ */

export async function initAdminLoginPage() {
  const form = document.getElementById("login-form");
  const errorBox = document.getElementById("login-error");
  const submitBtn = document.getElementById("btn-login");
  const loadingOverlay = document.getElementById("login-session-check");

  // Cek apakah admin sudah memiliki sesi aktif; jika ya langsung ke dashboard
  try {
    const {
      data: { session },
    } = await supabase.auth.getSession();
    if (session) {
      window.location.replace("dashboard.html");
      return;
    }
  } catch (err) {
    console.error("Gagal cek sesi awal:", err);
  } finally {
    loadingOverlay?.classList.add("hidden");
  }

  function tampilkanError(pesan) {
    if (!errorBox) return;
    errorBox.textContent = pesan;
    errorBox.classList.remove("hidden");
  }

  function sembunyikanError() {
    errorBox?.classList.add("hidden");
  }

  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    sembunyikanError();

    const email = (document.getElementById("email")?.value || "").trim();
    const password = document.getElementById("password")?.value || "";

    if (!email || !password) {
      tampilkanError("Email dan password wajib diisi.");
      return;
    }

    const labelAsli = submitBtn.textContent;
    submitBtn.disabled = true;
    submitBtn.textContent = "Memeriksa akun...";

    try {
      const { error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        const msg = (error.message || "").toLowerCase();
        if (msg.includes("invalid login credentials")) {
          tampilkanError("Email atau password salah. Silakan periksa kembali.");
        } else if (msg.includes("email not confirmed")) {
          tampilkanError("Email admin belum dikonfirmasi di Supabase.");
        } else {
          tampilkanError("Gagal masuk. Periksa koneksi internet atau kredensial Anda.");
        }
        submitBtn.disabled = false;
        submitBtn.textContent = labelAsli;
        return;
      }

      window.location.replace("dashboard.html");
    } catch (err) {
      console.error("Error saat login:", err);
      tampilkanError("Terjadi gangguan jaringan saat mencoba masuk.");
      submitBtn.disabled = false;
      submitBtn.textContent = labelAsli;
    }
  });
}

/* ============================================================================
 * HALAMAN DASHBOARD ADMIN (admin/dashboard.html)
 * ============================================================================ */

export async function initAdminDashboardPage() {
  const session = await requireAdminSession();
  if (!session) return;

  const emailAdmin = session.user?.email || "Admin";
  renderAdminLayout("dashboard", emailAdmin, "Dashboard Ringkasan");

  const contentContainer = document.getElementById("dashboard-content");
  if (!contentContainer) return;

  async function muatDashboard() {
    renderAdminLoading(contentContainer, "Memuat statistik pemesanan...");

    try {
      const { data: bookings, error } = await supabase
        .from("bookings")
        .select(
          "id, booking_code, package_id, customer_name, phone, travel_date, participants, total_price, status, created_at, packages(name)"
        )
        .order("created_at", { ascending: false });

      if (error) throw error;

      const semuaBooking = bookings || [];

      // Hitung metrik utama
      const jumlahPending = semuaBooking.filter((b) => b.status === "pending").length;
      const totalBooking = semuaBooking.length;
      const estimasiOmzet = semuaBooking
        .filter((b) => b.status === "confirmed" || b.status === "completed")
        .reduce((acc, b) => acc + (Number(b.total_price) || 0), 0);

      // Hitung paket terlaris (utamakan yang tidak dibatalkan; fallback ke semua jika perlu)
      const basisTerlaris = semuaBooking.filter((b) => b.status !== "cancelled");
      const sumberHitung = basisTerlaris.length > 0 ? basisTerlaris : semuaBooking;
      const petaPaket = new Map();

      for (const item of sumberHitung) {
        const namaPaket = item.packages?.name || "Paket Tidak Diketahui";
        const key = item.package_id || namaPaket;
        const saatIni = petaPaket.get(key) || {
          name: namaPaket,
          count: 0,
          participants: 0,
        };
        saatIni.count += 1;
        saatIni.participants += Number(item.participants) || 0;
        petaPaket.set(key, saatIni);
      }

      const peringkatPaket = Array.from(petaPaket.values()).sort(
        (a, b) => b.count - a.count || b.participants - a.participants
      );
      const paketTerlaris = peringkatPaket[0] || null;
      const limaTerbaru = semuaBooking.slice(0, 5);

      // Render tabel 5 booking terbaru
      const terbaruHTML =
        limaTerbaru.length > 0
          ? `
            <div class="overflow-x-auto">
              <table class="w-full text-left border-collapse">
                <thead>
                  <tr class="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 bg-slate-50">
                    <th class="py-3 px-4 font-semibold">Kode</th>
                    <th class="py-3 px-4 font-semibold">Pelanggan</th>
                    <th class="py-3 px-4 font-semibold">Paket</th>
                    <th class="py-3 px-4 font-semibold">Tgl Berangkat</th>
                    <th class="py-3 px-4 font-semibold">Peserta</th>
                    <th class="py-3 px-4 font-semibold">Total</th>
                    <th class="py-3 px-4 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100 text-sm">
                  ${limaTerbaru
                    .map((b) => {
                      const namaPaket = b.packages?.name || "Paket Dihapus";
                      return `
                        <tr class="hover:bg-slate-50/80 transition-colors">
                          <td class="py-3.5 px-4 font-mono text-xs font-bold text-slate-800 whitespace-nowrap">${escapeHTML(b.booking_code)}</td>
                          <td class="py-3.5 px-4">
                            <span class="block font-semibold text-slate-900">${escapeHTML(b.customer_name)}</span>
                            <span class="block text-xs text-slate-500">${escapeHTML(b.phone)}</span>
                          </td>
                          <td class="py-3.5 px-4 text-slate-700">${escapeHTML(namaPaket)}</td>
                          <td class="py-3.5 px-4 text-slate-600 whitespace-nowrap">${escapeHTML(formatTanggal(b.travel_date))}</td>
                          <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${escapeHTML(b.participants)} org</td>
                          <td class="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">${escapeHTML(formatRupiah(b.total_price))}</td>
                          <td class="py-3.5 px-4 whitespace-nowrap">${renderStatusBadge(b.status)}</td>
                        </tr>
                      `;
                    })
                    .join("")}
                </tbody>
              </table>
            </div>
          `
          : `
            <div class="p-10 text-center">
              <div class="w-11 h-11 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-2.5">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v7m16 0v5a2 2 0 01-2 2H6a2 2 0 01-2-2v-5m16 0h-2.586a1 1 0 00-.707.293l-2.414 2.414a1 1 0 01-.707.293h-3.172a1 1 0 01-.707-.293l-2.414-2.414A1 1 0 006.586 13H4" />
                </svg>
              </div>
              <p class="text-sm font-semibold text-slate-800">Belum ada data booking</p>
              <p class="text-xs text-slate-500 mt-1">Booking baru dari pengunjung akan tampil di sini.</p>
            </div>
          `;

      // Render peringkat paket terlaris (maksimal 5)
      const terlarisListHTML =
        peringkatPaket.length > 0
          ? `
            <ul class="divide-y divide-slate-100">
              ${peringkatPaket
                .slice(0, 5)
                .map(
                  (p, index) => `
                  <li class="py-3.5 flex items-center justify-between gap-3">
                    <div class="flex items-center gap-3 min-w-0">
                      <span class="w-7 h-7 rounded-lg ${index === 0 ? "bg-amber-100 text-amber-700" : "bg-slate-100 text-slate-600"} text-xs font-bold flex items-center justify-center shrink-0">
                        ${index + 1}
                      </span>
                      <div class="min-w-0">
                        <p class="text-sm font-semibold text-slate-900 truncate">${escapeHTML(p.name)}</p>
                        <p class="text-xs text-slate-500">${escapeHTML(p.participants)} total peserta</p>
                      </div>
                    </div>
                    <span class="px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 text-xs font-bold whitespace-nowrap">
                      ${escapeHTML(p.count)} booking
                    </span>
                  </li>
                `
                )
                .join("")}
            </ul>
          `
          : `<p class="text-sm text-slate-500 py-6 text-center">Belum ada paket yang dipesan.</p>`;

      contentContainer.innerHTML = `
        <!-- Kartu Statistik Ringkasan -->
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
          <!-- Booking Pending -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Booking Pending</span>
              <span class="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-3xl font-extrabold text-slate-900">${escapeHTML(jumlahPending)}</p>
            <p class="mt-1 text-xs text-slate-500">Menunggu konfirmasi admin</p>
          </div>

          <!-- Total Booking -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Total Booking</span>
              <span class="w-9 h-9 rounded-xl bg-sky-100 text-sky-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-3xl font-extrabold text-slate-900">${escapeHTML(totalBooking)}</p>
            <p class="mt-1 text-xs text-slate-500">Seluruh riwayat pemesanan</p>
          </div>

          <!-- Estimasi Omzet -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Estimasi Omzet</span>
              <span class="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-2xl sm:text-3xl font-extrabold text-teal-700 truncate">${escapeHTML(formatRupiah(estimasiOmzet))}</p>
            <p class="mt-1 text-xs text-slate-500">Status confirmed &amp; completed</p>
          </div>

          <!-- Paket Terlaris -->
          <div class="bg-white rounded-2xl border border-slate-200 p-5 shadow-sm">
            <div class="flex items-center justify-between">
              <span class="text-xs font-semibold uppercase tracking-wider text-slate-500">Paket Terlaris</span>
              <span class="w-9 h-9 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center">
                <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
                </svg>
              </span>
            </div>
            <p class="mt-3 text-base font-extrabold text-slate-900 line-clamp-2">
              ${paketTerlaris ? escapeHTML(paketTerlaris.name) : "-"}
            </p>
            <p class="mt-1 text-xs text-slate-500">
              ${paketTerlaris ? `${escapeHTML(paketTerlaris.count)} booking (${escapeHTML(paketTerlaris.participants)} peserta)` : "Belum ada pemesanan"}
            </p>
          </div>
        </div>

        <!-- Konten Bawah: 5 Booking Terbaru & Daftar Paket Terlaris -->
        <div class="mt-6 grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
          <section class="xl:col-span-2 bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
            <div class="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-3">
              <div>
                <h2 class="text-base font-bold text-slate-900">5 Booking Terbaru</h2>
                <p class="text-xs text-slate-500">Daftar pemesanan terakhir yang masuk</p>
              </div>
              <a href="booking.html" class="text-xs sm:text-sm font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap">
                Kelola Semua &rarr;
              </a>
            </div>
            ${terbaruHTML}
          </section>

          <section class="bg-white rounded-2xl border border-slate-200 shadow-sm p-5">
            <div class="flex items-center justify-between gap-2 pb-3 border-b border-slate-200">
              <div>
                <h2 class="text-base font-bold text-slate-900">Peringkat Paket Terlaris</h2>
                <p class="text-xs text-slate-500">Berdasarkan jumlah booking</p>
              </div>
              <a href="paket.html" class="text-xs font-semibold text-teal-700 hover:text-teal-800 whitespace-nowrap">
                Kelola Paket &rarr;
              </a>
            </div>
            ${terlarisListHTML}
          </section>
        </div>
      `;
    } catch (err) {
      console.error("Gagal memuat dashboard:", err);
      renderAdminError(
        contentContainer,
        "Tidak dapat mengambil data statistik dari Supabase.",
        muatDashboard
      );
    }
  }

  muatDashboard();
}

/* ============================================================================
 * HALAMAN KELOLA BOOKING (admin/booking.html)
 * ============================================================================ */

export async function initAdminBookingPage() {
  const session = await requireAdminSession();
  if (!session) return;

  renderAdminLayout("booking", session.user?.email || "Admin", "Kelola Booking");

  const tableWrapper = document.getElementById("booking-table-wrapper");
  const searchInput = document.getElementById("filter-search");
  const statusSelect = document.getElementById("filter-status");
  const dateFromInput = document.getElementById("filter-date-from");
  const dateToInput = document.getElementById("filter-date-to");
  const resetBtn = document.getElementById("btn-reset-filter");
  const exportCsvBtn = document.getElementById("btn-export-csv");
  const countEl = document.getElementById("booking-count");

  // Elemen Modal Detail
  const detailModal = document.getElementById("booking-detail-modal");
  const detailBody = document.getElementById("booking-detail-body");
  const closeDetailBtn = document.getElementById("btn-close-detail");

  let semuaBooking = [];
  let bookingTersaring = [];

  function tutupModalDetail() {
    detailModal?.classList.add("hidden");
  }

  closeDetailBtn?.addEventListener("click", tutupModalDetail);
  detailModal?.addEventListener("click", (e) => {
    if (e.target === detailModal) tutupModalDetail();
  });

  function bukaModalDetail(booking) {
    if (!detailModal || !detailBody || !booking) return;
    const namaPaket = booking.packages?.name || "Paket Dihapus";
    const pesanWA = `Halo ${booking.customer_name}, kami dari NusantaraTrip ingin mengonfirmasi booking Anda (${booking.booking_code}) untuk paket "${namaPaket}".`;
    const waLink = buatLinkWhatsApp(booking.phone, pesanWA);

    detailBody.innerHTML = `
      <div class="space-y-4">
        <div class="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
          <div>
            <span class="block text-xs text-slate-400 uppercase font-semibold">Kode Booking</span>
            <span class="font-mono text-lg font-extrabold text-slate-900">${escapeHTML(booking.booking_code)}</span>
          </div>
          <div>${renderStatusBadge(booking.status)}</div>
        </div>

        <dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Nama Pelanggan</dt>
            <dd class="font-semibold text-slate-900 mt-0.5">${escapeHTML(booking.customer_name)}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Nomor WhatsApp</dt>
            <dd class="font-semibold text-slate-900 mt-0.5">${escapeHTML(booking.phone)}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Email</dt>
            <dd class="text-slate-700 mt-0.5 break-all">${escapeHTML(booking.email || "-")}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Paket Wisata</dt>
            <dd class="font-semibold text-slate-900 mt-0.5">${escapeHTML(namaPaket)}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Tanggal Berangkat</dt>
            <dd class="text-slate-700 mt-0.5">${escapeHTML(formatTanggal(booking.travel_date))}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Jumlah Peserta</dt>
            <dd class="text-slate-700 mt-0.5">${escapeHTML(booking.participants)} orang</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Total Harga</dt>
            <dd class="font-extrabold text-teal-700 mt-0.5">${escapeHTML(formatRupiah(booking.total_price))}</dd>
          </div>
          <div>
            <dt class="text-xs text-slate-400 font-semibold uppercase">Tanggal Dibuat</dt>
            <dd class="text-slate-700 mt-0.5">${escapeHTML(formatTanggal(booking.created_at))}</dd>
          </div>
        </dl>

        <div class="pt-2">
          <span class="block text-xs text-slate-400 font-semibold uppercase mb-1">Catatan Pelanggan</span>
          <p class="text-sm text-slate-700 bg-slate-50 border border-slate-200 rounded-xl p-3 whitespace-pre-line">${escapeHTML(booking.notes || "Tidak ada catatan.")}</p>
        </div>

        <div class="pt-4 border-t border-slate-100 flex flex-col sm:flex-row justify-end gap-2.5">
          <a
            href="${escapeHTML(waLink)}"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white text-sm font-semibold transition-colors"
          >
            Hubungi Pelanggan (WA)
          </a>
          <button
            type="button"
            id="btn-modal-tutup-bawah"
            class="px-4 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors"
          >
            Tutup
          </button>
        </div>
      </div>
    `;

    document.getElementById("btn-modal-tutup-bawah")?.addEventListener("click", tutupModalDetail);
    detailModal.classList.remove("hidden");
  }

  function exportCSV() {
    if (bookingTersaring.length === 0) {
      showAdminToast("Tidak ada data booking untuk diexport.", "info");
      return;
    }

    const csvCell = (val) => {
      const str = String(val ?? "");
      return `"${str.replace(/"/g, '""')}"`;
    };

    const headers = [
      "Kode Booking",
      "Nama Pelanggan",
      "Nomor WhatsApp",
      "Email",
      "Paket Wisata",
      "Tanggal Berangkat",
      "Jumlah Peserta",
      "Total Harga",
      "Status",
      "Catatan",
      "Tanggal Dibuat",
    ];

    const rows = bookingTersaring.map((b) => [
      b.booking_code,
      b.customer_name,
      b.phone,
      b.email || "",
      b.packages?.name || "Paket Dihapus",
      b.travel_date,
      b.participants,
      b.total_price,
      b.status,
      b.notes || "",
      b.created_at,
    ]);

    const csvContent =
      "\uFEFF" +
      [headers, ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n");

    const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `booking-nusantaratrip-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);

    showAdminToast(`Berhasil mengexport ${bookingTersaring.length} data booking ke CSV.`);
  }

  function renderTabelBooking() {
    if (!tableWrapper) return;

    if (countEl) {
      countEl.textContent = `Menampilkan ${bookingTersaring.length} dari ${semuaBooking.length} booking`;
    }

    if (semuaBooking.length === 0) {
      renderAdminEmpty(
        tableWrapper,
        "Belum ada data booking",
        "Booking dari pengunjung website akan muncul di sini."
      );
      return;
    }

    if (bookingTersaring.length === 0) {
      renderAdminEmpty(
        tableWrapper,
        "Booking tidak ditemukan",
        "Tidak ada data yang cocok dengan filter pencarian atau tanggal saat ini."
      );
      return;
    }

    tableWrapper.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 bg-slate-50">
                <th class="py-3.5 px-4 font-semibold">Kode</th>
                <th class="py-3.5 px-4 font-semibold">Pelanggan</th>
                <th class="py-3.5 px-4 font-semibold">Paket</th>
                <th class="py-3.5 px-4 font-semibold">Tgl Berangkat</th>
                <th class="py-3.5 px-4 font-semibold">Peserta</th>
                <th class="py-3.5 px-4 font-semibold">Total</th>
                <th class="py-3.5 px-4 font-semibold">Status</th>
                <th class="py-3.5 px-4 font-semibold">Tgl Dibuat</th>
                <th class="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              ${bookingTersaring
                .map((b) => {
                  const namaPaket = b.packages?.name || "Paket Dihapus";
                  const pesanWA = `Halo ${b.customer_name}, kami dari NusantaraTrip terkait booking ${b.booking_code} (${namaPaket}).`;
                  const waLink = buatLinkWhatsApp(b.phone, pesanWA);
                  return `
                    <tr class="hover:bg-slate-50/80 transition-colors">
                      <td class="py-3.5 px-4 font-mono text-xs font-bold text-slate-800 whitespace-nowrap">${escapeHTML(b.booking_code)}</td>
                      <td class="py-3.5 px-4">
                        <span class="block font-semibold text-slate-900">${escapeHTML(b.customer_name)}</span>
                        <span class="block text-xs text-slate-500">${escapeHTML(b.phone)}</span>
                      </td>
                      <td class="py-3.5 px-4 text-slate-700 min-w-[160px]">${escapeHTML(namaPaket)}</td>
                      <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${escapeHTML(formatTanggal(b.travel_date))}</td>
                      <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${escapeHTML(b.participants)} org</td>
                      <td class="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">${escapeHTML(formatRupiah(b.total_price))}</td>
                      <td class="py-3.5 px-4 whitespace-nowrap" data-badge-id="${escapeHTML(b.id)}">
                        ${renderStatusBadge(b.status)}
                      </td>
                      <td class="py-3.5 px-4 text-xs text-slate-500 whitespace-nowrap">${escapeHTML(formatTanggal(b.created_at))}</td>
                      <td class="py-3.5 px-4 whitespace-nowrap">
                        <div class="flex items-center justify-end gap-2">
                          <select
                            aria-label="Ubah status ${escapeHTML(b.booking_code)}"
                            data-action="change-status"
                            data-id="${escapeHTML(b.id)}"
                            class="px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-500"
                          >
                            <option value="pending" ${b.status === "pending" ? "selected" : ""}>Pending</option>
                            <option value="confirmed" ${b.status === "confirmed" ? "selected" : ""}>Confirmed</option>
                            <option value="completed" ${b.status === "completed" ? "selected" : ""}>Completed</option>
                            <option value="cancelled" ${b.status === "cancelled" ? "selected" : ""}>Cancelled</option>
                          </select>
                          <button
                            type="button"
                            data-action="detail"
                            data-id="${escapeHTML(b.id)}"
                            class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors"
                          >
                            Detail
                          </button>
                          <a
                            href="${escapeHTML(waLink)}"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="px-2.5 py-1.5 rounded-lg bg-emerald-500 hover:bg-emerald-600 text-white text-xs font-semibold transition-colors"
                          >
                            Hubungi Pelanggan
                          </a>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Pasang event listener delegasi pada tabel
    tableWrapper.querySelectorAll('[data-action="detail"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const found = semuaBooking.find((item) => String(item.id) === String(id));
        bukaModalDetail(found);
      });
    });

    tableWrapper.querySelectorAll('[data-action="change-status"]').forEach((selectEl) => {
      selectEl.addEventListener("change", async () => {
        const id = selectEl.getAttribute("data-id");
        const target = semuaBooking.find((item) => String(item.id) === String(id));
        if (!target) return;

        const statusLama = target.status;
        const statusBaru = selectEl.value;
        selectEl.disabled = true;

        try {
          const { error } = await supabase
            .from("bookings")
            .update({ status: statusBaru })
            .eq("id", target.id);

          if (error) throw error;

          target.status = statusBaru;
          const badgeCell = tableWrapper.querySelector(`[data-badge-id="${id}"]`);
          if (badgeCell) badgeCell.innerHTML = renderStatusBadge(statusBaru);

          showAdminToast(`Status ${target.booking_code} diubah menjadi ${statusBaru}.`);
          // Jika filter status aktif, perbarui tampilan tabel
          if (statusSelect?.value) {
            terapkanFilter();
          }
        } catch (err) {
          console.error("Gagal ubah status:", err);
          selectEl.value = statusLama;
          showAdminToast("Gagal memperbarui status booking.", "error");
        } finally {
          selectEl.disabled = false;
        }
      });
    });
  }

  function terapkanFilter() {
    const q = (searchInput?.value || "").trim().toLowerCase();
    const statusDipilih = statusSelect?.value || "";
    const dariTgl = dateFromInput?.value || "";
    const sampaiTgl = dateToInput?.value || "";

    bookingTersaring = semuaBooking.filter((b) => {
      const cocokTeks =
        !q ||
        (b.booking_code || "").toLowerCase().includes(q) ||
        (b.customer_name || "").toLowerCase().includes(q) ||
        (b.phone || "").toLowerCase().includes(q);

      const cocokStatus = !statusDipilih || b.status === statusDipilih;
      const tglBerangkat = b.travel_date || "";
      const cocokDari = !dariTgl || tglBerangkat >= dariTgl;
      const cocokSampai = !sampaiTgl || tglBerangkat <= sampaiTgl;

      return cocokTeks && cocokStatus && cocokDari && cocokSampai;
    });

    renderTabelBooking();
  }

  async function muatDataBooking() {
    if (!tableWrapper) return;
    renderAdminLoading(tableWrapper, "Memuat daftar booking...");
    if (countEl) countEl.textContent = "Memuat data...";

    try {
      const { data, error } = await supabase
        .from("bookings")
        .select("*, packages(name)")
        .order("created_at", { ascending: false });

      if (error) throw error;
      semuaBooking = data || [];
      terapkanFilter();
    } catch (err) {
      console.error("Gagal memuat data booking:", err);
      if (countEl) countEl.textContent = "Gagal memuat data";
      renderAdminError(
        tableWrapper,
        "Terjadi kesalahan saat mengambil data booking dari Supabase.",
        muatDataBooking
      );
    }
  }

  searchInput?.addEventListener("input", terapkanFilter);
  statusSelect?.addEventListener("change", terapkanFilter);
  dateFromInput?.addEventListener("change", terapkanFilter);
  dateToInput?.addEventListener("change", terapkanFilter);

  resetBtn?.addEventListener("click", () => {
    if (searchInput) searchInput.value = "";
    if (statusSelect) statusSelect.value = "";
    if (dateFromInput) dateFromInput.value = "";
    if (dateToInput) dateToInput.value = "";
    terapkanFilter();
  });

  exportCsvBtn?.addEventListener("click", exportCSV);

  muatDataBooking();
}

/* ============================================================================
 * HALAMAN KELOLA PAKET WISATA (admin/paket.html)
 * ============================================================================ */

export async function initAdminPaketPage() {
  const session = await requireAdminSession();
  if (!session) return;

  renderAdminLayout("paket", session.user?.email || "Admin", "Kelola Paket Wisata");

  const listWrapper = document.getElementById("paket-table-wrapper");
  const addBtn = document.getElementById("btn-tambah-paket");
  const searchInput = document.getElementById("filter-paket-search");
  const countEl = document.getElementById("paket-count");

  // Elemen Modal Form Paket
  const modal = document.getElementById("paket-form-modal");
  const modalTitle = document.getElementById("paket-modal-title");
  const closeModalBtn = document.getElementById("btn-close-paket-modal");
  const cancelModalBtn = document.getElementById("btn-cancel-paket-modal");
  const form = document.getElementById("paket-form");
  const formErrorBox = document.getElementById("paket-form-error");
  const saveBtn = document.getElementById("btn-simpan-paket");

  const inputId = document.getElementById("pkg-id");
  const inputName = document.getElementById("pkg-name");
  const inputSlug = document.getElementById("pkg-slug");
  const inputDest = document.getElementById("pkg-destination");
  const inputDuration = document.getElementById("pkg-duration");
  const inputPrice = document.getElementById("pkg-price");
  const inputShortDesc = document.getElementById("pkg-short-desc");
  const inputDesc = document.getElementById("pkg-desc");
  const inputItinerary = document.getElementById("pkg-itinerary");
  const inputIncludes = document.getElementById("pkg-includes");
  const inputExcludes = document.getElementById("pkg-excludes");
  const inputActive = document.getElementById("pkg-active");
  const inputImageUrl = document.getElementById("pkg-image-url");
  const inputImageFile = document.getElementById("pkg-image-file");
  const imagePreview = document.getElementById("pkg-image-preview");
  const imageFileHint = document.getElementById("pkg-image-hint");

  let semuaPaket = [];
  let slugEditedManually = false;
  let selectedFile = null;
  let previewObjectUrl = null;

  function bersihkanPreviewBlob() {
    if (previewObjectUrl) {
      URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = null;
    }
  }

  function tutupModalPaket() {
    bersihkanPreviewBlob();
    selectedFile = null;
    modal?.classList.add("hidden");
  }

  function tampilkanErrorForm(pesan) {
    if (!formErrorBox) return;
    formErrorBox.textContent = pesan;
    formErrorBox.classList.remove("hidden");
    formErrorBox.scrollIntoView({ behavior: "smooth", block: "nearest" });
  }

  function sembunyikanErrorForm() {
    formErrorBox?.classList.add("hidden");
  }

  function bukaModalPaket(pkg = null) {
    sembunyikanErrorForm();
    bersihkanPreviewBlob();
    selectedFile = null;
    if (inputImageFile) inputImageFile.value = "";

    const modeEdit = Boolean(pkg);
    slugEditedManually = modeEdit;

    if (modalTitle) {
      modalTitle.textContent = modeEdit ? "Edit Paket Wisata" : "Tambah Paket Wisata Baru";
    }

    inputId.value = pkg?.id || "";
    inputName.value = pkg?.name || "";
    inputSlug.value = pkg?.slug || "";
    inputDest.value = pkg?.destination || "";
    inputDuration.value = pkg?.duration_days ?? 3;
    inputPrice.value = pkg?.price ?? "";
    inputShortDesc.value = pkg?.short_description || "";
    inputDesc.value = pkg?.description || "";
    inputItinerary.value = pkg?.itinerary || "";
    inputIncludes.value = pkg?.includes || "";
    inputExcludes.value = pkg?.excludes || "";
    inputActive.checked = pkg ? Boolean(pkg.is_active) : true;
    inputImageUrl.value = pkg?.image_url || "";

    if (imagePreview) {
      imagePreview.src = sanitizeImageUrl(pkg?.image_url);
    }
    if (imageFileHint) {
      imageFileHint.textContent = pkg?.image_url
        ? "Saat ini memakai gambar tersimpan. Pilih file baru jika ingin mengganti."
        : "Format JPG/PNG/WebP, maksimal 2 MB.";
    }

    modal?.classList.remove("hidden");
  }

  // Slug otomatis dari nama saat tambah baru (atau jika belum diubah manual)
  inputName?.addEventListener("input", () => {
    if (!slugEditedManually && inputSlug) {
      inputSlug.value = slugify(inputName.value);
    }
  });

  inputSlug?.addEventListener("input", () => {
    slugEditedManually = true;
  });

  // Validasi & preview file gambar sebelum upload
  inputImageFile?.addEventListener("change", () => {
    sembunyikanErrorForm();
    const file = inputImageFile.files?.[0];
    if (!file) {
      selectedFile = null;
      return;
    }

    if (!file.type.startsWith("image/")) {
      tampilkanErrorForm("File yang dipilih harus berupa gambar (JPG, PNG, atau WebP).");
      inputImageFile.value = "";
      selectedFile = null;
      return;
    }

    const MAX_BYTES = 2 * 1024 * 1024; // 2 MB
    if (file.size > MAX_BYTES) {
      tampilkanErrorForm("Ukuran gambar maksimal 2 MB. Silakan kompres atau pilih gambar lain.");
      inputImageFile.value = "";
      selectedFile = null;
      return;
    }

    selectedFile = file;
    bersihkanPreviewBlob();
    previewObjectUrl = URL.createObjectURL(file);
    if (imagePreview) imagePreview.src = previewObjectUrl;
    if (imageFileHint) {
      const kb = Math.round(file.size / 1024);
      imageFileHint.textContent = `File siap diupload: ${file.name} (${kb} KB)`;
    }
  });

  addBtn?.addEventListener("click", () => bukaModalPaket(null));
  closeModalBtn?.addEventListener("click", tutupModalPaket);
  cancelModalBtn?.addEventListener("click", tutupModalPaket);
  modal?.addEventListener("click", (e) => {
    if (e.target === modal) tutupModalPaket();
  });

  // Simpan (Tambah / Edit) Paket + Upload Gambar
  form?.addEventListener("submit", async (e) => {
    e.preventDefault();
    sembunyikanErrorForm();

    const idEdit = (inputId.value || "").trim();
    const name = (inputName.value || "").trim();
    const slug = slugify(inputSlug.value || name);
    const destination = (inputDest.value || "").trim();
    const durationDays = parseInt(inputDuration.value, 10);
    const price = Number(inputPrice.value);
    const shortDescription = (inputShortDesc.value || "").trim();
    const description = (inputDesc.value || "").trim();
    const itinerary = (inputItinerary.value || "").trim();
    const includes = (inputIncludes.value || "").trim();
    const excludes = (inputExcludes.value || "").trim();
    const isActive = Boolean(inputActive.checked);
    let imageUrl = (inputImageUrl.value || "").trim();

    if (!name) {
      tampilkanErrorForm("Nama paket wajib diisi.");
      inputName.focus();
      return;
    }
    if (!slug) {
      tampilkanErrorForm("Slug paket wajib diisi.");
      inputSlug.focus();
      return;
    }
    if (!destination) {
      tampilkanErrorForm("Destinasi wajib diisi.");
      inputDest.focus();
      return;
    }
    if (!Number.isInteger(durationDays) || durationDays < 1) {
      tampilkanErrorForm("Durasi perjalanan minimal 1 hari.");
      inputDuration.focus();
      return;
    }
    if (Number.isNaN(price) || price < 0) {
      tampilkanErrorForm("Harga paket harus berupa angka valid (minimal 0).");
      inputPrice.focus();
      return;
    }

    const labelAsli = saveBtn.textContent;
    saveBtn.disabled = true;
    saveBtn.textContent = selectedFile ? "Mengupload gambar..." : "Menyimpan...";

    try {
      // Upload gambar baru ke bucket "package-images" jika ada file yang dipilih
      if (selectedFile) {
        const ext = (selectedFile.name.split(".").pop() || "jpg")
          .toLowerCase()
          .replace(/[^a-z0-9]/g, "");
        const fileName = `${Date.now()}-${slug}.${ext || "jpg"}`;

        const { error: uploadError } = await supabase.storage
          .from("package-images")
          .upload(fileName, selectedFile, {
            cacheControl: "3600",
            upsert: false,
          });

        if (uploadError) throw uploadError;

        const { data: pubData } = supabase.storage
          .from("package-images")
          .getPublicUrl(fileName);

        imageUrl = pubData?.publicUrl || imageUrl;
      }

      saveBtn.textContent = "Menyimpan data paket...";

      const payload = {
        name,
        slug,
        destination,
        duration_days: durationDays,
        price,
        short_description: shortDescription || null,
        description: description || null,
        itinerary: itinerary || null,
        includes: includes || null,
        excludes: excludes || null,
        image_url: imageUrl || null,
        is_active: isActive,
      };

      if (idEdit) {
        const { error } = await supabase
          .from("packages")
          .update(payload)
          .eq("id", idEdit);
        if (error) throw error;
        showAdminToast("Paket wisata berhasil diperbarui.");
      } else {
        const { error } = await supabase.from("packages").insert([payload]);
        if (error) throw error;
        showAdminToast("Paket wisata baru berhasil ditambahkan.");
      }

      tutupModalPaket();
      await muatSemuaPaket();
    } catch (err) {
      console.error("Gagal menyimpan paket:", err);
      if (err?.code === "23505") {
        tampilkanErrorForm("Slug sudah digunakan oleh paket lain. Silakan ubah slug agar unik.");
      } else {
        tampilkanErrorForm(
          err?.message
            ? `Gagal menyimpan paket: ${err.message}`
            : "Terjadi kendala saat menyimpan paket wisata."
        );
      }
    } finally {
      saveBtn.disabled = false;
      saveBtn.textContent = labelAsli;
    }
  });

  function renderTabelPaket() {
    if (!listWrapper) return;

    const q = (searchInput?.value || "").trim().toLowerCase();
    const hasil = semuaPaket.filter(
      (p) =>
        !q ||
        (p.name || "").toLowerCase().includes(q) ||
        (p.destination || "").toLowerCase().includes(q) ||
        (p.slug || "").toLowerCase().includes(q)
    );

    const aktifCount = semuaPaket.filter((p) => p.is_active).length;
    if (countEl) {
      countEl.textContent = `Total ${semuaPaket.length} paket (${aktifCount} aktif, ${semuaPaket.length - aktifCount} nonaktif)`;
    }

    if (semuaPaket.length === 0) {
      renderAdminEmpty(
        listWrapper,
        "Belum ada paket wisata",
        "Klik tombol Tambah Paket untuk membuat paket wisata pertama Anda."
      );
      return;
    }

    if (hasil.length === 0) {
      renderAdminEmpty(
        listWrapper,
        "Paket tidak ditemukan",
        "Tidak ada paket yang sesuai dengan kata kunci pencarian."
      );
      return;
    }

    listWrapper.innerHTML = `
      <div class="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div class="overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="border-b border-slate-200 text-xs uppercase tracking-wider text-slate-500 bg-slate-50">
                <th class="py-3.5 px-4 font-semibold">Paket</th>
                <th class="py-3.5 px-4 font-semibold">Destinasi</th>
                <th class="py-3.5 px-4 font-semibold">Durasi</th>
                <th class="py-3.5 px-4 font-semibold">Harga</th>
                <th class="py-3.5 px-4 font-semibold">Status</th>
                <th class="py-3.5 px-4 font-semibold text-right">Aksi</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100 text-sm">
              ${hasil
                .map((pkg) => {
                  const imgUrl = escapeHTML(sanitizeImageUrl(pkg.image_url));
                  const statusBtnClass = pkg.is_active
                    ? "bg-emerald-100 text-emerald-800 border-emerald-200 hover:bg-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200";
                  const statusText = pkg.is_active ? "Aktif" : "Nonaktif";

                  return `
                    <tr class="hover:bg-slate-50/80 transition-colors">
                      <td class="py-3.5 px-4">
                        <div class="flex items-center gap-3 min-w-[220px]">
                          <img
                            src="${imgUrl}"
                            alt="${escapeHTML(pkg.name)}"
                            onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
                            class="w-16 h-12 rounded-xl object-cover bg-slate-200 shrink-0 border border-slate-200"
                          />
                          <div class="min-w-0">
                            <p class="font-bold text-slate-900 line-clamp-1">${escapeHTML(pkg.name)}</p>
                            <p class="text-xs text-slate-400 font-mono truncate">${escapeHTML(pkg.slug)}</p>
                          </div>
                        </div>
                      </td>
                      <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${escapeHTML(pkg.destination)}</td>
                      <td class="py-3.5 px-4 text-slate-700 whitespace-nowrap">${escapeHTML(pkg.duration_days)} Hari</td>
                      <td class="py-3.5 px-4 font-semibold text-slate-900 whitespace-nowrap">${escapeHTML(formatRupiah(pkg.price))}</td>
                      <td class="py-3.5 px-4 whitespace-nowrap">
                        <button
                          type="button"
                          data-action="toggle-active"
                          data-id="${escapeHTML(pkg.id)}"
                          title="Klik untuk mengubah status aktif/nonaktif"
                          class="px-3 py-1 rounded-full text-xs font-semibold border transition-colors ${statusBtnClass}"
                        >
                          ${statusText}
                        </button>
                      </td>
                      <td class="py-3.5 px-4 whitespace-nowrap">
                        <div class="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            data-action="edit"
                            data-id="${escapeHTML(pkg.id)}"
                            class="px-3 py-1.5 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold transition-colors"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            data-action="delete"
                            data-id="${escapeHTML(pkg.id)}"
                            class="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 text-xs font-semibold transition-colors"
                          >
                            Hapus
                          </button>
                        </div>
                      </td>
                    </tr>
                  `;
                })
                .join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    // Delegasi tombol Edit
    listWrapper.querySelectorAll('[data-action="edit"]').forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.getAttribute("data-id");
        const found = semuaPaket.find((p) => String(p.id) === String(id));
        if (found) bukaModalPaket(found);
      });
    });

    // Delegasi toggle Aktif/Nonaktif
    listWrapper.querySelectorAll('[data-action="toggle-active"]').forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const found = semuaPaket.find((p) => String(p.id) === String(id));
        if (!found) return;

        const statusBaru = !found.is_active;
        btn.disabled = true;

        try {
          const { error } = await supabase
            .from("packages")
            .update({ is_active: statusBaru })
            .eq("id", found.id);

          if (error) throw error;

          found.is_active = statusBaru;
          showAdminToast(
            `Paket "${found.name}" sekarang ${statusBaru ? "Aktif" : "Nonaktif"}.`
          );
          renderTabelPaket();
        } catch (err) {
          console.error("Gagal mengubah status paket:", err);
          showAdminToast("Gagal mengubah status aktif paket.", "error");
          btn.disabled = false;
        }
      });
    });

    // Delegasi tombol Hapus
    listWrapper.querySelectorAll('[data-action="delete"]').forEach((btn) => {
      btn.addEventListener("click", async () => {
        const id = btn.getAttribute("data-id");
        const found = semuaPaket.find((p) => String(p.id) === String(id));
        if (!found) return;

        const yakin = window.confirm(
          `Apakah Anda yakin ingin menghapus paket "${found.name}"? Tindakan ini tidak dapat dibatalkan.`
        );
        if (!yakin) return;

        btn.disabled = true;
        try {
          const { error } = await supabase
            .from("packages")
            .delete()
            .eq("id", found.id);
          if (error) throw error;

          semuaPaket = semuaPaket.filter((p) => String(p.id) !== String(found.id));
          showAdminToast(`Paket "${found.name}" berhasil dihapus.`);
          renderTabelPaket();
        } catch (err) {
          console.error("Gagal menghapus paket:", err);
          // Tangani foreign key constraint jika paket sudah pernah dibooking
          const msgLower = (err?.message || "").toLowerCase();
          if (err?.code === "23503" || msgLower.includes("foreign key")) {
            showAdminToast(
              `Paket "${found.name}" tidak dapat dihapus karena sudah dipakai pada data booking. Silakan nonaktifkan paket ini saja.`,
              "error"
            );
          } else {
            showAdminToast("Gagal menghapus paket wisata.", "error");
          }
          btn.disabled = false;
        }
      });
    });
  }

  async function muatSemuaPaket() {
    if (!listWrapper) return;
    renderAdminLoading(listWrapper, "Memuat seluruh paket wisata...");
    if (countEl) countEl.textContent = "Memuat data...";

    try {
      const { data, error } = await supabase
        .from("packages")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      semuaPaket = data || [];
      renderTabelPaket();
    } catch (err) {
      console.error("Gagal memuat paket admin:", err);
      if (countEl) countEl.textContent = "Gagal memuat data";
      renderAdminError(
        listWrapper,
        "Terjadi kendala saat memuat daftar paket wisata.",
        muatSemuaPaket
      );
    }
  }

  searchInput?.addEventListener("input", renderTabelPaket);

  muatSemuaPaket();
}
