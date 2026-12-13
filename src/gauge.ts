import { LitElement, html, css, svg } from 'lit'
import { FULL_RANGE } from './session'
import { clamp } from './geometry'

export class GlGauge extends LitElement {
  static properties = {
    reduction: { type: Number },
    range: { type: Number },
    compressionRange: { type: Number },
  }
  reduction = 0
  range = 40
  compressionRange = FULL_RANGE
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
    const fraction = clamp(this.reduction / this.range, 0, 1)
    const xy = (i: number, r: number) => {
      const a = ((-67.5 + i * 135) * Math.PI) / 180
      return [90 + r * Math.sin(a), 100 - r * Math.cos(a)]
    }
    const [x, y] = xy(fraction, 70)
    return html`<svg
      viewBox="0 0 180 120"
      role="img"
      aria-label="Gain reduction ${this.reduction} dB"
    >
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
