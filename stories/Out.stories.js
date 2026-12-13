import { html } from 'lit'
import { useArgs } from 'storybook/preview-api'
export default {
  title: 'Controls/Out',
  tags: ['autodocs'],
  args: { stereo: 100, mix: 100, volume: 0, bypassed: false },
  parameters: {
    docs: {
      description: {
        component:
          'The Out power button controls bypass. Turning processing back on restores the previous settings.',
      },
    },
  },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<gl-out
      .stereo=${a.stereo}
      .mix=${a.mix}
      .volume=${a.volume}
      .bypassed=${a.bypassed}
      @input=${(e) => set(e.detail)}
    ></gl-out>`
  },
}
export const Enabled = {}
export const Bypassed = { args: { bypassed: true } }
