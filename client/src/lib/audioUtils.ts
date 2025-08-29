export class AudioTuner {
  private audioContext: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private microphone: MediaStreamAudioSourceNode | null = null;
  private dataArray: Float32Array | null = null;
  private isListening = false;

  async initialize(): Promise<void> {
    try {
      this.audioContext = new AudioContext();
      this.analyser = this.audioContext.createAnalyser();
      this.analyser.fftSize = 8192;
      this.dataArray = new Float32Array(this.analyser.frequencyBinCount);

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      this.microphone = this.audioContext.createMediaStreamSource(stream);
      this.microphone.connect(this.analyser);
    } catch (error) {
      throw new Error('Failed to initialize audio tuner: ' + (error as Error).message);
    }
  }

  startListening(onFrequencyDetected: (frequency: number, note: string, cents: number) => void): void {
    if (!this.analyser || !this.dataArray) {
      throw new Error('Audio tuner not initialized');
    }

    this.isListening = true;
    const detectFrequency = () => {
      if (!this.isListening || !this.analyser || !this.dataArray) return;

      this.analyser.getFloatFrequencyData(this.dataArray);
      const frequency = this.findFundamentalFrequency(this.dataArray);
      
      if (frequency > 0) {
        const note = this.frequencyToNote(frequency);
        const cents = this.getCentsOffset(frequency);
        onFrequencyDetected(frequency, note, cents);
      }

      requestAnimationFrame(detectFrequency);
    };

    detectFrequency();
  }

  stopListening(): void {
    this.isListening = false;
  }

  private findFundamentalFrequency(frequencyData: Float32Array): number {
    const sampleRate = this.audioContext?.sampleRate || 44100;
    const nyquist = sampleRate / 2;
    const binSize = nyquist / frequencyData.length;

    // Find the peak frequency
    let maxIndex = 0;
    let maxValue = -Infinity;

    // Look for frequencies between 80Hz and 2000Hz (musical range)
    const minBin = Math.floor(80 / binSize);
    const maxBin = Math.floor(2000 / binSize);

    for (let i = minBin; i < maxBin && i < frequencyData.length; i++) {
      if (frequencyData[i] > maxValue) {
        maxValue = frequencyData[i];
        maxIndex = i;
      }
    }

    return maxIndex * binSize;
  }

  private frequencyToNote(frequency: number): string {
    const A4 = 440;
    const noteNames = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
    
    const semitoneOffset = Math.round(12 * Math.log2(frequency / A4));
    const noteIndex = (semitoneOffset + 9 + 12 * 10) % 12; // +9 because A is the 9th note
    const octave = Math.floor((semitoneOffset + 9) / 12) + 4;
    
    return noteNames[noteIndex] + octave;
  }

  private getCentsOffset(frequency: number): number {
    const A4 = 440;
    const semitones = 12 * Math.log2(frequency / A4);
    const nearestSemitone = Math.round(semitones);
    return Math.round((semitones - nearestSemitone) * 100);
  }

  destroy(): void {
    this.stopListening();
    if (this.microphone) {
      this.microphone.disconnect();
    }
    if (this.audioContext) {
      this.audioContext.close();
    }
  }
}

export class FrequencyPlayer {
  private audioContext: AudioContext | null = null;
  private oscillator: OscillatorNode | null = null;
  private gainNode: GainNode | null = null;
  private isPlaying = false;

  async initialize(): Promise<void> {
    this.audioContext = new AudioContext();
    this.gainNode = this.audioContext.createGain();
    this.gainNode.connect(this.audioContext.destination);
    this.gainNode.gain.value = 0.1; // Low volume
  }

  async playFrequency(frequency: number, duration: number = 2000): Promise<void> {
    if (!this.audioContext || !this.gainNode) {
      await this.initialize();
    }

    if (this.isPlaying) {
      this.stop();
    }

    this.oscillator = this.audioContext!.createOscillator();
    this.oscillator.connect(this.gainNode!);
    this.oscillator.frequency.value = frequency;
    this.oscillator.type = 'sine';

    this.isPlaying = true;
    this.oscillator.start();

    setTimeout(() => {
      this.stop();
    }, duration);
  }

  stop(): void {
    if (this.oscillator && this.isPlaying) {
      this.oscillator.stop();
      this.oscillator.disconnect();
      this.oscillator = null;
      this.isPlaying = false;
    }
  }

  destroy(): void {
    this.stop();
    if (this.audioContext) {
      this.audioContext.close();
    }
  }
}
