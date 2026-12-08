# Vowly — Wedding Invitation Starter

Starter project undangan pernikahan digital multi-undangan.

## Teknologi
- HTML, CSS, JavaScript modules
- Supabase Auth, Database, Row Level Security, Storage
- GitHub Pages

## 1. Siapkan Supabase
1. Buat project di https://supabase.com/
2. Buka SQL Editor.
3. Salin seluruh isi `supabase/schema.sql`, lalu jalankan.
4. Buka Project Settings > API, salin Project URL dan anon/public key.
5. Tempel keduanya ke `assets/js/config.js`.
6. Di Authentication > Providers, pastikan Email aktif.
7. Untuk uji awal, atur Authentication > URL Configuration: tambahkan URL lokal dan URL GitHub Pages setelah deployment.

Jangan pernah memasukkan `service_role` key ke kode frontend. Gunakan hanya anon/public key.

## 2. Jalankan lokal
Jangan membuka file dengan double-click karena JavaScript module dapat diblokir browser.
Jalankan server lokal dari folder proyek, misalnya dengan Python:

```bash
python -m http.server 8000
```

Buka:
- Undangan: http://localhost:8000/?slug=contoh
- Dashboard: http://localhost:8000/admin.html

Atau gunakan ekstensi Live Server di VS Code.

## 3. Deploy ke GitHub Pages
1. Buat repository GitHub, misalnya `vowly-wedding`.
2. Upload seluruh isi folder proyek ke root repository.
3. Buka Settings > Pages.
4. Pada Build and deployment pilih Deploy from a branch.
5. Pilih branch `main` dan folder `/ (root)`, lalu Save.
6. Tunggu GitHub Pages menerbitkan website.
7. Tambahkan URL GitHub Pages ke Supabase Authentication > URL Configuration.

## 4. Membuat undangan
1. Buka `admin.html` di website.
2. Buat akun admin menggunakan email dan password.
3. Jika konfirmasi email aktif, verifikasi email terlebih dahulu.
4. Masuk, isi data pasangan dan acara, lalu Simpan Undangan.
5. Klik Terbitkan.
6. Salin tautan undangan yang berisi `?slug=...`.

## Status starter
Sudah disiapkan:
- Login dan pendaftaran admin.
- Membuat dan mengedit data undangan.
- Draft / terbitkan undangan.
- Halaman publik berdasarkan slug.
- Countdown, data pasangan, acara, galeri (membaca data), RSVP, dan ucapan.
- Daftar RSVP pada dashboard.

Belum disiapkan pada tahap awal:
- Upload foto langsung dari dashboard (kolom URL foto sudah tersedia; bucket Storage disiapkan).
- Pengelolaan galeri dan moderasi ucapan dari dashboard.
- Musik, peta interaktif, tema/template, daftar tamu personal, dan pembayaran.
- Rate limiting / CAPTCHA untuk mengurangi spam formulir publik.

## Catatan keamanan dan operasional
- RLS wajib aktif; jangan menonaktifkannya untuk mengatasi error.
- Anon/public key memang digunakan di frontend, tetapi keamanan bergantung pada RLS.
- Sebelum dipakai untuk acara sungguhan, tambahkan CAPTCHA/rate limiting dan uji seluruh policy.
- Email dan password admin jangan dibagikan.
