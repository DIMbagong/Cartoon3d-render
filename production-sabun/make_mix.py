# Mix for "Bagaimana Jika Sabun Tidak Pernah Ditemukan?" — Method v4
# audio conventions. CONSISTENCY RULES (deaji 2026-11-30): narration
# was generated as TWO big TTS calls at --speed 93 and processed with
# the LOCKED V2 chain in prep_voice.py (pitch/EQ/compressor/limiter/
# loudnorm -16 LUFS, acts gain-matched). The V2 chain already contains
# the voice compression, so NO extra compressor is applied here.
# PERMANENT FIX (Moon v1 bug): TTS audio is 24 kHz — the voice is
# loaded via ffmpeg resampled to the 44.1 kHz mix grid, never raw.
#
# SOUND DESIGN (all music + SFX synthesised locally, original audio),
# bright cheerful morning mood per the brief (sabun = pagi yang bersih,
# NOT senja):
#  - music bed: bright C-major pad (C - Am - F - G) with slow tremolo +
#    sub root, sparse bright plucks, DUCKED ~7 dB under narration (gain
#    envelope from the measured line windows, ~100 ms attack /
#    ~400 ms release) with a 2-4 kHz cut so the voice stays clear
#  - faint room tone, unducked ambience
#  - bubble blips on L3 at "merebus" (Babilonia cauldron)
#  - water splash on L4 at "mencuci" (washing wool) and L10 at "cuci"
#    (Semmelweis handwashing)
#  - strigil scrape on L6 at "mengikisnya" (Roman scraping)
#  - bottle clink on L7 at "wangi" (Arab perfume soap) and glass clink
#    on L8 at "alkali" (Leblanc lab)
#  - low drum on L12 at "wabah" (plague cities)
#  - bright pop on L13 at "30" (CDC numbers)
#  - master: -14 LUFS integrated, true peak <= -1 dBTP
import json, re, subprocess, os
import numpy as np
from scipy.signal import butter, sosfilt
SR = 44100
st = json.load(open('audio/starts.json'))
STARTS, DURS = st['starts'], st['durs']
DUR = st['total'] + 0.4
N = int(DUR * SR)
t = np.arange(N) / SR
rng = np.random.default_rng(13)

mix = np.zeros(N)
def add(sig, at, gain=1.0, into=None):
    buf = mix if into is None else into
    i = int(at * SR); j = min(len(buf), i + len(sig))
    if j > i: buf[i:j] += sig[:j - i] * gain

# --- faint room tone (unducked ambience) ---
noise = rng.standard_normal(N)
lp = np.convolve(noise, np.ones(3200) / 3200, mode='same')
mix += lp * 0.004

# --- music stem: bright C-major pad (C - Am - F - G) + sparse plucks ---
music = np.zeros(N)
CH = [[130.81, 196.00, 261.63],   # C  (C3 G3 C4)
      [110.00, 164.81, 261.63],   # Am (A2 E3 C4)
      [87.31, 130.81, 261.63],    # F  (F2 C3 C4)
      [98.00, 146.83, 246.94]]    # G  (G2 D3 B3)
SUB = [65.41, 55.00, 43.65, 49.00]
pad = np.zeros(N)
for ci, chord in enumerate(CH):
    a, b = ci * DUR / 4, (ci + 1) * DUR / 4
    ia, ib = int(a * SR), int(b * SR)
    seg = np.zeros(ib - ia)
    tt = t[ia:ib]
    for fq in chord:
        seg += np.sin(2 * np.pi * fq * tt) + 0.30 * np.sin(2 * np.pi * fq * 2 * tt + 0.3)
        seg += 0.4 * np.sin(2 * np.pi * fq * 1.003 * tt)  # slow chorus detune
    seg += 0.8 * np.sin(2 * np.pi * SUB[ci] * tt)
    trem = 1.0 + 0.22 * np.sin(2 * np.pi * 0.13 * tt + ci * 1.7)  # slow tremolo
    env_c = np.minimum(1, np.minimum((tt - a) / 4, (b - tt) / 4))
    pad[ia:ib] += seg * env_c * trem
music += pad * 0.014
def pluck(freq, at, vol=0.028):
    n = int(1.2 * SR); tt = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * freq * tt) + 0.4 * np.sin(2 * np.pi * freq * 2 * tt)
           + 0.15 * np.sin(2 * np.pi * freq * 3.01 * tt)) * np.exp(-tt * 4.5) * vol
    add(sig, at, into=music)
# bright morning plucks: C5 E5 G5 A5 pattern, spread across the video
for fq, at in [(523.25, 3.0), (659.25, 12.5), (783.99, 22.0),
               (880.00, 33.0), (659.25, 44.5), (783.99, 55.0),
               (523.25, 66.5), (659.25, 78.0), (880.00, 88.0),
               (659.25, 98.0), (783.99, 108.0)]:
    pluck(fq, at)

# --- 2-4 kHz cut on the music bed (voice clarity) ---
import wave as _wave
sf16 = (np.clip(music, -1, 1) * 32767).astype(np.int16)
with _wave.open('audio/music_raw.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(sf16.tobytes())
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/music_raw.wav',
                '-af', 'equalizer=f=3000:width_type=o:width=1:g=-7',
                '-ar', str(SR), 'audio/music_eq.wav'], check=True)
# Music stem level: measure the EQ'd stem and lift it to the Method v3
# bed target of -19 LUFS (ducked -7 dB under narration in the mix).
def _measure(path):
    r = subprocess.run(['ffmpeg', '-i', path, '-af', 'loudnorm=print_format=json',
                        '-f', 'null', '-'], capture_output=True, text=True)
    return json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1])
_m = _measure('audio/music_eq.wav')
_gain = -19.0 - float(_m['input_i'])
print(f"music stem I={_m['input_i']} LUFS -> gain {_gain:+.2f} dB to -19 LUFS")
subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', 'audio/music_eq.wav',
                '-af', f'volume={_gain:.2f}dB', 'audio/music_eq2.wav'], check=True)
os.replace('audio/music_eq2.wav', 'audio/music_eq.wav')
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'audio/music_eq.wav', '-ac', '1', '-ar', str(SR),
                      '-f', 'f32le', '-'], capture_output=True, check=True).stdout
music = np.frombuffer(raw, dtype=np.float32)
if len(music) < N:
    music = np.pad(music, (0, N - len(music)))
music = music[:N]

# --- ducking envelope: -7 dB inside narration windows ---
DUCK = 10 ** (-7 / 20)
env = np.ones(N)
for s, d in zip(STARTS, DURS):
    e = s + d
    a0, a1 = max(0.0, s - 0.10), s          # 100 ms attack ramp
    b0, b1 = e, min(DUR, e + 0.40)          # 400 ms release ramp
    ia0, ia1, ib0, ib1 = int(a0 * SR), int(a1 * SR), int(b0 * SR), int(b1 * SR)
    prof = np.ones(ib1 - ia0)
    prof[:ia1 - ia0] = np.linspace(1.0, DUCK, ia1 - ia0)
    prof[ia1 - ia0:ib0 - ia0] = DUCK
    prof[ib0 - ia0:] = np.linspace(DUCK, 1.0, ib1 - ib0)
    env[ia0:ib1] = np.minimum(env[ia0:ib1], prof)
env = np.convolve(env, np.ones(88) / 88, mode='same')  # 2 ms de-zipper
mix += music * env

# --- SFX (brief sound design) ---
words = json.load(open('audio/words.json'))
def word_start(line_no, token):
    lw = words[line_no - 1]['words']
    for w in lw:
        tok = re.sub(r'[^0-9A-Za-zÀ-ÿ]', '', w['w']).lower()
        if tok == token.lower():
            return w['start']
    return None

cue_log = []
def log_cue(kind, at, note=''):
    cue_log.append((kind, at, note))
    print(f"  cue {kind} @ {at:.2f}s (frame {int(at * 30 + 0.5)}) {note}")

def cup_clink(at, freq=2093.0, dur=0.5, peak=0.06):
    """Cup/bottle clink: bright ceramic/glass ping, fast decay."""
    n = int(dur * SR); tt = np.arange(n) / SR
    sig = (np.sin(2 * np.pi * freq * tt)
           + 0.3 * np.sin(2 * np.pi * freq * 2.71 * tt)
           + 0.12 * np.sin(2 * np.pi * freq * 4.4 * tt)) * np.exp(-tt * 9.0) * peak
    add(sig, at)

def bubble(at, peak=0.07):
    """Cauldron bubbles: 3 short ascending sine blips."""
    for i, fq in enumerate((420.0, 620.0, 880.0)):
        n = int(0.14 * SR); tt = np.arange(n) / SR
        sig = np.sin(2 * np.pi * fq * tt) * np.sin(np.pi * tt / 0.14) * peak
        add(sig, at + i * 0.16)

def splash(at, dur=0.45, peak=0.10):
    """Water splash: bandpassed noise burst with fast attack."""
    n = int(dur * SR); tt = np.arange(n) / SR
    sos = butter(2, [900, 4500], btype='bandpass', fs=SR, output='sos')
    nz = sosfilt(sos, rng.standard_normal(n)) * np.exp(-tt * 7.0)
    nz *= peak / (np.max(np.abs(nz)) + 1e-9)
    add(nz, at)

def scrape(at, dur=0.5, peak=0.08):
    """Strigil scrape: bandpass noise sweeping down."""
    n = int(dur * SR); tt = np.arange(n) / SR
    sos = butter(2, [1200, 3800], btype='bandpass', fs=SR, output='sos')
    nz = sosfilt(sos, rng.standard_normal(n))
    env = np.sin(np.pi * tt / dur) ** 0.7
    nz *= env * peak / (np.max(np.abs(nz)) + 1e-9)
    add(nz, at)

def low_drum(at, peak=0.16):
    """Low drum: sine drop 120 -> 50 Hz, the plague warning."""
    n = int(0.5 * SR); tt = np.arange(n) / SR
    f = 120 - 70 * (tt / 0.5)
    ph = 2 * np.pi * np.cumsum(f) / SR
    add(np.sin(ph) * np.exp(-tt * 8.0) * peak, at)

def pop(at, freq=1568.0, peak=0.08):
    """Bright pop: short sine burst for the CDC numbers."""
    n = int(0.12 * SR); tt = np.arange(n) / SR
    sig = np.sin(2 * np.pi * freq * tt) * np.exp(-tt * 30.0) * peak
    add(sig, at)

# L3: bubbles at "merebus" (Babilonia cauldron)
hit = word_start(3, 'merebus')
if hit is None:
    hit = STARTS[2] + DURS[2] * 0.6
bubble(hit)
log_cue('bubble', hit, "L3 at 'merebus' (3 blips)")
# L4: splash at "mencuci" (washing wool)
hit = word_start(4, 'mencuci')
if hit is None:
    hit = STARTS[3] + DURS[3] * 0.5
splash(hit)
log_cue('splash', hit, "L4 at 'mencuci'")
# L6: strigil scrape at "mengikisnya" (Roman scraping)
hit = word_start(6, 'mengikisnya')
if hit is None:
    hit = STARTS[5] + DURS[5] * 0.5
scrape(hit)
log_cue('scrape', hit, "L6 at 'mengikisnya'")
# L7: bottle clink at "wangi" (Arab perfume soap)
hit = word_start(7, 'wangi')
if hit is None:
    hit = STARTS[6] + DURS[6] * 0.5
cup_clink(hit, freq=2637.0)
log_cue('bottle-clink', hit, "L7 at 'wangi'")
# L8: glass clink at "alkali" (Leblanc lab)
hit = word_start(8, 'alkali')
if hit is None:
    hit = STARTS[7] + DURS[7] * 0.5
cup_clink(hit, freq=3136.0)
log_cue('glass-clink', hit, "L8 at 'alkali'")
# L10: splash at "cuci" (Semmelweis handwashing)
hit = word_start(10, 'cuci')
if hit is None:
    hit = STARTS[9] + DURS[9] * 0.4
splash(hit, dur=0.6)
log_cue('splash', hit, "L10 at 'cuci'")
# L12: low drum at "wabah" (plague cities)
hit = word_start(12, 'wabah')
if hit is None:
    hit = STARTS[11] + DURS[11] * 0.6
low_drum(hit)
log_cue('low-drum', hit, "L12 at 'wabah'")
# L13: bright pop at "30" (CDC numbers)
hit = word_start(13, '30')
if hit is None:
    hit = STARTS[12] + DURS[12] * 0.4
pop(hit)
log_cue('pop', hit, "L13 at '30'")
print(f"SFX cues placed: {len(cue_log)}")

# --- voice on top, RESAMPLED to the mix rate (do not skip) ---
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'audio/voice.wav', '-ac', '1', '-ar', str(SR),
                      '-f', 'f32le', '-'], capture_output=True, check=True).stdout
v = np.frombuffer(raw, dtype=np.float32)
mix[:len(v)] += v
peak = np.max(np.abs(mix)) + 1e-9
mix *= min(1.0, 0.89 / peak)
import wave
sf = (np.clip(mix, -1, 1) * 32767).astype(np.int16)
with wave.open('audio/mix_raw.wav', 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(sf.tobytes())

# --- mastering: hit -14 LUFS integrated, TP <= -1 dBTP ---
# The limiter runs at 4x oversampling so it caps TRUE peaks, not just
# sample peaks (a 44.1k alimiter lets intersample peaks ~0.7 dB over).
# Iterate gain+limit: each pass shaves peaks, buying headroom for the
# next gain step; converges to -14.0 / -1.0 in ~4 passes.
def measure(path):
    r = subprocess.run(['ffmpeg', '-i', path, '-af', 'loudnorm=print_format=json', '-f', 'null', '-'],
                       capture_output=True, text=True)
    return json.loads(r.stderr[r.stderr.rfind('{'):r.stderr.rfind('}') + 1])
def master_pass(src, dst, gain_db):
    subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', src,
                    '-af', f'aresample=176400,volume={gain_db:.2f}dB,'
                           f'alimiter=limit=0.88:level=false,aresample={SR}',
                    '-ar', str(SR), dst], check=True)
cur = 'audio/mix_raw.wav'
m1 = measure(cur)
print(f"raw I={m1['input_i']} LUFS TP={m1['input_tp']}")
for it in range(5):
    I, TP = float(m1['input_i']), float(m1['input_tp'])
    g = -14.0 - I
    if abs(g) < 0.08 and TP <= -1.0:
        break
    master_pass(cur, 'audio/mix_tmp.wav', g)
    os.replace('audio/mix_tmp.wav', 'audio/mix.wav')
    cur = 'audio/mix.wav'
    m1 = measure(cur)
    print(f"pass{it + 1}: gain {g:+.2f} dB -> I={m1['input_i']} LUFS TP={m1['input_tp']}")
if cur != 'audio/mix.wav':
    subprocess.run(['cp', cur, 'audio/mix.wav'], check=True)
    m1 = measure('audio/mix.wav')
print(f"FINAL I={m1['input_i']} LUFS TP={m1['input_tp']} LRA={m1['input_lra']}")

# --- verification: narration RMS in every line window of the final mix ---
raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', 'audio/mix.wav', '-ac', '1', '-ar', str(SR),
                      '-f', 'f32le', '-'], capture_output=True, check=True).stdout
fin = np.frombuffer(raw, dtype=np.float32)
rms = []
for i, (s, d) in enumerate(zip(STARTS, DURS)):
    seg = fin[int(s * SR):int((s + d) * SR)]
    r = float(np.sqrt(np.mean(seg ** 2)))
    rms.append(r)
    print(f"  L{i + 1:02d} window RMS = {r:.3f}")
assert all(r > 0.1 for r in rms), "narration missing in some line window!"
print(f"RMS min={min(rms):.3f} max={max(rms):.3f} — all {len(rms)} windows > 0.1 OK")
json.dump(cue_log, open('audio/sfx_cues.json', 'w'), indent=1)
