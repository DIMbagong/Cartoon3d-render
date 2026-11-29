# Kenapa Pesawat Tidak Pernah Bertabrakan Satu Sama Lain? — explainer 90 dtk, 16:9, penonton umum

FAKTA (sumber):
- 12.000+ pesawat berada di udara pada satu waktu bersamaan (FlightAware).
- 105 ribu penerbangan terjadwal per hari (OAG 2026).
- Separasi vertikal 1.000 kaki di wilayah RVSM (FL290–FL410).
- Separasi radar: 5 mil laut (NM) en route / 3 NM di wilayah terminal (ICAO/FAA).
- ADS-B memancarkan posisi GPS setiap ±1 detik.
- TCAS (Traffic Collision Avoidance System) memberi Resolution Advisory (RA) ke kedua kokpit sekaligus.
- Kecelakaan Überlingen 2002 → aturan emas: instruksi TCAS wajib diikuti pilot, mengalahkan instruksi lain.

SUARA: TTS platform MAI_03 (avocado_v2:MAI_03) + SFX & musik sintesis lokal (numpy/ffmpeg).
Struktur berkas: audio/lines/line-01.wav … line-14.wav, audio/starts.json, audio/words.json,
audio/voice.wav, audio/mix.wav (dibangun make_mix.py — suara dimuat ulang pada 44,1 kHz).

L1 Saat kamu menonton ini, lebih dari dua belas ribu pesawat sedang terbang di atas sana — dan tidak satu pun saling bersentuhan. Kok bisa?
L2 Padahal setiap hari ada lebih dari seratus ribu penerbangan. Langit sebenarnya ramai sekali.
L3 Rahasianya: langit itu tidak bebas. Ia dibagi menjadi jalan-jalan tak terlihat, seperti jalan raya di udara.
L4 Setiap pesawat terbang di jalurnya sendiri, dan hanya boleh pindah jalur dengan izin petugas.
L5 Lalu ada aturan tinggi. Pesawat ke timur terbang di tingkat ganjil, ke barat di tingkat genap. Mereka tidak akan berpapasan di ketinggian yang sama.
L6 Jarak antar tingkat cuma seribu kaki, sekitar tiga ratus meter. Dulu dua kali lipatnya — altimeter modern cukup presisi untuk memangkasnya.
L7 Di darat, petugas lalu lintas udara mengawasi setiap pesawat di layar radar, sektor demi sektor, dua puluh empat jam.
L8 Dan setiap pesawat terus berteriak: aku di sini! Sinyal posisi GPS-nya dipancarkan setiap detik lewat alat bernama ADS-B.
L9 Aturannya ketat: dua pesawat harus selalu berjarak minimal lima mil laut ke samping, atau seribu kaki ke atas dan ke bawah. Salah satu saja sudah cukup.
L10 Kalau manusia dan sistem darat sama-sama lengah, masih ada penjaga terakhir di dalam kokpit: TCAS.
L11 TCAS saling menyapa antar pesawat. Kalau terlalu dekat, ia berteriak ke kedua pilot sekaligus: yang satu, naik! Yang lain, turun!
L12 Tahun dua ribu dua, satu kecelakaan besar mengajarkan aturan emasnya: kalau TCAS sudah bicara, pilot wajib menurut. Bukan siapa-siapa lagi.
L13 Itulah kenapa tabrakan antar pesawat penumpang hampir tidak pernah terjadi. Yang sesekali bertabrakan justru pesawat kecil yang terbang tanpa alat-alat ini.
L14 Jadi lain kali kamu melihat dua pesawat seperti berpapasan di langit, ingat: di antara mereka selalu ada lapisan aturan yang tak terlihat. Menurutmu, lapisan mana yang paling penting?
