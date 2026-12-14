import { html } from 'lit'
import '../src/index.ts'
import './preview.css'
export default {
  globalTypes: {
    playing: { description: 'Run silent signal simulation' },
    theme: {
      description: 'Gluon appearance',
      toolbar: {
        icon: 'paintbrush',
        dynamicTitle: true,
        items: ['Classic Dark', 'Classic Light', 'Vintage Dark', 'Vintage Light'].map((title) => ({
          title,
          value: title.toLowerCase().replace(' ', '-'),
        })),
      },
    },
  },
  initialGlobals: { playing: false, theme: 'classic-dark' },
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    backgrounds: { disable: true },
    options: { storySort: { order: ['Gluon', 'Controls', 'Meters', 'Foundations'] } },
  },
  decorators: [
    (story, { globals, viewMode }) =>
      html` <div data-gluon="${globals.theme}" class="stage ${viewMode}">${story()}</div>`,
  ],
}
