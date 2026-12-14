import { LitElement, html, svg, css } from 'lit'
import { unsafeSVG } from 'lit/directives/unsafe-svg.js'
import smallDark from '../assets/vintage/bias-dark.svg'
import smallLight from '../assets/vintage/bias-light.svg'
import steppedBody from '../assets/vintage/knob-stepped.svg?raw'
import vintageBody from '../assets/vintage/knob.svg?raw'
import { NumberInteraction, numericStyles, parseNumber, snap } from './numeric'
import { angle, arc, clamp } from './geometry'

export class GlKnob extends LitElement {
  static properties = {
    label: {},
    readout: {},
    values: { attribute: false },
    aliases: { attribute: false },
    unit: {},
    value: { type: Number },
    min: { type: Number },
    max: { type: Number },
    step: { type: Number },
    reset: { type: Number },
    bipolar: { type: Boolean },
    disabled: { type: Boolean },
    ticks: { type: Number },
    small: { type: Boolean, reflect: true },
    light: { type: Boolean },
  }
  values?: number[]
  aliases?: Record<string, number>
  readout = ''
  label = 'Out Vol'
  unit = ' dB'
  value = 0
  min = -12
  max = 12
  step = 0.1
  reset = 0
  bipolar = false
  disabled = false
  ticks = 0
  small = false
  light = false
  private interaction = new NumberInteraction(this)

  static styles = [
    numericStyles,
    css`
      :host {
        position: relative;
        vertical-align: top;
        display: inline-block;
        width: 100px;
        font: var(--gl-font);
        color: var(--gl-primary);
        user-select: none;
      }
      :host([small]) {
        width: 69px;
      }
      :host([small]) .dial {
        display: grid;
        grid-template-columns: 29px 30px;
        column-gap: 10px;
        grid-template-rows: 15px 15px;
        align-items: center;
        text-align: right;
      }
      :host([small]) .readout {
        grid-area: 2/1;
        position: static;
        justify-self: end;
        white-space: nowrap;
      }
      :host([small]) svg {
        grid-area: 1/2/3/3;
        width: 32px;
        height: 32px;
        margin: 2px 0 0 -1px;
      }
      :host([small]) input.number {
        left: -9px;
        bottom: -2px;
        width: 40px;
      }
      .dial {
        outline: none;
        text-align: center;
        cursor: ns-resize;
        touch-action: none;
        border-radius: var(--gl-radius-control);
      }

      .dial[aria-disabled='true'] {
        opacity: var(--gl-opacity-secondary);
        cursor: default;
      }
      .label {
        height: 20px;
        margin-bottom: 0;
      }
      svg {
        display: block;
        width: 100%;
        overflow: visible;
      }
      .classic {
        display: var(--gl-classic);
      }
      .vintage {
        display: var(--gl-vintage);
      }
      .dial * {
        pointer-events: none;
      }
      .readout {
        font-variant-numeric: tabular-nums;
        position: absolute;
        bottom: 0;
        left: 0;
        right: 0;
        height: 20px;
        opacity: var(--gl-opacity-primary);
      }
      .dial:focus-visible .readout {
        color: var(--gl-accent);
        opacity: 1;
      }
      .dial[aria-disabled='true'] .readout {
        opacity: 1;
      }
      input.number {
        position: absolute;
        left: 15%;
        bottom: 0;
        width: 70%;
      }
    `,
  ]
  private get current() {
    return clamp(this.value, this.min, this.max)
  }
  private change(v: number) {
    if (this.disabled || !(this.step > 0 && this.max > this.min)) return
    const next = snap(v, this.min, this.max, this.step, this.bipolar ? 0 : this.min)
    if (next === this.current) return
    this.value = next
    this.dispatchEvent(
      new CustomEvent('input', { detail: { value: next }, bubbles: true, composed: true }),
    )
  }
  private edit() {
    if (this.disabled) return
    const displayed =
      Object.keys(this.aliases ?? {}).find((k) => this.aliases?.[k] === this.current) ??
      this.values?.[this.current] ??
      this.current
    this.interaction.edit(this.label, String(displayed), (text) => {
      const v = parseNumber(text, this.values, this.aliases)
      if (v !== null) this.change(v)
    })
  }
  private doubleClick(e: MouseEvent) {
    if (this.disabled) return
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    const y = (e.clientY - rect.top) / rect.height
    if (this.small ? (e.clientX - rect.left) / rect.width < 0.5 : y < 0.2 || y >= 0.8) this.edit()
    else this.change(this.reset)
  }
  private key(e: KeyboardEvent) {
    if (e.key === 'F2') {
      e.preventDefault()
      this.edit()
      return
    }
    const delta = this.step * (e.shiftKey ? 10 : 1)
    const v = this.current
    const keys: Record<string, number> = {
      ArrowRight: v + delta,
      ArrowUp: v + delta,
      ArrowLeft: v - delta,
      ArrowDown: v - delta,
      Home: this.min,
      End: this.max,
      Enter: this.reset,
    }
    if (Object.hasOwn(keys, e.key)) {
      e.preventDefault()
      this.change(keys[e.key])
    }
  }
  private smallFace() {
    const rotation = angle(this.current, this.min, this.max, false)
    return svg`<svg viewBox="0 0 32 32" aria-hidden="true">
      <g transform="translate(-34 -19)" fill="none" stroke-width="2">
        <path d=${arc(-135, 135, 15)} stroke="var(--gl-auxiliary)" opacity=".33"/>
        <path d=${arc(-135, rotation, 15)} stroke="var(--gl-accent)"/>
      </g>
      <image x="4" y="4" width="24" height="24" href=${this.light ? smallLight : smallDark} transform="rotate(${rotation} 16 16)" />
    </svg>`
  }
  private face(vintage: boolean) {
    const width = vintage ? 2 : 5,
      r = 30 - width / 2
    const limit = !this.bipolar && (this.ticks === 3 || this.ticks === 4) ? 90 : 135
    const rotation = (angle(this.current, this.min, this.max, this.bipolar) * limit) / 135
    const start = this.bipolar && this.min < 0 && this.max > 0 ? 0 : -limit
    const ticks = clamp(Math.round(this.ticks), 0, 24)
    return svg`<g class=${vintage ? 'vintage' : 'classic'}>
      <g fill="none" stroke-width=${width}>
        <path d=${arc(-limit, limit, r)} stroke="var(--gl-auxiliary)" opacity=".66"/>
        <path d=${arc(start, rotation, r)} stroke="var(--gl-accent)"/>
      </g>
      ${Array.from({ length: ticks }, (_, i) => svg`<path transform="rotate(${-limit + (i * 2 * limit) / Math.max(1, ticks - 1)} 50 35)" d="M50 1V3" stroke="currentColor" opacity=".66"/>`)}
      <g transform="rotate(${rotation} 50 35)">
        ${
          vintage
            ? svg`<g transform="translate(25 10)">${unsafeSVG(ticks ? steppedBody : vintageBody)}</g>`
            : svg`<circle cx="50" cy="35" r="23" fill="currentColor"/>`
        }
        <path visibility=${vintage && ticks ? 'hidden' : 'visible'} d=${vintage ? 'M50 15V35' : 'M50 15V23'} stroke="var(--gl-background)" stroke-width="var(--gl-line)" stroke-linecap="round"/>
      </g>
    </g>`
  }
  render() {
    const [mantissa, exponent = '0'] = String(this.step).split('e')
    const digits = Math.min(100, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent))
    const valueText = digits > 0 ? this.current.toFixed(digits) : String(this.current)
    const sign = this.bipolar && this.current > 0 ? '+' : ''
    const readout = this.readout || sign + valueText + this.unit
    return html`<div
        class="dial"
        role="slider"
        aria-label=${this.label}
        aria-valuetext=${readout}
        aria-orientation="vertical"
        aria-valuenow=${this.current}
        aria-valuemin=${this.min}
        aria-valuemax=${this.max}
        aria-disabled=${this.disabled}
        tabindex=${this.disabled ? -1 : 0}
        @keydown=${this.key}
        @pointerdown=${(e: PointerEvent) => !this.disabled && this.interaction.start(e, this.current)}
        @pointermove=${(e: PointerEvent) => this.interaction.move(e, this.min, this.max, (v) => this.change(v))}
        @lostpointercapture=${() => this.interaction.stop()}
        @dblclick=${this.doubleClick}
      >
        <div class="label">${this.label}</div>
        ${this.small ? this.smallFace() : svg`<svg viewBox="0 0 100 80" aria-hidden="true">${this.face(false)}${this.face(true)}</svg>`}
        <span class="readout">${this.interaction.editing ? '' : readout}</span>
      </div>
      ${this.interaction.render()}`
  }
}
