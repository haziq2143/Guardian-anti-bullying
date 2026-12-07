# Competition Brief — IT Competition 2026 (Web Development)

> **Phase:** 1 — Competition Analysis (`DONE` — gate terpenuhi 2026-12-06)  
> **Primary Source:** `Guidebook - IT Competition 2026.pdf` (PDF pp. 1–29; halaman tercetak `01`–`27` pada PDF pp. 2–28)  
> **Last Updated:** 2026-12-06  
> **Status:** `DONE` (risiko operasional Batch 2, live deployment, CP clarification, dan penguasaan kode tim dipindahkan ke pelacakan aktif di `ARENA_STATE.md`)

---

## 1. Overview
- **Competition / Organizer:** IT Competition 2026 (branding juga mencantumkan *Transformatica*) — Himpunan Mahasiswa Teknik Informatika (HIMATIF), Politeknik Negeri Indramayu (`hal. 01 / PDF p. 2`, Cover `PDF p. 1`, Closing `PDF p. 29`). `[OBSERVED]`
- **Theme / Category:**
  - **Tema Utama:** `"Empowering Innovation Through Technology"` (`hal. 02 / PDF p. 3`, Sec. A). `[OBSERVED]`
  - **Subtema (pilih salah satu yang relevan dengan tema utama):**
    1. Pendidikan dan Literasi
    2. Perkembangan Teknologi Kesehatan
    3. Lingkungan dan Keberlanjutan
    4. Ekonomi dan Kewirausahaan
    5. Pelayanan Publik
    6. Pertanian dan Ketahanan Pangan
    7. Budaya dan Pariwisata (`hal. 02 / PDF p. 3`, Sec. B). `[OBSERVED]`
  - **Kategori Lomba:** Web Development (`hal. 03 / PDF p. 4`, Sec. A; `hal. 22 / PDF p. 23`). `[OBSERVED]`
- **Deadlines & Timeline** (`hal. 05 / PDF p. 6`, Sec. A): `[OBSERVED]`
  - Pendaftaran Batch 1: **21 November – 7 Desember 2026**
  - Pendaftaran Batch 2: **8 – 28 Desember 2026**
  - Pengumpulan Karya: **21 November – 28 Desember 2026**
  - Penilaian Tahap I (Penyisihan): **29 Desember 2026 – 4 Januari 2027**
  - Pengumuman Finalis: **5 Januari 2027**
  - Technical Meeting Finalis: **9 Januari 2027**
  - Babak Final (Daring via Zoom): **10 Januari 2027**
- **Eligibility:** Mahasiswa aktif jenjang **D3 / D4 / S1** (dibuktikan dengan **Kartu Tanda Mahasiswa / KTM**), tim terdiri dari **1–3 orang** (`maksimal 3 orang`) **dari perguruan tinggi yang sama**, dengan **1 ketua tim** (`hal. 03 / PDF p. 4`, Sec. A; `hal. 22 / PDF p. 23`, Sec. A). `[OBSERVED]`

---

## 2. Requirements & Rules Traceability Matrix

| Requirement | Exact Rule | Source / Page | Compliance / Execution Risk |
|---|---|---|---|
| **Status & Asal Tim** | Mahasiswa aktif D3/D4/S1 (bukti KTM), 1–3 orang dari perguruan tinggi yang sama, 1 ketua tim. Susunan anggota tidak dapat diubah setelah didaftarkan tanpa persetujuan panitia. | `hal. 03 / PDF p. 4` (Sec. A), `hal. 22 / PDF p. 23` (Sec. A) | **HIGH** — Jika salah satu dari 3 mahasiswa berasal dari kampus berbeda atau belum menyiapkan KTM aktif, tim gugur administratif. `[OBSERVED]` |
| **Kesesuaian Tema & Orisinalitas** | Karya wajib terkait tema utama dan/atau salah satu dari 7 subtema; wajib orisinal, dapat dipertanggungjawabkan, bebas plagiarisme/menyalin karya peserta lain. | `hal. 02 / PDF p. 3`, `hal. 04 / PDF p. 5` (Sec. B), `hal. 22–23 / PDF pp. 23–24` | **HIGH** — Tema/subtema tidak eksplisit atau plagiarisme berisiko pengurangan skor (`20%` & `10%`) atau diskualifikasi. `[OBSERVED]` |
| **Biaya & Pendaftaran Resmi** | Daftar via Google Form resmi panitia; biaya Web Development **Rp80.000** (Batch 1) atau **Rp95.000** (Batch 2); kirim bukti bayar; ikuti alur 10 tahap pendaftaran hingga verifikasi admin. | `hal. 06–07 / PDF pp. 7–8` (Sec. B & Mekanisme) | **MEDIUM-HIGH** — Batch 1 berakhir **7 Desember 2026** (besok). Keterlambatan verifikasi dapat menggeser ke Batch 2 atau gagal daftar. `[OBSERVED]` |
| **Kewajiban Media Sosial** | Wajib follow Instagram `@himatif_polindraa` dan `@transformatica`, dibuktikan dengan upload screenshot saat pendaftaran. | `hal. 22 / PDF p. 23` (Sec. A) | **MEDIUM** — Lupa melampirkan bukti screenshot saat isi Google Form dapat menghambat verifikasi admin. `[OBSERVED]` |
| **Kebebasan Teknologi & Lisensi** | Bebas menggunakan bahasa pemrograman, framework, library, database, template, komponen pihak ketiga, atau tools selama menghormati lisensi (tidak melanggar ketentuan lisensi). | `hal. 22–23 / PDF pp. 23–24` (Sec. B & C) | **LOW-MEDIUM** — Aset/library berbayar tanpa lisensi sah berisiko pelanggaran aturan. `[OBSERVED]` |
| **Source Code & README** | Repositori **GitHub atau GitLab publik** berisi source code, database (jika relevan), dan `README.md` dengan petunjuk instalasi lokal yang lengkap & jelas. | `hal. 23 / PDF p. 24` (Sec. C & E) | **HIGH** — Repo masih *private*, database/seed hilang, atau `README.md` gagal dijalankan lokal mengurangi skor teknis (`20%` penyisihan) & melanggar format wajib. `[OBSERVED]` |
| **Code Freeze Pasca-Deadline** | Source code **dilarang diubah setelah waktu pengumpulan berakhir** (`28 Desember 2026`); karya yang dikumpulkan harus sama dengan yang dipresentasikan pada Babak Final (perubahan substansial dilarang tanpa izin panitia). | `hal. 08 / PDF p. 9`, `hal. 23 / PDF p. 24` (Sec. C) | **CRITICAL** — Commit/push setelah deadline berisiko diskualifikasi karena timestamp GitHub/GitLab publik mudah diaudit panitia/juri. `[OBSERVED]` |
| **Dokumen Proposal Singkat (PDF)** | PDF berisi 6 bagian wajib: (1) Pendahuluan (Latar Belakang & Identifikasi Masalah), (2) Solusi & Nilai Inovasi, (3) Target Pengguna & Fitur Utama, (4) Arsitektur Sistem & Spesifikasi Teknologi, (5) Petunjuk Penggunaan & Hasil Implementasi, (6) Potensi Pengembangan. | `hal. 23 / PDF p. 24` (Sec. D & E) | **MEDIUM** — Struktur tidak mengikuti 6 bagian wajib mengurangi kejelasan evaluasi problem-solving & arsitektur. `[OBSERVED]` |
| **Link Demo (Live atau YouTube)** | Pengumpulan menyertakan tautan *live demo*/website aktif di internet (bebas hosting) **atau** tautan video demo di YouTube peserta. | `hal. 23 / PDF p. 24` (Sec. E) | **CRITICAL** — Meskipun video YouTube diterima di Penyisihan, Babak Final mewajibkan fitur berjalan **tanpa error di lingkungan live** + **live demo**. Mengandalkan video saja tanpa deployment stabil sebelum 28 Des berisiko fatal karena code freeze. `[OBSERVED]` |
| **Penamaan File & Akses Tautan** | Format nama file: `CABANGLOMBA_NAMAKELOMPOK_ASALKAMPUS/SEKOLAH` (kapital kecuali nama kelompok mengikuti nama terdaftar; pemisah `_`; tanpa spasi; ekstensi sesuai jenis file). Link harus terbuka untuk panitia & juri. | `hal. 08 / PDF p. 9` | **MEDIUM** — Ambiguitas penulisan token `CABANGLOMBA` (`WEBDEVELOPMENT` vs `WEBDEV`) dan link terkunci/private dapat menyebabkan gagal penilaian. `[OBSERVED]` |
| **Format Babak Final** | Dilaksanakan daring via Zoom: presentasi dan demo website **10 menit**, dilanjutkan tanya jawab **5 menit**; peserta wajib memahami & mampu mempertanggungjawabkan source code dan keputusan teknis. | `hal. 05 / PDF p. 6`, `hal. 25–26 / PDF pp. 26–27` | **HIGH** — Jika demo live bermasalah dalam slot ketat 10 menit atau anggota tidak menguasai kode (mis. hasil copy-paste/AI tanpa pemahaman), skor `40%` (Demo + Q&A) jatuh drastis. `[OBSERVED]` |

---

## 3. Rubric-to-Evidence Matrices

### A. Babak Penyisihan (`hal. 24 / PDF p. 25`) — Total `100%` `[OBSERVED]`

| Criterion | Official Weight | Observable Evidence Expected by Jury | Verification / Delivery Strategy (Tanpa Ide Spesifik) |
|---|---:|---|---|
| **1. Kesesuaian Tema & Problem Solving** | **20%** | Kesesuaian website dengan tema + 1 subtema; kejelasan identifikasi masalah; kesesuaian fitur dengan kebutuhan target pengguna; efektivitas website sebagai solusi (terbukti di Proposal Bagian 1–3 & alur fitur aplikasi). | Validasi masalah & target pengguna dengan sumber nyata sebelum desain fitur; eksplisitkan pemetaan masalah → fitur → dampak di Proposal & landing/onboarding aplikasi. |
| **2. Fungsionalitas Website** | **30%** | Fitur utama berjalan baik; navigasi berfungsi normal; interaksi sesuai rancangan; tidak ada fungsi utama yang error (diuji melalui *live URL* / video demo dan instalasi lokal). | Bobot terbesar di Penyisihan. Prioritaskan *end-to-end happy path* & *error handling* yang stabil sebelum menambah fitur sekunder; lakukan QA menyeluruh di production build. |
| **3. UI & User Experience** | **20%** | Tampilan menarik dan rapi; konsistensi warna, tipografi, dan komponen; kemudahan navigasi & penggunaan; responsivitas di berbagai ukuran layar (desktop & mobile). | Terapkan design system konsisten, hierarki visual jelas, feedback state (loading/empty/error), dan uji breakpoint desktop/tablet/mobile sebelum code freeze. |
| **4. Kualitas Kode & Implementasi Teknis** | **20%** | Struktur arsitektur terorganisasi baik; *clean code* & efisiensi logika/database; pemanfaatan framework/teknologi sesuai *best practice*; kelengkapan `README.md` instalasi lokal & kebersihan repo publik. | Gunakan arsitektur modular yang bersih, schema DB + seed/migration reproducible, lint/typecheck bersih, dan uji `README.md` dari fresh clone di lingkungan bersih. |
| **5. Kreativitas & Orisinalitas** | **10%** | Keunikan konsep website; kreativitas penyajian solusi; orisinalitas karya & bebas plagiarisme. | Hindari klon CRUD generik tanpa diferensiasi nyata; dokumentasikan nilai inovasi (Proposal Bagian 2) dan atribusi library pihak ketiga secara transparan. |

### B. Babak Final (`hal. 25 / PDF p. 26`) — Total `100%` `[OBSERVED]`

| Criterion | Official Weight | Observable Evidence Expected by Jury | Verification / Delivery Strategy |
|---|---:|---|---|
| **1. Fungsionalitas Website** | **30%** | Seluruh fitur utama berjalan baik & sesuai tujuan **tanpa error di lingkungan live**; interaksi dan navigasi mulus sesuai desain saat didemokan langsung. | Deployment *live* wajib sudah stabil, seeded, dan terverifikasi sebelum code freeze `28 Des 2026` (tidak boleh baru diperbaiki setelah deadline). |
| **2. UI & User Experience** | **20%** | Tampilan menarik, rapi, konsisten, responsif di berbagai layar; struktur halaman dan navigasi jelas serta nyaman digunakan saat demo live. | Siapkan viewport demo yang bersih, alur navigasi bebas distraksi, dan pastikan responsivitas tetap solid saat screen-share Zoom. |
| **3. Kualitas Kode & Implementasi Teknis** | **10%** | *Clean code*, struktur arsitektur, efisiensi logika/database, dan penggunaan tech stack sesuai *best practice* (selaras dengan repositori yang diaudit juri). | Pertahankan kebersihan arsitektur dari awal agar kode tetap mudah dijelaskan dan diaudit juri saat sesi tanya jawab. |
| **4. Presentasi & Demo Website** | **20%** | Paparan konsep, alur solusi, dan proses pembuatan jelas & efektif; kelancaran & efektivitas *live demo* fungsi utama dalam batas waktu **10 menit**. | Susun skrip demo terukur waktu (mis. pitch ringkas + live flow berisiko rendah + backup skenario jika koneksi lambat) tanpa melebihi 10 menit. |
| **5. Tanya Jawab & Pemahaman Teknis** | **20%** | Pemahaman mendalam terhadap *source code* dan teknologi; kemampuan mempertanggungjawabkan keputusan teknis dan logika program dalam **5 menit** Q&A. | Setiap dari 3 anggota tim wajib memahami arsitektur, alur data, dan bagian kode kritis (siapkan Q&A defense matrix di Phase 8). |

**Insight Bobot Kunci:** `[OBSERVED]`
- **Fungsionalitas (`30%`) + UI/UX (`20%`) = `50%`** konsisten di Penyisihan maupun Final.
- Di Final, **Presentasi & Live Demo (`20%`) + Tanya Jawab Teknis (`20%`) = `40%`** — kombinasi pemahaman teknis tim dan kestabilan aplikasi *live* menentukan hampir separuh nilai Final.

---

## 4. Compliance Checklist

- [ ] **Eligibility:** Pastikan ketiga mahasiswa berstatus aktif (D3/D4/S1), memiliki KTM valid, berasal dari **perguruan tinggi yang sama**, dan telah menunjuk **1 ketua tim**.
- [ ] **Registration & Payment:** Daftar melalui Google Form resmi panitia (`hal. 07`), bayar sesuai batch (**Rp80.000** Batch 1 s.d. **7 Des 2026**; atau **Rp95.000** Batch 2 **8–28 Des 2026**), unggah bukti bayar & screenshot follow IG `@himatif_polindraa` dan `@transformatica`, serta tunggu verifikasi admin.
- [ ] **Deliverables:** Siapkan 3 artefak wajib Web Development (`hal. 23`): (1) Proposal Singkat PDF 6 bagian, (2) Live demo URL **atau** YouTube demo video *(sangat disarankan menyiapkan live deployment aktif sejak Penyisihan karena code freeze pasca-28 Des dan syarat live environment di Final)*, (3) Repo GitHub/GitLab publik + DB/seed + `README.md` instalasi lokal.
- [ ] **Format & Naming:** Ikuti format nama file `CABANGLOMBA_NAMAKELOMPOK_ASALKAMPUS/SEKOLAH` (`hal. 08`) setelah memastikan token cabang ke narahubung; pastikan semua PDF terbuka dan bebas password.
- [ ] **Links & Declarations:** Pastikan repositori bersifat **Public**, URL live demo / YouTube dapat diakses publik tanpa login khusus atau izin tertunda, dan lisensi library pihak ketiga dipatuhi.
- [ ] **Deadline & Timezone + Code Freeze:** Verifikasi jam tutup tepat (asumsi sementara WIB / UTC+7 karena Polindra berlokasi di Indramayu) dan hentikan seluruh commit/perubahan source code tepat sebelum penutupan `28 Desember 2026`.

---

## 5. Deadline Plan (Baseline: `2026-12-06` WIB)

| Target Date | Milestone | Required Action / Output | Status |
|---|---|---|---|
| **8–12 Des 2026** | **Registrasi Batch 2 (Target Awal)** | Daftar via Google Form resmi (`hal. 07`), bayar Rp95.000, unggah KTM + screenshot follow IG `@himatif_polindraa` & `@transformatica`, tunggu verifikasi admin (Batch 2 dibuka 8–28 Des). | `NEXT / CRITICAL` |
| **8–10 Des 2026** | **Phase 1–3 Gates (Jika ikut Batch 2: 8–28 Des)** | Finalisasi Problem Discovery & Product Strategy berbasis bukti masalah; kunci subtema & scope realistis 3 orang. | `PENDING` |
| **11–14 Des 2026** | **Phase 4–5 (System & Experience Design)** | Arsitektur sistem, schema DB, kontrak API, design system & user flows terverifikasi sebelum coding intensif. | `PENDING` |
| **15–24 Des 2026** | **Phase 6 (Development + Live Deployment Awal)** | Implementasi fitur inti, responsivitas UI, integrasi database, seeding, dan deployment *live* awal. | `PENDING` |
| **25–27 Des 2026** | **Phase 7–8 (QA, README Audit, Proposal PDF, Demo)** | Fresh-clone test `README.md`, QA fungsional & responsivitas di live URL, susun Proposal PDF 6 bagian + video cadangan (jika perlu). | `PENDING` |
| **28 Des 2026** | **Pengumpulan Karya & Code Freeze** | Submit seluruh deliverable sebelum jam tutup resmi; **bekukan repository GitHub/GitLab** (zero commits setelah deadline). | `HARD DEADLINE` |
| **29 Des 2026 – 4 Jan 2027** | **Penilaian Tahap I** | Tidak ada perubahan kode; mulai persiapan bahan presentasi & pertahanan teknis. | `SCHEDULED` |
| **5 Jan 2027** | **Pengumuman Finalis** | Cek pengumuman resmi panitia. | `SCHEDULED` |
| **9 Jan 2027** | **Technical Meeting Finalis** | Hadiri TM daring; konfirmasi urutan tampil & teknis Zoom. | `SCHEDULED` |
| **10 Jan 2027** | **Babak Final (Zoom)** | 10 menit presentasi + live demo + 5 menit tanya jawab teknis. | `SCHEDULED` |

---

## 6. Ambiguities, Disqualification Risks & Unresolved Questions

1. **Jam Tutup & Zona Waktu Tidak Tercantum** (`hal. 05 / PDF p. 6`): Guidebook hanya menulis tanggal (`7 Desember 2026`, `28 Desember 2026`) tanpa jam dan zona waktu. `[OBSERVED]`
   - *Asumsi kerja:* `WIB (UTC+7)` karena penyelenggara berada di Indramayu (`[ASSUMPTION]`). `[RECOMMENDATION]`: Konfirmasi jam tutup tepat ke narahubung Web Dev (`085129938813 – Mohamad Luckman Afandi`, `hal. 27`).
2. **Tautan Pengumpulan Karya Tidak Tercantum di Guidebook** (`hal. 07–08`, `hal. 23`): Guidebook hanya memuat link Google Form pendaftaran (`hal. 07`), sementara link pengumpulan karya disebut sebagai "media/tautan resmi panitia". `[OBSERVED]`
   - *Mitigasi:* Pantau email/grup peserta setelah verifikasi pendaftaran admin atau tanyakan ke narahubung.
3. **Konflik/Ambiguitas Format Nama File** (`hal. 08` vs contoh cabang lain mis. `hal. 15`): Aturan umum `hal. 08` menetapkan `CABANGLOMBA_NAMAKELOMPOK_ASALKAMPUS/SEKOLAH` tanpa contoh nilai persis token `CABANGLOMBA` untuk Web Development (`WEBDEVELOPMENT` vs `WEBDEV`), sedangkan Poster (`hal. 15`) mencontohkan 5 segmen (`DesainPoster_NamaPeserta_JudulKarya_AsalSekolah_2026.pdf`). `[OBSERVED]`
   - *Mitigasi:* Konfirmasi format persis nama file PDF Web Development ke narahubung sebelum submit.
4. **Jebakan "Live Demo ATAU YouTube" vs Code Freeze & Final Live Environment** (`hal. 23 C, E` vs `hal. 25`): Meskipun Penyisihan mengizinkan link YouTube *atau* live URL, `hal. 23 C` melarang perubahan source code setelah batas pengumpulan (`28 Des`), dan Final (`hal. 25`) menilai berjalannya fitur **tanpa error di lingkungan live** serta kesesuaian dengan karya yang dikumpulkan (`hal. 08`, `hal. 23 C`). `[OBSERVED]`
   - *Strategi ARENA:* **Wajib deploy aplikasi live yang berfungsi penuh sebelum 28 Desember 2026** dan menyerahkan live URL aktif (dapat disertai video demo YouTube sebagai penguat/cadangan bila diizinkan form). `[RECOMMENDATION]`
5. **Proposal Singkat Tanpa Batas Halaman / Format Tipografi** (`hal. 23 D`): Hanya menyebutkan format PDF dan 6 bagian isi, tanpa batas halaman, ukuran kertas, atau format margin. `[OBSERVED]`
   - *Strategi:* Susun proposal ringkas, padat bukti, berstruktur persis 6 bagian (`hal. 23 D`) dan konfirmasi ke panitia apakah ada template resmi.
6. **Status Konteks Tim (Terkonfirmasi per 2026-12-06):**
   - **Terkonfirmasi (`VERIFIED`):** Ketiga mahasiswa berasal dari perguruan tinggi yang sama dengan KTM aktif; mendaftar lewat **Batch 2** (`8–28 Des 2026`, `Rp95.000`); kapasitas **`3–8 jam/minggu per orang`** (~**27–72 jam kerja kolektif** hingga `28 Desember`); budget infrastruktur/hosting **Rp 0 (free-tier)**; subtema dievaluasi bersama pada Phase 2.
   - **Risiko Operasional Terlacak (Non-Blocking untuk Phase 2):** Daftar Batch 2 lebih awal (`8–12 Des`), wajib live deploy free-tier sebelum code freeze `28 Des`, konfirmasi CP terkait jam tutup/link submission/nama file, dan sesi transfer pemahaman kode tim untuk Q&A Final (`20%`).
