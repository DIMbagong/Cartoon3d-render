# Burned-in Indonesian subtitles for "Bagaimana Jika Sabun Tidak
# Pernah Ditemukan?": WORD-BY-WORD karaoke — cues are timed from the
# measured word grid (audio/words.json, built by prep_voice.py from
# the measured line spans); each event shows a clause chunk (<=7
# words) with the word being spoken highlighted YELLOW (dark pill
# highlight per Method v8/v9), the rest bold white with a thick black
# outline. PlayRes 720x1280, MarginV 340 (karaoke safe zone for
# TikTok/Shorts UI), Baloo 2. Also writes the 1080 burn scale
# (PlayRes 1080x1920, fontsize 60, MarginV 510).
import json, re
st = json.load(open('audio/starts.json'))
words = json.load(open('audio/words.json'))
assert len(words) == 14
def ts(x):
    h = int(x // 3600); mnt = int((x % 3600) // 60); s = x % 60
    return f"{h}:{mnt:02d}:{s:05.2f}"
def chunks_of(line_words):
    """Group a line's word dicts into <=7-word clause chunks."""
    chunks, cur = [], []
    for w in line_words:
        cur.append(w)
        if len(cur) >= 7 or (len(cur) >= 3 and re.search(r'[,.—:;?!»]$', w['w'])):
            chunks.append(cur); cur = []
    if cur:
        if chunks and len(cur) <= 2:
            chunks[-1] += cur
        else:
            chunks.append(cur)
    return chunks
YEL = r'{\c&H0000FFFF&}'
WHT = r'{\c&H00FFFFFF&}'
ev = []
for lw in words:
    for chunk in chunks_of(lw['words']):
        plain = [w['w'] for w in chunk]
        for i, w in enumerate(chunk):
            disp = plain.copy()
            disp[i] = f"{YEL}{plain[i]}{WHT}"
            a = w['start']
            b = max(w['end'], a + 0.08)
            ev.append((a, b, ' '.join(disp)))
def hdr(resx, resy, fontsize, marginv):
    return f"""[Script Info]
ScriptType: v4.00+
PlayResX: {resx}
PlayResY: {resy}
WrapStyle: 0

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,Baloo 2,{fontsize},&H00FFFFFF,&H000000FF,&H00101820,&H64000000,-1,0,0,0,100,100,0,0,1,3,1,2,60,60,{marginv},1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
for path, hx, hy, fs, mv in (
        ('sabun-subtitles.ass', 720, 1280, 40, 340),
        ('sabun-subtitles-1080.ass', 1080, 1920, 60, 510),
        ('/home/hatch/workspace/cartoon3d-gh/sabun-subtitles.ass', 720, 1280, 40, 340)):
    with open(path, 'w') as fh:
        fh.write(hdr(hx, hy, fs, mv))
        for a, b, c in ev:
            fh.write(f"Dialogue: 0,{ts(a)},{ts(b)},Sub,,0,0,0,,{c}\n")
    print(f"{len(ev)} word cues -> {path}")
print(len(ev), 'word cues written')
