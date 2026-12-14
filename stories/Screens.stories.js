import './window.js'
import { html } from 'lit'
import { useGlobals } from 'storybook/preview-api'
import { keyed } from 'lit/directives/keyed.js'

export default {
  title: 'Gluon/Screens',
  args: { track: 'Addictive Drums 2' },
  parameters: {
    layout: 'fullscreen',
    options: { bottomPanelHeight: 0 },
    controls: { disable: true },
    actions: { disable: true },
  },
  render: function Render({ track, instanceCount = 4 }, context) {
    const [{ theme, playing }, setGlobals] = useGlobals()
    return keyed(
      context.id,
      html`<gl-preview
        track=${track}
        ?playing=${playing}
        @playing-change=${(e) => setGlobals(e.detail)}
      >
        <gl-compressor
          .theme=${theme}
          .instanceCount=${instanceCount}
          .screen=${context.parameters.entry}
          @theme-change=${(e) => setGlobals(e.detail)}
        ></gl-compressor>
      </gl-preview>`,
    )
  },
}
export const Compressor = { parameters: { entry: 'compressor' } }
export const Presets = { parameters: { entry: 'presets' } }
export const Oversampling = { parameters: { entry: 'oversampling' } }
export const GluonMap = { parameters: { entry: 'map' } }
export const LongInstanceList = {
  args: { instanceCount: 24 },
  parameters: { entry: 'map' },
}
export const Settings = { parameters: { entry: 'settings' } }
