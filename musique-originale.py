"""Ouverture originale de Zétoiles bleues.

Rendu avec FluidSynth et TimGM6mb.sf2 (Tim Brechbill, David Bolton, GPL-2).
La composition et les événements MIDI sont définis ci-dessous.
Exécution : python3 musique-originale.py /chemin/TimGM6mb.sf2
Puis encoder le WAV produit en MP3 avec FFmpeg.
"""
import ctypes as C
import ctypes.util
import sys
import wave
import numpy as np

lib = C.CDLL(ctypes.util.find_library("fluidsynth") or "libfluidsynth.so.3")
ptr, integer, string = C.c_void_p, C.c_int, C.c_char_p
def bind(name, result, *args):
    fn = getattr(lib, name)
    fn.restype, fn.argtypes = result, list(args)
    return fn
settings_new = bind("new_fluid_settings", ptr)
set_num = bind("fluid_settings_setnum", integer, ptr, string, C.c_double)
set_int = bind("fluid_settings_setint", integer, ptr, string, integer)
synth_new = bind("new_fluid_synth", ptr, ptr)
load_font = bind("fluid_synth_sfload", integer, ptr, string, integer)
program = bind("fluid_synth_program_change", integer, ptr, integer, integer)
note_on = bind("fluid_synth_noteon", integer, ptr, integer, integer, integer)
note_off = bind("fluid_synth_noteoff", integer, ptr, integer, integer)
cc = bind("fluid_synth_cc", integer, ptr, integer, integer, integer)
write = bind("fluid_synth_write_float", integer, ptr, integer, ptr, integer, integer, ptr, integer, integer)
rate = 44100
settings = settings_new()
set_num(settings, b"synth.sample-rate", rate)
set_num(settings, b"synth.gain", .62)
set_int(settings, b"synth.reverb.active", 1)
set_int(settings, b"synth.chorus.active", 0)
synth = synth_new(settings)
if load_font(synth, sys.argv[1].encode(), 1) < 0:
    raise SystemExit("Impossible de charger la banque de sons")
for channel, instrument, volume, pan in [
    (0, 48, 96, 53), (1, 45, 80, 77), (2, 60, 106, 63),
    (3, 46, 83, 87), (4, 52, 65, 73), (5, 43, 87, 52),
    (6, 47, 94, 60), (7, 73, 72, 81),
]:
    program(synth, channel, instrument)
    cc(synth, channel, 7, volume)
    cc(synth, channel, 10, pan)

beat = 60 / 84
bar = 4 * beat
chords = [
    (38, [50, 57, 62, 65], [62, 65, 69, 76]),
    (34, [46, 53, 58, 62], [58, 62, 65, 69]),
    (41, [48, 53, 57, 60], [60, 65, 69, 72]),
    (36, [48, 55, 60, 64], [60, 64, 67, 74]),
    (43, [50, 55, 58, 62], [58, 62, 67, 69]),
    (34, [46, 53, 58, 62], [58, 62, 65, 70]),
    (33, [45, 50, 57, 62], [57, 62, 65, 69]),
    (33, [45, 52, 57, 61], [57, 61, 64, 69]),
    (38, [50, 57, 62, 65], [62, 65, 69, 76]),
    (34, [46, 53, 58, 62], [58, 62, 65, 69]),
    (41, [45, 53, 60, 65], [60, 65, 69, 72]),
    (36, [48, 55, 60, 65], [60, 65, 67, 74]),
]
# (position en temps, hauteur MIDI, durée en temps)
melody = [
    [(0, 62, 1.4), (1.5, 69, 1), (2.65, 65, .65), (3.4, 69, .5)],
    [(0, 70, 1.8), (2, 69, .8), (3, 65, .8)],
    [(0, 65, 1.2), (1.35, 69, 1.15), (2.65, 72, 1.15)],
    [(0, 74, 1.5), (1.65, 72, .7), (2.5, 67, 1.35)],
    [(0, 67, 1.4), (1.5, 70, 1), (2.6, 69, 1.2)],
    [(0, 65, 1.5), (1.6, 62, .8), (2.5, 65, 1.3)],
    [(0, 69, 1.6), (1.75, 65, .8), (2.65, 62, 1.1)],
    [(0, 64, 1), (1.15, 61, .8), (2.1, 64, .8), (3, 69, .8)],
    [(0, 74, 1.5), (1.6, 69, .8), (2.5, 65, .7), (3.3, 69, .6)],
    [(0, 70, 1.8), (2, 69, .8), (3, 65, .8)],
    [(0, 65, 1.1), (1.2, 69, 1.1), (2.4, 72, 1.4)],
    [(0, 74, 1.4), (1.6, 72, .8), (2.5, 67, 1.3)],
]
events = []
def note(t, ch, pitch, velocity, duration):
    events.append((t, 1, ch, pitch, min(127, velocity)))
    events.append((t + duration, 0, ch, pitch, 0))
def control(t, ch, value):
    events.append((t, 2, ch, 11, value))
cycle = len(chords) * bar
for repeat in range(2):
    for i, (bass, strings, arp) in enumerate(chords):
        t = repeat * cycle + i * bar
        energy = 0 if i < 4 else (1 if i < 8 else 2)
        # Cordes tenues, pulsation pizzicato et harpe.
        for j, pitch in enumerate(strings):
            note(t + j * .012, 0, pitch, 72 + 4 * energy, bar * .94)
        for step in range(8):
            pos = t + step * beat / 2
            pitch = strings[[0, 1, 2, 1, 0, 2, 3, 1][step]] - (12 if step in (0, 4) else 0)
            note(pos, 1, pitch, [77, 52, 65, 49, 75, 52, 64, 51][step] + energy * 3, beat * .36)
            if step % 2 == 0 or energy > 0:
                note(pos + .015, 3, arp[[0, 1, 2, 3, 1, 2, 3, 2][step]], 49 + (step % 3) * 4, beat * .42)
        note(t, 5, bass, 79, bar * .9)
        note(t, 6, bass + 12, 72 + energy * 6, beat * .65)
        if energy:
            note(t + 2 * beat, 6, bass + 19, 61 + energy * 5, beat * .55)
            note(t, 9, 36, 65 + energy * 5, .15)
        if i in (4, 8):
            note(t, 9, 49, 43, .5)
        if energy == 2:
            note(t + 2 * beat, 9, 41, 55, .18)
        # Le cor porte la mélodie. La flûte répond dans le dernier passage.
        for pos, pitch, length in melody[i]:
            note(t + pos * beat, 2, pitch, 80 + energy * 5, length * beat * .94)
            if energy == 2 and pos == 0:
                note(t + pos * beat + .04, 7, pitch + 12, 50, length * beat * .8)
        if energy:
            for pitch in strings[1:]:
                note(t + .06, 4, pitch + 12, 48 + energy * 4, bar * .87)
        # Expression progressive des cordes.
        for k, value in enumerate([77, 83, 89, 94, 99, 95, 88, 81]):
            control(t + k * beat / 2, 0, value)

events.sort()
start, end = round(cycle * rate), round(2 * cycle * rate)
cursor, chunks = 0, []
for t, kind, ch, a, b in events + [(2 * cycle, 3, 0, 0, 0)]:
    target = min(end, round(t * rate))
    count = target - cursor
    if count > 0:
        left, right = np.empty(count, np.float32), np.empty(count, np.float32)
        write(synth, count, left.ctypes.data, 0, 1, right.ctypes.data, 0, 1)
        first = max(0, start - cursor)
        if first < count:
            chunks.append(np.column_stack((left[first:], right[first:])))
        cursor = target
    if kind == 1: note_on(synth, ch, a, b)
    elif kind == 0: note_off(synth, ch, a)
    elif kind == 2: cc(synth, ch, a, b)
    if cursor >= end: break
samples = np.concatenate(chunks)[:end-start]
samples *= .82 / max(.82, np.max(np.abs(samples)))
# Très court fondu aux limites pour éviter un clic à la boucle.
fade = int(rate * .008)
samples[:fade] *= np.linspace(0, 1, fade)[:, None]
samples[-fade:] *= np.linspace(1, 0, fade)[:, None]
with wave.open("zetoiles-ouverture.wav", "wb") as out:
    out.setnchannels(2)
    out.setsampwidth(2)
    out.setframerate(rate)
    out.writeframes((np.clip(samples, -1, 1) * 32767).astype("<i2").tobytes())
