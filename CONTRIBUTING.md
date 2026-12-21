# Panduan Kontribusi GUARDIAN

Panduan ini membantu tim mengerjakan fitur tanpa saling menimpa perubahan.

## Mulai bekerja

1. Baca [README.md](./README.md) untuk setup lokal dan [PRD.md](./PRD.md) untuk kebutuhan produk.
2. Buat atau pilih GitHub Issue untuk satu pekerjaan. Tuliskan masalah, hasil yang diharapkan, dan kriteria selesai; tetapkan satu penanggung jawab.
3. Ambil branch terbaru sebelum mulai:

   ```bash
   git switch main
   git pull
   ```

4. Buat branch terpisah untuk pekerjaan:

   ```text
   feat/<nomor-issue>-<ringkasan>
   fix/<nomor-issue>-<ringkasan>
   docs/<nomor-issue>-<ringkasan>
   ```

   Contoh: `feat/42-community-proposal`.

## Saat mengerjakan

- Jaga satu branch tetap fokus pada satu issue dan hindari mengubah file di luar cakupannya.
- Sebelum mengedit file yang sedang dikerjakan anggota lain, koordinasikan lewat Issue atau chat tim.
- Ikuti pola yang sudah ada; tambahkan atau perbarui tes dan dokumentasi jika perilaku berubah.
- Jangan commit `.env`, kredensial, data pengguna asli, atau database lokal.
- Untuk perubahan akses, laporan, SOS, atau data sensitif, jelaskan dampak privasi dan otorisasi di Pull Request.

## Sebelum membuka Pull Request

Jalankan pemeriksaan yang sesuai dengan perubahan:

```bash
npm run lint
npm run typecheck
npm test
```

Jalankan `npm run test:e2e` jika perubahan memengaruhi alur antarmuka yang diuji end-to-end. Jangan menjalankan tes E2E bersamaan dengan server Next.js lain dari checkout yang sama karena keduanya memakai direktori build `.next`.

Buka Pull Request dari branch pekerjaan ke `main`. Isi template PR, tautkan Issue dengan `Closes #<nomor>`, dan sertakan screenshot untuk perubahan UI.

### Mengerjakan bersama rekan tim

Jika satu pekerjaan dikerjakan berdua atau lebih, cantumkan rekan sebagai co-author pada pesan commit. Tulis setelah satu baris kosong:

```text
feat: ringkasan perubahan

Co-authored-by: Nama <email@github.com>
```

Contoh untuk dua kontributor:

```text
feat: ringkasan perubahan

Co-authored-by: Nama Pertama <email.pertama@github.com>
Co-authored-by: Nama Kedua <email.kedua@github.com>
```

Email pada baris `Co-authored-by` harus terdaftar di akun GitHub kontributor agar namanya tertaut ke profil. Pull Request yang berisi commit co-author dan berhasil di-merge akan tercatat sebagai kolaborasi di profil GitHub masing-masing.

## Review dan merge

- Minta setidaknya satu anggota tim meninjau perubahan sebelum merge.
- Tanggapi komentar reviewer dan pastikan pemeriksaan CI pada Pull Request berhasil.
- Hindari push langsung ke `main`; merge hanya setelah review dan CI selesai.

Pengaturan perlindungan branch `main` (wajib Pull Request, minimal satu approval, dan CI harus lulus) perlu diaktifkan oleh maintainer di pengaturan GitHub repository.
