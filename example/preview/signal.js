// A short original drum, bass and electric piano loop, rendered locally.
export const sampleRate = 48000
export const blockSize = 1024
const dbGain = (db) => 10 ** (db / 20)
const toDb = (v) => 20 * Math.log10(Math.max(1e-6, v))
const level = (peak) => Math.max(0, Math.min(100, 100 + (toDb(peak) * 100) / 48))

export function makeLoop() {
  const beat = sampleRate * 0.6
  const loop = new Float32Array(16 * beat)
  let seed = 12013
  const noise = () => (seed = (seed * 16807) % 2147483647) / 1073741824 - 1
  const wave = (hz, t) => Math.sin(2 * Math.PI * hz * t)
  function add(at, length, voice) {
    for (let i = 0; i < length * sampleRate; i++) {
      const n = (Math.round(at * beat) + i) % loop.length
      loop[n] += voice(i / sampleRate) * Math.min(1, (length * sampleRate - i) / 180)
    }
  }
  const chords = [
    [41, 48, 55, 60, 64],
    [37, 44, 51, 56, 60],
    [39, 46, 53, 58, 62],
    [36, 43, 50, 55, 58],
  ]
  const pitch = (note) => 440 * 2 ** ((note - 69) / 12)
  chords.forEach(([root, ...chord], bar) => {
    const start = 4 * bar
    for (const offset of [0, 1.75, 2.5]) {
      const f = pitch(root + (offset === 1.75 ? 12 : 0))
      add(
        start + offset,
        offset === 1.75 ? 0.28 : 0.78,
        (t) =>
          0.26 * (wave(f, t) + 0.17 * wave(2 * f, t)) * Math.min(1, t * 120) * Math.exp(-4 * t),
      )
    }
    chord.forEach((note, i) => {
      const f = pitch(note + 12)
      add(
        start + 0.03 * i,
        2.2,
        (t) =>
          0.06 *
          (wave(f, t) + 0.18 * wave(2.003 * f, t)) *
          Math.min(1, t * 85) *
          Math.exp(-1.9 * t),
      )
    })
    for (const offset of [0, 1.5, 2.5, ...(bar % 2 ? [3.75] : [])])
      add(
        start + offset,
        0.35,
        (t) =>
          (offset === 0 ? 0.89 : 0.55) * wave(52 + 85 * Math.exp(-32 * t), t) * Math.exp(-14 * t),
      )
    for (const offset of [1, 3])
      add(start + offset, 0.24, (t) => (0.39 * noise() + 0.2 * wave(186, t)) * Math.exp(-19 * t))
    for (let i = 0; i < 8; i++) {
      let prev = 0
      add(start + i / 2 + (i % 2 ? 0.035 : 0), 0.13, (t) => {
        const current = noise(),
          high = current - prev
        prev = current
        return high * (i % 2 ? 0.097 : 0.04) * Math.exp(-t * (i === 7 ? 39 : 83))
      })
    }
  })
  const peak = loop.reduce((max, v) => Math.max(max, Math.abs(v)), 0)
  return loop.map((v) => (0.96 * v) / peak)
}

// Peak detector, dB gain computer and attack/release smoothing for one block.
// A sidechain filter feeds the detector, not the dry program path.
class Sidechain {
  z1 = 0
  z2 = 0
  configure(type, hz) {
    if (!hz) {
      this.z1 = this.z2 = 0
      return
    }
    const w = (2 * Math.PI * hz) / sampleRate
    const c = Math.cos(w),
      alpha = Math.sin(w) / Math.SQRT2
    const a0 = 1 + alpha
    this.a1 = (-2 * c) / a0
    this.a2 = (1 - alpha) / a0
    this.b0 = (type === 'BP' ? alpha : type === 'HP' ? (1 + c) / 2 : (1 - c) / 2) / a0
    this.b1 = type === 'BP' ? 0 : (type === 'HP' ? -2 : 2) * this.b0
    this.b2 = type === 'BP' ? -this.b0 : this.b0
  }
  filter(x) {
    const y = this.b0 * x + this.z1
    this.z1 = this.b1 * x - this.a1 * y + this.z2
    this.z2 = this.b2 * x - this.a2 * y
    return y
  }
}

export class Channel {
  sidechain = new Sidechain()
  reduction = 0
  inputPeak = 0
  outputPeak = 0
  constructor(offset = 0) {
    this.position = offset
  }
  render(source, p, vintage, audio) {
    const freq = p.ext && !p.bypassed ? p.freq : 0
    const lead = p.ext ? Math.round(((p.lookahead || 0) * sampleRate) / 1000) : 0
    this.sidechain.configure(p.filter, freq)
    const delta = !p.bypassed && p.delta && p[p.delta] ? p.delta : ''
    // A peak hold from a different tap must not leak into Delta monitoring.
    const tap = p.bypassed ? 'dry' : delta || 'out'
    if (this.tap !== tap) this.outputPeak = 0
    this.tap = tap
    const attack = Math.exp(-1 / (sampleRate * p.attack * 0.001))
    const release = Math.exp(-1 / (sampleRate * p.release))
    const slope = 1 - 1 / p.ratio,
      mix = p.mix / 100,
      makeup = dbGain(p.makeup),
      volume = dbGain(p.volume)
    const limit = p.range > 40 ? Infinity : p.range
    const enabled = !p.bypassed && p.compression
    const drive = 1 + (3 * p.drive) / 100,
      color = vintage ? p.bias / 100 : 0
    let peakIn = 0,
      peakOut = 0,
      maxReduction = 0,
      dryEnergy = 0,
      blendEnergy = 0
    this.reduction = enabled ? Math.min(limit, this.reduction) : 0
    let gain = dbGain(-this.reduction)
    for (let i = 0; i < blockSize; i++) {
      const x = source[this.position++ % source.length]
      peakIn = Math.max(peakIn, Math.abs(x))
      if (p.bypassed) {
        if (audio) audio[i] = x
        continue
      }
      const ahead = lead ? source[(this.position - 1 + lead) % source.length] : x
      const detector = freq ? this.sidechain.filter(ahead) : ahead
      if (enabled) {
        const desired = Math.min(limit, Math.max(0, toDb(Math.abs(detector)) - p.threshold) * slope)
        this.reduction +=
          (desired - this.reduction) * (1 - (desired > this.reduction ? attack : release))
        maxReduction = Math.max(maxReduction, this.reduction)
        if ((i & 7) === 0) gain = dbGain(-this.reduction)
      }
      const wet = x * gain
      dryEnergy += x * x
      blendEnergy += (x + (wet - x) * mix) ** 2
      const compressed = enabled ? wet * makeup : x
      let y = x + (compressed - x) * mix
      if (color) y += color * (Math.tanh(y * 1.6) / 1.4 - y)
      const clipInput = y
      if (p.clip) {
        if (p.type === 'Soft') y += ((Math.tanh(y * drive) / drive - y) * p.drive) / 100
        else {
          const ceiling = p.type === 'Lim' ? 0.98 : 1 / drive
          y = Math.max(-ceiling, Math.min(ceiling, y))
        }
      }
      // Each tap subtracts that stage's own input, before any downstream gain.
      if (delta === 'ext') y = detector - x
      else if (delta === 'compression') y = compressed - x
      else if (delta === 'clip') y -= clipInput
      else y *= volume
      peakOut = Math.max(peakOut, Math.abs(y))
      if (audio) audio[i] = y
    }
    this.inputPeak = Math.max(peakIn, this.inputPeak * 0.76)
    this.outputPeak = p.bypassed ? this.inputPeak : Math.max(peakOut, this.outputPeak * 0.76)
    return {
      input: level(this.inputPeak),
      output: level(this.outputPeak),
      reduction: maxReduction,
      dryEnergy,
      blendEnergy,
    }
  }
}
