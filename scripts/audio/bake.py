"""Makes every file in public/assets/sound/ from free (CC0) recordings and a few sounds made here.

    uv run --with numpy scripts/audio/bake.py [name ...]     (needs ffmpeg, curl and unzip)

The recordings are downloaded to /tmp/moonfall-audio once. To change one sound, change its line in SOUNDS and give
its name. How loud a sound is in the game isn't set here but in src/client/soundConfig.ts: all files are equally loud.
"""
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np

RATE = 44100
WORK = Path(tempfile.gettempdir()) / "moonfall-audio"
OUT = Path(__file__).parents[2] / "public/assets/sound"
OGA = "https://opengameart.org/sites/default/files/"
# all CC0, see CREDITS.md
SOURCES = {
    "home": OGA + "MoreSounds.zip",
    "paper": OGA + "sounds_6.zip",
    "sfx1": OGA + "100-CC0-SFX_0.zip",
    "sfx2": OGA + "sfx_100_v2.zip",
    "casino": OGA + "kenney_casino-audio.zip",
    "rpg": OGA + "RPGsounds_Kenney.zip",
    "music-1": OGA + "chilllofir-loop.ogg",
    "music-2": OGA + "LofiLoop_1.ogg",
    "music-3": OGA + "lofihiphop.ogg",
    "home-music-1": OGA + "Etirwer%20%28Looped%29.ogg",
    "home-music-2": OGA + "starfield_romance1.wav",
    # Freesound's own mp3 of each recording: the original needs an account
    "cafe-counter": "https://cdn.freesound.org/previews/627/627649_13875907-hq.mp3",
    "cafe-chatter": "https://cdn.freesound.org/previews/411/411831_8031303-hq.mp3",
}
rng = np.random.default_rng(7)


def ffmpeg_bin() -> str:
    found = shutil.which("ffmpeg")
    if found:
        return found
    import imageio_ffmpeg
    return imageio_ffmpeg.get_ffmpeg_exe()


def source(pack: str, name: str = "") -> Path:
    url = SOURCES[pack]
    file = WORK / url.split("/")[-1]
    WORK.mkdir(exist_ok=True)
    if not file.exists():
        subprocess.run(["curl", "-sfL", "-A", "moonfall-game", "-o", file, url], check=True)
    if file.suffix != ".zip":
        return file
    folder = WORK / pack
    if not folder.exists():
        subprocess.run(["unzip", "-qo", file, "-d", folder], check=True)
    return next(p for p in folder.rglob("*") if p.stem == name and p.suffix in (".wav", ".ogg") and "__MACOSX" not in p.parts)


def read(path: Path, channels=1, start=0.0, seconds=None) -> np.ndarray:
    cut = ["-ss", str(start)] + (["-t", str(seconds)] if seconds else [])
    raw = subprocess.run([ffmpeg_bin(), "-v", "error", *cut, "-i", path, "-ac", str(channels), "-ar", str(RATE), "-f", "f32le", "-"],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, dtype=np.float32).astype(float).reshape(-1, channels)


def band(x, low=0.0, high=RATE):
    """Keeps what's between two frequencies, with soft edges."""
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = 1 / np.sqrt(1 + (f / high) ** 6)
    if low:
        gain *= 1 / np.sqrt(1 + (low / np.maximum(f, 1e-6)) ** 6)
    return np.fft.irfft(np.fft.rfft(x, axis=0) * (gain if x.ndim == 1 else gain[:, None]), len(x), axis=0)


def write(name: str, x, bitrate="64k", rate=RATE):
    x = x if x.ndim == 2 else x[:, None]
    OUT.mkdir(parents=True, exist_ok=True)
    subprocess.run([ffmpeg_bin(), "-v", "error", "-y", "-f", "f32le", "-ar", str(RATE), "-ac", str(x.shape[1]), "-i", "-",
                    "-map_metadata", "-1", "-ar", str(rate), "-b:a", bitrate, OUT / f"{name}.mp3"], input=x.astype(np.float32).tobytes(), check=True)
    print(f"{name}.mp3  {len(x) / RATE:.2f}s  peak {np.abs(x).max():.2f}")


def level(x, target=0.2):
    """The loudest twentieth of a second is always as loud, without clipping."""
    n = RATE // 20
    power = np.convolve(np.pad(x**2, n), np.ones(n) / n, "same")
    x = x * target / max(1e-9, np.sqrt(power.max()))
    return x * min(1, 0.9 / np.abs(x).max())


def rec(pack, name, high=6000, low=60, start=0.0, seconds=None, tail=0.06):
    """A recording: without the silence around it, softened, faded out."""
    x = band(read(source(pack, name))[:, 0], low, high)
    loud = np.flatnonzero(np.abs(x) > np.abs(x).max() * 0.03)
    x = x[max(0, loud[0] - 90):loud[-1] + 1][int(start * RATE):]
    if seconds:
        x = x[:int(seconds * RATE)]
    fade_in, fade_out = min(len(x) // 4, 90), min(len(x) // 2, int(tail * RATE))
    x[:fade_in] *= np.linspace(0, 1, fade_in)
    x[-fade_out:] *= np.linspace(1, 0, fade_out) ** 1.5
    return x


def mix(*parts):
    """Parts are (sound, second it starts, how loud)."""
    out = np.zeros(max(int(at * RATE) + len(x) for x, at, _ in parts))
    for x, at, gain in parts:
        i = int(at * RATE)
        out[i:i + len(x)] += x * gain
    return out


def times(seconds):
    return np.arange(int(seconds * RATE)) / RATE


def mallet(note, seconds=1.2, soft=1.0):
    """A felt mallet on a wooden bar: a round tone with a short knock. `note` is a MIDI number."""
    t, f = times(seconds), 440 * 2 ** ((note - 69) / 12)
    x = np.sin(2 * np.pi * f * t) * np.exp(-t * 4.5 / seconds)
    x += 0.22 * np.sin(2 * np.pi * f * 2.0 * t) * np.exp(-t * 9 / seconds)
    x += 0.10 / soft * np.sin(2 * np.pi * f * 3.93 * t) * np.exp(-t * 40)
    x *= np.minimum(1, t / 0.006)
    x[-2000:] *= np.linspace(1, 0, 2000)
    return x


def pad(notes, seconds, high=1400):
    """A warm held chord."""
    t = times(seconds)
    x = sum(np.sin(2 * np.pi * 440 * 2 ** ((n - 69 + d) / 12) * t + n) for n in notes for d in (-0.05, 0.05))
    return band(x * np.sin(np.pi * np.minimum(1, t / seconds)) ** 1.2 / len(notes), 60, high)


def chimes(notes, gap, seconds=1.2, gains=None):
    return mix(*[(mallet(n, seconds), i * gap, (gains or [1] * len(notes))[i]) for i, n in enumerate(notes)])


def noise(seconds, low, high):
    return band(rng.standard_normal(int(seconds * RATE)), low, high)


def air(seconds, low, high, peak=0.4):
    """A soft whoosh: air that swells and goes."""
    t = np.linspace(0, 1, int(seconds * RATE))
    return noise(seconds, low, high) * np.where(t < peak, t / peak, (1 - t) / (1 - peak)) ** 1.6


def whirl(seconds, start=9.0, end=9.0):
    """A card turning in the air: soft gusts, from `start` to `end` in a second."""
    t = times(seconds)
    gusts = np.sin(np.pi * np.cumsum(np.linspace(start, end, len(t))) / RATE) ** 2
    return noise(seconds, 350, 2600) * (0.25 + 0.75 * gusts) * np.sin(np.pi * np.minimum(1, t / seconds) ** 0.8) ** 1.2


def rise(seconds, a, b):
    """A chord that slides up from note a to b and swells, then is cut off softly."""
    t = times(seconds)
    note = a + (b - a) * (t / seconds) ** 1.6
    x = sum(np.sin(2 * np.pi * np.cumsum(440 * 2 ** ((note + n - 69 + d) / 12)) / RATE + n) for n in (0, 7, 12, 16) for d in (-0.06, 0.06))
    return band(x * (t / seconds) ** 1.7 * np.minimum(1, (seconds - t) / 0.05), 60, 1500)


def coffee():
    """3 seconds: the pump hums, coffee runs into the cup, and a last breath of steam."""
    t = times(3.3)
    ramp = lambda a, b: np.clip((t - a) / (b - a), 0, 1)
    pump = band(np.sign(np.sin(2 * np.pi * 50 * t)) + 0.5 * rng.standard_normal(len(t)), 70, 420)
    pump *= (0.8 + 0.2 * np.sin(2 * np.pi * 12.5 * t)) * ramp(0, 0.35) * (1 - ramp(2.35, 2.75))
    water = level(read(source("sfx2", "sfx100v2_loop_water_01"), seconds=3.3)[:len(t), 0], 0.2)
    water = np.pad(band(water, 250, 2600), (0, len(t) - len(water))) * ramp(0.45, 0.9) * (1 - ramp(2.6, 3.05))
    steam = noise(3.3, 2200, 5200) * (0.35 * ramp(0.1, 0.4) * (1 - ramp(0.5, 0.9)) + ramp(2.3, 2.6) * (1 - ramp(2.65, 3.2)))
    clack = level(rec("sfx2", "sfx100v2_switch_01", 2500))
    return mix((level(pump), 0, 0.55), (water, 0, 0.9), (level(steam), 0, 0.3), (clack, 0, 0.4))


def far(x, high, wet=0.5, seconds=0.9):
    """From across a large room: muffled, with a soft echo after it."""
    t = times(seconds)
    echo = np.random.default_rng(3).standard_normal(len(t)) * np.exp(-t * 6.9 / seconds) * np.minimum(1, t / 0.012)
    n = len(x) + len(t)
    tail = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(echo, n), n)
    out = band(level(np.pad(x, (0, len(t)))) * (1 - wet) + level(tail) * wet, 90, high)
    out[-4000:] *= np.linspace(1, 0, 4000)
    return out


def beeps(*notes):
    """A small robot's voice: (MIDI note it starts on, note it slides to, second, length)."""
    parts = []
    for a, b, at, seconds in notes:
        t = times(seconds)
        note = a + (b - a) * np.sin(np.pi / 2 * t / seconds) ** 2
        phase = 2 * np.pi * np.cumsum(440 * 2 ** ((note - 69) / 12)) / RATE
        x = np.sin(phase + 0.5 * np.sin(phase * 2)) * np.sin(np.pi * np.minimum(1, t / seconds)) ** 0.6
        parts.append((x, at, 1))
    return far(mix(*parts), 2000, 0.35, 0.7)


def spaceship():
    """6 seconds, as long as FLYBY.near in ships.ts: an engine behind thick glass, closest in the middle, then lower as it leaves."""
    t = times(6)
    near = np.exp(-(((t - 3) / 1.25) ** 2)) * np.minimum(1, t / 0.3) * np.minimum(1, (6 - t) / 0.3)
    phase = 2 * np.pi * np.cumsum(1 - 0.12 * np.tanh((t - 3) / 0.8)) / RATE
    hum = sum(np.sin(phase * f) * g for f, g in ((98, 1), (98.7, 0.8), (147, 0.5), (196.6, 0.4), (294, 0.2)))
    return band((level(hum) * 0.6 + level(noise(6, 120, 420)) * 0.7) * near, 70, 420)


def shot(deep=30, seconds=0.5, ring=None):
    """A soft shot of light: a round thump, a short breath of air and, with `ring`, a note that stays."""
    x = [(level(mallet(deep, seconds)), 0, 1), (level(noise(0.12, 300, 2600) * np.linspace(1, 0, int(0.12 * RATE)) ** 3), 0, 0.45), (level(air(seconds * 0.8, 300, 1400, 0.08)), 0.02, 0.25)]
    return mix(*x, *([(level(mallet(ring, seconds)), 0.01, 0.4)] if ring else []))


def rumble(seconds, low=40, high=300, fall=2.5):
    return noise(seconds, low, high) * np.exp(-times(seconds) * fall)


def zap(seconds=0.34):
    """A small bolt of electricity: a tone that falls and crackles, without its sharpest edge."""
    t = times(seconds)
    f = 180 + 1500 * np.exp(-t * 16)
    phase = 2 * np.pi * np.cumsum(f) / RATE
    x = np.sin(phase + 2.2 * np.sin(phase * 1.51) * np.exp(-t * 9))
    crackle = band(np.repeat(rng.standard_normal(len(t) // 260 + 1), 260)[:len(t)], 0, 900)
    x = x * (0.65 + 0.5 * np.clip(crackle, -1, 1)) + 0.35 * noise(seconds, 900, 4200)[:len(t)] * np.exp(-t * 14)
    return band(x * np.minimum(1, t / 0.004) * np.exp(-t * 9) * np.minimum(1, (seconds - t) / 0.04), 120, 3600)


wood = lambda name, high=1800, **more: rec("sfx1", name, high, **more)
# the notes are in C major, like the first two music tracks (the third is in C minor)
SOUNDS = {
    # background
    "robot-1": lambda: beeps((79, 79, 0, 0.12), (72, 72, 0.17, 0.2)),
    "robot-2": lambda: beeps((76, 81, 0, 0.14), (79, 84, 0.2, 0.2)),
    "robot-3": lambda: beeps((72, 72, 0, 0.09), (76, 76, 0.13, 0.09), (74, 67, 0.26, 0.3)),
    "robot-4": lambda: beeps((67, 79, 0, 0.32)),
    "spaceship": spaceship,
    # occasional soft ceramic cup/saucer sounds from behind the counter — never constant clinking
    "counter-1": lambda: counter_clip(3.40, 0.65),
    "counter-2": lambda: counter_clip(4.30, 0.55),
    "counter-3": lambda: counter_clip(13.95, 0.40),
    "counter-4": lambda: counter_clip(20.32, 0.40),
    "counter-5": lambda: counter_clip(37.48, 0.62),
    # café
    **{f"step-{i + 1}": (lambda n=n: rec("rpg", n, 1500, tail=0.08)) for i, n in enumerate(["footstep01", "footstep04", "footstep06", "footstep07", "footstep09"])},
    "coffee-machine": coffee,
    "sip-1": lambda: rec("home", "Drink_02", 1500, 150),
    "sip-2": lambda: rec("home", "Drink_03", 1500, 150),
    "cup-drop-1": lambda: rec("sfx1", "glass_01", 3200, 150),
    "cup-drop-2": lambda: rec("sfx1", "glass_02", 3200, 150),
    "cup-trash": lambda: mix((level(rec("sfx1", "glass_03", 1800, 150)), 0, 0.6), (level(rec("rpg", "bookPlace2", 900)), 0.03, 0.9)),
    "chair-1": lambda: mix((level(rec("rpg", "creak3", 1500)), 0, 0.35), (level(rec("sfx2", "sfx100v2_wood_hit_01", 900)), 0.16, 1)),
    "chair-2": lambda: mix((level(rec("rpg", "creak1", 1700, start=0.12, seconds=0.3)), 0, 0.3), (level(rec("sfx2", "sfx100v2_footstep_wood_04", 900)), 0.2, 1)),
    # boosters and grading
    "register": lambda: mix((level(rec("rpg", "metalLatch", 3500)), 0, 0.35), (level(rec("rpg", "handleCoins", 5000)), 0.09, 0.6), (level(mallet(91, 0.7)), 0.14, 0.3)),
    "foil-rip": lambda: mix((level(rec("home", "Plastic_12", 8000, 200, seconds=0.55)), 0, 0.5), (level(rec("paper", "Paper Ripped - 1", 7000, 200)), 0.3, 1), (level(rec("casino", "cards-pack-open-1", 6500)), 0.55, 0.6)),
    "flip-1": lambda: rec("rpg", "bookFlip2", 5500, 150),
    "flip-2": lambda: rec("rpg", "bookFlip3", 5500, 150),
    "flip-3": lambda: rec("casino", "card-slide-4", 5500, 100),
    "slash": lambda: mix((level(air(0.24, 900, 4600, 0.35)), 0, 0.8), (level(chimes([96, 103], 0.02, 0.3, [0.6, 0.4])), 0.05, 0.2)),
    "whirl": lambda: whirl(0.42),
    # a super rare walks out: `walkout.ts` has the same times. It spins faster and faster for 0.9 seconds and becomes light
    "charge": lambda: mix((level(whirl(0.95, 5, 15)), 0, 0.6), (level(rise(0.95, 48, 60)), 0, 0.6), (level(mallet(31, 1.2)), 0.9, 1), (level(chimes([84, 91, 96], 0.03, 0.9, [0.6, 0.5, 0.4])), 0.9, 0.35)),
    "spotlight": lambda: mix((level(mallet(40, 0.35)), 0, 0.8), (level(noise(0.05, 500, 2600) * np.linspace(1, 0, int(0.05 * RATE)) ** 2), 0, 0.3), (level(pad([60, 67], 0.6)), 0.02, 0.25)),
    "walkout-beat": lambda: mix((level(mallet(28, 1.1)), 0, 1), (level(mallet(36, 0.6)), 0, 0.6), (level(noise(0.5, 60, 500) * np.exp(-times(0.5) * 9)), 0, 0.5), (level(pad([48, 55, 60, 64], 1.0)), 0, 0.5), (level(mallet(72, 0.8)), 0.01, 0.3)),
    # stone doors, and a chord that rises until everything holds its breath, half a second before the show
    "walkout-gate": lambda: mix((level(noise(1.3, 45, 260) * np.sin(np.pi * times(1.3) / 1.3) ** 0.7 * (0.75 + 0.25 * np.sin(times(1.3) * 47))), 0, 0.7), (level(rise(2.2, 43, 55)), 0, 0.7), (level(air(2.2, 250, 1900, 0.95)), 0, 0.3)),
    "walkout-step": lambda: mix((level(mallet(26, 0.5)), 0, 1), (level(noise(0.22, 60, 700) * np.exp(-times(0.22) * 18)), 0, 0.5)),
    "walkout-show": lambda: mix((level(mallet(24, 1.9)), 0, 1), (level(noise(1.4, 60, 1800) * np.exp(-times(1.4) * 4)), 0, 0.45), (level(pad([36, 48, 55, 60, 64, 67, 72], 3.4, 2200)), 0, 0.8),
                                (level(chimes([60, 67, 72, 76, 79, 84], 0.07, 1.8, [1, 0.9, 0.9, 0.8, 0.8, 0.7])), 0.02, 0.7), (level(chimes([88, 91, 96, 91, 96, 100], 0.12, 0.9, [0.5, 0.5, 0.5, 0.4, 0.4, 0.3])), 0.5, 0.25)),
    "reveal-uncommon": lambda: chimes([72, 79], 0.09, 0.8, [0.7, 1]),
    "reveal-rare": lambda: chimes([72, 76, 79, 84], 0.085, 1.3, [0.7, 0.8, 0.9, 1]),
    "reveal-super": lambda: mix((level(pad([48, 55, 64, 71], 2.6)), 0, 0.8), (level(chimes([67, 72, 76, 79, 83, 88], 0.11, 1.8, [0.8, 0.8, 0.8, 0.8, 0.7, 0.5])), 0.1, 0.75)),
    "stamp": lambda: mix((level(rec("rpg", "bookPlace1", 1600)), 0, 1), (level(rec("sfx1", "paper_01", 4500)), 0.02, 0.2)),
    "scan": lambda: mix((level(air(1.3, 500, 1500, 0.5)), 0, 0.5), (level(pad([60, 67], 1.3)), 0, 0.5)),
    "slab-click": lambda: mix((level(rec("home", "Plastic_08", 5000, 200)), 0, 0.5), (level(rec("sfx2", "sfx100v2_switch_02", 5500, 200)), 0.09, 1)),
    # furniture is unpacked: the parcel falls in, is cut, opens in one of four ways (the times are in SCHEDULES in parcels.ts), and what's in it lands
    "parcel-drop": lambda: mix((level(rec("rpg", "bookPlace3", 1200)), 0, 1), (level(mallet(33, 0.6)), 0, 0.7), (level(rec("sfx1", "paper_01", 3500, seconds=0.2)), 0.03, 0.2), (level(rec("rpg", "bookPlace2", 900)), 0.17, 0.3)),
    "parcel-cut": lambda: mix((level(air(0.22, 700, 3600, 0.3)), 0, 0.5), (level(rec("paper", "Paper Ripped - 1", 5000, 200, seconds=0.45)), 0.03, 0.9)),
    "parcel-open": lambda: mix((level(rec("rpg", "bookFlip2", 3000, 100)), 0.08, 0.8), (level(rec("rpg", "bookFlip3", 2600, 100)), 0.2, 0.7), (level(rec("rpg", "bookPlace2", 1100)), 0.64, 0.9), (level(rec("rpg", "bookPlace1", 1000)), 0.7, 0.5)),
    "parcel-ribbon": lambda: mix((level(rec("rpg", "cloth1", 3500, 150)), 0, 0.6), (level(air(0.6, 300, 1900, 0.4)), 0.2, 0.5), (level(chimes([79, 84, 91], 0.07, 0.8, [0.6, 0.5, 0.4])), 0.24, 0.35), (level(rec("rpg", "bookPlace2", 1100)), 0.78, 0.8)),
    "parcel-lacquer": lambda: mix((level(rec("rpg", "metalLatch", 3000)), 0.02, 0.6), (level(rec("rpg", "creak3", 1300)), 0.34, 0.3), (level(pad([48, 55, 64, 71], 1.7)), 0.34, 0.55), (level(chimes([76, 83, 88], 0.09, 1.0, [0.6, 0.5, 0.4])), 0.45, 0.3), (level(rec("rpg", "bookPlace3", 1000)), 0.99, 0.9)),
    "parcel-vault": lambda: mix((level(rec("rpg", "metalLatch", 2200)), 0.02, 0.5), (level(rec("rpg", "metalLatch", 2600)), 0.33, 0.6), (level(rise(0.85, 43, 55)), 0, 0.5), (level(mallet(28, 1.2)), 0.8, 1),
                                (level(noise(0.8, 50, 320) * np.sin(np.pi * times(0.8) / 0.8)), 0.8, 0.4), (level(pad([36, 48, 55, 60, 67], 1.8, 1900)), 0.8, 0.7), (level(chimes([72, 79, 84, 91], 0.1, 1.2, [0.6, 0.6, 0.5, 0.4])), 0.9, 0.35), (level(rec("rpg", "bookPlace3", 800)), 1.58, 0.9)),
    "parcel-land": lambda: mix((level(rec("rpg", "bookPlace1", 1300)), 0, 0.9), (level(mallet(43, 0.7)), 0, 0.7), (level(rec("rpg", "cloth1", 1400)), 0.02, 0.3)),
    # the match
    "card-hover": lambda: rec("casino", "card-place-2", 2600, 150, seconds=0.12),
    **{f"card-draw-{i + 1}": (lambda n=n: rec("casino", n, 5000, 150)) for i, n in enumerate(["card-slide-7", "card-shove-1", "card-shove-3"])},
    **{f"card-slap-{i + 1}": (lambda n=n: rec("casino", n, 4200, 70)) for i, n in enumerate(["card-place-1", "card-place-3", "card-place-4"])},
    "spawn": lambda: mix((level(air(0.35, 300, 1500, 0.7)), 0, 0.5), (level(mallet(60, 0.5)), 0.2, 0.8), (level(mallet(67, 0.6)), 0.27, 0.8)),
    "swarm": lambda: mix((level(pad([33, 40, 45, 48], 2.9, 700)), 0, 0.9), (level(air(1.1, 120, 700, 0.75)), 0, 0.7), (level(air(1.3, 350, 1900, 0.35)), 0.7, 0.7),
                         (level(chimes([57 + (i * 5) % 12 for i in range(22)], 0.055, 0.22, [0.5 + (i % 3) * 0.25 for i in range(22)])), 0.8, 0.45), (level(mallet(33, 1.4)), 0.72, 1)),
    # a chord rises with the barrier, splinters at 0.62, the bolt at 0.74, and the monster dissolves upwards
    "deny": lambda: mix((level(pad([48, 55, 64, 67], 1.1, 1600)), 0, 0.5), (level(air(0.5, 300, 1700, 0.8)), 0.12, 0.35),
                        (level(chimes([96, 91, 88, 93, 84, 79, 86], 0.028, 0.45, [1, 0.8, 0.9, 0.6, 0.7, 0.6, 0.4])), 0.62, 0.55), (level(noise(0.16, 1800, 5200) * np.linspace(1, 0, int(0.16 * RATE)) ** 3), 0.62, 0.3),
                        (level(zap()), 0.74, 0.8), (level(air(0.85, 900, 3200, 0.15)), 0.85, 0.25), (level(chimes([72, 76, 79, 84, 88], 0.09, 0.5, [0.9, 0.8, 0.7, 0.55, 0.4])), 0.9, 0.35)),
    # six beats on the drums, each closer to the next, a breath, the bolt at 0.8, two more at 1.02 and 1.2, and thunder that rolls away
    "thunder": lambda: mix(*[(level(mallet(36 + i % 2 * 3, 0.5)), at, 0.4 + i * 0.08) for i, at in enumerate((0, 0.2, 0.36, 0.48, 0.57, 0.64))], (level(air(0.62, 200, 1500, 0.9)), 0.06, 0.35),
                           (level(zap(0.5)), 0.8, 0.85), (level(mallet(26, 1.7)), 0.8, 1), (level(zap(0.3)), 1.02, 0.45), (level(mallet(33, 0.7)), 1.02, 0.5), (level(zap(0.26)), 1.2, 0.35),
                           (level(noise(1.9, 45, 420) * np.exp(-times(1.9) * 2.0) * (0.7 + 0.3 * np.sin(times(1.9) * 21))), 0.82, 0.8)),
    # the hole opens with a deep swell, the blade rings at 0.4, and everything falls in at 0.9
    "sever": lambda: mix((level(pad([28, 35, 40, 47], 1.5, 600)), 0, 0.9), (level(air(0.6, 140, 900, 0.8)), 0, 0.5), (level(air(0.26, 700, 3600, 0.3)), 0.36, 0.55),
                         (level(chimes([88, 95, 91, 100], 0.02, 0.9, [0.8, 0.6, 0.5, 0.35])), 0.41, 0.45), (level(mallet(31, 1.1)), 0.5, 1), (level(chimes([79, 72, 67, 60], 0.06, 0.6)), 0.9, 0.3)),
    # Dr. Mofu: thunder far off in the storm around the table, his moon that breaks apart, and a bell for each turn he holds it
    "storm-1": lambda: mix((level(rumble(2.3, 34, 230, 2.6)), 0.08, 0.9), (level(rumble(1.2, 50, 420, 4)), 0, 0.4), (level(rumble(1.3, 30, 140, 3)), 0.75, 0.55)),
    "storm-2": lambda: mix((level(rumble(1.9, 30, 170, 2.2)), 0.25, 0.9), (level(rumble(0.9, 40, 300, 5)), 0, 0.45), (level(rumble(1.5, 30, 120, 3)), 1.0, 0.6)),
    "moonfall": lambda: mix((level(shot(30, 0.6)), 0, 0.6), (level(rumble(1.5, 36, 320, 3)), 0.02, 0.8), *[(level(shot(38 - i * 2, 0.22)), at, 0.3) for i, at in enumerate((0.2, 0.34, 0.5, 0.7))],
                            (level(pad([46, 41, 34, 29], 1.5, 600)), 0.05, 0.5), (level(chimes([82, 77, 70, 65, 58], 0.1, 0.6, [0.7, 0.6, 0.5, 0.45, 0.4])), 0.15, 0.25)),
    "reign": lambda: mix((level(mallet(34, 1.5)), 0, 0.9), (level(mallet(46, 1.2)), 0.01, 0.5), (level(mallet(53, 1.0)), 0.16, 0.4), (level(mallet(58, 1.1)), 0.32, 0.45), (level(pad([34, 41, 46, 49], 1.5, 620)), 0, 0.5)),
    # the ground shakes as the moon comes up, lightning strikes it at 1.3, and he stands there: three low notes as he lifts his hand at 1.75
    "enter-doctor": lambda: mix((level(rumble(1.25, 32, 210, 0.6) * np.linspace(0.25, 1, len(rumble(1.25, 32, 210, 0.6)))), 0, 0.7), (level(pad([22, 29, 34, 41], 3.0, 460)), 0, 0.75), *[(level(shot(34 + i * 3, 0.25)), at, 0.3 + i * 0.05) for i, at in enumerate((0.14, 0.38, 0.62, 0.86))],
                                (level(air(0.6, 200, 1700, 0.92)), 0.72, 0.35), (level(zap(0.4)), 1.3, 0.6), (level(shot(26, 0.9)), 1.3, 0.9), (level(rumble(1.5, 34, 380, 3)), 1.34, 0.6),
                                (level(mallet(34, 1.2)), 1.75, 0.6), (level(mallet(41, 1.1)), 1.95, 0.55), (level(mallet(46, 1.2)), 2.15, 0.6), (level(pad([46, 49, 53, 58], 1.1, 900)), 2.1, 0.4)),
    # The entrances of the super rares of Neon Outlaws. The seconds are those of their scenes in src/client/entrances/scenes.ts
    # she whirls in, the rounds fly up at 0.5, and from 1.02 on eight shots, each on its own note
    "enter-scarlett": lambda: mix((level(whirl(0.65, 6, 13)), 0.08, 0.6), (level(chimes([84, 88, 91, 86], 0.03, 0.4)), 0.52, 0.25), *[(level(shot(38 + i % 2 * 3, 0.3, n)), 1.02 + i * 0.066, 0.5) for i, n in enumerate((69, 73, 76, 81, 78, 83, 85, 88))],
                                  (level(pad([45, 57, 61, 64, 69], 1.3, 1500)), 1.3, 0.5), (level(mallet(33, 0.9)), 1.56, 0.7)),
    # the sun is wound up until 1.1, leaves with a thump and rolls away
    "enter-jax": lambda: mix((level(rise(1.08, 36, 50)), 0, 0.6), (level(noise(1.05, 60, 500) * np.linspace(0, 1, int(1.05 * RATE)) ** 1.5), 0, 0.5), (level(mallet(24, 1.4)), 1.1, 1), (level(shot(28, 0.7)), 1.1, 0.7), (level(rumble(1.3, 40, 900)), 1.12, 0.75)),
    # the world tears, hooves of glass gallop closer, and she stops at 0.86
    "enter-nyxara": lambda: mix((level(air(0.55, 400, 3000, 0.25)), 0, 0.45), (level(pad([47, 54, 59, 61], 1.9, 1300)), 0, 0.55), *[(level(mallet(43 + i % 3 * 2, 0.22)), 0.36 + i * 0.075, 0.35 + i * 0.07) for i in range(6)],
                                (level(mallet(35, 0.9)), 0.86, 0.8), (level(chimes([95, 90, 97, 88, 92, 85, 83], 0.05, 0.9, [1, 0.8, 0.7, 0.8, 0.6, 0.5, 0.5])), 0.88, 0.5)),
    # six wings open one after the other, find their targets with a tick each, and fire at 1.5
    "enter-seraphine": lambda: mix((level(pad([52, 59, 64, 68, 71], 2.5, 1700)), 0, 0.6), (level(air(0.8, 350, 2200, 0.6)), 0.1, 0.35), *[(level(mallet(88 + i % 2 * 3, 0.16)), 0.92 + i * 0.07, 0.25) for i in range(6)],
                                   (level(rise(0.42, 64, 71)), 1.06, 0.25), *[(level(shot(40 + i * 2, 0.45, 76 + i * 4)), 1.5 + i * 0.05, 0.7) for i in range(3)], (level(chimes([88, 92, 95, 100], 0.07, 0.8)), 1.6, 0.3)),
    # the star lights up, its beams close in with ticks that speed up, and the strike comes down at 1.08
    "enter-cross": lambda: mix((level(pad([50, 57, 62, 66], 1.3, 1200)), 0, 0.5), *[(level(mallet(83, 0.12)), at, 0.3) for at in (0.3, 0.52, 0.7, 0.84, 0.94, 1.01)], (level(air(0.35, 300, 2400, 0.95)), 0.73, 0.4),
                               (level(mallet(26, 1.4)), 1.08, 1), (level(zap(0.4)), 1.08, 0.35), (level(rumble(1.3, 45, 600)), 1.1, 0.6), (level(chimes([74, 78, 81, 86], 0.08, 1.0)), 1.2, 0.3)),
    # he falls out of the sky and hits the ground at 0.7, stones hang in the air, and come down at 1.86
    "enter-atlas": lambda: mix((level(air(0.72, 120, 900, 0.95)), 0, 0.7), (level(mallet(21, 1.6)), 0.7, 1), (level(mallet(33, 0.8)), 0.7, 0.6), (level(rumble(1.6, 40, 420, 2)), 0.7, 1), (level(pad([38, 45, 50, 57], 1.3, 700)), 0.85, 0.4),
                               *[(level(mallet(40 + i * 5 % 9, 0.25)), 1.8 + i * 0.055, 0.3) for i in range(6)]),
    # the wheel ticks, slower and slower, cards turn over from 1.5 on, and the royal flush rings out at 1.98
    "enter-velvet": lambda: mix(*[(level(mallet(86, 0.09)), 0.08 + 1.2 * (i / 17) ** 1.5, 0.28) for i in range(18)], (level(whirl(1.0, 12, 6)), 0.3, 0.35), *[(level(mallet(n, 0.4)), 1.52 + i * 0.075, 0.5) for i, n in enumerate((69, 73, 76, 80, 83))],
                                (level(pad([45, 57, 61, 64, 68, 71], 1.0, 1800)), 1.9, 0.7), (level(chimes([81, 85, 88, 92, 95, 100], 0.045, 0.9)), 1.98, 0.5), (level(mallet(33, 0.9)), 1.98, 0.8)),
    # a bell for the dead, a breath as they rise, their salute at 1.42, and all of it is drawn back into him
    "enter-lucian": lambda: mix((level(mallet(45, 1.6)), 0.05, 0.8), (level(mallet(52, 1.6)), 0.05, 0.4), (level(mallet(60, 1.1)), 0.05, 0.3), (level(pad([33, 45, 48, 52, 56], 2.4, 800)), 0.1, 0.7), (level(air(0.9, 250, 1300, 0.8)), 0.45, 0.35),
                                *[(level(shot(29 + i, 0.5)), 1.42 + i * 0.022, 0.5) for i in range(4)], (level(air(0.6, 200, 1600, 0.9)), 1.75, 0.5), (level(mallet(28, 0.6)), 2.3, 0.7)),
    # the sun goes out, a low choir, he steps out at 0.9. One shot at 1.62, silence, the pieces of the night run back, and a small galaxy rings in his hand
    "enter-stranger": lambda: mix((level(pad([26, 38, 45, 50, 53], 2.0, 600)), 0, 0.9), (level(air(0.7, 120, 700, 0.8)), 0, 0.5), (level(mallet(33, 0.5)), 0.78, 0.5), (level(mallet(31, 0.5)), 1.06, 0.5),
                                  (level(mallet(22, 1.5)), 1.62, 1), (level(shot(26, 0.8, 62)), 1.62, 0.8), (level(chimes([98, 93, 100, 88, 95, 86, 91], 0.024, 0.6)), 1.66, 0.35), (level(air(0.62, 300, 2400, 0.95)), 2.08, 0.4),
                                  (level(pad([50, 57, 62, 66, 69, 74], 1.3, 1800)), 2.45, 0.7), (level(chimes([74, 78, 81, 86, 90, 93], 0.07, 1.1)), 2.62, 0.5)),
    "move-1": lambda: mix((level(air(0.32, 250, 1300)), 0, 0.7), (level(rec("sfx2", "sfx100v2_wood_hit_01", 700)), 0.22, 0.7)),
    "move-2": lambda: mix((level(air(0.36, 220, 1100)), 0, 0.7), (level(rec("sfx2", "sfx100v2_footstep_wood_01", 700)), 0.24, 0.7)),
    "attack": lambda: air(0.45, 250, 1500, 0.75),
    "hit-1": lambda: mix((level(rec("sfx2", "sfx100v2_hit_02", 900, 45)), 0, 1), (level(rec("rpg", "dropLeather", 1200)), 0, 0.4)),
    "hit-2": lambda: rec("sfx1", "hit_04", 1000, 45),
    "hit-3": lambda: mix((level(rec("sfx2", "sfx100v2_hit_01", 900, 45)), 0, 1), (level(rec("rpg", "cloth1", 1200)), 0, 0.3)),
    "block": lambda: mix((level(rec("rpg", "bookPlace3", 1300)), 0, 0.9), (level(rec("rpg", "metalPot1", 2000, seconds=0.5, tail=0.35)), 0, 0.35)),
    "defeat-creature": lambda: mix((level(air(0.75, 500, 2600, 0.12)), 0, 0.6), (level(chimes([67, 64, 60], 0.08, 0.6)), 0, 0.5)),
    "turn": lambda: mix((level(wood("wooden_02")), 0, 0.35), (level(mallet(79, 1.1)), 0.02, 0.8)),
    "timer-tick": lambda: wood("wooden_01", 1300),
    "victory": lambda: mix((level(chimes([60, 64, 67, 72, 76], 0.15, 1.7)), 0, 1), (level(pad([48, 55, 64, 71], 3.2)), 0.5, 0.7)),
    "defeat": lambda: mix((level(pad([45, 52, 57, 60, 67], 3.0, 900)), 0, 1), (level(chimes([64, 60, 57], 0.28, 1.6)), 0.1, 0.45)),
    # buttons
    "click-1": lambda: wood("wooden_03", 2400, seconds=0.12),
    "click-2": lambda: rec("sfx2", "sfx100v2_wood_02", 2400, seconds=0.12),
    "hover": lambda: rec("sfx1", "paper_01", 3500, 200, seconds=0.09),
    "error": lambda: mix((level(rec("sfx2", "sfx100v2_wood_hit_02", 800, seconds=0.12)), 0, 1), (level(rec("sfx2", "sfx100v2_wood_hit_01", 700, seconds=0.16)), 0.13, 1)),
    # The entrances of rares and super rares of the centuries before, by planet. The seconds are those of src/client/entrances/<planet>.ts
    # --- Cindra
    # bricks click into place, higher and higher, it bursts at 0.98, and one breath of fire from 1.2 on
    "enter-kiln": lambda: mix(*[(level(mallet(45 + i * 1.4, 0.16)), 0.12 + i * 0.049, 0.32) for i in range(13)], (level(noise(0.7, 60, 420) * np.linspace(0, 1, int(0.7 * RATE)) ** 2), 0.28, 0.5), (level(mallet(27, 1.1)), 0.98, 1), (level(rumble(0.9, 45, 800)), 0.98, 0.65),
                              (level(air(0.7, 180, 1500, 0.35)), 1.18, 0.75), (level(pad([40, 47, 52, 56], 0.95, 900)), 1.05, 0.3)),
    # a comet falls until 0.36, the ash breathes, and at 1.0 the wings open with a chord that rises
    "enter-phoenix": lambda: mix((level(air(0.38, 300, 2400, 0.92)), 0, 0.5), (level(mallet(33, 0.6)), 0.36, 0.7), (level(air(0.5, 150, 600, 0.5)), 0.46, 0.3), (level(air(0.6, 260, 1900, 0.3)), 0.98, 0.6), (level(mallet(36, 1.1)), 1.0, 0.7),
                                 (level(chimes([64, 69, 73, 76, 81, 85], 0.055, 0.9)), 1.0, 0.55), (level(pad([45, 57, 61, 64, 69], 1.25, 1600)), 0.95, 0.65)),
    # hooves from the left, faster than a heart, and at 1.0 he digs in and the dust goes on
    "enter-rhino": lambda: mix((level(pad([33, 45, 49, 52], 1.7, 700)), 0, 0.4), *[(level(mallet(31 + i % 2 * 4, 0.24)), 0.40 + i * 0.1155, 0.5 + i * 0.07) for i in range(5)], (level(air(0.34, 250, 1500, 0.75)), 0.72, 0.4),
                               (level(mallet(24, 1.0)), 1.0, 1), (level(rumble(0.8, 50, 900, 4)), 1.0, 0.6), (level(air(0.65, 300, 1500, 0.12)), 1.0, 0.45)),
    # wings beat faster and faster, she dives, and the nova opens at 0.96
    "enter-wyvern": lambda: mix(*[(level(air(0.2, 130, 800, 0.4)), 0.80 * (i / 7) ** 0.62, 0.3 + i * 0.05) for i in range(7)], (level(air(0.26, 400, 2800, 0.95)), 0.72, 0.5), (level(mallet(26, 1.3)), 0.96, 1), (level(rumble(1.0, 45, 700)), 0.97, 0.6),
                                (level(chimes([88, 83, 79, 76, 71], 0.045, 0.9)), 0.98, 0.35), (level(pad([40, 52, 55, 59, 64], 1.05, 1300)), 0.94, 0.5)),
    # three jets, each deeper than the last, and three balls of fire that land from 1.56 on
    "enter-hydra": lambda: mix(*[part for i, at in enumerate((0.08, 0.34, 0.62)) for part in ((level(mallet(36 - i * 5, 0.5 + i * 0.3)), at, 0.55 + i * 0.22), (level(rumble(0.6 + i * 0.25, 60, 700 + i * 100, 4)), at, 0.35 + i * 0.15))],
                               *[part for i in range(3) for part in ((level(air(0.3, 250, 1700, 0.2)), 1.26 + i * 0.12, 0.4), (level(mallet(43 + i * 3, 0.35)), 1.56 + i * 0.12, 0.45))], (level(pad([28, 40, 44, 47], 1.4, 600)), 0.55, 0.45)),
    # he lands at 0.2, six kernels pop one by one, all of them at 0.86, and he comes down at 1.2
    "enter-popcorn": lambda: mix((level(mallet(43, 0.3)), 0.19, 0.5), *[(level(mallet(72 + i * 2, 0.1)), at, 0.45) for i, at in enumerate((0.34, 0.5, 0.61, 0.69, 0.75, 0.8))], *[(level(mallet(67 + (i * 5) % 17, 0.09)), 0.86 + 0.32 * (i / 20) ** 1.3, 0.42) for i in range(21)],
                                 (level(air(0.35, 300, 1800, 0.2)), 0.85, 0.35), (level(mallet(38, 0.5)), 1.2, 0.8), (level(chimes([72, 76, 79], 0.03, 0.4)), 1.21, 0.4)),
    # a comet passes, a low note, the blade at 1.06. Then nothing, and at 1.46 it burns
    "enter-enkai": lambda: mix((level(air(0.6, 250, 1700, 0.55)), 0, 0.4), (level(pad([33, 40, 45], 1.05, 500)), 0.05, 0.5), (level(air(0.13, 900, 3800, 0.3)), 1.0, 0.45), (level(chimes([93, 100], 0.01, 0.42, [0.8, 0.5])), 1.05, 0.28),
                               (level(mallet(24, 1.2)), 1.46, 1), (level(mallet(36, 0.8)), 1.46, 0.5), (level(rumble(0.95, 45, 900, 3)), 1.46, 0.7), (level(pad([45, 52, 57, 60, 64], 1.0, 1300)), 1.44, 0.55)),
    # three hops at 0.24, 0.56 and 0.98, each higher, he shakes himself, and from 1.44 on fourteen little fires light up, until they flare at 1.88
    "enter-hinoko": lambda: mix((level(mallet(76, 0.3)), 0.24, 0.45), (level(mallet(81, 0.35)), 0.56, 0.55), *[(level(air(0.3, 300, 1900, 0.8)), at, 0.22) for at in (0.28, 0.66)], (level(mallet(31, 0.9)), 0.98, 0.9), (level(chimes([76, 81, 85, 88], 0.03, 0.6)), 0.98, 0.5), (level(rumble(0.5, 80, 1100, 5)), 0.98, 0.45),
                                (level(whirl(0.4, 13, 13)), 1.42, 0.4), *[(level(mallet(n, 0.2)), 1.46 + i * 0.052, 0.3) for i, n in enumerate((69, 73, 76, 81, 85, 88, 93))], (level(air(0.4, 250, 1700, 0.3)), 1.85, 0.4), (level(chimes([81, 85, 88, 93], 0.012, 0.55)), 1.88, 0.45), (level(mallet(45, 0.5)), 1.9, 0.5)),
    # --- Vitrix
    # the water turns, two bolts at 0.34 and 0.6, the third at 0.86, and the sea closes again
    "enter-leviathan": lambda: mix((level(whirl(1.0, 3, 9)), 0, 0.5), (level(noise(1.9, 60, 420) * np.sin(np.pi * times(1.9) / 1.9)), 0, 0.5), (level(zap(0.3)), 0.34, 0.3), (level(zap(0.3)), 0.6, 0.38), (level(zap(0.5)), 0.86, 0.6), (level(mallet(26, 1.3)), 0.86, 1),
                                   (level(air(0.9, 300, 2200, 0.35)), 0.9, 0.5), (level(chimes([62, 69, 74, 81], 0.07, 0.9)), 1.02, 0.3), (level(rumble(1.1, 45, 500)), 0.9, 0.6)),
    # ink bubbles, pages flutter up, and go home with a tick each until the covers shut at 1.54
    "enter-library": lambda: mix(*[(level(mallet(40 + i * 4 % 11, 0.2)), 0.02 + i * 0.09, 0.4) for i in range(5)], (level(whirl(1.0, 14, 18)), 0.3, 0.5), (level(pad([45, 52, 57, 60], 1.3, 900)), 0.3, 0.4),
                                 *[(level(rec("sfx1", "paper_01", 3500, 200, seconds=0.09)), 1.12 + i * 0.05, 0.4) for i in range(8)], (level(rec("rpg", "bookPlace3", 1300)), 1.54, 0.9), (level(mallet(38, 0.5)), 1.54, 0.6), (level(chimes([76, 81], 0.07, 0.4)), 1.58, 0.25)),
    # everything gets lighter, she glides once around, and at 1.52 all of it falls
    "enter-manta": lambda: mix((level(rise(1.34, 45, 52)), 0, 0.45), (level(pad([50, 57, 62, 66], 1.5, 1100)), 0, 0.5), (level(air(1.05, 200, 1500, 0.6)), 0.28, 0.5), *[(level(mallet(28 + i * 5, 0.9)), 1.52 + i * 0.012, 0.9 - i * 0.2) for i in range(3)],
                               *[(level(mallet(43 + i * 7 % 10, 0.18)), 1.55 + i * 0.035, 0.35) for i in range(7)], (level(rumble(0.6, 45, 500, 5)), 1.52, 0.5)),
    # out of the water, three hoops at 0.60, 0.76 and 0.92, each a note higher, and back in at 1.1
    "enter-narwhal": lambda: mix(*[(level(mallet(57 + i * 5, 0.3)), 0.08 + i * 0.09, 0.2) for i in range(3)], (level(air(0.35, 300, 2200, 0.3)), 0.38, 0.4), *[(level(mallet(n, 1.0)), at, 0.75) for n, at in ((69, 0.604), (76, 0.76), (81, 0.916))], *[(level(mallet(n, 0.7)), at + 0.14, 0.25) for n, at in ((69, 0.604), (76, 0.76), (81, 0.916))],
                                 (level(mallet(33, 0.7)), 1.1, 0.8), (level(air(0.6, 300, 1800, 0.12)), 1.1, 0.5), (level(pad([57, 64, 69, 73], 0.8, 1500)), 1.1, 0.3)),
    # the clock runs back, tick by tick, with him at 0.42, 0.74 and 1.06, and strikes at 1.38
    "enter-chronarch": lambda: mix(*[(level(wood("wooden_01", 1500)), 0.02 + i * 0.08, 0.22) for i in range(16)], *[(level(mallet(n, 0.45)), at, 0.6) for n, at in ((74, 0.42), (71, 0.74), (67, 1.06))], (level(air(1.3, 250, 1600, 0.95)), 0.06, 0.35),
                                   (level(chimes([60, 67, 72, 76], 0.004, 1.0)), 1.38, 0.9), (level(mallet(36, 1.0)), 1.38, 0.8), *[(level(mallet(88 + i % 2 * 4, 0.12)), 1.42 + i * 0.045, 0.2) for i in range(9)]),
    # wings of paper come closer, two cuts at 1.18 and 1.29, a breath, and the paper falls at 1.46
    "enter-tsurumi": lambda: mix((level(whirl(1.1, 9, 20)), 0, 0.5), (level(pad([45, 52, 57, 59, 64], 1.2, 1000)), 0, 0.45), *[(level(rec("sfx1", "paper_01", 3500, 200, seconds=0.09)), 0.72 + i * 0.05, 0.25) for i in range(6)],
                                 (level(air(0.16, 900, 3600, 0.25)), 1.16, 0.5), (level(chimes([88, 95], 0.01, 0.6)), 1.19, 0.3), (level(air(0.16, 700, 3200, 0.25)), 1.27, 0.55), (level(chimes([83, 90], 0.01, 0.6)), 1.3, 0.3),
                                 (level(mallet(31, 1.0)), 1.46, 0.9), (level(pad([57, 64, 69, 71, 76], 0.94, 1700)), 1.46, 0.6), (level(chimes([88, 83, 81, 76], 0.11, 0.6)), 1.56, 0.3)),
    # it rolls in, heavier with every turn, bursts at 1.04, he shakes, and snowflakes ring
    "enter-moonworm": lambda: mix(*[(level(rumble(0.42, 40, 210, 5)), at, 0.5) for at in (0.05, 0.28, 0.52)], (level(rise(0.42, 30, 42)), 0.78, 0.5), *[(level(shot(40 + i * 3, 0.2)), at, 0.24 + i * 0.05) for i, at in enumerate((1.14, 1.30, 1.42, 1.52, 1.60))],
                                 (level(shot(24, 1.1)), 1.72, 1), (level(air(0.7, 260, 2100, 0.08)), 1.72, 0.5), (level(chimes([91, 86, 84, 79], 0.07, 0.8)), 1.80, 0.2), (level(noise(0.7, 70, 420) * (0.55 + 0.45 * np.sin(times(0.7) * 190)) * np.sin(np.pi * times(0.7) / 0.7)), 2.24, 0.75)),
    "enter-koyuki": lambda: mix((level(noise(1.0, 80, 700) * (0.35 + 0.65 * np.sin(np.cumsum(np.linspace(22, 13, RATE)) / RATE) ** 2) * np.linspace(0.15, 1, RATE)), 0.03, 0.8), (level(rise(1.0, 48, 57)), 0.03, 0.25), (level(mallet(34, 0.7)), 1.04, 1), (level(air(0.55, 250, 1900, 0.08)), 1.04, 0.7),
                                (level(whirl(0.5, 11, 11)), 1.2, 0.5), (level(chimes([84, 91, 88, 95, 93, 100], 0.08, 0.7)), 1.44, 0.4), (level(mallet(60, 0.3)), 1.92, 0.35)),
    # --- Mosshara
    # the ground heaves at 0.26 and at 0.84, wood creaks, and leaves and birds go up at 1.1
    "enter-titan": lambda: mix((level(rumble(0.7, 40, 380)), 0.05, 0.6), (level(mallet(30, 0.9)), 0.26, 0.7), (level(rumble(1.1, 40, 420)), 0.7, 0.8), (level(mallet(24, 1.4)), 0.84, 1), *[(level(mallet(45 + i * 4 % 7, 0.2)), 0.42 + i * 0.09, 0.25) for i in range(4)],
                               (level(whirl(0.9, 13, 8)), 1.06, 0.4), (level(pad([43, 50, 55, 59, 62], 1.1, 1100)), 0.9, 0.45), (level(chimes([86, 91, 88, 95], 0.09, 0.4, [0.8, 0.7, 0.6, 0.4])), 1.16, 0.22)),
    # three steps, at 0.38, 0.7 and 1.02, each heavier, and trees that shoot up with them. Then he rears up
    "enter-bear": lambda: mix(*[(level(mallet(34 - i * 4, 0.7 + i * 0.3)), 0.38 + i * 0.32, 0.6 + i * 0.2) for i in range(3)], *[(level(air(0.32, 260, 1500 - i * 200, 0.25)), 0.38 + i * 0.32, 0.3 + i * 0.1) for i in range(3)],
                              *[(level(chimes([n, n + 5, n + 9], 0.035, 0.35)), 0.42 + i * 0.32, 0.25) for i, n in enumerate((67, 62, 57))], (level(rumble(0.8, 50, 460)), 1.08, 0.6), (level(pad([38, 45, 50, 54, 57], 0.95, 900)), 1.0, 0.55)),
    # eleven mushrooms pop up a scale, she turns up at 0.55, and her crown rings at 1.42
    "enter-queen": lambda: mix(*[(level(mallet(n, 0.22)), 0.04 + i * 0.048, 0.4) for i, n in enumerate((64, 67, 69, 71, 74, 76, 79, 81, 83, 86, 88))], (level(whirl(0.85, 7, 11)), 0.55, 0.4), (level(pad([52, 59, 64, 67, 71], 1.5, 1500)), 0.55, 0.5),
                               (level(chimes([83, 88, 91, 95, 100], 0.05, 0.7)), 1.42, 0.5), (level(mallet(40, 0.7)), 1.42, 0.6)),
    # the acorn knocks at 0.24, then a note for each season, and everything rustles down from 1.26 on
    "enter-oak": lambda: mix((level(wood("wooden_02")), 0.24, 0.6), (level(mallet(60, 0.4)), 0.24, 0.5), *[(level(mallet(n, 0.7)), 0.4 + i * 0.2, 0.42) for i, n in enumerate((64, 67, 71, 74, 72))], (level(pad([48, 55, 60, 64, 67], 1.6, 1200)), 0.5, 0.6),
                             (level(whirl(0.8, 11, 5)), 1.24, 0.5), (level(chimes([79, 76, 72, 67, 64], 0.11, 0.6, [0.6, 0.6, 0.7, 0.8, 0.9])), 1.3, 0.35)),
    # hardly anything: glass that hums, one low note as he's seated at 1.2, and it opens
    "enter-sage": lambda: mix((level(pad([55, 62, 67, 71, 74], 2.2, 1600)), 0, 0.7), *[(level(mallet(n, 0.6)), 0.15 + i * 0.27, 0.16) for i, n in enumerate((91, 86, 95, 88))], (level(mallet(43, 1.0)), 1.18, 0.5), (level(chimes([74, 79, 83, 86, 91], 0.09, 0.8)), 1.28, 0.32), (level(air(0.7, 300, 1600, 0.5)), 1.26, 0.2)),
    # four hooves, water from 0.66 on, the rainbow runs up a scale, and it splashes down at 1.02
    "enter-elephant": lambda: mix(*[(level(mallet(41 + i % 2 * 3, 0.3)), 0.13 + i * 0.14, 0.5) for i in range(4)], (level(rise(0.2, 55, 62)), 0.52, 0.25), (level(noise(0.75, 500, 3200) * np.sin(np.pi * np.linspace(0, 1, int(0.75 * RATE))) ** 0.7), 0.66, 0.4),
                                  (level(chimes([72, 74, 76, 79, 81, 84], 0.05, 0.6)), 0.84, 0.4), (level(air(0.4, 400, 2600, 0.15)), 1.02, 0.4), *[(level(mallet(n, 0.25)), 1.04 + i * 0.055, 0.3) for i, n in enumerate((79, 84, 88, 86, 91))]),
    # wind that passes twice as the dragon goes round, a chord that opens as it closes on her at 1.42, and blossoms
    "enter-midori": lambda: mix((level(air(0.68, 200, 1700, 0.55)), 0, 0.5), (level(air(0.72, 240, 2100, 0.6)), 0.58, 0.6), (level(pad([38, 45, 50, 57, 62], 1.6, 900)), 0, 0.6), *[(level(mallet(n, 0.7)), 0.1 + i * 0.21, 0.3) for i, n in enumerate((62, 69, 67, 74, 72, 79))],
                                (level(mallet(26, 1.0)), 1.42, 0.9), (level(pad([50, 57, 62, 66, 69, 74], 1.0, 1700)), 1.36, 0.7), (level(chimes([86, 81, 90, 86, 93, 98], 0.08, 0.6, [1, 0.8, 0.8, 0.6, 0.5, 0.4])), 1.46, 0.4)),
    # a seed drops, a shoot pops up and asks twice, pop at 1.0, he lands at 1.46, and the wind takes the seeds at 1.72
    "enter-wakaba": lambda: mix((level(mallet(76, 0.15)), 0.18, 0.4), (level(mallet(81, 0.12)), 0.32, 0.3), (level(rise(0.14, 60, 72)), 0.36, 0.3), (level(chimes([79, 83], 0.07, 0.25)), 0.52, 0.4), (level(chimes([83, 78], 0.07, 0.25)), 0.72, 0.4),
                                (level(mallet(38, 0.6)), 1.0, 0.8), (level(chimes([67, 72, 76, 79, 84], 0.04, 0.4)), 1.0, 0.45), (level(mallet(45, 0.4)), 1.46, 0.7), (level(chimes([88, 91, 95, 100], 0.03, 0.6)), 1.48, 0.4),
                                (level(pad([55, 60, 64, 67, 72], 1.1, 1600)), 1.15, 0.5), (level(air(0.62, 400, 2800, 0.4)), 1.68, 0.4)),
    # --- Nocthra
    # a dark hum, eleven plates of a shell clack into place, the last one at 1.08 lets the light out
    "enter-eclipse": lambda: mix((level(pad([28, 40, 47, 52], 1.7, 700)), 0, 0.8), *[(level(mallet(45 + i * 7 % 11, 0.2)), 0.42 + i * 0.048, 0.32 + i * 0.02) for i in range(12)], (level(air(0.34, 250, 1600, 0.9)), 0.74, 0.4),
                                 (level(mallet(28, 1.2)), 1.08, 1), (level(rec("rpg", "bookPlace3", 900)), 1.08, 0.5), (level(pad([52, 59, 64, 68, 71], 1.2, 1700)), 1.04, 0.6), (level(chimes([76, 83, 88], 0.08, 0.8)), 1.14, 0.3)),
    # water and a creaking boat, a small bell for each soul, and the lantern shines at 1.54
    "enter-ferry": lambda: mix((level(air(1.9, 140, 800, 0.45)), 0, 0.5), (level(pad([45, 52, 57, 60], 2.1, 1000)), 0, 0.6), (level(rec("rpg", "creak3", 1100)), 0.5, 0.25), (level(mallet(69, 1.2)), 0.12, 0.35),
                               *[(level(mallet(n, 0.5)), 1.2 + i * 0.05, 0.28) for i, n in enumerate((72, 76, 79, 81, 84, 88))], (level(pad([57, 64, 69, 72, 76], 0.9, 1700)), 1.4, 0.7), (level(chimes([81, 88, 93], 0.07, 0.8)), 1.54, 0.4)),
    # a clock strikes twelve, 0.09 apart, silk unwinds, and wings open at 1.24
    "enter-empress": lambda: mix(*[(level(mallet(69 if i % 3 == 2 else 64, 0.45)), 0.16 + i * 0.09, 0.28 + i * 0.025) for i in range(12)], (level(rise(1.1, 40, 52)), 0.08, 0.35), (level(rec("rpg", "cloth1", 3000, 150)), 1.18, 0.5),
                                 (level(air(0.7, 250, 2000, 0.25)), 1.2, 0.55), (level(pad([49, 56, 61, 65, 68], 1.1, 1700)), 1.14, 0.8), (level(chimes([80, 85, 89, 92, 97], 0.06, 0.8)), 1.26, 0.4)),
    # seven times wings and a stolen coin, he lands at 1.14, and his treasure jingles
    "enter-magpie": lambda: mix(*[(level(air(0.13, 500, 2600, 0.5)), 0.27 + i * 0.09, 0.4) for i in range(7)], *[(level(mallet(n, 0.25)), 0.36 + i * 0.09, 0.45) for i, n in enumerate((79, 83, 81, 86, 84, 88, 91))],
                                (level(mallet(40, 0.5)), 1.14, 0.8), (level(pad([55, 62, 67, 71], 0.65, 1600)), 1.1, 0.45), (level(chimes([88, 91, 95, 93, 98, 91, 95], 0.055, 0.4)), 1.16, 0.4)),
    # a heavy book falls at 0.2 and opens, letters tumble out, he pops up at 0.56 and lands at 1.02
    "enter-worm": lambda: mix((level(rec("rpg", "bookPlace3", 1000)), 0.2, 1), (level(mallet(31, 0.6)), 0.2, 0.8), (level(rec("rpg", "bookFlip2", 3000, 100)), 0.36, 0.7), *[(level(mallet(67 + i * 5 % 14, 0.16)), 0.5 + i * 0.05, 0.28) for i in range(10)],
                              (level(rise(0.22, 60, 76)), 0.42, 0.4), (level(mallet(79, 0.3)), 0.62, 0.5), (level(rec("rpg", "bookFlip3", 2600, 100)), 0.8, 0.5), (level(rec("rpg", "bookPlace2", 1100)), 1.02, 0.6), (level(chimes([72, 76, 79, 84], 0.07, 0.5)), 1.04, 0.5)),
    # three beats of a great drum, bones that rattle together, the helmet at 1.44, and the fire at 1.62
    "enter-gasha": lambda: mix(*[(level(mallet(29 + i, 0.8)), at, 0.8 + i * 0.1) for i, at in enumerate((0.14, 0.46, 0.78))], *[(level(rumble(0.4, 50, 400, 9)), at, 0.35) for at in (0.14, 0.46, 0.78)],
                               *[(level(mallet(74 + i * 5 % 9, 0.09)), 0.92 + i * 0.025, 0.35) for i in range(10)], (level(rec("rpg", "metalLatch", 1800)), 1.44, 0.45), (level(mallet(24, 0.9)), 1.62, 1), (level(air(0.75, 150, 1300, 0.15)), 1.6, 0.7), (level(pad([33, 45, 52, 57, 60], 1.0, 1000)), 1.45, 0.8)),
    # something terrible growls at 0.64. Three tiny steps, a tiny jump that lands at 1.68, and at 1.98 the shadow lands too
    "enter-kage": lambda: mix((level(pad([26, 33, 39, 44], 1.2, 500)), 0, 0.9), (level(noise(0.6, 50, 420) * (0.6 + 0.4 * np.sin(times(0.6) * 150)) * np.sin(np.pi * times(0.6) / 0.6)), 0.5, 1), (level(mallet(27, 0.7)), 0.64, 0.7),
                              *[(level(mallet(n, 0.14)), 1.04 + i * 0.12, 0.5) for i, n in enumerate((79, 81, 83))], (level(rise(0.2, 66, 78)), 1.4, 0.35), (level(mallet(84, 0.35)), 1.68, 0.5), (level(chimes([88, 91], 0.06, 0.4)), 1.72, 0.3),
                              (level(mallet(30, 0.6)), 1.98, 0.8), (level(air(0.35, 200, 1200, 0.2)), 1.96, 0.35)),
    # --- the café
    "enter-barista": lambda: mix((level(whirl(1.15, 5, 17)), 0, 0.55), (level(air(1.0, 250, 1500, 0.85)), 0, 0.5), (level(noise(0.8, 900, 2600)), 0.05, 0.16), (level(mallet(38, 0.7)), 0.92, 0.7), (level(air(0.2, 900, 3600, 0.3)), 1.1, 0.7), (level(air(0.22, 700, 3000, 0.3)), 1.22, 0.55),
                                  (level(mallet(50, 1.0)), 1.12, 0.6), (level(chimes([74, 79, 83, 86], 0.07, 0.9)), 1.36, 0.45), (level(air(0.8, 700, 2200, 0.25)), 1.35, 0.25)),
    "enter-golem": lambda: mix((level(rumble(1.3, 45, 260, 0.6)), 0, 0.5), (level(rise(0.95, 38, 62)), 0.05, 0.3), *[(level(rec("sfx2", "sfx100v2_wood_hit_01", 520)), 0.42 + i * 0.075, 0.18 + i * 0.045) for i in range(8)], (level(mallet(57, 0.7)), 0.98, 0.45),
                               (level(shot(24, 0.9)), 1.42, 1), (level(mallet(26, 1.3)), 1.42, 0.9), (level(rumble(0.85, 40, 420)), 1.44, 0.6), (level(pad([45, 52, 57], 0.9, 900)), 1.4, 0.35)),
    "enter-wraith": lambda: mix((level(pad([33, 40, 46], 1.5, 520)), 0, 0.7), (level(mallet(93, 0.8)), 0.16, 0.22), (level(mallet(92, 0.8)), 0.24, 0.2), (level(air(1.0, 180, 900, 0.92)), 0.15, 0.6), (level(air(0.7, 300, 2400, 0.12)), 1.12, 0.8), (level(mallet(34, 1.2)), 1.16, 0.8),
                                (level(pad([46, 53, 58, 61, 65], 1.1, 1300)), 1.14, 0.55), (level(chimes([89, 85, 82, 77], 0.09, 0.9)), 1.3, 0.3)),
    # Echoes of Eternity. Only synthetic air, impacts and resonators. Times follow entrances/echoes.ts.
    "enter-aurelia": lambda: mix((level(air(1.95, 240, 1500, .8)), 0, .55), (level(rise(1.35, 45, 57)), .4, .45),
                                (level(mallet(44, 1)), 1.76, .8), (level(air(.95, 600, 3900, .09)), 1.76, .42)),
    "enter-rhakar": lambda: mix((level(whirl(1.65, 13, 4)), 0, .5), *[(level(rumble(.47, 46, 500, 6)), t, .74) for t in (.22, .65, 1.06)],
                               (level(rise(.62, 39, 28)), 1.23, .74), (level(air(.86, 490, 3300, .12)), 1.76, .4)),
    "enter-veyra": lambda: mix(*[(level(shot(36, .32)), .21+i*.16, .34+i*.05) for i in range(6)],
                              (level(noise(1.42, 160, 780)*np.sin(times(1.42)*37)**2), .38, .25), (level(rumble(.95)), 1.72, .9)),
    "enter-caelion": lambda: mix((level(whirl(1.62, 4, 25)), 0, .37), (level(rise(1.64, 37, 52)), 0, .52),
                                *[(level(mallet(58, .76)), 1.64+i*.09, .8*.61**i) for i in range(5)]),
    "enter-nymara": lambda: mix((level(air(2.78, 95, 720, .5)), 0, .7), (level(whirl(1.4, 3, 12)), 1.3, .35),
                               *[(level(zap(.12)), .48+i*.092, .13) for i in range(10)]),
    "enter-cathedral": lambda: mix((level(rumble(2.6, 40, 220, .7)), 0, .6), (level(rise(1.29, 38, 68)), .36, .43),
                                  (level(shot(24, 1.28)), 1.66, .88), (level(air(.79, 380, 2600, .1)), 1.66, .55)),
    "enter-horizon": lambda: mix((level(air(2.92, 45, 350, .55)), 0, .8), (level(whirl(1.25, 8, 5)), .25, .3),
                                (level(mallet(28, 1.32)), 1.58, .83), (level(air(1.36, 900, 3600, .25)), 1.58, .36)),
    "enter-architect": lambda: mix(*[(level(mallet(42, .29)), .14+i*.122, .5) for i in range(8)],
                                  (level(whirl(.76, 18, 4)), 1.01, .4), (level(rumble(.81, 46, 150)), 1.83, .7)),
    "enter-aeternum": lambda: mix((level(air(3.23, 44, 175, .65)), 0, .78), (level(whirl(2.12, 3, 13)), 0, .38),
                                 (level(rise(1.72, 28, 51)), .44, .54), (level(shot(26, 1.1)), 2.17, .97),
                                 (level(air(1.05, 320, 2400, .08)), 2.17, .38)),
    "enter-herder": lambda: mix((level(pad([48, 55, 60, 64], 2.4, 900)), 0, 0.45), *[(level(rec("sfx2", "sfx100v2_footstep_wood_01", 700)), 0.42 + i * 0.19, 0.22) for i in range(4)], (level(mallet(43, 0.8)), 1.16, 0.6), *[(level(mallet(n, 1.5)), 1.16 + i * 0.17, 0.62 - i * 0.12) for i, n in enumerate((84, 84, 88))],
                                *[(level(mallet(n, 0.7)), at, 0.4) for n, at in ((67, 1.50), (72, 1.64), (76, 1.78), (79, 1.92))], (level(rise(0.32, 55, 79)), 2.2, 0.25), (level(pad([48, 60, 64, 67, 72, 76], 1.0, 2000)), 2.42, 0.75), (level(chimes([84, 88, 91, 96, 100], 0.055, 0.9)), 2.5, 0.5)),
    "dying-star": lambda: mix((level(rise(0.38, 46, 74)), 0, 0.35), (level(shot(22, 1.1)), 0.38, 1), (level(rumble(1.5, 35, 340)), 0.4, 0.6), (level(air(1.2, 260, 1900, 0.1)), 0.4, 0.55), (level(pad([45, 52, 57, 60, 64], 1.7, 1100)), 0.45, 0.45), (level(chimes([88, 84, 81, 76, 72, 69], 0.13, 1.2)), 0.75, 0.28)),
}

EDGE = 0.25
"""Loops have this much of their end before them and of their start after them, so where an mp3 begins doesn't matter."""


def loop(name, x, bitrate, rate=RATE):
    n = int(EDGE * RATE)
    write(name, np.concatenate([x[-n:], x, x[:n]]), bitrate, rate)
    print(f"  loop: {len(x) / RATE:.4f}")


def music(name, start=0.0, seconds=None, bitrate="40k"):
    """All tracks are equally loud. The game fades them in and out. Mono, as two of them are anyway, and small: all assets have to fit in 28 MB."""
    x = read(source(name), 1, start, seconds)
    write(name, x * 0.13 / np.sqrt((x**2).mean()), bitrate, 32000)


def room_loop(name, x, wet=0.5, tail_seconds=0.9, spike=1.3, spike_power=0.6, crossfade=3.0, bitrate="36k"):
    """Adds a soft café room echo, tames sharp spikes, crossfades end into start, and writes a seamless mono loop."""
    t = times(tail_seconds)
    echo = np.random.default_rng(3).standard_normal((len(t), 2)) * (np.exp(-t * 7.7) * np.minimum(1, t / 0.012))[:, None]
    n = len(x) + len(t)
    tail = np.fft.irfft(np.fft.rfft(x, n, axis=0) * np.fft.rfft(echo, n, axis=0), n, axis=0)[:len(x)]
    rms = lambda y: np.sqrt((y**2).mean())
    x = x / rms(x) * (1 - wet) + tail / rms(tail) * wet
    k = RATE // 10
    power = np.sqrt(np.convolve((x**2).mean(1), np.hanning(k) / np.hanning(k).sum(), "same"))
    x = x / np.maximum(1, power / (rms(x) * spike))[:, None] ** spike_power
    k = int(crossfade * RATE)
    fade = np.linspace(0, np.pi / 2, k)[:, None]
    x[:k] = x[:k] * np.sin(fade) + x[-k:] * np.cos(fade)
    x = x[:-k].mean(1)
    x = x * 0.08 / rms(x)
    # softly catch brief ceramic clink transients so nothing clips or startles
    x = 0.85 * np.tanh(x / 0.85)
    loop(name, x, bitrate, 32000)


def counter_clip(start, seconds):
    """One soft, warm ceramic cup/saucer sound from behind the counter, muffled with café room echo."""
    x = band(read(source("cafe-counter"), 1, start=start, seconds=seconds)[:, 0], 180, 2400)
    fade = min(len(x) // 4, int(0.03 * RATE))
    x[:fade] *= np.linspace(0, 1, fade)
    x[-fade:] *= np.linspace(1, 0, fade) ** 1.5
    return far(x, high=2100, wet=0.45, seconds=0.75)


def cafe_chatter():
    """Warm, distant indoor conversation murmur — no dishes, and softened so no words can be made out."""
    x = band(read(source("cafe-chatter"), 2, start=5.0, seconds=51.0), 140, 3200)
    room_loop("cafe-chatter", x, wet=0.55, tail_seconds=0.95, spike=1.3, spike_power=0.6)


if __name__ == "__main__":
    LONG = {
        "music-1": lambda: music("music-1"),
        "music-2": lambda: music("music-2"),
        "music-3": lambda: music("music-3", 0.28, 143),
        "home-music-1": lambda: music("home-music-1", 0.0, 65.1, "32k"),
        "home-music-2": lambda: music("home-music-2", 0.0, 108.0, "32k"),
        "cafe-chatter": cafe_chatter,
    }
    for name in sys.argv[1:] or [*LONG, *SOUNDS]:
        if name in LONG:
            LONG[name]()
        else:
            write(name, level(SOUNDS[name]()))
