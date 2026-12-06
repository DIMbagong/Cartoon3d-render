# DENAH — Sabun720: "Bagaimana Jika Sabun Tidak Pernah Ditemukan?"

Produksi What If Sejarah, RHYTHMop Shorts 9:16, 720×1280 @30fps,
TOTAL **~3504 frame (~116,8 dtk)** — estimasi pra-TTS (lihat SCRIPT.md;
angka final diganti hasil ukur prep_voice.py). Komposisi Remotion:
`src/videos/sabun/Sabun.tsx`, id `Sabun720`. Gaya: Method v9 DIGITAL 2D
ART (flat bersih, cel shading lembut, tepi bersih — TANPA tekstur
kertas/kardus/tepi sobek di mana pun). Boneka chibi v6/v8, set
multiplane v7, rig CameraStage dari
`src/videos/hiduptest2/CameraStage.tsx` (dipakai ulang, bukan ditulis
ulang). Koordinat piksel ruang bidang 720×1280, fokal f = 700
(sama dengan DENAH Kopi).

## Rig kamera (CameraStage, dipakai ulang persis)
`kz(z) = 700/(700+z)`, `dollyScale(z, dolly) = (700+z)/(700+z-dolly)`,
`floorY(z) = 690 + 494·kz(z)`, `planeTransform` / `planeBlur` /
`camAt` (eased smoothstep antar keyframe — tidak pernah linear).
Koreografi = CAM_KEYS di bawah (satu key per shot, + key sisipan
untuk interrupt/close-up). Foreground okluder (z=−280) di-fade out
saat dolly >420 (pola Kopi) — hanya terjadi di S4 (dolly 573) dan
S14 (dolly 573).

Estimasi frame dari SCRIPT.md (LINE_FRAMES pra-ukur):
LF_est = [0, 78, 261, 534, 807, 1056, 1317, 1566, 1815, 2010, 2322, 2622, 2844, 3105]
TOTAL_est = 3504. Sabun.tsx WAJIB memakai LINE_FRAMES terukur dari
prep_voice.py (pola Kopi: CAM_KEYS diskalakan proporsional ke batas
shot baru).

| Shot | Frame | camX | camY | camD | focusZ | blurDiv | Maksud |
|---|---|---|---|---|---|---|---|
| S1 | 0 | 0 | 0 | 0 | 0 | 90 | sabun batang, hook |
| S1 | 78 | 0 | 0 | 120 | 0 | 90 | push-in ke sabun |
| S2 | 78 | -40 | -30 | 0 | 0 | 90 | high angle, kamar mandi kusam |
| S2 | 160 | 120 | -30 | 40 | 0 | 90 | track lateral + cut ke tangan |
| S2 | 261 | 120 | -30 | 40 | 0 | 90 | tahan |
| S3 | 261 | -120 | 0 | 0 | 0 | 90 | low angle Babilonia |
| S3 | 450 | 40 | 0 | 100 | 0 | 90 | track Babilonia + kuali |
| S3 | 534 | 40 | 0 | 100 | 0 | 90 | tahan |
| S4 | 534 | 0 | 20 | 200 | 0 | 60 | ECU tangan + wol |
| S4 | 620 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP wajah Penenun (wajah 175×5,5 = 962 px = 75% frame ✓); fg okluder fade out f600–620, fade in f780–807 |
| S4 | 807 | 0 | 0 | 0 | 0 | 90 | kembali netral |
| S5 | 807 | -100 | 0 | 0 | 0 | 90 | over-shoulder Tabib |
| S5 | 1056 | 0 | 40 | 150 | 0 | 60 | push-in papirus |
| S6 | 1056 | -60 | 0 | 0 | 0 | 90 | wide pemandian Romawi |
| S6 | 1317 | 0 | 0 | 120 | 0 | 90 | push-in strigil |
| S7 | 1317 | -120 | -20 | 0 | 0 | 90 | high angle pasar Arab |
| S7 | 1566 | 60 | -20 | 60 | 0 | 90 | track lateral pasar |
| S8 | 1566 | -80 | 0 | 0 | 0 | 90 | low angle lab Leblanc |
| S8 | 1815 | 0 | 0 | 120 | 0 | 60 | push-in labu |
| S9 | 1815 | 0 | 0 | 0 | 0 | 90 | top-down meja lab |
| S9 | 2010 | 60 | 0 | 60 | 0 | 90 | track mengikuti tangan |
| S10 | 2010 | -40 | 0 | 0 | 0 | 90 | rumah sakit Wina |
| S10 | 2220 | 0 | 10 | 150 | 0 | 60 | push-in tangan + grafik |
| S10 | 2322 | 0 | 10 | 150 | 0 | 60 | tahan |
| S11 | 2322 | 0 | -60 | 0 | 0 | 90 | top-down ¾ molekul |
| S11 | 2622 | 0 | -40 | 150 | 0 | 60 | push-in tangan bersih |
| S12 | 2622 | -40 | -30 | 0 | 0 | 90 | high angle jalan kota |
| S12 | 2844 | 120 | -30 | 40 | 0 | 90 | track lateral (rima S2) |
| S13 | 2844 | 0 | 0 | 0 | 0 | 90 | kamar mandi + panel CDC |
| S13 | 3105 | 0 | 10 | 120 | 0 | 60 | push-in tangan berbusa |
| S14 | 3105 | 0 | 0 | 0 | 0 | 90 | kembali kamar mandi |
| S14 | 3300 | 0 | 180 | 573 | 0 | 30 | CLOSE-UP reaksi Anak (75% frame ✓); fg fade out f3280–3300 |
| S14 | 3504 | 10 | 14 | 268 | 0 | 38 | pull-back penutup + rack focus |

Catatan: tidak ada 3 shot berurutan dengan sudut+framing sama —
urutan sudut: eye-level → high → low → ECU → over-shoulder →
eye-level-wide → high → low → top-down → eye-level → top-down-¾ →
high → eye-level → eye-level-close-up (S14 dibedakan dari S13 oleh
close-up reaksi + split batang/cair).

## Karakter CHIBI (bagian boneka, metrik Kopi dipakai ulang)
Tinggi berdiri total ≈ 410 px ruang bidang; HEAD_H 175 (kepala
42,7% ✓ 35–45%); TORSO_H 155; UA_L/FA_L 64/68; TH_L/SH_H 56/72;
LEG_TOT 118; HIP_STAND −118; HIP_SIT −140; shoulderY torsoTop+26.
Kepala semua varian pivot bawah-tengah (headOx 0,5). Kedip = varian
blink 3 frame. Gerak v6 utuh: siklus jalan fase-dari-jarak, gestur
lengan bersendi, kepala menoleh/miring, kedip tak serempak, napas,
squash-stretch 0,95–1,05. Tidak ada pose membeku >0,5 dtk.

### ANAK — anak laki-laki modern (tokoh utama babak penutup + hook)
- Tampilan: kulit sawo matang, rambut hitam pendek, kaos biru #4361ee,
  celana pendek krem, sandal.
- Bagian: head-anak-{neutral,blink,smile,happy,thinking,surprise,
  determined,sad}.png (8), torso-anak.png, upperarm/forearm L/R,
  thigh/shin L/R.
- Ekspresi dipakai: berpikir (S1), sedih (S2 tangan kotor), senang
  (S13 cuci tangan), bahagia mata tertutup (S14 keringkan tangan).
- Posisi: S1/S2/S14 di depan wastafel x≈360, z=0; S13 sama.

### IBU — ibu modern (figuran kamar mandi)
- Tampilan: kulit sawo matang, rambut hitam panjang diikat, baju
  hijau #2e933c + apron krem.
- Bagian: head-ibu-{neutral,blink,smile,happy,thinking}.png (5),
  torso-ibu.png, lengan/kaki L/R.
- Ekspresi dipakai: senang (S1 menyeka cermin), sedih (S2 menggeleng),
  senang + jempol (S13/S14).
- Posisi: S1 x≈560 z=150 (latar, di depan cermin); S13/S14 x≈540 z=150.

### BABILONIA — pria Babilonia kuno (tokoh utama babak 1)
- Tampilan: kulit cokelat #8d5524, rambut hitam + ikat kepala putih,
  jubah cokelat #8b5e3c, ikat pinggang, sandal.
- Bagian: head-babilonia-{neutral,blink,thinking,surprise,smile,happy,
  determined,sad}.png (8), torso-babilonia.png, lengan/kaki L/R,
  tongkat-aduk.png (properti khas, di tangan kanan S3).
- Ekspresi dipakai: berpikir (S3 masuk), terkejut (S3 cairan kental),
  senang (S3 penemuan, S4 latar).
- Posisi: S3 masuk x≈80 → x≈380, floorY z=0; S4 latar x≈520, z=150.

### PENENUN — wanita pencuci wol Babilonia
- Tampilan: kulit cokelat, kerudung krem #f5e6c8, jubah teal #2a9d8f.
- Bagian: head-penenun-{neutral,blink,smile,happy,thinking}.png (5),
  torso-penenun.png, lengan/kaki L/R.
- Ekspresi dipakai: senang (S4 mengucek), berpikir (S4 kain kusam),
  senang (S4 kain bersih).
- Posisi: S4 di bak cuci x≈360, z=0.

### TABIB — tabib Mesir kuno
- Tampilan: kulit cokelat, kepala botak + ikat emas, kain putih
  #faf6ef, kalung emas lebar, sandal.
- Bagian: head-tabib-{neutral,blink,thinking,smile,surprise}.png (5),
  torso-tabib.png, lengan/kaki L/R.
- Ekspresi dipakai: berpikir (S5 meracik), senang (S5 menunjuk papirus).
- Posisi: S5 di meja batu x≈360, z=0.

### ROMAWI — pria toga Romawi
- Tampilan: kulit terang, rambut cokelat pendek, toga putih #f8f9fa
  + pita emas, sandal.
- Bagian: head-romawi-{neutral,blink,smile,thinking,surprise}.png (5),
  torso-romawi.png, lengan/kaki L/R.
- Ekspresi dipakai: senang (S6 menuang minyak), berpikir (S6 strigil).
- Posisi: S6 di bangku marmer x≈360, z=0.

### ARAB — pedagang sabun Arab abad ke-7
- Tampilan: kulit sawo matang, sorban putih, janggut hitam pendek,
  jubah putih #faf6ef + rompi teal.
- Bagian: head-arab-{neutral,blink,smile,happy,thinking}.png (5;
  "happy" = mata terpejam bahagia saat mencium sabun), torso-arab.png,
  lengan/kaki L/R.
- Ekspresi dipakai: senang (S7 reveal), bahagia mata tertutup (S7
  mencium sabun), senang (S7 laku).
- Posisi: S7 di meja pasar x≈360, z=0.

### LEBLANC — Nicolas Leblanc, penemu alkali murah
- Tampilan: kulit terang, wig putih keriting abad 18, jas biru
  #4361ee, kemeja putih + dasi leher, sepatu hitam.
- Bagian: head-leblanc-{neutral,blink,thinking,smile,determined}.png (5),
  torso-leblanc.png, lengan/kaki L/R.
- Ekspresi dipakai: berpikir (S8 menuang garam), senang (S8 labu),
  bertekad (S8 tumpukan sabun).
- Posisi: S8 di meja lab x≈360, z=0.

### CHEVREUL — Michel Chevreul, kimiawan saponifikasi
- Tampilan: kulit terang, rambut putih pendek, kacamata bulat, jas
  hitam, kemeja putih.
- Bagian: head-chevreul-{neutral,blink,thinking,smile,surprise}.png (5),
  torso-chevreul.png, lengan/kaki L/R.
- Ekspresi dipakai: berpikir (S9 menunjuk papan), senang (S9 rumus
  menyala).
- Posisi: S9 di meja lab x≈360, z=0.

### SEMMELWEIS — dokter Ignaz Semmelweis, Wina 1847
- Tampilan: kulit terang, rambut hitam rapi, jas putih dokter abad 19,
  kemeja putih + dasi hitam.
- Bagian: head-semmelweis-{neutral,blink,determined,smile,thinking}.png (5),
  torso-semmelweis.png, lengan/kaki L/R.
- Ekspresi dipakai: bertekad (S10 mencuci tangan), senang (S10 tangan
  bersih + grafik turun).
- Posisi: S10 di meja periksa x≈300, z=0.

### FIGURAN
- **PEDAGANG** (S3 pasar Babilonia, S7 pasar Arab sebagai pembeli):
  jubah oranye #e07a2f; kepala pedagang-{neutral,blink,smile} +
  pembeli-{neutral,blink,thinking}; SATU body "pedagang" dipakai
  untuk kedua peran (kepala berbeda, badan sama — dicatat di sini
  agar tidak dianggap cacat: figuran pasar memang berbaju sama).
- **PELAYAN** (S5 Mesir membawa guci, S6 Romawi membawa handuk):
  kain krem; kepala pelayan-{neutral,blink,smile}; SATU body
  "pelayan" untuk kedua adegan (figuran latar).
- **PEKERJA** (S8 lab): apron abu-abu; kepala pekerja-{neutral,
  blink,thinking}; mengaduk tong di latar.
- **PERAWAT** (S10 Wina): baju putih + kerudung perawat; kepala
  perawat-{neutral,blink,smile}; menyiapkan handuk, ikut cuci tangan.

Perpustakaan ekspresi total: senang, bahagia mata tertutup, bertekad,
sedih, terkejut, berpikir, tertawa? (tidak dipakai — dicadangkan),
tenang/calm? (tidak dipakai), stern? (tidak dipakai) — yang dipakai:
senang, bahagia-mata-tertutup, bertekad, sedih, terkejut, berpikir,
neutral, blink = ≥8 terbaca di video. Reaction close-up baku v8: S4
(Penenun) dan S14 (Anak).

## Sprite & peta set per adegan (SATU salinan per benda interaktif)

Aturan v6: latar = PANGGUNG KOSONG (prompt aset melarang furnitur/
properti/karakter di bidang latar); setiap benda interaktif = sprite
TEPAT SATU, karakter menyentuhnya dengan bayangan kontak. Bidang
setiap adegan: far (z=800, haze) / back-wall (z=460) / mid-set
(z=260) / floor (z=60) / aktor+properti (z=0) / foreground okluder
(z=−280) / siluet lewat (z=−420, bila ada).

### Adegan 1 — Kamar mandi modern (S1, S2, S14; satu set dipakai ulang)
- far: jendela-langit-pagi.jpg (z=800) — langit biru + atap rumah.
- wall: dinding-kamar-mandi.png (z=460) — dinding keramik biru muda,
  SATU jendela (kaca biru muda, dilubangi), SATU cermin (abu-abu
  perak, TIDAK dilubangi — cermin bukan jendela).
- mid: (tidak ada mid furnitur — kamar mandi bersih; rak handuk
  diganti handuk sprite di z=0)
- floor: lantai-kamar-mandi.png (z=60) — ubin putih-biru.
- z=0: wastafel.png + sabun-batang.png (S1/S14) + sabun-cair.png
  (S14, SATU botol pompa) + handuk.png (SATU handuk, di gantungan
  dinding — dipakai Anak S14).
- fg (z=−280): fg-tanaman.png (tanaman gantung menjulur kanan atas).
- Palet: putih #f8f9fa, biru muda #7ec8e3, kuning sabun #ffd60a,
  hijau #2e933c. S2 dijenuhkan turun (dunia tanpa sabun).

### Adegan 2 — Babilonia (S3, S4; satu set dipakai ulang)
- far: langit-babilonia.jpg (z=800) — langit + awan + ziggurat jauh.
- wall: dinding-babilonia.png (z=460) — dinding bata + lengkung
  terbuka (langit biru muda lewat lengkung, dilubangi).
- mid: karung-gandum.png (z=260) — tumpukan karung (SATU tumpukan).
- floor: lantai-babilonia.png (z=60) — tanah pasar + tikar.
- z=0: kuali-besar.png (SATU kuali di atas api) + tongkat-aduk.png
  (di tangan Babilonia) + karung-lemak.png + bak-wol.png (S4, SATU
  bak) + kain-wol.png (S4, SATU kain di bak).
- fg (z=−280): fg-dahan-palem.png (dahan palem menjulur kanan atas).
- Palet: oranye bata #d95d39, kuning pasir #f4d58d, biru #4aa8e0,
  hijau palem #2e933c.

### Adegan 3 — Mesir (S5)
- far: langit-mesir.jpg (z=800) — langit + piramida jauh + Nil.
- wall: dinding-mesir.png (z=460) — dinding batu + hieroglif +
  SATU jendela tinggi (kaca biru muda, dilubangi).
- mid: rak-papirus.png (z=260) — rak rendah + gulungan papirus.
- floor: lantai-mesir.png (z=60) — lantai batu pasir.
- z=0: meja-batu.png (SATU meja) + papirus-gulung.png (SATU gulungan
  terbuka di meja) + mangkuk-salep.png (SATU mangkuk) +
  botol-trona.png (SATU botol).
- fg (z=−280): fg-kolom-mesir.png (kolom batu menjulur kiri).
- Palet: emas #ffb703, biru Nil #2a9d8f, krem batu #e8dcc3, merah
  #b23a48.

### Adegan 4 — Pemandian Romawi (S6)
- far: langit-romawi.jpg (z=800) — langit + kolom jauh + bukit.
- wall: dinding-romawi.png (z=460) — kolom marmer + SATU jendela
  besar (kaca biru muda, dilubangi).
- mid: kolom-tengah.png (z=260) — SATU kolom marmer tengah.
- floor: lantai-romawi.png (z=60) — lantai marmer + tepi kolam.
- z=0: bangku-marmer.png (SATU bangku) + botol-minyak.png (SATU
  botol) + strigil.png (SATU alat pengerik, di tangan Romawi) +
  handuk-romawi.png (SATU handuk, di tangan Pelayan).
- fg (z=−280): fg-daun-zaitun.png (dahan zaitun menjulur kanan atas).
- Palet: putih marmer #f8f9fa, biru kolam #4aa8e0, emas #ffb703,
  hijau zaitun #6a994e.

### Adegan 5 — Pasar Arab (S7)
- far: langit-arab.jpg (z=800) — langit + menara jauh + atap kota.
- wall: dinding-arab.png (z=460) — lengkung Moor + SATU jendela
  lengkung (kaca biru muda, dilubangi).
- mid: rak-rempah.png (z=260) — rak + guci rempah.
- floor: lantai-arab.png (z=60) — lantai pasar batu.
- z=0: meja-pasar.png (SATU meja) + sabun-wangi.png (SATU tumpukan
  sabun wangi warna-warni di meja) + botol-wangi.png (SATU botol) +
  timbangan.png (SATU timbangan pasar).
- fg (z=−280): fg-lentera-arab.png (lentera gantung okluder).
- Palet: teal #2a9d8f, oranye rempah #e07a2f, krem #f5e6c8, merah
  #e63946.

### Adegan 6 — Lab abad 19 (S8, S9; satu set dipakai ulang)
- far: langit-lab.jpg (z=800) — langit + taman lewat jendela.
- wall: dinding-lab.png (z=460) — dinding bata + SATU jendela besar
  (kaca biru muda, dilubangi).
- mid: rak-botol.png (z=260) — rak + botol kimia.
- floor: lantai-lab.png (z=60) — lantai kayu gelap.
- z=0: meja-lab.png (SATU meja) + labu-kimia.png (SATU labu) +
  botol-alkali.png (SATU botol) + tumpukan-sabun.png (S8, SATU
  tumpukan sabun batang di meja — beat infografis #1).
- fg (z=−280): fg-lampu-lab.png (lampu gantung okluder).
- Palet: biru baja #4361ee, krem #f5e6c8, hijau botol #2e933c,
  oranye api #ff9f1c.

### Adegan 7 — Rumah sakit Wina 1847 (S10)
- far: langit-wina.jpg (z=800) — langit + atap kota Wina jauh.
- wall: dinding-wina.png (z=460) — dinding putih + SATU jendela
  besar (kaca biru muda, dilubangi).
- mid: rak-obat.png (z=260) — rak + botol obat.
- floor: lantai-wina.png (z=60) — lantai kayu rumah sakit.
- z=0: meja-periksa.png (SATU meja) + baskom-klorin.png (SATU
  baskom di meja) + handuk-wina.png (SATU handuk) + botol-klorin.png
  (SATU botol).
- fg (z=−280): fg-tirai-wina.png (tirai putih menjulur kiri).
- Palet: putih #ffffff, biru muda #a8d8ea, hijau #2e933c, merah
  aksen #e63946 (hanya batang grafik).

### Adegan 8 — Jalan kota modern (S12)
- far: langit-kota.jpg (z=800) — langit + skyline gedung jauh.
- wall: dinding-kota.png (z=460) — fasad gedung (TIDAK dilubangi —
  tidak ada jendela kaca biru muda di gambar ini).
- mid: lampu-jalan.png (z=260) — SATU lampu jalan.
- floor: lantai-kota.png (z=60) — jalan aspal + trotoar.
- z=0: (tidak ada sprite — hanya siluet div + kuman div)
- fg (z=−280): fg-dahan-kota.png (dahan pohon menjulur kanan atas).
- Palet: dijenuhkan turun (seperti S2) + hijau kuman #7dc383.

## Beat infografis (div/SVG di kode, bukan sprite generate)
1. **S8 — Tumpukan sabun murah:** sabun batang (div/SVG) pop-in
   stagger ≤50 ms di meja lab (f1760–1815); label chip "ALKALI
   MURAH DARI GARAM" (f1660–1760).
2. **S10 — Grafik batang 18,27% → 1,27%:** batang merah menyusut
   jadi batang hijau (f2220–2322); label pop-in. Angka HANYA dari
   fakta brief.
3. **S11 — Molekul amfifilik:** molekul (div/SVG: kepala biru +
   ekor kuning) berenang, ekor menarik kotoran hijau lepas dari
   tangan (f2322–2622); chip "AIR SAJA TIDAK CUKUP".
4. **S13 — Panel CDC:** 10 ikon orang (3 menyala hijau, label "30%
   DIARE"), 5 ikon paru (1 menyala hijau, label "20% INFEKSI
   PERNAPASAN"), batang tumbuh ke "30%" dan "20%" (f2940–3105).
   Angka HANYA dari fakta brief (CDC).

## Koreografi kamera — ringkasan
CAM_KEYS (tabel lengkap di atas): push-in hook S1; high-angle track
S2; low-angle track S3; ECU→close-up S4 (dolly 573, fg fade);
over-shoulder + push-in S5; wide + push-in S6; high-angle track S7;
low-angle push-in S8; top-down track S9; eye-level push-in tangan +
grafik S10; top-down-¾ push-in S11; high-angle track S12 (rima S2);
eye-level push-in S13; eye-level → close-up reaksi + pull-back
penutup S14. Semua gerakan eased (camAt smoothstep), tidak ada shot
terkunci, tidak ada zoom seragam (dilarang v7).

## Daftar file aset (public/sabun/, digital 2D art)
Karakter: head-anak-{neutral,blink,smile,happy,thinking,surprise,
determined,sad}.png, torso-anak.png, upperarm/forearm/thigh/
shin-anak L/R; head-ibu-{neutral,blink,smile,happy,thinking}.png +
body ibu; head-babilonia-{neutral,blink,thinking,surprise,smile,happy,
determined,sad}.png + body babilonia; head-penenun-{neutral,blink,smile,
happy,thinking}.png + body penenun; head-tabib-{neutral,blink,thinking,
smile,surprise}.png + body tabib; head-romawi-{neutral,blink,smile,
thinking,surprise}.png + body romawi; head-arab-{neutral,blink,smile,
happy,thinking}.png + body arab; head-leblanc-{neutral,blink,thinking,
smile,determined}.png + body leblanc; head-chevreul-{neutral,blink,
thinking,smile,surprise}.png + body chevreul; head-semmelweis-{neutral,
blink,determined,smile,thinking}.png + body semmelweis; head-pedagang-{
neutral,blink,smile}.png + head-pembeli-{neutral,blink,thinking}.png +
body-pedagang (SATU body untuk pedagang & pembeli); head-pelayan-{
neutral,blink,smile}.png + body-pelayan; head-pekerja-{neutral,blink,
thinking}.png + body-pekerja; head-perawat-{neutral,blink,smile}.png +
body-perawat.
Set: lihat daftar per adegan di atas (far/wall/mid/floor/fg per
adegan; S11 molekul + S13 panel + S12 siluet/kuman digambar di kode).
Lembar sumber: production-sabun/sheets/ (nama digi-*); pemotong:
production-sabun/cut_chibi.py + cut_planes.py (pola
production-kopi): kroma magenta + despill + erosi; dinding
dideteksi warna + dilubangi (kecuali dinding-kota: TIDAK dilubangi).

## SHEET PROMPTS — spesifikasi generate (57 lembar)
Kunci gaya (WAJIB di setiap prompt, verbatim): "Clean digital 2D
cartoon illustration, flat colors with soft cel shading, clean
outlines. NO paper texture, NO cardboard, NO torn edges, NO text."
Lembar potong (kepala/badan/mid/fg/props/lantai) memakai latar
magenta solid #FF00FF; far/wall full-bleed 9:16 vertikal TANPA
magenta (far = langit/luar, wall = dinding + jendela kaca BIRU MUDA).
Semua lembar: tanpa manusia di bidang latar/set (karakter hanya di
lembar kepala/badan), tanpa teks/huruf/angka di gambar mana pun.
Nama file: media tool dipanggil dengan name="digi-<nama-lembar>"
(output_dir production-sabun/sheets, format webp) sehingga berkas
menjadi media-generation-digi-<nama-lembar>-0-*.webp (pola Kopi).

### KEPALA (8 lembar; 2 baris, urutan kiri→kanan = urutan nama di bawah)
- heads-anak — 2 baris × 4 kepala chibi ANAK yang sama (anak
  laki-laki Indonesia, rambut hitam pendek, kulit sawo matang, mata
  besar): baris 1: neutral (wajah datar, senyum tipis), blink (mata
  tertutup garis), smile (senyum lebar), happy (mata tertutup bahagia,
  mulut terbuka kecil); baris 2: thinking (alis miring, tangan? TIDAK
  — kepala saja, mulut miring), surprise (mata membesar, mulut "o"),
  determined (alis tegas, senyum tipis yakin), sad (alis turun, mulut
  turun). Kepala bulat chibi, menghadap depan, ukuran sama, jarak
  jelas antar kepala.
- heads-babilonia — 2 baris × 4 kepala chibi BABILONIA yang sama
  (pria Babilonia kuno, kulit cokelat, rambut hitam + ikat kepala
  putih): baris 1: neutral, blink, thinking, surprise; baris 2:
  smile, happy, determined, sad. (Ekspresi seperti heads-anak.)
- heads-ibu-penenun — 2 baris × 5 kepala chibi: baris 1: IBU neutral,
  IBU blink, IBU smile, IBU happy, IBU thinking; baris 2: PENENUN
  neutral, PENENUN blink, PENENUN smile, PENENUN happy, PENENUN
  thinking. IBU: wanita Indonesia, rambut hitam panjang diikat,
  kulit sawo matang. PENENUN: wanita Babilonia, kerudung krem,
  kulit cokelat.
- heads-tabib-romawi — 2 baris × 5: baris 1: TABIB neutral, TABIB
  blink, TABIB thinking, TABIB smile, TABIB surprise; baris 2:
  ROMAWI neutral, ROMAWI blink, ROMAWI smile, ROMAWI thinking,
  ROMAWI surprise. TABIB: pria Mesir, kepala botak + ikat emas,
  kulit cokelat. ROMAWI: pria Romawi, rambut cokelat pendek, kulit
  terang.
- heads-arab-semmelweis — 2 baris × 5: baris 1: ARAB neutral, ARAB
  blink, ARAB smile, ARAB happy (mata tertutup bahagia), ARAB
  thinking; baris 2: SEMMELWEIS neutral, SEMMELWEIS blink,
  SEMMELWEIS determined, SEMMELWEIS smile, SEMMELWEIS thinking.
  ARAB: pria Arab, sorban putih, janggut hitam pendek, kulit sawo
  matang. SEMMELWEIS: pria Eropa abad 19, rambut hitam rapi, kulit
  terang.
- heads-leblanc-chevreul — 2 baris × 5: baris 1: LEBLANC neutral,
  LEBLANC blink, LEBLANC thinking, LEBLANC smile, LEBLANC
  determined; baris 2: CHEVREUL neutral, CHEVREUL blink, CHEVREUL
  thinking, CHEVREUL smile, CHEVREUL surprise. LEBLANC: pria abad
  18, wig putih keriting. CHEVREUL: pria abad 19, rambut putih
  pendek, kacamata bulat.
- heads-pasar — 2 baris: baris 1 (5): PEDAGANG neutral, PEDAGANG
  blink, PEDAGANG smile, PEMBELI neutral, PEMBELI blink; baris 2
  (4): PEMBELI thinking, PELAYAN neutral, PELAYAN blink, PELAYAN
  smile. PEDAGANG: pria pasar kuno, jubah oranye, ikat kepala.
  PEMBELI: pria pasar, jubah ungu. PELAYAN: pria muda, kain krem.
- heads-kerja — 2 baris × 3: baris 1: PEKERJA neutral, PEKERJA blink,
  PEKERJA thinking; baris 2: PERAWAT neutral, PERAWAT blink,
  PERAWAT smile. PEKERJA: pria abad 18, apron abu-abu, rambut
  cokelat. PERAWAT: wanita abad 19, kerudung perawat putih.

### BADAN (14 lembar; grid 2×2: kiri-atas TORSO, kanan-atas SATU
### LENGAN ATAS + lengan baju, kiri-bawah SATU LENGAN BAWAH + tangan,
### kanan-bawah SATU KAKI utuh + sepatu/sandal; semua bagian menghadap
### depan, warna pakaian sama dengan deskripsi karakter; jarak jelas)
- body-anak — anak laki-laki, kaos biru, celana pendek krem, sandal.
- body-ibu — wanita, baju hijau + apron krem, sandal.
- body-babilonia — pria, jubah cokelat panjang, ikat pinggang, sandal.
- body-penenun — wanita, jubah teal panjang + kerudung krem, sandal.
- body-tabib — pria Mesir, kain putih + kalung emas lebar, sandal.
- body-romawi — pria, toga putih + pita emas, sandal.
- body-arab — pria, jubah putih + rompi teal, sorban putih, sandal.
- body-leblanc — pria abad 18, jas biru + kemeja putih + dasi leher,
  sepatu hitam.
- body-chevreul — pria abad 19, jas hitam + kemeja putih, sepatu hitam.
- body-semmelweis — pria abad 19, jas putih dokter + dasi hitam,
  sepatu hitam.
- body-pedagang — pria pasar kuno, jubah oranye, ikat pinggang, sandal.
- body-pelayan — pria muda, kain krem sederhana, sandal.
- body-pekerja — pria abad 18, apron abu-abu + kemeja putih, sepatu.
- body-perawat — wanita abad 19, baju putih + kerudung perawat, sepatu.

### FAR (8 lembar; vertikal 9:16, full-bleed, TANPA magenta,
### pemandangan luar: langit + latar jauh, tanpa manusia/furnitur/teks)
- far-kamar-mandi — langit pagi biru cerah + awan putih + atap rumah
  tetangga di bawah, dilihat dari jendela kamar mandi.
- far-babilonia — langit biru + awan + ziggurat besar jauh + pohon
  palem di kejauhan.
- far-mesir — langit biru + piramida jauh + sungai Nil berkilau.
- far-romawi — langit biru + kolom marmer jauh + bukit hijau.
- far-arab — langit biru + menara masjid jauh + atap kota kuno.
- far-lab — langit biru + taman hijau + pepohonan lewat jendela.
- far-wina — langit biru + atap kota Wina jauh + menara gereja.
- far-kota — langit biru + skyline gedung modern jauh.

### WALL (8 lembar; vertikal 9:16, full-bleed, TANPA magenta,
### dinding kosong TANPA furnitur/properti/karakter/teks; jendela
### berkaca BIRU MUDA terang kecuali wall-kota)
- wall-kamar-mandi — dinding keramik biru muda + SATU jendela kecil
  kaca biru muda + SATU cermin persegi ABU-ABU PERAK (bukan biru).
- wall-babilonia — dinding bata oranye + SATU lengkung pintu terbuka
  dengan langit BIRU MUDA di baliknya.
- wall-mesir — dinding batu krem + hieroglif sederhana + SATU
  jendela tinggi kaca biru muda.
- wall-romawi — dinding marmer putih + kolom + SATU jendela besar
  kaca biru muda.
- wall-arab — dinding krem + lengkung Moor + SATU jendela lengkung
  kaca biru muda.
- wall-lab — dinding bata krem + SATU jendela besar kaca biru muda.
- wall-wina — dinding putih polos + SATU jendela besar kaca biru muda.
- wall-kota — fasad gedung modern (kaca abu-abu gelap, BUKAN biru
  muda) + langit di atasnya; TIDAK dilubangi saat potong.

### FLOOR (8 lembar; SATU bidang lantai lebar di latar magenta,
### dilihat agak dari atas, tanpa manusia/furnitur/teks)
- floor-kamar-mandi — ubin putih dan biru muda.
- floor-babilonia — tanah pasar cokelat + tikar anyaman.
- floor-mesir — lantai batu pasir krem.
- floor-romawi — lantai marmer putih + tepi kolam biru.
- floor-arab — lantai batu pasar krem.
- floor-lab — lantai kayu cokelat gelap.
- floor-wina — lantai kayu terang rumah sakit.
- floor-kota — jalan aspal abu-abu + trotoar krem.

### MIDS (2 lembar; SATU BARIS item, kiri→kanan = urutan nama,
### latar magenta, jarak jelas, tanpa manusia/teks)
- mids-all (4): karung-gandum (tumpukan karung gandum cokelat),
  rak-papirus (rak kayu rendah + gulungan papirus), kolom-tengah
  (kolom marmer putih tegak), rak-rempah (rak kayu + guci rempah
  warna-warni).
- mids2-all (3): rak-botol (rak kayu + botol kimia warna-warni),
  rak-obat (rak putih + botol obat), lampu-jalan (lampu jalan kota
  hitam tegak).

### FG (2 lembar; latar magenta, tanpa manusia/teks)
- fg-all — 2 baris × 3 okluder dekat kamera: baris 1: fg-tanaman
  (tanaman gantung hijau menjuntai), fg-dahan-palem (dahan palem
  besar), fg-kolom-mesir (kolom batu Mesir menjulur); baris 2:
  fg-daun-zaitun (dahan zaitun), fg-lentera-arab (lentera gantung
  oranye), fg-tirai-wina (tirai putih menjuntai).
- fg-all2 — 1 baris × 2: fg-lampu-lab (lampu gantung laboratorium),
  fg-dahan-kota (dahan pohon kota hijau).

### PROPS (7 lembar; SATU BARIS item, kiri→kanan = urutan nama,
### latar magenta, jarak jelas, tanpa manusia/teks)
- props-kamar-mandi (4): wastafel (wastafel putih + kaki + keran
  krom), sabun-batang (batang sabun kuning oval), sabun-cair (botol
  pompa sabun cair putih-biru), handuk (handuk hijau tergantung).
- props-babilonia (5): kuali-besar (kuali hitam besar di atas api),
  tongkat-aduk (tongkat kayu panjang), karung-lemak (karung cokelat),
  bak-wol (bak kayu berisi air), kain-wol (kain wol putih).
- props-mesir (4): meja-batu (meja batu rendah), papirus-gulung
  (gulungan papirus terbuka), mangkuk-salep (mangkuk kecil berisi
  salep), botol-trona (botol kecil).
- props-romawi (4): bangku-marmer (bangku marmer putih), botol-minyak
  (botol minyak zaitun), strigil (alat pengerik logam melengkung),
  handuk-romawi (handuk putih terlipat).
- props-arab (4): meja-pasar (meja kayu pasar), sabun-wangi
  (tumpukan batang sabun warna-warni), botol-wangi (botol kecil
  minyak wangi), timbangan (timbangan pasar kuno).
- props-lab (4): meja-lab (meja laboratorium kayu), labu-kimia
  (labu kaca berisi cairan), botol-alkali (botol berisi bubuk putih),
  tumpukan-sabun (tumpukan batang sabun putih).
- props-wina (4): meja-periksa (meja periksa putih), baskom-klorin
  (baskom berisi air), handuk-wina (handuk putih terlipat),
  botol-klorin (botol larutan klorin).

## Gerbang QA (semua wajib, di video final)
1. **Tear scan** penuh: 0 frame hitam/robek (qa_scan.py pola Kopi).
2. **LIFE GATE v6:** pasangan frame 0,4 dtk di momen tertahan:
   gerak bagian tubuh nyata terukur (bukan hanya translasi utuh).
3. **DEPTH GATE v7:** track lateral murni — perpindahan fitur dekat
   (z=0) vs jauh (z=800): dekat WAJIB ≥1,8× jauh; laporkan kedua angka.
4. **DOF close-up:** varians Laplacian wilayah wajah pada frame
   close-up (S4, S14) JAUH lebih tinggi dari wilayah dinding di frame
   yang sama.
5. **PROPORSI:** tinggi kepala / tinggi total figur WAJIB 35–45%.
6. **EKSPRESI:** still ≥8 ekspresi pada ukuran render final — semua
   terbaca jelas.
7. **Koherensi set:** tiap benda interaktif TEPAT SATU (satu kuali,
   satu meja per adegan, satu sabun batang, satu baskom klorin, satu
   papan rumus); kontak duduk/kaki benar; denah vs plate diperiksa —
   tidak ada furnitur ganda plate-vs-sprite.
8. **Palet:** mean luma frame sampel tinggi (siang cerah); S2/S12
   dijenuhkan turun dengan ALASAN TERTULIS (dunia tanpa sabun).
9. **Chip overlap (Method v4):** `scripts/chip_overlap.py` pada semua
   still ber-chip — chip bertumpuk pakai jarak +96, FAIL = blokir render.
10. **Sinkron audio:** energi narasi hadir di SEMUA jendela baris
    (verifikasi pasca-mix, pola make_mix.py); subtitle karaoke
    MarginV 340, pil kata aktif gelap (v8).
