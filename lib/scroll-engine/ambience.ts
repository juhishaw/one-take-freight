import type { Frame } from "./engine";
import { clamp, span } from "./math";

/** Engine hum and sea wash, generated live. Nothing is created until the visitor turns sound on. */
export class Ambience {
  private ctx?: AudioContext;
  private master?: GainNode;
  private engine?: { gain: GainNode; tone: BiquadFilterNode; oscillators: OscillatorNode[] };
  private sea?: GainNode;
  private on = false;

  toggle(on: boolean) {
    this.on = on;
    if (on && !this.ctx) this.build();
    if (on) void this.ctx?.resume();
    if (this.ctx && this.master) this.master.gain.setTargetAtTime(on ? 0.5 : 0, this.ctx.currentTime, 0.15);
  }

  update({ progress, speed }: Frame) {
    if (!this.on || !this.ctx || !this.engine || !this.sea) return;
    const now = this.ctx.currentTime;
    const push = clamp(speed / 2.5);
    const atSea = span(progress, 0.76, 0.92);
    this.engine.gain.gain.setTargetAtTime((0.1 + push * 0.22) * (1 - atSea * 0.75), now, 0.1);
    this.engine.tone.frequency.setTargetAtTime(150 + push * 520, now, 0.12);
    this.engine.oscillators.forEach((o, i) => o.frequency.setTargetAtTime((38 + push * 42) * (i + 1) * (1 + i * 0.004), now, 0.15));
    this.sea.gain.setTargetAtTime(0.05 + atSea * 0.4, now, 0.3);
  }

  private build() {
    const ctx = (this.ctx = new AudioContext());
    const master = (this.master = ctx.createGain());
    master.gain.value = 0;
    master.connect(ctx.destination);

    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 150;
    const gain = ctx.createGain();
    gain.gain.value = 0.1;
    tone.connect(gain).connect(master);
    const oscillators = [1, 2, 3].map((n) => {
      const o = ctx.createOscillator();
      o.type = n === 1 ? "sawtooth" : "triangle";
      o.frequency.value = 38 * n;
      o.connect(tone);
      o.start();
      return o;
    });
    this.engine = { gain, tone, oscillators };

    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = noise.getChannelData(0);
    let brown = 0;
    for (let i = 0; i < data.length; i++) {
      brown = (brown + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = brown * 3.2;
    }
    const wash = ctx.createBufferSource();
    wash.buffer = noise;
    wash.loop = true;
    const swell = ctx.createGain();
    swell.gain.value = 0.7;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.11;
    const depth = ctx.createGain();
    depth.gain.value = 0.3;
    lfo.connect(depth).connect(swell.gain);
    lfo.start();
    this.sea = ctx.createGain();
    this.sea.gain.value = 0.05;
    wash.connect(swell).connect(this.sea).connect(master);
    wash.start();
  }

  destroy() {
    void this.ctx?.close();
  }
}
