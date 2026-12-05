# "Bagaimana Jika Air Bersih Tidak Pernah Mengalir dari Keran?" —
# What If Syukur, RHYTHMop Shorts 9:16. Method v3 + v6/v7/v8/v9/v10,
# 14 lines, 240 words, target 90-120 s.
# Voice: the LOCKED signature "Narator Dalam" (deaji 2026-12-02):
# avocado_v2:MAI_03 at --speed 93 + V2 processing chain in
# prep_voice.py (rubberband pitch 0.92, bass +4, treble -1,
# compressor, limiter, loudnorm -16 LUFS per act). Do not vary.
# Facts per brief (riset web segar 2026-12-05): dunia 2,1 miliar
# orang tanpa air minum yang dikelola aman, data 2024 (WHO/UNICEF
# JMP, laporan 26 Agustus 2025; 106 juta minum air permukaan tak
# diolah; 1 dari 4 orang); perempuan dan anak perempuan habiskan
# 200 juta jam/hari hanya untuk mengambil air (UNICEF 2016, masih
# dikutip hingga kini; 200 juta jam = 8,3 juta hari = 22.800 tahun;
# 8 dari 10 rumah tangga tanpa air mengalir, tugas jatuh ke perempuan
# dan anak perempuan); Indonesia baru 36,30% rumah tangga air
# minumnya benar-benar aman 2025 (Kemenkes SKAMRT 2025, rilis 30
# November 2026; naik dari 20,49% 2023 dan 30,45% 2024; sumber utama
# terbanyak air isi ulang 36,9%, PDAM hanya 8,3%). "3 ember sehari"
# di S5 adalah hitungan ember keluarga dalam cerita, BUKAN statistik.
# No facts added beyond the brief.

ACT_A_LINES = [  # lines 1-7
    [('narr', "Bagaimana jika air bersih tidak pernah mengalir "
              "dari keran?")],
    [('narr', "Bayangkan pagi ini, kamu putar keran di dapur, dan "
              "air jernih langsung mengalir deras, segar, tanpa "
              "menunggu.")],
    [('narr', "Sekarang bayangkan keran itu tidak pernah ada, dan "
              "setiap tetes air di rumahmu harus diambil sendiri "
              "dari sumur.")],
    [('narr', "Pagi-pagi sekali, ibu dan kamu berjalan ke sumur di "
              "halaman belakang, menimba air ember demi ember untuk "
              "hari ini.")],
    [('narr', "Satu ember untuk masak, satu ember untuk mandi, satu "
              "ember untuk mencuci, dan semuanya diangkat dengan "
              "tangan.")],
    [('narr', "Siang terik, kamu haus sekali, tapi gelasmu kosong, "
              "dan air di ember tinggal setengah, harus dihemat "
              "sampai sore.")],
    [('narr', "Mandi pun pakai gayung, satu gayung, dua gayung, dan "
              "setiap gayung terasa berat karena airnya memang "
              "terbatas.")],
]

ACT_B_LINES = [  # lines 8-14
    [('narr', "Sore hari, antrean di sumur makin panjang, ember-ember "
              "berderet menunggu giliran, dan waktu habis hanya "
              "untuk mengambil air.")],
    [('narr', "Di seluruh dunia, 2,1 miliar orang hidup tanpa air "
              "minum yang dikelola dengan aman, menurut WHO dan "
              "UNICEF tahun 2024.")],
    [('narr', "Perempuan dan anak perempuan di seluruh dunia "
              "menghabiskan 200 juta jam setiap hari hanya untuk "
              "mengambil air.")],
    [('narr', "Di Indonesia pun, baru 36 persen rumah tangga yang air "
              "minumnya benar-benar aman, menurut Kementerian "
              "Kesehatan tahun 2025.")],
    [('narr', "Satu hari tanpa keran saja sudah terasa panjang "
              "sekali, bayangkan kalau itu terjadi setiap hari, "
              "seumur hidupmu.")],
    [('narr', "Lalu kamu pulang ke hari ini, memutar keran di dapur, "
              "dan air bersih mengalir deras, yang biasa ternyata "
              "terasa mewah.")],
    [('narr', "Hal kecil apa di rumahmu yang baru terasa mewah "
              "setelah sempat hilang? Ceritakan di komentar.")],
]

ALL_LINES = ACT_A_LINES + ACT_B_LINES
def act_text(lines):
    """Narration text for one act: narr chunks joined in order."""
    return ' '.join(val for ln in lines for kind, val in ln if kind == 'narr')


def full_line_text(line):
    return ' '.join(val for kind, val in line if kind == 'narr')


# --- shot boundaries (30 fps), one shot per line (SCRIPT.md) ---
# (name, start_frame, end_frame_exclusive)
SHOTS = [
    ("S1-hook",        0,   113),
    ("S2-pagi-biasa",  113,   352),
    ("S3-sumur",       352,   583),
    ("S4-jalan-ke-sumur",  583,   816),
    ("S5-tiga-ember",  816,  1054),
    ("S6-haus",       1054,  1289),
    ("S7-gayung",     1289,  1522),
    ("S8-antrean",    1522,  1789),
    ("S9-angka-dunia", 1789,  2079),
    ("S10-200-juta-jam", 2079,  2340),
    ("S11-36-persen", 2340,  2590),
    ("S12-hari-panjang", 2590,  2819),
    ("S13-pulang-keran", 2819,  3055),
    ("S14-syukur",    3055,  3236),
]

# --- measured timing (prep_voice.py, 30 fps) --- appended after prep
# MEASURED 2026-12-05: TTS ran slower than the 150 wpm estimate
# (actual ~134 wpm). TOTAL AKTUAL = 3236 frames (107.87 s),
# BUKAN estimasi 2892 frame / 96.4 s — komposisi WAJIB memakai angka
# aktual ini. Estimated LINE_DURATIONS kept below for reference only.
LINE_DURATIONS = [3.43, 7.61, 7.36, 7.41, 7.6, 7.48, 7.39, 8.56, 9.33, 8.35, 7.98, 7.28, 7.52, 5.64]  # seconds (measured)
TOTAL = 3236  # frames, incl. 0.4 s tail (107.87 s)
LINE_FRAMES = [0, 113, 352, 583, 816, 1054, 1289, 1522, 1789, 2079, 2340, 2590, 2819, 3055]
