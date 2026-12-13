import { css, html, type LitElement } from 'lit'
import { clamp } from './geometry'

/** Stepped controls use indices internally, but people type the displayed units. */
export function parseNumber(text: string, values?: number[], aliases: Record<string, number> = {}) {
  const normalized = text.trim().toLowerCase().replace(',', '.').replace('−', '-')
  if (Object.hasOwn(aliases, normalized)) return aliases[normalized]
  const match = normalized.match(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))\s*(?:%|db|ms|s|hz|:1)?$/)
  if (!match || !Number.isFinite(Number(match[1]))) return null
  const n = Number(match[1])
  if (!values?.length) return n
  return values.reduce((best, v, i) => (Math.abs(v - n) < Math.abs(values[best] - n) ? i : best), 0)
}

export function snap(value: number, min: number, max: number, step: number, base = min) {
  if (value <= min) return min
  if (value >= max) return max
  return clamp(+(base + Math.round((value - base) / step) * step).toFixed(8), min, max)
}

export const numericStyles = css`
  :host,
  button,
  .dial,
  .dial * {
    -webkit-user-select: none;
    user-select: none;
    -webkit-touch-callout: none;
    -webkit-tap-highlight-color: transparent;
  }
  input.number {
    box-sizing: border-box;
    height: 20px;
    min-width: 0;
    width: 100%;
    padding: 0;
    font: var(--gl-font);
    color: var(--gl-primary);
    background: var(--gl-base);
    border-radius: var(--gl-radius-control);
    border: none;
    box-shadow: inset 0 0 0 1px var(--gl-accent);
    outline: none;
    text-align: center;
    cursor: text;
    -webkit-user-select: text;
    user-select: text;
  }
  input.number::selection {
    background: var(--gl-auxiliary);
    color: var(--gl-primary);
  }
`

export class NumberInteraction {
  private drag?: { id: number; y: number; raw: number }
  private editor?: { label: string; value: string; submit: (v: string) => void }
  constructor(private host: LitElement) {}
  get editing() {
    return !!this.editor
  }
  start(e: PointerEvent, value: number) {
    if (this.editor || !e.isPrimary || e.button !== 0) return
    e.preventDefault()
    const target = e.currentTarget as HTMLElement
    target.focus({ preventScroll: true })
    target.setPointerCapture(e.pointerId)
    this.drag = { id: e.pointerId, y: e.clientY, raw: value }
  }
  move(e: PointerEvent, min: number, max: number, change: (v: number) => void) {
    const d = this.drag
    if (!d || d.id !== e.pointerId) return
    const dy = d.y - e.clientY
    if (!dy) return
    d.raw = clamp(d.raw + (dy * (max - min)) / (e.shiftKey ? 1600 : 160), min, max)
    d.y = e.clientY
    change(d.raw)
  }
  stop() {
    this.drag = undefined
  }
  async edit(label: string, value: string, submit: (v: string) => void) {
    this.stop()
    this.editor = { label, value, submit }
    this.host.requestUpdate()
    await this.host.updateComplete
    const el = this.host.renderRoot.querySelector<HTMLInputElement>('input.number')
    el?.focus({ preventScroll: true })
    el?.select()
  }
  private finish(input: HTMLInputElement, save: boolean, refocus: boolean) {
    const editor = this.editor
    if (!editor) return
    this.editor = undefined
    if (save) editor.submit(input.value)
    this.host.requestUpdate()
    if (refocus)
      this.host.updateComplete.then(() => {
        this.host.renderRoot
          .querySelector<HTMLElement>('[role=slider],button')
          ?.focus({ preventScroll: true })
      })
  }
  render() {
    if (!this.editor) return
    return html`<input
      class="number"
      aria-label=${this.editor.label}
      .value=${this.editor.value}
      inputmode="decimal"
      autocomplete="off"
      spellcheck="false"
      @input=${(e: Event) => e.stopPropagation()}
      @change=${(e: Event) => e.stopPropagation()}
      @blur=${(e: FocusEvent) => this.finish(e.target as HTMLInputElement, true, false)}
      @keydown=${(e: KeyboardEvent) => {
        e.stopPropagation()
        if (!e.isComposing && (e.key === 'Enter' || e.key === 'Escape')) {
          e.preventDefault()
          this.finish(e.target as HTMLInputElement, e.key === 'Enter', true)
        }
      }}
    />`
  }
}
