import { FULL_RANGE } from '../src/session'
import { html } from 'lit'
export default {
  title: 'Meters/Gain reduction',
  tags: ['autodocs'],
  args: { reduction: 8, range: 40, compressionRange: FULL_RANGE },
  argTypes: {
    range: { control: 'radio', options: [12, 20, 40] },
    compressionRange: {
      name: 'Compression Range',
      control: { type: 'select', labels: { [FULL_RANGE]: 'Full' } },
      options: [0, 5, 10, 20, 40, FULL_RANGE],
    },
    reduction: { control: { type: 'range', min: 0, max: 40, step: 0.1 } },
  },
  render: (a) =>
    html`<div class="sample">
      <gl-gauge
        .reduction=${a.reduction}
        .range=${a.range}
        .compressionRange=${a.compressionRange}
      ></gl-gauge>
    </div>`,
}
export const Gauge = {}
