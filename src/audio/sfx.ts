/**
 * Every sound on the site is synthesised with the Web Audio API —
 * no audio files to download.
 */
class Sfx {
  private ctx: AudioContext | null = null
  private master: GainNode | null = null
  private enabled = false
  private fanGain: GainNode | null = null
  private fanFilter: BiquadFilterNode | null = null
  private humGain: GainNode | null = null
  private lastHover = 0

  private ensure() {
    if (!this.ctx) {
      const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      this.ctx = new Ctx()
      this.master = this.ctx.createGain()
      this.master.gain.value = 0.55
      this.master.connect(this.ctx.destination)
      this.startAmbient()
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume()
    return this.ctx
  }

  setEnabled(v: boolean) {
    this.enabled = v
    if (v) this.ensure()
    if (this.master && this.ctx) {
      this.master.gain.setTargetAtTime(v ? 0.55 : 0, this.ctx.currentTime, 0.05)
    }
  }
  get on() {
    return this.enabled
  }

  private startAmbient() {
    const ctx = this.ctx!
    // low electrical hum
    this.humGain = ctx.createGain()
    this.humGain.gain.value = 0.018
    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.value = 220
    for (const f of [50, 100.4, 150.2]) {
      const o = ctx.createOscillator()
      o.type = 'sawtooth'
      o.frequency.value = f
      o.connect(lp)
      o.start()
    }
    lp.connect(this.humGain).connect(this.master!)

    // fan noise (filtered white noise)
    const len = ctx.sampleRate * 2
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    this.fanFilter = ctx.createBiquadFilter()
    this.fanFilter.type = 'bandpass'
    this.fanFilter.frequency.value = 400
    this.fanFilter.Q.value = 0.7
    this.fanGain = ctx.createGain()
    this.fanGain.gain.value = 0.012
    src.connect(this.fanFilter).connect(this.fanGain).connect(this.master!)
    src.start()
  }

  /** 0..1 */
  fan(level: number) {
    if (!this.ctx || !this.fanGain || !this.fanFilter) return
    const t = this.ctx.currentTime
    this.fanGain.gain.setTargetAtTime(0.012 + level * 0.06, t, 0.1)
    this.fanFilter.frequency.setTargetAtTime(400 + level * 1600, t, 0.1)
  }

  private tone(
    freq: number,
    dur: number,
    { type = 'sine', gain = 0.2, slideTo, delay = 0 }: { type?: OscillatorType; gain?: number; slideTo?: number; delay?: number } = {},
  ) {
    if (!this.enabled) return
    const ctx = this.ensure()
    const t = ctx.currentTime + delay
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.008)
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    o.connect(g).connect(this.master!)
    o.start(t)
    o.stop(t + dur + 0.05)
  }

  private noise(dur: number, { gain = 0.2, freq = 1200, q = 1, delay = 0 } = {}) {
    if (!this.enabled) return
    const ctx = this.ensure()
    const t = ctx.currentTime + delay
    const len = Math.floor(ctx.sampleRate * dur)
    const buf = ctx.createBuffer(1, len, ctx.sampleRate)
    const d = buf.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len)
    const src = ctx.createBufferSource()
    src.buffer = buf
    const f = ctx.createBiquadFilter()
    f.type = 'bandpass'
    f.frequency.value = freq
    f.Q.value = q
    const g = ctx.createGain()
    g.gain.value = gain
    src.connect(f).connect(g).connect(this.master!)
    src.start(t)
  }

  hover() {
    const now = performance.now()
    if (now - this.lastHover < 60) return
    this.lastHover = now
    this.tone(1800, 0.04, { type: 'triangle', gain: 0.04 })
  }
  click() {
    this.tone(900, 0.06, { type: 'square', gain: 0.06, slideTo: 600 })
  }
  key() {
    this.noise(0.03, { gain: 0.08, freq: 3000 + Math.random() * 1500, q: 2 })
  }
  whoosh() {
    this.noise(0.5, { gain: 0.12, freq: 700, q: 0.6 })
  }
  beep() {
    this.tone(1000, 0.18, { type: 'square', gain: 0.08 })
  }
  toggle(on: boolean) {
    this.tone(on ? 500 : 800, 0.08, { type: 'square', gain: 0.07 })
    this.tone(on ? 800 : 500, 0.08, { type: 'square', gain: 0.07, delay: 0.07 })
  }
  achievement() {
    ;[523.25, 659.25, 783.99, 1046.5].forEach((f, i) => this.tone(f, 0.25, { type: 'triangle', gain: 0.12, delay: i * 0.07 }))
  }
  ping() {
    this.tone(1320, 0.5, { type: 'sine', gain: 0.15 })
    this.tone(1320, 0.4, { type: 'sine', gain: 0.06, delay: 0.25 })
  }
  squash() {
    this.noise(0.12, { gain: 0.35, freq: 400, q: 1.5 })
    this.tone(180, 0.12, { type: 'square', gain: 0.08, slideTo: 60 })
  }
  place(combo: number) {
    const base = 300 * Math.pow(2, Math.min(combo, 12) / 12)
    this.tone(base, 0.12, { type: 'triangle', gain: 0.15 })
    if (combo > 0) this.tone(base * 1.5, 0.12, { type: 'sine', gain: 0.08, delay: 0.05 })
  }
  fail() {
    this.tone(300, 0.5, { type: 'sawtooth', gain: 0.1, slideTo: 60 })
  }
  start() {
    ;[392, 523.25, 659.25].forEach((f, i) => this.tone(f, 0.15, { type: 'square', gain: 0.06, delay: i * 0.08 }))
  }
  alarm() {
    this.tone(880, 0.15, { type: 'square', gain: 0.06 })
    this.tone(660, 0.15, { type: 'square', gain: 0.06, delay: 0.16 })
  }
  pop() {
    this.tone(500, 0.08, { type: 'sine', gain: 0.15, slideTo: 1400 })
  }
}

export const sfx = new Sfx()
