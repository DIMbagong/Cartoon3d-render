# DENAH — Syukur2-720: "Bagaimana Jika Air Bersih Tidak Pernah Mengalir dari Keran?"

Produksi What If Syukur, RHYTHMop Shorts 9:16, 720×1280 @30fps,
TOTAL **2892 frame (96,4 dtk)** — estimasi pra-TTS (lihat SCRIPT.md;
angka final diganti hasil ukur prep_voice.py). Komposisi Remotion:
`src/videos/syukur2/Syukur2.tsx`, id `Syukur2-720`. Gaya: Method v9
DIGITAL 2D ART (flat bersih, cel shading lembut, tepi bersih —
TANPA tekstur kertas/kardus/tepi sobek di mana pun). Boneka chibi
v6/v8, set multiplane v7, rig CameraStage dari
`src/videos/hiduptest2/CameraStage.tsx` (dipakai ulang, bukan ditulis
ulang). Koordinat piksel ruang bidang 720×1280, fokal f = 700
(sama dengan DENAH3).

## Rig kamera (CameraStage, dipakai ulang persis)
`kz(z) = 700/(700+z)`, `dollyScale(z, dolly) = (700+z)/(700+z-dolly)`,
`floorY(z) = 690 + 494·kz(z)`, `planeTransform` / `planeBlur` /
`camAt` (eased smoothstep antar keyframe — tidak pernah linear).
Koreografi = CAM_KEYS di bawah (satu key per shot, + key sisipan
untuk interrupt/close-up). Foreground okluder (z=−280) di-fade out
saat dolly >420 (pola DENAH3) — terjadi di S13 (dolly 573) dan S14
(dolly 573).

| Shot | Frame | camX | camY | camD | focusZ | blurDiv | Maksud |
|---|---|---|---|---|---|---|---|
| S1 | 0 | 0 | 0 | 0 | 0 | 90 | keran mengalir, hook |
| S1 | 108 | 0 | 0 | 120 | 0 | 90 | push-in ke keran |
| S2 | 108 | −40 | −30 | 0 | 0 | 90 | high angle, dapur pagi utuh |
| S2 | 200 | 120 | −30 | 40 | 0 | 90 | track lateral + Anak meneguk |
| S2 | 312 | 120 | −30 | 40 | 0 | 90 | tahan |
| S3 | 312 | −120 | 0 | 0 | 0 | 90 | low angle halaman + sumur |
| S3 | 450 | 40 | 0 | 150 | 0 | 90 | track Ibu + timba naik |
| S3 | 528 | 40 | 0 | 150 | 0 | 90 | tahan |
| S4 | 528 | −100 | 0 | 0 | 0 | 90 | jalan ke sumur |
| S4 | 756 | 60 | 0 | 100 | 0 | 90 | tiba di sumur, timba turun |
| S5 | 756 | 0 | 0 | 0 | 0 | 90 | top-down tiga ember |
| S5 | 960 | 0 | −40 | 150 | 0 | 60 | push-in ke label ember |
| S6 | 960 | 0 | 0 | 0 | 0 | 90 | dapur siang, gelas kosong |
| S6 | 1060 | 0 | 0 | 100 | 0 | 60 | cut close-up gelas kosong |
| S6 | 1176 | 0 | 0 | 0 | 0 | 90 | kembali medium |
| S7 | 1176 | 0 | 10 | 0 | 0 | 90 | over-shoulder gayung |
| S7 | 1380 | 0 | 40 | 150 | 0 | 60 | push-in wajah Anak |
| S8 | 1380 | −40 | −30 | 0 | 0 | 90 | high angle antrean sumur |
| S8 | 1480 | 120 | −30 | 40 | 0 | 90 | track lateral antrean |
| S8 | 1596 | 120 | −30 | 40 | 0 | 90 | tahan |
| S9 | 1596 | 0 | −60 | 0 | 0 | 90 | top-down ¾ menara gelas |
| S9 | 1836 | 0 | −40 | 150 | 0 | 60 | push-in menara |
| S10 | 1836 | −60 | 0 | 0 | 0 | 90 | track Ibu bolak-balik |
| S10 | 2040 | 0 | 0 | 120 | 0 | 60 | push-in jam dinding |
| S11 | 2040 | 0 | 0 | 0 | 0 | 90 | sepuluh gelas di meja |
| S11 | 2256 | 0 | 10 | 120 | 0 | 60 | push-in deretan gelas |
| S12 | 2256 | 0 | 0 | 60 | 0 | 60 | dutch tilt ±5°, Anak lelah |
| S12 | 2460 | 0 | 20 | 150 | 0 | 60 | push-in ke Anak berdiri |
| S13 | 2460 | 0 | 0 | 0 | 0 | 90 | kembali dapur, keran mengalir |
| S13 | 2620 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP reaksi Anak (skala z=0 = 5,50×; wajah 175×5,5 = 962 px = 75% frame ✓); fg okluder fade out f2600–2620, fade in f2680–2700 |
| S13 | 2700 | 0 | 0 | 0 | 0 | 90 | kembali netral |
| S14 | 2700 | 0 | 0 | 0 | 0 | 90 | meja: gelas keran + ember |
| S14 | 2840 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP reaksi Ibu (75% frame ✓); fg fade out f2820–2840 |
| S14 | 2880 | 10 | 14 | 268 | 0 | 38 | pull-back penutup + rack focus |

Catatan: tidak ada 3 shot berurutan dengan sudut+framing sama —
urutan sudut: eye-level → high → low → eye-level-track →
top-down → eye-level → over-shoulder → high → top-down-¾ →
eye-level-track → eye-level → dutch → eye-level-close-up →
eye-level-close-up (S14 dibedakan dari S13 oleh tokoh close-up
yang berbeda — Anak vs Ibu — dan split gelas/ember).

## Karakter CHIBI (bagian boneka, metrik DENAH3 dipakai ulang)
Tinggi berdiri total ≈ 410 px ruang bidang; HEAD_H 175 (kepala
42,7% ✓ 35–45%); TORSO_H 155; UA_L/FA_L 64/68; TH_L/SH_H 56/72;
LEG_TOT 118; HIP_STAND −118; HIP_SIT −140; shoulderY torsoTop+26.
Kepala semua varian pivot bawah-tengah (headOx 0,5). Kedip = varian
blink 3 frame. Gerak v6 utuh: siklus jalan fase-dari-jarak, gestur
lengan bersendi, kepala menoleh/miring, kedip tak serempak, napas,
squash-stretch 0,95–1,05. Tidak ada pose membeku >0,5 dtk.

### IBU — ibu rumah tangga Indonesia ±30-an (tokoh utama)
- Tampilan: kulit sawo matang, rambut hitam diikat (sanggul kecil),
  daster biru cerah #3a86e0 bermotif bunga kecil, selendang kuning
  di bahu, sandal jepit.
- Bagian: head-ibu-{neutral,blink,look,smile,happy,bliss,thinking,
  sad,surprised,determined}.png (10), torso-ibu.png, upperarm/
  forearm L/R, thigh/shin L/R. Properti khas: ember-ibu.png (ember
  yang selalu ia bawa, S4/S8/S10 — SATU ember milik Ibu).
- Ekspresi dipakai: senang (S2 memasak, S4 jalan), berpikir (S3
  menatap sumur, S6 menuang, S8 antre), bertekad (S4/S10
  bolak-balik), senang→bahagia-mata-tertutup (S13/S14 penutup),
  terkejut (tidak dipakai Ibu — dicadangkan untuk Anak).
- Posisi: S2 di kompor x≈480, z=0; S3 di sumur x≈300, z=0; S4 jalan
  x 150→520, z 0→300 (walk-in-depth); S8 antrean x≈200, z=0; S10
  bolak-balik sumur↔dapur x 200↔520; S13/S14 di dapur x≈300, z=0.

### ANAK — anak Indonesia ±10 th (tokoh utama kedua)
- Tampilan: kulit sawo matang, rambut hitam pendek rapi, mata
  cokelat besar pupil besar, kaus hijau cerah #2e933c, celana pendek
  biru gelap, sandal jepit merah.
- Bagian: head-anak-{neutral,blink,look,smile,happy,bliss,sad,
  surprised,thinking,tired}.png (10), torso-anak.png, upperarm/
  forearm L/R, thigh/shin L/R. Properti khas: gelas-anak.png (SATU
  gelas milik Anak, S2/S6/S13 — kosong di S6, penuh di S2/S13).
- Ekspresi dipakai: bahagia-mata-tertutup (S2 meneguk, S7 mengguyur,
  S13 meneguk), terkejut (S3 menunjuk sumur, S13), sedih (S6 gelas
  kosong, S8 menggambar), berpikir (S6/S8/S10/S12), lelah/tired
  (S12 beranda), senang (S4/S7/S14 melambai).
- Posisi: S2 di meja x≈360, z=0; S3 di belakang Ibu x≈420, z=100;
  S4 jalan mengikuti x 200→480, z 50→300; S6 di meja x≈360, z=0;
  S7 di kamar mandi x≈360, z=0 (duduk di bangku kecil, HIP_SIT
  −140); S8 duduk di batu x≈520, z=150; S12 di anak tangga beranda
  x≈360, z=0 (duduk); S13/S14 di dapur x≈360, z=0.

### AYAH — figuran (suami, ±30-an)
- Tampilan: kulit sawo matang, rambut hitam pendek, kemeja batik
  cokelat muda, celana panjang abu, sandal.
- Bagian: head-ayah-{neutral,blink,smile,happy}.png (4),
  torso-ayah.png, lengan/kaki L/R.
- Ekspresi dipakai: senang (S2 baca koran), bahagia (S13 bersulang
  gelas), senang (S14 jempol).
- Posisi: S2 di ujung meja x≈560, z=100; S13 di ujung meja x≈560,
  z=100; S14 di latar x≈560, z=150.

### FIGURAN ANTREAN (S8)
- **TETANGGA 1** (ibu-ibu tetangga, daster ungu): head-tetangga1-
  {neutral,blink,smile,laugh}.png (4), torso + lengan/kaki.
  Posisi x≈380, z=0; ekspresi senang + tertawa saat mengobrol.
- **TETANGGA 2** (bapak tetangga, kaus abu + topi cap): head-
  tetangga2-{neutral,blink,tired,smile}.png (4), torso + lengan/kaki.
  Posisi x≈480, z=100, bersandar di pagar; ekspresi lelah/tired.

Perpustakaan ekspresi total di video: senang, bahagia-mata-tertutup,
bertekad, sedih, terkejut, berpikir, lelah/tired, tertawa, melirik
(look), netral = ≥8 terbaca di video (10 dipakai). Reaction close-up
baku v8: S13 (Anak) dan S14 (Ibu).

## Sprite & peta set per adegan (SATU salinan per benda interaktif)

Aturan v6: latar = PANGGUNG KOSONG (prompt aset melarang furnitur/
properti/karakter di bidang latar); setiap benda interaktif = sprite
TEPAT SATU, karakter menyentuhnya dengan bayangan kontak. Bidang
setiap adegan: far (z=800, haze) / back-wall (z=460) / mid-set
(z=260) / floor (z=60) / aktor+properti (z=0) / foreground okluder
(z=−280) / siluet lewat (z=−420, bila ada).

### Adegan 1 — Dapur rumah (S1, S2, S6, S13, S14; satu set dipakai ulang)
- far: jendela-langit-pagi.jpg (z=800) — langit biru + atap tetangga.
- wall: dinding-dapur.png (z=460) — dinding krem, SATU jendela besar,
  SATU jam dinding (jarum diam di S2; S6/S13 tetap diam — jam yang
  berputar cepat hanya ada di S10 di dinding halaman, bukan di sini).
- mid: rak-piring.png (z=260) — rak kayu + piring/mangkuk (bukan
  furnitur duduk).
- floor: lantai-dapur.png (z=60) — lantai keramik + keset kecil.
- z=0: wastafel-keran.png (SATU wastafel + SATU KERAN — properti kunci
  video; keran kering di S6, mengalir di S1/S2/S13/S14) +
  meja-makan.png (SATU meja) + teko-teh.png (SATU teko) +
  gelas-anak.png (SATU gelas Anak) + ember-setengah.png (S6, SATU
  ember di lantai) + kursi ×2 (posisi tetap) + kucing-tidur.png
  (S2, di ambang jendela bidang jauh — figuran hewan, diam tidur).
- fg (z=−280): fg-tanaman-gantung.png (tanaman gantung menjulur
  kanan atas, okluder).
- Palet: krem #fff3e0, biru air #4aa8e0, oranye #ff9f1c, hijau #2e933c.
  S6 cahaya lebih kuning-panas; S13/S14 palet penuh.

### Adegan 2 — Halaman + sumur (S3, S4, S5, S8, S10, S12; satu set dipakai ulang)
- far: langit-halaman.jpg (z=800) — langit + awan + atap rumah
  tetangga.
- wall: pagar-bambu.png (z=460) — pagar bambu + dinding rumah
  tetangga.
- mid: pohon-mangga.png (z=260) — SATU pohon mangga besar (bayangan
  daun jatuh ke lantai halaman).
- floor: tanah-halaman.png (z=60) — tanah + jalan setapak + rumput
  tepi.
- z=0: sumur-timba.png (SATU sumur batu + timba + tali — pusat
  x≈360) + ember.png (SATU file sprite, instansi berulang dengan
  posisi berbeda: Ibu, Anak, antrean) + gayung.png (SATU gayung,
  S5/S12 tergeletak) + batu-duduk.png (S8, SATU batu tempat Anak
  duduk) + jam-dinding-halaman.png (S10, SATU jam besar di dinding
  rumah — jarum berputar cepat hanya di S10).
- fg (z=−280): fg-dahan-mangga.png (dahan + daun menjulur kiri atas,
  okluder).
- Palet: hijau mangga #3fa34d, biru langit #4aa8e0, cokelat tanah
  #b08968, krem #f5e6c8. S8/S12 cahaya emas sore (tetap cerah).

### Adegan 3 — Kamar mandi (S7)
- far: jendela-kecil.png (z=800) — langit siang lewat jendela kecil.
- wall: dinding-biru.png (z=460) — dinding keramik biru muda.
- mid: rak-kamar-mandi.png (z=260) — rak kecil + sabun (SATU sabun).
- floor: lantai-kamar-mandi.png (z=60).
- z=0: bak-mandi.png (SATU bak plastik biru) + gayung.png (SATU
  gayung merah — file yang sama dengan S5/S12, SATU gayung di
  video) + ember.png (SATU ember di samping bak) + bangku-kecil.png
  (SATU bangku tempat Anak duduk).
- fg (z=−280): fg-handuk.png (handuk kuning tergantung menjulur,
  okluder).
- Palet: biru bak #4aa8e0, merah gayung #e63946, kuning #ffb703,
  krem #fff3e0.

### Adegan 4 — Panggung angka (S9, S11; satu set dipakai ulang)
- Latar div: krem polos + garis cakrawala kota modern (bidang jauh,
  SVG). S9: menara gelas + jeriken (div/SVG, pop-in stagger),
  empat gelas besar (3 jernih + 1 keruh), label DigitRoll
  "2,1 MILIAR orang" dan "1 DARI 4 ORANG". S11: sepuluh gelas kecil
  berderet (4 jernih menyala + 6 meredup), galon isi ulang + jeriken
  kecil di belakang (visual sumber air, tanpa angka narasi baru),
  label DigitRoll "36%" + chip "RUMAH TANGGA INDONESIA — AIR MINUM
  AMAN (KEMENKES 2025)".
- Palet: krem #fff3e0, biru air #4aa8e0, kuning label #ffb703,
  cokelat keruh #8b5e3c / abu keruh #9a8c7a.

## Beat infografis (div/SVG di kode, bukan sprite generate)
1. **S5 — Tiga ember sehari:** ember pop-in satu per satu
   (f756–940) + label "MASAK" / "MANDI" / "CUCI" + chip
   "1 HARI = 3 EMBER, SEMUA DIANGKAT TANGAN" (hitungan ember
   keluarga dalam cerita, BUKAN statistik — dicatat di SCRIPT.md).
2. **S9 — Menara gelas + 1 dari 4:** gelas/jeriken pop-in stagger
   ≤50 ms (f1596–1680); DigitRoll "0 → 2,1 MILIAR orang"
   (f1680–1760); empat gelas besar menyala, gelas keempat keruh +
   label "1 DARI 4 ORANG" (f1760–1836). Angka HANYA dari fakta brief.
3. **S10 — 200 juta jam:** jejak langkah Ibu tergambar garis
   putus-putus (f1836–1990, dua putaran sumur→dapur); jam dinding
   berputar cepat + DigitRoll "0 → 200 JUTA" + label "200 JUTA JAM /
   HARI" dan label kecil "≈ 22.800 TAHUN" (f1990–2040). Angka HANYA
   dari fakta brief (UNICEF).
4. **S11 — 10 gelas Indonesia:** sepuluh gelas pop-in (f2040–2120);
   empat gelas jernih menyala, enam meredup (f2120–2190); DigitRoll
   "0 → 36%" + chip sumber Kemenkes 2025 (f2190–2256). Angka HANYA
   dari fakta brief.

## Koreografi kamera — ringkasan
CAM_KEYS (tabel lengkap di atas): push-in hook S1; high-angle track
S2; low-angle track S3; eye-level track + walk-in-depth S4; top-down
push-in S5; eye-level + interrupt close-up gelas S6; over-shoulder +
push-in S7; high-angle track S8 (rima S2); top-down-¾ push-in S9;
eye-level track S10; eye-level push-in S11; dutch tilt S12; eye-level
→ close-up reaksi Anak + pull-back S13; eye-level → close-up reaksi
Ibu + pull-back penutup S14. Semua gerakan eased (camAt smoothstep),
tidak ada shot terkunci, tidak ada zoom seragam (dilarang v7).

## Daftar file aset (public/syukur2/, digital 2D art)
Karakter (74 berkas): head-ibu-{neutral,blink,look,smile,happy,bliss,
thinking,sad,surprised,determined}.png (10), torso-ibu.png,
upperarm/forearm/thigh/shin-ibu L/R (8), ember-ibu.png;
head-anak-{neutral,blink,look,smile,happy,bliss,sad,surprised,
thinking,tired}.png (10), torso-anak.png, upperarm/forearm/thigh/
shin-anak L/R (8), gelas-anak.png; head-ayah-{neutral,blink,smile,
happy}.png (4), torso-ayah.png, lengan/kaki ayah L/R (8);
head-tetangga1-{neutral,blink,smile,laugh}.png (4), torso-tetangga1.png,
lengan/kaki tetangga1 L/R (8); head-tetangga2-{neutral,blink,tired,
smile}.png (4), torso-tetangga2.png, lengan/kaki tetangga2 L/R (8).
Set: lihat daftar per adegan di atas (far/wall/mid/floor/fg per
adegan; panggung S9/S11 digambar di kode).
Lembar sumber: production-syukur2/sheets/ (nama digi-*); pemotong:
production-syukur2/cut_chibi.py + cut_planes.py (pola
production-hiduptest3): kroma magenta + despill + erosi; dinding
dideteksi warna + dilubangi.

## Gerbang QA (semua wajib, di video final)
1. **Tear scan** penuh 2892 frame: 0 frame hitam/robek (qa_scan.py).
2. **LIFE GATE v6:** pasangan frame 0,4 dtk di momen tertahan
   (S2 dapur pagi ±f260; S8 antrean ±f1520; S12 beranda ±f2360):
   gerak bagian tubuh nyata terukur (bukan hanya translasi utuh).
3. **DEPTH GATE v7:** track lateral murni (S2 ±f200/f215; S8
   ±f1480/f1495) — perpindahan fitur dekat (z=0) vs jauh (z=800):
   dekat WAJIB ≥1,8× jauh; laporkan kedua angka (target desain
   ≥2,0×).
4. **DOF close-up:** varians Laplacian wilayah wajah pada frame
   close-up (S13 ±f2660; S14 ±f2860) harus JAUH lebih tinggi dari
   wilayah dinding di frame yang sama (wajah tajam, latar lunak).
5. **PROPORSI:** ukur di still berdiri (Ibu ±f600; Anak ±f600):
   tinggi kepala / tinggi total figur WAJIB 35–45%; laporkan kedua
   angka piksel (target 175/410 = 42,7%).
6. **EKSPRESI:** still ≥8 ekspresi pada ukuran render final
   (senang, bahagia-mata-tertutup, bertekad, sedih, terkejut,
   berpikir, lelah/tired, tertawa, melirik/look, netral) — semua
   terbaca jelas.
7. **Koherensi set:** tiap benda interaktif TEPAT SATU (satu keran,
   satu sumur, satu gayung, satu bak mandi, satu gelas Anak, satu
   meja dapur, satu jam dinding per lokasi); kontak duduk/kaki
   benar; denah vs plate diperiksa — tidak ada furnitur ganda
   plate-vs-sprite.
8. **Palet:** mean luma frame sampel tinggi (siang cerah) di SEMUA
   shot — tidak ada adegan malam di video ini; S8/S12 sore
   keemasan tetap cerah.
9. **Chip overlap (Method v4):** `scripts/chip_overlap.py` pada semua
   still ber-chip (S3 "TANPA KERAN", S5 label ember + chip "1 HARI =
   3 EMBER", S9 label angka + "1 DARI 4 ORANG", S10 "200 JUTA JAM /
   HARI", S11 "36%" + chip Kemenkes, S14 "AIR KERAN"/"EMBER SUMUR")
   — chip bertumpuk pakai jarak +96, FAIL = blokir render.
10. **Sinkron audio:** energi narasi hadir di SEMUA jendela baris
    (verifikasi pasca-mix, pola make_mix.py); subtitle karaoke
    MarginV 340, pil kata aktif gelap (v8).
