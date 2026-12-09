import type { TranslationDict } from "./types";

export const id: TranslationDict = {
  localeName: "Indonesian",
  localeNativeName: "Bahasa Indonesia",
  localeDescription: "Antarmuka lengkap Bahasa Indonesia untuk GUARDIAN",

  nav: {
    brandSubtitle: "Perlindungan Komunitas",
    networkLabel: "Jaringan keselamatan komunitas",
    emergencyLine: "Darurat 112 / 110",
    overview: "Beranda",
    sosNearby: "SOS Darurat",
    sosShort: "SOS Cepat",
    report: "Lapor Aman",
    reportShort: "Lapor",
    support: "Bantuan",
    learn: "Edukasi",
    insights: "Wawasan",
    safeZone: "Zona Aman",
    recovery: "Pemulihan",
    community: "Komunitas",
    settings: "Pengaturan",
    responderConsole: "Konsol Responder",
    caseTriage: "Kelola Kasus",
    adminAudit: "Admin & Audit",
    safeZoneReview: "Tinjau Zona Aman",
    volunteerReview: "Tinjau Relawan",
    communityActivityReview: "Kegiatan Komunitas",
    roleWorkspace: "Ruang Kerja Peran",
    membershipPrefix: "Keanggotaan:",
    signIn: "Masuk",
    createAccount: "Buat akun",
    signOut: "Keluar",
    toggleMenu: "Buka atau tutup menu navigasi",
    quickActionsAria: "Aksi cepat keselamatan seluler",
    primaryNavAria: "Navigasi utama",
    mobileDockAria: "Bilah darurat cepat",
  },

  footer: {
    title: "Perlindungan Komunitas GUARDIAN",
    desc: "Platform pencegahan perundungan, pelaporan insiden rahasia, dan peringatan bantuan terverifikasi terdekat untuk melengkapi—bukan menggantikan—tim keamanan dan layanan darurat resmi.",
    privacyTitle: "Batasan Privasi & Keamanan",
    privacyDesc:
      "Lokasi SOS hanya dibuka sesuai peran yang berwenang dan otomatis dihentikan saat selesai, dibatalkan, atau melewati batas 30 menit. Laporan insiden dijaga kerahasiaannya dan diaudit, bukan jaminan anonimitas mutlak. Hubungi 112 / 110 / SAPA 129 untuk kondisi darurat yang mengancam jiwa.",
    quickModules: "Modul Utama",
  },

  common: {
    loading: "Memuat...",
    loadingWorkspace: "Memuat ruang kerja...",
    refresh: "Muat ulang",
    cancel: "Batal",
    close: "Tutup",
    save: "Simpan",
    saving: "Menyimpan...",
    submit: "Kirim",
    submitting: "Mengirim...",
    back: "Kembali",
    next: "Lanjut",
    openModule: "Buka modul",
    active: "Aktif",
    signedInRequired: "Perlu masuk akun",
    accessRestricted: "Akses Dibatasi (HTTP 403)",
    networkError: "Gangguan jaringan saat menghubungi server.",
    all: "Semua",
    copy: "Salin",
    copied: "Tersalin",
    yes: "Ya",
    no: "Tidak",
  },

  enums: {
    roles: {
      MEMBER: "Anggota GUARDIAN",
      CASE_HANDLER: "Penangan Kasus",
      INSTITUTION_ADMIN: "Admin Komunitas",
      SUPER_ADMIN: "Super Admin Platform",
    },
    verification: {
      PENDING: "MENUNGGU",
      VERIFIED: "TERVERIFIKASI",
      REJECTED: "DITOLAK",
      SUSPENDED: "DINONAKTIFKAN",
    },
    sosStatus: {
      CREATED: "Dibuat",
      DISPATCHING: "Meneruskan Peringatan",
      RESPONDER_NOTIFIED: "Responder Diberi Tahu",
      ACCEPTED: "Diterima Responder",
      ASSISTANCE_IN_PROGRESS: "Dalam Pendampingan",
      RESOLVED: "Selesai dengan Aman",
      CANCELLED: "Dibatalkan",
      EXPIRED: "Kedaluwarsa (TTL)",
      UNANSWERED: "Belum Terjawab",
      ESCALATED: "Dieskalasi",
    },
    sosStatusExplain: {
      CREATED: "Peringatan berhasil diinisialisasi.",
      DISPATCHING: "Mencocokkan responder terverifikasi dalam radius...",
      RESPONDER_NOTIFIED:
        "Responder terverifikasi di sekitar telah menerima peringatan. Menunggu konfirmasi penerimaan.",
      ACCEPTED:
        "Seorang responder terverifikasi telah menerima dan sedang berkoordinasi untuk mendampingi secara aman.",
      ASSISTANCE_IN_PROGRESS:
        "Responder sedang aktif mendampingi Anda menuju lokasi publik yang aman.",
      UNANSWERED:
        "Belum ada responder terverifikasi yang cocok dalam radius atau menerima permintaan. Segera menuju lobi berjaga atau pos keamanan dan hubungi 112 / 110.",
      ESCALATED: "Dieskalasi untuk perhatian prioritas pihak institusi.",
      RESOLVED: "Ditandai aman. Berbagi lokasi langsung telah dihentikan.",
      CANCELLED: "Dibatalkan. Berbagi lokasi segera dihentikan.",
      EXPIRED: "Sesi melewati batas waktu 30 menit dan berbagi lokasi dihentikan.",
    },
    caseStatus: {
      SUBMITTED: "Dikirim",
      TRIAGED: "Ditriase",
      IN_REVIEW: "Dalam Peninjauan",
      FOLLOW_UP_RECORDED: "Tindak Lanjut Dicatat",
      REFERRED: "Dirujuk",
      CLOSED: "Ditutup",
    },
    categories: {
      PHYSICAL: "Perundungan Fisik / Kekerasan",
      VERBAL: "Perundungan Verbal / Ancaman",
      PSYCHOLOGICAL: "Perundungan Psikologis / Emosional",
      SOCIAL_EXCLUSION: "Pengucilan Sosial / Agresi Relasional",
      CYBERBULLYING: "Perundungan Siber / Pelecehan Daring",
      SEXUAL_HARASSMENT: "Pelecehan Seksual",
      OTHER_SAFETY: "Masalah Keselamatan Lainnya",
    },
    classifications: {
      CONFLICT: "Konflik Interpersonal Biasa",
      REPEATED_BULLYING: "Pola Perundungan Berulang",
      HARASSMENT: "Pelecehan / Pelecehan Seksual",
      VIOLENCE: "Kekerasan Fisik",
      IMMEDIATE_THREAT: "Ancaman Keselamatan Mendesak",
      UNCLASSIFIED: "Menunggu Triase Petugas",
    },
    areaClusters: {
      "North Campus Courtyard": "Pelataran Kampus Utara",
      "Engineering & Lab Wing": "Sayap Teknik & Laboratorium",
      "Library & Study Commons": "Perpustakaan & Ruang Belajar",
      "Student Transit Corridor": "Koridor Transit Mahasiswa",
      "Dormitory & Housing Block": "Blok Asrama & Hunian",
      "Online Class / LMS Forum": "Kelas Daring / Forum LMS",
      "General Community Area": "Area Komunitas Umum",
    },
    timeBuckets: {
      "Morning (06:00–11:59)": "Pagi (06.00–11.59)",
      "Afternoon (12:00–17:59)": "Siang / Sore (12.00–17.59)",
      "Evening / Night (18:00–23:59)": "Malam (18.00–23.59)",
      "Late Night (00:00–05:59)": "Dini Hari (00.00–05.59)",
    },
    auditOutcomes: {
      ALL: "Semua",
      SUCCESS: "Berhasil",
      DENIED: "Ditolak",
      RATE_LIMITED: "Dibatasi Laju",
    },
    trendDirection: {
      INCREASE: "Meningkat",
      DECREASE: "Menurun",
      STABLE: "Stabil",
      INSUFFICIENT_HISTORY: "Riwayat Belum Cukup",
    },
    noteTypes: {
      STATUS_CHANGE: "Perubahan Status",
      FOLLOW_UP: "Tindak Lanjut",
      INTERNAL_NOTE: "Catatan Internal (Khusus Petugas)",
      ASSIGNMENT: "Penugasan Petugas",
    },
  },

  home: {
    badge: "Platform Anti-Perundungan & Perlindungan Komunitas",
    brandTagline: "Kamu tidak sendirian.",
    heroTitle:
      "Perlindungan saat dibutuhkan. Dukungan saat perundungan berulang.",
    heroSubtitle:
      "GUARDIAN menyatukan peringatan SOS kepada responder terverifikasi terdekat, panduan pendampingan aman, pelaporan insiden terstruktur, edukasi pencegahan, dan peninjauan kasus teraudit dengan batas privasi yang ketat.",
    ctaSos: "Buka SOS & Bantuan",
    ctaReport: "Kirim Laporan Aman",
    ctaSupport: "Pusat Dukungan",
    tieringTitle: "Tingkatan Darurat yang Jelas",
    sosNowTitle: "SOS NOW — Bahaya Fisik Mendesak",
    sosNowDesc:
      "Koordinat berbatas waktu dikirim khusus ke responder terverifikasi dalam radius. Hubungi 112 / 110 terlebih dahulu jika ada penyerangan aktif atau senjata.",
    helpAlertTitle: "HELP ALERT — Bantuan Keselamatan Segera",
    helpAlertDesc:
      "Merasa diikuti, terpojok, atau diintimidasi dan membutuhkan pendampingan tenang menuju ruang publik berjaga.",
    welcomeBack: "Selamat datang kembali,",
    memberWelcomeHint:
      "Anda masuk sebagai Anggota GUARDIAN. Kapabilitas responder bersifat opsional dan dapat diatur di bawah.",
    roleWorkspaceLabel: "Ruang Kerja Peran Anda",
    scopeLabel: "Lingkup Institusi:",
    goSosConsole: "Konsol SOS",
    goMyReports: "Laporan Saya",
    goResponderQueue: "Antrean Peringatan Responder",
    goCaseTriage: "Kelola Kasus & Analisis Pola",
    goAdminLogs: "Verifikasi Responder & Log Audit",
    goSettings: "Pengaturan Bahasa & Aksesibilitas",
    statsTitle: "Ringkasan Keamanan Komunitas",
    protocolEyebrow: "Protokol operasional",
    protocolHeading: "Bagaimana perlindungan bekerja, langkah demi langkah.",
    statReports: "Laporan Teranonimkan",
    statResponders: "Responder Terverifikasi",
    statSos: "Sesi SOS Tercatat",
    statLiveDemo: "Data Demo / Langsung",
    triageHeading: "Belum yakin mulai dari mana? Pilih sesuai kondisi Anda",
    situations: [
      {
        title: "Bahaya fisik mendesak saat ini",
        action: "Buka SOS NOW",
        href: "/sos",
        badge: "Darurat Mendesak",
        desc: "Beri tahu responder terverifikasi terdekat atau hubungi 112 / 110.",
        tone: "red",
      },
      {
        title: "Merasa diikuti atau tidak aman",
        action: "Minta HELP ALERT",
        href: "/sos",
        badge: "Pendampingan",
        desc: "Minta pendampingan menuju lobi ramai atau pos keamanan.",
        tone: "amber",
      },
      {
        title: "Mengalami perundungan berulang",
        action: "Kirim Laporan Aman",
        href: "/report",
        badge: "Rahasia",
        desc: "Catat kejadian secara aman untuk ditinjau petugas berwenang.",
        tone: "teal",
      },
      {
        title: "Saksi atau pendamping butuh panduan",
        action: "Buka Pusat Bantuan",
        href: "/support",
        badge: "Panduan Praktis",
        desc: "Pelajari intervensi aman dan cara menjaga bukti faktual.",
        tone: "slate",
      },
    ],
    modelSteps: [
      {
        num: "1",
        title: "Respons Terverifikasi & Terbatas",
        desc: "Hanya responder yang disetujui admin di lingkup/radius yang menerima peringatan, dan pin peta tepat baru terbuka setelah diterima.",
      },
      {
        num: "2",
        title: "Triase Adil Non-Yudisial",
        desc: "Memisahkan konflik biasa dari pola perundungan berulang tanpa skor bersalah otomatis atau penghakiman publik.",
      },
      {
        num: "3",
        title: "Penghentian Lokasi Otomatis",
        desc: "Berbagi lokasi langsung berakhir saat Selesai, Dibatalkan, atau batas waktu 30 menit, lengkap dengan jejak audit.",
      },
    ],
    timelineTitle: "Aktivitas Pengamanan Platform",
    timelineSubtitle: "Kontrol akses berbasis peran aktif secara langsung",
    pillarsHeading: "Lima Pilar Perlindungan Terpadu",
    pillarsSubtitle:
      "Jelajahi modul pencegahan, pelaporan rahasia, dan respons terkoordinasi.",
    pillars: [
      {
        title: "SOS Darurat",
        href: "/sos",
        badge: "Darurat",
        description:
          "Dua tingkat peringatan (SOS NOW & HELP ALERT) dengan GPS, cadangan manual/luring, dan pengiriman hanya ke responder terverifikasi.",
      },
      {
        title: "Lapor Aman",
        href: "/report",
        badge: "Rahasia",
        description:
          "Alur pelaporan terpandu membedakan konflik vs perundungan, dengan unggahan bukti tervalidasi di luar folder publik.",
      },
      {
        title: "Pusat Bantuan",
        href: "/support",
        badge: "Panduan",
        description:
          "Langkah berbasis situasi serta akses panggilan langsung ke layanan darurat resmi (112 / 110 / SAPA 129).",
      },
      {
        title: "Edukasi Pencegahan",
        href: "/learn",
        badge: "5 Jalur Peran",
        description:
          "Skenario pengambilan keputusan singkat sesuai peran korban, saksi, orang tua, pendidik, dan responder.",
      },
      {
        title: "Triase & Wawasan",
        href: "/insights",
        badge: "Transparan",
        description:
          "Pengelolaan kasus terlingkup dan analisis pola berbasis aturan yang tidak pernah menuduh individu.",
      },
    ],
    privacyHeading: "Arsitektur Privasi Jujur & Tanpa Klaim Berlebihan",
    privacyBody:
      "GUARDIAN menegakkan otorisasi peran pada setiap rute API dan aliran SSE, menyimpan bukti di luar folder publik, memverifikasi responder secara institusional tanpa KTP, dan melabeli data demo secara terbuka.",
  },

  demo: {
    badge: "Evaluasi Interaktif & Pengganti Peran",
    title: "Uji Seluruh Peran Demo dalam Satu Klik",
    subtitle:
      "Setiap akun di bawah masuk menggunakan cookie sesi HttpOnly asli dan menegakkan RBAC penuh di backend. Kata sandi demo:",
    passwordLabel: "GuardianDemo2026!",
    flowTitle: "Alur Demonstrasi Disarankan",
    flowSteps:
      "Anggota mengajukan -> Admin memverifikasi kapabilitas -> Anggota kirim SOS -> Responder terverifikasi menerima",
    signingIn: "Sedang masuk...",
    activePill: "Aktif",
    loginFailed: "Gagal masuk akun demo.",
    accounts: [
      {
        email: "user@guardian.local",
        label: "Anggota GUARDIAN",
        badge: "Pemohon & Pelapor",
        note: "Kirim SOS NOW / HELP ALERT, buat laporan rahasia, ajukan kapabilitas responder",
        redirect: "/",
      },
      {
        email: "pending.responder@guardian.local",
        label: "Anggota Pendaftar",
        badge: "Menunggu Verifikasi",
        note: "Mengajukan sebagai responder: belum menerima peringatan atau koordinat hingga admin memverifikasi",
        redirect: "/responder",
      },
      {
        email: "responder@guardian.local",
        label: "Responder Terverifikasi",
        badge: "Siaga Terdekat",
        note: "Terima peringatan sekitar, lihat peta terlingkup, selesaikan sesi",
        redirect: "/responder",
      },
      {
        email: "handler@guardian.local",
        label: "Penangan Kasus",
        badge: "Triase & Pola",
        note: "Kelola antrean kasus, tambah catatan, tinjau Penganalisis Pola",
        redirect: "/cases",
      },
      {
        email: "admin@guardian.local",
        label: "Admin Institusi",
        badge: "Tata Kelola & Audit",
        note: "Setujui/tolak responder, periksa laporan penyalahgunaan & AuditLog",
        redirect: "/admin",
      },
      {
        email: "superadmin@guardian.local",
        label: "Super Admin",
        badge: "Lingkup Global",
        note: "Pengawasan lintas institusi dan jejak audit menyeluruh",
        redirect: "/admin",
      },
    ],
  },

  memberDashboard: {
    membershipLabel: "Keanggotaan",
    membershipValue: "Anggota GUARDIAN",
    membershipDesc:
      "Setiap akun adalah Anggota GUARDIAN dengan akses penuh ke SOS, pelaporan rahasia, dan dukungan. Status responder adalah kapabilitas opsional yang dapat ditambahkan kemudian.",
    responderLabel: "Kapabilitas Responder",
    notApplied: "Belum diajukan",
    notAppliedDesc:
      "Anda sudah menjadi anggota penuh. Jika ingin membantu anggota terdekat sebagai responder terverifikasi, ajukan di bawah dan setujui protokol etika serta keselamatan.",
    applyCta: "Ajukan sebagai Responder",
    pending: "Menunggu peninjauan",
    pendingDesc:
      "Pengajuan Anda menunggu peninjauan admin. Anda belum akan menerima peringatan SOS atau koordinat korban hingga disetujui.",
    viewApplication: "Lihat pengajuan",
    verified: "Terverifikasi",
    verifiedDesc:
      "Anda responder terverifikasi. Saat siaga, peringatan SOS terdekat dalam radius Anda dapat masuk. Anda tetap dapat mengirim SOS sendiri kapan saja.",
    available: "Siaga",
    offDuty: "Tidak siaga",
    openConsole: "Buka konsol responder",
    dutyHint:
      "Aktifkan siaga untuk mengatur apakah peringatan terdekat baru masuk ke Anda. Menolak permintaan tidak pernah dikenai sanksi.",
    rejected: "Tidak disetujui",
    rejectedDesc:
      "Pengajuan responder Anda tidak disetujui. Anda tetap Anggota GUARDIAN penuh dan dapat mengajukan ulang.",
    rejectedReason: "Catatan peninjau",
    suspended: "Dinonaktifkan",
    suspendedDesc:
      "Kapabilitas responder Anda dinonaktifkan. Anda tetap anggota; hubungi admin sebelum mengajukan ulang.",
    reapplyCta: "Tinjau & ajukan ulang",
    savedOn: "Anda kini siaga untuk peringatan terdekat.",
    savedOff: "Anda kini tidak siaga. Tidak ada peringatan baru yang dikirim.",
  },

  auth: {
    loginHeroBadge: "Akses Terlingkup & Teraudit",
    loginHeroTitle: "Selamat datang kembali di GUARDIAN",
    loginHeroBody:
      "Sesi Anda dilindungi oleh cookie HttpOnly yang divalidasi server, pencabutan sesi saat keluar, serta sinkronisasi preferensi bahasa.",
    loginBullets: [
      "Hanya Anda dan petugas berwenang yang dapat membaca laporan Anda.",
      "Lokasi SOS tidak pernah dibuka ke akun responder yang belum terverifikasi.",
      "Panduan dukungan dan nomor darurat (112 / 110 / SAPA 129) tetap terbuka kapan saja.",
    ],
    loginEmergencyFoot:
      "Untuk ancaman fisik mendesak, segera hubungi 112 atau 110.",
    loginFormTitle: "Masuk dengan akun Anda",
    loginFormSub: "Atau pilih salah satu akun peran demo di bawah.",
    emailLabel: "Alamat email",
    passwordLabel: "Kata sandi",
    signInBtn: "Masuk",
    signingInBtn: "Sedang masuk...",
    newToGuardian: "Belum punya akun GUARDIAN?",
    createLink: "Buat akun Anggota GUARDIAN",
    invalidCreds: "Email atau kata sandi tidak sesuai.",

    registerTitle: "Menjadi Anggota GUARDIAN",
    registerSub:
      "Satu keanggotaan untuk semua. Kapabilitas responder dapat ditambahkan kemudian setelah verifikasi.",
    memberNoticeTitle: "Satu keanggotaan. Semua alat perlindungan tersedia.",
    memberNoticeBody:
      "Setiap orang yang bergabung menjadi Anggota GUARDIAN. SOS, pelaporan rahasia, dan panduan dukungan tersedia segera—tanpa perlu peran responder.",
    memberCapabilities: [
      "Kirim SOS NOW atau HELP ALERT dengan batas berbagi lokasi 30 menit",
      "Kirim laporan insiden rahasia dengan pelacakan privat",
      "Akses panduan dukungan dan skenario pencegahan yang empatik",
      "Dapat mengajukan diri kemudian menjadi responder terverifikasi terdekat",
    ],
    memberPillSos: "SOS & Help Alert",
    memberPillReport: "Laporan rahasia",
    memberPillSupport: "Dukungan & pencegahan",
    responderCapabilityNote:
      "Status responder bersifat opsional. Setelah mendaftar, ajukan dari dasbor, setujui protokol etika dan keselamatan, lalu tunggu verifikasi admin. Anggota yang belum terverifikasi tidak pernah menerima koordinat korban.",
    step2Details: "Informasi Akun",
    fullNameLabel: "Nama Lengkap / Nama Tampilan",
    namePlaceholder: "Nadia Pratama",
    emailPlaceholder: "nadia@kampus.ac.id",
    passwordMinLabel: "Kata Sandi (minimal 8 karakter)",
    baseLat: "Lintang Dasar",
    baseLng: "Bujur Dasar",
    radiusKm: "Radius (km)",
    createAccountBtn: "Buat Akun",
    creatingAccountBtn: "Membuat akun...",
    alreadyRegistered: "Sudah memiliki akun?",
    signInHere: "Masuk di sini",
    regFailed: "Pendaftaran gagal.",
  },

  sos: {
    headerTitle: "Bantuan Mendesak & Peringatan Terverifikasi Terdekat",
    headerDesc:
      "GUARDIAN membantu menghubungi responder sebaya terverifikasi bila tersedia—tidak menjamin kedatangan seketika. Jika ada kekerasan aktif, jalan keluar terhalang, atau senjata, segera hubungi layanan darurat resmi terlebih dahulu.",
    signInTitle: "Masuk diperlukan untuk mengirim peringatan SOS terpantau",
    signInDesc:
      "Autentikasi mencegah peringatan palsu dan memberi Anda kendali penuh untuk menghentikan berbagi lokasi kapan saja. Hotline darurat di atas tetap dapat dihubungi tanpa masuk.",
    step1Label: "Langkah 1 · Lokasi & Opsi Cadangan",
    step1Title: "Pilih cara aman agar responder menemukan Anda",
    step1Desc:
      "Izin GPS membantu GUARDIAN memanggil responder terdekat. Jika GPS diblokir atau gagal, gunakan Patokan Lokasi Manual atau Mode Panduan Luring—jalur bantuan tidak pernah bergantung pada GPS saja.",
    btnUseGps: "Gunakan GPS Perangkat",
    btnCapturingGps: "Mengambil GPS...",
    btnManualLandmark: "Tolak / Patokan Manual",
    btnOfflineMode: "Mode Panduan Luring",
    btnResetDemo: "Pulihkan GPS Kampus Demo",
    landmarkLabel: "Keterangan Patokan / Gedung / Lantai",
    landmarkPlaceholder: "Contoh: Lobi Perpustakaan dekat Pintu Barat",
    toggleCoordsShow: "Tampilkan / ubah koordinat tepat (Lanjutan / Demo)",
    toggleCoordsHide: "Sembunyikan koordinat tepat",
    latLabel: "Lintang (opsional)",
    lngLabel: "Bujur (opsional)",
    modeReadyGps: "GPS Siap",
    modeManual: "PATOKAN_MANUAL",
    modeOffline: "PANDUAN_LURING",
    privacyCheckStrong: "Persetujuan privasi sebelum berbagi:",
    privacyCheckBody:
      "Lokasi/patokan saya hanya dibagikan ke responder terverifikasi di sekitar selama sesi aktif (otomatis berakhir dalam 30 menit atau seketika saat Dibatalkan / Diselesaikan) dan tidak menggantikan panggilan 112 / 110.",
    sseLabel: "Koneksi langsung SSE:",
    sseConnected: "Terhubung (Pembaruan Langsung Aktif)",
    sseConnecting: "Menghubungkan...",
    sseReconnecting: "Menyambungkan ulang...",
    step2Label: "Langkah 2 · Pilih Tingkat Darurat",
    step2Title: "Pilih tingkat kedaruratan",
    sosNowTitle: "SOS NOW",
    sosNowBadge: "BAHAYA MENDESAK",
    sosNowDesc:
      "Ancaman fisik langsung, terpojok, ancaman senjata, atau kekerasan aktif. Meneruskan ke maksimal 5 responder terverifikasi terdekat seketika.",
    helpAlertTitle: "HELP ALERT",
    helpAlertBadge: "BUTUH PENDAMPINGAN",
    helpAlertDesc:
      "Merasa diikuti, intimidasi verbal meningkat, atau membutuhkan pendampingan aman ke area publik berjaga.",
    rateLimitNote:
      "Perlindungan anti-spam: maksimal 5 pemicu SOS per 5 menit, 1 sesi aktif dalam satu waktu.",
    activeStages: [
      "1. Peringatan Dibuat",
      "2. Responder Dihubungi",
      "3. Bantuan Diterima",
      "4. Pendampingan / Aman",
    ],
    activeSosNow: "SOS NOW — Aktif",
    activeHelpAlert: "HELP ALERT — Aktif",
    statusPrefix: "Status:",
    modePrefix: "Mode:",
    locationPrefix: "Lokasi:",
    notProvided: "Tidak dicantumkan",
    dispatchedTo: "Diteruskan ke",
    verifiedRespondersWord: "responder terverifikasi",
    acceptedBanner:
      "Diterima oleh Responder Terverifikasi: {name} — tetaplah berada di ruang publik yang terang dan ramai.",
    unansweredBanner:
      "Belum ada responder terverifikasi dalam radius untuk lokasi tersebut. Menuju lobi berjaga atau pos keamanan, hubungi 112 / 110, atau tekan Eskalasi.",
    btnResolve: "Tandai Aman (Hentikan Berbagi)",
    btnEscalate: "Eskalasi",
    btnCancel: "Batalkan Peringatan",
    btnAbuse: "Laporkan Penyalahgunaan",
    abuseFormTitle: "Laporkan Pelanggaran Responder atau Penyalahgunaan",
    abusePlaceholder: "Jelaskan kejadian atau kekhawatiran keselamatan...",
    abuseSubmit: "Kirim Laporan Penyalahgunaan",
    historyTitle: "Riwayat SOS Terakhir Anda",
    historyEmpty:
      "Belum ada peringatan SOS pada akun ini. Sesi terdahulu akan tampil beserta status akhir dan bukti penghentian berbagi lokasi.",
    sharingActive: "Aktif",
    sharingEnded: "Dihentikan (Ditutup)",
    responderPrefix: "Responder:",
    errDisclosure:
      "Harap setujui pemberitahuan privasi sebelum mengirim peringatan darurat.",
    errGpsTimeout:
      "Waktu tunggu GPS habis atau masih menunggu izin. Masukkan patokan manual, gunakan Pulihkan GPS Kampus Demo, atau hubungi 112/110.",
    errGpsDenied:
      "Izin GPS ditolak atau tidak tersedia. Dialihkan ke mode Patokan Lokasi Manual.",
    errGpsUnavailable:
      "Geolokasi peramban tidak tersedia. Dialihkan ke mode Patokan Lokasi Manual.",
    errAbuseLength:
      "Harap jelaskan laporan penyalahgunaan minimal 5 karakter.",
    msgGpsCaptured:
      "GPS langsung tercatat ({lat}, {lng}, ±{acc}m). Catatan: pencocokan responder hanya dalam radius koordinat ini.",
    msgDemoRestored: "Koordinat kampus demo dipulihkan (-6.2, 106.8167).",
    msgDispatched:
      "{type} diteruskan ke {count} responder terverifikasi terdekat.",
    msgEnded:
      "Sesi aman ditandai {status} pukul {time}. Berbagi lokasi langsung segera dihentikan dan koordinat dicabut dari responder.",
    msgUpdated: "Status sesi diperbarui menjadi {status}.",
    msgAbuseLogged:
      "Laporan kekhawatiran keselamatan dicatat untuk tinjauan Admin.",
    errNetFallback:
      "Gangguan jaringan menuju server GUARDIAN. Segera hubungi layanan darurat 112 / 110.",
  },

  responder: {
    protectedTitle: "Konsol Responder Terproteksi",
    protectedDesc:
      "Masuk dengan akun Anggota GUARDIAN untuk mengajukan kapabilitas responder atau mengatur status siaga Anda.",
    title: "Ruang Kerja Responder Komunitas",
    subtitle:
      "Koordinasi keselamatan sebaya terverifikasi berdasarkan lokasi dan radius jangkauan Anda.",
    notAppliedBadge: "Kapabilitas responder belum aktif",
    applyTitle: "Ajukan kapabilitas responder",
    applyDesc:
      "Status responder bersifat opsional. Setujui protokol etika dan keselamatan untuk mengirim pengajuan. Admin meninjau setiap pengajuan sebelum peringatan terdekat dikirim kepada Anda.",
    ethicsLabel:
      "Saya berkomitmen pada pendampingan sebaya berbasis persetujuan dan tanpa konfrontasi, serta tidak akan mengejar, menahan, atau mengekspos siapa pun secara publik.",
    safetyLabel:
      "Saya akan mengikuti protokol keselamatan: bergerak ke ruang publik terang, berkoordinasi dengan keamanan resmi, dan menghubungi 112 / 110 bila ada senjata atau kekerasan aktif.",
    applyBtn: "Kirim pengajuan responder",
    applyingBtn: "Mengirim pengajuan...",
    msgApplied:
      "Pengajuan terkirim. Anda belum akan menerima peringatan atau koordinat hingga admin memverifikasi Anda.",
    errConsentRequired:
      "Harap setujui protokol etika dan keselamatan sebelum mengajukan.",
    pendingTitle: "Pengajuan menunggu peninjauan admin",
    pendingDesc:
      "Persetujuan etika dan keselamatan Anda telah tercatat. Anda belum akan menerima peringatan SOS atau koordinat korban hingga verifikasi selesai.",
    rejectedTitle: "Pengajuan responder tidak disetujui",
    rejectedDesc:
      "Admin tidak menyetujui pengajuan Anda. Anda tetap Anggota GUARDIAN penuh dan dapat mengajukan ulang.",
    suspendedTitle: "Kapabilitas responder dinonaktifkan",
    reapplyDesc:
      "Anda dapat meninjau protokol dan mengirim pengajuan baru di bawah.",
    reapplyBtn: "Ajukan ulang kapabilitas responder",
    dutyAvailable: "Status Tugas: Siaga",
    dutyOff: "Status Tugas: Nonaktif",
    streamLive: "Aliran Langsung Aktif",
    streamReconnecting: "Menyambungkan Ulang",
    verifPrefix: "Verifikasi:",
    safetyRules: [
      {
        title: "1. Jangan Menghadapi Secara Fisik:",
        body: "Jangan mengejar atau menahan terduga pelaku.",
      },
      {
        title: "2. Area Publik Terang:",
        body: "Arahkan pemohon ke lobi berjaga atau pos keamanan.",
      },
      {
        title: "3. Eskalasi Ancaman:",
        body: "Segera hubungi 112 / 110 jika ada senjata atau penyerangan.",
      },
    ],
    restrictedTitle: "Kapabilitas Responder Diperlukan (HTTP 403)",
    adminNotePrefix: "Catatan Admin:",
    settingsTitle: "Ketersediaan & Zona Cakupan",
    availableToggleLabel: "Siap menerima peringatan SOS",
    skillsNoteLabel: "Catatan Pelatihan / Jadwal Tugas",
    savePrefsBtn: "Simpan Pengaturan",
    queueTitle: "Peringatan Terdekat Berbasis Lokasi",
    emptyTitle: "Belum ada peringatan aktif di antrean",
    emptyVerifiedDesc:
      "Saat anggota komunitas mengirim SOS NOW atau HELP ALERT di dalam radius jangkauan Anda, peringatan muncul di sini otomatis.",
    emptyPendingDesc:
      "Setelah admin memverifikasi kapabilitas responder Anda, peringatan dalam radius akan tampil di sini.",
    callerPrefix: "Pemohon:",
    landmarkPrefix: "Patokan:",
    gpsOnly: "Hanya GPS",
    modePrefix: "Mode:",
    sessionPrefix: "Sesi:",
    dispatchPrefix: "Pengiriman:",
    preAcceptPrivacy:
      "Penjaga privasi: koordinat peta tepat dan nama pemohon baru terbuka setelah Anda menerima tanggung jawab pendampingan.",
    btnAccept: "Terima & Lihat Lokasi",
    btnDecline: "Tolak",
    btnUnable: "Berhalangan",
    btnStartAssisting: "Mulai Mendampingi",
    btnMarkSafe: "Tandai Aman / Selesai",
    btnAbuse: "Penyalahgunaan",
    abuseTitle: "Laporkan Peringatan SOS Palsu / Menyalahgunakan",
    abusePlaceholder:
      "Jelaskan alasan peringatan ini terindikasi palsu atau berbahaya...",
    abuseSubmit: "Kirim Laporan Penyalahgunaan",
    msgSavedOnDuty: "Pengaturan tugas disimpan (Siaga Aktif).",
    msgSavedOffDuty: "Pengaturan tugas disimpan (Dijeda / Nonaktif).",
    msgResponded: "Tanggapan dicatat: {decision}.",
    msgTransitioned: "Status SOS diperbarui menjadi {status}.",
    msgAbuseSaved: "Laporan penyalahgunaan dicatat untuk tinjauan Admin.",
    errAbuseMin: "Harap isi alasan laporan minimal 5 karakter.",
  },

  report: {
    signInTitle: "Pelaporan Rahasia Memerlukan Masuk Akun",
    signInDesc:
      "Masuk memungkinkan mode kerahasiaan identitas minimal, kode pelacakan tindak lanjut, dan isolasi ketat agar pengguna lain tidak dapat melihat laporan Anda.",
    badge: "Pelaporan Insiden Aman Terstruktur",
    title: "Laporkan perundungan, pelecehan, atau masalah keselamatan",
    subtitleBeforeLink: "Menghadapi ancaman fisik langsung saat ini? Gunakan ",
    subtitleLink: "SOS Darurat",
    subtitleAfterLink:
      " atau hubungi 112 / 110 tanpa menunggu peninjauan kasus.",
    conflictTitle: "Konflik Interpersonal Biasa",
    conflictDesc:
      "Ketidaksepakatan timbal balik dengan posisi setara tanpa penghinaan terarah berulang, paksaan, atau ancaman.",
    bullyingTitle: "Perundungan Berulang / Pelecehan",
    bullyingDesc:
      "Tindakan menyakiti berulang, intimidasi, pengucilan terstruktur, ketimpangan kuasa—atau satu kejadian ancaman berat maupun pelecehan seksual.",
    formTitle: "Laporan Insiden Baru",
    stepPills: [
      "01 Konteks",
      "02 Bukti",
      "03 Privasi",
      "04 Tinjau & Kirim",
    ],
    sec1Title: "01 · Konteks Kejadian",
    categoryLabel: "Kategori Insiden",
    classificationLabel: "Klasifikasi Situasi",
    descLabel: "Apa yang terjadi? (Uraian faktual, min 15 karakter)",
    descPlaceholder:
      "Jelaskan kronologi utama, tanggal, frekuensi, dan saksi jika ada...",
    ongoingLabel: "Pola masih berlangsung / berulang",
    urgentLabel: "Membutuhkan penjangkauan petugas segera",
    sec2Title: "02 · Waktu, Lokasi & Bukti Opsional",
    areaClusterLabel: "Klaster Area",
    approxTimeLabel: "Perkiraan Waktu",
    approxTimePlaceholder: "Selasa sekitar 17.30",
    locationLabel: "Lokasi / Kanal Spesifik",
    locationPlaceholder: "Koridor Timur Gedung C",
    evidenceFileLabel: "Unggah Bukti (PNG/JPEG/WEBP/PDF, maks 2 MB)",
    chooseFile: "Pilih berkas bukti...",
    evidenceNoteLabel: "Catatan Konteks Bukti",
    evidenceNotePlaceholder: "Contoh: Tangkapan layar grup kelas",
    sec3Title: "03 · Kerahasiaan & Pemberitahuan Privasi",
    confIdentifiedTitle: "Terbuka (identitas terlihat oleh petugas kasus berwenang)",
    confIdentifiedDesc:
      "Petugas berwenang dapat menghubungi Anda langsung untuk tindak lanjut.",
    confMinimalTitle: "Rahasia (identitas diminimalkan di antrean kasus)",
    confMinimalDesc:
      "Menyembunyikan nama dan email Anda pada tampilan antrean kasus sambil menjaga kepemilikan pelacakan.",
    anonymousTitle: "Anonim",
    anonymousDesc:
      "Identitas akun tidak dilampirkan. Metadata jaringan mungkin tetap diproses untuk mencegah penyalahgunaan. Anda tidak dapat menerima tindak lanjut atau melihat laporan di Laporan Saya; simpan referensi yang ditampilkan setelah pengiriman.",
    anonymousNoFollowUp:
      "Laporan anonim ini tidak terhubung ke akun. GUARDIAN tidak dapat memberikan pembaruan status privat atau memulihkannya jika referensi hilang.",
    guestReportNotice:
      "Anda dapat mengirim laporan anonim tanpa masuk. Laporan anonim tidak dapat menerima tindak lanjut privat; masuk untuk memilih opsi identitas lain.",
    successAnonymous:
      "Laporan ini tidak terhubung ke akun Anda. Simpan referensi; referensi tidak dapat digunakan untuk masuk atau mengambil isi laporan.",
    disclosureStrong: "Pemberitahuan Kerahasiaan:",
    disclosureBody:
      "Hanya Penangan Kasus dan Admin institusi terkait yang dapat meninjau laporan ini. GUARDIAN tidak menjamin anonimitas mutlak bila diwajibkan pelaporan hukum atau keselamatan darurat.",
    reviewTitle: "Tinjau Sebelum Mengirim",
    reviewSub:
      "Pastikan kategori, waktu/lokasi, mode privasi, dan lampiran bukti sudah tepat.",
    reviewEditBtn: "Ubah Isian",
    reviewBtn: "Tinjau Laporan",
    submitBtn: "Kirim Laporan Rahasia",
    successPrefix: "Laporan berhasil dikirim. Kode pelacakan:",
    myReportsTitle: "Laporan yang Saya Kirim",
    privateBadge: "Privat khusus akun Anda",
    emptyReportsTitle: "Belum ada laporan terkirim",
    emptyReportsDesc:
      "Laporan yang Anda kirim menampilkan kode pelacakan, status kasus, dan pembaruan non-internal di sini.",
    downloadEvidence: "Unduh Bukti",
    followUpTitle: "Pembaruan Tindak Lanjut",
  },

  support: {
    badge: "Pusat Dukungan Praktis & De-Eskalasi",
    title: "Panduan tenang sesuai situasi saat Anda butuh langkah jelas",
    subtitle:
      "Langkah praktis bagi penyintas, saksi, dan pendamping untuk menjaga keselamatan fisik serta merapikan catatan faktual.",
    ctaSos: "SOS Mendesak",
    ctaReport: "Buat Laporan Aman",
    scopeTitle: "Batasan Penting Layanan:",
    scopeBody:
      "Panduan GUARDIAN menyediakan struktur keselamatan praktis dan tidak menggantikan penanganan medis, konseling psikologis berlisensi, bantuan hukum, atau respons kepolisian. Jika ada bahaya mendesak, segera hubungi layanan darurat resmi.",
    filterAll: "Semua Situasi",
    filterImmediate: "Ancaman Mendesak & Eskalasi",
    filterGuidance: "Perundungan Berulang, Siber & Saksi",
    filterPrep: "Persiapan Bukti",
    hotlinesTitle: "Layanan Darurat & Dukungan Resmi (Ketuk untuk Panggil)",
    doThis: "Lakukan dengan Aman",
    avoidThis: "Yang Sebaiknya Dihindari",
    urgencyLabels: {
      IMMEDIATE: "MENDESAK",
      GUIDANCE: "PANDUAN",
      PREP: "PERSIAPAN",
    },
    contacts: [
      {
        label: "Layanan Darurat Nasional",
        number: "112",
        note: "Bahaya fisik mendesak atau kondisi mengancam jiwa",
      },
      {
        label: "Darurat Kepolisian",
        number: "110",
        note: "Penyerangan aktif, penguntitan, atau ancaman kekerasan",
      },
      {
        label: "SAPA 129 (KemenPPPA)",
        number: "129 / WA 08111-129-129",
        note: "Layanan dukungan kekerasan & perundungan perempuan/anak",
      },
      {
        label: "Ambulans / Medis",
        number: "118 / 119",
        note: "Cedera fisik yang memerlukan penanganan medis",
      },
    ],
    guides: [
      {
        id: "physical",
        title: "Saat Mengalami Perundungan Fisik atau Ancaman Langsung",
        subtitle:
          "Utamakan keselamatan tubuh di atas perdebatan maupun pengumpulan bukti.",
        urgency: "IMMEDIATE",
        steps: [
          "Segera menuju tempat terang dan ramai—seperti pos satpam, lobi utama, kantor layanan kampus, atau toko yang buka.",
          "Gunakan GUARDIAN SOS NOW jika responder komunitas terverifikasi atau petugas keamanan terdekat dapat dijangkau.",
          "Hubungi langsung layanan darurat (112 / 110) atau keamanan setempat bila ada yang menghalangi jalan keluar.",
          "Dapatkan pertolongan medis terlebih dahulu jika terluka dan minta pencatatan faktual dari tenaga kesehatan.",
        ],
        avoid: [
          "Jangan membalas secara fisik kecuali sebatas membela diri untuk melepaskan diri menuju tempat aman.",
          "Jangan bertahan sendirian untuk berdebat saat situasi belum aman.",
        ],
      },
      {
        id: "verbal-psych",
        title: "Menghadapi Perundungan Verbal, Psikologis, atau Pengucilan",
        subtitle:
          "Ejekan berulang, perendahan martabat, dan pengucilan melemahkan mental—catat polanya dengan aman.",
        urgency: "GUIDANCE",
        steps: [
          "Menjauh dengan tenang bila situasi memungkinkan; respons singkat dan netral mencegah eskalasi.",
          "Simpan catatan pribadi bertanggal mengenai kejadian, saksi, dan dampaknya pada studi atau keselamatan Anda.",
          "Hubungi penasihat akademik, konselor, mentor, atau keluarga tepercaya lebih awal agar tidak menanggung sendiri.",
          "Kirim laporan rahasia GUARDIAN bila Anda ingin petugas berwenang meninjau pola yang berulang.",
        ],
        avoid: [
          "Jangan menyalahkan diri sendiri atas intimidasi berulang yang dilakukan pihak lain.",
          "Jangan membalas dengan tuduhan publik di media sosial yang dapat memperbesar risiko konflik.",
        ],
      },
      {
        id: "cyber",
        title: "Mengalami Perundungan Siber atau Pelecehan Daring",
        subtitle:
          "Batasi paparan digital secepatnya sambil mengamankan catatan faktual.",
        urgency: "GUIDANCE",
        steps: [
          "Ambil tangkapan layar utuh yang memperlihatkan nama pengguna, tanggal, dan konteks sebelum memblokir akun.",
          "Perketat pengaturan privasi pada aplikasi pesan, media sosial, dan folder tugas bersama.",
          "Aktifkan autentikasi dua faktor jika ada upaya peretasan atau peniruan akun.",
          "Laporkan ancaman berat, penyebaran konten tanpa izin, atau penguntitan ke moderator platform, petugas institusi, serta SAPA 129 / polisi.",
        ],
        avoid: [
          "Jangan terus membalas pesan provokatif atau membagikan alamat pribadi secara terbuka.",
          "Jangan meninggalkan bukti tangkapan layar di komputer umum tanpa keluar akun.",
        ],
      },
      {
        id: "bystander",
        title: "Cara Aman Saksi Membantu Korban",
        subtitle:
          "Intervensi aktif berisiko rendah mampu memutus intimidasi tanpa membahayakan saksi.",
        urgency: "GUIDANCE",
        steps: [
          "Alihkan perhatian secara tenang: sapa korban dengan pertanyaan wajar atau ajak menjauh bersama Anda.",
          "Tanyakan kabar korban secara pribadi setelah kejadian: nyatakan bahwa perlakuan itu tidak dapat dibenarkan dan tawarkan menemani mencari bantuan.",
          "Beri tahu petugas keamanan, pendidik, atau pengelola institusi bila situasi kelompok mulai mengancam.",
        ],
        avoid: [
          "Jangan merekam lalu menyebarkan video perundungan—penyebaran memperparah luka korban.",
          "Jangan menyerang atau mengejar terduga pelaku secara fisik.",
        ],
      },
      {
        id: "evidence",
        title: "Menjaga Catatan & Bukti dengan Hati-Hati",
        subtitle:
          "Catatan kronologis dan faktual membantu peninjau kasus memahami kejadian secara adil.",
        urgency: "PREP",
        steps: [
          "Catat tanggal, perkiraan waktu, lokasi, kutipan langsung, serta calon saksi selagi ingatan masih segar.",
          "Simpan berkas digital asli (tangkapan layar, email, ekspor percakapan) tanpa penyuntingan.",
          "Hindari mencantumkan nomor pribadi pihak ketiga yang tidak berkaitan langsung.",
        ],
        avoid: [
          "Jangan merekam secara tersembunyi di area terlarang apabila berisiko pada keselamatan Anda.",
        ],
      },
      {
        id: "trusted-emergency",
        title: "Orang Tepercaya & Eskalasi Darurat",
        subtitle:
          "Pahami batas dukungan institusional dan kapan respons darurat resmi harus diutamakan.",
        urgency: "IMMEDIATE",
        steps: [
          "Hubungi orang tua, wali, penasihat, atau teman tepercaya begitu merasa tertekan atau tidak aman.",
          "Hubungi otoritas darurat (112 / 110 / 118 / SAPA 129) seketika bila terdapat senjata, kekerasan fisik, atau ancaman nyata.",
          "Gunakan pelaporan rahasia GUARDIAN untuk tindak lanjut terstruktur, bukan pengganti panggilan darurat.",
        ],
        avoid: [
          "Jangan menunggu pembaruan status laporan daring jika ada bahaya langsung di depan mata.",
        ],
      },
    ],
  },

  learn: {
    badge: "Edukasi Pencegahan & Skenario (5 Jalur Peran)",
    title: "Latih respons aman dan ketegasan tanpa eskalasi",
    subtitle:
      "Skenario singkat berbasis peran komunitas agar setiap orang tahu cara mencegah bahaya secara aman.",
    completedLabel: "Selesai",
    guestNotice:
      "Umpan balik tampil secara lokal. Masuk akun untuk menyimpan progres latihan Anda secara permanen.",
    savedNotice: "Penyelesaian skenario tersimpan pada profil belajar Anda.",
    signInLink: "Masuk",
    answeredBadge: "Terjawab",
    recommendedPrefix: "Praktik Disarankan:",
    alternativePrefix: "Catatan Alternatif Lebih Aman:",
    pathCompletedSuffix: "selesai",
    paths: [
      {
        slug: "experiencing",
        title: "Menjaga Keselamatan & Mencari Dukungan",
        audience: "Pihak yang Mengalami",
        summary:
          "Membedakan gesekan biasa dari pola berulang, menjaga privasi, dan melakukan eskalasi aman.",
        scenarios: [
          {
            id: "exp-1",
            title: "Pengucilan & Ejekan Berulang di Kelompok Belajar",
            situation:
              "Selama tiga minggu berturut-turut, dua senior mengejek penampilan Anda di grup chat dan diam-diam menghapus bagian kerja Anda sebelum dikumpulkan.",
            options: [
              {
                id: "a",
                label:
                  "Simpan tangkapan layar bertanggal secara pribadi, bedakan pola berulang ini dari konflik sesaat, dan konsultasikan ke dosen wali atau kirim laporan rahasia.",
                isRecommended: true,
                feedback:
                  "Pilihan tepat. Intimidasi berulang disertai ketimpangan kuasa masuk kriteria perundungan—menyimpan bukti bertanggal melindungi posisi Anda tanpa konfrontasi terbuka.",
              },
              {
                id: "b",
                label:
                  "Unggah tangkapan layar sambil menyebut nama pelaku di media sosial kampus.",
                isRecommended: false,
                feedback:
                  "Menyebut nama secara terbuka sebelum pemeriksaan fakta meningkatkan risiko pembalasan dan masalah hukum tanpa menjamin penyelesaian.",
              },
            ],
          },
          {
            id: "exp-2",
            title: "Merasa Terpojok Sepulang Praktikum Malam",
            situation:
              "Dua orang yang sebelumnya mengancam Anda menunggu di jalur parkir sepi setelah jam laboratorium.",
            options: [
              {
                id: "a",
                label:
                  "Tetap di dalam lobi gedung yang berjaga, aktifkan HELP ALERT / SOS NOW bila perlu, dan hubungi satpam kampus atau 110/112.",
                isRecommended: true,
                feedback:
                  "Benar. Keselamatan fisik selalu nomor satu: bertahan di tempat berjaga dan hubungi keamanan resmi bersamaan dengan bantuan komunitas.",
              },
              {
                id: "b",
                label:
                  "Berjalan sendirian menuju area gelap untuk membuktikan tidak takut.",
                isRecommended: false,
                feedback:
                  "Memasuki area terisolasi meningkatkan bahaya fisik secara langsung. Tetap di ruang ramai menjaga keselamatan Anda.",
              },
            ],
          },
        ],
      },
      {
        slug: "witnesses",
        title: "Intervensi Saksi yang Aman",
        audience: "Saksi & Rekan Sebaya",
        summary:
          "Gunakan langkah de-eskalasi berisiko rendah (Alihkan, Dampingi, Catat, Eskalasi).",
        scenarios: [
          {
            id: "wit-1",
            title: "Intimidasi di Lorong Antar Jam Kuliah",
            situation:
              "Anda melihat seorang mahasiswa disudutkan secara verbal di dekat loker oleh tiga rekan sementara orang sekitar memilih diam.",
            options: [
              {
                id: "a",
                label:
                  "Dekati dengan tenang memakai pengalihan wajar ('Permisi, dosen memanggil kamu ke ruang 204'), temani menjauh dengan aman, lalu beri tahu staf terdekat.",
                isRecommended: true,
                feedback:
                  "De-eskalasi yang sangat efektif! Memberi jalan keluar tanpa berteriak memutus intimidasi dengan aman.",
              },
              {
                id: "b",
                label:
                  "Berteriak mengancam kelompok tersebut atau merekam untuk diunggah ke media sosial.",
                isRecommended: false,
                feedback:
                  "Berteriak memicu eskalasi fisik dan merekam untuk media sosial memperluas dampak bagi korban.",
              },
            ],
          },
        ],
      },
      {
        slug: "parents",
        title: "Mendampingi dengan Tenang & Kepercayaan",
        audience: "Orang Tua & Pendamping",
        summary:
          "Kenali tanda awal dan bekerja sama tanpa menyalahkan korban atau bertindak terburu-buru.",
        scenarios: [
          {
            id: "par-1",
            title: "Menarik Diri Mendadak & Takut Masuk Kelas",
            situation:
              "Seorang pelajar mendadak menghindari kegiatan kelompok, sulit tidur, dan menolak membuka aplikasi pesan tanpa menjelaskan alasannya.",
            options: [
              {
                id: "a",
                label:
                  "Dengarkan dengan tenang tanpa menghakimi ('Saya di pihakmu, ceritakan perlahan'), pastikan keselamatannya, lalu rencanakan langkah bersama konselor.",
                isRecommended: true,
                feedback:
                  "Pendengaran yang suportif mengurangi rasa malu sehingga penyintas bersedia berbagi informasi penting untuk keselamatannya.",
              },
              {
                id: "b",
                label:
                  "Menyita ponsel seketika dan menyuruhnya bersikap lebih keras.",
                isRecommended: false,
                feedback:
                  "Menghapus akses komunikasi atau meremehkan tekanan sering membuat korban menyembunyikan perundungan yang kian parah.",
              },
            ],
          },
        ],
      },
      {
        slug: "educators",
        title: "Triase Adil & Proses Non-Yudisial",
        audience: "Pendidik & Staf Institusi",
        summary:
          "Pisahkan konflik biasa dari perundungan berulang, jaga kerahasiaan, dan lindungi keadilan bagi semua pihak.",
        scenarios: [
          {
            id: "edu-1",
            title: "Laporan Menyebut Nama Pengurus Mahasiswa",
            situation:
              "Sebuah laporan rahasia menyebut adanya intimidasi psikologis berulang oleh seorang pengurus organisasi yang populer.",
            options: [
              {
                id: "a",
                label:
                  "Catat laporan secara netral tanpa menghakimi di awal, tugaskan Penangan Kasus terlingkup, nilai langkah keselamatan segera, dan catat tiap tindakan.",
                isRecommended: true,
                feedback:
                  "Proses yang adil melindungi keselamatan pelapor sekaligus hak peninjauan objektif sebelum kesimpulan diambil.",
              },
              {
                id: "b",
                label:
                  "Mengumumkan tuduhan tersebut ke forum angkatan sebagai peringatan.",
                isRecommended: false,
                feedback:
                  "Membuka tuduhan yang belum terverifikasi melanggar kerahasiaan, berisiko pencemaran nama, dan merusak keadilan pemeriksaan.",
              },
            ],
          },
        ],
      },
      {
        slug: "community",
        title: "Kewargaan Digital & Respons Terverifikasi",
        audience: "Anggota Komunitas Umum",
        summary:
          "Jaga ruang digital tetap beradab dan pahami batas tugas responder.",
        scenarios: [
          {
            id: "com-1",
            title: "Menerima HELP ALERT Terdekat sebagai Responder Terverifikasi",
            situation:
              "Anda menerima HELP ALERT terverifikasi berjarak 400m dekat pintu perpustakaan saat pengguna merasa diikuti.",
            options: [
              {
                id: "a",
                label:
                  "Terima bila aman, koordinasikan petugas keamanan untuk bertemu di lobi ramai, dan dampingi pemohon ke area aman tanpa konfrontasi.",
                isRecommended: true,
                feedback:
                  "Sesuai protokol responder GUARDIAN: jangan mengejar pelaku; fokus pada pendampingan aman dan koordinasi petugas resmi.",
              },
              {
                id: "b",
                label:
                  "Berlari ke lokasi dengan niat menangkap siapa pun yang tampak mencurigakan.",
                isRecommended: false,
                feedback:
                  "Tindakan main hakim sendiri melanggar aturan keselamatan dan membahayakan Anda maupun pemohon.",
              },
            ],
          },
        ],
      },
    ],
  },

  cases: {
    protectedTitle: "Manajemen Kasus Staf Terproteksi",
    protectedDesc:
      "Masuk sebagai Penangan Kasus, Admin Institusi, atau Super Admin.",
    title: "Manajemen Kasus Terlingkup & Triase Pola",
    subtitle:
      "Tinjau laporan rahasia sesuai lingkup wewenang Anda, bedakan konflik interpersonal dari perundungan berulang, dan catat setiap tindak lanjut.",
    urgentFlags: "Tanda Mendesak",
    newIntake: "Laporan Baru",
    allStatuses: "Semua Status",
    noMatch: "Tidak ada kasus yang sesuai dengan filter status.",
    syntheticBadge: "Demo Sintetis",
    urgentBadge: "MENDESAK",
    reporterPrefix: "Pelapor:",
    anonymousReporter: "Pelapor anonim",
    handlerPrefix: "Petugas:",
    unassigned: "Belum ditugaskan",
    downloadEvidence: "Unduh Bukti",
    updateFormTitle: "Perbarui Kasus & Catat Audit",
    statusLabel: "Status",
    classificationLabel: "Klasifikasi",
    assignLabel: "Tugaskan Petugas",
    noteVisibilityLabel: "Visibilitas Catatan",
    noteContentLabel: "Catatan Tindakan (wajib, min 3 karakter)",
    notePlaceholder:
      "Menjadwalkan pertemuan rahasia dan pendampingan keselamatan...",
    saveUpdateBtn: "Simpan Pembaruan Kasus",
    historyTitle: "Riwayat Kasus",
    selectCasePrompt: "Pilih kasus dari daftar untuk meninjau atau memperbarui.",
    updatedFeedbackPrefix: "Kasus diperbarui & audit tercatat:",
    analyzerTitle: "Penganalisis Pola Perundungan Transparan",
    analyzerCasesSuffix: "Kasus Terlingkup",
    trendPrefix: "Tren 7 hari:",
    recurringCategories: "Kategori Berulang",
    areaClusters: "Klaster Area",
    similarityClusters: "Klaster Kemiripan Kata Kunci",
    noClusters: "Belum terdeteksi klaster kemiripan multi-laporan.",
    reportsUnit: "laporan",
    keywordsPrefix: "Kata kunci:",
    analyzerDisclaimer:
      "Analisis berbasis aturan hanya dari laporan yang masuk. Pola menyoroti lingkungan atau kategori berulang untuk tinjauan pencegahan—tidak membuktikan pelanggaran, tidak menetapkan kesalahan, dan tidak membuat peringkat pelaku.",
  },

  admin: {
    protectedTitle: "Konsol Admin Terproteksi",
    protectedDesc:
      "Masuk menggunakan kredensial Admin Institusi atau Super Admin.",
    title: "Tata Kelola Institusi, Verifikasi Responder & Jejak Audit",
    subtitle:
      "Verifikasi institusional simulasi menilai kesiapan responder tanpa mengumpulkan NIK, KTP, atau paspor. Setiap pemeriksaan izin dan perubahan status dicatat di bawah.",
    kpiPending: "Menunggu Verifikasi",
    kpiVerified: "Responder Terverifikasi",
    kpiAbuse: "Laporan Penyalahgunaan SOS",
    kpiAudit: "Peristiwa Audit Tercatat",
    queueTitle: "Antrean Verifikasi Responder Komunitas",
    queueEmpty:
      "Belum ada pengajuan responder yang menunggu. Pengajuan baru akan muncul di sini untuk ditinjau institusi.",
    rolePrefix: "Peran:",
    scopePrefix: "Lingkup:",
    radiusPrefix: "Radius:",
    notePrefix: "Catatan:",
    reasonPrefix: "Alasan:",
    btnApprove: "Setujui",
    btnReject: "Tolak",
    btnSuspend: "Nonaktifkan",
    reasonPlaceholderPrefix: "Alasan untuk",
    btnConfirm: "Konfirmasi",
    abuseTitle: "Laporan Penyalahgunaan / Keamanan SOS",
    targetPrefix: "Sasaran:",
    reporterPrefix: "Pelapor:",
    auditTitle: "Log Audit Keamanan & Akses",
    auditEmpty:
      "Belum ada peristiwa audit yang cocok dengan filter ini. Pemeriksaan akses dan keputusan responder akan dicatat di sini.",
    thTime: "Waktu",
    thActor: "Aktor",
    thAction: "Aksi",
    thResource: "Sumber Daya",
    thOutcome: "Hasil",
    systemActor: "Sistem",
    updatedFeedback: "Status responder diperbarui dan dicatat dalam audit.",
  },

  insights: {
    badge: "Wawasan Komunitas Teranonimkan",
    title: "Tren Keselamatan Komunitas Teragregasi",
    subtitle:
      "Hitungan agregat murni menurut kategori, klaster area umum, dan rentang waktu—tanpa identitas, uraian kasus, maupun koordinat GPS.",
    disclosureTitle: "Keterbukaan Data Demonstrasi:",
    disclosureBody:
      "Grafik tren hanya menggunakan laporan langsung; catatan demo sintetis yang diberi penanda dikecualikan. Laporan belum diverifikasi secara independen dan tidak menunjukkan prevalensi insiden.",
    currentlyShowing: "Saat ini menampilkan",
    syntheticWord: "catatan demo sintetis",
    andWord: "dan",
    liveWord: "laporan terkirim langsung.",
    kpiTotal: "Total Laporan Teranonimkan",
    kpiSyntheticLive: "Demo Sintetis / Langsung",
    kpiResponders: "Responder Komunitas Terverifikasi",
    kpiSos: "Sesi SOS Tercatat",
    filterCategoryLabel: "Sorot Kategori",
    allCategories: "Semua Kategori",
    chartCategories: "Laporan per Kategori",
    chartTime: "Distribusi Waktu Kejadian",
    chartAreas: "Klaster Area Berulang",
    chartCaseStatus: "Status Peninjauan Kasus",
    reportsUnit: "laporan",
    restricted: "Terbatas",
    publicThresholdNotice:
      "Total terperinci dan sinyal tren hanya tersedia bagi staf berwenang. Grafik publik menyembunyikan kelompok dengan kurang dari lima laporan.",
    trendTitle: "Sinyal tinjauan peringatan dini",
    thresholdLabel: "Tandai kenaikan sebesar atau lebih dari",
    trendFlag:
      "Volume laporan meningkat melewati ambang tinjauan ini. Ini merupakan pemicu tinjauan manusia, bukan prediksi atau penetapan kesalahan.",
    noTrendFlag:
      "Tidak ada kenaikan yang melewati ambang ini dengan jumlah laporan memadai pada kedua periode. Ini bukan berarti insiden tidak terjadi.",
    dataQualityTitle: "Kualitas dan keterbatasan data",
    dataQualityBody:
      "Hitungan mencakup laporan yang dikirim dan belum diverifikasi secara independen. Laporan duplikat belum dinilai; catatan demo sintetis diberi penanda terpisah. Tren menggambarkan laporan, bukan prevalensi insiden.",
  },

  settings: {
    badge: "Preferensi & Aksesibilitas",
    title: "Pengaturan Platform",
    subtitle:
      "Atur pilihan bahasa antarmuka, aksesibilitas gerak, notifikasi peringatan langsung, serta sesi akun aktif.",
    langSectionTitle: "Bahasa / Language",
    langSectionDesc:
      "Pilih bahasa antarmuka untuk seluruh halaman GUARDIAN, alur SOS, formulir pelaporan, dan panduan dukungan. Preferensi tersimpan ke profil basis data saat Anda masuk.",
    currentLangLabel: "Aktif saat ini:",
    enLabel: "English",
    enDesc: "Antarmuka lengkap Bahasa Inggris dan istilah keselamatan standar.",
    idLabel: "Bahasa Indonesia",
    idDesc:
      "Antarmuka penuh Bahasa Indonesia yang alami, jelas, dan mudah dipahami saat darurat.",
    previewBannerTitle: "Pratinjau Langsung Aktif",
    previewBannerBody:
      "Seluruh tautan navigasi, tombol SOS, dan pemberitahuan keselamatan langsung beralih.",
    savedGuest: "Preferensi bahasa disimpan secara lokal di peramban ini.",
    savedDb: "Preferensi berhasil disimpan ke profil akun Anda di basis data.",
    saveError: "Gagal menyimpan preferensi ke server.",
    a11ySectionTitle: "Gerak & Aksesibilitas",
    a11ySectionDesc:
      "GUARDIAN menghormati pengaturan prefers-reduced-motion perangkat Anda secara otomatis. Anda juga dapat mengurangi animasi di seluruh antarmuka di sini.",
    reducedMotionLabel: "Kurangi Gerakan Antarmuka",
    reducedMotionDesc:
      "Menonaktifkan animasi transisi halaman dan kartu yang tidak esensial sambil mempertahankan respons tombol darurat instan.",
    notifSectionTitle: "Isyarat Peringatan (Terhubung ke SSE Langsung)",
    notifSectionDesc:
      "Atur cara GUARDIAN memberi isyarat saat pembaruan SOS langsung tiba pada tab Responder atau SOS yang terbuka.",
    soundAlertsLabel: "Nada Peringatan Web Audio Lembut",
    soundAlertsDesc:
      "Memainkan nada lembut saat responder menerima SOS Anda atau saat peringatan baru masuk.",
    browserNotifLabel: "Notifikasi Desktop Peramban",
    browserNotifDesc:
      "Menampilkan notifikasi sistem untuk pembaruan aliran SOS aktif apabila izin peramban diberikan.",
    browserNotifStatusLabel: "Izin Peramban:",
    notifStatusUnsupported: "Tidak didukung di peramban ini",
    notifStatusGranted: "Diizinkan",
    notifStatusDenied: "Diblokir oleh pengaturan peramban",
    notifStatusDefault: "Belum diminta",
    btnTestSound: "Uji Nada",
    btnRequestNotifPerm: "Aktifkan Izin Peramban",
    soundPlayedToast: "Nada uji peringatan diputar melalui Web Audio.",
    accountSectionTitle: "Akun & Sesi Aktif",
    guestAccountDesc:
      "Anda mengakses sebagai tamu. Preferensi tersimpan secara lokal dan terbawa otomatis saat Anda masuk atau mendaftar.",
    signedInAs: "Masuk sebagai",
    emailLabel: "Email",
    roleLabel: "Peran",
    scopeLabel: "Lingkup Institusi",
    responderCapabilityLabel: "Kapabilitas Responder",
    responderCapabilityNotApplied: "Belum diajukan (hanya anggota)",
    btnSignOut: "Keluar dari sesi ini",
    btnGoLogin: "Masuk atau Pilih Peran Demo",
    profileNameLabel: "Nama tampilan",
    profileSave: "Simpan profil",
    profileSaved: "Profil diperbarui.",
    profileError: "Profil tidak dapat diperbarui.",
  },
};
