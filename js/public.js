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
    { id: "beranda", label: "Home", href: "index.html" },
    { id: "paket", label: "Tour Packages", href: "paket.html" },
    { id: "kontak", label: "Contact", href: "index.html#kontak" },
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
          <div class="w-10 h-10 rounded-DEFAULT bg-gradient-to-br from-light-secondary to-light-primary flex items-center justify-center text-light-on-primary shadow-sm">
            <span class="material-symbols-outlined text-[22px]" aria-hidden="true">temple_hindu</span>
          </div>
          <div class="flex flex-col">
            <span class="font-headline text-title-lg text-light-on-surface leading-none">Bali Guide Together</span>
            <span class="font-label text-label-sm text-light-on-surface-variant">Explore Bali safely with local guides</span>
          </div>
        </a>

        <!-- Navigasi Desktop -->
        <nav class="hidden md:flex items-center gap-gutter-xl" aria-label="Navigasi Utama">
          ${menuDesktopHTML}
        </nav>

        <!-- Tombol CTA Desktop & Hamburger Mobile -->
        <div class="flex items-center gap-gutter-sm">
          <a href="paket.html" class="hidden md:inline-flex items-center justify-center gap-gutter-xs px-6 py-3 rounded-full bg-light-primary text-light-on-primary hover:bg-light-primary-container transition-colors duration-state-change">
            <span class="font-label text-label-lg">Lihat Paket Tur</span>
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
            <span class="font-label text-label-lg">Lihat Paket Tur</span>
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
    "Hello Bali Guide Together, I would like to ask about safe guided tours in Bali."
  );

  container.innerHTML = `
    <footer class="bg-light-surface-container-lowest border-t border-light-outline-variant/40 pt-12 pb-24">
      <div class="max-w-7xl mx-auto px-page-margin md:px-gutter-xl grid grid-cols-1 md:grid-cols-12 gap-gutter-xl">
        <div class="md:col-span-5 flex flex-col gap-gutter-sm">
          <div class="flex items-center gap-gutter-sm">
            <div class="w-9 h-9 rounded-DEFAULT bg-gradient-to-br from-light-secondary to-light-primary flex items-center justify-center text-light-on-primary">
              <span class="material-symbols-outlined text-[20px]" aria-hidden="true">temple_hindu</span>
            </div>
            <span class="font-headline text-title-lg text-light-on-surface">Bali Guide Together</span>
          </div>
          <p class="font-body text-body-md text-light-on-surface-variant max-w-sm">
            Explore Bali safely with certified local Balinese guides. Skip the stress of renting a scooter and support Bali's local community.
          </p>
          <p class="font-label text-label-sm text-light-on-surface-variant/80">
            Jelajahi Bali dengan aman bersama pemandu lokal Bali.
          </p>
        </div>

        <div class="md:col-span-3 flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface">Navigation</h3>
          <ul class="flex flex-col gap-gutter-xs">
            <li><a href="index.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Home (Beranda)</a></li>
            <li><a href="paket.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Bali Tour Packages</a></li>
            <li><a href="admin/login.html" class="font-body text-body-md text-light-on-surface-variant hover:text-light-primary transition-colors">Admin Portal</a></li>
          </ul>
        </div>

        <div class="md:col-span-4 flex flex-col gap-gutter-sm">
          <h3 class="font-title text-title-md text-light-on-surface">Contact Us</h3>
          <p class="font-body text-body-md text-light-on-surface-variant">Daily, 08:00 &ndash; 21:00 WITA (Bali Time)</p>
          <p class="font-body text-body-md text-light-on-surface-variant">hello@baliguidetogether.com</p>
          <a href="${escapeHTML(waLink)}" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-gutter-xs font-label text-label-lg text-light-on-secondary-container hover:underline">
            <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
            <span>Chat Official WhatsApp</span>
          </a>
        </div>
      </div>

      <div class="max-w-7xl mx-auto px-page-margin md:px-gutter-xl mt-10 pt-6 border-t border-light-outline-variant/30 flex flex-col sm:flex-row items-center justify-between gap-gutter-sm">
        <p class="font-label text-label-sm text-light-on-surface-variant">
          &copy; ${tahunSekarang} Bali Guide Together. Safe &amp; Ethical Bali Tours.
        </p>
        <p class="font-label text-label-sm text-light-on-surface-variant">
          No scooter risk &middot; Empowering local Balinese guides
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
    "Hello Bali Guide Together, I would like to ask about guided Bali tours."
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
          <div class="flex flex-wrap gap-1.5 pt-1">
            <span class="inline-flex items-center gap-1 font-label text-label-sm px-2.5 py-1 rounded-full bg-light-secondary-container/70 text-light-on-secondary-container">
              <span class="material-symbols-outlined text-[14px]" aria-hidden="true">person_pin</span>
              Local Guide Included
            </span>
            <span class="inline-flex items-center gap-1 font-label text-label-sm px-2.5 py-1 rounded-full bg-light-surface-container text-light-on-surface-variant">
              <span class="material-symbols-outlined text-[14px]" aria-hidden="true">directions_car</span>
              Hotel Pickup
            </span>
          </div>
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

  // Isi tautan WhatsApp pada bagian kontak dan pendaftaran mitra di beranda
  const kontakWaBtn = document.getElementById("kontak-wa-btn");
  if (kontakWaBtn) {
    kontakWaBtn.href = buatLinkWhatsApp(
      WA_NUMBER,
      "Hello Bali Guide Together, I would like to consult about a Bali tour."
    );
  }

  const partnerWaBtn = document.getElementById("partner-wa-btn");
  if (partnerWaBtn) {
    partnerWaBtn.href = buatLinkWhatsApp(
      WA_NUMBER,
      "Halo Bali Guide Together, saya pemandu lokal Bali dan tertarik untuk bergabung sebagai mitra pemandu."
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
    const areaBaliBawaan = [
      "Ubud",
      "Nusa Penida",
      "Kintamani",
      "Uluwatu",
      "Tanah Lot",
      "Bedugul",
      "Canggu",
      "Bali Timur",
    ];
    const destinasiDb = paketList
      .map((p) => (p.destination || "").trim())
      .filter(Boolean);
    const destinasiUnik = Array.from(
      new Set([...areaBaliBawaan, ...destinasiDb])
    ).sort((a, b) => a.localeCompare(b, "id"));

    const opsiHTML = destinasiUnik
      .map(
        (dest) =>
          `<option value="${escapeHTML(dest)}">${escapeHTML(dest)}</option>`
      )
      .join("");

    destinationSelect.innerHTML = `<option value="">All Bali Areas (Semua Area)</option>${opsiHTML}`;

    if (initialDest && destinasiUnik.includes(initialDest)) {
      destinationSelect.value = initialDest;
    }
  }

  function terapkanFilter() {
    const kataKunci = (searchInput?.value || "").trim().toLowerCase();
    const destinasiDipilih = (destinationSelect?.value || "").trim();
    const destLower = destinasiDipilih.toLowerCase();

    const hasil = semuaPaket.filter((pkg) => {
      const cocokNama =
        !kataKunci ||
        (pkg.name || "").toLowerCase().includes(kataKunci) ||
        (pkg.destination || "").toLowerCase().includes(kataKunci) ||
        (pkg.short_description || "").toLowerCase().includes(kataKunci);
      const cocokDestinasi =
        !destinasiDipilih ||
        (pkg.destination || "").toLowerCase().includes(destLower) ||
        (pkg.name || "").toLowerCase().includes(destLower) ||
        (pkg.short_description || "").toLowerCase().includes(destLower);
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
      <div class="bg-light-surface-container-lowest border border-light-outline-variant/50 rounded-lg p-8 sm:p-10 text-center shadow-sm">
        <div class="w-16 h-16 rounded-full bg-status-pending-bg text-status-pending-text flex items-center justify-center mx-auto mb-4">
          <span class="material-symbols-outlined text-[30px]" aria-hidden="true">sentiment_dissatisfied</span>
        </div>
        <h1 class="font-headline text-headline-md text-light-on-surface">Paket tidak ditemukan</h1>
        <p class="mt-2 font-body text-body-md text-light-on-surface-variant">
          Paket wisata yang Anda cari mungkin sudah tidak tersedia atau alamat tautan tidak valid.
        </p>
        <div class="mt-6 flex flex-col sm:flex-row items-center justify-center gap-gutter-sm">
          <a href="paket.html" class="w-full sm:w-auto px-6 py-2.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg transition-colors duration-state-change">
            Lihat Semua Paket
          </a>
          <a href="index.html" class="w-full sm:w-auto px-6 py-2.5 rounded-full bg-light-surface-container hover:bg-light-surface-container-high text-light-on-surface font-label text-label-lg transition-colors duration-state-change">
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

      document.title = `${pkg.name} — Bali Guide Together`;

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
                  <li class="flex gap-gutter-md">
                    <div class="flex flex-col items-center">
                      <span class="inline-flex items-center justify-center px-3 py-1 rounded-full bg-light-secondary-container text-light-on-secondary-container font-label text-label-sm whitespace-nowrap">
                        ${label}
                      </span>
                      ${idx < itineraryList.length - 1 ? '<span class="w-px flex-1 bg-light-outline-variant/50 my-1.5"></span>' : ""}
                    </div>
                    <p class="font-body text-body-md text-light-on-surface-variant leading-relaxed pb-4">${isi}</p>
                  </li>
                `;
              })
              .join("")
          : '<p class="font-body text-body-md text-light-on-surface-variant">Rincian itinerary akan diinformasikan oleh tim kami saat konfirmasi.</p>';

      const includesHTML =
        includeList.length > 0
          ? includeList
              .map(
                (item) => `
                  <li class="flex items-start gap-2.5 font-body text-body-md text-light-on-surface-variant">
                    <span class="material-symbols-outlined text-light-secondary text-[18px] shrink-0 mt-0.5" aria-hidden="true">check_circle</span>
                    <span>${escapeHTML(item)}</span>
                  </li>
                `
              )
              .join("")
          : '<li class="font-body text-body-md text-light-on-surface-variant">Belum ada rincian fasilitas termasuk.</li>';

      const excludesHTML =
        excludeList.length > 0
          ? excludeList
              .map(
                (item) => `
                  <li class="flex items-start gap-2.5 font-body text-body-md text-light-on-surface-variant">
                    <span class="material-symbols-outlined text-light-error text-[18px] shrink-0 mt-0.5" aria-hidden="true">cancel</span>
                    <span>${escapeHTML(item)}</span>
                  </li>
                `
              )
              .join("")
          : '<li class="font-body text-body-md text-light-on-surface-variant">Tidak ada pengecualian tambahan.</li>';

      const waTanyaLink = buatLinkWhatsApp(
        WA_NUMBER,
        `Hello Bali Guide Together, I would like to ask about the "${pkg.name}" (${pkg.destination}) guided tour in Bali.`
      );

      container.innerHTML = `
        <!-- Breadcrumb -->
        <nav class="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant mb-6" aria-label="Breadcrumb">
          <a href="index.html" class="hover:text-light-primary transition-colors">Beranda</a>
          <span>/</span>
          <a href="paket.html" class="hover:text-light-primary transition-colors">Paket Wisata</a>
          <span>/</span>
          <span class="text-light-on-surface truncate">${nama}</span>
        </nav>

        <!-- Hero Gambar & Info Utama -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-gutter-xl items-start">
          <!-- Kolom Kiri (2/3): Gambar, Deskripsi, Itinerary, Include/Exclude -->
          <div class="lg:col-span-2 space-y-6">
            <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 overflow-hidden shadow-sm">
              <div class="relative aspect-[16/9] bg-light-surface-container">
                <img
                  src="${imgUrl}"
                  alt="${nama}"
                  onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
                  class="w-full h-full object-cover"
                />
                <div class="absolute top-4 left-4 flex flex-wrap gap-2">
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-surface-container-lowest/95 font-label text-label-sm text-light-primary shadow-sm">
                    <span class="material-symbols-outlined text-[16px]" aria-hidden="true">location_on</span>
                    ${destinasi}
                  </span>
                  <span class="inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-light-secondary-container font-label text-label-sm text-light-on-secondary-container shadow-sm">
                    <span class="material-symbols-outlined text-[16px]" aria-hidden="true">schedule</span>
                    ${durasi} Hari
                  </span>
                </div>
              </div>

              <div class="p-6 sm:p-8">
                <h1 class="font-headline text-headline-lg-mobile md:text-headline-lg text-light-on-surface">${nama}</h1>
                <p class="mt-4 font-body text-body-lg text-light-on-surface-variant whitespace-pre-line">${deskripsi}</p>
              </div>
            </div>

            <!-- Itinerary -->
            <section class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 sm:p-8 shadow-sm">
              <h2 class="font-title text-title-lg text-light-on-surface mb-5 flex items-center gap-2.5">
                <span class="w-9 h-9 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                  <span class="material-symbols-outlined text-[20px]" aria-hidden="true">route</span>
                </span>
                Rencana Perjalanan (Itinerary)
              </h2>
              <ul class="space-y-1">
                ${itineraryHTML}
              </ul>
            </section>

            <!-- Include & Exclude -->
            <section class="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
              <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 shadow-sm">
                <h2 class="font-title text-title-md text-light-on-surface mb-4 flex items-center gap-2">
                  <span class="w-7 h-7 rounded-full bg-light-secondary-container text-light-on-secondary-container inline-flex items-center justify-center">
                    <span class="material-symbols-outlined text-[16px]" aria-hidden="true">check</span>
                  </span>
                  Sudah Termasuk (Include)
                </h2>
                <ul class="space-y-2.5">
                  ${includesHTML}
                </ul>
              </div>

              <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 shadow-sm">
                <h2 class="font-title text-title-md text-light-on-surface mb-4 flex items-center gap-2">
                  <span class="w-7 h-7 rounded-full bg-light-error-container text-light-on-error-container inline-flex items-center justify-center">
                    <span class="material-symbols-outlined text-[16px]" aria-hidden="true">close</span>
                  </span>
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
            <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 shadow-md">
              <span class="inline-block font-label text-label-sm text-light-on-secondary-container bg-light-secondary-container px-3 py-1 rounded-full">
                Harga Paket
              </span>
              <div class="mt-3 flex items-baseline gap-1.5">
                <span class="font-headline text-headline-lg-mobile text-light-primary tabular-nums">${harga}</span>
                <span class="font-body text-body-md text-light-on-surface-variant">/ peserta</span>
              </div>

              <dl class="mt-5 pt-5 border-t border-light-surface-container space-y-3 font-body text-body-md">
                <div class="flex items-center justify-between">
                  <dt class="text-light-on-surface-variant">Area Bali</dt>
                  <dd class="font-semibold text-light-on-surface">${destinasi}</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-light-on-surface-variant">Durasi Tur</dt>
                  <dd class="font-semibold text-light-on-surface">${durasi} Hari</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-light-on-surface-variant">Pemandu</dt>
                  <dd class="font-semibold text-light-secondary">Termasuk pemandu lokal</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-light-on-surface-variant">Penjemputan</dt>
                  <dd class="font-semibold text-light-on-surface">Penjemputan dari hotel</dd>
                </div>
                <div class="flex items-center justify-between">
                  <dt class="text-light-on-surface-variant">Konfirmasi</dt>
                  <dd class="font-semibold text-light-secondary">Langsung via WhatsApp</dd>
                </div>
              </dl>

              <div class="mt-6 space-y-3">
                <a
                  href="booking.html?slug=${slugEncoded}"
                  class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-light-primary hover:bg-light-primary-container text-light-on-primary font-label text-label-lg shadow-sm transition-colors duration-state-change"
                >
                  <span>Pesan Sekarang</span>
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">arrow_forward</span>
                </a>
                <a
                  href="${escapeHTML(waTanyaLink)}"
                  target="_blank"
                  rel="noopener noreferrer"
                  class="w-full inline-flex items-center justify-center gap-2 px-6 py-3 rounded-full border border-light-outline-variant hover:border-light-primary hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg transition-colors duration-state-change"
                >
                  <span class="material-symbols-outlined text-[18px]" aria-hidden="true">chat</span>
                  <span>Tanya Admin via WhatsApp</span>
                </a>
              </div>

              <p class="mt-4 font-label text-label-sm text-light-on-surface-variant text-center">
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

      document.title = `Book ${pkg.name} — Bali Guide Together`;

      const namaPaket = escapeHTML(pkg.name);
      const destinasi = escapeHTML(pkg.destination || "Indonesia");
      const durasi = Number(pkg.duration_days) || 1;
      const hargaSatuan = Number(pkg.price) || 0;
      const imgUrl = escapeHTML(sanitizeImageUrl(pkg.image_url));
      const slugEncoded = encodeURIComponent(pkg.slug);
      const todayISO = getTodayLocalISO();

      container.innerHTML = `
        <!-- Breadcrumb -->
        <nav class="flex items-center gap-2 font-label text-label-sm text-light-on-surface-variant mb-6" aria-label="Breadcrumb">
          <a href="index.html" class="hover:text-light-primary transition-colors">Beranda</a>
          <span>/</span>
          <a href="detail.html?slug=${slugEncoded}" class="hover:text-light-primary transition-colors truncate max-w-[180px] sm:max-w-xs">${namaPaket}</a>
          <span>/</span>
          <span class="text-light-on-surface truncate">Formulir Booking</span>
        </nav>

        <div class="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-start">
          <!-- Form Pemesanan -->
          <div class="lg:col-span-7 bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 sm:p-8 shadow-sm">
            <div class="mb-6">
              <span class="font-label text-label-sm uppercase tracking-wider text-light-primary">Booking Step &middot; Langkah Pemesanan</span>
              <h1 class="mt-1 font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">Complete Your Booking</h1>
              <p class="mt-1.5 font-body text-body-md text-light-on-surface-variant">
                Fill in your details below. After submitting, you will receive a booking code to confirm with our local Bali guide via WhatsApp.
              </p>
            </div>

            <!-- Banner Error Validasi / Submit -->
            <div id="booking-error-banner" class="hidden mb-6 rounded-lg bg-light-error-container border border-light-error/30 p-4 font-body text-body-md text-light-on-error-container" role="alert"></div>

            <form id="booking-form" novalidate class="space-y-5">
              <!-- Honeypot Anti-Spam (tersembunyi dari pengguna normal) -->
              <div class="sr-only" aria-hidden="true">
                <label for="hp-website">Jangan isi kolom ini</label>
                <input type="text" id="hp-website" name="website" tabindex="-1" autocomplete="off" />
              </div>

              <div>
                <label for="customer_name" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                  Nama Lengkap <span class="text-light-error">*</span>
                </label>
                <input
                  type="text"
                  id="customer_name"
                  name="customer_name"
                  required
                  placeholder="Contoh: Budi Santoso"
                  class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                />
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label for="phone" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                    Nomor WhatsApp <span class="text-light-error">*</span>
                  </label>
                  <input
                    type="tel"
                    id="phone"
                    name="phone"
                    required
                    placeholder="081234567890"
                    class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                  />
                  <p class="mt-1 font-label text-label-sm text-light-on-surface-variant">Gunakan awalan 08xx atau 62xx.</p>
                </div>

                <div>
                  <label for="email" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                    Email <span class="text-light-on-surface-variant font-normal">(Opsional)</span>
                  </label>
                  <input
                    type="email"
                    id="email"
                    name="email"
                    placeholder="nama@email.com"
                    class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                  />
                </div>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div>
                  <label for="travel_date" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                    Tanggal Berangkat <span class="text-light-error">*</span>
                  </label>
                  <input
                    type="date"
                    id="travel_date"
                    name="travel_date"
                    min="${todayISO}"
                    required
                    class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                  />
                </div>

                <div>
                  <label for="participants" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                    Jumlah Peserta <span class="text-light-error">*</span>
                  </label>
                  <input
                    type="number"
                    id="participants"
                    name="participants"
                    min="1"
                    step="1"
                    value="1"
                    required
                    class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                  />
                </div>
              </div>

              <div>
                <label for="notes" class="block font-label text-label-lg text-light-on-surface mb-1.5">
                  Catatan Tambahan <span class="text-light-on-surface-variant font-normal">(Opsional)</span>
                </label>
                <textarea
                  id="notes"
                  name="notes"
                  rows="3"
                  placeholder="Contoh: Lokasi penjemputan, permintaan makanan khusus, atau kebutuhan anak."
                  class="w-full px-4 py-2.5 rounded-DEFAULT border border-light-outline-variant bg-light-surface-container-lowest text-body-md text-light-on-surface focus:outline-none focus:ring-2 focus:ring-light-primary/30 focus:border-light-primary"
                ></textarea>
              </div>

              <button
                type="submit"
                id="btn-submit-booking"
                class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-light-primary hover:bg-light-primary-container disabled:bg-light-surface-dim disabled:cursor-not-allowed text-light-on-primary font-label text-label-lg shadow-sm transition-colors duration-state-change"
              >
                Submit Booking (Kirim Pemesanan)
              </button>
            </form>
          </div>

          <!-- Ringkasan Paket & Total Harga Live -->
          <aside class="lg:col-span-5 lg:sticky lg:top-24">
            <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 overflow-hidden shadow-md">
              <div class="aspect-[16/9] bg-light-surface-container relative">
                <img
                  src="${imgUrl}"
                  alt="${namaPaket}"
                  onerror="this.src='${FALLBACK_IMAGE}';this.onerror=null;"
                  class="w-full h-full object-cover"
                />
                <span class="absolute top-3 left-3 px-3 py-1 rounded-full bg-light-surface-container-lowest/95 font-label text-label-sm text-light-primary shadow-sm">
                  ${destinasi}
                </span>
              </div>

              <div class="p-6">
                <h2 class="font-title text-title-lg text-light-on-surface">${namaPaket}</h2>
                <p class="mt-1 font-label text-label-sm text-light-on-surface-variant">Durasi: ${durasi} Hari</p>

                <dl class="mt-5 pt-5 border-t border-light-surface-container space-y-3 font-body text-body-md">
                  <div class="flex items-center justify-between">
                    <dt class="text-light-on-surface-variant">Harga per peserta</dt>
                    <dd class="font-semibold text-light-on-surface tabular-nums">${escapeHTML(formatRupiah(hargaSatuan))}</dd>
                  </div>
                  <div class="flex items-center justify-between">
                    <dt class="text-light-on-surface-variant">Jumlah peserta</dt>
                    <dd class="font-semibold text-light-on-surface tabular-nums"><span id="live-participants">1</span> orang</dd>
                  </div>
                  <div class="pt-3 border-t border-light-surface-container flex items-center justify-between">
                    <dt class="font-bold text-light-on-surface">Estimasi Total Harga</dt>
                    <dd id="live-total-price" class="font-headline text-title-lg text-light-primary tabular-nums">${escapeHTML(formatRupiah(hargaSatuan))}</dd>
                  </div>
                </dl>

                <p class="mt-4 font-label text-label-sm text-light-on-surface-variant">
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

  // Susun pesan WhatsApp dalam Bahasa Inggris
  let pesanWA = "";
  if (ringkasan) {
    pesanWA = [
      "Hello Bali Guide Together, I would like to confirm my Bali guided tour booking:",
      "",
      `Booking Code: ${ringkasan.booking_code}`,
      `Name: ${ringkasan.customer_name}`,
      `Tour Package: ${ringkasan.package_name}`,
      `Travel Date: ${formatTanggal(ringkasan.travel_date)}`,
      `Participants: ${ringkasan.participants} person(s)`,
      `Total Price: ${formatRupiah(ringkasan.total_price)}`,
      "",
      "Please let me know the next steps and hotel pickup details. Thank you!",
    ].join("\n");
  } else {
    pesanWA = `Hello Bali Guide Together, I would like to confirm my Bali tour booking with Booking Code: ${kodeBooking}.`;
  }

  const waConfirmUrl = buatLinkWhatsApp(WA_NUMBER, pesanWA);

  const detailRingkasanHTML = ringkasan
    ? `
      <dl class="mt-6 pt-6 border-t border-light-surface-container space-y-3 font-body text-body-md text-left">
        <div class="flex justify-between gap-4">
          <dt class="text-light-on-surface-variant">Guest Name</dt>
          <dd class="font-semibold text-light-on-surface text-right">${escapeHTML(ringkasan.customer_name)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-light-on-surface-variant">WhatsApp Number</dt>
          <dd class="font-semibold text-light-on-surface text-right">${escapeHTML(ringkasan.phone)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-light-on-surface-variant">Tour Package</dt>
          <dd class="font-semibold text-light-on-surface text-right">${escapeHTML(ringkasan.package_name)}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-light-on-surface-variant">Travel Date</dt>
          <dd class="font-semibold text-light-on-surface text-right">${escapeHTML(formatTanggal(ringkasan.travel_date))}</dd>
        </div>
        <div class="flex justify-between gap-4">
          <dt class="text-light-on-surface-variant">Participants</dt>
          <dd class="font-semibold text-light-on-surface text-right">${escapeHTML(ringkasan.participants)} person(s)</dd>
        </div>
        <div class="flex justify-between gap-4 pt-3 border-t border-light-surface-container">
          <dt class="font-bold text-light-on-surface">Estimated Total</dt>
          <dd class="font-headline text-title-md text-light-primary tabular-nums text-right">${escapeHTML(formatRupiah(ringkasan.total_price))}</dd>
        </div>
        ${
          ringkasan.notes
            ? `
          <div class="pt-2">
            <dt class="text-light-on-surface-variant mb-1">Notes</dt>
            <dd class="text-light-on-surface bg-light-surface-container-low rounded-DEFAULT p-3 font-body text-body-md">${escapeHTML(ringkasan.notes)}</dd>
          </div>`
            : ""
        }
      </dl>
    `
    : `
      <p class="mt-5 font-body text-body-md text-light-on-surface-variant">
        Save your booking code above, then click the button below to confirm directly with our local Bali guide team via WhatsApp.
      </p>
    `;

      container.innerHTML = `
        <div class="max-w-xl mx-auto">
          <div class="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/50 p-6 sm:p-10 shadow-md text-center">
            <div class="w-16 h-16 rounded-full bg-light-secondary-container text-light-on-secondary-container flex items-center justify-center mx-auto mb-4">
              <span class="material-symbols-outlined text-[32px]" aria-hidden="true">check_circle</span>
            </div>

            <h1 class="font-headline text-headline-lg-mobile md:text-headline-md text-light-on-surface">Booking Submitted!</h1>
            <p class="mt-2 font-body text-body-md text-light-on-surface-variant">
              We have received your booking request. Please confirm via WhatsApp so our local Bali guide team can arrange your pickup.
            </p>

            <!-- Kotak Kode Booking -->
            <div class="mt-6 bg-light-secondary-container/60 border border-light-secondary/20 rounded-lg p-4">
              <span class="block font-label text-label-sm uppercase tracking-wider text-light-on-secondary-container">Your Booking Code</span>
              <div class="mt-1.5 flex items-center justify-center gap-3 flex-wrap">
                <span id="booking-code-text" class="font-mono text-xl sm:text-2xl font-bold tracking-wider text-light-on-surface select-all">
                  ${escapeHTML(kodeBooking)}
                </span>
                <button
                  type="button"
                  id="btn-copy-code"
                  class="px-3.5 py-1 rounded-full bg-light-surface-container-lowest border border-light-outline-variant hover:bg-light-surface-container-low text-light-primary font-label text-label-sm transition-colors duration-state-change"
                >
                  Copy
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
                class="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-whatsapp hover:opacity-95 text-on-whatsapp font-label text-label-lg shadow-sm transition-opacity duration-state-change"
              >
                <span class="material-symbols-outlined text-[20px]" aria-hidden="true">chat</span>
                <span>Confirm via WhatsApp</span>
              </a>
              <div class="flex flex-col sm:flex-row gap-3">
                <a href="paket.html" class="flex-1 px-5 py-2.5 rounded-full border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg transition-colors duration-state-change">
                  Explore More Tours
                </a>
                <a href="index.html" class="flex-1 px-5 py-2.5 rounded-full border border-light-outline-variant hover:bg-light-surface-container-low text-light-on-surface font-label text-label-lg transition-colors duration-state-change">
                  Back to Home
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
