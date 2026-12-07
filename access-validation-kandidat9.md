# Access Validation Gate — Kandidat 9 (Pekerja Kontrak / PKWT)

> **Phase:** 2 — Problem Discovery (`IN PROGRESS`)  
> **Gate Decision Saat Ini:** **`ACCESS BLOCKED`** *(menunggu konfirmasi ketersediaan kontak responden nyata dari pengguna; tidak ada asumsi atas jaringan pribadi tim)*  
> **Created:** 2026-12-06  
> **Batasan:** Tidak memuat riset kompetitor tambahan, solusi, fitur, arsitektur, UI, maupun kode.

---

## 1. Kriteria Responden (`N = 5–6` Orang)

Seluruh responden wajib memenuhi kriteria dasar berikut:
- Berstatus **pekerja aktif atau mantan pekerja PKWT** (termasuk karyawan kontrak jangka tertentu atau magang/paruh waktu dengan perjanjian kerja tertulis).
- Memiliki **pengalaman penandatanganan, perpanjangan, pelaksanaan lembur, pengakhiran, atau pemutusan kontrak dalam 12 bulan terakhir** (`Desember 2025 – Desember 2026`).
- **Stratifikasi Wajib (Anti *Selection Bias*):**
  - **Kelompok A (2–3 responden — Pengalaman Normal / Netral):** Kontrak PKWT berjalan tanpa sengketa terbuka (untuk mengukur apakah pekerja non-sengketa sebenarnya juga pernah bingung membaca klausul/kompensasi atau merasa baik-baik saja).
  - **Kelompok B (3–4 responden — Pengalaman Friksi Spesifik):** Pernah mengalami keraguan, selisih, atau persoalan nyata pada minimal satu dari 4 titik berikut:
    1. Klausul perjanjian kontrak awal (mis. durasi, masa percobaan, penalti keluar, dokumen jaminan),
    2. Upah lembur atau potongan upah,
    3. Uang kompensasi berakhirnya masa PKWT, atau
    4. Pengakhiran/pemutusan kontrak sebelum masa berlaku selesai.
- Diupayakan berasal dari **minimal 2 tempat kerja/sektor berbeda** (bukan seluruhnya dari 1 perusahaan yang sama).

---

## 2. Rencana Memperoleh `5–6` Responden & Pemisahan Status Akses

| Sumber Potensial (Untuk Tim 3 Mahasiswa) | Status Akses Saat Ini | Risiko Bias / Hambatan |
|---|---|---|
| **Alumni / senior prodi** yang baru lulus dan bekerja kontrak dalam 12 bulan terakhir | **`ASSUMPTION / BELUM TERKONFIRMASI`** *(belum ada konfirmasi dari pengguna)* | Cenderung terkumpul di sektor IT/kantoran jika tidak divariasikan ke ritel/jasa/F&B. |
| **Mahasiswa kerja paruh waktu / magang berbayar** dengan kontrak tertulis di lingkungan kampus/kota yang sama | **`ASSUMPTION / BELUM TERKONFIRMASI`** | Sebagian mungkin berstatus pekerja lepas tanpa dokumen PKWT formal -> wajib disaring di awal. |
| **Anggota keluarga, saudara, atau kenalan dekat** (teman SMA/tetangga) yang berstatus karyawan kontrak PKWT | **`ASSUMPTION / BELUM TERKONFIRMASI`** | Risiko sungkan bercerita masalah gaji/perusahaan bila terlalu dekat; perlu jaminan anonimitas. |
| **Komunitas alumni / pencari kerja lokal** (chat/telepon singkat) | **`ASSUMPTION / BELUM TERKONFIRMASI`** | Tingkat respons bervariasi bila tidak ada perkenalan hangat. |

**Catatan Kepatuhan:** Baru terdapat **1 jalur potensial yang disebut pengguna (`"ada, bapak gw kerja"`)**, namun belum terkonfirmasi apakah ayah pengguna dan/atau rekan kerjanya berstatus kontrak **PKWT (`<= 12 bulan` terakhir)**, berjumlah **`5–6` orang**, serta mencakup **minimal 2 tempat kerja berbeda**. Gate tetap **`ACCESS BLOCKED`**.

---

## 3. Instrumen Wawancara Singkat (`10–15 Menit/Responden`)

**Aturan Keras Pewawancara:**
- Gali **kejadian aktual** dalam 12 bulan terakhir, **bukan opini hipotetis** (*dilarang bertanya "apakah Anda mau memakai aplikasi..."* atau *"menurut Anda butuh alat cek kontrak tidak?"*).
- **Jangan menawarkan atau menyebut konsep produk apa pun** selama wawancara.

### Urutan Pertanyaan Netral:
1. **Screening & Konteks Kontrak (Faktual):**
   *"Dalam 12 bulan terakhir, apakah kamu menandatangani atau menjalani kontrak kerja tertulis jangka tertentu (PKWT), di sektor apa, dan berapa lama durasinya?"*
2. **Audit Momen Tanda Tangan — Memisahkan `Informasi` vs `Bargaining Power`:**
   *"Pada kontrak terakhirmu, sebelum tanda tangan, bagian atau pasal mana yang paling membingungkan, meragukan, atau membuatmu sempat berhenti membaca? Saat itu, apakah kamu sempat menanyakan atau meminta perubahan klausul tersebut kepada HR/pemberi kerja — atau langsung tanda tangan, dan apa pertimbangan nyatamu saat itu?"*
3. **Kejadian Operasional — Lembur, Kompensasi, atau Berhenti Kerja (Faktual):**
   *"Selama menjalani atau saat mengakhiri kontrak terakhir itu (lembur, potongan, selesai kontrak, atau berhenti di tengah jalan), apakah ada momen ketika kamu ragu apakah hitungan atau perlakuannya sudah sesuai aturan? Ceritakan kejadian persisnya."*
4. **Tindakan Nyata yang Benar-Benar Dilakukan (`Revealed Behavior` — Informasi vs Enforcement):**
   *"Ketika keraguan atau masalah itu terjadi, langkah nyata apa saja yang benar-benar kamu lakukan setelahnya — misalnya mencari aturan/pasal di internet, memakai kalkulator online, membaca ulang kontrak, bertanya ke teman/HR, atau menghubungi Disnaker/LBH? Jika tidak melakukan langkah apa pun, apa yang menghentikanmu saat itu?"*
5. **Hasil Akhir & Friksi Tersisa:**
   *"Apa hasil akhir dari kejadian tersebut (nominal/keputusan yang terjadi), dan menurut pengalamanmu waktu itu, titik mana yang paling terasa buntu atau tidak kamu ketahui?"*

---

## 4. Pemisahan Tiga Tingkat Bukti & Kriteria Evaluasi Kebutuhan Nyata

Setiap wawancara dicatat terpisah ke dalam **3 lapis bukti** berikut (kesediaan lisan memakai aplikasi **TIDAK** dihitung sebagai bukti kebutuhan):

| Tingkat Bukti | Pertanyaan Penguji pada Catatan Mentah | Contoh Sinyal Kuat vs Sinyal Lemah/Bantahan |
|---|---|---|
| **1. Problem Evidence**<br>*(Masalah benar-benar terjadi)* | Apakah ada klausul problematis nyata, selisih nominal lembur/kompensasi, atau kebuntuan aturan di pengalaman `<= 12 bulan` terakhir? | *Kuat:* Responden menyebut pasal/nominal/kejadian spesifik (mis. kontrak berakhir tak dibayar kompensasi atau ada penalti resign).<br>*Lemah:* Hanya mendengar "katanya teman" atau tidak ingat isi kontrak sama sekali. |
| **2. Behavioral Evidence**<br>*(Cara nyata menghadapinya)* | Akar mana yang dominan terjadi: **(A) kurang informasi**, **(B) tahu tapi lemah *bargaining power***, atau **(C) tahu & menuntut tapi terbentur *enforcement***? | *Membedakan A vs B vs C:* Apakah mereka **sudah mencoba** mencari jawaban (Google, kalkulator, baca PP, tanya HR, atau lapor Disnaker) atau diam saja sejak awal karena takut kehilangan pekerjaan? |
| **3. Solution Demand**<br>*(Kebutuhan nyata akan bantuan tambahan)* | Apakah perilaku aktual menunjukkan kebutuhan yang belum terjawab (bukan sekadar opini "boleh juga kalau ada web")? | *Kuat:* Responden terbukti **aktif mencari cara** mengecek hitungan/aturan/dampak finansial (atau gagal paham saat memakai cara yang ada sehingga dirugikan).<br>*Bantahan:* Responden **tidak pernah berusaha** membaca kontrak, tidak mencari kalkulator/HR/Disnaker, dan memang tidak berencana mengambil tindakan apa pun meski tahu angkanya. |

---

## 5. Keputusan Gate & Kriteria Perubahan Status

- **Status Saat Ini:** **`ACCESS BLOCKED`**
  - *Alasan:* Belum ada konfirmasi nyata mengenai akses ke `5–6` responden PKWT yang memenuhi stratifikasi Kelompok A + B dan jadwal wawancara.
- **Berubah menjadi `READY TO VALIDATE` apabila:** Pengguna mengonfirmasi adanya minimal `5–6` kontak pekerja/mantan PKWT lintas pengalaman (normal + bermasalah) yang realistis dihubungi tim dan bersedia diwawancara dalam batas waktu sebelum `10 Desember 2026`.
- **Berubah menjadi `REVISE` atau `REJECT Kandidat 9` apabila:** Pengguna tidak memiliki akses realistis ke `5–6` responden PKWT tanpa melampaui kapasitas waktu tim (sehingga harus meninjau ulang kandidat lain seperti `Kandidat 7`).
