# DELIVERY-KOPI — Aset Gambar Digital 2D Art "Bagaimana Jika Kopi Tidak Pernah Ditemukan?"

Produksi 2026-12-05. Gaya Method v9 DIGITAL 2D ART (flat bersih, cel shading lembut,
tepi bersih — TANPA tekstur kertas/kardus/tepi sobek di elemen mana pun).
Boneka chibi v6/v8 (kepala 35–45%), set multiplane v7, kroma magenta + despill +
erosi 1px (pola production-hiduptest3 yang terbukti).

## Lokasi
- Sprite siap pakai: `~/workspace/cartoon3d-test/public/kopi/` — **190 file, 41,5 MB**
- Lembar sumber: `~/workspace/cartoon3d-test/production-kopi/sheets/` — **50 lembar .webp**
  (49 rencana + 1 lembar extra `digi-props-extra` untuk siluet Sufi + oud)
- Pemotong: `production-kopi/cut_chibi.py` (karakter) + `production-kopi/cut_planes.py`
  (bidang + properti) — adaptasi dari `production-hiduptest3/cut_chibi.py` /
  `cut_planes3.py`; probe: `probe_planes.py`; QA: `qa_check.py`, `qa/`
- SCRIPT.md / DENAH.md / script_data.py TIDAK diubah.

## Generate: 50/50 berhasil, 0 gagal
Semua generate sukses di percobaan pertama; tidak ada retry yang diperlukan.
Lembar: 8 kepala, 13 badan, 6 far, 7 wall, 1 counter, 6 floor, 1 fg gabungan
(6 item), 1 mid gabungan (5 item), 6 props, 1 extra (siluet + oud).

## Verifikasi DENAH — 190/190 file ada, 0 kurang, 0 lebih
Daftar per DENAH.md (file list + peta set per adegan). Dua nama tambahan di luar
daftar harfiah DENAH, keduanya dibutuhkan beat naskah:
- `pintu-biara.png` — daun pintu biara (S5 "pintu terbuka sedikit"; dinding
  biara-batu.png digambar dengan lubang pintu gelap kosong agar daun ini bisa
  dibuka di kode).
- `silhouette-sufi.png` — bayangan Sufi melintas (S11, "siluet bidang depan").
- `oud.png` — alat musik musisi (S7, "memetik oud").
- `head-kambing-neutral.png` / `head-kambing-happy.png` — salinan dari set
  kambing-A sesuai nama DENAH (`head-kambing-{neutral,happy}`); varian A/B
  lengkap tetap ada sebagai `head-kambing-a/b-{neutral,happy}.png`.
- `pagar-salu.png` — dieja persis seperti DENAH (kemungkinan typo dari
  "pagar-salju", tapi diikuti harfiah agar kode dari DENAH cocok).
- `jendela-bulan.png` — disimpan sebagai PNG sesuai penamaan DENAH (far lain .jpg).

## QA yang dijalankan (qa_check.py)
1. **Sisa magenta: 0,0% di SEMUA 190 sprite** (despill + erosi bekerja).
2. **Lubang interior:** semua temuan adalah see-through yang disengaja —
   lubang jendela dinding (5 dinding + biara), loop gagang cangkir/teko/lampu,
   celah rak/tirai/kursi, celah ibu jari forearm-sufi. TIDAK ada lubang cacat
   di dalam bentuk padat.
3. **Konsistensi kepala:** spread mean-RGB antar ekspresi per karakter kecil
   (maks R21/G15/B11 — pengunjung2, variasi janggut; mayoritas ≤ R12) —
   rambut/warna kulit sama antar ekspresi.
4. **Perakitan boneka:** Kaldi/Sufi/Lloyd dirakit kasar dari metrik DENAH
   (kepala 175, torso 155, kaki 118) — ketiganya terbaca sebagai figur chibi
   yang koheren (`qa/assembly.png`); kambing dirakit menghadap kiri
   (kepala di ujung kalung lonceng, ekor kanan) — `qa/assembly_goat.png`.
5. **Proporsi:** kepala sumber ±500px vs torso ±600px vs kaki ±700px (sebelum
   skala rig) — rig men-skalakan ke HEAD_H 175 / total 410 (42,7%) sesuai DENAH.

## Geometri lubang dinding (fraksi kanvas 1152x2048, terukur)
- dinding-kedai.png: jendela (0,000–0,497 / 0,062–0,929) — jendela raksasa kiri
- dinding-masjid.png: jendela lengkung (0,338–0,661 / 0,098–0,394) — termasuk
  lengkung malam gelap di atas kaca biru muda
- dinding-moor.png: jendela lengkung (0,362–0,637 / 0,079–0,397)
- dinding-lloyd.png: jendela 6x6 panel (0,445–0,896 / 0,089–0,534) — tiang
  kayu (muntin) DIPERTAHANKAN, hanya kaca yang dilubangi (terverifikasi:
  112 px opak pada satu baris sampel melintasi jendela)
- dinding-kayu-teras.png: jendela (0,295–0,705 / 0,248–0,442)
- biara-batu.png: jendela kecil (0,221–0,324 / 0,222–0,293); lubang pintu
  gelap TIDAK dilubangi (ditutup daun pintu-biara.png)
- bukit-hijau.png: TIDAK dilubangi (bercak biru muda di sana adalah langit)

## Masalah yang ditemui + perbaikan
1. **Lengan generator tidak vertikal.** Generator menggambar sebagian besar
   lengan atas/lengan bawah horizontal atau diagonal, padahal rig (konvensi
   hiduptest3: upperarm-a 233x549, forearm-a 342x542) butuh semua lengan
   vertikal dengan sendi di atas. Perbaikan: tabel `ROTATIONS` di cut_chibi.py
   (18 lengan diputar 90°/45°/-135° berdasar inspeksi visual tiap lembar;
   ujung sendi = ujung lebar/rata untuk lengan atas, ujung potong untuk
   lengan bawah) — diverifikasi ulang lewat `qa/contact_limbs2.png`.
   Kasus tersulit: upperarm-sufi butuh 3 percobaan (-135° yang benar; 135°
   dan 45° salah arah karena ujung lebarnya di kiri-bawah, bukan kanan).
2. **Uap cangkir-besar terlepas saat keying.** Uap pada lembar props-teras
   terpisah jadi 2 komponen kecil (area ±3.000 px). Perbaikan: crop cangkir
   besar memakai union bbox badan + kedua fragmen uap — uap tetap menempel
   di sprite.
3. **Jam dinding ikut terlubangi.** Detektor kaca biru muda menangkap bercak
   biru-abu pada muka jam dinding-kedai (2 komponen ±5.000 px). Perbaikan:
   punch_wall kini hanya menyimpan komponen ≥5% dari komponen terbesar —
   lubang jam hilang, 36 panel jendela Lloyd (ukuran seragam) tetap utuh.
4. **Papan catur hanya ada versi berbidak.** Lembar props-mekkah menghasilkan
   papan catur DENGAN bidak (satu-satunya versi). S8 butuh bidak berantakan
   dan S11 butuh papan kosong — komposer perlu menanganinya di kode
   (mis. menutup bidak / menerima bidak terlihat), karena DENAH hanya
   mendaftarkan satu file papan-catur.png.
5. **Ekspresi Kaldi di tugas vs DENAH.** Tugas menyebut "tertawa, tenang,
   sleepy" untuk Kaldi; DENAH mendaftarkan neutral/blink/look/surprise/
   smile/happy/determined/thinking — yang dipakai adalah DENAH (happy =
   senyum lebar mata tertutup, melayani beat "bahagia mata tertutup" S4).

## Catatan untuk komposer (Kopi.tsx)
- Semua kepala pivot bawah-tengah (headOx 0,5, konvensi DENAH3); pivot
  lengan/kaki dicetak tiap run cut_chibi.py (pivot-top-x) — baca dari log.
- Kaki-kaki manusia: thigh/shin hasil mirror (ujung sepatu menghadap +x,
  konvensi rig); kaki kambing 1–4 urut kiri→kanan, badan kambing menghadap
  KIRI (kepala di ujung kalung lonceng).
- Lantai TIDAK di-stretch di cutter (hiduptest3 men-stretch floor ke 940px);
  komposer menyesuaikan tinggi lantai dengan penempatan rig.
- S9 + S12 digambar div/SVG di kode (bukan sprite) — tidak ada file untuk itu.
- Chip teks memakai aturan jarak +96 (Method v4) bila bertumpuk.

## Daftar file sprite (public/kopi/)

### Kepala (66 file, termasuk 2 salinan DENAH head-kambing-neutral/happy)

| File | Ukuran (px) | Byte |
|---|---|---|
| head-barista-blink.png | 537x572 | 177,300 |
| head-barista-neutral.png | 541x574 | 195,754 |
| head-barista-sleepy.png | 541x574 | 186,580 |
| head-barista-smile.png | 541x574 | 202,761 |
| head-finlandia-blink.png | 471x531 | 243,020 |
| head-finlandia-bliss.png | 479x540 | 248,855 |
| head-finlandia-neutral.png | 477x538 | 272,279 |
| head-finlandia-smile.png | 477x538 | 272,297 |
| head-kaldi-blink.png | 517x500 | 147,537 |
| head-kaldi-determined.png | 523x507 | 175,630 |
| head-kaldi-happy.png | 520x505 | 175,515 |
| head-kaldi-look.png | 493x494 | 155,889 |
| head-kaldi-neutral.png | 521x505 | 170,483 |
| head-kaldi-smile.png | 522x506 | 174,136 |
| head-kaldi-surprise.png | 517x501 | 176,503 |
| head-kaldi-thinking.png | 516x493 | 169,845 |
| head-kambing-a-happy.png | 828x587 | 314,415 |
| head-kambing-a-neutral.png | 826x586 | 271,644 |
| head-kambing-b-happy.png | 839x595 | 315,731 |
| head-kambing-b-neutral.png | 832x590 | 271,424 |
| head-kambing-happy.png | 828x587 | 314,415 |
| head-kambing-neutral.png | 826x586 | 271,644 |
| head-lloyd-blink.png | 540x479 | 197,559 |
| head-lloyd-determined.png | 543x483 | 204,792 |
| head-lloyd-happy.png | 542x483 | 209,666 |
| head-lloyd-laugh.png | 542x483 | 210,173 |
| head-lloyd-neutral.png | 543x482 | 198,678 |
| head-lloyd-smile.png | 536x477 | 199,172 |
| head-lloyd-surprise.png | 543x483 | 219,145 |
| head-lloyd-thinking.png | 538x475 | 205,936 |
| head-musisi-blink.png | 404x511 | 116,870 |
| head-musisi-happy.png | 395x506 | 120,797 |
| head-musisi-neutral.png | 405x511 | 142,174 |
| head-musisi-smile.png | 405x511 | 142,856 |
| head-pelanggan-blink.png | 547x528 | 193,150 |
| head-pelanggan-happy.png | 547x528 | 161,031 |
| head-pelanggan-neutral.png | 548x529 | 211,752 |
| head-pelanggan-sleepy.png | 540x520 | 154,653 |
| head-pemilik-kapal-blink.png | 552x517 | 184,079 |
| head-pemilik-kapal-neutral.png | 555x520 | 226,814 |
| head-pemilik-kapal-smile.png | 551x518 | 205,161 |
| head-pemilik-kapal-thinking.png | 557x519 | 199,495 |
| head-pengunjung1-blink.png | 436x505 | 134,045 |
| head-pengunjung1-laugh.png | 438x502 | 156,769 |
| head-pengunjung1-neutral.png | 438x507 | 143,118 |
| head-pengunjung1-sad.png | 438x507 | 145,975 |
| head-pengunjung1-thinking.png | 442x497 | 146,266 |
| head-pengunjung2-blink.png | 433x541 | 185,460 |
| head-pengunjung2-laugh.png | 444x540 | 208,265 |
| head-pengunjung2-neutral.png | 437x514 | 166,197 |
| head-pengunjung2-sad.png | 441x545 | 204,322 |
| head-pengunjung2-thinking.png | 444x516 | 185,626 |
| head-penjaga-blink.png | 446x527 | 179,450 |
| head-penjaga-stern.png | 446x527 | 216,031 |
| head-penjamin-blink.png | 449x485 | 173,367 |
| head-penjamin-neutral.png | 461x485 | 193,823 |
| head-penjamin-smile.png | 440x485 | 190,318 |
| head-penjamin-thinking.png | 460x485 | 188,310 |
| head-sufi-blink.png | 508x540 | 216,321 |
| head-sufi-calm.png | 513x546 | 219,849 |
| head-sufi-determined.png | 512x546 | 245,216 |
| head-sufi-neutral.png | 509x542 | 242,808 |
| head-sufi-sad.png | 512x546 | 241,038 |
| head-sufi-smile.png | 513x547 | 249,556 |
| head-sufi-surprise.png | 508x540 | 243,764 |
| head-sufi-thinking.png | 508x541 | 240,522 |

### Badan boneka (61 file: torso/lengan/kaki + kambing)

| File | Ukuran (px) | Byte |
|---|---|---|
| body-kambing.png | 993x565 | 255,874 |
| forearm-barista.png | 976x977 | 213,426 |
| forearm-finlandia.png | 284x742 | 114,096 |
| forearm-kaldi.png | 461x696 | 144,093 |
| forearm-lloyd.png | 337x900 | 144,664 |
| forearm-musisi.png | 834x835 | 201,128 |
| forearm-pelanggan.png | 333x682 | 113,445 |
| forearm-pemilik-kapal.png | 285x582 | 131,496 |
| forearm-pengunjung1.png | 277x902 | 118,428 |
| forearm-pengunjung2.png | 388x783 | 164,321 |
| forearm-penjaga.png | 387x876 | 189,886 |
| forearm-penjamin.png | 360x669 | 132,888 |
| forearm-sufi.png | 360x706 | 129,653 |
| kaki-kambing-1.png | 235x564 | 83,095 |
| kaki-kambing-2.png | 235x564 | 82,455 |
| kaki-kambing-3.png | 236x564 | 83,699 |
| kaki-kambing-4.png | 235x564 | 83,997 |
| shin-barista.png | 493x354 | 72,616 |
| shin-finlandia.png | 393x291 | 85,683 |
| shin-kaldi.png | 503x386 | 128,761 |
| shin-lloyd.png | 534x368 | 82,936 |
| shin-musisi.png | 448x339 | 139,572 |
| shin-pelanggan.png | 505x417 | 98,858 |
| shin-pemilik-kapal.png | 409x324 | 64,670 |
| shin-pengunjung1.png | 481x353 | 119,759 |
| shin-pengunjung2.png | 471x303 | 113,006 |
| shin-penjaga.png | 476x369 | 86,715 |
| shin-penjamin.png | 444x278 | 55,653 |
| shin-sufi.png | 439x375 | 109,867 |
| thigh-barista.png | 493x378 | 42,175 |
| thigh-finlandia.png | 393x311 | 50,817 |
| thigh-kaldi.png | 503x412 | 53,379 |
| thigh-lloyd.png | 534x393 | 35,245 |
| thigh-musisi.png | 448x363 | 45,321 |
| thigh-pelanggan.png | 505x445 | 64,760 |
| thigh-pemilik-kapal.png | 409x346 | 39,131 |
| thigh-pengunjung1.png | 481x378 | 40,037 |
| thigh-pengunjung2.png | 471x323 | 39,393 |
| thigh-penjaga.png | 476x395 | 63,780 |
| thigh-penjamin.png | 444x296 | 31,043 |
| thigh-sufi.png | 439x401 | 51,327 |
| torso-barista.png | 605x592 | 202,683 |
| torso-finlandia.png | 922x481 | 354,558 |
| torso-kaldi.png | 611x699 | 304,693 |
| torso-lloyd.png | 915x711 | 452,304 |
| torso-musisi.png | 760x518 | 289,454 |
| torso-pelanggan.png | 746x651 | 295,551 |
| torso-pemilik-kapal.png | 709x540 | 244,766 |
| torso-pengunjung1.png | 771x603 | 284,565 |
| torso-pengunjung2.png | 783x634 | 303,064 |
| torso-penjaga.png | 757x598 | 239,640 |
| torso-penjamin.png | 813x616 | 325,488 |
| torso-sufi.png | 770x766 | 258,001 |
| upperarm-barista.png | 330x467 | 64,179 |
| upperarm-finlandia.png | 313x600 | 152,081 |
| upperarm-kaldi.png | 885x885 | 237,752 |
| upperarm-lloyd.png | 410x738 | 142,888 |
| upperarm-musisi.png | 365x515 | 113,577 |
| upperarm-pelanggan.png | 333x348 | 67,798 |
| upperarm-pemilik-kapal.png | 337x392 | 110,743 |
| upperarm-pengunjung1.png | 407x582 | 159,467 |
| upperarm-pengunjung2.png | 402x488 | 95,081 |
| upperarm-penjaga.png | 318x609 | 83,620 |
| upperarm-penjamin.png | 413x583 | 101,177 |
| upperarm-sufi.png | 650x649 | 110,778 |

### Properti (29 file)

| File | Ukuran (px) | Byte |
|---|---|---|
| bantal-lantai.png | 391x281 | 76,000 |
| cangkir-besar.png | 719x960 | 262,313 |
| cangkir-isi.png | 373x268 | 89,567 |
| cangkir-kecil.png | 432x324 | 93,628 |
| cangkir-kosong.png | 284x249 | 55,073 |
| cangkir-lloyd-1.png | 294x221 | 52,523 |
| cangkir-lloyd-2.png | 294x220 | 51,752 |
| cangkir-mekkah-1.png | 243x176 | 42,353 |
| cangkir-mekkah-2.png | 242x176 | 42,316 |
| cangkir-sufi.png | 324x239 | 62,262 |
| cangkir-teh.png | 222x271 | 80,653 |
| dahan-buah.png | 344x499 | 172,094 |
| keranjang-buah.png | 553x459 | 306,556 |
| kursi-kosong.png | 286x447 | 109,395 |
| lampu-minyak.png | 283x397 | 96,719 |
| lilin.png | 172x472 | 71,102 |
| meja-bundar.png | 409x291 | 90,737 |
| meja-depan.png | 406x265 | 64,668 |
| meja-panjang.png | 682x309 | 85,436 |
| meja-rendah.png | 559x283 | 131,371 |
| meja-teras.png | 555x470 | 208,509 |
| oud.png | 534x1124 | 327,751 |
| papan-catur.png | 437x381 | 181,483 |
| peta-laut-kertas.png | 289x410 | 88,074 |
| pintu-biara.png | 409x1124 | 111,372 |
| silhouette-sufi.png | 597x1102 | 218,641 |
| teko-kecil.png | 434x320 | 96,053 |
| tongkat-gembala.png | 242x1124 | 145,708 |

### Bidang set (32 file: far/wall/mid/floor/fg)

| File | Ukuran (px) | Byte |
|---|---|---|
| biara-batu.png | 1152x2048 | 1,074,876 |
| bukit-hijau.png | 1152x2048 | 590,359 |
| dinding-kayu-teras.png | 1152x2048 | 420,339 |
| dinding-kedai.png | 1152x2048 | 387,659 |
| dinding-lloyd.png | 1152x2048 | 618,717 |
| dinding-masjid.png | 1152x2048 | 592,975 |
| dinding-moor.png | 1152x2048 | 1,161,904 |
| fg-dahan-salju.png | 414x634 | 307,580 |
| fg-dahan.png | 266x642 | 188,655 |
| fg-daun-jendela.png | 418x634 | 256,667 |
| fg-lampu-gantung.png | 288x560 | 158,931 |
| fg-tirai-mekkah.png | 506x591 | 378,135 |
| fg-tirai.png | 515x563 | 128,889 |
| jalan-mekkah.jpg | 1152x2048 | 291,911 |
| jendela-bulan.png | 1152x2048 | 681,329 |
| jendela-langit-pagi.jpg | 1152x2048 | 352,875 |
| karpet-merah.png | 1905x1079 | 884,805 |
| konter-kayu.png | 1802x690 | 388,391 |
| langit-ethiopia.jpg | 1152x2048 | 400,727 |
| langit-salju.jpg | 1152x2048 | 258,150 |
| lantai-kayu-gelap.png | 1920x734 | 788,482 |
| lantai-kedai-mekkah.png | 1920x760 | 880,651 |
| lantai-kedai.png | 1920x779 | 761,076 |
| padang-rumput.png | 1920x877 | 1,570,593 |
| pagar-salu.png | 582x346 | 131,492 |
| pelabuhan-london.jpg | 1152x2048 | 342,232 |
| rak-buku.png | 482x452 | 129,116 |
| rak-pipa.png | 508x414 | 149,704 |
| rak-rempah.png | 405x511 | 173,036 |
| semak-kopi.png | 600x551 | 329,296 |
| teras-salju.png | 1920x717 | 918,798 |
