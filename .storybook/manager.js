import { addons } from 'storybook/manager-api'
import { create } from 'storybook/theming'
addons.setConfig({
  theme: create({
    base: 'light',
    brandTitle: 'Gluon UI',
    brandUrl: 'https://github.com/a-sizov/gluon-ui',
    colorSecondary: '#2477b6',
    colorPrimary: '#C81C1C',
  }),
})
addons.setConfig({
  layoutCustomisations: {
    showPanel(state, defaultValue) {
      return state.storyId?.startsWith('gluon-screens--') ? false : defaultValue
    },
  },
})
