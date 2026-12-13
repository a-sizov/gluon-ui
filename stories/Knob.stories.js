import { html } from 'lit'
import { useArgs } from 'storybook/preview-api'

export default {
  title: 'Controls/Knob',
  tags: ['autodocs'],
  parameters: {
    docs: {
      description: {
        component:
          'Drag vertically. Hold Shift for fine adjustment. Use arrow keys, Home and End. Double-click or press Enter to reset. Bipolar values start at twelve o’clock.',
      },
    },
  },
  args: {
    label: 'Out Vol',
    value: 0,
    min: -12,
    max: 12,
    step: 0.1,
    unit: ' dB',
    bipolar: true,
    reset: 0,
    ticks: 0,
    disabled: false,
  },
  argTypes: {
    value: { control: 'number' },
    step: { control: { type: 'number', min: 0.001 } },
    ticks: { control: { type: 'range', min: 0, max: 24 } },
  },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<div class="sample">
      <gl-knob
        .label=${a.label}
        .unit=${a.unit}
        .value=${a.value}
        .min=${a.min}
        .max=${a.max}
        .step=${a.step}
        .ticks=${a.ticks}
        .reset=${a.reset}
        .bipolar=${a.bipolar}
        .disabled=${a.disabled}
        @input=${(e) => set(e.detail)}
      ></gl-knob>
    </div>`
  },
}
export const Bipolar = {}
export const Continuous = {
  args: {
    label: 'Mix',
    value: 70,
    min: 0,
    max: 100,
    step: 1,
    unit: '%',
    bipolar: false,
    reset: 100,
  },
}
export const Stepped = {
  args: {
    label: 'Ratio',
    value: 4,
    min: 1,
    max: 10,
    step: 1,
    ticks: 10,
    unit: ':1',
    bipolar: false,
    reset: 1,
  },
}
export const Sweep = {
  parameters: { controls: { disable: true } },
  render: () =>
    html`<div class="sample">
      ${[-12, -6, 0, 6, 12].map((v) => html`<gl-knob bipolar value=${v}></gl-knob>`)}
    </div>`,
}
