# DELIVERY-ASET — Sprite Digital 2D Art "Bagaimana Jika Air Bersih Tidak Pernah Mengalir dari Keran?"

Produksi What If Syukur, Syukur2-720, 2026-12-05. Gaya Method v9 DIGITAL 2D ART
(flat bersih, cel shading lembut, tepi bersih — TANPA tekstur kertas/kardus/
tepi sobek di elemen mana pun). Boneka chibi v6/v8 (kepala 35–45%), set
multiplane v7, kroma magenta + despill + erosi 1px (pola production-kopi yang
terbukti, sendiri dari production-hiduptest3).

## Lokasi
- Sprite siap pakai: `~/workspace/cartoon3d-test/public/syukur2/` — **130 file, 25,1 MB**
- Lembar sumber: `~/workspace/cartoon3d-test/production-syukur2/sheets/` — **27 lembar .webp**
- Pemotong: `production-syukur2/cut_chibi.py` (karakter) + `production-syukur2/cut_planes.py`
  (bidang + properti) — adaptasi dari `production-kopi/`; probe: `probe_planes.py`;
  kontak visual: `make_contacts.py` → `qa/contact_*.png`; QA: `qa_check.py`, `qa/`
- SCRIPT.md / DENAH.md / script_data.py TIDAK diubah. production-kopi dan
  public/kopi/ TIDAK disentuh (hanya dibaca).

## Generate: 29 panggilan, 27 lembar unik, 0 gagal tool
Semua generate sukses; 2 lembar di-generate ulang karena DITOLAK pada inspeksi
visual (bukan gagal tool):
- `digi-far-dapur` v1 dan `digi-far-kamarmandi` v1 digambar generator sebagai
  JENDELA berbingkai (bukan langit polos) — tidak bisa dipakai sebagai bidang
  jauh di belakang lubang jendela dinding (akan terlihat jendela-di-dalam-
  jendela). File v1 dihapus, generate ulang dengan prompt yang melarang eksplisit
  "no window, no window frame" — v2 langit polos bersih.
- Lembar: 5 kepala, 5 badan, 3 far, 3 wall, 3 mid, 3 floor, 1 fg gabungan
  (3 item), 4 props (dapur 7, halaman 6, kamar mandi 2, extra 3).

## Verifikasi DENAH — 107/107 file DENAH ada, 0 kurang
Daftar per DENAH.md (file list + peta set per adegan): 77 karakter
(kepala+torso+lengan/kaki L/R) + 2 properti tokoh (ember-ibu, gelas-anak) +
15 bidang set + 13 properti = **107 file, semua ada**.

### KOREKSI HITUNG — DENAH menyebut jumlah berbeda
- DENAH menulis "Karakter (74 berkas)", dan tugas menyebut Ibu 19, Anak 19,
  Ayah 12, Tetangga1 12, Tetangga2 12 (= 74). Hitung ulang dari daftar harfiah
  DENAH: Ibu 10 kepala + 1 torso + 8 lengan/kaki L/R = **19** ✓; Anak **19** ✓;
  Ayah 4 kepala + 1 torso + 8 = **13** (bukan 12); Tetangga1 **13** (bukan 12);
  Tetangga2 **13** (bukan 12). Total harfiah = **77**, bukan 74.
  Selisih 3 berasal dari Ayah + kedua Tetangga (masing-masing 13, bukan 12).
  Semua 77 file karakter diproduksi; angka 74 di DENAH tidak diikuti.
- File tambahan di luar daftar harfiah DENAH (total 130 file):
  - 20 salinan lengan/kaki tanpa sufiks (`upperarm-ibu.png` dst, konvensi
    kopi — rig mem-mirror di kode; file `-L`/`-R` adalah yang terdaftar di DENAH).
  - 3 ekstra atas nama tugas (DENAH menyebutnya div/SVG di kode, bukan sprite):
    `menara-gelas.png` (menara gelas infografis S9), `gelas-sepuluh.png`
    (10 gelas S11: 4 jernih + 6 redup), `jejak-langkah.png` (jejak kaki S10).
    Komposer boleh memakai sprite ini ATAU menggambar div/SVG seperti DENAH.
  - Label ember S5 ("MASAK"/"MANDI"/"CUCI") dan semua chip teks tetap teks di
    kode (bukan sprite), sesuai DENAH + aturan chip +96 Method v4.
  - `kursi.png` = SATU file, dipakai 2 instansi (DENAH "kursi ×2, posisi tetap").
  - `ember.png` = SATU file, dipakai 3+ instansi (Ibu, Anak, antrean).

## QA yang dijalankan (qa_check.py)
1. **Sisa magenta: 0,0% di SEMUA 130 sprite** (despill + erosi bekerja).
2. **Lubang interior:** semua temuan adalah see-through yang disengaja —
   lubang jendela dinding (dinding-dapur 6 panel + dinding-biru 1),
   loop gagang ember (ember, ember-setengah — gagang tali ember-ibu
   menjuntai di sisi ember sehingga tidak membentuk loop tertutup),
   celah daun fg, celah kursi/
   rak-piring/rak-kamar-mandi (slot drain sabun 165 px), celah menara gelas,
   ruang terbuka sumur di bawah palang, loop gagang teko, celah di bawah
   lengkung keran. TIDAK ada lubang cacat di dalam bentuk padat setelah
   perbaikan (lihat "Masalah" no. 4).
3. **Konsistensi kepala:** spread mean-RGB antar ekspresi per karakter kecil
   (tetangga1 R8, tetangga2 R8, ayah R11; anak R22, ibu R35 — keduanya
   sepenuhnya didorong varian `look` yang berupa PROFIL samping: fraksi rambut
   hitam lebih besar sehingga mean lebih gelap, 113 vs 138–148. Tanpa `look`:
   ibu R10, anak R9. Kulit/rambut sama antar ekspresi).
4. **Perakitan boneka:** Ibu + Anak dirakit kasar dari metrik DENAH
   (kepala 175, torso 155, kaki 118) — keduanya terbaca sebagai figur chibi
   yang koheren (`qa/assembly.png`); kepala ±42% tinggi total.
5. **Proporsi sumber:** kepala ±440–660 px vs torso ±550–750 px vs kaki
   ±700–900 px (sebelum skala rig) — rig men-skalakan ke HEAD_H 175 /
   total 410 (42,7%) sesuai DENAH.

## ROTATIONS (cut_chibi.py) — KOSONG, tidak ada lengan yang diputar
Berbeda dengan Kopi (18 lengan diputar): generator kali ini mengikuti
instruksi "vertical orientation" di prompt — kelima lembar badan sudah
vertikal dengan sendi di atas (lengan atas: ujung bahu/lengan baju di atas;
lengan bawah: ujung potong siku di atas, tangan di bawah; kaki: sandal di
bawah, menghadap kiri lalu di-mirror ke +x oleh cutter). Diverifikasi lewat
`qa/contact_limbs.png`. Tabel ROTATIONS dibiarkan kosong dengan sengaja.

## Pivot (dicetak tiap run cut_chibi.py)
Kepala semua varian pivot bawah-tengah 0,499–0,500 — KECUALI `look` (profil):
head-ibu-look 0,383, head-anak-look 0,411 (kepala profil asimetris, wajar).

| Tokoh | ua pivot-top-x | fa pivot-top-x | th pivot-top-x | sh pivot-top-x |
|---|---|---|---|---|
| ibu | 0,503 | 0,598 | 0,330 | 0,305 |
| anak | 0,484 | 0,544 | 0,418 | 0,404 |
| ayah | 0,521 | 0,565 | 0,373 | 0,398 |
| tetangga1 | 0,477 | 0,626 | 0,331 | 0,260 |
| tetangga2 | 0,471 | 0,663 | 0,372 | 0,376 |

## Geometri lubang dinding (fraksi kanvas 1152x2048, terukur)
- dinding-dapur.png: jendela 6 panel 2×3, union (0,015–0,441 / 0,195–0,811) —
  tiang kayu (muntin) DIPERTAHANKAN, hanya kaca yang dilubangi (punching
  berbasis masker piksel, pola Kopi); jam dinding putih TIDAK ikut terlubangi.
- dinding-biru.png: jendela kecil, frame (0,374–0,623 / 0,075–0,224), lubang
  (0,385–0,613 / 0,081–0,218) — bingkai putih DIPERTAHANKAN (lihat "Masalah" no. 3).
- pagar-bambu.png: TIDAK dilubangi (pagar bambu + dinding tetangga, tanpa jendela).

## Masalah yang ditemui + perbaikan
1. **Far v1 bergambar jendela.** Generator menggambar far-dapur dan
   far-kamarmandi sebagai jendela berbingkai karena prompt menyebut "seen
   through a window". Perbaikan: file v1 dihapus, generate ulang dengan
   larangan eksplisit "no window, no window frame" — v2 langit polos.
   Pelajaran: untuk bidang jauh jangan pernah menyebut kata "jendela" di prompt.
2. **Baris 10 gelas + jejak bukan satu komponen.** Di props-extra, deretan
   10 gelas terpecah jadi 9 komponen tunggal + 1 pasangan menempel (gelas
   ke-9/10 bersentuhan), dan jejak kaki terpecah jadi 10 jejak kecil
   (garis putus-putusnya terlalu pucat untuk keying). Perbaikan: keduanya
   dipotong sebagai union sprite — komponen-komponennya ditempel pada kanvas
   transparan seukuran union bbox di offset bbox masing-masing, sehingga
   tidak ada piksel asing yang bocor (jejak tidak mengandung serpihan gelas
   terakhir). Jebakan: filter cy=0,522 sempat menangkap 1 jejak kaki
   (cy 0,518) — filter gelas ditambah syarat area >10.000 px.
3. **Dinding kamar mandi biru di mana-mana.** Detektor kaca biru muda
   menangkap SELURUH dinding ubin biru (area 2.268.038 px = seluruh gambar),
   bukan hanya jendela. Perbaikan: `punch_wall_frame()` — jendela dideteksi
   lewat bingkai PUTIH (near-white), lalu interior rect dilubangi dengan
   inset 12 px sehingga bingkai putih tetap utuh. Detektor kaca biru tetap
   dipakai untuk dinding-dapur (dinding krem, tidak bentrok).
4. **Lubang mikro di motif bunga ungu Tetangga 1.** 161 klaster lubang 5–46 px
   di torso-tetangga1 + 24 klaster di upperarm-tetangga1: kelopak bunga
   lavender paling pucat di daster ungu nyaris sewarna magenta sehingga
   ter-keying. Perbaikan: skrip perbaikan mengisi semua lubang tertutup
   <200 px dengan warna median cincin tetangga (683 px + 120 px), lalu
   salinan -L/-R dibuat ulang dari basis yang diperbaiki. Verifikasi ulang
   qa_check: kedua file bersih; lubang tersisa di semua sprite hanya
   see-through yang disengaja.
5. **Ekspresi `look` berupa profil penuh.** Generator menggambar "looking
   sideways" sebagai kepala profil samping utuh (Ibu + Anak), bukan lirikan.
   DITERIMA apa adanya: pivot bawah 0,383/0,411, tetap berfungsi sebagai
   "menoleh" di rig; bila komposer butuh lirikan depan, itu di luar tugas aset.
6. **`thinking` Anak bermulut "3".** Mulut mengerucut kecil menyerupai angka
   3 — masih terbaca berpikir/ragu pada ukuran render. DITERIMA.
7. **Gelas Anak digambar PENUH.** `gelas-anak.png` berisi air penuh (sesuai
   S2/S13); DENAH menetapkan SATU file gelas yang di S6 dipakai sebagai
   gelas KOSONG. Komposer perlu menanganinya di kode (mis. menutup air /
   menerima gelas penuh di S6) — tidak ada file gelas-kosong terpisah karena
   DENAH hanya mendaftarkan satu file.
8. **Gayung berbentuk sekop.** `gayung.png` digambar sebagai sekop plastik
   merah (mangkuk + gagang panjang), bukan gayung bundar klasik — masih
   terbaca sebagai gayung/ciduk air. DITERIMA.
9. **Perut Ayah.** torso-ayah: kemeja batik pendek + perut bundar kulit di
   bawahnya — terbaca sebagai perut buncit chibi, bukan cacat. DITERIMA.

## Catatan untuk komposer (Syukur2.tsx)
- Semua kepala pivot bawah-tengah (headOx 0,5, konvensi DENAH3); pivot
  lengan/kaki lihat tabel di atas — baca dari log cut_chibi.py.
- Kaki manusia: thigh/shin hasil mirror (ujung sandal menghadap +x, konvensi
  rig); file `-L` = hasil potong, `-R` = mirror-nya; file tanpa sufiks =
  salinan `-L` (konvensi Kopi).
- Lantai TIDAK di-stretch di cutter (pola Kopi); komposer menyesuaikan tinggi
  lantai dengan penempatan rig.
- S9 + S11: sprite `menara-gelas.png` / `gelas-sepuluh.png` tersedia sebagai
  ALTERNATIF div/SVG DENAH; S10: `jejak-langkah.png` tersedia sebagai
  alternatif garis putus-putus div/SVG.
- Chip teks memakai aturan jarak +96 (Method v4) bila bertumpuk.
- Satu keran (wastafel-keran.png), satu sumur (sumur-timba.png), satu gayung
  (gayung.png), satu bak (bak-mandi.png), satu gelas Anak, satu meja dapur,
  satu jam dinding per lokasi — koherensi set terpenuhi di sisi aset.

## Daftar file sprite (public/syukur2/ — 130 file)

### Kepala (32 file)

| File | Ukuran (px) | Byte |
|---|---|---|
| head-anak-blink.png | 470x485 | 132,657 |
| head-anak-bliss.png | 473x488 | 135,763 |
| head-anak-happy.png | 469x484 | 161,891 |
| head-anak-look.png | 455x468 | 118,053 |
| head-anak-neutral.png | 470x484 | 154,344 |
| head-anak-sad.png | 473x488 | 154,217 |
| head-anak-smile.png | 470x484 | 158,971 |
| head-anak-surprised.png | 473x488 | 157,124 |
| head-anak-thinking.png | 468x486 | 151,842 |
| head-anak-tired.png | 474x488 | 133,331 |
| head-ayah-blink.png | 626x681 | 170,333 |
| head-ayah-happy.png | 626x681 | 212,488 |
| head-ayah-neutral.png | 626x681 | 203,679 |
| head-ayah-smile.png | 626x681 | 207,433 |
| head-ibu-blink.png | 443x533 | 133,620 |
| head-ibu-bliss.png | 447x535 | 135,096 |
| head-ibu-determined.png | 446x535 | 155,704 |
| head-ibu-happy.png | 446x535 | 162,003 |
| head-ibu-look.png | 407x506 | 115,306 |
| head-ibu-neutral.png | 446x535 | 154,042 |
| head-ibu-sad.png | 442x533 | 152,988 |
| head-ibu-smile.png | 443x533 | 154,194 |
| head-ibu-surprised.png | 442x533 | 153,597 |
| head-ibu-thinking.png | 442x533 | 156,810 |
| head-tetangga1-blink.png | 641x691 | 220,974 |
| head-tetangga1-laugh.png | 646x691 | 252,145 |
| head-tetangga1-neutral.png | 646x691 | 253,607 |
| head-tetangga1-smile.png | 645x691 | 260,237 |
| head-tetangga2-blink.png | 659x727 | 242,665 |
| head-tetangga2-neutral.png | 658x727 | 245,609 |
| head-tetangga2-smile.png | 654x727 | 228,989 |
| head-tetangga2-tired.png | 654x727 | 209,228 |

### Torso (5 file)

| File | Ukuran (px) | Byte |
|---|---|---|
| torso-anak.png | 721x576 | 169,153 |
| torso-ayah.png | 557x692 | 361,837 |
| torso-ibu.png | 756x730 | 303,227 |
| torso-tetangga1.png | 554x662 | 230,337 |
| torso-tetangga2.png | 722x541 | 137,699 |

### Lengan/kaki (60 file: 5 tokoh × 4 bagian × 3 varian [tanpa sufiks, -L, -R])

| File | Ukuran (px) | Byte |
|---|---|---|
| forearm-anak.png / -L / -R | 381x689 | 125,178 |
| forearm-ayah.png / -L / -R | 376x764 | 133,267 |
| forearm-ibu.png / -L / -R | 381x762 | 121,264 |
| forearm-tetangga1.png / -L / -R | 358x779 | 123,084 |
| forearm-tetangga2.png / -L / -R | 373x628 | 137,657 |
| shin-anak.png / -L / -R | 410x424 | 94,595 |
| shin-ayah.png / -L / -R | 433x431 | 98,445 |
| shin-ibu.png / -L / -R | 463x437 | 115,801 |
| shin-tetangga1.png / -L / -R | 436x439 | 98,679 |
| shin-tetangga2.png / -L / -R | 416x335 | 88,996 |
| thigh-anak.png / -L / -R | 410x453 | 91,745 |
| thigh-ayah.png / -L / -R | 433x461 | 56,538 |
| thigh-ibu.png / -L / -R | 463x468 | 57,118 |
| thigh-tetangga1.png / -L / -R | 436x469 | 52,915 |
| thigh-tetangga2.png / -L / -R | 416x358 | 46,336 |
| upperarm-anak.png / -L / -R | 299x588 | 86,566 |
| upperarm-ayah.png / -L / -R | 342x556 | 188,291 |
| upperarm-ibu.png / -L / -R | 336x557 | 100,804 |
| upperarm-tetangga1.png / -L / -R | 264x476 | 83,237 |
| upperarm-tetangga2.png / -L / -R | 324x447 | 75,379 |

### Bidang set (15 file)

| File | Ukuran (px) | Byte |
|---|---|---|
| jendela-langit-pagi.jpg (far dapur) | 1152x2048 | 170,364 |
| langit-halaman.jpg (far halaman) | 1152x2048 | 323,650 |
| jendela-kecil.png (far kamar mandi) | 1152x2048 | 895,200 |
| dinding-dapur.png (wall dapur, 6 panel dilubangi) | 1152x2048 | 510,552 |
| pagar-bambu.png (wall halaman, tanpa lubang) | 1152x2048 | 982,464 |
| dinding-biru.png (wall kamar mandi, 1 jendela dilubangi) | 1152x2048 | 860,876 |
| rak-piring.png (mid dapur) | 942x965 | 553,394 |
| pohon-mangga.png (mid halaman) | 1318x1473 | 740,298 |
| rak-kamar-mandi.png (mid kamar mandi) | 1164x694 | 396,922 |
| lantai-dapur.png (floor dapur) | 1849x879 | 701,367 |
| tanah-halaman.png (floor halaman) | 1910x939 | 1,010,298 |
| lantai-kamar-mandi.png (floor kamar mandi) | 1661x645 | 417,635 |
| fg-tanaman-gantung.png (fg dapur) | 645x989 | 476,663 |
| fg-dahan-mangga.png (fg halaman) | 976x809 | 463,239 |
| fg-handuk.png (fg kamar mandi) | 534x621 | 117,278 |

### Properti (18 file: 15 DENAH + 3 ekstra)

| File | Ukuran (px) | Byte |
|---|---|---|
| wastafel-keran.png (SATU keran) | 515x493 | 202,692 |
| meja-makan.png | 603x348 | 115,940 |
| teko-teh.png | 355x268 | 75,626 |
| gelas-anak.png (SATU gelas Anak) | 274x395 | 120,644 |
| ember-setengah.png | 541x551 | 301,142 |
| kursi.png (×2 instansi) | 443x677 | 202,282 |
| kucing-tidur.png | 588x413 | 260,270 |
| sumur-timba.png (SATU sumur) | 524x604 | 244,722 |
| ember.png (SATU file, multi-instansi) | 477x573 | 199,397 |
| gayung.png (SATU gayung) | 615x381 | 140,962 |
| batu-duduk.png | 627x414 | 87,009 |
| jam-dinding-halaman.png (SATU jam S10) | 550x551 | 236,399 |
| ember-ibu.png (ember milik Ibu) | 511x508 | 169,477 |
| bak-mandi.png (SATU bak) | 1066x692 | 331,913 |
| bangku-kecil.png | 624x275 | 85,242 |
| menara-gelas.png (EKSTRA S9) | 598x789 | 262,633 |
| gelas-sepuluh.png (EKSTRA S11) | 1454x191 | 137,243 |
| jejak-langkah.png (EKSTRA S10) | 567x728 | 34,826 |
