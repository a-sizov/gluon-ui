export function clamp(n: number, min: number, max: number) {
  return Math.min(max, Math.max(min, n))
}

/** Degrees clockwise from twelve. A bipolar zero stays at twelve even for asymmetric ranges. */
export function angle(value: number, min: number, max: number, bipolar: boolean) {
  if (!(max > min)) return 0
  const v = clamp(value, min, max)
  if (bipolar && min < 0 && max > 0) return (135 * v) / (v < 0 ? -min : max)
  return -135 + (270 * (v - min)) / (max - min)
}

export function point(degrees: number, r: number) {
  const rad = (degrees * Math.PI) / 180
  return [50 + r * Math.sin(rad), 35 - r * Math.cos(rad)]
}

export function arc(from: number, to: number, r: number) {
  if (from === to) return ''
  return `M${point(from, r)} A${r} ${r} 0 ${Math.abs(to - from) > 180 ? 1 : 0} ${to > from ? 1 : 0} ${point(to, r)}`
}

/** Sample one half of Figma's 50% cubic, then mirror it around (40, 40).
 * Blend its heights with the straight and saturated curves at the same x. */
const softSamples = Array.from({ length: 81 }, (_, i) => {
  const t = Math.min(i, 80 - i) / 40
  const left = 3 * (1 - t) * t ** 2 * 23.265306 + 40 * t ** 3
  const x = i <= 40 ? left : 80 - left
  const mid = i <= 40 ? 70 - 30 * t ** 3 : 10 + 30 * t ** 3
  const full = 40 - (30 * Math.tanh((x - 40) / 8)) / Math.tanh(5)
  return { x, mid, full }
})

export function drivePath(type: string, drive: number) {
  const amount = clamp(drive, 0, 100) / 50
  if (!amount) return 'M0 70L80 10'
  if (type === 'Hard') {
    const half = 70 / 3
    const knee = amount <= 1 ? half * amount : half + (32 - half) * (amount - 1)
    return `M0 70H${knee}L${80 - knee} 10H80`
  }
  return (
    'M' +
    softSamples
      .map(({ x, mid, full }) => {
        const linear = 70 - 0.75 * x
        const y = amount <= 1 ? linear + (mid - linear) * amount : mid + (full - mid) * (amount - 1)
        return `${x.toFixed(3)},${y.toFixed(3)}`
      })
      .join('L')
  )
}
