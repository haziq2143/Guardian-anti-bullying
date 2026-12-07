# Problem Validation Plan — Kandidat 1 (Revisi Pasca Red-Team)

> **Phase:** 2 — Problem Discovery (`IN PROGRESS`)  
> **Scope:** Menguji hipotesis akar masalah pasca-keputusan `REVISE` (framing awal kalkulator HPP umum sudah ditolak). **Dokumen ini tidak berisi ide produk, fitur, arsitektur, maupun UI.**  
> **Created:** 2026-12-06  
> **Target Batas Validasi:** Maksimal **9 Desember 2026** (agar masih menyisakan cukup waktu dari kapasitas `27–72 jam` kolektif menuju code freeze `28 Desember 2026`).

---

## 1. Pemetaan Status Klaim: Bukti Literatur vs Inferensi vs Hipotesis

### A. Bukti Literatur (`VERIFIED`)
1. Studi kasus warung nasi kuning di Bojonegoro menghitung HPP secara konvensional tanpa metode rinci (*full costing*) — Azizah & Cahyani, *Kompeten* Vol. 2 No. 5 (Maret 2024, https://jurnal.penerbitseval.com/jurnal/index.php/kompeten/article/view/110, DOI: `10.57141/kompeten.v2i5.110`).
2. Pelaku UMKM kuliner di Kel. Bengkong Sadai Batam cenderung menetapkan harga jual berdasarkan estimasi tanpa perhitungan akuntansi HPP — Mustika dkk., *I-Com* (30 Maret 2024, https://garuda.kemdiktisaintek.go.id/documents/detail/3963099).
3. Sebagian besar UMKM kuliner sasaran pengabdian masih kesulitan menghitung HPP sebagai dasar penetapan harga jual — Priyastiwi dkk., *JPM Widya Wiwaha* Vol. 3 No. 3 (5 Oktober 2025, http://jurnal.stieww.ac.id/index.php/jpm/article/view/1349, DOI: `10.32477/jpm.v3i3.1349`).
4. Kendala utama adopsi digital usaha mikro-kecil meliputi keterbatasan perangkat dan biaya internet mahal — Katadata (20 Februari 2026, https://databoks.katadata.co.id/teknologi-telekomunikasi/statistik/6997d06f65264/kendala-usaha-mikro-kecil-ri-dalam-melakukan-adopsi-digital); *rincian persentase survei BI di balik paywall masih berstatus `BELUM TERVERIFIKASI`*.
5. Alat bantu hitung HPP resep, *yield*, sub-resep, dan margin untuk UMKM kuliner Indonesia **sudah tersedia** gratis maupun sekali bayar (`TareKit Free Rp 0/bln` di https://tarekit.com/harga; `KalKuliner Rp119rb–149rb` di https://kalkuliner.id/; `Olsera` di https://crm.olsera.co.id/knowledge-base/article/cara-menggunakan-bahan-resep; `Majoo Advance+` di https://majoo.id/harga).

### B. Inferensi (Belum Dibuktikan sebagai Penyebab Utama di Lapangan)
1. Karena TareKit menyediakan paket `Rp 0` selamanya dengan cakupan `34` bahan dan `23` resep, hambatan adopsi pada segmen mikro kemungkinan **bukan** semata karena tidak adanya software HPP murah.
2. Karena jurnal pengabdian 2024–2025 menyelesaikan masalah lewat pelatihan/pendampingan manusia, sebagian besar kendala bisa bersumber dari pengetahuan dasar dan kebiasaan operasional, bukan kekurangan alat hitung.

### C. Hipotesis Akar Masalah yang Masih Bertahan (`BELUM TERBUKTI`)

- **H1 — Friksi Data Hulu & Dapur Non-Baku (*Unstandardized Input Friction*):**
  Pelaku UMKM kuliner mikro gagal memakai alat HPP apa pun bukan karena rumusnya sulit, melainkan karena bahan dibeli di pasar tanpa nota berbobot satuan baku (mis. *"1 ikat"*, *"1 kantong Rp15.000"*) dan proses memasak memakai takaran kira-kira tanpa timbangan, serta biaya gas/listrik bercampur dengan dapur rumah tangga.
- **H2 — Harga Terkunci Pasar & Urgensi Rendah (*Market-Capped Pricing / Falsifier Utama*):**
  Pelaku UMKM mikro sebenarnya sadar harga bahan naik, tetapi merasa harga jual terkunci oleh daya beli sekitar dan kompetitor (*price ceiling*), sehingga memilih menyesuaikan porsi/bahan secara intuitif dan tidak merasa perlu menghitung HPP presisi secara berkala.
- **H3 — Gap Kesadaran Biaya Tersembunyi (*Hidden-Cost & Knowledge Gap*):**
  Pelaku usaha tidak menyadari komponen biaya tertentu yang menggerus laba (seperti potongan/promo aplikasi pesan-antar, susut/yield bahan, kemasan, dan biaya tenaga kerja sendiri) serta belum mengenal alat hitung gratis yang sudah ada.
- **H4 — Keterputusan Pembaruan Berkala pada Usaha Terstruktur Ringan (*Re-pricing & Multi-Channel Lag*):**
  Pelaku usaha kuliner skala mikro-menengah yang sebenarnya *sudah* memiliki takaran/catatan modal awal hanya menghitung HPP sekali saat merintis menu, lalu berhenti memperbarui ketika harga bahan volatil atau biaya kanal penjualan berubah karena proses hitung ulang/sinkronisasi terasa memakan waktu di sela operasional.

---

## 2. Bukti Lapangan Minimum untuk Membedakan H1–H4

Target sampel minimum: **5–6 pelaku UMKM kuliner berbeda** (variasi: warung/gerobakan, kedai kopi/minuman kekinian, dan usaha katering/penjual aktif di aplikasi pesan-antar online).

| Pembeda | Bukti Observasi / Fakta Masa Lalu yang Dicari |
|---|---|
| **Memisahkan H1 vs H4** | Bukti belanja 7 hari terakhir (apakah ada nota dengan berat/harga per kg, atau hanya angka total belanja tanpa bobot) dan cara menakar resep saat produksi (timbangan/gelas ukur vs kira-kira). |
| **Memisahkan H2 vs H3** | Keputusan nyata pada lonjakan harga bahan terakhir dalam 1–3 bulan: apakah harga tetap karena yakin masih untung (*tidak sadar rugi -> H3*), atau sengaja menahan harga karena takut sepi dan tidak peduli angka detail HPP (*H2*). |
| **Memisahkan H3 (One-Off) vs Kebutuhan Berkelanjutan (H4)** | Riwayat alat yang pernah dicoba (buku tulis, Excel, POS, kalkulator HPP); jika pernah menghitung modal, kapan terakhir diperbarui dan mengapa berhenti memperbaruinya. |

---

## 3. Protokol Wawancara Netral (Tidak Leading)

**Aturan pewawancara:** Jangan menyebut kata *"HPP"*, *"aplikasi"*, *"software"*, atau menawarkan solusi apa pun sebelum responden selesai bercerita. Gali fakta kejadian 7–90 hari terakhir, bukan opini masa depan (*"apakah Anda mau pakai..."* dilarang). Durasi target: `10–15 menit` per responden.

1. **Konteks Produk & Kanal:** *"Sehari-hari menu apa yang paling laku di sini, dan pembelinya lebih banyak beli langsung, pesan lewat WhatsApp, atau lewat ojek online?"*
2. **Rekonstruksi Penetapan Harga Terakhir:** *"Waktu terakhir kali Anda menentukan harga jual satu menu baru atau mengubah harga menu, langkah apa persisnya yang Anda lakukan? Boleh ceritakan urutannya dari awal sampai ketemu angka harga jualnya?"*
3. **Alur Belanja & Takaran Dapur:** *"Kalau belanja bahan baku beberapa hari terakhir, catatannya atau struknya biasanya seperti apa? Lalu waktu memasak atau meracik per porsi, bagaimana caranya menjaga supaya takarannya sama?"*
4. **Kejadian Kenaikan Harga Bahan Terakhir:** *"Dalam 1–3 bulan terakhir, bahan apa yang harganya paling terasa naik? Waktu itu terjadi, perubahan apa yang akhirnya Anda lakukan di usaha Anda, dan bagaimana Anda memastikan menu tersebut tidak rugi?"*
5. **Pengeluaran yang Diperhitungkan (Tanpa Daftar Ceklist):** *"Dari uang hasil jual 1 porsi menu terlaris Anda hari ini, pengeluaran apa saja yang biasa Anda sisihkan sebelum sisanya dianggap sebagai keuntungan?"*
6. **Riwayat Cara/Alat Pencatatan:** *"Sejauh ini, cara atau alat apa saja yang pernah Anda pakai untuk mencatat belanja atau menghitung modal — misalnya ingatan saja, buku tulis, kalkulator HP, Excel, atau aplikasi tertentu? Mana yang masih dipakai sampai sekarang dan mana yang sempat dicoba lalu ditinggalkan?"*

---

## 4. Kriteria Terima, Revisi, atau Tolak Hipotesis (Stop-Loss Rules)

| Kondisi Hasil Lapangan (`N = 5–6`) | Keputusan pada Hipotesis & Kandidat 1 |
|---|---|
| **`>= 4/6` responden sadar margin tertekan tetapi tidak merasa butuh tahu angka modal rinci (harga terkunci pasar & puas perkiraan intuitif — H2 dominan)** | **TOLAK H1/H3/H4 & REJECT KANDIDAT 1.** Masalah bukan di ranah web app; hentikan jalur UMKM kuliner dan alihkan waktu tersisa ke ruang masalah lain. |
| **`>= 4/6` responden tidak menimbang resep & belanja tanpa nota satuan baku, sekaligus tidak rutin membuka catatan harian (H1 dominan)** | **TERIMA H1, TOLAK H4.** Jangan lanjutkan dengan problem framing input resep/harga manual; evaluasi apakah ada titik friksi lain yang benar-benar tidak butuh penimbangan/pencatatan harian, atau **REJECT Kandidat 1**. |
| **`>= 4/6` responden ternyata hanya butuh bantuan menghitung modal 1 kali saat awal usaha atau edukasi komponen biaya (H3 *one-off*)** | **TERIMA H3 (sebagai isu edukasi), REJECT untuk aplikasi web berulang** jika tidak ada kebutuhan penggunaan berulang yang kuat untuk bobot `Fungsionalitas (30%)`. |
| **Ditemukan klaster jelas (`>= 3` responden dengan profil mirip, mis. penjual dengan varian/kanal pesan-antar) yang sudah punya takaran dasar/catatan awal tetapi macet saat memperbarui perubahan biaya/promo berkala, dan belum tertangani alat yang mereka kenal (H4 tervalidasi)** | **TERIMA H4 (dan REVISI sempit segmentasi Kandidat 1)** -> lanjut menyusun **Problem Dossier** khusus segmen tervalidasi tersebut sebelum masuk ke Phase 3. |

---

## 5. Evaluasi Realistis Akses Pengguna & Waktu Tim

- **Sisa Waktu & Kapasitas:** Dari `2026-12-06` ke `2026-12-28` tersisa `22 hari` dengan total `~27–72 jam kerja kolektif` (`3–8 jam/minggu per orang` × 3 orang), sekaligus menjalankan pendaftaran Batch 2 (`8–28 Des`).
- **Anggaran Waktu Validasi:** Wawancara `6` responden bila dibagi rata (`2` responden per anggota × `~1,5–2 jam` termasuk rekap fakta mentah) memakan `~4,5–6 jam kolektif` (~8–20% dari total kapasitas 3 minggu). **Masih realistis HANYA JIKA selesai paling lambat `9 Desember 2026`.**
- **Risiko Kritis:**
  - Jika hingga `9 Desember` wawancara belum terlaksana atau sampel menunjukkan **H2 (Reject)**, sisa waktu menuju `28 Desember` akan tertekan jika harus memulai validasi baru dari nol di domain lain.
  - Tidak boleh melewati batas `9 Desember` untuk Problem Discovery jika tim ingin menjaga waktu Development, Live Deploy (`Rp 0`), QA fresh-clone `README.md`, dan Proposal PDF 6 bagian.
