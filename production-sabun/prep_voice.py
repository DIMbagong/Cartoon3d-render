# Voice prep for the 'Bagaimana Jika Sabun Tidak Pernah Ditemukan?' — CONSISTENCY RULES (deaji
# 2026-11-30, proven in production-jam / production-mindread /
# production-glass / production-zero): narration = TWO big TTS calls
# (act A = lines 1-7, act B = lines 8-14), lines assembled back-to-back
# with 0.35 s gaps.
#
# SIGNATURE VOICE "Narator Dalam" (LOCKED, deaji 2026-12-02): the acts
# were generated at --speed 93 (gen_voice.py); here EACH act stem is
# processed with the V2 chain, exactly and in this order:
#   rubberband=pitch=0.92, bass=g=4, treble=g=-1,
#   acompressor=threshold=0.45:ratio=4:attack=20:release=250,
#   alimiter=limit=0.9, loudnorm=I=-16:TP=-1.5:LRA=7
# then the two processed acts are gain-matched to the same loudness.
# rubberband pitch mode preserves tempo — durations are verified
# before/after (must differ by < 0.1 s).
#
# Sentence boundaries in each processed act are found with
# silencedetect (d=0.12 — this voice renders sentence pauses of only
# ~0.18-0.24 s) + a DP assignment matcher with char-proportional
# fallback, then writes audio/voice.wav + audio/starts.json +
# audio/words.json.
import json, re, subprocess
import numpy as np
from script_data import ACT_A_LINES, ACT_B_LINES, ALL_LINES

SR = 44100
GAP = 0.30     # gap between lines (v2: 0.35 -> 0.30, bantu kejar braket 120 dtk)

V2_CHAIN = ('rubberband=pitch=0.92,bass=g=4,treble=g=-1,'
            'acompressor=threshold=0.45:ratio=4:attack=20:release=250,'
            'alimiter=limit=0.9,loudnorm=I=-16:TP=-1.5:LRA=7')

def strip_id3(src, dst):
    data = open(src, 'rb').read()
    if data[:3] == b'ID3':
        size = 0
        for b in data[6:10]:
            size = (size << 7) | (b & 0x7F)
        off = 10 + size + (10 if data[5] & 0x10 else 0)
        data = data[off:]
        print(f"{src}: stripped {off} ID3 bytes")
    assert data[:4] == b'RIFF', f"{src}: no RIFF after strip"
    open(dst, 'wb').write(data)

def probe_dur(path):
    r = subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                        '-of', 'default=noprint_wrappers=1:nokey=1', path],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())

def apply_v2(src, dst):
    """V2 signature chain on one act stem -> dst (44.1 kHz mono)."""
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src,
                    '-af', V2_CHAIN, '-ac', '1', '-ar', str(SR), dst],
                   check=True)
    print(f"{src} -> {dst}: V2 chain applied")

def silences(path):
    r = subprocess.run(['ffmpeg', '-i', path, '-af', 'silencedetect=noise=-35dB:d=0.12',
                        '-f', 'null', '-'], capture_output=True, text=True)
    ev = re.findall(r'silence_(start|end): ([\d.]+)', r.stderr)
    out, cur = [], None
    for kind, val in ev:
        if kind == 'start':
            cur = float(val)
        elif cur is not None:
            out.append((cur, float(val))); cur = None
    if cur is not None:
        out.append((cur, probe_dur(path)))
    return out

def sentences_of(text):
    return [s for s in re.split(r'(?<=[.?!])\s+', text.strip()) if s]

def act_sentence_spans(path, lines):
    """Sentence spans (start, end) in trimmed coords for one narration act."""
    sents = [s for ln in lines for kind, val in ln if kind == 'narr'
             for s in sentences_of(val)]
    dur = probe_dur(path)
    sil = silences(path)
    head = sil[0][1] if sil and sil[0][0] < 0.05 else 0.0
    tail = sil[-1][0] if sil and dur - sil[-1][0] < 1.2 and sil[-1][1] >= dur - 0.05 else dur
    inner = [(a - head, b - head) for a, b in sil if a >= head and b <= tail + 0.01 and b - head > 0]
    speech_dur = tail - head
    total_ch = sum(len(s) for s in sents)
    bounds, cum = [], 0
    for s in sents[:-1]:
        cum += len(s)
        bounds.append(speech_dur * cum / total_ch)
    pauses = list(inner)
    # DP assignment (mindread pattern): each boundary either takes the next
    # unused pause or falls back to its char-proportional estimate; monotone
    # by construction, spans can never go negative.
    cps_ref = total_ch / speech_dur
    dp = {-1: (0.0, 0.0, ())}
    for i, est in enumerate(bounds):
        exp_i = len(sents[i]) / cps_ref
        ndp = {}
        for last, (cost, pos, ch) in dp.items():
            for take in range(last + 1, len(pauses) + 1):
                if take == len(pauses):
                    end_a, end_b, key = est, est, last
                else:
                    end_a, end_b, key = pauses[take][0], pauses[take][1], take
                dur_i = end_a - pos
                if dur_i < 0.08:
                    continue
                c = ((dur_i - exp_i) / max(exp_i, 0.4)) ** 2
                if take == len(pauses):
                    c += 0.25
                rate = len(sents[i]) / dur_i
                if not (7.5 <= rate <= 26.0):
                    c += 8.0 * min(abs(rate - 16.75) / 16.75, 3.0)
                nc = cost + c
                if key not in ndp or nc < ndp[key][0]:
                    ndp[key] = (nc, end_b, ch + (take if take < len(pauses) else None,))
        dp = ndp
    best = None
    for last, (cost, pos, ch) in dp.items():
        dur_f = speech_dur - pos
        if dur_f < 0.08:
            continue
        exp_f = len(sents[-1]) / cps_ref
        c = cost + ((dur_f - exp_f) / max(exp_f, 0.4)) ** 2
        rate = len(sents[-1]) / dur_f
        if not (7.5 <= rate <= 26.0):
            c += 8.0 * min(abs(rate - 16.75) / 16.75, 3.0)
        if best is None or c < best[0]:
            best = (c, ch)
    assign = list(best[1])
    def build_spans(assign):
        spans, cur = [], 0.0
        for i, est in enumerate(bounds):
            if assign[i] is not None:
                a, b = pauses[assign[i]]
                spans.append((cur, a)); cur = b
            else:
                spans.append((cur, est)); cur = est
        spans.append((cur, speech_dur))
        return spans
    spans = build_spans(assign)
    matched = sum(1 for a in assign if a is not None)
    print(f"{path}: dur={dur:.2f} head_trim={head:.2f} speech={speech_dur:.2f} "
          f"pauses={len(inner)} sentence_bounds={len(bounds)} matched={matched}")
    for i, ((a, b), s) in enumerate(zip(spans, sents)):
        cps = len(s) / max(b - a, 1e-6)
        flag = '  <-- CHECK' if not (7.0 <= cps <= 24.0) else ''
        print(f"  s{i + 1:02d} [{a:6.2f}-{b:6.2f}] {cps:5.1f} ch/s  {s[:52]}{flag}")
    assert len(spans) == len(sents)
    return spans, head

def measure_i(path):
    r = subprocess.run(['ffmpeg', '-i', path, '-af', 'loudnorm=print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    return float(json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1])['input_i'])

def load_span(path, start, end, gain_db):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{start:.3f}', '-i', path,
                          '-t', f'{end - start:.3f}', '-af', f'volume={gain_db:.2f}dB',
                          '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32)

def main():
    strip_id3('audio/act-a-raw.wav', 'audio/act-a.wav')
    strip_id3('audio/act-b-raw.wav', 'audio/act-b.wav')
    # --- V2 signature chain per act + duration preservation check ---
    durs = {}
    for name in ('a', 'b'):
        d0 = probe_dur(f'audio/act-{name}.wav')
        apply_v2(f'audio/act-{name}.wav', f'audio/act-{name}-v2.wav')
        d1 = probe_dur(f'audio/act-{name}-v2.wav')
        durs[name] = (d0, d1)
        print(f"act-{name}: dur before={d0:.3f}s after={d1:.3f}s diff={abs(d1 - d0):.3f}s")
        assert abs(d1 - d0) < 0.1, f"act-{name}: V2 chain changed duration by {abs(d1 - d0):.3f}s!"
    # --- gain-match the two processed acts to the same loudness ---
    iA = measure_i('audio/act-a-v2.wav')
    iB = measure_i('audio/act-b-v2.wav')
    target = min(iA, iB)
    gains = {'actA': (iA, target - iA), 'actB': (iB, target - iB)}
    print(f"actA post-V2 I={iA:.2f} LUFS, actB post-V2 I={iB:.2f} LUFS "
          f"-> match target {target:.2f} LUFS (trims {gains['actA'][1]:+.2f} / {gains['actB'][1]:+.2f} dB)")
    spansA, headA = act_sentence_spans('audio/act-a-v2.wav', ACT_A_LINES)
    spansB, headB = act_sentence_spans('audio/act-b-v2.wav', ACT_B_LINES)
    def chunk_spans(spans, lines):
        out, k = [], 0
        for ln in lines:
            n = sum(len(sentences_of(val)) for kind, val in ln if kind == 'narr')
            out.append((spans[k][0], spans[k + n - 1][1]))
            k += n
        assert k == len(spans)
        return out
    chunksA = chunk_spans(spansA, ACT_A_LINES)
    chunksB = chunk_spans(spansB, ACT_B_LINES)
    pieces = {}
    for act, chunks, path, head, gname in [
            ('A', chunksA, 'audio/act-a-v2.wav', headA, 'actA'),
            ('B', chunksB, 'audio/act-b-v2.wav', headB, 'actB')]:
        for li, (s, e) in enumerate(chunks):
            pieces[(act, li)] = load_span(path, head + s, head + e, gains[gname][1])
    track = []
    starts, durs_l = [], []
    words_out = []
    pos = 0.0
    def push(arr):
        nonlocal pos
        track.append(arr)
        pos += len(arr) / SR
    def push_sil(d):
        nonlocal pos
        track.append(np.zeros(int(d * SR), dtype=np.float32))
        pos += d
    for li, ln in enumerate(ALL_LINES):
        act = 'A' if li < len(ACT_A_LINES) else 'B'
        lai = li if act == 'A' else li - len(ACT_A_LINES)
        line_start = pos
        arr = pieces[(act, lai)]
        push(arr)
        part_dur = len(arr) / SR
        text = ' '.join(val for kind, val in ln if kind == 'narr')
        ws = text.split()
        tot = sum(len(w) for w in ws)
        line_words, cur = [], line_start
        for w in ws:
            d = part_dur * len(w) / tot
            line_words.append({'w': w, 'start': round(cur, 3), 'end': round(cur + d, 3)})
            cur += d
        starts.append(round(line_start, 2))
        durs_l.append(round(pos - line_start, 2))
        words_out.append({'line': li + 1, 'start': starts[-1], 'dur': durs_l[-1], 'words': line_words})
        if li < len(ALL_LINES) - 1:
            push_sil(GAP)
    total = round(pos, 2)
    voice = np.concatenate(track)
    import wave
    sf = (np.clip(voice, -1, 1) * 32767).astype(np.int16)
    with wave.open('audio/voice.wav', 'wb') as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(sf.tobytes())
    json.dump({'starts': starts, 'durs': durs_l, 'total': total, 'gap': GAP,
               'quote_starts': []},
              open('audio/starts.json', 'w'), indent=1)
    json.dump(words_out, open('audio/words.json', 'w'), indent=1, ensure_ascii=False)
    print('starts:', starts)
    print('durs:', durs_l)
    print(f"total={total:.2f}s | actA I={iA:.2f} trim={gains['actA'][1]:+.2f} dB | "
          f"actB I={iB:.2f} trim={gains['actB'][1]:+.2f} dB")

if __name__ == '__main__':
    main()
