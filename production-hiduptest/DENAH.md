# DENAH — HidupTest720: Bukti Visual Standar Animasi v6 (TAHAP 1, Metode v6)

Produksi 2026-12-04. Klip bukti PENDEK tanpa narasi: 720×1280 @30fps,
TOTAL 630 frame (21,0 dtk). Musik bed sintesis ringan saja (di-mux saat
rakit). Adegan = pembangunan ulang adegan kantin Syukur yang dikritik
deaji (karakter kaku, bangku dobel, palet senja) menurut aturan v6:
boneka berartikulasi, SATU set utuh, palet siang cerah jenuh.

Semua koordinat piksel komposisi 720×1280. Anchor figur (x, floorY) =
titik bawah-tengah di antara kedua kaki. Kamera: push-in lambat
scale 1,00 → 1,09 (easeInOut, origin 50% 60%) sepanjang klip.

## Karakter (boneka kertas, bagian terpisah — BUKAN pose utuh)
- **BOCAH A:** anak laki-laki Indonesia ~12 th, rambut hitam pendek rapi,
  kulit sawo matang, kaus BIRU cerah, celana pendek abu gelap, sepatu
  hitam. Pembawa nampan merah.
- **BOCAH B:** anak laki-laki Indonesia ~12 th, rambut hitam agak ikal,
  kulit sawo matang, kaus KUNING cerah, celana pendek cokelat, sepatu
  cokelat. Datang belakangan, duduk di sebelah A di bangku yang SAMA.

### Bagian per bocah (dipotong dari lembar magenta; L/R = cermin di kode)
| Bagian | Target tampil (px) | Pivot |
|---|---|---|
| head-{neutral,blink,look,sad,surprise,smile,happy} | tinggi ±118 | bawah-tengah (leher) |
| torso (kaus + bahu + pinggang celana) | tinggi ±185 | tengah-atas (leher) |
| upperArm (lengan atas + lengan kaus pendek) | panjang ±92 | ujung atas (bahu) |
| forearmHand (lengan bawah + tangan) | panjang ±88 | ujung atas (siku) |
| thigh (paha + celana pendek) | panjang ±104 | ujung atas (pinggul) |
| shinFoot (betis + kaus kaki + sepatu) | panjang ±108 | ujung atas (lutut) |

Tinggi berdiri total ±545 px (≈43% frame; push-in menutup ke ±47%).
Sendi digerakkan dari kode: siklus jalan (ayun thigh ±27°, shin menekuk
saat fase ayun, lengan berlawanan ±20°, bob badan, sway ±2°), gestur
lengan bersendi, kepala menoleh/miring, kedip (swap head-blink 3 frame),
napas (skala torso 1±0,012, periode ±47 frame), squash-stretch ringan
(0,96–1,04) di ketukan emosi. TIDAK ADA figur membeku >0,5 dtk.

## Set (ATURAN SATU SET — lempeng KOSONG, benda interaktif = sprite tunggal)
- **bg-canteen.jpg** (lempeng 1080×1920): kantin sekolah SIANG CERAH —
  dinding aksen teal, jendela besar cahaya matahari masuk, konter saji
  KERANGKA KOSONG di dinding belakang, lampu gantung sebagai pemandangan
  tetap, lantai terang. PROMPT MELARANG: meja, bangku, kursi, orang,
  nampan, properti lepas apa pun.
- **bench.png** — bangku kayu panjang (dudukan + sandaran + kaki),
  tampil lebar ±470, garis duduk (seatY) ≈ y 1005. ADA TEPAT SATU.
  Kedua bocah duduk di bangku INI.
- **table.png** — meja kantin panjang, tampil lebar ±500. Dipotong dua
  irisan kedalaman dari sprite yang sama: table-top (di belakang torso,
  permukaan meja ≈ y 955) + table-front (di depan paha, menutup sendi
  duduk). SATU meja, dua irisan — bukan dua meja.
- **tray.png** — nampan MERAH + piring nasi + gelas, tampil lebar ±120.
  Dibawa A saat masuk, lalu ditaruh DI ATAS table-top.
- **spoon.png** — sendok kecil, menempel di ujung forearm kanan A.
- **steam.png** — uap tipis di atas piring (loop mikro, offset per frame).
- Bayangan kontak digambar di kode (elips radial lembut): di bawah kaki
  saat berjalan/berdiri, di bawah bangku & meja, melebar saat duduk.

Urutan lapis (belakang → depan): bg → bench → table-top → kaki figur →
torso+kepala+lengan atas → table-front → forearm+tangan+sendok →
nampan → uap. (Saat berjalan: figur utuh di depan bench/table.)

## Palet (siang cerah jenuh — TANPA grade senja/cokelat global)
Teal #1f9e8f (dinding), kayu hangat #b5763a (bangku/meja), merah
#d93a2b (nampan), biru #2470d8 (kaus A), kuning #f5b921 (kaus B),
krem terang #f7ead2 (lantai/kertas). Tekstur diorama kertas tetap:
serat kraft, tepi sobek tangan, bayangan antar-lapis.

## Garis waktu ketukan (630 frame)
| Frame | Ketukan |
|---|---|
| 0–140 | A masuk dari kiri membawa nampan: siklus jalan penuh; kepala menoleh kiri-kanan mencari tempat duduk (head-look swap f40–65 & f88–112, flip), kedip f30 & f98; uap nampan mengepul |
| 140–175 | A berhenti di depan bangku (x 300), transisi duduk sit 0→1 (f150–175, squash ringan), nampan berpindah dari tangan ke atas meja (f150–172), lengan turun |
| 175–330 | A duduk SENDIRI: makan bersendok (forearm kanan naik-turun f185–215, f250–280, f305–330, kepala ikut menunduk kecil); ekspresi neutral→sad f200 (+ kepala miring tunduk 6°); lirikan sedih ke kursi kosong di sebelahnya f262–300 (head-look ke kanan); napas + kedip f190, f255, f322 |
| 330–455 | B masuk dari kanan (flip -1), siklus jalan ke x 520, berhenti f440–455; A tetap makan pelan, melirik f430 |
| 455–485 | B tersenyum (head-smile) + melambai kecil (forearm kanan f458–480); A menengadah (head-look ke B) f468 |
| 480–515 | B transisi duduk di SEBELAH A di bangku yang sama (x 520→498, sit 0→1 f482–510) |
| 512–548 | A menoleh ke B: head-surprise f512 (+ squash pop 1,04), lalu head-smile f545 + kepala miring 5° |
| 548–630 | Keduanya hidup sampai akhir: napas (fase berbeda), kedip (A f560 & f602, B f576 & f616), B "bercerita" gestur forearm f552–600, A mengangguk f582–606, A makan lagi sambil tersenyum f600–630, uap terus mengepul. Push-in kamera menutup klip |

## Daftar file aset (public/hiduptest/)
Latar: bg-canteen.jpg.
A: head-a-{neutral,blink,look,sad,surprise,smile,happy}.png, torso-a.png,
upperarm-a.png, forearm-a.png, thigh-a.png, shin-a.png.
B: head-b-{neutral,blink,look,sad,surprise,smile,happy}.png, torso-b.png,
upperarm-b.png, forearm-b.png, thigh-b.png, shin-b.png.
Set: bench.png, table-top.png, table-front.png, tray.png, spoon.png,
steam.png.
(head-b-sad & head-b-surprise dipotong untuk kelengkapan rig; di klip ini
B hanya memakai neutral/blink/smile/happy.)

## Gerbang QA (LIFE GATE v6)
1. Pasangan frame berjarak 0,4 dtk (12 frame) di dua momen tertahan
   (f250/f262 makan sendiri; f580/f592 berdua di akhir): bagian tubuh
   (lengan/kepala/mata) HARUS bergerak nyata — bukan translasi sprite.
2. Koherensi set: tidak ada furnitur di lempeng; bangku & meja masing-
   masing tepat satu; titik kontak duduk/kaki benar + bayangan kontak.
3. Palet: mean luma frame sampel tinggi (siang) + warna jenuh terbaca.
4. Tear scan penuh 630 frame: 0 frame hitam/robek.
