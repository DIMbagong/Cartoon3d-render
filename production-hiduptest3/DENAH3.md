# DENAH3 — HidupTest3-720: Bukti Visual Standar Animasi v8 (Konvergensi Gaya)

> **PERUBAHAN ARAH SENI (deaji, 2026-12-04 21:44 — berlaku segera):**
> Gaya PAPER DIBUANG TOTAL. Gaya kini = **DIGITAL 2D ART** — ilustrasi
> digital flat bersih seperti referensinya sendiri (bentuk halus
> bergaya vektor, warna flat + shading cel lembut, tepi bersih).
> TANPA tekstur kertas, TANPA tepi sobek/robek, TANPA tampilan
> kardus/kraft di mana pun — karakter, bidang set, maupun kartu
> coret. Semua hal lain di denah ini tetap. Aset kertas yang sudah
> ter-generate (4 lembar chibi versi kertas di `sheets-paper/`) TIDAK
> dipakai; semua aset di-generate ulang digital, termasuk bidang set
> (dulu dipakai ulang dari hiduptest2 versi kertas — kini dibuat
> versi digitalnya di produksi ini dengan geometri lubang dinding
> yang sama: jendela x 0,161–0,287/y 0,176–0,455 dan
> x 0,171–0,289/y 0,588–0,871; pintu x 0,599–0,839/y 0,575–0,988,
> terukur dari wall.png v2).

Produksi 2026-12-04 malam. Klip bukti PENDEK tanpa narasi: 720×1280 @30fps,
TOTAL **810 frame (27,0 dtk)**. Musik bed sintesis yang sama (music27.wav,
di-mux saat rakit). Adegan & koreografi kamera = HidupTest2 (v7 multipelana
+ CameraStage dipakai ulang persis), dengan tiga perubahan v8 (skill
chat_cartoon_3d_production, Method v8 — target deaji 2026-12-04 20:53,
referensi Short "Yanti berhenti minum manis", kreator #tumbuhpahambersama):

1. **KARAKTER CHIBI BARU** — kepala 35–45% tinggi total, bentuk bulat
   sederhana bersih, mata besar pupil besar; gaya digital flat bersih
   tapi bentuk disederhanakan, palet pastel cerah seperti referensi.
2. **BEAT CLOSE-UP REAKSI** — saat B duduk, kamera push-in CameraStage ke
   wajah A hingga memenuhi 70–85% tinggi frame (kaget → senyum), latar
   melunak (DOF).
3. **BEAT OBJEK INFOGRAFIS** — kartu coret bersih di dinding dekat bangku:
   7 tally "hari makan sendiri" muncul satu per satu saat A makan sendiri;
   setelah B duduk kartu berbalik → kartu baru berisi hati + dua wajah
   ("berdua"). Kecil & terbaca, bukan kuliah data.

Semua aturan v6 (boneka berartikulasi, gerak kontinu, satu set satu
salinan) dan v7 (multipelana, kamera per-bidang, DOF, haze) tetap berlaku.
Koordinat piksel komposisi 720×1280, ruang layar diam; fokal f = 700.

## Rig kamera (dipakai ulang dari hiduptest2/CameraStage.tsx)
Sama persis dengan DENAH2 (kz, dollyScale, floorY, Plane, camAt).
Koreografi = CAM_KEYS v2 dengan SISIPAN close-up:

| Frame | camX | camY | camD | focusZ | blurDiv | Maksud |
|---|---|---|---|---|---|---|
| 0 | −30 | 6 | 0 | −280 | 90 | di belakang lampu depan (sama v2) |
| 100 | 185 | 2 | 150 | 0 | 90 | push-in menembus foreground |
| 200 | 235 | 6 | 166 | 0 | 90 | track lateral jalan A |
| 290 | 60 | 9 | 176 | 0 | 90 | |
| 350 | −20 | 10 | 184 | 0 | 90 | |
| 390 | −38 | 10 | 186 | 0 | 90 | A duduk |
| 520 | −46 | 10 | 192 | 0 | 90 | A makan sendiri (kamera beku 520–565 utk siluet) |
| 565 | −46 | 10 | 192 | 0 | 90 | |
| 640 | 80 | 10 | 196 | 60 | 90 | sambut B |
| 700 | 30 | 10 | 200 | 150 | 90 | |
| 718 | 18 | 26 | 225 | 60 | 80 | mulai push ke wajah A |
| 744 | −60 | 180 | 573 | 0 | 30 | **CLOSE-UP**: wajah A (300,805) → layar (360,±558); skala bidang z=0 = 5,50×; tinggi wajah di layar = 175×5,5 = 962 px = 75% frame ✓ |
| 778 | −60 | 180 | 573 | 0 | 30 | tahan close-up (kaget f725–752 → senyum f750+) |
| 810 | 10 | 14 | 268 | 0 | 38 | pull-back ke framing penutup v2 + rack focus |

Catatan close-up: bidang foreground z=−280 runtuh pada dolly >420
(dollyScale negatif) → lapisan lampu/daun **di-fade out f704–724**
(kamera "melewati" lampu) dan fade in lagi f784–808 saat pull-back.
Siluet B (z=−420) tidak aktif pada rentang ini. Bidang lain aman pada
dolly 573: lantai z=60 s=4,06; konter z=260 s=2,48; dinding z=460
s=1,98; jauh z=800 s=1,62. DOF close-up (blurDiv 30): dinding blur
15,3 px, jauh 16 (cap), konter 8,7 — latar melunak; wajah z=0 blur 0.

## Karakter CHIBI (bagian baru di public/hiduptest3/, dari lembar magenta)
- **BOCAH A:** anak Indonesia ±10 th versi CHIBI — kepala BULAT BESAR,
  rambut hitam pendek rapi, kulit sawo matang, mata cokelat RAKSASA
  pupil besar + highlight, hidung mungil, kaus BIRU cerah pastel,
  celana pendek abu gelap, sepatu hitam.
- **BOCAH B:** CHIBI — rambut hitam agak ikal, kulit sawo matang, mata
  besar, kaus KUNING cerah pastel, celana pendek cokelat, sepatu cokelat.

### Metrik boneka (px ruang bidang, anchor = titik kaki)
| Konstanta | v2 | v3 (chibi) |
|---|---|---|
| HEAD_H | 126 | **175** |
| TORSO_H | 254 | **155** |
| UA_L / FA_L | 97 / 102 | **64 / 68** |
| TH_L / SH_H | 86 / 120 | **56 / 72** |
| LEG_TOT | 194 | **118** |
| HIP_STAND | −194 | **−118** |
| HIP_SIT | −140 | −140 (bangku sama) |
| shoulderY | torsoTop+42 | torsoTop+26 |
| Nampan di tangan | −318·k | **−248·k** |

Tinggi berdiri total = 118 (kaki) + 28 + 155 (torso) + 175 − 6 (leher)
≈ **410 px**; proporsi kepala = 175/410 = **42,7%** ✓ (target 35–45%).
Aspek & titik pivot tiap bagian diukur dari sprite hasil potong dan
dicatat di komposisi (PARTS). Kepala semua varian pivot bawah-tengah
(headOx 0,5 — varian "look" = wajah depan, pupil melirik).

### Ekspresi (swap sprite kepala; kedip = varian blink 3 frame)
- **A (9):** neutral (mencari tempat saat jalan), blink, look (lirik
  kursi kosong + siluet lewat), sad (makan sendiri f445+), surprise
  (close-up f725–752), smile (close-up f750+ & setelahnya), happy
  (tertawa lebar), laugh (mata terpejam tertawa f758–790), bliss
  (mata terpejam lengkung bahagia + mulut mungil puas, f792–810).
- **B (7):** neutral, blink, look (f720–745), smile (melambai +
  kedatangan), sly (melirik licik + senyum nakal saat jalan masuk
  f600–655 — "punya rencana" menghibur A), laugh (f762–795), happy
  (senyum lebar gigi, penutup).

Gerak v6 utuh: siklus jalan fase-dari-jarak (tanpa foot-slide), gestur
lengan bersendi (suap sendok, lambaian, gestur cerita), kepala
menoleh/miring, kedip tak serempak, napas, squash pop kejutan.
Tidak ada pose membeku >0,5 dtk.

## Beat objek infografis — kartu coret (bidang dinding z=460)
Kartu digital krem bersih 230×264 di ruang diam, pusat (413, 325) —
menempel DI bidang dinding (z=460, fraksi dinding x 0,433–0,683 /
y 0,237–0,399: teal padat, bersih dari jendela dan pintu; tepi
bawahnya menyentuh garis rak, terbaca sebagai tertempel di atas
lis). Bidang kartu memakai blur `soft` (pembagi ×1,55) agar
teksnya tetap terbaca saat dinding melunak. Koreksi dari
rancangan awal (pusat (500, 590) di z=300, lalu (287, 149), lalu
(413, 292)): proyeksi CameraStage diukur dari stillgate putaran
1–2 — posisi final memproyeksikan ke layar ±(455, 256) selama
beat makan (f415–556), terbaca penuh termasuk judulnya, dan sisi
BERDUA-nya utuh di frame saat pull-back flip (hati di layar
y 23–124 pada f800). Isi digambar
dari div/SVG di kode (bukan sprite generate):
- **Pop-in** f398–412 (skala 0→1 overshoot) begitu A mulai makan.
- Judul kecil: "HARI MAKAN SENDIRI" (Baloo 2, dimuat via FontFace
  seperti Kertas.tsx).
- **7 tally** muncul satu per satu: f415, 438, 461, 484, 507, 530, 550
  (pop 6 frame, rotasi acak-tetap ±4°). Gaya coretan cokelat tua:
  4 tegak + 1 diagonal menyilang (grup 5) lalu 2 tegak.
- **Flip** f784–808 (selama pull-back): scaleX cos(π·p), konten tukar
  di p=0,5. Sisi baru: hati merah besar (SVG) + dua wajah lingkaran
  tersenyum + label "BERDUA". Saat close-up kartu di luar frame
  (tepi kanan) — flip sengaja di pull-back agar terlihat.

## Set (versi DIGITAL dibuat di produksi ini; geometri = hiduptest2)
Bidang: far.jpg (z=800, haze), wall.png (z=460, lubang asli dideteksi
warna + dilubangi seperti cut_planes.py v2), counter.png (z=260),
floor.png (z=60), bench.png + table.png + tray.png + spoon.png +
steam.png (z=0), fg-lamp-a/b.png + fg-leaves.png (z=−280),
silhouette.png (z=−420) — SEMUA digital flat bersih, di
public/hiduptest3/. Bangku & meja TEPAT SATU. Koreografi karakter
(A_KEYS, B_KEYS, fase jalan, siklus suap, lambaian, siluet
f518–564) = HidupTest2 persis; yang berubah hanya rig boneka
(metrik chibi + sprite baru), timing ekspresi (sly B, laugh/bliss
A), kamera close-up, dan kartu coret. Rig CameraStage tetap diimpor
dari src/videos/hiduptest2/ (kode, bukan aset seni).

## Palet (siang cerah jenuh, pastel seperti referensi)
Teal #1f9e8f, biru pastel #3a86e0 (A), kuning #f7bd29 (B), merah
nampan #d93a2b, krem bersih #fff6e8 (kartu). Semua aset = ilustrasi
digital flat bersih (vektor halus, cel shading lembut, tepi bersih);
tekstur kertas DILARANG di semua aset.

## Daftar file aset
Baru (public/hiduptest3/): head-a-{neutral,blink,look,sad,surprise,
smile,happy,laugh,bliss}.png, torso-a.png, upperarm-a.png,
forearm-a.png, thigh-a.png, shin-a.png; head-b-{neutral,blink,look,
smile,sly,laugh,happy}.png, torso-b.png, upperarm-b.png,
forearm-b.png, thigh-b.png, shin-b.png; far.jpg, wall.png,
counter.png, floor.png, fg-lamp-a.png, fg-lamp-b.png,
fg-leaves.png, silhouette.png, bench.png, table.png, tray.png,
spoon.png, steam.png.
Lembar sumber: production-hiduptest3/sheets/ (nama digi-*); versi
kertas yang ditolak di sheets-paper/. Pemotong:
production-hiduptest3/cut_chibi.py (karakter) dan
production-hiduptest3/cut_planes3.py (bidang + properti): kroma
magenta + despill + erosi; dinding dideteksi warna + dilubangi.

## Gerbang QA (semua wajib, di video final)
1. **Tear scan** penuh 810 frame: 0 frame hitam/robek (qa_scan.py).
2. **LIFE GATE v6**: pasangan 0,4 dtk di momen tertahan (makan
   sendiri ±f470; berdua ±f795): gerak bagian tubuh nyata terukur.
3. **DEPTH GATE v7**: track lateral murni ±f210/f225 — perpindahan
   fitur dekat (tepi bangku z=0) vs jauh (bidang z=800): dekat
   WAJIB ≥1,8× jauh; laporkan kedua angka (target desain 2,14×).
4. **DOF close-up**: varians Laplacian wilayah wajah A pada frame
   close-up (±f760) harus JAUH lebih tinggi dari wilayah dinding di
   frame yang sama (wajah tajam, latar lunak).
5. **PROPORSI**: ukur di still berdiri (A ±f355): tinggi kepala /
   tinggi total figur WAJIB 35–45%; laporkan kedua angka piksel.
6. **EKSPRESI**: still ≥5 ekspresi pada ukuran render final
   (neutral, sad, look, surprise, smile, laugh/bliss, sly B) —
   semua terbaca jelas.
7. Koherensi set: bangku & meja tepat satu; kontak duduk/kaki benar.
8. Palet: mean luma frame sampel tinggi (siang cerah).
