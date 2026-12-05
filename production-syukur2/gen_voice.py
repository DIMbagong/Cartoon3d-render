# Generate the two TTS calls for 'Bagaimana Jika Air Bersih Tidak Pernah
# Mengalir dari Keran?' (What If Syukur):
#   narrator act A (lines 1-7) + act B (lines 8-14) — avocado_v2:MAI_03
# SIGNATURE VOICE "Narator Dalam" (LOCKED, deaji 2026-12-02): --speed 93
# at generation; the V2 processing chain lives in prep_voice.py.
# Texts come from script_data.py so prep_voice.py sees identical wording.
# DO NOT use ElevenLabs (quota exhausted until 17 Dec 2026).
import subprocess, sys
from script_data import ACT_A_LINES, ACT_B_LINES, act_text

TTS = '/opt/hatch/bin/tts'

def gen(text, voice, out):
    print(f"--- {out} [{voice}] speed=93 {len(text)} chars")
    r = subprocess.run([TTS, '--text', text, '--voice', voice, '--language', 'id',
                        '--speed', '93',
                        '--format', 'wav', '--output', out],
                       capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-2000:]); print(r.stderr[-2000:])
        sys.exit(f"TTS failed for {out}")
    print(f"    ok -> {out}")

if __name__ == '__main__':
    gen(act_text(ACT_A_LINES), 'avocado_v2:MAI_03', 'audio/act-a-raw.wav')
    gen(act_text(ACT_B_LINES), 'avocado_v2:MAI_03', 'audio/act-b-raw.wav')
