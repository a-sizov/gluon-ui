import { LitElement, css, html } from 'lit'
import { NumberInteraction, numericStyles, parseNumber, snap } from './numeric'

export class GlMapValue extends LitElement {
  static properties = {
    disabled: { type: Boolean },
    label: {},
    readout: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    values: { attribute: false },
    aliases: { attribute: false },
  }
  disabled = false
  label = ''
  readout = ''
  value = 0
  min = 0
  max = 100
  step = 1
  values?: number[]
  aliases?: Record<string, number>
  private interaction = new NumberInteraction(this)

  static styles = [
    numericStyles,
    css`
      :host {
        display: grid;
        place-items: center;
        min-width: 0;
        height: 20px;
        font: var(--gl-font);
        color: var(--gl-primary);
      }
      button {
        width: 100%;
        min-width: 0;
        padding: 0;
        cursor: ns-resize;
        touch-action: none;
        border: 0;
        border-radius: var(--gl-radius-control);
        background: transparent;
        color: inherit;
        font: inherit;
      }
      button:disabled {
        cursor: default;
        opacity: var(--gl-opacity-secondary);
      }
      button:hover:enabled,
      button:focus-visible {
        background: var(--gl-auxiliary);
        outline: none;
      }
    `,
  ]
  private get position() {
    return this.values ? this.values.indexOf(this.value) : this.value
  }
  private change(v: number) {
    if (this.disabled) return
    const n = snap(v, this.min, this.max, this.step)
    const value = this.values ? this.values[n] : n
    if (this.value === value || !Number.isFinite(value)) return
    this.value = value
    this.dispatchEvent(
      new CustomEvent('input', { detail: { value }, bubbles: true, composed: true }),
    )
  }
  private edit() {
    if (this.disabled) return
    const alias = Object.keys(this.aliases ?? {}).find((key) => this.aliases?.[key] === this.value)
    this.interaction.edit(this.label, alias ? this.readout : String(this.value), (text) => {
      const v = parseNumber(text, this.values, this.aliases)
      if (v !== null) this.change(v)
    })
  }
  private key(e: KeyboardEvent) {
    const delta = this.step * (e.shiftKey ? 10 : 1)
    const directions: Record<string, number> = {
      ArrowDown: -delta,
      ArrowLeft: -delta,
      ArrowRight: delta,
      ArrowUp: delta,
    }
    if (Object.hasOwn(directions, e.key)) {
      e.preventDefault()
      this.change(this.position + directions[e.key])
    } else if (['Enter', 'F2', ' '].includes(e.key)) {
      e.preventDefault()
      this.edit()
    }
  }
  render() {
    if (this.interaction.editing) return this.interaction.render()
    return html`<button
      ?disabled=${this.disabled}
      aria-label=${this.label}
      title="Drag up or down · Double-click to enter a value"
      @pointerdown=${(e: PointerEvent) => !this.disabled && this.interaction.start(e, this.position)}
      @pointermove=${(e: PointerEvent) => this.interaction.move(e, this.min, this.max, (v) => this.change(v))}
      @lostpointercapture=${() => this.interaction.stop()}
      @dblclick=${this.edit}
      @keydown=${this.key}
    >
      ${this.readout || this.value}
    </button>`
  }
}
