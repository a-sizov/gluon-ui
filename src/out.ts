import { LitElement, html, css } from 'lit'
import { deltaLocks, limits, type Delta } from './session'

export class GlOut extends LitElement {
  static properties = {
    baseline: { attribute: false },
    stereo: { type: Number },
    mix: { type: Number },
    volume: { type: Number },
    bypassed: { type: Boolean },
    delta: { type: String },
  }
  baseline = { stereo: 100, mix: 100, volume: 0 }
  stereo = 100
  mix = 100
  volume = 0
  bypassed = false
  delta: Delta = ''
  static styles = css`
    :host {
      display: grid;
      box-sizing: border-box;
      width: 120px;
      height: 420px;
      padding: 10px;
      background: var(--gl-background);
      font: var(--gl-font);
      color: var(--gl-primary);
      grid-template-rows: 20px repeat(3, 100px);
      gap: 20px;
    }
    header {
      position: relative;
      text-align: center;
    }
    button {
      position: absolute;
      left: 0;
      top: 0;
      cursor: pointer;
      background: none;
      border: 0;
      padding: 0;
      color: inherit;
    }
    button:hover {
      background: var(--gl-auxiliary);
      border-radius: var(--gl-radius-control);
    }
    button:focus-visible {
      outline: 2px solid var(--gl-accent);
    }
  `
  private updateValue(key: 'stereo' | 'mix' | 'volume', e: CustomEvent<{ value: number }>) {
    e.stopPropagation()
    this[key] = e.detail.value
    this.notify()
  }
  private notify() {
    const { stereo, mix, volume, bypassed } = this
    this.dispatchEvent(
      new CustomEvent('input', {
        bubbles: true,
        composed: true,
        detail: { stereo, mix, volume, bypassed },
      }),
    )
  }
  render() {
    return html`<header>
        <button
          type="button"
          aria-pressed=${!this.bypassed}
          aria-label="Output enabled"
          title="${this.bypassed ? 'Enable processing' : 'Bypass'}"
          @click=${() => {
            this.bypassed = !this.bypassed
            this.notify()
          }}
        >
          <gl-icon name=${this.bypassed ? 'off' : 'on'}></gl-icon></button
        >Out
      </header>
      ${(['stereo', 'mix', 'volume'] as const).map(
        (key, i) =>
          html`<gl-knob
            .label=${['Stereo', 'Mix', 'Out Vol'][i]}
            .value=${this[key]}
            .disabled=${this.bypassed || deltaLocks(this.delta, key)}
            .min=${i === 2 ? -12 : 0}
            .max=${i === 2 ? 12 : 100}
            .step=${key === 'volume' ? 0.1 : limits[key][2]}
            .reset=${this.baseline[key]}
            .unit=${i === 2 ? ' dB' : '%'}
            .bipolar=${i === 2}
            @input=${(e: CustomEvent) => this.updateValue(key, e)}
          >
          </gl-knob>`,
      )} `
  }
}
