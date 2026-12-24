# KarirTrack by daysheet

Halaman unduhan Android untuk Cloudflare Workers. Folder public berisi situs dan fungsi functions/api/release.js membaca konfigurasi publik Kitakerja. Tidak ada kunci admin di browser.

## Jalankan di Windows

Gunakan Node.js 24 dan jalankan `npm.cmd start`. Buka http://127.0.0.1:4173. Internet diperlukan untuk metadata dan unduhan. Jalankan `npm.cmd test` untuk pengujian fungsi. Untuk uji browser dengan Edge, jalankan `npm.cmd install --no-save --no-package-lock playwright-core@1.66.1` lalu `node browser-test.mjs`. Pengujian browser memakai simulasi respons rilis.

## Publikasi

- Repo [web_apk](https://github.com/ravenzacreative-code/web_apk), branch main.
- Cloudflare Worker `karirtrack-web-apk` melayani [domain utama](https://karirtrack.kitakerja.biz.id/). Alamat workers.dev dan URL pratinjau dinonaktifkan. Konfigurasi domain dan aset ada di wrangler.jsonc.
- Jalankan `npm.cmd test`, kemudian `git push origin main` dan `npx.cmd wrangler@4.175.0 deploy` dari akar repo dengan akun Cloudflare yang punya akses ke Worker. Deployment ini memakai Wrangler secara langsung. Push Git sendiri belum menjalankan deploy otomatis.
- Uji /, /admin/ dan /api/release pada domain utama. Jika Cloudflare menampilkan 403, gunakan [Security Events](https://developers.cloudflare.com/waf/analytics/security-events/) di zona kitakerja.biz.id untuk memeriksa Ray ID dan hostname. Periksa aturan yang cocok sebelum mengubah pengaturan.

## Satu sumber rilis

KarirTrack dalam dayworkspace/KarirTrack memakai [konfigurasi Kitakerja](https://kitakerja.biz.id/api/karirtrack/config). Tombol situs menuju [alamat unduhan tetap](https://kitakerja.biz.id/api/karirtrack/download) yang mengalihkan ke file aktif. Gunakan URL file APK langsung di panel supaya tidak membuat pengalihan berulang. Metadata disegarkan saat halaman dibuka, kembali aktif, atau tombol cek ulang ditekan.

Formulir Rilis APK KarirTrack dipasang di modul admin DayWorkspace Mobile untuk Kitakerja. Tombol Terbitkan mengirim hanya bagian apk lewat sesi admin yang aktif. Publikasi APK tidak memerlukan deploy ulang situs. Workflow Android bawaan DayWorkspace membangun aplikasi DayWorkspace sendiri.

1. Periksa versionCode tertinggi di semua kanal termasuk OTA. Naikkan versionCode APK di dayworkspace/KarirTrack/android/app/build.gradle. Samakan versi yang ditampilkan aplikasi. Build rilis dengan package id.daysheet.karirtrack.
2. Uji `node check-apk.mjs "C:\lokasi\KarirTrack.apk" 24` dengan Android SDK Build Tools dan Java di Windows. Ganti 24 dengan kode tertinggi sebelumnya. Tanpa argumen, skrip mencari app-release.apk di folder KarirTrack dalam DayWorkspace sebelah. Pemeriksaan membaca manifest dan sertifikat secara lokal.
3. Pada 24 Desember 2026 URL publik berisi APK 1.5.9 kode 24 bertanda tangan Android Debug, sementara konfigurasi OTA 1.5.10 kode 23. Pemeriksaan situs mengenali URL spesifik ini berdasarkan hasil aapt, sehingga selalu gunakan nama file baru. Untuk URL baru situs menampilkan versi konfigurasi dan tidak mengasumsikan isi APK. Periksa juga versi OTA yang aktif sebelum menaikkan kode.
4. Saat beralih dari debug ke release, uji migrasi lebih dulu. Android umumnya menolak instalasi di atas aplikasi dengan sertifikat berbeda. Sediakan panduan ekspor JSON, verifikasi cadangan dan uji impor sebelum pengguna menghapus instalasi lama. [Dokumentasi Android](https://developer.android.com/studio/publish/app-signing).
5. Login di [DayWorkspace](https://kitakerja.biz.id/admin#dayworkspace). Di bagian Rilis APK KarirTrack pilih Periksa versi aktif. Unggah APK atau tempel link langsung, isi nama versi, kode, dan catatan, lalu pilih Terbitkan APK KarirTrack. Formulir menerbitkan pembaruan APK native. Situs unduhan mengalihkan /admin ke DayWorkspace.
6. Cek versi pada halaman unduhan dan uji unduh di ponsel. Uji banner di versi lebih lama saat online, lalu cek bahwa banner hilang setelah pembaruan. Layanan latar belakang bergantung pada pengaturan Android dan izin notifikasi. Tidak ada layanan push instan yang ditambahkan.

## Panel DayWorkspace

Di [admin Kitakerja](https://kitakerja.biz.id/admin#dayworkspace) pilih Rilis APK KarirTrack. Ganti link saja mempertahankan nama versi, kode dan mode pembaruan. Untuk rilis baru, masukkan nama versi sampai 24 karakter dan kode positif sesuai manifest. Kode yang sama atau lebih rendah memunculkan konfirmasi. Notifikasi Android memerlukan kode lebih tinggi dari versi efektif di perangkat dan kode yang pernah diberitahukan.

Promo KarirTrack dan Promo DayWorkspace disimpan secara terpisah. Pilih beberapa JPG, PNG atau WebP sekaligus. Maksimal 10 MB per gambar dan 20 promo per aplikasi. Setiap gambar menjadi satu promo dengan judul, pesan dan jadwal opsional dalam WIB. Simpan pada bagian aplikasi tujuan. KarirTrack menerima daftar promo aktif. DayWorkspace menyediakan daftar dan satu pilihan bergilir tiap menit untuk klien lama.

File diunggah ke /api/upload menggunakan sesi admin. Pada konfigurasi sekarang penyimpanan utama adalah Supabase Storage bucket uploads dan cadangannya database Supabase. Hasil unggahan menunjukkan lokasi aktual. Gambar dapat diakses publik. Menghapus promo dari daftar tidak menghapus file fisik.

## Pemeliharaan integrasi

Sumber formulir dan modul backend ada di integration/. Jalankan node integration/test-config.mjs, node integration/test-form.mjs dan node integration/test-promos.mjs. Uji browser menggunakan API simulasi. Untuk memasang pada modul DayWorkspace yang sudah ada, tinjau perbedaan dahulu. Perintah berikut mengganti dayworkspace-admin.js dan dayworkspace.mjs di lokasi tujuan.

    node integration/install.mjs ../dayworkspace/kitakerja --replace-reviewed
    node integration/install.mjs C:/xampp/htdocs/job_portal --replace-reviewed

Saat skrip admin berubah, perbarui juga versi query di installer. Uji versi pratinjau lalu deploy Worker web-pencaker dari portal Kitakerja. Perubahan panel tidak memerlukan deploy ulang karirtrack-web-apk.

## Mengambil APK langsung dari GitHub

Di DayWorkspace pilih Ambil APK dari GitHub, lalu pilih satu file dari rilis stabil repo publik ravenzacreative-code/apk. Panel mengambil daftar 100 rilis terbaru melalui GitHub API tanpa mengirim token Kitakerja. Draf, prarilis, dan nama file debug atau unsigned diabaikan. Nama KarirTrack-1.5.13-vc27.apk mengisi versi 1.5.13 dan kode 27. Untuk format lain, periksa versi dan isi kode dari manifest sebelum menyimpan.

Klik Unduh untuk diuji di HP bila perlu. Periksa catatan dan klik Terbitkan APK KarirTrack. Link versi spesifik tersimpan di konfigurasi Kitakerja. APK tetap di GitHub. Pertahankan repo dan file rilis dalam keadaan publik selama URL masih aktif. Merilis file ke GitHub saja tidak mengganti versi yang diterima pengguna.
