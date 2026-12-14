import { Channel, makeLoop, blockSize, sampleRate } from './signal.js'

const duration = blockSize / sampleRate
let source
// This transport only belongs to the demo host. The exported plugin never
// opens an audio device or starts its own simulation.
export class Player {
  constructor(plugin) {
    this.plugin = plugin
    this.jobs = new Map()
    this.listeners = new AbortController()
    const options = { signal: this.listeners.signal }
    plugin.addEventListener(
      'learn-start',
      ({ detail }) => {
        this.jobs.set(detail.index, { dry: 0, blend: 0 })
      },
      options,
    )
    plugin.addEventListener('learn-cancel', ({ detail }) => this.jobs.delete(detail.index), options)
    plugin.addEventListener(
      'learn-finish',
      ({ detail }) => {
        const job = this.jobs.get(detail.index)
        this.jobs.delete(detail.index)
        // Retain the reference example when Learn starts and finishes in silence.
        detail.makeup = job?.blend > 0 ? 10 * Math.log10(job.dry / job.blend) : 6.3
      },
      options,
    )
  }
  start() {
    if (this.interval !== undefined) return
    source ??= makeLoop()
    this.channels = this.plugin.session.rows.map((_, i) => new Channel(i * sampleRate))
    try {
      this.ctx = new AudioContext()
      this.volume = this.ctx.createGain()
      this.volume.gain.value = 0.18
      this.volume.connect(this.ctx.destination)
      this.ctx.resume().catch(() => {})
    } catch {
      this.ctx = null
    }
    this.queue = []
    this.next = 0
    this.tick()
    this.interval = setInterval(() => this.tick(), 16)
  }
  render(audio) {
    return this.plugin.session.rows.map((row, i) => {
      const result = this.channels[i].render(
        source,
        row,
        this.plugin.theme.startsWith('vintage'),
        i === 0 ? audio : null,
      )
      const job = this.jobs.get(i)
      if (job) {
        job.dry += result.dryEnergy
        job.blend += result.blendEnergy
      }
      return result
    })
  }
  tick() {
    const ctx = this.ctx
    const audible = ctx?.state === 'running'
    const now = audible ? ctx.currentTime : performance.now() / 1000
    if (audible !== this.audible || this.next < now - 0.2) {
      this.next = now
      this.queue = []
      this.audible = audible
    }
    while (this.next < now + (audible ? 0.105 : duration)) {
      const buffer = audible ? ctx.createBuffer(1, blockSize, sampleRate) : null
      const levels = this.render(buffer?.getChannelData(0))
      if (buffer) {
        const src = ctx.createBufferSource()
        src.buffer = buffer
        src.connect(this.volume)
        src.start(this.next)
      }
      this.queue.push({ time: this.next, levels })
      this.next += duration
    }
    let frame
    while (this.queue.length && this.queue[0].time <= now) frame = this.queue.shift()
    if (frame) {
      this.plugin.levels = frame.levels
      this.plugin.gainReduction = frame.levels[0].reduction
    }
  }
  stop() {
    clearInterval(this.interval)
    this.interval = undefined
    this.ctx?.close().catch(() => {})
    this.ctx = null
    this.plugin.levels = []
    this.plugin.gainReduction = 0
  }
  dispose() {
    this.stop()
    this.listeners.abort()
  }
}
