import { html } from 'lit'
import { useGlobals } from 'storybook/preview-api'
import { keyed } from 'lit/directives/keyed.js'

export default {
  title: 'Gluon/Screens',
  parameters: {
    layout: 'fullscreen',
    options: { bottomPanelHeight: 0 },
    controls: { disable: true },
    actions: { disable: true },
  },
  render: function Render(_, context) {
    const [{ theme }, setGlobals] = useGlobals()
    return keyed(
      context.id,
      html`<gl-compressor
        .theme=${theme}
        .screen=${context.parameters.entry}
        @learn-finish=${(e) => {
          e.detail.makeup = 6.3
        }}
        @theme-change=${(e) => setGlobals(e.detail)}
      ></gl-compressor>`,
    )
  },
}
export const Compressor = { parameters: { entry: 'compressor' } }
export const Presets = { parameters: { entry: 'presets' } }
export const Oversampling = { parameters: { entry: 'oversampling' } }
export const GluonMap = { parameters: { entry: 'map' } }
export const Settings = { parameters: { entry: 'settings' } }
