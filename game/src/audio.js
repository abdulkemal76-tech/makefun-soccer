// audio.js — every sound in the game is synthesized with WebAudio; there
// are no audio files and no network requests. A short dusk melody loops
// quietly under the match and can be muted with the M key.

export class KampungAudio {
  constructor() {
    this.context = null;
    this.master = null;
    this.musicGain = null;
    this.musicOn = true;
    this.sfxOn = true;
    this.musicTimer = null;
    this.musicStep = 0;
  }

  // AudioContext may only start after a user gesture, so init() is called
  // from the first key or click, never on page load.
  init() {
    if (this.context) {
      if (this.context.state === 'suspended') void this.context.resume();
      return;
    }
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) return;
    this.context = new AudioContextClass();
    this.master = this.context.createGain();
    this.master.gain.value = 0.55;
    this.master.connect(this.context.destination);
    this.musicGain = this.context.createGain();
    this.musicGain.gain.value = 0.16;
    this.musicGain.connect(this.master);
    this.startDuskMelody();
  }

  toggleMusic() {
    this.musicOn = !this.musicOn;
    if (this.musicGain) this.musicGain.gain.value = this.musicOn ? 0.16 : 0;
    return this.musicOn;
  }

  // A slow, warm pentatonic line that feels like dusk in the kampung:
  // C - E - G - A - D, one soft plucked note at a time.
  startDuskMelody() {
    const notes = [261.63, 329.63, 392.0, 440.0, 587.33, 440.0, 392.0, 329.63];
    const playStep = () => {
      if (!this.context) return;
      const freq = notes[this.musicStep % notes.length];
      this.musicStep += 1;
      this.pluck(freq, 1.4, 'sine');
      this.pluck(freq / 2, 1.6, 'triangle');
      this.musicTimer = window.setTimeout(playStep, 620);
    };
    playStep();
  }

  pluck(freq, seconds, type) {
    if (!this.context || !this.master) return;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = type;
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, this.context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.5, this.context.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, this.context.currentTime + seconds);
    osc.connect(gain);
    gain.connect(this.musicGain);
    osc.start();
    osc.stop(this.context.currentTime + seconds + 0.05);
  }

  // Short percussive thump for a kick: a sine burst pitched down fast.
  kick(power = 1) {
    if (!this.context || !this.master || !this.sfxOn) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(170 + 90 * power, t);
    osc.frequency.exponentialRampToValueAtTime(55, t + 0.12);
    gain.gain.setValueAtTime(0.7 * power, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.2);
  }

  // The referee's whistle: two quick peeps, or one long blast for full time.
  whistle(long = false) {
    if (!this.context || !this.master || !this.sfxOn) return;
    const t0 = this.context.currentTime;
    const peeps = long ? [[0, 0.9]] : [[0, 0.16], [0.22, 0.16]];
    for (const [offset, length] of peeps) {
      const osc = this.context.createOscillator();
      const gain = this.context.createGain();
      osc.type = 'square';
      osc.frequency.value = 2350;
      gain.gain.setValueAtTime(0.0001, t0 + offset);
      gain.gain.exponentialRampToValueAtTime(0.12, t0 + offset + 0.02);
      gain.gain.setValueAtTime(0.12, t0 + offset + length - 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + offset + length);
      osc.connect(gain);
      gain.connect(this.master);
      osc.start(t0 + offset);
      osc.stop(t0 + offset + length + 0.02);
    }
  }

  // The crowd roars when the ball crosses the line: filtered noise swelling
  // up, then fading, with a few high cheers on top.
  cheer() {
    if (!this.context || !this.master || !this.sfxOn) return;
    const t = this.context.currentTime;
    const length = Math.floor(this.context.sampleRate * 1.6);
    const buffer = this.context.createBuffer(1, length, this.context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < length; i += 1) {
      const envelope = Math.sin((i / length) * Math.PI);
      data[i] = (Math.random() * 2 - 1) * envelope * 0.5;
    }
    const noise = this.context.createBufferSource();
    noise.buffer = buffer;
    const filter = this.context.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.value = 900;
    filter.Q.value = 0.6;
    const gain = this.context.createGain();
    gain.gain.setValueAtTime(0.9, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.6);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(this.master);
    noise.start(t);
  }

  // A soft thud when a tackle lands, and a low drum when rain starts.
  thud() {
    if (!this.context || !this.master || !this.sfxOn) return;
    const t = this.context.currentTime;
    const osc = this.context.createOscillator();
    const gain = this.context.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(120, t);
    osc.frequency.exponentialRampToValueAtTime(40, t + 0.1);
    gain.gain.setValueAtTime(0.5, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.14);
    osc.connect(gain);
    gain.connect(this.master);
    osc.start(t);
    osc.stop(t + 0.18);
  }
}
