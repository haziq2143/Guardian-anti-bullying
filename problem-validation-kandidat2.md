# Problem Validation Plan — Kandidat 2 (Validitas Referensi Akademik & Integritas Sitasi Mahasiswa)

> **Phase:** 2 — Problem Discovery (`IN PROGRESS`)  
> **Scope:** Mengaudit bukti empiris, memetakan kompetitor nyata (termasuk CekSitasi, Zotero, Mendeley, Consensus, Elicit, Scite), serta menyusun validasi cepat `24–48 jam` ke populasi mahasiswa di kampus tim. **Tidak memuat ide aplikasi, fitur, arsitektur, maupun UI.**  
> **Created:** 2026-12-06  
> **Target Selesai Validasi:** **8 Desember 2026** (~`45–60 menit` per anggota tim)

---

## 1. Pemetaan Fakta Literatur vs Kompetitor vs Klaim Belum Terverifikasi

### A. Bukti Empiris Terverifikasi (`VERIFIED`)
1. **Halusinasi AI & Beban Verifikasi Dosen (`2026-01-15`):**
   - *Sumber:* Berita Edukatif S2 Pendidikan Dasar FIP UNESA — https://s2dikdas.fip.unesa.ac.id/post/halusinasi-ai-ancaman-tersembunyi-bagi-validitas-riset-mahasiswa
   - *Bukti spesifik:* Mencatat dosen muda menghabiskan waktu berjam-jam memeriksa daftar pustaka skripsi/tesis karena mahasiswa memasukkan rujukan fiktif dari AI, **serta kasus ketika nama penulis dan judul jurnal benar-benar ada tetapi isi kutipannya tidak pernah ditulis oleh penulis tersebut**.
2. **Dampak Eksperimental Paparan Kesalahan Informasi AI (`2026-04-30`):**
   - *Sumber:* Belangi dkk., *Barongko: Jurnal Ilmu Kesehatan* Vol. 4 No. 3, via Garuda Kemdiktisaintek — https://garuda.kemdiktisaintek.go.id/documents/detail/6865371
   - *Bukti spesifik:* Studi eksperimen `pretest–posttest control group` (`N = 50` mahasiswa di Universitas Nurul Hasanah Kutacane, `5 Maret–5 April 2026`) menunjukkan kelompok tugas berbasis keluaran AI yang mengandung *hallucination* mengalami **penurunan skor berpikir kritis `5,1 poin`**, sedangkan kelompok kontrol dengan keluaran AI terverifikasi **meningkat `6,6 poin`**.
3. **Kecurangan Publikasi & Jurnal Predator (`2024-05-16`):**
   - *Sumber:* Berita FISIPOL UGM — https://fisipol.ugm.ac.id/menilik-sisi-gelap-publikasi-ilmiah-melalui-praktik-kecurangan-publikasi/
   - *Bukti spesifik:* Menyatakan praktik perjokian, aktor jurnal predator, dan plagiasi telah menjamur di lingkungan akademis Indonesia (mahasiswa, dosen, peneliti).

### B. Audit Kompetitor Aktif (`VERIFIED` kecuali yang ditandai)
1. **CekSitasi (`https://ceksitasi.com/` & `https://ceksitasi.com/panduan/tools-skripsi`, update `2026-11-16`):**
   - **SUDAH ADA di pasar Indonesia** khusus untuk mahasiswa skripsi. Menempel daftar pustaka (APA, IEEE, Vancouver, Harvard, gaya Indonesia), mencocokkan ke katalog akademik (*valid / metadata beda / tidak ditemukan*), menyediakan tautan DOI/sumber, saran pengganti, serta perapian format gratis.
   - **Batasan terlihat pada FAQ (`ceksitasi.com`):** Gratis hanya untuk **3 sitasi pertama** setelah membuat akun; laporan lengkap berbayar (*Pro, bayar sekali*). Secara eksplisit menyatakan **bukan** pemeriksa isi kemiripan/kesesuaian klaim teks, dan tidak mencantumkan pemeriksaan jurnal predator / akreditasi SINTA di FAQ publik.
   - *Klaim vendor `BELUM TERVERIFIKASI INDEPENDEN`:* Klaim `50.000+ mahasiswa`, `350.000+ sitasi diperiksa`, dan `31–45%` referensi ChatGPT palsu.
2. **Zotero (`https://www.zotero.org/`):** Gratis *open-source*, mengimpor metadata langsung dari katalog resmi untuk mencegah sitasi fiktif dan memformat daftar pustaka, namun tidak memverifikasi isi klaim atau status jurnal predator pada teks hasil AI/draft manual.
3. **Consensus (`https://consensus.app/pricing/`) & Elicit (`https://elicit.com/pricing`):** Memiliki tier gratis terbatas untuk mencari klaim dari paper nyata berbasis database jurnal. *(Rincian kuota gratis terbaru & kecukupan untuk jurnal berbahasa Indonesia/SINTA belum diaudit penuh -> `BELUM TERVERIFIKASI`.)*
4. **Scite.ai (`https://scite.ai/pricing`):** Menyediakan *Smart Citations* (apakah klaim didukung atau dibantah) secara berbayar; akses halaman harga diblokir `HTTP 403` saat diaudit otomatis (`BELUM TERVERIFIKASI HARGA TERBARU`).

---

## 2. Hipotesis Akar Masalah yang Masih Bertahan (`BELUM TERBUKTI`)

Karena alat manajemen sitasi gratis (Zotero) dan alat cek keberadaan daftar pustaka lokal (CekSitasi) **sudah ada**, kita harus menguji 3 hipotesis tandingan pada mahasiswa sekitar:

- **H1 — *Instant-Output Apathy* (*Falsifier Utama*):** Mahasiswa menggunakan AI/asal ambil referensi bukan karena sulit memverifikasi, melainkan karena ingin cepat selesai dan hanya peduli bila ditegur/ditolak oleh dosen pembimbing (*low intrinsic urgency* -> jika dominan, risiko **REJECT**).
- **H2 — Friksi Verifikasi Terpecah & Kuota (*Fragmented Check Friction*):** Mahasiswa yang berniat mengecek keabsahan referensi (karena kewajiban skripsi/artikel/syarat bebas plagiasi atau takut jurnal predator/halusinasi AI) tidak tahu atau kesulitan memverifikasi kualitas jurnal (SINTA/DOAJ/predator) serta mengecek daftar pustaka panjang secara gratis di luar batas `3 sitasi` alat lokal.
- **H3 — Celah *Claim-to-Source Misattribution* (Kasus UNESA 2026):** Masalah paling menyakitkan bagi mahasiswa tingkat akhir maupun dosen pembimbing bukanlah sekadar daftar pustaka fiktif (yang sebagian sudah ditangkap cek metadata), melainkan **kutipan dalam naskah yang mengatasnamakan paper nyata padahal isi paper tersebut tidak menyatakan demikian** atau sumber primer tidak pernah benar-benar dibaca sebelum disitasi.

---

## 3. Protokol Wawancara Cepat & Netral (24–48 Jam, `N = 5–6` Mahasiswa + Opsional `1–2` Dosen/Asisten)

**Sasaran responden:** Mahasiswa yang **sedang atau baru menyusun** skripsi, tugas akhir, artikel ilmiah/PKM, atau makalah berbasis jurnal minimal 10–15 referensi dalam 3 bulan terakhir.
**Aturan pewawancara:** Dilarang menanyakan *"Apakah Anda mau aplikasi cek sitasi/jurnal predator?"* atau menyudutkan penggunaan AI. Fokus pada pengalaman kerja nyata terakhir.

1. *"Dalam tugas akhir, makalah, atau artikel ilmiah terakhir yang kamu kerjakan, berapa banyak referensi yang dipakai dan bagaimana urutan cara kamu mencari serta memilih sumbernya?"*
2. *"Selama menyusun naskah itu, alat apa saja yang kamu pakai untuk mencari referensi dan merapikan daftar pustaka — misalnya Google Scholar, Zotero, Mendeley, ChatGPT/Perplexity, CekSitasi, atau manual? Bagian mana yang paling memakan waktu?"*
3. *"Pernahkah ada referensi atau kutipan di tulisanmu yang ditolak, dicoret, atau dipertanyakan oleh dosen pembimbing atau penguji? Kalau pernah, masalah persisnya apa waktu itu dan bagaimana kamu memperbaikinya?"*
4. *"Bagaimana cara kamu memastikan suatu jurnal itu layak/terakreditasi (bukan jurnal asal-asalan atau predator) sebelum kamu kutip?"*
5. *"Kalau kamu pernah memakai AI untuk mencari sumber atau merangkum jurnal, hal spesifik apa yang pernah keliru atau bikin kamu harus cek ulang manual?"*

---

## 4. Kriteria Keputusan Gate (Stop-Loss `8 Desember 2026`)

| Pola Temuan Lapangan (`N = 5–6` Mahasiswa) | Keputusan Gate Kandidat 2 |
|---|---|
| **`>= 4/6` mahasiswa mengaku tidak pernah mengecek ulang sitasi/jurnal sebelum diminta paksa dosen, dan sudah merasa cukup dengan Google Scholar/Zotero/AI biasa (H1 dominan)** | **REJECT Kandidat 2.** Masalah bersifat motivasional/kejujuran akademik tanpa tarikan pengguna nyata. |
| **Mahasiswa hanya butuh perapian daftar pustaka/cek DOI biasa yang faktanya sudah diselesaikan gratis oleh Zotero/Mendeley atau CekSitasi (`H2` tanpa celah pembeda)** | **REJECT atau REVISI ekstrem.** Tidak cukup defensif menghadapi CekSitasi/Zotero di hadapan juri (`Orisinalitas 10%`). |
| **`>= 3/6` mahasiswa (ditambah konfirmasi friksi bimbingan/koreksi nyata) menghadapi masalah berulang yang terukur pada (a) ketidaksesuaian klaim kutipan terhadap isi sumber asli (`H3`), atau (b) verifikasi kredibilitas jurnal lokal/internasional (SINTA/DOAJ/predator) beserta audit silang naskah sebelum pengumpulan** | **TERIMA (`Problem Dossier`)** dengan framing sempit tervalidasi — lanjut menyusun Problem Dossier dan masuk gate ke Phase 3. |
