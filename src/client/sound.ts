import { chatterLevel, counterMix } from "./ambience.js";
import { PACKED, loadPack } from "./pack.js";
import { AMBIENT_IN_MATCH, CAFE_CHATTER, CAFE_COUNTER, CHANNELS, FADE, MUSIC, SOUNDS, type Channel, type Playlist, type Scene, type Sound, type SoundId } from "./soundConfig.js";

/** Plays what's listed in `soundConfig.ts`: sounds and loops go through their channel, then through "master". */
const SETTINGS = "moonhold-sound";
const channels = Object.keys(CHANNELS) as Channel[];

/** `mix` 3 is since the default volumes were tuned (music 15%, café 5%, buttons 15%). */
interface Settings { volumes: Record<Channel, number>; muted: boolean; mix?: number; }
/** Storage can be blocked where the game is embedded; then it starts with the usual volumes. */
function loadSettings(): Settings {
  let saved: Partial<Settings> | null = null;
  try { saved = JSON.parse(localStorage.getItem(SETTINGS)); } catch { /* blocked */ }
  // all volumes are saved together, so old defaults were saved by whoever moved any slider
  if (saved?.volumes && (saved.mix ?? 0) < 3) {
    if (saved.volumes.ambience === 0.13 || saved.volumes.ambience === 0.1) { delete saved.volumes.ambience; }
    if (saved.volumes.music === 0.18) { delete saved.volumes.music; }
    if (saved.volumes.ui === 0.18) { delete saved.volumes.ui; }
  }
  const volumes = Object.fromEntries(channels.map((id) => {
    const volume = saved?.volumes?.[id];
    return [id, typeof volume === "number" ? Math.max(0, Math.min(1, volume)) : CHANNELS[id].volume];
  })) as Record<Channel, number>;
  return { volumes, muted: saved?.muted === true, mix: 3 };
}

function createAudioManager() {
  const settings = loadSettings();
  let context: AudioContext | null = null;
  let gains: Record<Channel, GainNode> = null;
  /** Between the music and its channel: goes down while something special plays. */
  let ducking: GainNode = null;
  let duckedUntil = 0, duckedTo = 1;
  let scene: Scene = "cafe";
  let playlist: Playlist = "cafe";
  let musicOutput: GainNode | null = null;
  let musicRun = 0;
  let activeTrack: { source: AudioBufferSourceNode; gain: GainNode } | null = null;
  let counterBus: { gain: GainNode; pan: StereoPannerNode; filter: BiquadFilterNode } | null = null;
  let chatterLoop: { gain: GainNode } | null = null;
  let ambienceState: { counter: { x: number; z: number } | null; players: number } = { counter: { x: 0, z: 0 }, players: 0 };
  let lastCounter: { active: boolean; gain: number; pan: number; cutoff: number } | null = null;
  let lastChatter: { gain: number } | null = null;
  const buffers = new Map<string, AudioBuffer>();
  /** When each sound last started and which file it was. */
  const last = new Map<SoundId, { at: number; file: string }>();

  const glide = (param: AudioParam, to: number, seconds: number) => {
    const now = context.currentTime;
    param.cancelScheduledValues(now);
    param.setTargetAtTime(to, now, Math.max(0.01, seconds / 3));
  };
  /** Nothing is heard while the page is in the background. */
  const loudness = (id: Channel) => (id === "master" && (settings.muted || document.hidden) ? 0 : settings.volumes[id]);
  function applyVolumes(seconds = 0.1) {
    if (!context) { return; }
    for (const id of channels) { glide(gains[id].gain, loudness(id), seconds); }
  }

  async function decode(file: string) {
    const response = await fetch(`assets/sound/${file}.mp3`);
    if (!response.ok) { throw new Error(`${file}.mp3: ${response.status}`); }
    return context.decodeAudioData(await response.arrayBuffer());
  }
  // a missing file is only a missing sound
  const missing = (e: unknown): undefined => { console.warn("No sound:", e); };

  function fadeOutActiveTrack(seconds: number) {
    const current = activeTrack;
    activeTrack = null;
    if (!current || !context) { return; }
    current.source.onended = null;
    const now = context.currentTime;
    current.gain.gain.cancelScheduledValues(now);
    current.gain.gain.setValueAtTime(current.gain.gain.value, now);
    current.gain.gain.linearRampToValueAtTime(0, now + seconds);
    try { current.source.stop(now + seconds + 0.05); } catch { /* already stopped */ }
    current.source.onended = () => { current.gain.disconnect(); };
  }

  /** Plays a track from `list`, then the next. Only one is kept in memory, since they're large; it plays again if the next can't be loaded. */
  async function playMusic(list: Playlist, track: number, run: number, before?: AudioBuffer) {
    const tracks = MUSIC.playlists[list];
    const { fadeIn, fadeOut, pause } = MUSIC;
    const buffer = await decode(tracks[track]).catch(missing) ?? before;
    if (!buffer || !musicOutput || run !== musicRun) { return; }
    const at = context.currentTime + (before ? pause : 0), end = at + buffer.duration;
    const inSec = Math.min(fadeIn, buffer.duration / 3), outSec = Math.min(fadeOut, buffer.duration / 3);
    const gain = new GainNode(context, { gain: 0 });
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(1, at + inSec);
    gain.gain.setValueAtTime(1, end - outSec);
    gain.gain.linearRampToValueAtTime(0, end);
    const source = new AudioBufferSourceNode(context, { buffer });
    source.connect(gain).connect(musicOutput);
    activeTrack = { source, gain };
    source.onended = () => {
      gain.disconnect();
      if (activeTrack?.source === source) { activeTrack = null; }
      if (run === musicRun) { playMusic(list, (track + 1) % tracks.length, run, buffer); }
    };
    source.start(at);
  }
  function startMusic() {
    musicOutput = new GainNode(context, { gain: MUSIC[scene] });
    musicOutput.connect(ducking);
    const tracks = MUSIC.playlists[playlist];
    playMusic(playlist, Math.floor(Math.random() * tracks.length), ++musicRun);
  }

  function applyCounter(seconds?: number) {
    if (!counterBus || !context) { return; }
    const sceneGain = scene === "cafe" ? CAFE_COUNTER.cafe : CAFE_COUNTER.match;
    const active = ambienceState.counter !== null;
    const mix = active ? counterMix(ambienceState.counter) : { gain: 0, pan: lastCounter?.pan ?? 0, cutoff: CAFE_COUNTER.cutoffFar };
    const gain = active ? sceneGain * mix.gain : 0;
    const changed = !lastCounter || lastCounter.active !== active
      || Math.abs(gain - lastCounter.gain) > 0.002
      || Math.abs(mix.pan - lastCounter.pan) > 0.005
      || Math.abs(mix.cutoff - lastCounter.cutoff) > 15;
    if (!changed && seconds === undefined) { return; }
    const fade = seconds ?? (lastCounter && lastCounter.active !== active ? FADE.scene : FADE.move);
    lastCounter = { active, gain, pan: mix.pan, cutoff: mix.cutoff };
    glide(counterBus.gain.gain, gain, fade);
    glide(counterBus.pan.pan, mix.pan, fade);
    glide(counterBus.filter.frequency, mix.cutoff, fade);
  }

  function applyChatter(seconds?: number) {
    if (!chatterLoop || !context) { return; }
    const sceneGain = scene === "cafe" ? CAFE_CHATTER.cafe : CAFE_CHATTER.match;
    const gain = sceneGain * chatterLevel(ambienceState.players);
    const changed = !lastChatter || Math.abs(gain - lastChatter.gain) > 0.002;
    if (!changed && seconds === undefined) { return; }
    const fade = seconds ?? FADE.crowd;
    lastChatter = { gain };
    glide(chatterLoop.gain.gain, gain, fade);
  }

  function initCounterBus() {
    const filter = new BiquadFilterNode(context, { type: "lowpass", frequency: CAFE_COUNTER.cutoffNear, Q: 0.7 });
    const pan = new StereoPannerNode(context, { pan: 0 });
    const gain = new GainNode(context, { gain: 0 });
    filter.connect(pan).connect(gain).connect(gains.ambience);
    counterBus = { gain, pan, filter };
    lastCounter = null;
    applyCounter(0.05);
  }

  async function startCafeChatter() {
    const buffer = await decode(CAFE_CHATTER.file);
    const loopStart = Math.max(0, (buffer.duration - CAFE_CHATTER.seconds) / 2);
    const source = new AudioBufferSourceNode(context, { buffer, loop: true, loopStart, loopEnd: loopStart + CAFE_CHATTER.seconds });
    const gain = new GainNode(context, { gain: 0 });
    source.connect(gain).connect(gains.ambience);
    source.start(0, loopStart);
    chatterLoop = { gain };
    lastChatter = null;
    applyChatter(FADE.start);
  }

  function start() {
    context = new AudioContext();
    // many blows at once stay soft
    const limiter = new DynamicsCompressorNode(context, { threshold: -14, ratio: 8, attack: 0.004, release: 0.2 });
    limiter.connect(context.destination);
    const master = new GainNode(context, { gain: loudness("master") });
    master.connect(limiter);
    gains = Object.fromEntries(channels.map((id) => {
      if (id === "master") { return [id, master]; }
      const gain = new GainNode(context, { gain: loudness(id) });
      gain.connect(master);
      return [id, gain];
    })) as Record<Channel, GainNode>;
    ducking = new GainNode(context);
    ducking.connect(gains.music);
    initCounterBus();
    // the short ones first. The built client has them in one file
    const files = new Set(Object.values(SOUNDS).flatMap(({ files }) => files));
    (PACKED ? loadPack("assets/sound/short.bin") : Promise.resolve(new Map<string, ArrayBuffer>()))
      .then((short) => Promise.all([...files].map((file) => {
        const bytes = short.get(`${file}.mp3`);
        return (bytes ? context.decodeAudioData(bytes) : decode(file)).then((buffer) => { buffers.set(file, buffer); }, missing);
      })))
      .catch(missing)
      .then(() => {
        startMusic();
        startCafeChatter().catch(missing);
      });
  }

  function duck({ to, seconds }: { to: number; seconds: number }) {
    const now = context.currentTime;
    if (now < duckedUntil) { to = Math.min(to, duckedTo); }
    duckedTo = to;
    duckedUntil = Math.max(duckedUntil, now + seconds);
    ducking.gain.cancelScheduledValues(now);
    ducking.gain.setTargetAtTime(to, now, 0.08);
    ducking.gain.setTargetAtTime(1, duckedUntil, 0.5);
  }

  return {
    /** Browsers only allow sound after a click or a key. */
    allow() {
      const wake = () => {
        if (!context) { start(); }
        if (context.state !== "running") { context.resume().catch(() => {}); }
      };
      for (const type of ["pointerdown", "pointerup", "keydown"]) { addEventListener(type, wake, true); }
      document.addEventListener("visibilitychange", () => applyVolumes(0.6));
    },

    /** How long a sound can take, 0 before it's loaded. */
    seconds: (id: SoundId) => Math.max(...SOUNDS[id].files.map((file) => buffers.get(file)?.duration ?? 0)),

    /**
     * `volume` is on top of the sound's own, `delay` in seconds, and `pitch` 2 is an octave higher. `pan` is where it starts
     * and ends, -1 left to 1 right. Returns what fades it out before it's over.
     */
    play(id: SoundId, { volume = 1, delay = 0, pitch = 1, pan }: { volume?: number; delay?: number; pitch?: number; pan?: [number, number] } = {}): () => void {
      const nothing = () => {};
      if (context?.state !== "running" || volume <= 0 || loudness("master") === 0) { return nothing; }
      if (id === "counter" && (!ambienceState.counter || !counterBus)) { return nothing; }
      const sound: Sound = SOUNDS[id];
      const at = context.currentTime + delay, before = last.get(id);
      if (before && Math.abs(at - before.at) < (sound.gap ?? 0.05)) { return nothing; }
      const choices = sound.files.filter((file) => buffers.has(file) && (file !== before?.file || sound.files.length === 1));
      const file = choices[Math.floor(Math.random() * choices.length)];
      if (!file) { return nothing; }
      last.set(id, { at, file });
      const source = new AudioBufferSourceNode(context, { buffer: buffers.get(file), playbackRate: pitch * (1 + (Math.random() * 2 - 1) * (sound.vary ?? 0)) });
      const gain = new GainNode(context, { gain: sound.volume * volume * (id !== "counter" && sound.every && scene === "match" ? AMBIENT_IN_MATCH : 1) });
      source.connect(gain);
      if (id === "counter") {
        gain.connect(counterBus.filter);
      } else if (pan) {
        const panner = new StereoPannerNode(context, { pan: pan[0] });
        panner.pan.setValueAtTime(pan[0], at);
        panner.pan.linearRampToValueAtTime(pan[1], at + source.buffer.duration);
        gain.connect(panner).connect(gains[sound.channel]);
      } else { gain.connect(gains[sound.channel]); }
      source.start(at);
      if (sound.duck) { duck(sound.duck); }
      return () => { glide(gain.gain, 0, 0.25); };
    },

    /** Fades the music and the café to how loud they are there. */
    setScene(next: Scene) {
      if (scene === next) { return; }
      scene = next;
      if (musicOutput && context) { glide(musicOutput.gain, MUSIC[next], FADE.scene); }
      applyCounter(FADE.scene);
      applyChatter(FADE.scene);
    },

    /** Switches between café and personal room music with a smooth fade. */
    setMusic(next: Playlist) {
      if (playlist === next) { return; }
      playlist = next;
      if (!musicOutput || !context) { return; }
      const run = ++musicRun;
      fadeOutActiveTrack(FADE.scene);
      const tracks = MUSIC.playlists[next];
      playMusic(next, Math.floor(Math.random() * tracks.length), run);
    },

    /** Updates spatial counter audio (`counter: null` outside the café) and crowd chatter for `players` guests. */
    setAmbience(next: { counter: { x: number; z: number } | null; players: number }) {
      ambienceState = { counter: next.counter ? { x: next.counter.x, z: next.counter.z } : null, players: next.players };
      applyCounter();
      applyChatter();
    },

    volume: (id: Channel) => settings.volumes[id],
    isMuted: () => settings.muted,
    set(change: { muted: boolean } | { channel: Channel; volume: number }) {
      if ("muted" in change) { settings.muted = change.muted; } else { settings.volumes[change.channel] = change.volume; }
      applyVolumes();
      try { localStorage.setItem(SETTINGS, JSON.stringify(settings)); } catch { /* blocked */ }
    },
  };
}

export const audio = createAudioManager();
