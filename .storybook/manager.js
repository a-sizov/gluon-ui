import { createElement as el } from 'react'
import { PlayIcon, StopIcon } from '@storybook/icons'
import { IconButton } from 'storybook/internal/components'
import { addons, types, useGlobals } from 'storybook/manager-api'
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

function Transport() {
  const [{ playing }, update] = useGlobals()
  const label = playing ? 'Stop' : 'Play'
  return el(
    IconButton,
    {
      title: label,
      'aria-label': label,
      'aria-pressed': !!playing,
      active: !!playing,
      onClick: () => update({ playing: !playing }),
      style: { width: 'auto', gap: 6, padding: '0 9px' },
    },
    el(playing ? StopIcon : PlayIcon),
    label,
  )
}
addons.register('gluon/transport', () => {
  addons.add('gluon/transport/play', {
    type: types.TOOL,
    title: 'Play',
    match: ({ viewMode, storyId }) =>
      viewMode === 'story' && storyId?.startsWith('gluon-screens--'),
    render: Transport,
  })
})
