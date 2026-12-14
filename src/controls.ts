import { LitElement, html, css, nothing } from 'lit'
import { clamp } from './geometry'
import { centeredEdge } from './edge'

const common = css`
  :host {
    display: inline-flex;
    font: var(--gl-font);
    color: var(--gl-primary);
    vertical-align: middle;
  }
  button,
  label {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    gap: 5px;
    font: inherit;
    color: inherit;
  }
  button {
    border: 0;
    background: transparent;
    padding: 0;
    border-radius: var(--gl-radius-control);
  }
  button:where(:hover:enabled:not(.selected):not([aria-pressed='true'])) {
    background: var(--gl-auxiliary);
  }
  :focus-visible {
    outline: 2px solid var(--gl-accent);
    outline-offset: 2px;
    z-index: 1;
  }
  :disabled {
    opacity: var(--gl-opacity-secondary);
    cursor: default;
  }
`

export class GlLogo extends LitElement {
  static styles = [
    common,
    css`
      :host {
        font-size: var(--gl-typography-brand-size);
        line-height: var(--gl-typography-brand-line-height);
        color: var(--gl-brand-glu);
      }
      span {
        color: var(--gl-accent);
      }
    `,
  ]
  render() {
    return html`GLU<span>ON</span>`
  }
}

export class GlButton extends LitElement {
  static properties = {
    label: {},
    icon: {},
    progress: { attribute: false },
    compact: { type: Boolean },
    active: { type: Boolean },
    disabled: { type: Boolean },
    hint: {},
  }
  label = ''
  hint = ''
  icon = ''
  progress?: { started: number; duration: number }
  compact = false
  disabled = false
  active = false
  static styles = [
    common,
    css`
      button {
        min-width: 30px;
        height: 30px;
        padding: 0 10px;
      }
      .icon {
        padding: 0;
      }
      .compact {
        min-width: 20px;
        height: 20px;
        padding: 0;
      }
      .compact:not(.icon) {
        box-shadow: inset 0 0 0 1px var(--gl-auxiliary);
      }
      button[aria-busy='true'] {
        position: relative;
        color: var(--gl-primary);
        background: color-mix(in srgb, var(--gl-accent) 17%, var(--gl-background));
        box-shadow: inset 0 0 0 1px color-mix(in srgb, var(--gl-accent) 50%, transparent);
      }
      .progress {
        position: absolute;
        inset: 0;
        width: 100%;
        height: 100%;
        pointer-events: none;
        fill: none;
        stroke: var(--gl-accent);
        stroke-width: 2;
        stroke-dasharray: 100;
        animation: measure linear both;
      }
      .progress rect {
        width: calc(100% - 2px);
        height: calc(100% - 2px);
        rx: max(0px, var(--gl-radius-control) - 1px);
      }
      @keyframes measure {
        from {
          stroke-dashoffset: 100;
        }
        to {
          stroke-dashoffset: 0;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        .progress {
          animation-timing-function: steps(10);
        }
      }
      button.selected,
      button:active:not(:disabled) {
        background: var(--gl-accent);
        color: var(--gl-primary-inverted);
      }
    `,
  ]
  private progressDelay = 0
  protected willUpdate(changed: Map<PropertyKey, unknown>) {
    // When the user opens Map, resume the same measurement in the new button.
    if (changed.has('progress') && this.progress)
      this.progressDelay = Math.min(0, this.progress.started - performance.now())
  }
  render() {
    const progress = this.disabled ? undefined : this.progress
    return html`<button
      type="button"
      aria-busy=${progress ? 'true' : nothing}
      class="${this.compact ? 'compact' : ''} ${this.label ? '' : 'icon'} ${this.active ? 'selected' : ''}"
      aria-label=${this.hint || this.label || this.icon}
      title=${progress ? 'Measuring loudness · Click to cancel' : this.hint || nothing}
      ?disabled=${this.disabled}
    >
      ${
        progress
          ? html`<svg
              class="progress"
              aria-hidden="true"
              style="animation-duration: ${progress.duration}ms; animation-delay: ${this.progressDelay}ms"
            >
              <rect x="1" y="1" pathLength="100" />
            </svg>`
          : nothing
      }
      ${this.icon ? html`<gl-icon .name=${this.icon}></gl-icon>` : nothing}${this.label}
    </button>`
  }
}

export class GlCheckbox extends LitElement {
  static properties = { label: {}, checked: { type: Boolean }, disabled: { type: Boolean } }
  label = 'Check for updates automatically'
  checked = false
  disabled = false
  static styles = [
    common,
    css`
      label {
        position: relative;
        gap: 10px;
      }
      input {
        appearance: none;
        box-sizing: border-box;
        width: 18px;
        height: 18px;
        margin: 1px;
        border: var(--gl-border-control) solid var(--gl-accent);
        border-radius: var(--gl-radius-checkbox);
        cursor: pointer;
      }
      input:checked {
        background: var(--gl-accent);
      }
      gl-icon {
        position: absolute;
        left: 0;
        top: 0;
        pointer-events: none;
        color: var(--gl-primary-inverted);
      }
      label:has(:disabled) {
        opacity: 0.5;
        cursor: default;
      }
    `,
  ]
  private toggle(e: Event) {
    this.checked = (e.target as HTMLInputElement).checked
    this.dispatchEvent(
      new CustomEvent('change', {
        detail: { checked: this.checked },
        bubbles: true,
        composed: true,
      }),
    )
  }
  render() {
    return html`<label
      ><input
        type="checkbox"
        .checked=${this.checked}
        ?disabled=${this.disabled}
        @change=${this.toggle}
      />${this.checked ? html`<gl-icon name="check"></gl-icon>` : nothing}${this.label}</label
    >`
  }
}

export class GlSelector extends LitElement {
  static properties = {
    label: {},
    options: { type: Array },
    icons: { type: Array },
    value: {},
    vertical: { type: Boolean },
    disabled: { type: Boolean },
  }
  label = 'Type'
  icons: string[] = []
  options = ['Lim', 'Soft', 'Hard']
  value = 'Hard'
  vertical = false
  disabled = false
  static styles = [
    common,
    css`
      div {
        position: relative;
        display: flex;
        box-shadow: inset 0 0 0 var(--gl-border-selector-inside) var(--gl-auxiliary);
        border-radius: var(--gl-radius-control);
      }
      div::before,
      div::after {
        content: '';
        display: var(--gl-classic);
        position: absolute;
        inset: 0;
        border-radius: inherit;
        pointer-events: none;
      }
      div::before {
        background: var(--gl-background);
      }
      div::after {
        ${centeredEdge}
      }
      div[aria-disabled='true'] {
        opacity: var(--gl-opacity-secondary);
      }
      div[aria-disabled='true'] button:disabled {
        opacity: 1;
      }
      .vertical {
        flex-direction: column;
      }
      button {
        min-width: var(--item-width, 60px);
        height: var(--item-height, 20px);
        padding: 0 5px;
        position: relative;
        isolation: isolate;
      }
      div button::before {
        content: '';
        position: absolute;
        z-index: -1;
        inset: var(--gl-border-classic);
        border-radius: max(0px, var(--gl-radius-control) - var(--gl-border-classic));
      }
      div button:hover:enabled {
        background: transparent;
      }
      button:hover:enabled:not([aria-pressed='true'])::before {
        background: var(--gl-auxiliary);
      }
      button[aria-pressed='true'] {
        color: var(--gl-background);
      }
      div button[aria-pressed='true']::before {
        background: var(--gl-primary);
      }
    `,
  ]
  private select(value: string) {
    if (value === this.value) return
    this.value = value
    this.dispatchEvent(
      new CustomEvent('change', { detail: { value }, bubbles: true, composed: true }),
    )
  }
  render() {
    return html`<div
      role="group"
      aria-disabled=${this.disabled}
      aria-label=${this.label}
      class=${this.vertical ? 'vertical' : ''}
    >
      ${this.options.map(
        (option, i) =>
          html`<button
            type="button"
            aria-pressed=${option === this.value}
            ?disabled=${this.disabled}
            @click=${() => this.select(option)}
          >
            ${option}${this.icons[i] ? html`<gl-icon .name=${this.icons[i]}></gl-icon>` : nothing}
          </button>`,
      )}
    </div>`
  }
}

export class GlMeter extends LitElement {
  static properties = {
    input: { type: Number },
    output: { type: Number },
    labels: { type: Boolean },
  }
  input = 0
  output = 0
  labels = false
  static styles = css`
    :host {
      display: inline-grid;
      width: 100px;
      gap: 4px;
      vertical-align: middle;
      font: var(--gl-font);
      font-size: 8px;
      color: var(--gl-primary);
    }
    .row {
      display: flex;
      align-items: center;
      height: 6px;
      gap: 5px;
    }
    span {
      width: 15px;
      text-align: right;
    }
    .track {
      height: 6px;
      flex: 1;
      position: relative;
    }
    .track:before {
      content: '';
      position: absolute;
      inset: 0;
      background: var(--gl-auxiliary);
      opacity: var(--gl-opacity-secondary);
    }
    .bar {
      transform-origin: left center;
      position: relative;
      background: var(--gl-accent);
      height: 6px;
    }
  `
  render() {
    return [this.input, this.output].map((level, i) => {
      const label = i ? 'OUT' : 'IN',
        v = clamp(level, 0, 100)
      return html`<div class="row">
        ${this.labels ? html`<span>${label}</span>` : nothing}
        <div
          class="track"
          role="meter"
          aria-label=${label}
          aria-valuenow=${v}
          aria-valuemin="0"
          aria-valuemax="100"
        >
          <div class="bar" style="transform:scaleX(${v / 100})"></div>
        </div>
      </div>`
    })
  }
}
