# Bagaimana Jika Kompas Tidak Pernah Ditemukan? (What If Sejarah — RHYTHMop)

Format What If Sejarah, Shorts 9:16, narasi Indonesia, subtitle karaoke
kata-per-kata. Suara khas terkunci "Narator Dalam" (deaji 2026-12-02):
avocado_v2:MAI_03 --speed 93 + rantai proses V2 di prep_voice.py
(pitch 0.92, bass +4, treble -1, kompresor, limiter, loudnorm -16 LUFS
per babak). Desain suara: musik petualangan laut sintesis lokal (pad
minor hangat + petik lembut + debur ombak pelan, nuansa kertas/kraft),
angin badai di baris 4, ciprat air di baris 7, denting jarum di baris 8,
derit kapal dan ombak di baris 11, blip ponsel di baris 13; musik
ter-ducking ±7 dB di bawah narasi, master -14 LUFS / TP <= -1 dBTP.

Fakta (tulang naskah, jangan tambah fakta di luar ini):
- Lebih dari 2.000 tahun lalu, Dinasti Han Tiongkok (202 SM–220 M):
  batu lodestone, magnet alami dari mineral magnetit, bila dibiarkan
  berputar bebas selalu menunjuk ke arah kutub magnet bumi.
- Awalnya kompas BUKAN alat navigasi, melainkan alat ramalan dan
  penataan bangunan (geomansi/feng shui): sendok sinan dari lodestone
  di atas piring perunggu, gagangnya menunjuk selatan. Catatan Wang
  Chong, Lunheng, abad ke-1 M.
- 1044: buku militer Dinasti Song, Wujing Zongyao, mencatat ikan besi
  penunjuk selatan — dipanaskan lalu didinginkan hingga bermagnet,
  diapungkan di mangkuk air, selalu menghadap selatan; dipakai
  pasukan saat malam gelap dan cuaca muram.
- 1088: Shen Kuo dalam Dream Pool Essays menulis jarum yang digosok
  lodestone, digantung sehelai sutra — dan mencatat jarum itu miring
  sedikit ke timur, bukan tepat ke selatan (deklinasi magnetik
  pertama yang tercatat).
- 1111–1117: Zhu Yu dalam Pingzhou Ketan mencatat pelaut Tiongkok
  berlayar memakai jarum penunjuk selatan saat cuaca gelap, ketika
  matahari dan bintang tak terlihat.
- Sekitar 1190: Alexander Neckam mencatat pelaut Eropa memakai jarum
  magnet; sekitar 1300 kompas kering dalam kotak sudah dipakai di
  Eropa. Konsensus: navigasi kompas Tiongkok mendahului Eropa
  sekitar 150 tahun.
- Awal abad ke-15: armada Zheng He berlayar memakai kompas dan
  catatan arah jarum (peta Mao Kun). Lalu Columbus menyeberang
  Atlantik 1492, da Gama mencapai India 1498, ekspedisi Magellan
  mengelilingi dunia 1519–1522 — semuanya bergantung pada kompas.
- Sebelum kompas: pelaut hanya mengandalkan landmark, matahari, dan
  bintang; kompas memungkinkan arah tetap saat langit mendung atau
  berkabut dan saat daratan tak terlihat, membuka perdagangan laut
  dan Zaman Penjelajahan.

Sumber (dibuka dan diverifikasi 2026-12-04):
- https://en.wikipedia.org/wiki/History_of_the_compass
- https://historian.info/articles/the-history-of-the-compass
- https://explorix.org/how-the-compass-changed-exploration-and-shaped-the-modern-world/
- https://historycrunch.com/navigation-technology-in-the-age-of-exploration/

L1 [hook] Bagaimana jika kompas tidak pernah ditemukan?
L2 [loop] Bayangkan semua kapal di dunia hanya berani merayap di tepi pantai, tak pernah berani menembus samudra lepas.
L3 [sebelum kompas] Sebelum kompas ada, pelaut hanya mengandalkan matahari, bintang, dan garis pantai yang masih terlihat mata.
L4 [badai] Begitu awan menutup langit dan badai menelan garis pantai, kapal pun kehilangan arah dan tersesat di lautan.
L5 [re-hook — lodestone] Lebih dari dua ribu tahun lalu di Tiongkok, batu lodestone yang menarik besi ternyata selalu menunjuk ke arah yang sama.
L6 [sinan] Awalnya alat itu bukan untuk berlayar, melainkan sendok sinan penunjuk selatan untuk meramal dan menata bangunan.
L7 [ikan besi 1044] Lalu tahun 1044, buku militer Song mencatat ikan besi yang dipanaskan lalu mengapung dan selalu menghadap selatan.
L8 [Shen Kuo 1088] Tahun 1088, Shen Kuo menulis jarum yang digosok lodestone, digantung sehelai sutra, dan miring sedikit ke timur.
L9 [re-hook — di laut] Antara 1111 dan 1117, Zhu Yu mencatat pelaut Tiongkok berlayar dalam cuaca gelap hanya dengan berbekal jarum penunjuk selatan.
L10 [Zheng He] Armada Zheng He berlayar memakai kompas dan peta jarum pada awal abad kelima belas menuju Samudra Hindia.
L11 [penjelajah Eropa] Columbus menyeberang Atlantik tahun 1492, da Gama mencapai India tahun 1498, dan rombongan Magellan mengelilingi dunia pada 1519 sampai 1522.
L12 [what if] Tanpa kompas, kapal tetap menempel di pantai, rempah tetap jauh, peta dunia tetap kosong, dan zaman penjelajahan tak pernah dimulai.
L13 [dunia hari ini + ironi] Tanpa jarum kecil itu, tak ada jalur dagang dunia, tak ada peta lengkap, dan ironisnya kompas masih hidup di dalam ponselmu.
L14 [penutup — gema hook + pilih sisi] Tim bintang yang menatap langit, atau tim jarum kecil yang tak pernah tersesat?

Catatan produksi:
- Method v3: baris 1 = hook terucap verbatim; loop dibuka L2 (detik
  3–5) dan ditutup L13–L14; re-hook mikro L5 dan L9 (±10–15 dtk);
  baris terakhir menggemakan hook + pertanyaan pilih-sisi.
- 14 baris, 1 kalimat per baris, ±235 kata. Baris 13–21 kata agar
  target durasi 90–120 dtk tercapai (pola Kertas); tiap baris tetap
  = satu perubahan visual, dengan interrupt visual di tengah baris
  panjang (potong/zoom) tiap 4–6 dtk sesuai Method v3.
- Narasi digenerate dalam 2 panggilan besar (baris 1–7, baris 8–14),
  tidak pernah per baris, tanpa time-stretch.
- Semua musik & SFX disintesis lokal; tidak ada trek eksternal.
- Desain visual (paper-diorama): aksen warna kuat biru laut dalam +
  emas jarum kompas + merah bata layar kapal di atas palet kraft/krem;
  properti bercerita: sendok sinan di piring perunggu, ikan besi di
  mangkuk air, jarum di sehelai sutra, mawar kompas raksasa, kapal
  Zheng He, peta dunia kosong yang terisi bertahap, ponsel dengan
  kompas digital. Frame 1 = mawar kompas emas raksasa + teks hook.
