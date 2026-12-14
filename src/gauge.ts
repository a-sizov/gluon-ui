import { LitElement, html, css, svg } from 'lit'
import { FULL_RANGE } from './session'
import { clamp } from './geometry'

export class GlGauge extends LitElement {
  static properties = {
    reduction: { type: Number, noAccessor: true },
    range: { type: Number },
    compressionRange: { type: Number },
  }
  private target = 0
  private position = 0
  private follower = 0
  private frame?: number
  private lastTime = 0
  private needle?: SVGSVGElement
  private face?: SVGSVGElement

  get reduction() {
    return this.target
  }
  set reduction(db: number) {
    if (!Number.isFinite(db)) db = 0
    if (db === this.target) return
    this.target = db
    if (!this.needle || !this.isConnected) return
    this.updateLabel()
    if (this.frame === undefined && this.position !== this.destination) {
      this.lastTime = performance.now()
      this.frame = requestAnimationFrame(this.move)
    }
  }
  private get limit() {
    return this.compressionRange === FULL_RANGE
      ? this.range
      : Math.min(this.range, this.compressionRange)
  }
  private get destination() {
    return clamp(this.target, 0, this.limit)
  }
  private updateLabel() {
    this.face?.setAttribute('aria-label', 'Gain reduction ' + this.target.toFixed(1) + ' dB')
  }
  private rotate() {
    this.needle!.style.transform = 'rotate(' + (-67.5 + (135 * this.position) / this.range) + 'deg)'
  }
  private move = (now: number) => {
    // Exact two-pole damping with a 24 ms time constant, independent of display Hz.
    const dt = Math.max(0, now - this.lastTime) / 24
    this.lastTime = now
    const decay = Math.exp(-dt)
    const target = this.destination
    const offset = this.follower - target
    this.position = target + (this.position - target + offset * dt) * decay
    this.follower = target + offset * decay
    if (Math.max(Math.abs(this.position - target), Math.abs(this.follower - target)) < 0.001) {
      this.position = this.follower = target
      this.frame = undefined
    } else {
      this.frame = requestAnimationFrame(this.move)
    }
    this.rotate()
  }
  protected updated() {
    this.face = this.renderRoot.querySelector('svg')!
    this.needle = this.renderRoot.querySelector<SVGSVGElement>('.needle')!
    if (this.frame === undefined) this.position = this.follower = this.destination
    // A lower Range must cap even a needle already in flight.
    this.position = Math.min(this.position, this.limit)
    this.follower = Math.min(this.follower, this.limit)
    this.rotate()
    this.updateLabel()
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    if (this.frame !== undefined) cancelAnimationFrame(this.frame)
    this.frame = undefined
  }
  connectedCallback() {
    super.connectedCallback()
    if (this.hasUpdated) this.requestUpdate()
  }

  range = 40
  compressionRange = FULL_RANGE
  static styles = css`
    :host {
      display: inline-block;
      position: relative;
      overflow: clip;
      width: 180px;
      font: var(--gl-font);
      color: var(--gl-primary);
    }
    svg {
      display: block;
      width: 100%;
    }
    svg:first-of-type {
      border-radius: var(--gl-radius-control);
      background: var(--gl-base);
    }
    .needle {
      position: absolute;
      /* Rasterize at 2x so the hairline stays crisp as the compositor rotates it.
         Keep the pivot (90, 100) fixed in the 180 x 120 face. */
      width: 200%;
      left: -50%;
      top: -83.333333%;
      scale: 0.5;
      pointer-events: none;
      transform-origin: 50% 83.333333%;
      will-change: transform;
    }
    text {
      font: var(--gl-font);
      fill: currentColor;
      text-anchor: middle;
      dominant-baseline: middle;
    }
  `
  render() {
    const twelve = this.range === 12
    const labels = twelve
      ? [
          [15, 70],
          [30, 45],
          [59, 27],
          [90, 20],
          [121, 27],
          [150, 45],
          [165, 70],
        ]
      : [
          [15, 70],
          [38, 39],
          [71, 20],
          [110, 20],
          [142, 39],
          [165, 70],
        ]
    const subdivisions = twelve ? 5 : 4
    const ticks = (labels.length - 1) * subdivisions
    const xy = (i: number, r: number) => {
      const a = ((-67.5 + i * 135) * Math.PI) / 180
      return [90 + r * Math.sin(a), 100 - r * Math.cos(a)]
    }
    return html`<svg viewBox="0 0 180 120" role="img">
        ${
          this.compressionRange >= 0 && this.compressionRange < this.range
            ? svg`<path
        d="M${xy(this.compressionRange / this.range, 66)} A66 66 0 0 1 ${xy(1, 66)}"
        stroke="var(--gl-auxiliary)"
        fill="none"
        stroke-width="8"
      />`
            : ''
        }
        ${Array.from({ length: ticks + 1 }, (_, i) => {
          const major = i % subdivisions === 0
          return svg`<path d="M${xy(i / ticks, 70)} L${xy(i / ticks, major ? 62 : 68)}" stroke="currentColor"/>`
        })}
        ${labels.map(([tx, ty], i) => svg`<text x=${tx} y=${ty}>${(i * this.range) / (labels.length - 1)}</text>`)}
      </svg>
      <svg class="needle" viewBox="0 0 180 120" aria-hidden="true">
        <line
          x1="90"
          y1="100"
          x2="90"
          y2="30"
          stroke="var(--gl-accent)"
          stroke-width="var(--gl-line)"
        />
        <circle cx="90" cy="100" r="4.5" fill="var(--gl-base)" stroke="var(--gl-accent)" />
      </svg>`
  }
}
