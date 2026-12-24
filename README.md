# KarirTrack by daysheet

Halaman unduhan Android untuk Cloudflare Workers. Folder public berisi situs dan fungsi functions/api/release.js membaca konfigurasi publik Kitakerja. Tidak ada kunci admin di browser.

## Jalankan di Windows

Gunakan Node.js 24 dan jalankan `npm.cmd start`. Buka http://127.0.0.1:4173. Internet diperlukan untuk metadata dan unduhan. Jalankan `npm.cmd test` untuk pengujian fungsi. Untuk uji browser dengan Edge, jalankan `npm.cmd install --no-save --no-package-lock playwright-core@1.66.1` lalu `node browser-test.mjs`. Pengujian browser memakai simulasi respons rilis.

## Publikasi

- Repo [web_apk](https://github.com/ravenzacreative-code/web_apk), branch main.
- Cloudflare Worker `karirtrack-web-apk` melayani [domain utama](https://karirtrack.kitakerja.biz.id/). Alamat workers.dev dan URL pratinjau dinonaktifkan. Konfigurasi domain dan aset ada di wrangler.jsonc.
- Jalankan `npm.cmd test`, kemudian `git push origin main` dan `npx.cmd wrangler@4.175.0 deploy` dari akar repo dengan akun Cloudflare yang punya akses ke Worker. Deployment ini memakai Wrangler secara langsung. Push Git sendiri belum menjalankan deploy otomatis.
- Uji /, /admin/ dan /api/release pada domain utama. Jika Cloudflare menampilkan 403, gunakan [Security Events](https://developers.cloudflare.com/waf/analytics/security-events/) di zona kitakerja.biz.id untuk memeriksa Ray ID dan hostname. Periksa aturan yang cocok sebelum mengubah pengaturan.

## Rilis lewat DayWorkspace

1. Naikkan versi dan kode di mobile/pubspec.yaml pada [branch Flutter](https://github.com/ravenzacreative-code/apk/tree/flutter/mobile). Push biasa menjalankan pengujian dan build. Untuk distribusi ikuti petunjuk signing di repo aplikasi.
2. Panel mengambil 30 rilis GitHub terbaru, termasuk prarilis publik. Contoh tag v2.0.0-rc.1 dengan KarirTrack-Coba-2.0.0-vc29.apk dan KarirTrack-2.0.0-vc29.apk. Draf tidak terbaca. Pertahankan file aktif dan lindungi akun penerbit. Backend memeriksa URL, metadata SHA-256 dari GitHub dan kode versi. Verifikasi sertifikat APK di tahap signing.
3. Login di [DayWorkspace](https://kitakerja.biz.id/admin#dayworkspace). Pilih kandidat dan tekan Coba pada perangkat Android. Tombol ini membuka unduhan paket terpisah tanpa mengubah konfigurasi. File prarilis di repo publik bisa diunduh siapa pun yang membuka GitHub.
4. Sesudah pengujian, konfirmasi Release. Kode harus lebih tinggi. Situs membaca [konfigurasi](https://kitakerja.biz.id/api/karirtrack/config) dan [tombol unduh](https://kitakerja.biz.id/api/karirtrack/download) mengikuti file aktif. Periksa /api/release di situs dan unduh pada ponsel. Pemeriksaan berkala di Android memerlukan koneksi dan izin notifikasi.
5. APK lama 1.5.9 kode 24 memakai sertifikat debug dan berbeda dari metadata OTA 1.5.10 kode 23. Uji ekspor dan impor JSON sebelum menghapus aplikasi lama karena sertifikat berubah. Lihat [Android signing](https://developer.android.com/studio/publish/app-signing).

### Sinkronisasi GitHub

Workflow KarirTrack release catalog di repo apk menulis releases.json pada branch karirtrack-catalog setelah perubahan rilis atau build Flutter yang berhasil. Panel menyimpan hasil pembacaan hingga satu menit. Jika aset ditambahkan setelah publikasi dan belum muncul, jalankan workflow tersebut dari GitHub Actions. Lindungi akses tulis ke repo dan branch katalog.

Saat Release, Worker membaca ulang katalog dan mencocokkan metadata GitHub. Jika kuota API habis, Worker mengunduh APK produksi untuk mencocokkan SHA-256 dengan katalog. Verifikasi yang gagal membatalkan publikasi.

## Promo

Gunakan tab Promo KarirTrack di DayWorkspace. APK lama dan Flutter membaca daftar promo aktif dari /api/karirtrack/config. Pilih beberapa JPG, PNG atau WebP sekaligus. Maksimal 10 MB per gambar dan 20 promo. Setiap gambar menjadi satu promo dengan judul, pesan dan jadwal opsional dalam WIB.

File diunggah ke /api/upload menggunakan sesi admin. Pada konfigurasi sekarang penyimpanan utama adalah Supabase Storage bucket uploads dan cadangannya database Supabase. Hasil unggahan menunjukkan lokasi aktual. Gambar dapat diakses publik. Menghapus promo dari daftar tidak menghapus file fisik.

## Pemeliharaan integrasi

Sumber formulir dan modul backend ada di integration/. Jalankan node integration/test-config.mjs, node integration/test-form.mjs dan node integration/test-promos.mjs. Uji browser menggunakan API simulasi. Untuk memasang pada modul DayWorkspace yang sudah ada, tinjau perbedaan dahulu. Installer mengganti modul DayWorkspace dan menyesuaikan halaman, skrip admin serta backend portal bila tersedia.

    node integration/install.mjs ../dayworkspace/kitakerja --replace-reviewed
    node integration/install.mjs C:/xampp/htdocs/job_portal --replace-reviewed

Saat skrip admin berubah, perbarui juga versi query di installer. Uji versi pratinjau lalu deploy Worker web-pencaker dari portal Kitakerja. Perubahan panel tidak memerlukan deploy ulang karirtrack-web-apk.
