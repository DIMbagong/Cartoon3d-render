# DENAH2 — HidupTest2-720: Bukti Visual Standar Animasi v7 (Multipelana + Kamera Virtual)

Produksi 2026-12-04 malam. Klip bukti PENDEK tanpa narasi: 720×1280 @30fps,
TOTAL **810 frame (27,0 dtk)**. Musik bed sintesis yang sama dengan
HidupTest (di-loop + crossfade ke 27 dtk, di-mux saat rakit).
Adegan = adegan kantin Syukur yang sama, dipentaskan ulang DALAM KEDALAMAN
menurut Method v7 (skill chat_cartoon_3d_production): panggung multipelana
≥4 bidang + latar depan, kamera virtual per-bidang (relasi multipelana
f/(f+z)), karakter berjalan dalam z, DOF per bidang + rack focus.
Semua aturan v6 tetap berlaku: boneka berartikulasi (aset HidupTest
dipakai ulang), SATU bangku tepat satu, palet siang cerah jenuh.

Semua koordinat piksel komposisi 720×1280 ("ruang layar diam" = kamera
pada posisi netral). Fokal kamera f = 700.

## Rig kamera (CameraStage, src/videos/hiduptest2/CameraStage.tsx)
Setiap bidang/karakter punya kedalaman z. Faktor bidang:
- kz(z) = f/(f+z) — faktor paralaks (pergeseran semu).
- s(z) = (f+z)/(f+z−camD) — skala dolly bidang (1 saat camD=0; bidang
  dekat tumbuh lebih cepat).
Transform bidang: `translate(−camX·kz·s, −camY·kz·s) scale(s)`,
transform-origin 50% 50%. DILARANG zoom seragam satu bungkus.
Karakter: bungkus full-frame memakai transform bidang z-nya sendiri;
di dalamnya boneka digambar pada jangkar ruang-bidang dengan skala
internal kz(z) — ukuran semu total = kz·s = f/(f+z−camD) (perspektif).
Garis lantai: floorY(z) = 690 + (1184−690)·kz(z) (cakrawala y=690,
garis jalan depan z=0 → 1184 = FLOOR_WALK v1; duduk 1150 = FLOOR_SEAT v1).
DOF: blur bidang = min(16, |z−focusZ|·kBlur), kBlur 1/90 (1/38 saat rack
focus penutup); karakter kBlur lebih lembut (1/140, cap 3). Bidang jauh
selalu + kabut: brightness 1,07 / contrast 0,86 / saturasi 0,82.
Semua gerak kamera diease (smoothstep antar-keyframe, settle) — tidak
pernah linear, tidak pernah diam total tanpa maksud.

## Bidang panggung (belakang → depan)
| Bidang | z | kz | Aset | Tampil (ruang diam) | Isi |
|---|---|---|---|---|---|
| Jauh (eksterior) | 800 | 0,467 | far.jpg (buram kabut) | 900×1600 @ (−90,−160) | langit biru, awan kertas, atap genteng merah, bukit & pohon hijau — terlihat LEWAT lubang jendela/pintu |
| Dinding belakang | 460 | 0,603 | wall.png (alpha) | 920×1635 @ (−100,−180) | dinding teal FRONTAL: 2 lubang jendela + 1 lubang pintu kanan (alpha asli, bidang jauh menembus), bingkai kraft, rak pajang kosong, panel tempel, strip balok langit-langit |
| Konter (mid-set) | 260 | 0,729 | counter.png (alpha) | lebar 700 @ (−40, 800) | konter saji krem panjang (membentang kiri→x 660; ujung kanan bebas untuk jalan A) |
| Lantai | 60 | 0,921 | floor.png (alpha) | 960 lebar, tepi sobek atas y≈830 | papan kertas krem terang |
| Karakter jauh | z animasi | — | boneka A/B | — | di belakang konter bila z>260, di depan bila z≤260 |
| Bangku+meja (bidang karakter) | 0 | 1,000 | bench.png, table.png (aset v1) | BENCH (−85, 834, 890×316); TABLE (−33, 917, 787×235) | TEPAT SATU bangku, SATU meja — geometri v1 persis |
| Latar depan | −280 | 1,667 | fg-lamp-a.png, fg-lamp-b.png, fg-leaves.png | lampu ±230 lebar di sudut atas; daun di kanan atas | lampu gantung kertas RAKSASA + daun — penyapu bingkai saat push-in |
| Siluet B (okkluder) | −420 | 2,500 | silhouette.png | tinggi layar ±660, blur 7px + brightness 0,35 | profil samping gelap B melintas dekat kamera f520–560 |

Urutan gambar: far → wall → floor → [A/B bila z>260] → counter →
[A/B bila z≤260] → (layer duduk v1: bench → kaki duduk → table →
kaki berdiri → upper → nampan → uap) → foreground → siluet.
Lantai selalu di belakang karakter (tanah), konter mengokklusi karakter
jauh (benda vertikal) — sandwich oklusi wajib terjadi dua-duanya.

## Koreografi kamera (keyframe; smoothstep antar-keyframe)
| Frame | camX | camY | camD | focusZ | Maksud |
|---|---|---|---|---|---|
| 0 | −30 | 6 | 0 | −280 | mulai DI BELAKANG lampu depan (fokus di lampu) |
| 100 | 6 | 0 | 150 | 0 | PUSH-IN menembus bidang depan; lampu menyapu keluar tepi; fokus ditarik ke interior |
| 300 | −64 | 10 | 178 | 0 | TRACK lateral mengikuti jalan diagonal A (bidang-bidang bergeser beda laju) |
| 390 | −52 | 10 | 186 | 0 | settle saat A duduk |
| 520 | −46 | 10 | 192 | 0 | drift napas pelan selama A makan sendiri |
| 520–565 | BEKU | — | 192 | 0 | kamera diam total: siluet B melintas murni oleh geraknya sendiri |
| 700 | −30 | 10 | 200 | 150 | geser kanan ringan menyambut B; fokus melunak ke mid |
| 745 | −26 | 12 | 206 | 150 | settle berdua |
| 810 | −20 | 14 | 268 | 0 | PUSH penutup + RACK FOCUS ke wajah bocah (kBlur → 1/38): latar melunak, wajah tetap tajam |

## Jalur karakter dalam kedalaman
**BOCAH A** (jangkar = ruang bidang z-nya; skala internal kz(z);
bayangan kontak melebar & melunak saat z besar):
- f70 muncul di lubang pintu (z=460, jangkar (605, floorY(460)=988)),
  membawa nampan; melangkah keluar f70–120 (z→330, (560, 1026)).
- f120–290 jalan DIAGONAL mendekati kamera (z 330→60, jangkar →
  (215, floorY(60)=1145)); siklus jalan penuh, kepala menoleh mencari
  tempat, kedip; kamera men-track. z melewati 260 ±f150 → A keluar dari
  balik konter lewat ujung kanannya.
- f290–350 jalan depan (z 60→0, jangkar → (300, 1184)); f360–390 duduk
  di bangku (sit 0→1, groundY 1184→1150 — geometri v1), nampan pindah
  ke atas meja.
- f390–560 makan sendiri bersendok (siklus suap v1), ekspresi sedih
  f430+, lirikan ke kursi kosong f480–520; f525–560 berhenti, menengadah
  melihat siluet melintas.
**BOCAH B**:
- f520–560 SILUET: profil gelap besar melintas kiri→kanan di bidang
  z=−420 (blur, menutupi semua sesaat) — B "lewat" dekat kamera.
- f575 masuk wajar di kedalaman tengah kanan (z=170, jangkar
  (760, floorY(170)=1083)), jalan dalam z → f690 tiba di bangku
  (z=0, (486, 1184)); melambai f655–680; duduk di SEBELAH A di bangku
  yang SAMA f690–720 (flip −1, geometri v1).
- f725 A head-surprise + squash pop; f750 A & B smile→happy, tertawa.
- f755–810 berdua hidup (gestur B bercerita, A mengangguk, napas, kedip
  tak serempak) di bawah push penutup + rack focus.

## Palet (siang cerah jenuh — sama dengan v1, TANPA grade senja)
Teal #1f9e8f dinding, kayu hangat bangku/meja, merah nampan & genteng,
biru kaus A, kuning kaus B, krem lantai, langit biru cerah di bidang jauh.
Tekstur diorama kertas (serat kraft, tepi sobek, bayangan antar-lapis)
di semua bidang termasuk yang baru.

## Daftar file aset
Baru (public/hiduptest2/): far.jpg, wall.png, counter.png, floor.png,
fg-lamp-a.png, fg-lamp-b.png, fg-leaves.png, silhouette.png.
Dipakai ulang (public/hiduptest/): seluruh bagian boneka A/B, bench.png,
table.png, tray.png, spoon.png, steam.png.
Lembar sumber: production-hiduptest2/sheets/; pemotong:
production-hiduptest2/cut_planes.py (kroma magenta + despill + erosi;
dinding: lubang persegi jendela/pintu dilubangi prosedural di PIL).

## Gerbang QA (semua wajib)
1. **Tear scan** penuh 810 frame: 0 frame hitam/robek (qa_scan.py).
2. **LIFE GATE v6**: pasangan frame 0,4 dtk di momen tertahan
   (makan sendiri ±f470; berdua ±f780): gerak bagian tubuh nyata.
3. **DEPTH GATE v7**: selama track lateral murni (pasangan frame 0,5 dtk
   ±f210/f225): ukur perpindahan piksel tepi bangku (bidang z=0) vs
   fitur bidang jauh (atap di jendela, z=800) — dekat WAJIB ≥1,8× jauh;
   laporkan kedua angka terukur (target desain: kz 1,0/0,467 ≈ 2,14×).
4. **DOF**: varians Laplacian wilayah latar (dinding) pada frame pra-rack
   (±f745) vs penutup (±f800) harus turun nyata; wilayah wajah tetap
   tajam (varians tinggi) di keduanya.
5. Koherensi set: bangku & meja tepat satu; tidak ada furnitur tergambar
   di bidang mana pun selain sprite-nya; kontak kaki/lantai per z benar.
6. Palet: mean luma frame sampel tinggi (siang), warna jenuh terbaca.

## REVISI STILLGATE (2026-12-04, putaran 1→2)
- Putaran 1 membuktikan: drift kamera ±60 KEHILANGAN A dari frame (pembesaran bidang s≈1,24–1,36 menyempitkan jendela ruang-rest yang terlihat menjadi ≈540 px) dan A tak terlihat di pintu (konter lama menutupi pita pintu).
- CAM_KEYS final: pan tracking NYATA — x: −30 → +185 (f100) → +235 (f200) → +60 (f290) → −20 (f350) → −38..−46 (duduk) → +80 (f640, pintu masuk B) → +30 (f700) → +19 (f745) → +10 (f810). Dolly/focusZ/blurDiv tidak berubah.
- Konter dipindah: left −160, top 700, w 620 h 241 (ujung kanan x=460 < pintu 448–676 hampir tanpa tumpang; pita konter 134 px terlihat di atas sandaran bangku); bayangan tanahnya ke (150, 955, w 600).
- Lantai diperlebar: left −170, top 879, w 1060 h 507 (menutup tepi kanan saat pan maksimum).
- wall.png dikuantisasi 256 warna (3.424.002 → 657.061 byte) agar lolos batas blob Composio ±3 MB; aslinya disimpan di production-hiduptest2/qa/wall-original-3.4MB.png.
- Putaran 2 (frame 95/230/400/620/730): A terlihat muncul di pintu, ter-track di f230, makan sendiri f400, B masuk dari tepi kanan f620 dengan A tetap di frame, berdua duduk f730 — LOLOS.
