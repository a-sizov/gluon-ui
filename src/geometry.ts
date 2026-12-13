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
