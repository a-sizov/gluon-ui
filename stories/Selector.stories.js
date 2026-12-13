import { html } from 'lit'
import { useArgs } from 'storybook/preview-api'
export default {
  title: 'Controls/Selector',
  tags: ['autodocs'],
  args: {
    label: 'Oversampling',
    options: ['1x', '2x', '4x', '8x', '16x'],
    value: '4x',
    vertical: false,
    disabled: false,
  },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<div class="sample">
      <gl-selector
        .label=${a.label}
        .value=${a.value}
        .options=${a.options}
        .vertical=${a.vertical}
        .disabled=${a.disabled}
        @change=${(e) => set(e.detail)}
      ></gl-selector>
    </div>`
  },
}
export const Horizontal = {}
export const Vertical = {
  args: { label: 'Type', value: 'Hard', options: ['Lim', 'Soft', 'Hard'], vertical: true },
}
