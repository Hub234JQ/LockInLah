class PhoneAudioCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.phase = 0;
    this.sum = 0;
    this.count = 0;
    this.offset = 0;
    this.frame = new Int16Array(1600);
  }

  process(inputs) {
    const samples = inputs[0][0];
    if (!samples) return true;
    for (const sample of samples) {
      this.sum += sample;
      this.count++;
      this.phase += 16000;
      if (this.phase < sampleRate) continue;
      this.phase -= sampleRate;
      const value = Math.min(1, Math.max(-1, this.sum / this.count));
      this.frame[this.offset++] = Math.round(value * (value < 0 ? 32768 : 32767));
      this.sum = 0;
      this.count = 0;
      if (this.offset === this.frame.length) {
        this.port.postMessage(this.frame.buffer, [this.frame.buffer]);
        this.frame = new Int16Array(1600);
        this.offset = 0;
      }
    }
    return true;
  }
}

registerProcessor('phone-audio-capture', PhoneAudioCapture);
