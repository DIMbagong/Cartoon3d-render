# DENAH — Kopi720: "Bagaimana Jika Kopi Tidak Pernah Ditemukan?"

Produksi What If Sejarah, RHYTHMop Shorts 9:16, 720×1280 @30fps,
TOTAL **3024 frame (100,8 dtk)** — estimasi pra-TTS (lihat SCRIPT.md;
angka final diganti hasil ukur prep_voice.py). Komposisi Remotion:
`src/videos/kopi/Kopi.tsx`, id `Kopi720`. Gaya: Method v9 DIGITAL 2D
ART (flat bersih, cel shading lembut, tepi bersih — TANPA tekstur
kertas/kardus/tepi sobek di mana pun). Boneka chibi v6/v8, set
multiplane v7, rig CameraStage dari
`src/videos/hiduptest2/CameraStage.tsx` (dipakai ulang, bukan ditulis
ulang). Koordinat piksel ruang bidang 720×1280, fokal f = 700
(sama dengan DENAH3).

## Rig kamera (CameraStage, dipakai ulang persis)
`kz(z) = 700/(700+z)`, `dollyScale(z, dolly) = (700+z)/(700+z-dolly)`,
`floorY(z) = 690 + 494·kz(z)`, `planeTransform` / `planeBlur` /
`camAt` (eased smoothstep antar keyframe — tidak pernah linear).
Koreografi = CAM_KEYS di bawah (satu key per shot, + key sisipan
untuk interrupt/close-up). Foreground okluder (z=−280) di-fade out
saat dolly >420 (pola DENAH3) — hanya terjadi di S4 (dolly 573).

| Shot | Frame | camX | camY | camD | focusZ | blurDiv | Maksud |
|---|---|---|---|---|---|---|---|
| S1 | 0 | 0 | 0 | 0 | 0 | 90 | cangkir kosong, hook |
| S1 | 72 | 0 | 0 | 120 | 0 | 90 | push-in ke cangkir |
| S2 | 72 | −40 | −30 | 0 | 0 | 90 | high angle, ruangan sepi |
| S2 | 150 | 120 | −30 | 40 | 0 | 90 | track lateral + cut ke pelanggan tidur |
| S2 | 252 | 120 | −30 | 40 | 0 | 90 | tahan |
| S3 | 252 | −120 | 0 | 0 | 0 | 90 | low angle padang |
| S3 | 450 | 40 | 0 | 150 | 0 | 90 | track Kaldi + kambing melompat |
| S3 | 516 | 40 | 0 | 150 | 0 | 90 | tahan |
| S4 | 516 | 0 | 20 | 200 | 0 | 60 | ECU tangan + buah |
| S4 | 600 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP wajah Kaldi (skala z=0 = 5,50×; wajah 175×5,5 = 962 px = 75% frame ✓); fg okluder fade out f590–610, fade in f700–720 |
| S4 | 720 | 0 | 0 | 0 | 0 | 90 | kembali netral |
| S5 | 720 | −100 | 0 | 0 | 0 | 90 | jalan ke biara |
| S5 | 912 | 60 | 0 | 100 | 0 | 90 | reveal biara, Kaldi mengetuk |
| S6 | 912 | 0 | 10 | 0 | 0 | 90 | over-shoulder Sufi |
| S6 | 1104 | 0 | 40 | 150 | 0 | 60 | push-in wajah berdoa |
| S7 | 1104 | −60 | 0 | 0 | 0 | 90 | wide kedai Mekkah |
| S7 | 1332 | 0 | 0 | 120 | 0 | 90 | push-in meja catur |
| S8 | 1332 | 0 | 0 | 60 | 0 | 60 | dutch tilt ±6°, penjaga masuk |
| S8 | 1548 | 0 | 20 | 150 | 0 | 60 | push-in ke Sufi bertekad |
| S9 | 1548 | 0 | 0 | 0 | 0 | 90 | top-down peta |
| S9 | 1740 | 80 | 0 | 60 | 0 | 90 | track mengikuti kapal |
| S10 | 1740 | −40 | 0 | 0 | 0 | 90 | kedai Lloyd wide |
| S10 | 1860 | 0 | 0 | 100 | 0 | 90 | cut medium meja |
| S10 | 2004 | 0 | 10 | 180 | 0 | 60 | push-in jabat tangan |
| S11 | 2004 | −40 | −30 | 0 | 0 | 90 | high angle kedai kosong |
| S11 | 2268 | 120 | −30 | 40 | 0 | 90 | track lateral (rima S2) |
| S12 | 2268 | 0 | −60 | 0 | 0 | 90 | top-down ¾ menara cangkir |
| S12 | 2508 | 0 | −40 | 150 | 0 | 60 | push-in menara |
| S13 | 2508 | 0 | 0 | 0 | 0 | 90 | teras Finlandia |
| S13 | 2736 | 0 | 10 | 120 | 0 | 60 | push-in wajah + cangkir |
| S14 | 2736 | 0 | 0 | 0 | 0 | 90 | kembali kedai modern |
| S14 | 2920 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP reaksi pelanggan (75% frame ✓); fg fade out f2900–2920 |
| S14 | 3012 | 10 | 14 | 268 | 0 | 38 | pull-back penutup + rack focus |

Catatan: tidak ada 3 shot berurutan dengan sudut+framing sama —
urutan sudut: eye-level → high → low → ECU → eye-level-track →
over-shoulder → eye-level-wide → dutch → top-down → eye-level →
high → top-down-¾ → eye-level → eye-level-close-up (S14 dibedakan
dari S13 oleh close-up reaksi + split kopi/teh).

## Karakter CHIBI (bagian boneka, metrik DENAH3 dipakai ulang)
Tinggi berdiri total ≈ 410 px ruang bidang; HEAD_H 175 (kepala
42,7% ✓ 35–45%); TORSO_H 155; UA_L/FA_L 64/68; TH_L/SH_H 56/72;
LEG_TOT 118; HIP_STAND −118; HIP_SIT −140; shoulderY torsoTop+26.
Kepala semua varian pivot bawah-tengah (headOx 0,5). Kedip = varian
blink 3 frame. Gerak v6 utuh: siklus jalan fase-dari-jarak, gestur
lengan bersendi, kepala menoleh/miring, kedip tak serempak, napas,
squash-stretch 0,95–1,05. Tidak ada pose membeku >0,5 dtk.

### KALDI — penggembala muda Ethiopia (tokoh utama babak 1)
- Tampilan: kulit cokelat #8d5524, rambut hitam keriting pendek,
  jubah krem #f5e6c8, ikat pinggang cokelat, sandal, tongkat gembala
  kayu (SATU tongkat — properti khasnya).
- Bagian: head-kaldi-{neutral,blink,look,surprise,smile,happy,
  determined,thinking}.png (8), torso-kaldi.png, upperarm/forearm
  L/R, thigh/shin L/R, keranjang-buah.png (di tangan kiri, S5).
- Ekspresi dipakai: berpikir (S3 menoleh), terkejut (S3 melihat
  kambing, S4), senang (S4 berenergi), bertekad (S5 ke biara),
  bahagia mata tertutup (S4 mengunyah), senyum (S5).
- Posisi: S3 masuk x≈80 → x≈380, floorY z=0 (y 1184); S4 z=0
  dekat semak x≈360; S5 jalan x 150→520, z 0→300 (walk-in-depth,
  skala kz mengecil).

### SUFI — pria berjubah putih + sorban (babak 2)
- Tampilan: kulit sawo matang, jubah putih #faf6ef, sorban putih,
  janggut pendek hitam, sandal.
- Bagian: head-sufi-{neutral,blink,thinking,surprise,smile,sad,
  determined,calm}.png (8; "calm" = mata setengah terpejam berdoa),
  torso-sufi.png, lengan/kaki L/R.
- Ekspresi dipakai: tenang/calm (S6 berdoa), berpikir (S6 menyeduh),
  terkejut→senang (S6 menyesap), senang (S7 bercerita),
  sedih→bertekad (S8 larangan).
- Posisi: S6 duduk bersila x≈360, z=0 (HIP_SIT −140); S7 duduk di
  bantal x≈300, z=0; S8 sama, menatap kamera.

### TUAN LLOYD — pemilik kedai London abad 17
- Tampilan: kulit terang, jas cokelat #8b5e3c, wig putih keriting,
  kemeja putih + dasi leher, sepatu hitam berbuckle.
- Bagian: head-lloyd-{neutral,blink,smile,thinking,determined,
  happy,laugh,surprise}.png (8), torso-lloyd.png, lengan/kaki L/R.
- Ekspresi dipakai: senang (S10 membuka peta), berpikir (S10
  mendengar), bertekad (S10 jabat tangan), tertawa (S10 penutup).
- Posisi: S10 di belakang meja x≈300, z=0; pemilik kapal x≈200,
  penjamin x≈430 (keduanya figuran sederhana, 4 ekspresi tiap
  tokoh: neutral/blink/smile/thinking).

### FIGURAN
- **KAMBING A & B** (chibi, putih #f8f9fa, tanduk kecil cokelat,
  ekspresi senang/melompat): S3 di dekat semak x≈420/480, z=0;
  A mengikuti Kaldi di S5 (belakang, z=150, skala lebih kecil).
  Bagian: body-kambing.png, head-kambing-{neutral,happy}.png,
  4 kaki terpisah (gerak melompat, bukan jalan).
- **PENGUNJUNG KEDAI 1 & 2** (S7–S8, S11 absen): boneka sederhana
  — jubah teal & jubah ungu, masing-masing 5 ekspresi
  (neutral/blink/thinking/laugh/sad). Posisi duduk di bantal
  x≈180 dan x≈480, z=0, HIP_SIT −140.
- **PENJAGA 1511** (S8): seragam gelap + sorban gelap, ekspresi
  stern (1 varian + blink), berdiri di pintu x≈560, z=100.
- **BARISTA + PELANGGAN MODERN** (S1, S2, S14): barista apron hijau,
  pelanggan kemeja biru; ekspresi: neutral/smile/sleepy/happy.
  Pelanggan tidur di S2 (ekspresi "sleepy" + glyph "Z").
- **FIGURAN FINLANDIA** (S13): sweter merah + topi rajut, ekspresi
  senang/bahagia-mata-tertutup; duduk di teras x≈300, z=0.
- **MUSISI OUD** (S7 latar): figuran duduk sudut x≈600, z=200,
  tangan memetik pelan (loop kecil).

Perpustakaan ekspresi total: senang, bahagia mata tertutup,
melirik licik (dipakai Pengunjung 2 saat S7? — diputuskan: TIDAK
dipakai di video ini; sly dicadangkan untuk produksi cerita —
ekspresi yang dipakai: senang, bahagia-mata-tertutup, bertekad,
sedih, terkejut, berpikir, tertawa, tenang/calm, stern, sleepy =
≥8 terbaca di video). Reaction close-up baku v8: S4 (Kaldi) dan
S14 (pelanggan).

## Sprite & peta set per adegan (SATU salinan per benda interaktif)

Aturan v6: latar = PANGGUNG KOSONG (prompt aset melarang furnitur/
properti/karakter di bidang latar); setiap benda interaktif = sprite
TEPAT SATU, karakter menyentuhnya dengan bayangan kontak. Bidang
setiap adegan: far (z=800, haze) / back-wall (z=460) / mid-set
(z=260) / floor (z=60) / aktor+properti (z=0) / foreground okluder
(z=−280) / siluet lewat (z=−420, bila ada).

### Adegan 1 — Kedai modern pagi (S1, S2, S14; satu set dipakai ulang)
- far: jendela-langit-pagi.jpg (z=800) — langit biru + gedung kota.
- wall: dinding-kedai.png (z=460) — dinding krem, SATU jam dinding,
  SATU papan menu (kosong di S2, terisi di S1/S14 — SATU papan,
  kontennya diganti via div, bukan dua sprite).
- counter: konter-kayu.png (z=260) — konter kayu + teko.
- floor: lantai-kedai.png (z=60) — lantai kayu + karpet kecil.
- z=0: meja-depan.png + cangkir-kosong.png (S1) / cangkir-isi.png
  (S14) + cangkir-teh.png (S14, SATU cangkir teh) + kursi-kosong
  ×3 (S2, posisi tetap) + pelanggan-tidur (S2).
- fg (z=−280): fg-daun-jendela.png (dahan + daun menjulur kanan
  atas, okluder).
- Palet: krem #fff3e0, cokelat kopi #6f4e37, oranye #ff9f1c, hijau
  #2e933c. S2 dijenuhkan turun (dunia tanpa kopi).

### Adegan 2 — Padang Ethiopia (S3, S4, S5)
- far: langit-ethiopia.jpg (z=800) — langit + awan + burung.
- wall: bukit-hijau.png (z=460) — 2 lapis bukit.
- mid: semak-kopi.png (z=260) — SATU semak berbuah merah (pusat
  x≈400, y≈950); S5 diganti biara-batu.png (dinding batu + SATU
  pintu + SATU jendela) di posisi yang sama.
- floor: padang-rumput.png (z=60) — rumput + jalan tanah (S5).
- z=0: dahan-buah.png (okluder kanan atas, S4), keranjang-buah.png
  (S5, di tangan Kaldi).
- fg (z=−280): fg-dahan.png (S4, dahan berbuah menjulur).
- Palet: hijau #3fa34d, biru #4aa8e0, merah buah #e63946, krem
  #f5e6c8.

### Adegan 3 — Ruang Sufi / masjid Yaman (S6, malam — dibenarkan)
- far: jendela-bulan.png (z=800) — langit malam + bulan sabit.
- wall: dinding-masjid.png (z=460) — lengkung + ornamen sederhana.
- mid: rak-buku.png (z=260) — rak rendah + kitab (SATU tumpuk).
- floor: karpet-merah.png (z=60) — karpet bermotif.
- z=0: meja-rendah.png + lampu-minyak.png (SATU lampu) +
  teko-kecil.png + cangkir-sufi.png (SATU cangkir).
- fg (z=−280): fg-tirai.png (tirai gelap menjulur kiri).
- Palet: emas #ffb703, putih #faf6ef, merah karpet #b23a48, biru
  malam #1d3557 (hanya bidang jauh).

### Adegan 4 — Kedai Mekkah (S7, S8, S11; satu set dipakai ulang)
- far: jalan-mekkah.jpg (z=800) — jalan + bangunan lewat jendela.
- wall: dinding-moor.png (z=460) — lengkung Moor + jendela.
- mid: rak-rempah.png (z=260) — rak + guci (bukan furnitur duduk).
- floor: lantai-kedai-mekkah.png (z=60).
- z=0: meja-bundar.png (SATU meja) + papan-catur.png (SATU papan,
  bidak di S7, berantakan/kosong di S8/S11) + bantal-lantai ×3
  (posisi tetap) + cangkir ×2 di meja.
- fg (z=−280): fg-tirai-mekkah.png.
- Palet: krem #f5e6c8, teal #2a9d8f, merah #b23a48, emas #ffb703.
  S8 cahaya menyempit; S11 dijenuhkan turun (ruangan kosong).

### Adegan 5 — Peta laut (S9, infografis)
- Semua digambar div/SVG di kode: laut, garis pantai, garis rute
  putus-putus, kompas mawar, kapal-layar (SATU kapal, SVG +
  karung kopi di geladak), label tahun 850 / 1400-an / 1511 / 1652.
- Palet: biru laut #4aa8e0, krem peta #f5e6c8, cokelat #8b5e3c,
  merah #e63946.

### Adegan 6 — Kedai Lloyd, London (S10)
- far: pelabuhan-london.jpg (z=800) — pelabuhan + kapal + siluet
  pelaut lalu-lalang.
- wall: dinding-lloyd.png (z=460) — dinding kayu + jendela besar.
- mid: rak-pipa.png (z=260).
- floor: lantai-kayu-gelap.png (z=60).
- z=0: meja-panjang.png (SATU meja) + peta-laut-kertas.png (SATU
  peta) + lilin.png (SATU lilin) + cangkir ×2.
- fg (z=−280): fg-lampu-gantung.png (lampu gantung okluder).
- Palet: cokelat kayu #8b5e3c, krem #f5e6c8, biru #4aa8e0, emas
  #ffb703.

### Adegan 7 — Panggung angka (S12, infografis)
- Latar div: krem polos + garis cakrawala kota modern (bidang jauh,
  SVG). Menara cangkir (div/SVG, pop-in stagger), karung Brasil ×3
  (SVG, label "BRASIL"), label DigitRoll "2,25 MILIAR cangkir/hari"
  dan "37% DUNIA".
- Palet: krem #fff3e0, cokelat #6f4e37, hijau Brasil #2e933c,
  kuning #ffb703.

### Adegan 8 — Teras Finlandia (S13)
- far: langit-salju.jpg (z=800) — langit dingin + pepohonan salju.
- wall: dinding-kayu-teras.png (z=460).
- mid: pagar-salu.png (z=260) — pagar kayu bersalju.
- floor: teras-salju.png (z=60).
- z=0: meja-teras.png (SATU meja) + cangkir-besar.png (di tangan
  tokoh) + cangkir-kecil ×4 (di meja, visual "±4 cangkir/hari") +
  grafik-batang.png (div/SVG, "$250 MILIAR").
- fg (z=−280): fg-dahan-salju.png.
- Palet: putih salju #f8f9fa, merah #e63946, cokelat #6f4e37, biru
  dingin #a8d8ea.

## Beat infografis (div/SVG di kode, bukan sprite generate)
1. **S9 — Peta + garis waktu mini:** garis rute Venesia→London
   tergambar (stroke-dashoffset), kapal berlayar, label tahun
   850 / 1400-an / 1511 / 1652 di tepi peta; chip "1652 · LONDON"
   pop-in f1700–1740.
2. **S12 — Menara cangkir + karung Brasil:** cangkir pop-in stagger
   ≤50 ms (f2268–2360); DigitRoll "0 → 2,25 MILIAR cangkir/hari"
   (f2360–2440); karung Brasil masuk + label "37% DUNIA"
   (f2440–2508).
3. **S13 — 4 cangkir + grafik pasar:** 4 cangkir kecil menyala satu
   per satu (f2600–2680); grafik batang tumbuh ke "$250 MILIAR"
   (f2680–2736). Angka HANYA dari fakta brief.

## Koreografi kamera — ringkasan
CAM_KEYS (tabel lengkap di atas): push-in hook S1; high-angle track
S2; low-angle track S3; ECU→close-up S4 (dolly 573, fg fade);
eye-level track + walk-in-depth S5; over-shoulder + push-in S6;
wide + push-in S7; dutch tilt S8; top-down track S9; eye-level
push-in jabat tangan S10; high-angle track S11 (rima S2); top-down-¾
push-in S12; eye-level push-in S13; eye-level → close-up reaksi +
pull-back penutup S14. Semua gerakan eased (camAt smoothstep),
tidak ada shot terkunci, tidak ada zoom seragam (dilarang v7).

## Daftar file aset (public/kopi/, digital 2D art)
Karakter: head-kaldi-{neutral,blink,look,surprise,smile,happy,
determined,thinking}.png, torso-kaldi.png, upperarm/forearm/thigh/
shin-kaldi L/R, keranjang-buah.png; head-sufi-{neutral,blink,
thinking,surprise,smile,sad,determined,calm}.png, torso-sufi.png,
lengan/kaki sufi L/R; head-lloyd-{neutral,blink,smile,thinking,
determined,happy,laugh,surprise}.png, torso-lloyd.png, lengan/kaki
lloyd L/R; body-kambing.png, head-kambing-{neutral,happy}.png,
kaki-kambing ×4; kepala/torso/lengan/kaki pengunjung-1/2, penjaga,
barista, pelanggan, figuran-finlandia, musisi-oud (setiap figuran
≥4 ekspresi kepala).
Set: lihat daftar per adegan di atas (far/wall/mid/floor/fg per
adegan; peta S9 + panggung S12 digambar di kode).
Lembar sumber: production-kopi/sheets/ (nama digi-*); pemotong:
production-kopi/cut_chibi.py + cut_planes.py (pola
production-hiduptest3): kroma magenta + despill + erosi; dinding
dideteksi warna + dilubangi.

## Gerbang QA (semua wajib, di video final)
1. **Tear scan** penuh 3024 frame: 0 frame hitam/robek (qa_scan.py).
2. **LIFE GATE v6:** pasangan frame 0,4 dtk di momen tertahan
   (S2 pelanggan tidur ±f200; S7 kedai ramai ±f1280; S11 ruangan
   kosong ±f2150): gerak bagian tubuh nyata terukur (bukan hanya
   translasi utuh).
3. **DEPTH GATE v7:** track lateral murni (S2 ±f150/f165; S11
   ±f2100/f2115) — perpindahan fitur dekat (z=0) vs jauh (z=800):
   dekat WAJIB ≥1,8× jauh; laporkan kedua angka (target desain
   ≥2,0×).
4. **DOF close-up:** varians Laplacian wilayah wajah pada frame
   close-up (S4 ±f660; S14 ±f2960) harus JAUH lebih tinggi dari
   wilayah dinding di frame yang sama (wajah tajam, latar lunak).
5. **PROPORSI:** ukur di still berdiri (Kaldi ±f400): tinggi kepala /
   tinggi total figur WAJIB 35–45%; laporkan kedua angka piksel
   (target 175/410 = 42,7%).
6. **EKSPRESI:** still ≥8 ekspresi pada ukuran render final
   (berpikir, terkejut, senang, bertekad, bahagia-mata-tertutup,
   sedih, tertawa, tenang/calm, stern, sleepy) — semua terbaca jelas.
7. **Koherensi set:** tiap benda interaktif TEPAT SATU (satu semak
   kopi, satu meja per kedai, satu papan catur, satu cangkir di
   tangan per tokoh, satu peta Lloyd, satu lampu Sufi); kontak
   duduk/kaki benar; denah vs plate diperiksa — tidak ada furnitur
   ganda plate-vs-sprite.
8. **Palet:** mean luma frame sampel tinggi (siang cerah) kecuali
   S6 malam yang dibenarkan tertulis (wajah/tangan tetap hangat
   terang).
9. **Chip overlap (Method v4):** `scripts/chip_overlap.py` pada semua
   still ber-chip (S5 "LEGENDA", S7 "SEKOLAH KEBIJAKSANAAN", S8
   "1511", S9 "1652 · LONDON", S10 "LLOYD'S OF LONDON", S11 teks
   layar, S12/S13 label angka) — chip bertumpuk pakai jarak +96,
   FAIL = blokir render.
10. **Sinkron audio:** energi narasi hadir di SEMUA jendela baris
    (verifikasi pasca-mix, pola make_mix.py); subtitle karaoke
    MarginV 340, pil kata aktif gelap (v8).
