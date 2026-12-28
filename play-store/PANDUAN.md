# Panduan rilis Play Store: Mikala Klien & Mikala Mitra

Kerjakan berurutan. Tahap 3 ke bawah diulang untuk setiap apps.

## Tahap 1. Buat akun Play Console (organisasi)

Buka https://play.google.com/console/signup dan pilih **An organization**.

Siapkan:

- [ ] Akun Google milik perusahaan (jangan akun pribadi karyawan, karena akun ini jadi pemilik apps). Aktifkan verifikasi 2 langkah.
- [ ] Nomor D-U-N-S
- [ ] Nama dan alamat PT **sama persis** dengan yang tercatat di D&B, termasuk singkatan dan tanda baca. Kalau beda, verifikasi gagal.
- [ ] Kartu debit/kredit untuk biaya pendaftaran US$25, sekali bayar
- [ ] Nomor telepon kantor dan website: https://mikalaglobalmedika.com
- [ ] Nama, email, dan HP kontak (untuk Google)
- [ ] Email dan HP developer (**tampil ke publik**), misalnya apps@mikalaglobalmedika.com
- [ ] Dokumen resmi PT (NIB, akta, NPWP) untuk jaga-jaga kalau diminta

Email dan HP diverifikasi dengan kode OTP. Nama PT, alamat, nomor D-U-N-S, email, dan HP developer akan tampil di Play Store.

## Tahap 2. Tunggu verifikasi

Google memeriksa data PT. Apps belum bisa terbit sebelum ini selesai. Pantau email kontak.

Akun organisasi tidak terkena syarat 12 penguji selama 14 hari; itu untuk akun personal.

## Tahap 3. Buat apps

**Create app**, lalu isi:

| Kolom | Klien | Mitra |
|---|---|---|
| App name | Mikala Klien | Mikala Mitra |
| Default language | Indonesian (id) | Indonesian (id) |
| App or game | App | App |
| Free or paid | Free | Free |

Package name terisi dari file AAB dan **tidak bisa diganti lagi**: `com.mikalaglobalmedika.klien` dan `com.mikalaglobalmedika.mitra`.

## Tahap 4. Internal testing dulu

1. **Test and release → Testing → Internal testing → Create new release**.
2. Setujui Play App Signing, lalu upload file `.aab`.
3. Tambahkan email Google 3–5 staf sebagai penguji, lalu bagikan link undangannya.
4. Hapus dulu APK lama di HP penguji. Tanda tangan versi Play Store berbeda, jadi tidak bisa menimpa APK lama.
5. Cek: login, notifikasi masuk, semua menu, tombol Hapus Akun, ikon.

## Tahap 5. App content

| Formulir | Isi |
|---|---|
| Privacy policy | https://mikalaglobalmedika.com/kebijakan-privasi |
| Ads | Tidak ada iklan |
| App access | Pilih "All or some functionality is restricted", lalu isi akun tes (lihat bawah) |
| Target audience | 18 tahun ke atas saja |
| Content rating | Isi kuesioner sesuai keadaan; tidak ada kekerasan, judi, atau konten dewasa |
| Data safety | Lihat bawah |
| Health apps | Wajib diisi. Pilih fitur yang sesuai layanan kesehatan/perawatan. Bukan alat medis |
| Government / Financial features | Government: tidak. Financial: periksa pilihannya. Apps Mitra punya pengajuan **Kasbon** (uang muka gaji karyawan, bukan pinjaman ke publik); jawab apa adanya |

### Akun tes untuk reviewer Google

Buat **satu akun klien tes dan satu akun mitra tes** dengan data karangan. Jangan pakai akun klien atau mitra asli.
Isi contoh pasien, layanan, tagihan, tugas, dan gaji supaya menunya tidak kosong. Akun ini harus tetap aktif, karena reviewer bisa login lagi setiap ada update.

### Data safety

- Data dikumpulkan: **Ya**
- Terenkripsi saat dikirim: **Ya** (HTTPS)
- Pengguna bisa minta hapus data: **Ya**, https://mikalaglobalmedika.com/hapus-akun
- Tujuan: App functionality dan Account management. Tidak ada iklan maupun analitik.
- "Shared": pengiriman ke penyedia layanan (server, Expo, Firebase) tidak dihitung sebagai berbagi. Data pasien yang dilihat Mitra yang bertugas perlu dinilai di formulirnya.

| Jenis data | Klien | Mitra |
|---|---|---|
| Name, Email, Phone, Address, User IDs | Ya | Ya |
| Other personal info (NIK, tanggal lahir, pendidikan) | Ya | Ya |
| User payment info (rekening bank) | Ya | Ya |
| Other financial info (tagihan / gaji dan kasbon) | Ya | Ya |
| Health info (riwayat penyakit, alergi, obat / vaksin) | Ya | Ya |
| Device or other IDs (token notifikasi) | Ya | Ya |
| Location, Contacts, Photos, Audio, Files | Tidak | Tidak |

## Tahap 6. Store listing

File gambar ada di folder ini: `*-ikon-512.png` dan `*-feature-1024x500.png`.
Screenshot HP: siapkan minimal 4 per apps, posisi tegak 9:16, minimal 1080 × 1920. Ambil dari **akun tes**, jangan sampai data klien atau mitra asli terlihat.

Email kontak: apps@mikalaglobalmedika.com. Website: https://mikalaglobalmedika.com

### Mikala Klien (kategori: Medical)

**Deskripsi singkat**

Pantau layanan perawat dan caregiver Mikala untuk keluarga Anda.

**Deskripsi lengkap**

Mikala Klien adalah aplikasi untuk klien PT. Mikala Global Medika, penyedia perawat, caregiver, dan babysitter untuk perawatan di rumah.

Yang bisa Anda lakukan:
• Mengajukan permintaan layanan
• Melihat layanan yang berjalan dan mitra yang bertugas
• Mengelola data pasien
• Melihat tagihan
• Memberi penilaian untuk mitra
• Menerima notifikasi tentang layanan dan tagihan

Akun dibuat oleh tim Mikala setelah Anda menjadi klien. PIN dikirim lewat WhatsApp.

Aplikasi ini bukan alat medis dan tidak digunakan untuk mendiagnosis, mengobati, menyembuhkan, atau mencegah penyakit. Untuk keputusan medis, konsultasikan dengan dokter. Dalam keadaan darurat, hubungi rumah sakit terdekat.

### Mikala Mitra (kategori: Business)

**Deskripsi singkat**

Kelola tugas, gaji, cuti, dan pelatihan sebagai mitra Mikala.

**Deskripsi lengkap**

Mikala Mitra adalah aplikasi untuk perawat, caregiver, dan babysitter yang bermitra dengan PT. Mikala Global Medika.

Yang bisa Anda lakukan:
• Melihat tugas dan detail penempatan
• Melihat gaji dan mengajukan kasbon
• Mengajukan cuti dan memantau statusnya
• Melihat pelatihan
• Memperbarui data profil
• Menerima notifikasi tugas dan gaji

Untuk menggunakan aplikasi ini Anda harus terdaftar sebagai mitra Mikala.

Aplikasi ini bukan alat medis dan tidak digunakan untuk mendiagnosis, mengobati, menyembuhkan, atau mencegah penyakit.

## Tahap 7. Rilis production

1. **Production → Countries/regions**: pilih Indonesia.
2. **Create new release**, pakai AAB yang sudah lolos internal testing.
3. **Send for review**. Lamanya ditentukan Google.
4. Kalau ditolak, salin isi email penolakannya apa adanya dan perbaiki sesuai poinnya.

## Update berikutnya

Klien, dari folder `apps/klien-expo`:

```bash
npx eas-cli build --platform android --profile production
```

Mitra, dari folder `apps/mitra-expo`. Folder ini punya `.git` sendiri, jadi root monorepo harus disebut supaya `package-lock.json` ikut (tanpa itu build gagal di install dependency):

```bash
EAS_NO_VCS=1 EAS_PROJECT_ROOT="$(cd ../.. && pwd)" npx eas-cli build --platform android --profile production
```

Nomor versi naik otomatis. Upload AAB yang baru sebagai release baru.
