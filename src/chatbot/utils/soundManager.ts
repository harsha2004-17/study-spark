export interface SoundManagerInterface {
  setEnabled: (enabled: boolean) => void;
  isEnabled: () => boolean;
  toggleMute: () => boolean;
  playSendSound: () => void;
  playResponseSound: () => void;
  playClickSound: () => void;
}

class SoundManager implements SoundManagerInterface {
  private enabled: boolean = true;
  private audioCtx: AudioContext | null = null;
  private volume: number = 0.2; // Default volume set to 20%

  constructor() {
    try {
      const saved = localStorage.getItem('quizforge_chat_sound');
      this.enabled = saved !== 'false';
    } catch {
      this.enabled = true;
    }
  }

  private initAudio() {
    if (!this.audioCtx) {
      // @ts-ignore
      const AudioContextClass = window.AudioContext || window.webkitAudioContext;
      if (AudioContextClass) {
        this.audioCtx = new AudioContextClass();
      }
    }
    // Resume context if suspended (required due to browser autoplay policies)
    if (this.audioCtx && this.audioCtx.state === 'suspended') {
      this.audioCtx.resume().catch(() => {
        // Fail silently
      });
    }
  }

  setEnabled(enabled: boolean) {
    this.enabled = enabled;
    try {
      localStorage.setItem('quizforge_chat_sound', String(enabled));
    } catch {}
  }

  isEnabled(): boolean {
    return this.enabled;
  }

  toggleMute() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  // Synthesize soft tactile tap (Send sound: 40-80ms duration)
  playSendSound() {
    if (!this.enabled) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gainNode = this.audioCtx.createGain();

      osc.connect(gainNode);
      gainNode.connect(this.audioCtx.destination);

      // Soft tactile pop frequency envelope: drop 350Hz -> 100Hz
      osc.type = 'sine';
      osc.frequency.setValueAtTime(350, this.audioCtx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(100, this.audioCtx.currentTime + 0.05);

      gainNode.gain.setValueAtTime(this.volume, this.audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.05);

      osc.start(this.audioCtx.currentTime);
      osc.stop(this.audioCtx.currentTime + 0.06);
    } catch (err) {
      // Fail silently
    }
  }

  // Synthesize gentle glass chime (Response Complete: 100-200ms duration)
  playResponseSound() {
    if (!this.enabled) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const now = this.audioCtx.currentTime;

      // Play C5 (523.25Hz) and E5 (659.25Hz) chime harmony
      const freqs = [523.25, 659.25];
      freqs.forEach((freq, idx) => {
        const osc = this.audioCtx!.createOscillator();
        const gainNode = this.audioCtx!.createGain();

        osc.connect(gainNode);
        gainNode.connect(this.audioCtx!.destination);

        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, now + idx * 0.02); // staggered start

        // Soft chime envelope: fast attack, slow decay over 180ms
        gainNode.gain.setValueAtTime(0, now);
        gainNode.gain.linearRampToValueAtTime(this.volume * 0.5, now + 0.01 + idx * 0.02);
        gainNode.gain.exponentialRampToValueAtTime(0.001, now + 0.18 + idx * 0.02);

        osc.start(now + idx * 0.02);
        osc.stop(now + 0.2 + idx * 0.02);
      });
    } catch (err) {
      // Fail silently
    }
  }

  // Synthesize subtle UI tick (Button Click: 15-30ms duration)
  playClickSound() {
    if (!this.enabled) return;
    try {
      this.initAudio();
      if (!this.audioCtx) return;

      const osc = this.audioCtx.createOscillator();
      const gainNode = this.audioCtx.createGain();

      osc.connect(gainNode);
      gainNode.connect(this.audioCtx.destination);

      osc.type = 'sine';
      osc.frequency.setValueAtTime(800, this.audioCtx.currentTime);

      gainNode.gain.setValueAtTime(this.volume * 0.6, this.audioCtx.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.001, this.audioCtx.currentTime + 0.02);

      osc.start(this.audioCtx.currentTime);
      osc.stop(this.audioCtx.currentTime + 0.03);
    } catch (err) {
      // Fail silently
    }
  }
}

export const soundManager = new SoundManager();
