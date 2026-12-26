/**
 * How loud a person is right now, 0 to 1, from the stream we already have.
 *
 * The sound is only measured, never played from here (the tile's <video> does that). One
 * AudioContext for all: browsers allow only a few.
 */
let shared: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (shared) return shared;
  if (typeof window === "undefined" || !window.AudioContext) return null;
  const context = new AudioContext();
  shared = context;
  // Somebody who has not clicked yet may not measure sound: start at their first click.
  const resume = () => {
    if (context.state === "suspended") void context.resume().catch(() => {});
  };
  resume();
  window.addEventListener("pointerdown", resume);
  window.addEventListener("keydown", resume);
  return context;
}

export interface VoiceMeter {
  read: () => number;
  stop: () => void;
}

export function createVoiceMeter(stream: MediaStream): VoiceMeter {
  const context = getContext();
  let trackId: string | null = null;
  let source: MediaStreamAudioSourceNode | null = null;
  let analyser: AnalyserNode | null = null;
  const samples = new Float32Array(1024);

  const stop = () => {
    source?.disconnect();
    source = null;
    analyser = null;
    trackId = null;
  };

  const read = () => {
    // Camera and mic changes can swap the track inside the same stream.
    const track = stream.getAudioTracks()[0];
    if (!context || !track || track.readyState === "ended") {
      stop();
      return 0;
    }
    if (track.id !== trackId) {
      stop();
      trackId = track.id;
      analyser = context.createAnalyser();
      analyser.fftSize = samples.length;
      source = context.createMediaStreamSource(new MediaStream([track]));
      source.connect(analyser);
    }
    if (!analyser) return 0;
    analyser.getFloatTimeDomainData(samples);
    let sum = 0;
    for (const sample of samples) sum += sample * sample;
    // Speech is quiet as a number (about 0.02 to 0.15): lift it, softly at the top.
    return Math.min(1, Math.sqrt(Math.sqrt(sum / samples.length) * 5));
  };

  return { read, stop };
}

/** Above this it is a voice, not the room's hum. */
export const TALKING_LEVEL = 0.3;
