# "Bagaimana Jika Sabun Tidak Pernah Ditemukan?" — What If Sejarah,
# RHYTHMop Shorts 9:16. Method v3 + v6/v7/v8/v9/v10, 14 lines, 223
# words, target 90-120 s.
# Voice: the LOCKED signature "Narator Dalam" (deaji 2026-12-02):
# avocado_v2:MAI_03 at --speed 93 + V2 processing chain in
# prep_voice.py (rubberband pitch 0.92, bass +4, treble -1,
# compressor, limiter, loudnorm -16 LUFS per act). Do not vary.
# Facts per brief: Babilonia ~2800 SM lemak+abu kayu (sabun untuk wol,
# bukan mandi); Mesir ~1550 SM papirus Ebers lemak+trona; Romawi
# minyak+strigil, sabun "penemuan orang Galia"; Arab abad ke-7 sabun
# wangi pertama; 1791 Leblanc alkali murah dari garam; 1823 Chevreul
# saponifikasi; Mei 1847 Semmelweis Wina 18,27% -> 1,27%; CDC: cuci
# tangan pakai sabun mencegah ~30% diare & ~20% infeksi pernapasan;
# molekul amfifilik (ujung air + ujung minyak). No facts added beyond
# the brief. Ivory 1879 TIDAK dipakai di narasi (keputusan SCRIPT.md).
#
# REVISI 2026-12-06 (pasca-ukur v1): TTS v1 (257 kata) terukur 136,68 dtk
# — MELEBIHI braket 90-120 dtk (laju aktual ~1,95 kata/dtk, lebih lambat
# dari estimasi Kopi 2,3 kata/dtk karena nama/angka panjang). Naskah
# dipangkas ke 223 kata (potong frasa, BUKAN fakta; "yang air saja tidak
# bisa" pindah ke chip visual S11) + GAP 0,35 -> 0,30 dtk. Estimasi baru
# ~119 dtk. Bila hasil ukur v2 masih >120 dtk, pangkas lagi dari ekor
# frasa — JANGAN atempo, JANGAN ubah speed/voice.

ACT_A_LINES = [  # lines 1-7
    [('narr', "Bagaimana jika sabun tidak pernah ditemukan?")],
    [('narr', "Bayangkan dunia tanpa busa, tangan tetap berminyak "
              "meski sudah dibilas air.")],
    [('narr', "2800 sebelum Masehi, di Babilonia, lemak hewan direbus "
              "dengan abu kayu, jadilah bahan mirip sabun pertama.")],
    [('narr', "Tapi sabun awal itu bukan untuk mandi, melainkan untuk "
              "mencuci wol, badan dibersihkan dengan minyak dan alat "
              "pengerik.")],
    [('narr', "Di Mesir kuno, sekitar 1550 sebelum Masehi, lemak dan "
              "trona mengobati kulit, tertulis di papirus Ebers.")],
    [('narr', "Orang Romawi membersihkan badan dengan minyak, lalu "
              "mengikisnya dengan alat pengerik, dan menyebut sabun itu "
              "penemuan orang Galia.")],
    [('narr', "Abad ke-7, pembuat sabun Arab mencampur minyak nabati "
              "dengan minyak wangi, lahirlah sabun wangi pertama di "
              "dunia.")],
]

ACT_B_LINES = [  # lines 8-14
    [('narr', "Tahun 1791, Nicolas Leblanc membuat alkali murah dari "
              "garam, sabun pun jadi murah, bisa diproduksi massal.")],
    [('narr', "Tahun 1823, Michel Chevreul menjelaskan kimia "
              "saponifikasi, lemak bertemu alkali, dan berubah menjadi "
              "sabun.")],
    [('narr', "Mei 1847, di Wina, dokter Ignaz Semmelweis mewajibkan "
              "cuci tangan dengan larutan klorin, angka kematian ibu "
              "melahirkan turun dari 18,27 persen menjadi 1,27 persen.")],
    [('narr', "Molekul sabun punya dua ujung, satu menarik air, satu "
              "menarik minyak, kotoran dan kuman pun terangkat.")],
    [('narr', "Tanpa sabun, kuman menempel di tangan, penyakit menular "
              "lebih mudah, kota padat berubah jadi sarang wabah.")],
    [('narr', "Hari ini, menurut CDC, cuci tangan pakai sabun mencegah "
              "sekitar 30 persen penyakit diare dan 20 persen infeksi "
              "pernapasan.")],
    [('narr', "Satu batang sabun kecil mengubah sejarah kesehatan, tim "
              "sabun batang, atau tim sabun cair yang praktis?")],
]

ALL_LINES = ACT_A_LINES + ACT_B_LINES
def act_text(lines):
    """Narration text for one act: narr chunks joined in order."""
    return ' '.join(val for ln in lines for kind, val in ln if kind == 'narr')


def full_line_text(line):
    return ' '.join(val for kind, val in line if kind == 'narr')


# --- shot boundaries (30 fps), one shot per line (SCRIPT.md) ---
# (name, start_frame, end_frame_exclusive) — ESTIMASI pra-TTS v2,
# diganti hasil ukur prep_voice.py.
SHOTS = [
    ("S1-hook",     0,    72),
    ("S2-tanpa-sabun",    72,   240),
    ("S3-babilonia",   240,   495),
    ("S4-wol",   495,   750),
    ("S5-mesir",   750,   980),
    ("S6-romawi",   980,  1227),
    ("S7-arab",  1227,  1455),
    ("S8-leblanc",  1455,  1683),
    ("S9-chevreul",  1683,  1870),
    ("S10-semmelweis",  1870,  2164),
    ("S11-molekul",  2164,  2434),
    ("S12-kota",  2434,  2645),
    ("S13-cdc",  2645,  2897),
    ("S14-penutup",  2897,  3570),
]

# --- measured timing (prep_voice.py, 30 fps) --- MEASURED v2 2026-12-06:
# TTS v1 (257 kata) = 136,68 dtk (kelebihan); v2 (223 kata, GAP 0,30) = 119.86 dtk, TOTAL 3596 frame — DALAM braket 90-120 dtk.
LINE_DURATIONS = [2.93, 4.77, 8.44, 8.44, 6.74, 10.32, 8.16, 9.02, 9.18, 13.08, 7.61, 9.86, 9.61, 7.81]  # seconds (MEASURED v2 2026-12-06)
TOTAL = 3596  # frames, incl. 0.4 s tail (119.86 s) — MEASURED v2 2026-12-06
LINE_FRAMES = [0, 97, 249, 511, 773, 985, 1303, 1557, 1837, 2121, 2522, 2760, 3064, 3362]  # MEASURED v2 2026-12-06
