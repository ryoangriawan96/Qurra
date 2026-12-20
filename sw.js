/* Qurra — service worker.
   Berkas ini harus berada sejajar index.html (sw.js di root situs)
   supaya cakupannya meliputi seluruh aplikasi. Salinan di assets/
   adalah sumbernya; saat push ke GitHub Pages, salin berkas ini ke
   root repo sebagai sw.js.
   Strategi: halaman (navigasi) network-first supaya versi terbaru
   selalu tampil saat online dan tetap terbuka saat offline; aset
   stale-while-revalidate. Teks dan audio tiga surah offline
   (Al-Ikhlas, Al-Falaq, An-Nas untuk ketiga qari) ikut disimpan
   sejak install, jadi janji "bisa tanpa internet" benar-benar
   berlaku sejak pertama dibuka. Hanya respons 200 yang masuk
   cache, dan respons HTML tidak pernah disajikan sebagai
   pengganti audio, gambar, font, atau data: bila aset belum
   ada di cache saat offline, permintaannya gagal dengan 504
   supaya aplikasi bisa menampilkan status belum tersedia.
   Fitur Selalu Update di halaman memakai dua jalur di berkas
   ini: pesan SKIP_WAITING dari halaman mengaktifkan worker
   baru tanpa menunggu semua tab tertutup, dan permintaan
   pemeriksaan versi (parameter qurra-ping pada alamat
   index.html) diteruskan lurus ke jaringan tanpa cache supaya
   nomor versi yang terbaca selalu yang terbaru. */
"use strict";

/* Versi cache naik setiap ada aset lama yang diganti
   isinya dengan nama berkas yang sama (mis. book.png
   buku biru), supaya ikon baru langsung tampil dan
   tidak tertahan salinan lama di HP. */
var CACHE = "qurra-v137";
/* Basis aplikasi: root situs. Bila berkas ini terdaftar dari
   assets/, basisnya satu tingkat di atasnya. */
var BASE = new URL(
  self.location.pathname.indexOf("/assets/") !== -1 ? "../" : "./",
  self.location.href
).href;

var CORE = [
  "",
  "index.html",
  "assets/manifest.webmanifest",
  "assets/lottie.min.js",
  "assets/fonts/quicksand-latin.woff2",
  "assets/fonts/quicksand-latin-ext.woff2",
  /* Font nama surah QUL ikut disimpan sejak install: tanpa
     ini nama surah harus diunduh ulang pada kunjungan
     pertama offline dan teks ligatur mentahnya sempat
     tampil sebelum kaligrafinya tiba. */
  "assets/fonts/surah-name-v2.woff2",
  "assets/fonts/surah-name-v4.woff2",
  /* Font ayat Digital Khatt V2 dari QUL: satu berkas untuk
     semua ayat, ikut disimpan sejak install supaya ayat
     tetap tergambar dengan fontnya saat offline. */
  "assets/fonts/digital-khatt-v2.woff2",
  "assets/favicon-32.png",
  "assets/icon-192.png",
  "assets/icon-512.png",
  "assets/icon-maskable-512.png",
  "assets/apple-touch-icon.png",
  "assets/nav-beranda.png",
  "assets/nav-surah.png",
  "assets/nav-fitur.png",
  "assets/nav-pencapaian.png",
  "assets/nav-pengaturan.png",
  "assets/settings-gear.png",
  "assets/quran-book.png",
  "assets/quran-star.png",
  "assets/cert-medal.png",
  "assets/quran-download.png",
  "assets/quran-gear.png",
  "assets/quran-close.png",
  "assets/quran-back.png",
  "assets/quran-next.png",
  /* Gambar 3D ke-28 huruf hijaiyah + harakat pita kepala:
     ikut precache supaya halaman Hijaiyah tidak pernah
     menampilkan kartu kosong, termasuk saat offline. */
  "assets/hj3d-alif.png",
  "assets/hj3d-ba.png",
  "assets/hj3d-ta.png",
  "assets/hj3d-tsa.png",
  "assets/hj3d-jim.png",
  "assets/hj3d-dal.png",
  "assets/hj3d-sin.png",
  "assets/hj3d-syin.png",
  "assets/hj3d-shod.png",
  "assets/hj3d-dhod.png",
  "assets/hj3d-tho.png",
  "assets/hj3d-zho.png",
  "assets/hj3d-ain.png",
  "assets/hj3d-ghoin.png",
  "assets/hj3d-fa.png",
  "assets/hj3d-qof.png",
  "assets/hj3d-kaf.png",
  "assets/hj3d-lam.png",
  "assets/hj3d-mim.png",
  "assets/hj3d-wawu.png",
  "assets/hj3d-ha.png",
  "assets/hj3d-fathah.png",
  "assets/hj3d-fathatain.png",
  "assets/hj3d-kasrah.png",
  "assets/map-ball.webp",
  "assets/streak.png",
  "assets/coin.png",
  "assets/star.png",
  "assets/heart.png",
  "assets/book.png",
  "assets/certificate.png",
  "assets/qul-logo.png",
  "assets/target.png",
  "assets/parent-key.png",
  "assets/avatar-default.png",
  "assets/level-1.webp",
  "assets/level-2.webp",
  "assets/level-3.webp",
  "assets/level-4.webp",
  "assets/level-5.webp",
  "assets/level-6.webp",
  "assets/megaphone.png",
  "assets/play.png",
  "assets/pause.png",
  "assets/mic.png",
  "assets/speaker.png",
  "assets/eye.png",
  "assets/eye-off.png",
  "assets/trophy.png",
  "assets/top-pattern.png",
    "assets/surah-banner.svg",
  "assets/banner-zamrud.webp",
  "assets/banner-biru.webp",
  "assets/banner-marun.webp",
  "assets/banner-hitam.webp",
  "assets/banner-krem.webp",
  /* Aset layar pertama dan sampul yang tampil tanpa gulir:
     mushaf di rehal (pengganti gambar anak di pembuka dan
     Beranda), tiga gambar pengenalan, bola warna peta,
     medali dan puzzle di Beranda, kaligrafi Al-Qur'an, dan
     sampul sepuluh Kisah. Tanpa entri ini kunjungan offline
     pertama sesudah install bisa menampilkan tempat kosong
     pada gambar-gambar yang paling dulu dilihat anak. */
  "assets/mushaf-rehal.webp",
  "assets/onboarding-1.webp",
  "assets/onboarding-2.webp",
  "assets/onboarding-3.webp",
  "assets/map-ball-cyan.webp",
  "assets/map-ball-lime.webp",
  "assets/map-ball-orange.webp",
  "assets/map-ball-pink.webp",
  "assets/map-ball-purple.webp",
  "assets/map-ball-red.webp",
  "assets/map-ball-sky.webp",
  "assets/map-ball-yellow.webp",
  "assets/medal-hero.webp",
  "assets/puzzle-orange.webp",
  "assets/quran-calligraphy.webp",
  "assets/kisah-muhammad.webp",
  "assets/kisah-musa.webp",
  "assets/kisah-ibrahim.webp",
  "assets/kisah-umar.webp",
  "assets/kisah-abubakar.webp",
  "assets/kisah-khalid.webp",
  "assets/kisah-salahuddin.webp",
  "assets/kisah-adab.webp",
  "assets/kisah-doa.webp",
  "assets/kisah-tajwid.webp",
  /* Teks dan halaman mushaf tiga surah offline (112-114 mulai
     di halaman 603-604 pada kedua mode mushaf). */
  "assets/quran/112.json",
  "assets/quran/113.json",
  "assets/quran/114.json",
  /* Teks ayat seluruh Juz 28, 29, dan 30 (Surah 58-114,
     ketiga kelompok target hafalan aktif: Qad Sami'ullah,
     Tabarakalladzi, dan Amma Yatasa'alun): ukurannya kecil,
     jadi ikut disimpan sejak install supaya Hafalan, Dengar
     Ayat, dan Sambung Ayat untuk semua surah target bisa
     dibuka tanpa internet. Audionya tetap mengalir dari
     jaringan, kecuali tiga surah terbundel di bawah. */
  "assets/quran/058.json",
  "assets/quran/059.json",
  "assets/quran/060.json",
  "assets/quran/061.json",
  "assets/quran/062.json",
  "assets/quran/063.json",
  "assets/quran/064.json",
  "assets/quran/065.json",
  "assets/quran/066.json",
  "assets/quran/067.json",
  "assets/quran/068.json",
  "assets/quran/069.json",
  "assets/quran/070.json",
  "assets/quran/071.json",
  "assets/quran/072.json",
  "assets/quran/073.json",
  "assets/quran/074.json",
  "assets/quran/075.json",
  "assets/quran/076.json",
  "assets/quran/077.json",
  "assets/quran/078.json",
  "assets/quran/079.json",
  "assets/quran/080.json",
  "assets/quran/081.json",
  "assets/quran/082.json",
  "assets/quran/083.json",
  "assets/quran/084.json",
  "assets/quran/085.json",
  "assets/quran/086.json",
  "assets/quran/087.json",
  "assets/quran/088.json",
  "assets/quran/089.json",
  "assets/quran/090.json",
  "assets/quran/091.json",
  "assets/quran/092.json",
  "assets/quran/093.json",
  "assets/quran/094.json",
  "assets/quran/095.json",
  "assets/quran/096.json",
  "assets/quran/097.json",
  "assets/quran/098.json",
  "assets/quran/099.json",
  "assets/quran/100.json",
  "assets/quran/101.json",
  "assets/quran/102.json",
  "assets/quran/103.json",
  "assets/quran/104.json",
  "assets/quran/105.json",
  "assets/quran/106.json",
  "assets/quran/107.json",
  "assets/quran/108.json",
  "assets/quran/109.json",
  "assets/quran/110.json",
  "assets/quran/111.json",
  "assets/qpages/index.json",
  "assets/qpages/v2/p603.json",
  "assets/qpages/v2/p604.json",
  "assets/qpages/v4/p603.json",
  "assets/qpages/v4/p604.json",
  /* Audio qari tiga surah offline, semua qari. */
  "assets/audio/alafasy/112001.mp3",
  "assets/audio/alafasy/112002.mp3",
  "assets/audio/alafasy/112003.mp3",
  "assets/audio/alafasy/112004.mp3",
  "assets/audio/alafasy/113001.mp3",
  "assets/audio/alafasy/113002.mp3",
  "assets/audio/alafasy/113003.mp3",
  "assets/audio/alafasy/113004.mp3",
  "assets/audio/alafasy/113005.mp3",
  "assets/audio/alafasy/114001.mp3",
  "assets/audio/alafasy/114002.mp3",
  "assets/audio/alafasy/114003.mp3",
  "assets/audio/alafasy/114004.mp3",
  "assets/audio/alafasy/114005.mp3",
  "assets/audio/alafasy/114006.mp3",
  "assets/audio/husary/112001.mp3",
  "assets/audio/husary/112002.mp3",
  "assets/audio/husary/112003.mp3",
  "assets/audio/husary/112004.mp3",
  "assets/audio/husary/113001.mp3",
  "assets/audio/husary/113002.mp3",
  "assets/audio/husary/113003.mp3",
  "assets/audio/husary/113004.mp3",
  "assets/audio/husary/113005.mp3",
  "assets/audio/husary/114001.mp3",
  "assets/audio/husary/114002.mp3",
  "assets/audio/husary/114003.mp3",
  "assets/audio/husary/114004.mp3",
  "assets/audio/husary/114005.mp3",
  "assets/audio/husary/114006.mp3",
  "assets/audio/minshawi/112001.mp3",
  "assets/audio/minshawi/112002.mp3",
  "assets/audio/minshawi/112003.mp3",
  "assets/audio/minshawi/112004.mp3",
  "assets/audio/minshawi/113001.mp3",
  "assets/audio/minshawi/113002.mp3",
  "assets/audio/minshawi/113003.mp3",
  "assets/audio/minshawi/113004.mp3",
  "assets/audio/minshawi/113005.mp3",
  "assets/audio/minshawi/114001.mp3",
  "assets/audio/minshawi/114002.mp3",
  "assets/audio/minshawi/114003.mp3",
  "assets/audio/minshawi/114004.mp3",
  "assets/audio/minshawi/114005.mp3",
  "assets/audio/minshawi/114006.mp3"
];

/* Berkas dokumen aplikasi (boleh HTML); semua entri CORE
   lain adalah aset dan tidak boleh berisi HTML. */
function isDocumentPath(path) {
  return path === "" || path === "index.html";
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches.open(CACHE).then(function (cache) {
      /* Satu per satu: satu berkas gagal tidak menggagalkan
         semua. Tiap respons diperiksa dulu: hanya status 200
         yang disimpan, dan aset yang ternyata berisi HTML
         (mis. halaman fallback server) tidak masuk cache. */
      return Promise.all(
        CORE.map(function (path) {
          var url = new URL(path, BASE).href;
          return fetch(url)
            .then(function (response) {
              if (!response || response.status !== 200) return;
              var type = response.headers.get("content-type") || "";
              if (!isDocumentPath(path) && type.indexOf("text/html") !== -1) return;
              return cache.put(url, response);
            })
            .catch(function () {});
        })
      );
    }).then(function () {
      return self.skipWaiting();
    })
  );
});

/* Halaman meminta worker yang menunggu untuk langsung aktif
   saat pengguna mengetuk Perbarui (atau hitung mundur otomatis
   selesai): tanpa ini worker baru menunggu sampai semua tab
   Qurra ditutup, dan banner pembaruan tidak pernah selesai. */
self.addEventListener("message", function (event) {
  if (event.data && event.data.type === "SKIP_WAITING") {
    self.skipWaiting();
  }
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches.keys().then(function (keys) {
      return Promise.all(
        keys.map(function (key) {
          return key === CACHE ? null : caches.delete(key);
        })
      );
    }).then(function () {
      return self.clients.claim();
    })
  );
});

function putInCache(request, response, isDocument) {
  /* Hanya respons 200 yang jelas isinya yang disimpan. Respons
     opaque tidak bisa diperiksa status dan tipe isinya, jadi
     tidak disimpan daripada menyajikan isi yang salah. Respons
     HTML untuk permintaan aset juga tidak disimpan: isinya
     pasti salah alamat (halaman fallback atau halaman galat),
     dan menyimpannya akan menyajikan HTML itu lagi nanti. */
  if (!response || response.status !== 200 || response.type === "opaque") {
    return response;
  }
  if (!isDocument && isHtmlForAsset(request, response)) {
    return response;
  }
  var copy = response.clone();
  caches.open(CACHE).then(function (cache) {
    cache.put(request, copy).catch(function () {});
  });
  return response;
}

/* Penjaga tipe isi: permintaan selain navigasi tidak boleh
   dijawab HTML (mis. halaman fallback server atau halaman
   galat). Audio, gambar, font, skrip, gaya, dan data yang
   berisi HTML berarti isinya salah dan harus dianggap gagal. */
function isHtmlForAsset(request, response) {
  if (!response || request.mode === "navigate") return false;
  var type = response.headers.get("content-type") || "";
  return type.indexOf("text/html") !== -1;
}

function offlineAssetResponse() {
  return new Response("", {
    status: 504,
    statusText: "Konten belum tersedia offline"
  });
}

/* Halaman cadangan terakhir bila navigasi offline sebelum
   index.html sempat tersimpan di cache. */
function offlinePageResponse() {
  var html =
    "<!doctype html><html lang=\"id\"><head><meta charset=\"utf-8\">" +
    "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">" +
    "<title>Qurra · Offline</title></head>" +
    "<body style=\"font-family:sans-serif;background:#FFF7EA;color:#7C2D12;" +
    "text-align:center;padding:48px 24px\">" +
    "<h1 style=\"font-size:22px\">Kamu sedang offline</h1>" +
    "<p>Qurra belum sempat tersimpan di perangkat ini. " +
    "Sambungkan internet sekali, buka Qurra, lalu Qurra bisa dipakai tanpa internet.</p>" +
    "</body></html>";
  return new Response(html, {
    status: 503,
    headers: { "Content-Type": "text/html; charset=utf-8" }
  });
}

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") return;
  /* Permintaan range (audio) diteruskan ke jaringan; respons 206
     tidak boleh masuk cache. */
  if (request.headers.has("range")) return;

  var url = new URL(request.url);

  /* Pemeriksaan versi fitur Selalu Update: permintaan dengan
     parameter qurra-ping tidak dijawab worker sama sekali,
     browser mengambilnya langsung dari jaringan (halaman juga
     memintanya dengan cache no-store), jadi nomor versi pada
     halaman yang terbaca selalu versi terbaru di server. */
  if (url.searchParams.has("qurra-ping")) return;

  /* Navigasi: jaringan dulu (versi terbaru), cache bila offline.
     Hanya navigasi yang boleh menerima dokumen HTML. */
  if (request.mode === "navigate") {
    event.respondWith(
      fetch(request)
        .then(function (response) {
          if (response && response.status === 200 && !isHtmlForAsset(request, response)) {
            return putInCache(new URL("index.html", BASE).href, response, true);
          }
          return response;
        })
        .catch(function () {
          return caches
            .match(new URL("index.html", BASE).href, { ignoreSearch: true })
            .then(function (cached) {
              return cached || offlinePageResponse();
            });
        })
    );
    return;
  }

  var sameOrigin = url.origin === self.location.origin;
  var isFont =
    url.hostname === "fonts.googleapis.com" ||
    url.hostname === "fonts.gstatic.com";
  if (!sameOrigin && !isFont) return;

  /* Aset dan font: tampilkan dari cache, perbarui di belakang.
     Respons jaringan yang berisi HTML untuk permintaan aset
     dibuang: pakai salinan cache bila ada, atau gagal jelas
     dengan 504 supaya aplikasi menampilkan status belum
     tersedia, bukan memutar atau menampilkan HTML. */
  event.respondWith(
    caches.match(request, { ignoreSearch: sameOrigin }).then(function (cached) {
      var network = fetch(request)
        .then(function (response) {
          if (isHtmlForAsset(request, response)) {
            return cached || offlineAssetResponse();
          }
          return putInCache(request, response);
        })
        .catch(function () {
          return cached || offlineAssetResponse();
        });
      return cached || network;
    })
  );
});
