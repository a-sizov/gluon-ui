import { GlMapValue } from './map-value'
export * from './map-value'
import { GlCompressor } from './compressor'
export * from './compressor'
export * from './session'
import { GlOut } from './out'
export * from './out'
import { GlGauge } from './gauge'
export * from './gauge'
import '@fontsource-variable/roboto'
import '@fontsource-variable/kode-mono'
import './themes.css'
import { GlLogo, GlButton, GlCheckbox, GlSelector, GlMeter } from './controls'
import { GlIcon } from './icon'
import { GlKnob } from './knob'

export * from './geometry'
export * from './controls'
export * from './icon'
export * from './knob'

const elements = {
  'gl-map-value': GlMapValue,
  'gl-compressor': GlCompressor,
  'gl-icon': GlIcon,
  'gl-logo': GlLogo,
  'gl-knob': GlKnob,
  'gl-button': GlButton,
  'gl-checkbox': GlCheckbox,
  'gl-selector': GlSelector,
  'gl-meter': GlMeter,
  'gl-gauge': GlGauge,
  'gl-out': GlOut,
}
for (const [tag, C] of Object.entries(elements)) {
  if (!customElements.get(tag)) customElements.define(tag, C)
}
type GluonElements = { [K in keyof typeof elements]: InstanceType<(typeof elements)[K]> }
declare global {
  interface HTMLElementTagNameMap extends GluonElements {}
}
