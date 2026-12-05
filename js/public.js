/**
 * Logika dan komponen layout bersama untuk seluruh halaman publik.
 * Tahap 1: Navbar, Footer, Floating WhatsApp, dan komponen UI state.
 * Tahap 2: Beranda (paket unggulan), Daftar Paket (cari & filter), dan Detail Paket.
 */
import { supabase, WA_NUMBER } from "./supabase.js";
import {
  buatLinkWhatsApp,
  escapeHTML,
  formatRupiah,
  formatTanggal,
  generateBookingCode,
  getQueryParam,
} from "./utils.js";

// Gambar cadangan jika image_url kosong atau gagal dimuat
const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1507525428034-b723cf961d3e?auto=format&fit=crop&w=1000&q=80";

/**
 * Memastikan URL gambar aman dipakai di atribut src (hanya http/https atau path relatif).
 */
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

/**
 * Mengubah teks multi-baris atau array menjadi daftar string bersih.
 * Berguna untuk kolom itinerary, includes, dan excludes.
 */
function parseListItems(nilai) {
  if (!nilai) return [];
  if (Array.isArray(nilai)) {
    return nilai.map((item) => String(item).trim()).filter(Boolean);
  }
  return String(nilai)
    .split(/\r?\n/)
    .map((baris) => baris.replace(/^[-•*]\s*/, "").trim())
    .filter(Boolean);
}

/* ============================================================================
 * KOMPONEN LAYOUT BERSAMA (Navbar, Footer, Floating WhatsApp)
 * ============================================================================ */

/**
 * Merender Navbar responsif ke dalam elemen target.
 * @param {string} halamanAktif - Penanda menu aktif: 'beranda' | 'paket'
 */
export function renderNavbar(halamanAktif = "beranda") {
  const container = document.getElementById("navbar-container");
  if (!container) return;

  const menu = [
    { id: "beranda", label: "Beranda", href: "index.html" },
    { id: "paket", label: "Paket Wisata", href: "paket.html" },
    { id: "kontak", label: "Kontak", href: "index.html#kontak" },
  ];

  const menuDesktopHTML = menu
    .map((item) => {
      const aktif = item.id === halamanAktif;
      const kelas = aktif
        ? "font-label text-label-lg text-light-primary border-b-2 border-light-primary py-1"
        : "font-label text-label-lg text-light-on-surface-variant hover:text-light-primary transition-colors duration-state-change py-1";
      return `<a href="${item.href}" class="${kelas}">${escapeHTML(item.label)}</a>`;
    })
    .join("");

  const menuMobileHTML = menu
    .map((item) => {
      const aktif = item.id === halamanAktif;
      const kelas = aktif
        ? "font-label text-label-lg text-light-primary py-2"
        : "font-label text-label-lg text-light-on-surface-variant py-2";
      return `<a href="${item.href}" class="${kelas}">${escapeHTML(item.label)}</a>`;
    })
    .join("");

  container.innerHTML = `
    <header class="sticky top-0 z-40 bg-light-surface-container-lowest/95 backdrop-blur border-b border-light-outline-variant/40">
      <div class="max-w-7xl mx-auto px-page-margin md:px-gutter-xl h-20 flex items-center justify-between gap-gutter-md">
        <!-- Brand Logo -->
        <a href="index.html" class="flex items-center gap-gutter-sm group">
          <div class="w-10 h-10 rounded-DEFAULT bg-light-primary flex items-center justify-center text-light-on-primary">
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">sailing</span>
          </div>
          <div class="flex flex-col">
            <span class="font-headline text-title-lg text-light-on-surface leading-none">NusantaraTrip</span>
            <span class="font-label text-label-sm text-light-on-surface-variant">Tour &amp; Travel Indonesia</span>
          </div>
        </a>

        <!-- Navigasi Desktop -->
        <nav class="hidden md:flex items-center gap-gutter-xl" aria-label="Navigasi Utama">
          ${menuDesktopHTML}
        </nav>

        <!-- Tombol CTA Desktop & Hamburger Mobile -->
        <div class="flex items-center gap-gutter-sm">
          <a href="paket.html" class="hidden md:inline-flex items-center justify-center gap-gutter-xs px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change">
            <span class="font-label text-label-lg">Cari Paket</span>
          </a>

          <button
            type="button"
            id="btn-mobile-menu"
            aria-label="Buka menu navigasi"
            aria-expanded="false"
            aria-controls="mobile-menu-panel"
            class="md:hidden inline-flex items-center justify-center w-10 h-10 rounded-full bg-light-surface-container-lowest text-light-on-surface border border-light-outline-variant hover:bg-light-surface-container-low transition-colors duration-state-change"
          >
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">menu</span>
          </button>
        </div>
      </div>

      <!-- Menu Mobile -->
      <div id="mobile-menu-panel" class="hidden md:hidden border-t border-light-outline-variant/40 bg-light-surface-container-lowest px-page-margin py-gutter-md">
        <nav class="flex flex-col gap-gutter-sm" aria-label="Navigasi Mobile">
          ${menuMobileHTML}
          <a href="paket.html" class="mt-2 inline-flex items-center justify-center px-6 py-3 rounded-full bg-light-primary text-light-on-primary">
            <span class="font-label text-label-lg">Cari Paket</span>
          </a>
        </nav>
      </div>
    </header>
  `;

  const btnMenu = document.getElementById("btn-mobile-menu");
  const panelMenu = document.getElementById("mobile-menu-panel");
  if (btnMenu && panelMenu) {
    btnMenu.addEventListener("click", () => {
      const terbuka = !panelMenu.classList.contains("hidden");
      panelMenu.classList.toggle("hidden");
      btnMenu.setAttribute("aria-expanded", String(!terbuka));
    });
  }
}

/**
 * Merender Footer konsisten untuk seluruh halaman publik.
 */
export function renderFooter() {
  const container = document.getElementById("footer-container");
  if (!container) return;

  const tahunSekarang = new Date().getFullYear();
  const waLink = buatLinkWhatsApp(
    WA_NUMBER,
    "Halo NusantaraTrip, saya ingin menanyakan informasi paket wisata."
  );

  container.innerHTML = `
    <footer class="bg-light-surface-container-lowest border-t border-light-outline-variant/40 pt-12 pb-24">
      <div class="max-w-7xl mx-auto px-page-margin md:px-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        <div class="md:col-span-5 flex flex-col gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <div class="w-9 h-9 rounded-DEFAULT bg-light-primary flex items-center justify-center text-light-on-primary">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">sailing</span>
            </div>
            <span class="font-headline text-title-lg text-light-on-surface">NusantaraTrip</span>
          </div>
          <p class="font-body text-body-md text-light-on-surface-variant max-w-sm">
            Layanan tour &amp; travel Indonesia yang mengutamakan kenyamanan, transparansi harga, dan pengalaman lokal autentik.
          </p>
        </div>

        <div class="md:col-span-3 flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface">Navigasi</h3>
          <ul class="flex flex-col gap-gutter-xs">
            <li><a href="index.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Beranda</a></li>
            <li><a href="paket.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Semua Paket Wisata</a></li>
            <li><a href="admin/login.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Portal Admin</a></li>
          </ul>
        </div>

        <div class="md:col-span-4 flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface">Hubungi Kami</h3>
          <p class="font-body text-body-md text-light-on-surface-variant">Senin &ndash; Minggu, 08.00 &ndash; 21.00 WIB</p>
          <p class="font-body text-body-md text-light-on-surface-variant">halo@nusantaratrip.id</p>
          <a href="${escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-secondary-container hover:underline">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
            <span>Chat WhatsApp Resmi</span>
          </a>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-page-margin md:px-gutter-xl mt-10 pt-6 border-t border-light-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
        <p class="font-label text-label-sm text-light-on-surface-variant">
          &copy; ${tahunSekarang} NusantaraTrip. Tour &amp; Travel Indonesia.
        </p>
        <p class="font-label text-label-sm text-light-on-surface-variant">
          Harga transparan &middot; Pemandu lokal bersertifikat
        </p>
      </div>
    </footer>
  `;
}

/**
 * Merender tombol WhatsApp melayang (floating) di sudut kanan bawah halaman publik.
 */
export function renderFloatingWhatsApp() {
  const container = document.getElementById("floating-wa-container");
  if (!container) return;

  const waUrl = buatLinkWhatsApp(
    WA_NUMBER,
    "Halo NusantaraTrip, saya ingin konsultasi atau bertanya mengenai paket wisata."
  );

  container.innerHTML = `
    <div class="fixed bottom-6 right-6 z-50">
      <a
        href="${escapeHTML(waUrl)}"
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Chat WhatsApp dengan admin"
        class="inline-flex items-center gap-gutter-sm px-5 py-3 rounded-full bg-whatsapp text-on-whatsapp shadow-lg hover:opacity-95 transition-opacity duration-state-change"
      >
        <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chat</span>
        <span class="hidden sm:inline font-label text-label-lg">Chat WhatsApp</span>
      </a>
    </div>
  `;
}

/**
 * Inisialisasi komponen layout publik sekaligus (navbar, footer, floating WA).
 * @param {string} halamanAktif - Penanda halaman aktif untuk highlight menu
 */
export function initPublicLayout(halamanAktif = "beranda") {
  renderNavbar(halamanAktif);
  renderFooter();
  renderFloatingWhatsApp();
}

/* ============================================================================
 * HELPER KOMPONEN UI STATE (Loading, Empty, Error)
 * ============================================================================ */

export function renderLoadingState(container, pesan = "Memuat data...") {
  if (!container) return;
  container.innerHTML = `
    <div class="flex flex-col items-center justify-center py-14 px-4 text-center">
      <div class="w-10 h-10 border-4 border-light-primary/20 border-t-light-primary rounded-full animate-spin mb-3"></div>
      <p class="font-body text-body-md font-medium text-light-on-surface-variant">${escapeHTML(pesan)}</p>
    </div>
  `;
}

export function renderEmptyState(
  container,
  judul = "Belum ada data",
  deskripsi = "Data yang Anda cari saat ini belum tersedia.",
  ctaLabel = "",
  ctaHref = "#"
) {
  if (!container) return;
  const tombolHTML = ctaLabel
    ? `<a href="${escapeHTML(ctaHref)}" class="inline-flex items-center mt-4 px-5 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg transition-colors duration-state-change">${escapeHTML(ctaLabel)}</a>`
    : "";

  container.innerHTML = `
    <div class="bg-light-surface-container-lowest border border-light-outline-variant/50 rounded-lg p-10 text-center max-w-lg mx-auto shadow-sm">
      <div class="w-12 h-12 rounded-full bg-light-surface-container text-light-on-surface-variant flex items-center justify-center mx-auto mb-3">
        <span class="material-symbols-outlined text-[24px]" aria-hidden="true">inventory_2</span>
      </div>
      <h3 class="font-title text-title-md text-light-on-surface">${escapeHTML(judul)}</h3>
      <p class="font-body text-body-md text-light-on-surface-variant mt-1">${escapeHTML(deskripsi)}</p>
      ${tombolHTML}
    </div>
  `;
}

export function renderErrorState(
  container,
  pesan = "Terjadi kendala saat mengambil data. Silakan coba beberapa saat lagi.",
  onRetry = null
) {
  if (!container) return;
  const retryId = `retry-btn-${Math.random().toString(36).slice(2, 8)}`;
  const tombolHTML = onRetry
    ? `<button type="button" id="${retryId}" class="mt-4 px-5 py-2.5 rounded-full bg-light-error hover:opacity-90 text-light-on-error font-label text-label-lg transition-opacity duration-state-change">Coba Lagi</button>`
    : "";

  container.innerHTML = `
    <div class="bg-light-error-container/50 border border-light-error/30 rounded-lg p-8 text-center max-w-lg mx-auto">
      <div class="w-12 h-12 rounded-full bg-light-error-container text-light-on-error-container flex items-center justify-center mx-auto mb-3">
        <span class="material-symbols-outlined text-[24px]" aria-hidden="true">warning</span>
      </div>
      <h3 class="font-title text-title-md text-light-on-error-container">Gagal Memuat Data</h3>
      <p class="font-body text-body-md text-light-on-error-container/90 mt-1">${escapeHTML(pesan)}</p>
      ${tombolHTML}
    </div>
  `;

  if (onRetry) {
    const btn = document.getElementById(retryId);
    if (btn) btn.addEventListener("click", onRetry);
  }
}

/* ============================================================================
 * KOMPONEN KARTU PAKET WISATA
 * ============================================================================ */

/**
 * Merender satu kartu paket wisata yang aman (seluruh teks di-escape).
 * @param {object} pkg - Objek data paket dari tabel packages
 * @returns {string} Markup HTML kartu paket
 */
function renderPackageCard(pkg) {
  const nama = escapeHTML(pkg.name || "Paket Wisata");
  const destinasi = escapeHTML(pkg.destination || "Indonesia");
  const deskripsiSingkat = escapeHTML(
    pkg.short_description || "Nikmati pengalaman liburan tak terlupakan bersama pemandu profesional."
  );
  const durasi = Number(pkg.duration_days) || 1;
  const harga = formatRupiah(pkg.price);
  const slugParam = encodeURIComponent(pkg.slug || "");
  const imgUrl = escapeHTML(sanitizeImageUrl(pkg.image_url));

  return `
    <article class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 overflow-hidden shadow-sm hover:shadow-md transition-shadow duration-surface-enter flex flex-col justify-between h-full">
      <div>
        <a href="detail.html?slug=${slugParam}" class="block relative aspect-[16/10] bg-light-surface-container overflow-hidden group">
          <img
            src="${imgUrl}"
            alt="${nama}"
            loading="lazy"
            onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-surface-enter"
          />
          <div class="absolute top-3 left-3 flex items-center gap-gutter-xs flex-wrap">
            <span class="font-label text-label-sm px-3 py-1 rounded-full bg-light-surface-container-lowest/95 text-light-primary shadow-sm">
              ${destinasi}
            </span>
            <span class="font-label text-label-sm px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container shadow-sm">
              ${durasi} Hari
            </span>
          </div>
        </a>
        <div class="p-gutter-lg flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-lg text-light-on-surface line-clamp-2">
            <a href="detail.html?slug=${slugParam}" class="hover:text-light-primary transition-colors duration-state-change">${nama}</a>
          </h3>
          <p class="font-body text-body-md text-light-on-surface-variant text-pretty line-clamp-2">
            ${deskripsiSingkat}
          </p>
        </div>
      </div>
      <footer class="px-gutter-lg pb-gutter-lg pt-gutter-sm border-t border-light-surface-container flex items-center justify-between gap-gutter-sm">
        <div>
          <span class="block font-label text-label-sm text-light-on-surface-variant">Mulai dari</span>
          <span class="font-title text-title-md text-light-primary tabular-nums">${escapeHTML(harga)} <span class="text-label-sm text-light-on-surface-variant">/org</span></span>
        </div>
        <a
          href="detail.html?slug=${slugParam}"
          class="inline-flex items-center gap-1 px-5 py-2.5 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change shrink-0"
        >
          <span class="font-label text-label-lg">Lihat Detail</span>
        </a>
      </footer>
    </article>
  `;
}

/* ============================================================================
 * LOGIKA HALAMAN BERANDA (index.html)
 * ============================================================================ */

export function initHomePage() {
  initPublicLayout("beranda");

  // Isi tautan WhatsApp pada bagian kontak di beranda
  const kontakWaBtn = document.getElementById("kontak-wa-btn");
  if (kontakWaBtn) {
    kontakWaBtn.href = buatLinkWhatsApp(
      WA_NUMBER,
      "Halo NusantaraTrip, saya ingin berkonsultasi mengenai rencana liburan."
    );
  }

  const gridContainer = document.getElementById("featured-packages-container");
  if (!gridContainer) return;

  async function muatPaketUnggulan() {
    renderLoadingState(gridContainer, "Memuat paket wisata unggulan...");
    try {
      const { data, error } = await supabase
        .from("packages")
        .select("id, name, slug, destination, duration_days, price, short_description, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false })
        .limit(6);

      if (error) throw error;

      if (!data || data.length === 0) {
        renderEmptyState(
          gridContainer,
          "Paket wisata belum tersedia",
          "Saat ini belum ada paket aktif yang ditampilkan. Silakan cek kembali nanti atau hubungi kami via WhatsApp."
        );
        return;
      }

      gridContainer.innerHTML = `
        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
          ${data.map(renderPackageCard).join("")}
        </div>
      `;
    } catch (err) {
      console.error("Gagal memuat paket unggulan:", err);
      renderErrorState(
        gridContainer,
        "Tidak dapat terhubung ke server untuk memuat paket unggulan.",
        muatPaketUnggulan
      );
    }
  }

  muatPaketUnggulan();
}

/* ============================================================================
 * LOGIKA HALAMAN DAFTAR PAKET (paket.html)
 * ============================================================================ */

export function initPackagesPage() {
  initPublicLayout("paket");

  const listContainer = document.getElementById("packages-list-container");
  const searchInput = document.getElementById("search-package");
  const destinationSelect = document.getElementById("filter-destination");
  const resultCountEl = document.getElementById("packages-count");

  if (!listContainer) return;

  let semuaPaket = [];

  // Ambil parameter awal dari URL bila ada (misal dari form cari di beranda)
  const initialQuery = getQueryParam("q") || "";
  const initialDest = getQueryParam("destinasi") || "";
  if (searchInput && initialQuery) {
    searchInput.value = initialQuery;
  }

  function isiOpsiDestinasi(paketList) {
    if (!destinationSelect) return;
    const destinasiUnik = Array.from(
      new Set(paketList.map((p) => (p.destination || "").trim()).filter(Boolean))
    ).sort((a, b) => a.localeCompare(b, "id"));

    const opsiHTML = destinasiUnik
      .map(
        (dest) =>
          `<option value="${escapeHTML(dest)}">${escapeHTML(dest)}</option>`
      )
      .join("");

    destinationSelect.innerHTML = `<option value="">Semua Destinasi</option>${opsiHTML}`;

    if (initialDest && destinasiUnik.includes(initialDest)) {
      destinationSelect.value = initialDest;
    }
  }

  function terapkanFilter() {
    const kataKunci = (searchInput?.value || "").trim().toLowerCase();
    const destinasiDipilih = (destinationSelect?.value || "").trim();

    const hasil = semuaPaket.filter((pkg) => {
      const cocokNama =
        !kataKunci ||
        (pkg.name || "").toLowerCase().includes(kataKunci) ||
        (pkg.destination || "").toLowerCase().includes(kataKunci) ||
        (pkg.short_description || "").toLowerCase().includes(kataKunci);
      const cocokDestinasi =
        !destinasiDipilih || (pkg.destination || "").trim() === destinasiDipilih;
      return cocokNama && cocokDestinasi;
    });

    if (resultCountEl) {
      resultCountEl.textContent = `Menampilkan ${hasil.length} dari ${semuaPaket.length} paket aktif`;
    }

    if (hasil.length === 0) {
      listContainer.innerHTML = `
        <div class="bg-light-surface-container-lowest border border-light-outline-variant/50 rounded-lg p-10 text-center max-w-lg mx-auto shadow-sm">
          <div class="w-12 h-12 rounded-full bg-status-pending-bg text-status-pending-text flex items-center justify-center mx-auto mb-3">
            <span class="material-symbols-outlined text-[24px]" aria-hidden="true">search_off</span>
          </div>
          <h3 class="font-title text-title-md text-light-on-surface">Paket tidak ditemukan</h3>
          <p class="font-body text-body-md text-light-on-surface-variant mt-1">Coba ubah kata kunci pencarian atau pilih destinasi lainnya.</p>
          <button type="button" id="btn-reset-filter" class="mt-4 px-5 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg transition-colors duration-state-change">
            Reset Pencarian
          </button>
        </div>
      `;
      const btnReset = document.getElementById("btn-reset-filter");
      if (btnReset) {
        btnReset.addEventListener("click", () => {
          if (searchInput) searchInput.value = "";
          if (destinationSelect) destinationSelect.value = "";
          terapkanFilter();
        });
      }
      return;
    }

    listContainer.innerHTML = `
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-gutter-lg items-stretch">
        ${hasil.map(renderPackageCard).join("")}
      </div>
    `;
  }

  async function muatSemuaPaket() {
    renderLoadingState(listContainer, "Memuat daftar paket wisata...");
    if (resultCountEl) resultCountEl.textContent = "Memuat paket...";

    try {
      const { data, error } = await supabase
        .from("packages")
        .select("id, name, slug, destination, duration_days, price, short_description, image_url")
        .eq("is_active", true)
        .order("created_at", { ascending: false });

      if (error) throw error;

      semuaPaket = data || [];
      if (semuaPaket.length === 0) {
        if (resultCountEl) resultCountEl.textContent = "0 paket tersedia";
        renderEmptyState(
          listContainer,
          "Belum ada paket wisata aktif",
          "Paket perjalanan sedang kami siapkan. Hubungi admin via WhatsApp untuk permintaan tur kustom.",
          "Kembali ke Beranda",
          "index.html"
        );
        return;
      }

      isiOpsiDestinasi(semuaPaket);
      terapkanFilter();
    } catch (err) {
      console.error("Gagal memuat daftar paket:", err);
      if (resultCountEl) resultCountEl.textContent = "Gagal memuat data";
      renderErrorState(
        listContainer,
        "Terjadi gangguan saat memuat daftar paket wisata.",
        muatSemuaPaket
      );
    }
  }

  searchInput?.addEventListener("input", terapkanFilter);
  destinationSelect?.addEventListener("change", terapkanFilter);

  muatSemuaPaket();
}

/* ============================================================================
 * LOGIKA HALAMAN DETAIL PAKET (detail.html)
 * ============================================================================ */

/**
 * Mengembalikan tanggal hari ini dalam format YYYY-MM-DD sesuai zona waktu lokal.
 */
function getTodayLocalISO() {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/**
 * Validasi nomor HP/WhatsApp Indonesia (awalan 08xx atau 62xx).
 * @param {string} rawPhone
 * @returns {{ valid: boolean, cleaned: string }}
 */
function validasiNomorHP(rawPhone) {
  let cleaned = String(rawPhone || "").trim().replace(/[\s\-().]/g, "");
  if (cleaned.startsWith("+")) {
    cleaned = cleaned.slice(1);
  }
  const valid = /^(08\d{8,12}|62\d{9,13})$/.test(cleaned);
  return { valid, cleaned };
}

/**
 * Menampilkan tampilan ramah saat paket dengan slug tertentu tidak ditemukan.
 */
function renderPackageNotFound(container) {
  document.title = "Paket Tidak Ditemukan - NusantaraTrip";
  container.innerHTML = `
    <div class="max-w-xl mx-auto py-12">
      <div class="bg-white border border-slate-200 rounded-3xl p-8 sm:p-10 text-center shadow-sm">
        <div class="w-16 h-16 rounded-2xl bg-amber-50 text-amber-500 flex items-center justify-center mx-auto mb-4">
          <svg class="w-8 h-8" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 class="text-2xl font-bold text-slate-900">Paket tidak ditemukan</h1>
        <p class="mt-2 text-sm text-slate-600">
          Paket wisata yang Anda cari mungkin sudah tidak tersedia atau alamat tautan tidak valid.
        </p>
        <div class="mt-6 flex flex-col sm:flex-row items-center justify-center gap-3">
          <a href="paket.html" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-sm font-semibold transition-colors">
            Lihat Semua Paket
          </a>
          <a href="index.html" class="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-sm font-semibold transition-colors">
            Ke Beranda
          </a>
        </div>
      </div>
    </div>
  `;
}

export function initDetailPage() {
  initPublicLayout("paket");

  const container = document.getElementById("package-detail-container");
  if (!container) return;

  const slug = (getQueryParam("slug") || "").trim();

  async function muatDetailPaket() {
    if (!slug) {
      renderPackageNotFound(container);
      return;
    }

    renderLoadingState(container, "Memuat detail paket wisata...");

    try {
      const { data: pkg, error } = await supabase
        .from("packages")
        .select("*")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      if (!pkg) {
        renderPackageNotFound(container);
        return;
      }

      document.title = `${pkg.name} - NusantaraTrip`;

      const nama = escapeHTML(pkg.name);
      const destinasi = escapeHTML(pkg.destination || "Indonesia");
      const durasi = Number(pkg.duration_days) || 1;
      const harga = escapeHTML(formatRupiah(pkg.price));
      const deskripsi = escapeHTML(pkg.description || pkg.short_description || "-");
      const imgUrl = escapeHTML(sanitizeImageUrl(pkg.image_url));
      const slugEncoded = encodeURIComponent(pkg.slug);

      const itineraryList = parseListItems(pkg.itinerary);
      const includeList = parseListItems(pkg.includes);
      const excludeList = parseListItems(pkg.excludes);

      const itineraryHTML =
        itineraryList.length > 0
          ? itineraryList
              .map((item, idx) => {
                // Pisahkan label "Hari X:" jika ada agar tampil lebih rapi
                const matchHari = /^(Hari\s*\d+\s*[:\-])\s*(.+)$/i.exec(item);
                const label = matchHari ? escapeHTML(matchHari[1].replace(/[:\-]$/, "")) : `Hari ${idx + 1}`;
                const isi = matchHari ? escapeHTML(matchHari[2]) : escapeHTML(item);
                return `
                  <li class="flex gap-4">
                    <div class="flex flex-col items-center">
                      <span class="inline-flex items-center justify-center px-2.5 py-1 rounded-lg bg-teal-50 text-teal-700 border border-teal-200 text-xs font-bold whitespace-nowrap">
                        ${label}
                      </span>
                      ${idx < itineraryList.length - 1 ? '<span class="w-px flex-1 bg-slate-200 my-1"></span>' : ""}
                    </div>
                    <p class="text-sm text-slate-700 leading-relaxed pb-4">${isi}</p>
                  </li>
                `;
              })
              .join("")
          : '<p class="text-sm text-slate-500">Rincian itinerary akan diinformasikan oleh tim kami saat konfirmasi.</p>';

      const includesHTML =
        includeList.length > 0
          ? includeList
              .map(
                (item) => `
                  <li class="flex items-start gap-2.5 text-sm text-slate-700">
                    <svg class="w-5 h-5 text-emerald-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
                    </svg>
                    <span>${escapeHTML(item)}</span>
                  </li>
                `
              )
              .join("")
          : '<li class="text-sm text-slate-500">Belum ada rincian fasilitas termasuk.</li>';

      const excludesHTML =
        excludeList.length > 0
          ? excludeList
              .map(
                (item) => `
                  <li class="flex items-start gap-2.5 text-sm text-slate-700">
                    <svg class="w-5 h-5 text-rose-500 shrink-0 mt-0.5" fill="none" stroke="currentColor" stroke-width="2.2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
                    </svg>
                    <span>${escapeHTML(item)}</span>
                  </li>
                `
              )
              .join("")
          : '<li class="text-sm text-slate-500">Tidak ada pengecualian tambahan.</li>';

      const waTanyaLink = buatLinkWhatsApp(
        WA_NUMBER,
        `Halo NusantaraTrip, saya ingin bertanya tentang paket "${pkg.name}" (${pkg.destination}).`
      );

      container.innerHTML = `
        <!-- Breadcrumb -->
        <nav class="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mb-6" aria-label="Breadcrumb">
          <a href="index.html" class="hover:text-teal-700 transition-colors">Beranda</a>
          <span>/</span>
          <a href="paket.html" class="hover:text-teal-700 transition-colors">Paket Wisata</a>
          <span>/</span>
          <span class="text-slate-800 font-medium truncate">${nama}</span>
        </nav>

        <!-- Hero Gambar & Info Utama -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
          <!-- Kolom Kiri (2/3): Gambar, Deskripsi, Itinerary, Include/Exclude -->
          <div class="lg:col-span-2 space-y-8">
            <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm">
              <div class="relative aspect-[16/9] bg-slate-200">
                <img
                  src="${imgUrl}"
                  alt="${nama}"
                  onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
                  class="w-full h-full object-cover"
                />
                <div class="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/95 backdrop-blur text-xs font-bold text-teal-700 shadow-sm">
                    <svg class="w-4 h-4 text-teal-600" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                      <path stroke-linecap="round" stroke-linejoin="round" d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                    </svg>
                    ${destinasi}
                  </span>
                  <span class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-900/80 backdrop-blur text-xs font-semibold text-white">
                    <svg class="w-4 h-4 text-amber-400" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                      <path stroke-linecap="round" stroke-linejoin="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    ${durasi} Hari
                  </span>
                </div>
              </div>

              <div class="p-6 sm:p-8">
                <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">${nama}</h1>
                <p class="mt-4 text-slate-600 leading-relaxed whitespace-pre-line">${deskripsi}</p>
              </div>
            </div>

            <!-- Itinerary -->
            <section class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
              <h2 class="text-xl font-bold text-slate-900 mb-5 flex items-center gap-2">
                <span class="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 inline-flex items-center justify-center">
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
                  </svg>
                </span>
                Rencana Perjalanan (Itinerary)
              </h2>
              <ul class="space-y-1">
                ${itineraryHTML}
              </ul>
            </section>

            <!-- Include & Exclude -->
            <section class="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h2 class="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 inline-flex items-center justify-center text-sm font-bold">&check;</span>
                  Sudah Termasuk (Include)
                </h2>
                <ul class="space-y-2.5">
                  ${includesHTML}
                </ul>
              </div>

              <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-sm">
                <h2 class="text-lg font-bold text-slate-900 mb-4 flex items-center gap-2">
                  <span class="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 inline-flex items-center justify-center text-sm font-bold">&times;</span>
                  Belum Termasuk (Exclude)
                </h2>
                <ul class="space-y-2.5">
                  ${excludesHTML}
                </ul>
              </div>
            </section>
          </div>

          <!-- Kolom Kanan (1/3): Kartu Pemesanan Sticky -->
          <aside class="lg:sticky lg:top-24">
            <div class="bg-white rounded-3xl border border-slate-200 p-6 shadow-md">
              <span class="inline-block text-xs font-semibold uppercase tracking-wider text-teal-600 bg-teal-50 px-3 py-1 rounded-full">
                Harga Paket
              </span>
              <div class="mt-3 flex items-baseline gap-1.5">
                <span class="text-3xl font-extrabold text-slate-900">${harga}</span>
                <span class="text-sm text-slate-500">/ peserta</span>
              </div>

              <dl class="mt-5 pt-5 border-t border-slate-100 space-y-3 text-sm">
                <div class="flex items-center justify-between">
                  <dt class="text-slate-500">Destinasi</dt>
                  <dd class="font-semibold text-slate-800">${destinasi}</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-slate-500">Durasi Wisata</dt>
                  <dd class="font-semibold text-slate-800">${durasi} Hari</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-slate-500">Konfirmasi</dt>
                  <dd class="font-semibold text-emerald-600">Langsung via WhatsApp</dd>
                </div>
              </dl>

              <div class="mt-6 space-y-3">
                <a
                  href="booking.html?slug=${slugEncoded}"
                  class="w-full inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-base shadow-sm shadow-amber-500/20 transition-colors"
                >
                  Pesan Sekarang
                  <svg class="w-5 h-5" fill="none" stroke="currentColor" stroke-width="2" viewBox="0 0 24 24" aria-hidden="true">
                    <path stroke-linecap="round" stroke-linejoin="round" d="M13 7l5 5m0 0l-5 5m5-5H6" />
                  </svg>
                </a>
                <a
                  href="${escapeHTML(waTanyaLink)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl border border-slate-200 hover:border-teal-500 hover:bg-teal-50 text-slate-700 hover:text-teal-700 font-semibold text-sm transition-colors"
                >
                  Tanya Admin via WhatsApp
                </a>
              </div>

              <p class="mt-4 text-xs text-slate-400 text-center">
                Tanpa perlu membuat akun. Isi form singkat lalu konfirmasi langsung dengan tim kami.
              </p>
            </div>
          </aside>
        </div>
      `;
    } catch (err) {
      console.error("Gagal memuat detail paket:", err);
      renderErrorState(
        container,
        "Terjadi kendala saat mengambil detail paket wisata.",
        muatDetailPaket
      );
    }
  }

  muatDetailPaket();
}

/* ============================================================================
 * LOGIKA HALAMAN BOOKING (booking.html)
 * ============================================================================ */

const BOOKING_STORAGE_KEY = "nusantaratrip_last_booking";

export function initBookingPage() {
  initPublicLayout("paket");

  const container = document.getElementById("booking-page-container");
  if (!container) return;

  const slug = (getQueryParam("slug") || "").trim();

  async function muatHalamanBooking() {
    if (!slug) {
      renderPackageNotFound(container);
      return;
    }

    renderLoadingState(container, "Menyiapkan formulir pemesanan...");

    try {
      const { data: pkg, error } = await supabase
        .from("packages")
        .select("id, name, slug, destination, duration_days, price, image_url")
        .eq("slug", slug)
        .eq("is_active", true)
        .maybeSingle();

      if (error) throw error;
      if (!pkg) {
        renderPackageNotFound(container);
        return;
      }

      document.title = `Pesan ${pkg.name} - NusantaraTrip`;

      const namaPaket = escapeHTML(pkg.name);
      const destinasi = escapeHTML(pkg.destination || "Indonesia");
      const durasi = Number(pkg.duration_days) || 1;
      const hargaSatuan = Number(pkg.price) || 0;
      const imgUrl = escapeHTML(sanitizeImageUrl(pkg.image_url));
      const slugEncoded = encodeURIComponent(pkg.slug);
      const todayISO = getTodayLocalISO();

      container.innerHTML = `
        <!-- Breadcrumb -->
        <nav class="flex items-center gap-2 text-xs sm:text-sm text-slate-500 mb-6" aria-label="Breadcrumb">
          <a href="index.html" class="hover:text-teal-700 transition-colors">Beranda</a>
          <span>/</span>
          <a href="detail.html?slug=${slugEncoded}" class="hover:text-teal-700 transition-colors truncate max-w-[180px] sm:max-w-xs">${namaPaket}</a>
          <span>/</span>
          <span class="text-slate-800 font-medium">Formulir Booking</span>
        </nav>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <!-- Form Pemesanan -->
          <div class="lg:col-span-7 bg-white rounded-3xl border border-slate-200 p-6 sm:p-8 shadow-sm">
            <div class="mb-6">
              <span class="text-xs font-bold uppercase tracking-wider text-teal-600">Langkah Pemesanan</span>
              <h1 class="mt-1 text-2xl sm:text-3xl font-extrabold text-slate-900">Lengkapi Data Pemesan</h1>
              <p class="mt-1.5 text-sm text-slate-600">
                Isi data di bawah ini dengan benar. Setelah dikirim, Anda akan mendapatkan kode booking untuk konfirmasi via WhatsApp.
              </p>
            </div>

            <!-- Banner Error Validasi / Submit -->
            <div id="booking-error-banner" class="hidden mb-6 rounded-2xl bg-rose-50 border border-rose-200 p-4 text-sm text-rose-800" role="alert"></div>

            <form id="booking-form" novalidate class="space-y-5">
              <!-- Honeypot Anti-Spam (tersembunyi dari pengguna normal) -->
              <div class="sr-only" aria-hidden="true">
                <label for="hp-website">Jangan isi kolom ini</label>
                <input type="text" id="hp-website" name="website" tabindex="-1" autocomplete="off" />
              </div>

              <div>
                <label for="customer_name" class="block text-sm font-semibold text-slate-700 mb-1.5">
                  Nama Lengkap <span class="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  id="customer_name"
                  name="customer_name"
                  required
                  placeholder="Contoh: Budi Santoso"
                  class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label for="phone" class="block text-sm font-semibold text-slate-700 mb-1.5">
                    Nomor WhatsApp <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    required
                    placeholder="081234567890"
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                  <p class="mt-1 text-xs text-slate-400">Gunakan awalan 08xx atau 62xx.</p>
                </div>

                <div>
                  <label for="email" class="block text-sm font-semibold text-slate-700 mb-1.5">
                    Email <span class="text-slate-400 font-normal">(Opsional)</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="nama@email.com"
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label for="travel_date" class="block text-sm font-semibold text-slate-700 mb-1.5">
                    Tanggal Berangkat <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    id="travel_date"
                    name="travel_date"
                    min="${todayISO}"
                    required
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>

                <div>
                  <label for="participants" class="block text-sm font-semibold text-slate-700 mb-1.5">
                    Jumlah Peserta <span class="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    id="participants"
                    name="participants"
                    min="1"
                    step="1"
                    value="1"
                    required
                    class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                  />
                </div>
              </div>

              <div>
                <label for="notes" class="block text-sm font-semibold text-slate-700 mb-1.5">
                  Catatan Tambahan <span class="text-slate-400 font-normal">(Opsional)</span>
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  placeholder="Contoh: Lokasi penjemputan, permintaan makanan khusus, atau kebutuhan anak."
                  class="w-full px-4 py-2.5 rounded-xl border border-slate-200 text-sm focus:outline-none focus:ring-2 focus:ring-teal-500 focus:border-teal-500"
                ></textarea>
              </div>

              <button
                type="submit"
                id="btn-submit-booking"
                class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-amber-500 hover:bg-amber-600 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-bold text-base shadow-sm transition-colors"
              >
                Kirim Pemesanan
              </button>
            </form>
          </div>

          <!-- Ringkasan Paket & Total Harga Live -->
          <aside class="lg:col-span-5 lg:sticky lg:top-24">
            <div class="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-md">
              <div class="aspect-[16/9] bg-slate-200 relative">
                <img
                  src="${imgUrl}"
                  alt="${namaPaket}"
                  onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
                  class="w-full h-full object-cover"
                />
                <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-white/95 text-xs font-bold text-teal-700 shadow-sm">
                  ${destinasi}
                </span>
              </div>

              <div class="p-6">
                <h2 class="text-lg font-extrabold text-slate-900">${namaPaket}</h2>
                <p class="mt-1 text-xs text-slate-500 font-medium">Durasi: ${durasi} Hari</p>

                <dl class="mt-5 pt-5 border-t border-slate-100 space-y-3 text-sm">
                  <div class="flex items-center justify-between">
                    <dt class="text-slate-500">Harga per peserta</dt>
                    <dd class="font-semibold text-slate-800">${escapeHTML(formatRupiah(hargaSatuan))}</dd>
                  </div>
                  <div class="flex items-center justify-between">
                    <dt class="text-slate-500">Jumlah peserta</dt>
                    <dd class="font-semibold text-slate-800"><span id="live-participants">1</span> orang</dd>
                  </div>
                  <div class="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <dt class="font-bold text-slate-900">Estimasi Total Harga</dt>
                    <dd id="live-total-price" class="text-xl font-extrabold text-teal-700">${escapeHTML(formatRupiah(hargaSatuan))}</dd>
                  </div>
                </dl>

                <p class="mt-4 text-xs text-slate-400">
                  Pembayaran dilakukan setelah jadwal dikonfirmasi oleh admin melalui WhatsApp.
                </p>
              </div>
            </div>
          </aside>
        </div>
      `;

      const form = document.getElementById("booking-form");
      const errorBanner = document.getElementById("booking-error-banner");
      const submitBtn = document.getElementById("btn-submit-booking");
      const participantsInput = document.getElementById("participants");
      const liveParticipantsEl = document.getElementById("live-participants");
      const liveTotalEl = document.getElementById("live-total-price");

      function perbaruiTotalHarga() {
        const jumlah = parseInt(participantsInput.value, 10);
        const jumlahValid = Number.isInteger(jumlah) && jumlah >= 1 ? jumlah : 0;
        if (liveParticipantsEl) liveParticipantsEl.textContent = String(jumlahValid);
        if (liveTotalEl) {
          liveTotalEl.textContent = formatRupiah(hargaSatuan * jumlahValid);
        }
      }

      participantsInput?.addEventListener("input", perbaruiTotalHarga);
      participantsInput?.addEventListener("change", perbaruiTotalHarga);

      function tampilkanErrorForm(pesan) {
        if (!errorBanner) return;
        errorBanner.textContent = pesan;
        errorBanner.classList.remove("hidden");
        errorBanner.scrollIntoView({ behavior: "smooth", block: "nearest" });
      }

      function sembunyikanErrorForm() {
        errorBanner?.classList.add("hidden");
      }

      form?.addEventListener("submit", async (e) => {
        e.preventDefault();
        sembunyikanErrorForm();

        // Anti-spam: abaikan jika honeypot terisi oleh bot
        const honeypot = document.getElementById("hp-website")?.value || "";
        if (honeypot.trim() !== "") {
          return;
        }

        const customerName = (document.getElementById("customer_name")?.value || "").trim();
        const rawPhone = document.getElementById("phone")?.value || "";
        const email = (document.getElementById("email")?.value || "").trim();
        const travelDate = (document.getElementById("travel_date")?.value || "").trim();
        const participantsRaw = document.getElementById("participants")?.value || "";
        const notes = (document.getElementById("notes")?.value || "").trim();

        // Validasi input
        if (!customerName || customerName.length < 2) {
          tampilkanErrorForm("Nama lengkap wajib diisi (minimal 2 karakter).");
          document.getElementById("customer_name")?.focus();
          return;
        }

        const { valid: hpValid, cleaned: phoneCleaned } = validasiNomorHP(rawPhone);
        if (!hpValid) {
          tampilkanErrorForm(
            "Nomor WhatsApp tidak valid. Gunakan format 08xx atau 62xx (contoh: 081234567890)."
          );
          document.getElementById("phone")?.focus();
          return;
        }

        if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
          tampilkanErrorForm("Format alamat email tidak valid.");
          document.getElementById("email")?.focus();
          return;
        }

        if (!travelDate) {
          tampilkanErrorForm("Tanggal berangkat wajib dipilih.");
          document.getElementById("travel_date")?.focus();
          return;
        }

        if (travelDate < getTodayLocalISO()) {
          tampilkanErrorForm("Tanggal berangkat tidak boleh di masa lalu.");
          document.getElementById("travel_date")?.focus();
          return;
        }

        const participants = parseInt(participantsRaw, 10);
        if (!Number.isInteger(participants) || participants < 1) {
          tampilkanErrorForm("Jumlah peserta minimal 1 orang.");
          participantsInput?.focus();
          return;
        }

        const totalPrice = hargaSatuan * participants;

        // Cegah klik ganda saat proses kirim
        const labelAsli = submitBtn.textContent;
        submitBtn.disabled = true;
        submitBtn.textContent = "Menyimpan Pemesanan...";

        try {
          let bookingCode = generateBookingCode();
          const buatPayload = (kode) => ({
            booking_code: kode,
            package_id: pkg.id,
            customer_name: customerName,
            phone: phoneCleaned,
            email: email || null,
            travel_date: travelDate,
            participants,
            total_price: totalPrice,
            notes: notes || null,
          });

          // PENTING: JANGAN memakai .select() setelah insert karena role anon tidak punya izin SELECT bookings
          let { error: insertError } = await supabase
            .from("bookings")
            .insert([buatPayload(bookingCode)]);

          // Jika terjadi bentrok kode booking (sangat jarang), coba ulang sekali dengan kode baru
          if (insertError && insertError.code === "23505") {
            bookingCode = generateBookingCode();
            const retry = await supabase
              .from("bookings")
              .insert([buatPayload(bookingCode)]);
            insertError = retry.error;
          }

          if (insertError) throw insertError;

          // Simpan ringkasan ke sessionStorage untuk ditampilkan di sukses.html
          const ringkasan = {
            booking_code: bookingCode,
            package_name: pkg.name,
            destination: pkg.destination,
            duration_days: pkg.duration_days,
            customer_name: customerName,
            phone: phoneCleaned,
            email: email || "",
            travel_date: travelDate,
            participants,
            total_price: totalPrice,
            notes: notes || "",
          };
          sessionStorage.setItem(BOOKING_STORAGE_KEY, JSON.stringify(ringkasan));

          window.location.href = `sukses.html?kode=${encodeURIComponent(bookingCode)}`;
        } catch (err) {
          console.error("Gagal menyimpan pemesanan:", err);
          tampilkanErrorForm(
            "Maaf, terjadi kendala saat menyimpan pemesanan. Silakan coba lagi atau hubungi kami via WhatsApp."
          );
          submitBtn.disabled = false;
          submitBtn.textContent = labelAsli;
        }
      });
    } catch (err) {
      console.error("Gagal memuat halaman booking:", err);
      renderErrorState(
        container,
        "Terjadi kendala saat menyiapkan halaman pemesanan.",
        muatHalamanBooking
      );
    }
  }

  muatHalamanBooking();
}

/* ============================================================================
 * LOGIKA HALAMAN SUKSES BOOKING (sukses.html)
 * ============================================================================ */

export function initSuccessPage() {
  initPublicLayout("paket");

  const container = document.getElementById("success-container");
  if (!container) return;

  const kodeDariUrl = (getQueryParam("kode") || "").trim();
  let ringkasan = null;

  try {
    const raw = sessionStorage.getItem(BOOKING_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && (!kodeDariUrl || parsed.booking_code === kodeDariUrl)) {
        ringkasan = parsed;
      }
    }
  } catch {
    ringkasan = null;
  }

  const kodeBooking = ringkasan?.booking_code || kodeDariUrl;

  if (!kodeBooking) {
    renderEmptyState(
      container,
      "Data pemesanan tidak ditemukan",
      "Silakan pilih paket wisata terlebih dahulu untuk melakukan pemesanan.",
      "Lihat Paket Wisata",
      "paket.html"
    );
    return;
  }

  // Susun pesan WhatsApp yang terstruktur
  let pesanWA = "";
  if (ringkasan) {
    pesanWA = [
      "Halo NusantaraTrip, saya ingin mengonfirmasi pemesanan paket wisata dengan detail berikut:",
      "",
      `Kode Booking: ${ringkasan.booking_code}`,
      `Nama: ${ringkasan.customer_name}`,
      `Paket: ${ringkasan.package_name}`,
      `Tanggal Berangkat: ${formatTanggal(ringkasan.travel_date)}`,
      `Jumlah Peserta: ${ringkasan.participants} orang`,
      `Total Harga: ${formatRupiah(ringkasan.total_price)}`,
      "",
      "Mohon informasi selanjutnya. Terima kasih!",
    ].join("\n");
  } else {
    pesanWA = `Halo NusantaraTrip, saya ingin mengonfirmasi pemesanan saya dengan Kode Booking: ${kodeBooking}.`;
  }

  const waConfirmUrl = buatLinkWhatsApp(WA_NUMBER, pesanWA);

  const detailRingkasanHTML = ringkasan
    ? `
      <dl class="mt-6 pt-6 border-t border-slate-100 space-y-3 text-sm text-left">
        <div class="flex justify-between gap-4">
          <dt class="text-slate-500">Nama Pemesan</dt>
          <dd class="font-semibold text-slate-900 text-right">${escapeHTML(ringkasan.customer_name)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-slate-500">Nomor WhatsApp</dt>
          <dd class="font-semibold text-slate-900 text-right">${escapeHTML(ringkasan.phone)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-slate-500">Paket Wisata</dt>
          <dd class="font-semibold text-slate-900 text-right">${escapeHTML(ringkasan.package_name)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-slate-500">Tanggal Berangkat</dt>
          <dd class="font-semibold text-slate-900 text-right">${escapeHTML(formatTanggal(ringkasan.travel_date))}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-slate-500">Jumlah Peserta</dt>
          <dd class="font-semibold text-slate-900 text-right">${escapeHTML(ringkasan.participants)} orang</dd>
        </div>
        <div class="flex justify-between gap-4 pt-3 border-t border-slate-100">
          <dt class="font-bold text-slate-900">Total Estimasi Harga</dt>
          <dd class="font-extrabold text-teal-700 text-base text-right">${escapeHTML(formatRupiah(ringkasan.total_price))}</dd>
        </div>
        ${
          ringkasan.notes
            ? `
          <div class="pt-2">
            <dt class="text-slate-500 mb-1">Catatan</dt>
            <dd class="text-slate-700 bg-slate-50 rounded-xl p-3 text-xs">${escapeHTML(ringkasan.notes)}</dd>
          </div>`
            : ""
        }
      </dl>
    `
    : `
      <p class="mt-5 text-sm text-slate-600">
        Simpan kode booking Anda di atas, lalu klik tombol di bawah untuk melakukan konfirmasi langsung dengan tim kami via WhatsApp.
      </p>
    `;

  container.innerHTML = `
    <div class="max-w-xl mx-auto">
      <div class="bg-white rounded-3xl border border-slate-200 p-6 sm:p-10 shadow-md text-center">
        <div class="w-16 h-16 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto mb-4">
          <svg class="w-9 h-9" fill="none" stroke="currentColor" stroke-width="2.5" viewBox="0 0 24 24" aria-hidden="true">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>

        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900">Pemesanan Berhasil!</h1>
        <p class="mt-2 text-sm text-slate-600">
          Data pemesanan Anda telah kami terima. Segera konfirmasi melalui WhatsApp agar tim kami dapat memproses jadwal Anda.
        </p>

        <!-- Kotak Kode Booking -->
        <div class="mt-6 bg-teal-50 border border-teal-200 rounded-2xl p-4">
          <span class="block text-xs font-semibold uppercase tracking-wider text-teal-700">Kode Booking Anda</span>
          <div class="mt-1.5 flex items-center justify-center gap-3 flex-wrap">
            <span id="booking-code-text" class="text-xl sm:text-2xl font-extrabold tracking-wider text-slate-900 select-all">
              ${escapeHTML(kodeBooking)}
            </span>
            <button
              type="button"
              id="btn-copy-code"
              class="px-3 py-1 rounded-lg bg-white border border-teal-200 hover:bg-teal-100 text-teal-700 text-xs font-semibold transition-colors"
            >
              Salin
            </button>
          </div>
        </div>

        ${detailRingkasanHTML}

        <!-- Tombol Aksi -->
        <div class="mt-8 space-y-3">
          <a
            href="${escapeHTML(waConfirmUrl)}"
            target="_blank"
            rel="noopener noreferrer"
            class="w-full inline-flex items-center justify-center gap-2.5 px-6 py-3.5 rounded-xl bg-emerald-500 hover:bg-emerald-600 text-white font-bold text-base shadow-md shadow-emerald-500/20 transition-colors"
          >
            <svg class="w-5 h-5" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path d="M20.52 3.48A11.86 11.86 0 0012.06 0C5.46 0 .1 5.36.1 11.96c0 2.11.55 4.17 1.6 5.98L0 24l6.23-1.63a11.92 11.92 0 005.83 1.49h.01c6.6 0 11.96-5.36 11.96-11.96 0-3.19-1.24-6.19-3.51-8.42zM12.07 21.84h-.01a9.89 9.89 0 01-5.04-1.38l-.36-.21-3.7.97.99-3.6-.24-.37a9.87 9.87 0 01-1.52-5.29c0-5.46 4.44-9.9 9.9-9.9 2.64 0 5.12 1.03 6.99 2.9a9.82 9.82 0 012.9 7c0 5.46-4.45 9.88-9.91 9.88z"/>
            </svg>
            Konfirmasi via WhatsApp
          </a>
          <div class="flex flex-col sm:flex-row gap-3">
            <a href="paket.html" class="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors">
              Lihat Paket Lain
            </a>
            <a href="index.html" class="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-sm font-semibold transition-colors">
              Kembali ke Beranda
            </a>
          </div>
        </div>
      </div>
    </div>
  `;

  // Fitur salin kode booking
  const btnCopy = document.getElementById("btn-copy-code");
  btnCopy?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(kodeBooking);
      btnCopy.textContent = "Tersalin!";
      setTimeout(() => {
        btnCopy.textContent = "Salin";
      }, 2000);
    } catch {
      btnCopy.textContent = "Gagal menyalin";
    }
  });
}
