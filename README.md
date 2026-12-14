# Gluon UI

Web components for the Gluon compressor. The demo has four themes and interactive screens. [Figma](https://www.figma.com/design/2r0G6Vh93B5iNHfgkTtdbO/GLUON-1.3-UI?node-id=1308-10657)

## Run

Use Node.js 22.12 or later.

```sh
npm ci
npm run storybook
```

Open [Storybook](http://localhost:6006). Under **Gluon → Screens**, choose **Compressor** or **Long Instance List**. The long list has 24 instances. The rows scroll and the column labels stay visible.

- Drag a knob or a map value to change it. Double-click the value or press F2 to type. Double-click the knob to reset it.
- **Play** runs the meters and Learn in silence. **Out** turns processing on or off. **Δ** shows the change made by one block.
- The demo models the UI. It has no DAW or audio output.

## Build and share

```sh
npm run build:storybook
npm test
npm run test:browser
```

The browser tests use Chromium. Set `CHROMIUM` if it is installed in a custom path. Share the `storybook-static/` folder as a zip. From that folder, run `python3 -m http.server 6006` and open [Storybook](http://localhost:6006).

## Use the components

Run `npm run build` and copy `dist/`. Load `gluon-ui.css` and `gluon-ui.js`. See [the HTML example](example/index.html).

- Set `data-gluon` to `classic-dark`, `classic-light`, `vintage-dark`, or `vintage-light`.
- Use `<gl-compressor screen="map" instance-count="24">` to set the first screen and the number of demo instances. The count includes CURRENT.
- Set `gainReduction` in dB and `levels` to an array of `{ input, output }` values from 0 to 100. Put CURRENT first.
- Listen for `parameters-change`, `theme-change`, and `screen-change` on the compressor. Controls send changes in `event.detail`.
- Learn sends `learn-start` with `index` and `duration` in ms. Handle `learn-cancel` to stop measuring. Set `detail.makeup` in dB during `learn-finish`.
- Use `FULL_RANGE` for the Full setting.

Edit `tokens.json` to sync Figma Variables, then run `npm run tokens`. Keep layout and behavior in `src/`. Keep demos in `stories/`.
