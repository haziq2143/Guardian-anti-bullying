"use client";

import Link from "next/link";
import {
  AlertTriangle,
  Baby,
  CheckCircle2,
  FileCheck2,
  HeartHandshake,
  Lock,
  PhoneCall,
  Scale,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from "lucide-react";
import { PageTransition } from "@/components/MotionPrimitives";
import { usePreferences } from "@/components/PreferencesProvider";

export default function SafeguardingPage() {
  const { t, locale } = usePreferences();
  const isId = locale === "id";

  const copy = isId
    ? {
        eyebrow: "Protokol Perlindungan & Transparansi",
        title: "Safeguarding Protocol & Batasan Sistem",
        subtitle:
          "Aturan perlindungan untuk anak di bawah umur, kasus yang melibatkan keluarga, batas kewenangan tiap peran, serta kejujuran mengenai batasan prototype GUARDIAN.",
        principles: [
          "Safety before features: keselamatan pengguna di atas jumlah fitur",
          "Human before technology: teknologi membantu keputusan manusia",
          "Real impact before claims: jujur soal kemampuan & batasan saat ini",
        ],
        navLabel: "Navigasi bagian protokol perlindungan",
        anchors: [
          { href: "#minors-and-family", label: "Anak & Risiko Keluarga" },
          { href: "#role-boundaries", label: "Batas Kewenangan" },
          { href: "#escalation", label: "Alur Eskalasi" },
          { href: "#honest-boundaries", label: "Batasan Sistem" },
          { href: "#compliance", label: "Regulasi & Hak Data" },
        ],
        ctaSos: "SOS Darurat",
        ctaReport: "Buat Laporan Aman",
        ctaSafeZone: "Direktori Safe Zone",
        minorsTitle: "1. Perlindungan Anak di Bawah Umur & Kasus Pelaku dari Keluarga",
        minorsDesc:
          "Perundungan tidak hanya menimpa orang dewasa. Ketika pelapor atau korban masih di bawah umur, atau ketika pelaku berada dalam lingkungan keluarga sendiri, sistem wajib mengikuti prosedur perlindungan khusus berikut.",
        minorCards: [
          {
            title: "Perlindungan identitas anak & kelompok rentan",
            body: "Data identitas anak tidak pernah dipublikasikan, tidak ditampilkan di statistik publik, dan akses laporan dibatasi hanya kepada penangan kasus yang berwenang.",
          },
          {
            title: "Tidak ada notifikasi otomatis ke keluarga",
            body: "Jika pelaku adalah anggota keluarga atau orang tua berpotensi menjadi sumber ancaman, GUARDIAN tidak pernah mengirim notifikasi otomatis ke orang tua/wali. Laporan pihak ketiga wajib melewati Victim Safety Screening oleh manusia.",
          },
          {
            title: "Kontak aman dipilih sendiri & mode anonim",
            body: "Daftar Kontak Terpercaya (Trusted Contacts) bersifat sukarela dan dipilih langsung oleh pengguna, bukan otomatis keluarga. Tersedia pelaporan Anonim dengan kode akses satu kali, mode sembunyikan layar (Shift+Esc), dan Quick Exit.",
          },
          {
            title: "Eskalasi wajib untuk kekerasan & eksploitasi",
            body: "Indikasi kekerasan fisik berat, kekerasan seksual, pemaksaan, atau ancaman jiwa langsung diarahkan ke layanan darurat resmi (112/110/SAPA 129) serta unit perlindungan berwenang (TPPK/Satgas PPKPT).",
          },
        ],
        rolesTitle: "2. Batas Kewenangan Setiap Peran",
        rolesDesc:
          "Status terverifikasi atau peran admin tidak berarti memiliki akses tanpa batas atau kompetensi penuh untuk setiap situasi darurat.",
        rolesCaption: "Matriks kewenangan dan larangan tiap peran di platform GUARDIAN",
        colRole: "Peran",
        colAllowed: "Boleh Dilakukan",
        colProhibited: "Dilarang Keras",
        roles: [
          {
            role: "MEMBER (Anggota Umum)",
            allowed:
              "Mengirim SOS darurat, membuat laporan terbuka/rahasia/anonim, menyimpan jurnal pemulihan privat, membaca materi edukasi, dan mengusulkan lokasi Safe Zone.",
            prohibited:
              "Melihat koordinat tepat korban SOS lain, mengakses antrean laporan/bukti anggota lain, atau bertindak sebagai responder terverifikasi tanpa persetujuan admin.",
          },
          {
            role: "VERIFIED RESPONDER (Relawan Terverifikasi)",
            allowed:
              "Menerima dispatch SOS dalam radius tugas saat status aktif tersedia, melihat koordinat sesi hanya setelah menerima (Accept), dan menarik diri bila situasi tidak aman. Catatan: status verified bukan bukti kompetensi medis/hukum untuk semua keadaan darurat.",
            prohibited:
              "Melakukan konfrontasi fisik atau menggunakan kekerasan, memasuki properti pribadi tanpa izin, merekam/menyebarkan wajah korban, atau mengakses laporan kasus maupun log audit.",
          },
          {
            role: "CASE_HANDLER (Penangan Kasus)",
            allowed:
              "Meninjau laporan dalam lingkup kasusnya, mencatat Victim Safety Review sebelum menghubungi korban pihak ketiga, menulis catatan internal & tindak lanjut resmi.",
            prohibited:
              "Mengakses jurnal privat Recovery Journey pengguna, membocorkan identitas pelapor minimal/anonim, atau menerbitkan daftar publik pihak yang dituduh.",
          },
          {
            role: "COMMUNITY_LEADER (Ketua Komunitas)",
            allowed:
              "Mengelola keanggotaan dan kegiatan pencegahan hanya pada komunitas yang dipimpinnya secara resmi.",
            prohibited:
              "Mengakses laporan insiden, berkas bukti, log audit keamanan, verifikasi responder, maupun lokasi korban SOS.",
          },
          {
            role: "SUPER_ADMIN (Administrator Platform)",
            allowed:
              "Memverifikasi pengajuan responder, relawan, ahli edukasi, Safe Zone, meninjau laporan penyalahgunaan SOS/info salah, dan mengaudit aktivitas keamanan.",
            prohibited:
              "Menentukan vonis bersalah otomatis tanpa tinjauan manusia, atau membuka jurnal pemulihan pribadi pengguna.",
          },
        ],
        escalationTitle: "3. Alur Eskalasi Profesional & Layanan Resmi",
        escalationDesc:
          "Penanganan bahaya nyata selalu mengutamakan keselamatan fisik terlebih dahulu dan rujukan ke otoritas profesional.",
        escalationSteps: [
          {
            title: "Bahaya fisik langsung atau ancaman jiwa",
            detail:
              "Segera hubungi 112 (Darurat Nasional), 110 (Polisi), 119 (Ambulans), atau SAPA 129 (KemenPPPA). Panggilan seluler tetap bisa dilakukan walau tanpa kuota data internet.",
          },
          {
            title: "Skrining keselamatan oleh Case Handler",
            detail:
              "Untuk laporan pihak ketiga atau kasus anak/keluarga, petugas mencatat Victim Safety Review guna memastikan menghubungi korban tidak memicu pembalasan dari pelaku.",
          },
          {
            title: "Penyerahan ke unit berwenang & rujukan profesional",
            detail:
              "Laporan yang melampaui dukungan komunitas dirujuk ke TPPK sekolah, Satgas PPKPT perguruan tinggi, UPTD PPA, psikolog berizin, atau aparat penegak hukum.",
          },
          {
            title: "Pemisahan mutlak data pemulihan (Recovery Journey)",
            detail:
              "Jurnal dan mood check-in di Recovery Journey adalah ruang privat pengguna dan tidak pernah memicu pelaporan otomatis. Tombol darurat di dalamnya hanya menampilkan rujukan layanan resmi.",
          },
        ],
        hotlinesTitle: "Nomor Darurat & Rujukan Resmi",
        boundariesTitle: "4. Kejujuran Batasan Sistem & Status Prototype",
        boundariesDesc:
          "Sesuai prinsip Real Impact Before Claims, berikut pemisahan jujur antara kemampuan sistem yang berjalan saat ini dan keterbatasan prototype yang tidak boleh diklaim berlebihan.",
        currentCapTitle: "Kemampuan yang Berjalan Saat Ini",
        currentCaps: [
          "Alur SOS dengan 10 state di server, Timer Check-In keselamatan (dead-man's switch), mode kamuflase 5-tap, dan Duress PIN asimetris.",
          "Pelaporan Witness Mode (terbuka, rahasia minimal, dan anonim dengan kode akses satu kali) serta verifikasi integritas bukti SHA-256.",
          "Direktori Safe Zone terverifikasi dengan salinan cache offline di perangkat dan mekanisme pelaporan informasi salah.",
          "Pemisahan hak akses berbasis peran & kapabilitas, proteksi CSRF/CSP/rate-limit, serta pengujian unit & E2E otomatis.",
        ],
        limitsTitle: "Bukan Pengganti & Keterbatasan Prototype",
        limits: [
          "Bukan pengganti layanan darurat 112/110/119/SAPA 129, polisi, layanan medis, maupun psikolog/konselor klinis; tidak menjamin respons fisik responder.",
          "Database SQLite saat ini ditujukan untuk prototype & reproduksi demo lokal; deployment multi-instance berskala besar wajib bermigrasi ke PostgreSQL + object storage S3/R2.",
          "Shortcut tombol volume fisik Android saat layar terkunci adalah rancangan Native Android Companion (P2), karena browser web belum dapat mencegat tombol hardware saat layar terkunci.",
          "Pelaporan via WhatsApp/SMS dan integrasi langsung dengan instansi resmi merupakan pengembangan lanjutan (P1/P2) yang membutuhkan verifikasi nomor & mitra resmi.",
          "Automated testing & security hardening bukan pengganti audit keamanan independen serta verifikasi lapangan jaringan responder sebelum pilot publik.",
        ],
        complianceTitle: "5. Landasan Regulasi Indonesia & Hak Data",
        complianceDesc:
          "Ringkasan kebijakan perlindungan data dan regulasi rujukan yang mendasari arsitektur GUARDIAN. Klik tiap item untuk membaca detailnya.",
        legalNotice:
          "Catatan penting: bagian ini merupakan acuan desain produk dan bukan nasihat hukum resmi. Sebelum diluncurkan ke publik, tinjauan oleh penasihat hukum dan DPIA wajib dilakukan.",
        accordions: [
          {
            title: "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi (UU PDP)",
            body: "GUARDIAN meminimalkan data lokasi dan identitas: koordinat SOS otomatis dihapus dari respons API saat sesi selesai, dibatalkan, atau kedaluwarsa (TTL 30 menit / 120 menit pada mode Duress). Pengguna dapat mengekspor dan menghapus jurnal Recovery Journey mereka sendiri kapan saja.",
          },
          {
            title: "UU No. 35 Tahun 2014 tentang Perlindungan Anak",
            body: "Mengharuskan perlindungan identitas anak di bawah umur, mencegah eksposur data korban anak ke publik atau anggota komunitas lain, serta mewajibkan tinjauan keselamatan sebelum melibatkan pihak keluarga ketika keluarga berpotensi menjadi sumber ancaman.",
          },
          {
            title: "UU No. 12 Tahun 2022 tentang Tindak Pidana Kekerasan Seksual (UU TPKS)",
            body: "Mendukung penanganan berpusat pada korban, opsi pelaporan anonim maupun minimalisasi identitas pada antrean petugas, penyimpanan bukti di luar folder publik dengan hash SHA-256, serta rujukan ke layanan perlindungan resmi (SAPA 129 / UPTD PPA).",
          },
          {
            title: "Permendikbudristek No. 46 Tahun 2023 (TPPK & Satgas PPKPT)",
            body: "Mendukung ruang lingkup pelaporan institusi pendidikan untuk membantu proses serah terima kasus kepada Tim Pencegahan dan Penanganan Kekerasan (TPPK) di sekolah atau Satgas PPKPT di perguruan tinggi tanpa menggantikan kewenangan formal mereka.",
          },
          {
            title: "Retensi Data, Integritas Bukti & Pelaporan Anonim",
            body: "Laporan anonim tidak menyimpan tautan ke akun pelapor pada IncidentReport maupun CaseNote. Bukti unggahan divalidasi tipe file dan magic bytes-nya, disimpan di luar direktori publik, dan diverifikasi ulang hash SHA-256-nya setiap kali diunduh oleh petugas berwenang.",
          },
        ],
      }
    : {
        eyebrow: "Safeguarding & System Transparency",
        title: "Safeguarding Protocol & System Boundaries",
        subtitle:
          "Protection rules for minors and family-involved risks, strict boundaries for every role, and an honest accounting of GUARDIAN's prototype limits.",
        principles: [
          "Safety before features: user safety outweighs feature count",
          "Human before technology: technology assists human judgment",
          "Real impact before claims: honest about current limits",
        ],
        navLabel: "Safeguarding protocol sections",
        anchors: [
          { href: "#minors-and-family", label: "Minors & Family Risks" },
          { href: "#role-boundaries", label: "Role Boundaries" },
          { href: "#escalation", label: "Escalation Path" },
          { href: "#honest-boundaries", label: "System Limits" },
          { href: "#compliance", label: "Legal & Data Rights" },
        ],
        ctaSos: "Emergency SOS",
        ctaReport: "Submit Safe Report",
        ctaSafeZone: "Safe Zone Directory",
        minorsTitle: "1. Child Protection & Family-Involved Risk Rules",
        minorsDesc:
          "Bullying and abuse affect minors as well as adults. When a minor is involved or a family member may be the perpetrator, GUARDIAN enforces strict safeguarding rules.",
        minorCards: [
          {
            title: "Protected identities for minors and vulnerable users",
            body: "Personal identifying details of minors are never published, excluded from public aggregate trends, and restricted strictly to authorized case handlers.",
          },
          {
            title: "Never notify parents or family automatically",
            body: "If a perpetrator is a family member or notifying guardians could create danger, GUARDIAN never sends automatic alerts to family members. Third-party reports require a human Victim Safety Review first.",
          },
          {
            title: "User-chosen safe contacts & discreet privacy",
            body: "Trusted Contacts are optional and chosen directly by the user. Members can also submit anonymous reports with a one-time access code, hide the screen (Shift+Esc), or leave instantly with Quick Exit.",
          },
          {
            title: "Mandatory escalation for severe violence & exploitation",
            body: "Reports indicating imminent physical danger, sexual violence, coercion, or child exploitation are escalated to official emergency numbers (112/110/SAPA 129) and mandated protection units.",
          },
        ],
        rolesTitle: "2. Authority Boundaries by Role",
        rolesDesc:
          "Verification status or administrative access never grants unrestricted authority or implies universal emergency competence.",
        rolesCaption: "Allowed actions and strict prohibitions for each role in GUARDIAN",
        colRole: "Role",
        colAllowed: "Allowed Actions",
        colProhibited: "Strictly Prohibited",
        roles: [
          {
            role: "MEMBER",
            allowed:
              "Trigger SOS, submit identified/minimal/anonymous reports, keep private Recovery Journey journals, access learning materials, and suggest Safe Zone facilities.",
            prohibited:
              "Viewing exact coordinates of another user's SOS, reading other members' case reports or evidence, or acting as a verified responder without admin approval.",
          },
          {
            role: "VERIFIED RESPONDER",
            allowed:
              "Receive nearby SOS dispatches while on duty, view session coordinates only after explicit acceptance, and withdraw if unsafe. Note: verified status does not mean competence for every emergency type.",
            prohibited:
              "Confrontation or use of force, entering private property without consent, recording victims, or accessing incident reports and audit logs.",
          },
          {
            role: "CASE_HANDLER",
            allowed:
              "Review scoped incident cases, record mandatory human Victim Safety Reviews for third-party reports, and post internal notes or reporter-visible follow-ups.",
            prohibited:
              "Reading private Recovery Journey entries, exposing anonymous/minimized reporter identities, or publishing lists of accused individuals.",
          },
          {
            role: "COMMUNITY_LEADER",
            allowed:
              "Manage memberships and prevention activities strictly within their appointed community.",
            prohibited:
              "Accessing confidential case reports, uploaded evidence, security audit logs, responder verification, or SOS victim coordinates.",
          },
          {
            role: "SUPER_ADMIN",
            allowed:
              "Verify responder, volunteer, education expert, and Safe Zone applications, moderate SOS abuse and inaccuracy reports, and inspect security audit logs.",
            prohibited:
              "Automated guilt determinations without human review, or accessing private Recovery Journey journals.",
          },
        ],
        escalationTitle: "3. Professional Escalation Path & Official Services",
        escalationDesc:
          "Physical safety always comes first, followed by qualified human screening and hand-off to formal protection bodies.",
        escalationSteps: [
          {
            title: "Imminent physical danger or life-threatening emergency",
            detail:
              "Call 112 (National Emergency), 110 (Police), 119 (Ambulance), or SAPA 129 (Women & Child Protection) immediately. Cellular emergency calls work even without mobile data.",
          },
          {
            title: "Human safety screening by Case Handlers",
            detail:
              "Before notifying a victim named in a third-party report, Case Handlers document a Victim Safety Review to verify safe contact windows and avoid retaliation.",
          },
          {
            title: "Referral to formal authorities & professionals",
            detail:
              "Cases requiring legal, medical, psychological, or institutional intervention are referred to school TPPK, campus Satgas PPKPT, UPTD PPA, licensed counselors, or law enforcement.",
          },
          {
            title: "Strict isolation of Recovery Journey data",
            detail:
              "Personal mood check-ins and journals remain strictly user-private and never trigger automatic escalation or external reporting.",
          },
        ],
        hotlinesTitle: "Official Emergency & Protection Hotlines",
        boundariesTitle: "4. Honest System Boundaries & Prototype Status",
        boundariesDesc:
          "Following our Real Impact Before Claims principle, GUARDIAN separates working prototype capabilities from operational limits.",
        currentCapTitle: "Currently Implemented Capabilities",
        currentCaps: [
          "Server-enforced 10-state SOS lifecycle, Safety Check-In dead-man's switch timer, 5-tap camouflage trigger, and asymmetric Duress PIN.",
          "Witness Mode confidential/minimal/anonymous reporting with one-time follow-up codes and SHA-256 evidence integrity checks.",
          "Verified Safe Zone directory with local offline snapshot caching and community inaccuracy reporting.",
          "Role and capability separation, CSRF/CSP/rate-limit defenses, and automated unit + E2E test suites.",
        ],
        limitsTitle: "Not a Replacement & Current Prototype Limits",
        limits: [
          "Does not replace 112/110/119/SAPA 129 emergency dispatch, police, or licensed psychologists/medical care, and cannot guarantee responder arrival.",
          "SQLite fits local prototype demos and single-node evaluation; multi-instance production deployment requires migrating to PostgreSQL and private S3/R2 storage.",
          "Hardware Volume-button SOS while screen-locked is planned for a future Native Android Companion (P2); web browsers cannot intercept hardware buttons when locked.",
          "WhatsApp/SMS reporting channels and direct government dispatch integration remain future P1/P2 integrations requiring verified operator partnerships.",
          "Automated tests and hardening do not replace independent security audits or field verification of responder networks prior to a live public pilot.",
        ],
        complianceTitle: "5. Indonesian Regulatory Baseline & Data Rights",
        complianceDesc:
          "Key Indonesian legal and safeguarding baselines informing GUARDIAN's architecture. Expand each section to review details.",
        legalNotice:
          "Important notice: this summary is a product design baseline, not formal legal advice. Independent legal review and a DPIA are required prior to any public pilot.",
        accordions: [
          {
            title: "Law No. 27 of 2022 on Personal Data Protection (UU PDP)",
            body: "GUARDIAN minimizes location and identity exposure: SOS coordinates are automatically redacted once a session resolves, cancels, or expires (30-minute TTL, 120-minute Duress TTL). Users can export or delete their private Recovery Journey data at any time.",
          },
          {
            title: "Law No. 35 of 2014 on Child Protection",
            body: "Requires safeguarding minor identities, preventing public or community exposure of child victims, and enforcing human safety review before any contact involving family members.",
          },
          {
            title: "Law No. 12 of 2022 on Sexual Violence Crimes (UU TPKS)",
            body: "Supports victim-centered handling, anonymous or identity-minimized intake, non-public evidence storage with SHA-256 verification on download, and referral to official protection agencies.",
          },
          {
            title: "Permendikbudristek No. 46 of 2023 (TPPK & Satgas PPKPT)",
            body: "Supports scoped educational institution case routing to assist hand-off to school TPPK or university Satgas PPKPT bodies without replacing their formal mandates.",
          },
          {
            title: "Data Retention, Evidence Integrity & Anonymous Isolation",
            body: "Anonymous reports store no user account link in IncidentReport or CaseNote records. Uploaded files are checked via MIME and magic bytes, saved outside public/, and verified against stored SHA-256 hashes on authorized downloads.",
          },
        ],
      };

  return (
    <PageTransition className="mx-auto max-w-6xl space-y-7 px-4 py-8 sm:px-6">
      <header className="g-page-head g-page-head--sky">
        <div className="flex flex-wrap items-start justify-between gap-5">
          <div className="max-w-3xl space-y-3">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-white/75 px-3 py-1 text-[11px] font-bold uppercase tracking-[0.12em] text-teal-900">
              <ShieldCheck className="h-3.5 w-3.5" />
              {copy.eyebrow}
            </div>
            <h1 className="font-display text-3xl font-semibold text-slate-900 sm:text-4xl">
              {copy.title}
            </h1>
            <p className="text-sm leading-6 text-slate-700">{copy.subtitle}</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <Link
              href="/sos"
              className="inline-flex min-h-11 items-center rounded-xl bg-red-600 px-4 py-2.5 text-xs font-bold text-white shadow-sm transition hover:bg-red-700"
            >
              {copy.ctaSos}
            </Link>
            <Link
              href="/report"
              className="inline-flex min-h-11 items-center rounded-xl bg-[#426477] px-4 py-2.5 text-xs font-bold text-white transition hover:bg-[#344e5b]"
            >
              {copy.ctaReport}
            </Link>
            <Link
              href="/safe-zone"
              className="inline-flex min-h-11 items-center rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              {copy.ctaSafeZone}
            </Link>
          </div>
        </div>

        <div className="mt-5 grid gap-2.5 sm:grid-cols-3">
          {copy.principles.map((item) => (
            <div
              key={item}
              className="rounded-xl border border-sky-200 bg-white/80 px-3.5 py-2.5 text-xs font-semibold text-slate-800"
            >
              {item}
            </div>
          ))}
        </div>

        <nav
          aria-label={copy.navLabel}
          className="mt-5 flex flex-wrap gap-2"
        >
          {copy.anchors.map((anchor) => (
            <a
              key={anchor.href}
              href={anchor.href}
              className="inline-flex min-h-10 items-center rounded-xl border border-slate-300 bg-white/85 px-3.5 py-2 text-xs font-bold text-slate-800 transition hover:border-teal-700 hover:text-teal-900"
            >
              {anchor.label}
            </a>
          ))}
        </nav>
      </header>

      {/* Section 1: Minors & Family-involved Risks */}
      <section id="minors-and-family" className="g-card space-y-5 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="g-icon-chip">
            <Baby className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {copy.minorsTitle}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              {copy.minorsDesc}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          {copy.minorCards.map((card) => (
            <article key={card.title} className="g-panel-sage p-4 sm:p-5">
              <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
                <Lock className="h-4 w-4 shrink-0 text-emerald-800" />
                {card.title}
              </h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-700">
                {card.body}
              </p>
            </article>
          ))}
        </div>
      </section>

      {/* Section 2: Role Authority Boundaries */}
      <section id="role-boundaries" className="g-card space-y-4 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="g-icon-chip">
            <UserCheck className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {copy.rolesTitle}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              {copy.rolesDesc}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full min-w-[640px] border-collapse text-left text-sm">
            <caption className="sr-only">{copy.rolesCaption}</caption>
            <thead className="bg-[#f7f0e5] text-xs font-bold uppercase tracking-wider text-slate-800">
              <tr>
                <th scope="col" className="border-b border-slate-200 px-4 py-3">
                  {copy.colRole}
                </th>
                <th scope="col" className="border-b border-slate-200 px-4 py-3">
                  {copy.colAllowed}
                </th>
                <th scope="col" className="border-b border-slate-200 px-4 py-3">
                  {copy.colProhibited}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white">
              {copy.roles.map((row) => (
                <tr key={row.role} className="align-top">
                  <th
                    scope="row"
                    className="whitespace-nowrap px-4 py-3.5 text-xs font-extrabold text-teal-900"
                  >
                    {row.role}
                  </th>
                  <td className="px-4 py-3.5 text-xs leading-relaxed text-slate-700">
                    {row.allowed}
                  </td>
                  <td className="px-4 py-3.5 text-xs leading-relaxed text-red-900">
                    {row.prohibited}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Section 3: Escalation Path & Official Services */}
      <section id="escalation" className="g-card space-y-5 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="g-icon-chip">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {copy.escalationTitle}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              {copy.escalationDesc}
            </p>
          </div>
        </div>

        <ol className="grid gap-3 md:grid-cols-2">
          {copy.escalationSteps.map((step, index) => (
            <li
              key={step.title}
              className="g-card-soft flex items-start gap-3 p-4"
            >
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#426477] text-xs font-bold text-white">
                {index + 1}
              </span>
              <div>
                <h3 className="font-display text-base font-semibold text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-slate-700">
                  {step.detail}
                </p>
              </div>
            </li>
          ))}
        </ol>

        <div className="rounded-2xl border border-red-200 bg-red-50/75 p-4 sm:p-5">
          <div className="flex items-center gap-2 text-red-950">
            <PhoneCall className="h-4 w-4 text-red-700" />
            <h3 className="font-display text-base font-semibold">
              {copy.hotlinesTitle}
            </h3>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {t.support.contacts.map((contact) => {
              const telNumber = contact.number.split("/")[0].trim();
              return (
                <a
                  key={contact.number}
                  href={`tel:${telNumber}`}
                  className="rounded-xl border border-red-200 bg-white p-3.5 transition hover:border-red-400 hover:shadow-sm"
                >
                  <span className="text-xs font-bold text-slate-700">
                    {contact.label}
                  </span>
                  <span className="mt-1 block font-mono text-base font-extrabold text-red-700">
                    {contact.number}
                  </span>
                  <span className="mt-1 block text-[11px] leading-relaxed text-slate-600">
                    {contact.note}
                  </span>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      {/* Section 4: Honest Boundaries & Prototype Limitations */}
      <section id="honest-boundaries" className="g-card space-y-5 p-5 sm:p-7">
        <div className="flex items-start gap-3">
          <span className="g-icon-chip">
            <FileCheck2 className="h-5 w-5" />
          </span>
          <div>
            <h2 className="font-display text-2xl font-semibold text-slate-900">
              {copy.boundariesTitle}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              {copy.boundariesDesc}
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <div className="g-panel-sky p-4 sm:p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {copy.currentCapTitle}
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-800">
              {copy.currentCaps.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="g-panel-peach p-4 sm:p-5">
            <h3 className="flex items-center gap-2 font-display text-base font-semibold text-slate-900">
              <AlertTriangle className="h-4 w-4 text-amber-800" />
              {copy.limitsTitle}
            </h3>
            <ul className="mt-3 space-y-2.5 text-xs leading-relaxed text-slate-800">
              {copy.limits.map((item) => (
                <li key={item} className="flex items-start gap-2">
                  <XCircle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-red-700" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Section 5: Indonesian Regulatory Baseline Accordion */}
      <section
        id="compliance"
        aria-labelledby="compliance-heading"
        className="g-card g-accordion space-y-4 p-5 sm:p-7"
      >
        <div className="flex items-start gap-3">
          <span className="g-icon-chip">
            <Scale className="h-5 w-5" />
          </span>
          <div>
            <h2
              id="compliance-heading"
              className="font-display text-2xl font-semibold text-slate-900"
            >
              {copy.complianceTitle}
            </h2>
            <p className="mt-1 max-w-3xl text-sm leading-6 text-slate-600">
              {copy.complianceDesc}
            </p>
          </div>
        </div>

        <aside
          role="note"
          className="flex items-start gap-2.5 rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs leading-relaxed text-amber-950"
        >
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" />
          <p>{copy.legalNotice}</p>
        </aside>

        <div className="space-y-2.5">
          {copy.accordions.map((item, idx) => (
            <details
              key={item.title}
              open={idx === 0}
              className="rounded-xl border border-slate-200 bg-[#fffdf9] px-4 py-3"
            >
              <summary className="min-h-10 text-sm font-bold text-slate-900">
                <span>{item.title}</span>
              </summary>
              <div className="pt-2.5 text-xs leading-relaxed text-slate-700">
                <p>{item.body}</p>
              </div>
            </details>
          ))}
        </div>
      </section>
    </PageTransition>
  );
}
