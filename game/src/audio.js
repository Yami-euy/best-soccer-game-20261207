// Synthesised sound with plain WebAudio: no audio files, nothing fetched. A whistle is two
// short square-wave bursts, a kick is a low sine thump, and the crowd is looped filtered noise
// whose gain follows the crowd excitement. Everything is a no-op until the first user gesture
// creates the audio context, so headless screenshot runs stay silent and never throw.

export function createAudio() {
  let context = null;
  let crowdGain = null;
  let crowdSource = null;

  function ensure() {
    if (context) return true;
    try {
      const AudioContext = window.AudioContext || window.webkitAudioContext;
      if (!AudioContext) return false;
      context = new AudioContext();
      const buffer = context.createBuffer(1, context.sampleRate * 2, context.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < data.length; i += 1) data[i] = Math.random() * 2 - 1;
      crowdSource = context.createBufferSource();
      crowdSource.buffer = buffer;
      crowdSource.loop = true;
      const filter = context.createBiquadFilter();
      filter.type = 'bandpass';
      filter.frequency.value = 900;
      filter.Q.value = 0.6;
      crowdGain = context.createGain();
      crowdGain.gain.value = 0.0;
      crowdSource.connect(filter).connect(crowdGain).connect(context.destination);
      crowdSource.start();
    } catch {
      context = null;
      return false;
    }
    return true;
  }

  function tone(frequency, seconds, type, volume, when = 0) {
    if (!ensure()) return;
    const start = context.currentTime + when;
    const oscillator = context.createOscillator();
    const gain = context.createGain();
    oscillator.type = type;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume, start);
    gain.gain.exponentialRampToValueAtTime(0.001, start + seconds);
    oscillator.connect(gain).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + seconds + 0.05);
  }

  return {
    /** Call from any user gesture so later sounds are allowed to play. */
    unlock() {
      if (ensure() && context.state === 'suspended') context.resume().catch(() => {});
    },
    whistle(long) {
      tone(2350, 0.16, 'square', 0.08);
      tone(2350, long ? 0.55 : 0.16, 'square', 0.08, 0.2);
      if (long) tone(2350, 0.5, 'square', 0.08, 0.8);
    },
    kick(power) {
      tone(120 + power * 60, 0.12, 'sine', 0.22);
      tone(70, 0.1, 'triangle', 0.14);
    },
    bounce() {
      tone(190, 0.06, 'sine', 0.08);
    },
    /** Crowd level 0..1: a low murmur that swells into a cheer after a goal. */
    setCrowd(level) {
      if (!ensure() || !crowdGain) return;
      const target = 0.015 + level * 0.16;
      crowdGain.gain.setTargetAtTime(target, context.currentTime, 0.25);
    },
  };
}
