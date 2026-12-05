# DENAH REBUILD — Syukur2: "Bagaimana Jika Air Bersih Tidak Pernah Mengalir dari Keran?"

REBUILD VISUAL 2026-12-05 (perintah deaji 16:03: gaya explainer
HashMicro, shorts 9pq1A7UzwUM). Versi chibi v8 DITOLAK deaji
("Malah semakin buruk") — denah lama tidak berlaku. Audio, naskah,
grid kata (script_data.py, words.ts, audio/) dipakai ulang UTUH;
yang dibangun ulang hanya visual: `src/videos/syukur2/`
(Syukur2.tsx + rig.tsx + sets.tsx, semua digambar dari kode SVG —
tidak ada sprite hasil generate lagi).

## Gaya target (DNA referensi HashMicro)
- Karakter PROPORSI NORMAL: dewasa kepala = 1/7 tinggi badan
  (140/980), Anak remaja awal = 1/6,2 (130/800). Vektor flat bersih,
  wajah sederhana (mata cokelat, alis, mulut ekspresi), pakaian
  solid. Boneka bersendi dari bentuk kapsul SVG: tutup sendi
  berbentuk lingkaran sepusat dengan pivot → celah sendi MUSTAHIL
  di semua sudut (menjawab cacat "lengan lepas").
- 1–2 karakter utama per shot, BESAR (dewasa 980 px = 76% tinggi
  frame di z=0), utuh dalam frame, margin tepi ≥40 px, TIDAK PERNAH
  tumpang-tindih: jarak antar-siluet ≥120 px pada skala tampil
  (setengah-lebar aman: dewasa 100, anak 85, duduk 75). Figuran
  latar hanya lewat kedalaman (z besar, baris kaki & wajah beda
  tingkat, wajah tidak berdekatan <30 px dengan wajah lain).
- Set LENGKAP memenuhi seluruh frame 720×1280 (dinding berisi
  kabinet/rak/jendela/jam; halaman berisi langit/pohon/pagar/
  rumah; kamar mandi berisi cermin/rak/handuk) — tidak ada bidang
  kosong >25%.
- Infografis = KARTU UI putih sudut membulat melayang di adegan
  (ikon + judul + angka + baris data kecil), BUKAN teks raksasa.
- Subtitle: SATU baris kecil (font 24) di bawah area adegan
  (pusat y≈1215), putih outline gelap, per frasa (≤±46 karakter,
  berganti mengikuti grid kata). Tanpa pil karaoke. Zona subtitle
  y 1198–1238: hanya lantai/bayangan yang boleh ada di sana —
  kaki karakter berakhir ≤1194.
- Kamera multiplane CameraStage tetap dipakai, gerakan halus
  (dolly ≤180, push reaksi S13 dolly 300 = medium-close, BUKAN
  zoom wajah 5,5× ala chibi).

## Rig karakter (rig.tsx, satuan px lokal, asal di titik kaki)
Dewasa (Ibu/Ayah/Tetangga): total 980 — kepala 140 (lebar 116),
torso 320 (bahu y −840, lebar bahu 156), lengan atas 150 + lengan
bawah 140 (tangan di ujung), paha 250 + betis 270 (pinggul y −520).
Anak: total 800 — kepala 130, torso 250 (bahu −670), lengan
118+112, paha 205 + betis 215 (pinggul −420).
Ekspresi (kombinasi mata/alis/mulut): neutral, smile, happy, bliss,
thinking, sad, surprised, determined, tired, laugh, look, blink.
Pakaian: Ibu = daster biru + selendang kuning diagonal; Anak =
kaus hijau + celana pendek biru tua + sandal merah; Ayah = kemeja
batik cokelat muda + celana abu panjang; Tetangga1 = daster ungu;
Tetangga2 = kaus abu + celana gelap + topi cap abu.

## Denah per shot (koordinat ruang bidang 720×1280; x = pusat figur)
Zona subtitle tetap y 1198–1238 di SEMUA shot. Kaki aktor z=0 di
floorY(0)=1184.

| Shot | Set | Karakter (x, z) | Catatan penataan |
|---|---|---|---|
| S1 0–113 | Dapur | — | Keran+wastafel pusat x 310–470; kartu judul rapi di atas (y 90–270); push-in dolly 0→60. |
| S2 113–352 | Dapur | Ibu (150, 0) memasak di kompor kiri; Anak (545, 0) meneguk di meja kanan | Meja x 460–690 di depan Anak (menutup kaki — kedalaman wajar); jarak siluet ±210. Ayah TIDAK ikut (maks 2). |
| S3 352–583 | Halaman | Ibu (160, 0) menarik tali di kiri sumur; Anak (550, 0) menunjuk sumur | Sumur pusat 250–470 memisahkan keduanya; kartu kecil "TANPA KERAN" kiri-atas y 100–180 (di atas kepala Ibu 204 ✓). |
| S4 583–816 | Halaman | Ibu jalan (150→250, z 20); Anak jalan di belakang (300→540, z 190) bawa ember kecil | Beda kedalaman: tingkat wajah beda ±180 px, wajah tak pernah tertutup; tiba: Ibu di kiri sumur, Anak kanan. |
| S5 816–1054 | Halaman | — | Tiga ember berderet di jalan setapak (pop-in berurutan) + label kecil di ember; kartu UI "1 HARI = 3 EMBER" atas-tengah y 110–230. |
| S6 1054–1289 | Dapur | Anak (200, 0) mengangkat gelas kosong; Ibu (560, 60) menuang ember→teko di meja kanan | Jarak siluet ±125; kartu "GELAS KOSONG" kanan-atas y 100–180 (kepala Ibu mulai 245 ✓); interrupt = push-in kamera ke Anak+gelas (dolly 150, camX −60) lalu kembali. |
| S7 1289–1522 | Kamar mandi | Anak SOLO (330, 0) duduk di bangku depan bak, mengguyur kepala | Bak x 80–440 di belakangnya; ember kanan x 540–660; tidak ada karakter kedua (dulu Ibu terpotong tepi di sini). |
| S8 1522–1789 | Halaman | Ibu (150, 0) + Tetangga1 (480, 10) mengobrol; Anak duduk di batu (620, 90); Tetangga2 figuran latar (610, 380) bersandar di pagar | Jarak Ibu↔T1 ±130; Anak duduk terpisah kanan; T2 jauh di latar kanan-atas, wajah beda tingkat dari semua wajah lain; ember berderet di tanah tengah. |
| S9 1789–2079 | Panggung | — | Kartu UI utama "2,1 MILIAR ORANG" + baris data WHO/UNICEF 2024; 4 gelas besar berderet (ke-4 keruh); kartu kecil "1 DARI 4 ORANG". |
| S10 2079–2340 | Halaman | Ibu jalan bolak-balik (180↔540, 0); Anak figuran latar di sumur (95, 220) menggambar | Jejak langkah putus-putus; jam di dinding rumah berputar cepat di akhir; kartu "200 JUTA JAM / HARI ≈ 22.800 TAHUN" kanan-atas muncul setelah Ibu berhenti di kiri. |
| S11 2340–2590 | Panggung | — | 10 gelas berderet (4 biru menyala + 6 abu) + kartu UI "36%" + baris sumber Kemenkes 2025. |
| S12 2590–2819 | Halaman+beranda | Anak duduk di tangga (300, 0) lelah→berdiri; Ibu latar (580, 140) membawa ember | Dutch tilt ±5° tetap; wajah beda tingkat & jarak jauh. |
| S13 2819–3055 | Dapur | Ibu (150, 0); Anak (460, 0) meneguk | Push-in medium-close ke Anak di akhir (dolly 300, camX +40 — Ibu keluar frame kiri secara alami); aliran air di wastafel tengah, di BELAKANG kedua figur. |
| S14 3055–3236 | Dapur | Ibu (160, 0); Anak (480, 0) melambai | Dua gelas di meja tengah; kartu pertanyaan penutup atas-tengah y 84–202 (kepala mulai 204 ✓); pull-back penutup. |

## Gerbang fase 1 (rebuild)
Stillgate (renderMedia) ≥1 frame per shot di rebuild-stills/ +
contact sheet; cek visual per shot di REBUILD-QA.md: part menyatu
(sendi kapsul), tidak tumpang-tindih, tidak terpotong (margin
≥40), proporsi normal konsisten, set penuh, subtitle satu baris
tidak menutupi siapa pun. Render final = fase 2, menunggu mata
Muse utama.
