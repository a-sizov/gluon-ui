import { LitElement, html, css, svg } from 'lit'
import { clamp } from './geometry'

export class GlGauge extends LitElement {
  static properties = { reduction: { type: Number }, range: { type: Number } }
  reduction = 0
  range = 40
  static styles = css`
    :host {
      display: inline-block;
      width: 180px;
      font: var(--gl-font);
      color: var(--gl-primary);
    }
    svg {
      display: block;
      width: 100%;
      border-radius: var(--gl-radius-control);
      background: var(--gl-base);
    }
    text {
      font: var(--gl-font);
      fill: currentColor;
      text-anchor: middle;
      dominant-baseline: middle;
    }
  `
  render() {
    const fraction = clamp(this.reduction / this.range, 0, 1)
    const xy = (i: number, r: number) => {
      const a = ((-68 + i * 136) * Math.PI) / 180
      return [90 + r * Math.sin(a), 100 - r * Math.cos(a)]
    }
    const [x, y] = xy(fraction, 70)
    return html`<svg
      viewBox="0 0 180 120"
      role="img"
      aria-label="Gain reduction ${this.reduction} dB"
    >
      <path
        d="M${xy(0.2, 66)} A66 66 0 0 1 ${xy(1, 66)}"
        stroke="var(--gl-auxiliary)"
        fill="none"
        stroke-width="8"
      />
      ${Array.from({ length: 21 }, (_, i) => {
        const [tx, ty] = xy(i / 20, 81),
          major = i % 4 === 0
        return svg`<path d="M${xy(i / 20, 70)} L${xy(i / 20, major ? 62 : 68)}" stroke="currentColor"/>
          ${major ? svg`<text x=${tx} y=${ty}>${+((i * this.range) / 20).toFixed(1)}</text>` : ''}`
      })}
      <line
        x1="90"
        y1="100"
        x2=${x}
        y2=${y}
        stroke="var(--gl-accent)"
        stroke-width="var(--gl-line)"
      />
      <circle cx="90" cy="100" r="4.5" fill="var(--gl-base)" stroke="var(--gl-accent)" />
    </svg>`
  }
}
