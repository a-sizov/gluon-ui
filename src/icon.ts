import { LitElement, html, css } from 'lit'
import { unsafeHTML } from 'lit/directives/unsafe-html.js'

// Only build-time Figma files can be rendered. No user-supplied SVG.
const icons = import.meta.glob<string>(['../assets/*/*.svg', '!../assets/*/knob*.svg'], {
  query: '?raw',
  import: 'default',
  eager: true,
})
export const iconNames = Object.keys(icons)
  .filter((k) => k.includes('/classic/'))
  .map((k) => k.split('/').pop()!.slice(0, -4))

export class GlIcon extends LitElement {
  static properties = { name: {} }
  name = 'settings'
  static styles = css`
    :host {
      width: 20px;
      height: 20px;
      display: inline-flex;
      vertical-align: middle;
      flex-shrink: 0;
    }
    svg,
    span {
      width: 100%;
      height: 100%;
    }
  `
  render() {
    return ['classic', 'vintage'].map(
      (t) =>
        html`<span aria-hidden="true" style="display:var(--gl-${t})">
          ${unsafeHTML(icons[`../assets/${t}/${this.name}.svg`] ?? '')}</span
        >`,
    )
  }
}
