// Lightweight procedural Web Audio synthesizer (zero external audio files).
// Starts muted; only creates AudioContext on explicit user interaction or unmute.

class SoundEngine {
  private ctx: AudioContext | null = null
  private osc: OscillatorNode | null = null
  private subOsc: OscillatorNode | null = null
  private filter: BiquadFilterNode | null = null
  private engineGain: GainNode | null = null
  private muted = true

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    if (!this.ctx) {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
      if (!AudioCtx) return null
      this.ctx = new AudioCtx()
      this.setupEngineNodes()
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    return this.ctx
  }

  private setupEngineNodes() {
    if (!this.ctx || this.osc) return
    const filter = this.ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 240

    const gain = this.ctx.createGain()
    gain.gain.value = 0

    const osc = this.ctx.createOscillator()
    osc.type = 'triangle'
    osc.frequency.value = 68

    const subOsc = this.ctx.createOscillator()
    subOsc.type = 'sine'
    subOsc.frequency.value = 34

    osc.connect(filter)
    subOsc.connect(filter)
    filter.connect(gain)
    gain.connect(this.ctx.destination)

    osc.start()
    subOsc.start()

    this.osc = osc
    this.subOsc = subOsc
    this.filter = filter
    this.engineGain = gain
  }

  setMuted(muted: boolean) {
    this.muted = muted
    if (!muted) {
      this.ensureContext()
    } else if (this.engineGain && this.ctx) {
      this.engineGain.gain.setTargetAtTime(0, this.ctx.currentTime, 0.05)
    }
  }

  updateEngine(speedRatio: number, boosting: boolean) {
    if (this.muted || !this.ctx || !this.osc || !this.subOsc || !this.filter || !this.engineGain) {
      return
    }
    if (this.ctx.state === 'suspended') {
      void this.ctx.resume()
    }
    const clamped = Math.max(0, Math.min(1.6, speedRatio))
    const targetFreq = 64 + clamped * (boosting ? 76 : 52)
    const targetGain = clamped > 0.04 ? Math.min(0.055, 0.014 + clamped * 0.025) : 0.004
    const now = this.ctx.currentTime
    this.osc.frequency.setTargetAtTime(targetFreq, now, 0.06)
    this.subOsc.frequency.setTargetAtTime(targetFreq * 0.5, now, 0.06)
    this.filter.frequency.setTargetAtTime(200 + clamped * 320, now, 0.06)
    this.engineGain.gain.setTargetAtTime(targetGain, now, 0.08)
  }

  playZoneChime() {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sine'
      osc.frequency.setValueAtTime(freq, now + idx * 0.055)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.055)
      gain.gain.exponentialRampToValueAtTime(0.035, now + idx * 0.055 + 0.02)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.055 + 0.34)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.055)
      osc.stop(now + idx * 0.055 + 0.36)
    })
  }

  playHorn() {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 1150
    filter.connect(ctx.destination)

    ;[440, 554.37].forEach((freq) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'sawtooth'
      osc.frequency.setValueAtTime(freq, now)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.038, now + 0.02)
      gain.gain.setValueAtTime(0.034, now + 0.14)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.22)
      osc.connect(gain)
      gain.connect(filter)
      osc.start(now)
      osc.stop(now + 0.24)
    })
  }

  playEasterEggChime() {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const notes = [523.25, 659.25, 783.99, 1046.5]
    notes.forEach((freq, idx) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(freq, now + idx * 0.065)
      gain.gain.setValueAtTime(0.0001, now + idx * 0.065)
      gain.gain.exponentialRampToValueAtTime(0.045, now + idx * 0.065 + 0.015)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + idx * 0.065 + 0.38)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + idx * 0.065)
      osc.stop(now + idx * 0.065 + 0.4)
    })
  }

  playBump(intensity = 1) {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(118, now)
    osc.frequency.exponentialRampToValueAtTime(42, now + 0.11)
    const vol = Math.min(0.08, 0.032 + intensity * 0.03)
    gain.gain.setValueAtTime(0.0001, now)
    gain.gain.exponentialRampToValueAtTime(vol, now + 0.01)
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.13)
    osc.connect(gain)
    gain.connect(ctx.destination)
    osc.start(now)
    osc.stop(now + 0.14)
  }

  playBoostPad() {
    if (this.muted) return
    const ctx = this.ensureContext()
    if (!ctx) return

    const now = ctx.currentTime
    ;[330, 495].forEach((startFreq, i) => {
      const osc = ctx.createOscillator()
      const gain = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(startFreq, now + i * 0.03)
      osc.frequency.exponentialRampToValueAtTime(startFreq * 2.2, now + 0.24)
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(0.045, now + 0.03)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.28)
      osc.connect(gain)
      gain.connect(ctx.destination)
      osc.start(now + i * 0.03)
      osc.stop(now + 0.3)
    })
  }

  dispose() {
    try {
      this.osc?.stop()
      this.subOsc?.stop()
      void this.ctx?.close()
    } catch {
      // Ignore cleanup errors
    }
    this.ctx = null
    this.osc = null
    this.subOsc = null
    this.filter = null
    this.engineGain = null
  }
}

export const soundEngine = new SoundEngine()
