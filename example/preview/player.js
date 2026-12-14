import { Channel, makeLoop, blockSize, sampleRate } from './signal.js'

const blockMs = (1000 * blockSize) / sampleRate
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
    if (this.frame !== undefined) return
    source ??= makeLoop()
    this.channels = []
    this.next = performance.now()
    this.tick(this.next)
  }
  render() {
    const rows = this.plugin.session.rows
    this.channels.length = rows.length
    return rows.map((row, i) => {
      const channel = (this.channels[i] ??= new Channel(i * sampleRate))
      const result = channel.render(source, row, this.plugin.theme.startsWith('vintage'))
      const job = this.jobs.get(i)
      if (job) {
        job.dry += result.dryEnergy
        job.blend += result.blendEnergy
      }
      return result
    })
  }
  tick = (now) => {
    // The sample clock only drives meters and Learn. No playback device is opened.
    this.frame = requestAnimationFrame(this.tick)
    if (now < this.next) return
    // Drop stale blocks after a hidden tab or long task instead of replaying a backlog.
    if (now - this.next > 2 * blockMs) this.next = now
    let levels
    do {
      levels = this.render()
      this.next += blockMs
    } while (this.next <= now)
    this.plugin.levels = levels
    this.plugin.gainReduction = levels[0].reduction
  }
  stop() {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
    this.plugin.levels = []
    this.plugin.gainReduction = 0
  }
  dispose() {
    this.stop()
    this.listeners.abort()
  }
}
