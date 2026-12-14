import { clamp } from './geometry'

export const rates = ['1x', '2x', '4x', '8x', '16x']
export const filters = ['LP', 'HP', 'BP']
export const scales = ['0.75x', '1x', '1.25x', '1.5x', '2x']
export const screens = ['compressor', 'presets', 'oversampling', 'map', 'settings'] as const
export type Screen = (typeof screens)[number]
// Separate detent after 40.0 dB. Never displayed as a numeric gain.
export const FULL_RANGE = 40.1
export const LEARN_DURATION_MS = 10_000
export type Delta = '' | 'ext' | 'compression' | 'clip'
export const initial = {
  ext: true,
  bias: 0,
  filter: 'LP',
  lookahead: 0,
  freq: 0,
  compression: true,
  attack: 0.3,
  ratio: 8,
  release: 0.6,
  range: FULL_RANGE,
  threshold: -20,
  makeup: 3.2,
  meter: 40,
  clip: true,
  type: 'Hard',
  drive: 100,
  limiterLookahead: 1,
  limiterRelease: 1001,
  stereo: 100,
  mix: 100,
  volume: 0,
  bypassed: false,
  delta: '' as Delta,
}
export type Params = typeof initial

// Keep the selection across power changes, but only monitor a live stage.
export function activeDelta(p: Params): Delta {
  return !p.bypassed && p.delta && p[p.delta] ? p.delta : ''
}

export function deltaLocks(delta: Delta, key: string) {
  if (delta === 'compression') return key === 'makeup' || key === 'mix' || key === 'volume'
  return delta === 'clip' && key === 'volume'
}

export const steps = {
  attack: [0.05, 0.1, 0.3, 1, 3, 10, 20, 30],
  ratio: [1.5, 2, 4, 8, 10, 20],
  release: [0.1, 0.2, 0.3, 0.6, 1.2, 2.4],
  lookahead: [0, 1, 2, 5],
  limiterLookahead: [1, 2, 5],
}
export const limits = {
  range: [0, FULL_RANGE, 0.1],
  threshold: [-40, 0, 0.1],
  makeup: [0, 24, 0.1],
  mix: [0, 100, 0.1],
  stereo: [0, 100, 0.1],
  bias: [0, 100, 0.1],
  freq: [0, 20000, 1],
  drive: [0, 100, 0.1],
  limiterRelease: [1, 1001, 1],
}
export const columns = {
  threshold: 'Thrsh',
  ratio: 'Ratio',
  attack: 'Attack',
  release: 'Release',
  range: 'Range',
  makeup: 'Makeup/Learn',
  mix: 'Mix',
  stereo: 'Link',
  ext: 'Ext',
  filter: 'F.type',
  freq: 'Freq',
  bypassed: 'Out',
}
export type Column = keyof typeof columns
export const factory: Record<string, Params> = {
  'Default Preset': { ...initial, threshold: 0, makeup: 0, ratio: 2, clip: false },
  'Classic Glue': { ...initial },
  'Gentle Level': { ...initial, ratio: 2, threshold: -14, attack: 10, release: 1.2, makeup: 1.5 },
  'Drum Punch': { ...initial, ratio: 4, threshold: -18, attack: 30, release: 0.1, drive: 85 },
  'Parallel Body': { ...initial, ratio: 10, threshold: -28, attack: 3, mix: 45, makeup: 6 },
  'Room Crush': {
    ...initial,
    ratio: 20,
    threshold: -32,
    attack: 1,
    release: 0.2,
    drive: 95,
    makeup: 8,
    type: 'Soft',
  },
}
export function increment(p: Params, key: Column, direction: number): Partial<Params> {
  if (key === 'ext' || key === 'bypassed') return { [key]: !p[key] }
  if (key === 'filter')
    return {
      filter: filters[(filters.indexOf(p.filter) + direction + filters.length) % filters.length],
    }
  if (key === 'attack' || key === 'ratio' || key === 'release') {
    const values = steps[key]
    return { [key]: values[clamp(values.indexOf(p[key]) + direction, 0, values.length - 1)] }
  }
  const [min, max, step] = limits[key]
  return { [key]: clamp(+(p[key] + step * direction).toFixed(1), min, max) }
}
export function format(p: Params, key: Column) {
  switch (key) {
    case 'filter':
      return p.filter
    case 'ext':
      return p.ext ? 'ON' : 'OFF'
    case 'ratio':
      return p.ratio + ':1'
    case 'range':
      return p.range === FULL_RANGE ? 'Full' : p.range.toFixed(1)
    case 'mix':
    case 'stereo':
      return p[key].toFixed(1)
    case 'freq':
      if (!p.freq) return 'Off'
      break
    case 'makeup':
      return '+' + p.makeup.toFixed(1)
  }
  return String(p[key])
}

type Snapshot = { baseline: Params; params: Params; name: string; dirty: boolean }
function bank() {
  return {
    current: { baseline: initial, params: { ...initial }, name: 'Classic Glue', dirty: true },
    previous: [] as Snapshot[],
    next: [] as Snapshot[],
  }
}
export class Session {
  banks = { A: bank(), B: bank() }
  active: 'A' | 'B' = 'A'
  others = Array.from({ length: 3 }, () => ({ ...initial, ext: false }))
  copied?: Params
  presets = new Map<string, Params>()
  defaults = { ...factory['Default Preset'] }
  private lastGesture = ''
  get bank() {
    return this.banks[this.active]
  }
  get current() {
    return this.bank.current
  }
  get rows() {
    return [this.current.params, ...this.others]
  }
  constructor() {
    this.banks.A.previous.push({
      baseline: this.defaults,
      params: this.defaults,
      name: 'Default Preset',
      dirty: false,
    })
  }
  resize(count: number) {
    const others = count - 1
    this.others.length = Math.min(this.others.length, others)
    while (this.others.length < others) this.others.push({ ...initial, ext: false })
  }
  startGesture() {
    this.lastGesture = ''
  }
  apply(change: Partial<Params>, name?: string, gesture = '') {
    const b = this.bank
    if (!gesture || gesture !== this.lastGesture) {
      b.previous.push(b.current)
      if (b.previous.length > 100) b.previous.shift()
    }
    this.lastGesture = gesture
    b.next = []
    const params = { ...(name ? initial : b.current.params), ...change }
    b.current = {
      baseline: name ? params : b.current.baseline,
      name: name ?? b.current.name,
      params,
      dirty: !name,
    }
  }
  history(undo: boolean) {
    const b = this.bank,
      from = undo ? b.previous : b.next,
      to = undo ? b.next : b.previous
    const state = from.pop()
    if (!state) return
    this.startGesture()
    to.push(b.current)
    b.current = state
  }
  updateRow(index: number, change: Partial<Params>, gesture = '') {
    if (index === 0) this.apply(change, undefined, gesture)
    else this.others[index - 1] = { ...this.others[index - 1], ...change }
  }
  adjust(key: Column, direction: number, index?: number, locked?: ReadonlyMap<number, unknown>) {
    this.rows.forEach((row, i) => {
      if (
        locked?.has(i) ||
        (row.bypassed && key !== 'bypassed') ||
        deltaLocks(activeDelta(row), key)
      )
        return
      if (index === undefined || i === index) {
        const change = increment(row, key, direction)
        if (index === undefined && key === 'ext') change.ext = direction > 0
        if (index === undefined && key === 'bypassed') change.bypassed = direction < 0
        this.updateRow(i, change)
      }
    })
  }
}
