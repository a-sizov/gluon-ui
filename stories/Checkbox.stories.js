import { html } from 'lit'
import { useArgs } from 'storybook/preview-api'
export default {
  title: 'Controls/Checkbox',
  tags: ['autodocs'],
  args: { checked: false, disabled: false, label: 'Check for updates automatically' },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<div class="sample">
      <gl-checkbox
        .checked=${a.checked}
        .label=${a.label}
        .disabled=${a.disabled}
        @change=${(e) => set(e.detail)}
      ></gl-checkbox>
    </div>`
  },
}
export const Default = {}
export const Checked = { args: { checked: true } }
export const Disabled = { args: { disabled: true } }
