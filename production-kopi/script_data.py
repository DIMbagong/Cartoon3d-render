# "Bagaimana Jika Kopi Tidak Pernah Ditemukan?" — What If Sejarah,
# RHYTHMop Shorts 9:16. Method v3 + v6/v7/v8/v9/v10, 14 lines, 251
# words, target 90-120 s.
# Voice: the LOCKED signature "Narator Dalam" (deaji 2026-12-02):
# avocado_v2:MAI_03 at --speed 93 + V2 processing chain in
# prep_voice.py (rubberband pitch 0.92, bass +4, treble -1,
# compressor, limiter, loudnorm -16 LUFS per act). Do not vary.
# Facts per brief: legenda Kaldi ~850 (legenda, bukan catatan resmi);
# Yaman abad ke-15, Sufi begadang berdoa; qahveh khaneh Mekkah abad
# ke-15 / Konstantinopel abad ke-16, "sekolah kebijaksanaan", dilarang
# Mekkah 1511; Venesia -> London, kedai pertama 1652, ratusan kedai
# 1700, Lloyd's of London dari kedai Edward Lloyd; hari ini >2,25
# miliar cangkir/hari, Brasil ~37% produksi dunia, Finlandia ~12 kg/
# orang/tahun, pasar global ~250 miliar dolar (2025). No facts added
# beyond the brief.

ACT_A_LINES = [  # lines 1-7
    [('narr', "Bagaimana jika kopi tidak pernah ditemukan?")],
    [('narr', "Bayangkan dunia bangun tanpa aroma kopi, tanpa warung "
              "kopi, tanpa cangkir pertama di pagi hari.")],
    [('narr', "Sekitar tahun 850, di dataran tinggi Ethiopia, seorang "
              "penggembala muda bernama Kaldi melihat kambingnya "
              "melompat-lompat semalaman setelah makan buah merah "
              "dari semak.")],
    [('narr', "Kaldi mencoba buah itu sendiri, tubuhnya ikut "
              "bersemangat, lalu ia membawa buah aneh itu ke biara "
              "terdekat.")],
    [('narr', "Ini legenda, bukan catatan resmi, tapi dari sinilah "
              "kisah kopi mulai menyebar dari mulut ke mulut.")],
    [('narr', "Abad ke-15, di Yaman, kaum Sufi menyeduh biji sangrai "
              "itu agar bisa begadang berdoa semalam suntuk.")],
    [('narr', "Lalu lahirlah kedai kopi, qahveh khaneh, yang disebut "
              "sekolah kebijaksanaan, tempat orang berilmu ngobrol, "
              "main catur, dan membahas berita.")],
]

ACT_B_LINES = [  # lines 8-14
    [('narr', "Tahun 1511, penguasa Mekkah sempat melarang kedai kopi "
              "itu, karena takut pada perkumpulan bebas yang tak bisa "
              "dikendalikan.")],
    [('narr', "Kopi masuk Eropa lewat jalur dagang Venesia, dan tahun "
              "1652 kedai kopi pertama berdiri di London.")],
    [('narr', "Tahun 1700, London sudah punya ratusan kedai, dan di "
              "kedai Edward Lloyd, pemilik kapal dan penjamin bertemu "
              "hingga lahir Lloyd's of London.")],
    [('narr', "Tanpa kedai kopi, ide-ide besar Pencerahan tak punya "
              "ruang publik untuk diperdebatkan, dan asuransi "
              "pelayaran modern tak lahir seperti yang kita kenal.")],
    [('narr', "Hari ini dunia minum lebih dari 2,25 miliar cangkir "
              "kopi setiap hari, dan Brasil memasok sekitar 37 persen "
              "produksi dunia.")],
    [('narr', "Finlandia meminum paling banyak per orang, sekitar 12 "
              "kilogram setahun, dan pasar kopi global bernilai "
              "sekitar 250 miliar dolar.")],
    [('narr', "Tanpa kopi, dunia bangun lebih lambat dan ide menyebar "
              "lebih pelan, jadi tim kopi pagi yang bikin melek, atau "
              "tim teh yang kalem?")],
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
    ("S1-hook",     0,    86),
    ("S2-tanpa-kopi",    86,   274),
    ("S3-kaldi",   274,   592),
    ("S4-mencoba",   592,   789),
    ("S5-legenda",   789,   975),
    ("S6-sufi",   975,  1174),
    ("S7-kedai",  1174,  1439),
    ("S8-larangan",  1439,  1694),
    ("S9-eropa",  1694,  1943),
    ("S10-lloyds",  1943,  2249),
    ("S11-tanpa-ruang",  2249,  2556),
    ("S12-angka",  2556,  2845),
    ("S13-finlandia",  2845,  3143),
    ("S14-penutup",  3143,  3425),
]

# --- measured timing (prep_voice.py, 30 fps) --- appended after prep
# MEASURED 2026-12-05: TTS ran slower than the 150 wpm estimate
# (actual ~132 wpm). TOTAL AKTUAL = 3425 frames (114.18 s),
# BUKAN estimasi 3024 frame / 100.8 s — komposisi WAJIB memakai angka
# aktual ini. Estimated LINE_DURATIONS kept below for reference only.
LINE_DURATIONS = [2.5, 5.93, 10.26, 6.22, 5.85, 6.28, 8.49, 8.13, 7.96, 9.86, 9.86, 9.29, 9.6, 9.01]  # seconds (measured)
TOTAL = 3425  # frames, incl. 0.4 s tail (114.18 s)
LINE_FRAMES = [0, 86, 274, 592, 789, 975, 1174, 1439, 1694, 1943, 2249, 2556, 2845, 3143]
