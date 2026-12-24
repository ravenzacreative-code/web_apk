# KarirTrack by daysheet

Halaman unduhan Android untuk Cloudflare Pages. Folder public berisi situs dan fungsi functions/api/release.js membaca konfigurasi publik Kitakerja. Tidak ada kunci admin di browser.

## Jalankan di Windows

Gunakan Node.js 24 dan jalankan `npm.cmd start`. Buka http://127.0.0.1:4173 dan http://127.0.0.1:4173/admin/. Internet diperlukan untuk metadata dan unduhan. Jalankan `npm.cmd test` untuk pengujian fungsi. Untuk uji browser dengan Edge, jalankan `npm.cmd install --no-save --no-package-lock playwright-core@1.66.1` lalu `node browser-test.mjs`. Pengujian browser memakai simulasi respons rilis.

## Publikasi

1. Login dengan `gh auth login`. Untuk repo baru, dari direktori proyek yang sudah di-commit jalankan `gh repo create profile-karirtrack --private --source=. --remote=origin --push`. Untuk repo kosong yang sudah ada gunakan `git remote add origin URL_REPO` lalu `git push -u origin main`. Jika repo sudah berisi kode, integrasikan melalui branch dan pull request.
2. Ikuti [integrasi Git Cloudflare Pages](https://developers.cloudflare.com/pages/get-started/git-integration/). Di Workers & Pages pilih pembuatan Pages dari GitHub dan izinkan akses repo. Pilih branch main, framework None, build command `exit 0`, output directory `public`, root di akar repo. Tidak perlu variabel rahasia. Folder functions berada di akar repo. Upload folder public saja akan melewatkan API.
3. Uji situs pages.dev, /api/release, /admin/ dan tombol unduh. Push ke main berikutnya akan memicu deploy situs.
4. Di proyek Pages pilih Custom domains lalu Set up a domain. Masukkan subdomain lengkap. Catat dulu target DNS yang sudah ada dan layanan yang memakainya. Jika subdomain masih aktif, jadwalkan perpindahan dan simpan target lama untuk pemulihan. Setelah mengaitkan domain di Pages, ikuti instruksi DNS Cloudflare. Untuk DNS eksternal arahkan CNAME subdomain ke nama proyek pages.dev. Tunggu status Active dan periksa HTTPS. [Panduan domain](https://developers.cloudflare.com/pages/configuration/custom-domains/).

## Satu sumber rilis

KarirTrack dalam dayworkspace/KarirTrack memakai [konfigurasi Kitakerja](https://kitakerja.biz.id/api/karirtrack/config). Tombol situs menuju [alamat unduhan tetap](https://kitakerja.biz.id/api/karirtrack/download) yang mengalihkan ke file aktif. Gunakan URL file APK langsung di panel supaya tidak membuat pengalihan berulang. Metadata disegarkan saat halaman dibuka, kembali aktif, atau tombol cek ulang ditekan.

Formulir Rilis APK KarirTrack dipasang di modul admin DayWorkspace Mobile untuk Kitakerja. Tombol Terbitkan mengirim hanya bagian apk lewat sesi admin yang aktif. Push Git website hanya memperbarui halaman. Workflow Android bawaan DayWorkspace membangun aplikasi DayWorkspace sendiri.

1. Periksa versionCode tertinggi di semua kanal termasuk OTA. Naikkan versionCode APK di dayworkspace/KarirTrack/android/app/build.gradle. Samakan versi yang ditampilkan aplikasi. Build rilis dengan package id.daysheet.karirtrack.
2. Uji `node check-apk.mjs "C:\lokasi\KarirTrack.apk" 24` dengan Android SDK Build Tools dan Java di Windows. Ganti 24 dengan kode tertinggi sebelumnya. Tanpa argumen, skrip mencari app-release.apk di folder KarirTrack dalam DayWorkspace sebelah. Pemeriksaan membaca manifest dan sertifikat secara lokal.
3. Pada 24 Desember 2026 URL publik berisi APK 1.5.9 kode 24 bertanda tangan Android Debug, sementara konfigurasi OTA 1.5.10 kode 23. Pemeriksaan situs mengenali URL spesifik ini berdasarkan hasil aapt, sehingga selalu gunakan nama file baru. Untuk URL baru situs menampilkan versi konfigurasi dan tidak mengasumsikan isi APK. Periksa juga versi OTA yang aktif sebelum menaikkan kode.
4. Saat beralih dari debug ke release, uji migrasi lebih dulu. Android umumnya menolak instalasi di atas aplikasi dengan sertifikat berbeda. Sediakan panduan ekspor JSON, verifikasi cadangan dan uji impor sebelum pengguna menghapus instalasi lama. [Dokumentasi Android](https://developer.android.com/studio/publish/app-signing).
5. Di [KarirTrack App & Promo](https://kitakerja.biz.id/admin.html#karirtrack-app) login, unggah APK atau tempel link file, isi versi, kode dan catatan. Aktifkan opsi wajib pasang ulang file APK untuk pembaruan native. Simpan. Mode OTA memerlukan paket OTA yang sesuai. Hindari menaikkan kode tanpa menyediakan paket yang cocok.
6. Cek /admin/ dan uji unduh di ponsel. Uji banner di versi lebih lama saat online, lalu cek bahwa banner hilang setelah pembaruan. Layanan latar belakang bergantung pada pengaturan Android dan izin notifikasi. Tidak ada layanan push instan yang ditambahkan.

## Memasang panel DayWorkspace

1. Dari repo ini jalankan `node integration/install.mjs` untuk memperbarui berkas ../dayworkspace/kitakerja/dayworkspace-admin.js. Langkah ini sudah dilakukan di workspace lokal. Uji dengan `node integration/test-form.mjs ../dayworkspace/kitakerja/dayworkspace-admin.js` setelah memasang Playwright Core. Pengujian memakai server simulasi.
2. Jika Kitakerja sudah memuat DayWorkspace Mobile, perbarui public/js/dayworkspace-admin.js dari modul tersebut dan naikkan versi query script di public/admin.html. Jika belum, dari direktori dayworkspace jalankan `node kitakerja/install.mjs PATH_REPO_KITAKERJA` pada checkout Kitakerja yang kompatibel. Tinjau diff sebelum deploy Kitakerja. Installer ini juga memasang modul promosi DayWorkspace.
3. Login di admin Kitakerja, buka DayWorkspace Mobile dan pilih Periksa versi aktif di Rilis APK KarirTrack. Isi link HTTPS langsung berakhiran .apk, versi sesuai manifest, kode yang lebih tinggi dan catatan. Pilih Terbitkan APK KarirTrack. Tombol ini menyimpan rilis langsung melalui API Kitakerja. Untuk upload file dari komputer tetap tersedia panel KarirTrack App & Promo.
4. Cek informasi di /admin/ dan uji pembaruan dari HP. Hindari penyuntingan serentak karena pemeriksaan versi sebelum simpan tidak mengunci server.
