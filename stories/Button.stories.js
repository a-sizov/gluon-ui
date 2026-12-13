import { html } from 'lit'
import { useArgs } from 'storybook/preview-api'
import { iconNames } from '../src/icon'
export default {
  title: 'Controls/Button',
  tags: ['autodocs'],
  args: { label: 'Gluon map', icon: 'link-map', active: false, compact: false, disabled: false },
  argTypes: { icon: { control: 'select', options: ['', ...iconNames] } },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<div class="sample">
      <gl-button
        .label=${a.label}
        .icon=${a.icon}
        .active=${a.active}
        .compact=${a.compact}
        .disabled=${a.disabled}
        @click=${() => !a.disabled && set({ active: !a.active })}
      ></gl-button>
    </div>`
  },
}
export const Default = {}
export const Compact = { args: { label: 'L', icon: '', compact: true } }
export const Icon = { args: { icon: 'settings', label: '' } }
