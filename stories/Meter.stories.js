import { html } from 'lit'
const percent = { control: { type: 'range', min: 0, max: 100, step: 1 } }
export default {
  title: 'Meters/In Out',
  tags: ['autodocs'],
  args: { input: 80, output: 54, width: 120, labels: true },
  argTypes: {
    input: percent,
    output: percent,
    width: { control: { type: 'range', min: 54, max: 300 } },
  },
  render: (a) =>
    html`<div class="sample">
      <gl-meter
        style="width:${a.width}px"
        .input=${a.input}
        .output=${a.output}
        .labels=${a.labels}
      ></gl-meter>
    </div>`,
}
export const Header = {}
export const GluonMap = { args: { width: 58, labels: false } }
