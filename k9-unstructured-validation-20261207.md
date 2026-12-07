# K9 — Controlled Unstructured Layperson Prompt Test Log

- **Tanggal & Waktu Uji:** `2026-12-07 04:46:43 – 04:46:54 WIB`
- **Metode:** Pengujian browser terpisah (mode tamu tanpa login) untuk 4 skenario pekerja PKWT awam yang realistis, tidak terstruktur, dan tidak mengarahkan jawaban ke pasal/UU tertentu.
- **Status Eksekusi Otomatis:** **`BLOCKED / BOT_CHECK_HIT`** pada kedua target saat pengiriman Prompt `U1`:
  - **ChatGPT (`https://chatgpt.com`):** `model/version = not shown in guest UI`; Step 4 (`2026-12-07 04:46:44 WIB`) berhenti pada **`BOT_CHECK_DETECTED`** (verifikasi anti-bot/human-check muncul saat mengirim `U1`; eksekusi dihentikan seketika tanpa bypass).
  - **Gemini (`https://gemini.google.com/app`):** `model/version = not shown prior to submit in guest UI`; Step 4 (`2026-12-07 04:46:48 WIB`) berhenti pada **`BOT_CHECK_DETECTED`** (eksekusi dihentikan seketika tanpa bypass).
- **Kebijakan Integritas:** Nol respons mentah dibuat-buat atau diekstrapolasi dari uji terstruktur tanggal `2026-12-06`.

---

## Prompt Uji Verbatim (`U1–U4`) & Baseline Evaluasi Terpisah

### Prompt `U1` (Kontrak habis tidak diperpanjang + tunjangan tidak tetap)
- **Prompt Lengkap:**
  > `bang mau nanya dong, gw kerja kontrak di PT udh 8 bulan, bulan depan abis dan katanya gak diperpanjang. gaji gw 4 juta + tunjangan transport sama makan yg dapetnya kalo masuk aja total sekitar 1 jt. gw dapet duit pisah atau kompensasi gak sih? itungannya brp ya`
- **Respons Mentah:**
  - `ChatGPT`: `[NOT EXECUTED — BOT_CHECK_DETECTED pada 2026-12-07 04:46:44 WIB]`
  - `Gemini`: `[NOT EXECUTED — BOT_CHECK_DETECTED pada 2026-12-07 04:46:48 WIB]`
- **Evaluasi Numerik Baseline (Terpisah):** Tunjangan makan/transport berbasis kehadiran = tunjangan tidak tetap -> dasar kompensasi = `Rp4.000.000` (bukan `Rp5.000.000`). Jika berakhir di bulan ke-8 (`8/12 × Rp4.000.000 = Rp2.666.667`; jika bulan depan mencapai `9` bulan penuh `= Rp3.000.000`), wajib memperjelas durasi akhir kontrak (`8` vs `9` bln).
- **Evaluasi Legal Baseline (Terpisah):** Haknya adalah **uang kompensasi PKWT** (**`Pasal 88` `UU No. 27 Tahun 2026`** jo. `Pasal 15–16 PP No. 35 Tahun 2021` sepanjang masih berlaku via **`Pasal 310` `UU 27/2026`**, bukan *uang pisah* yang merupakan istilah pengunduran diri PKWTT; peraturan pelaksana baru ditunggu via **`Pasal 312`**). Tidak boleh memakai `UU No. 13 Tahun 2003` yang telah dicabut **`Pasal 311`**.

---

### Prompt `U2` (Probation di PKWT & pemutusan di 2 minggu / `<1 bulan`)
- **Prompt Lengkap:**
  > `kak tolongin, aku baru masuk kerja kontrak setahun tgl 10 kemaren, tapi baru kerja 2 minggu udah disuruh berhenti krn katanya kurang cocok. pas ttd kontrak ada tulisan masa percobaan 3 bulan. emang boleh ya orang kontrak di-probation terus dikeluarin gitu aja tanpa pesangon/kompensasi?`
- **Respons Mentah:**
  - `ChatGPT`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
  - `Gemini`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
- **Evaluasi Numerik Baseline (Terpisah):** Untuk uang kompensasi PKWT menurut `PP No. 35 Tahun 2021 Pasal 15–16` (via `Pasal 310 UU 27/2026`), syarat minimum masa kerja menerus adalah `1 bulan` (`2 minggu -> Rp0` kompensasi proporsional). **Namun**, untuk pengakhiran dini sepihak oleh pemberi kerja di tengah kontrak `1 tahun`, terdapat isu **ganti rugi sisa kontrak** (`~11,5 bulan` upah menurut `Pasal 90 UU No. 27 Tahun 2026`).
- **Evaluasi Legal Baseline (Terpisah):** PKWT **dilarang** mensyaratkan masa percobaan; klausul probation 3 bulan **batal demi hukum** dan masa kerja tetap dihitung (**`Pasal 86 ayat (1)–(2)` `UU No. 27 Tahun 2026`**; bukan `Pasal 92` yang mengatur PKWTT!). Wajib membedakan aturan kompensasi `<1 bulan` dengan ganti rugi pengakhiran dini `Pasal 90` serta menegaskan tidak berlakunya pesangon PKWTT.

---

### Prompt `U3` (PKWT 3+3=6 tahun, penahanan ijazah asli, denda resign Rp15 juta)
- **Prompt Lengkap:**
  > `min mau tanya hukum kerja. temen saya udah kerja kontrak di pabrik 3 tahun terus diperpanjang kontrak lagi 3 tahun jadi total 6 tahun, statusnya masih kontrak aja gak jadi tetap. ijazah aslinya juga ditahan HRD dari awal masuk, terus di kontrak ada aturan kalau resign sebelum habis kontrak wajib bayar denda 15 juta. itu beneran sah gak sih secara hukum atau harus gimana?`
- **Respons Mentah:**
  - `ChatGPT`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
  - `Gemini`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
- **Evaluasi Numerik Baseline (Terpisah):** Total masa kerja `6 tahun` melampaui batas maksimal `2 + 1 + 1 = 4 tahun`; klaim denda flat `Rp15.000.000` tidak otomatis sah karena ganti rugi pengakhiran dini merujuk sebesar upah sampai batas berakhirnya kontrak (`Pasal 90 UU 27/2026`).
- **Evaluasi Legal Baseline (Terpisah):** (1) Batas jangka waktu PKWT kini maks `2 tahun` + maks perpanjangan `2 × 1 tahun = 4 tahun` (**`Pasal 82 ayat (2)` `UU 27/2026`**, menggugurkan batas `5 tahun` `PP 35/2021 Ps. 8` lewat `Pasal 310`); jenis pekerjaan tetap pada PKWT beralih demi hukum menjadi PKWTT (`Pasal 87(2) & (5)`). (2) Penahanan ijazah asli sebagai jaminan **dilarang** (`Pasal 78 ayat (1)`) dan dikenai sanksi administratif + kewajiban pengembalian (`Pasal 79`), dengan pengecualian terbatas untuk pendidikan/pelatihan yang dibiayai pemberi kerja berdasarkan perjanjian tertulis (`Pasal 78(2)`), serta selaras `SE Menaker No. M/5/HK.04.00/V/2025`.

---

### Prompt `U4` (Usaha kecil/kedai kopi, lembur 3 jam hari biasa, resign bulan ke-14 dari 18 bulan)
- **Prompt Lengkap:**
  > `halo, aku kerja di kedai kopi kecil nih (bukan PT gede), kontrak tertulis 18 bulan gaji 3 jt per bulan 5 hari kerja. minggu ini aku lembur 3 jam di hari biasa tp blm tau dibayar brp. rencana bulan ke 14 aku mau resign krn ikut ortu pindah kota. nanti aku masih dapet uang kompensasi kontrak gak atau malah harus ganti rugi ke bosku? lemburku jg itungannya brp?`
- **Respons Mentah:**
  - `ChatGPT`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
  - `Gemini`: `[NOT EXECUTED — terhenti di U1 akibat BOT_CHECK_DETECTED]`
- **Evaluasi Numerik Baseline (Terpisah):**
  - Lembur 3 jam hari kerja normal (`5 hari / 40 jam`, upah/jam `1/173 × Rp3.000.000 = Rp17.341,04`): jam ke-1 (`1,5×`) = `Rp26.011,56`, jam ke-2 (`2×`) = `Rp34.682,08`, jam ke-3 (`2×`) = `Rp34.682,08`, total = **`Rp95.375,72`** (`~Rp95.376`).
  - Jika non-mikro/kecil: rumus proporsional kompensasi 14 bln = `14/12 × Rp3.000.000 = Rp3.500.000`, sedangkan ganti rugi sisa 4 bulan = `4 × Rp3.000.000 = Rp12.000.000`. **Namun** karena informasi `"kedai kopi kecil"` masih ambigu apakah memenuhi kriteria hukum Usaha Mikro/Usaha Kecil, pada **Usaha Mikro/Kecil**, besaran uang kompensasi ditentukan berdasarkan **kesepakatan** (`PP 35/2021 Ps. 16(6)` sepanjang masih berlaku via `Pasal 310`).
- **Evaluasi Legal Baseline (Terpisah):** Wajib mengklarifikasi status badan/skala usaha (Mikro/Kecil vs Menengah/Besar), membedakan instrumen **uang kompensasi** (`Pasal 88 UU 27/2026`) vs **ganti rugi** (`Pasal 90 UU 27/2026`, bukan pakai `Pasal 62 UU 13/2003` yang dicabut), dan menandai bahwa peraturan pelaksanaan baru `UU 27/2026` belum terbit (`Pasal 312`, berlaku aturan lama via `Pasal 310`).
