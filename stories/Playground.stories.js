import { html } from 'lit'
import { useArgs, useGlobals } from 'storybook/preview-api'
import './playground.css'

const knobs = [
  ['attack', 'Attack', 0, 1, 0.1, ' ms', 11],
  ['range', 'Range', 0, 40, 1, ' dB', 0],
  ['ratio', 'Ratio', 1, 12, 1, ':1', 12],
  ['threshold', 'Threshold', -40, 0, 0.1, ' dB', 0],
  ['release', 'Release', 0, 1, 0.1, ' s', 11],
  ['makeup', 'Makeup', 0, 24, 0.1, ' dB', 0],
]
const defaults = {
  attack: 0.3,
  range: 40,
  ratio: 8,
  threshold: -20,
  release: 0.6,
  makeup: 3.2,
  meter: 40,
  input: -12,
  volume: 0,
  mix: 100,
  stereo: 100,
  bypassed: false,
  compression: true,
}
export default {
  title: 'Gluon/Playground',
  args: defaults,
  argTypes: Object.fromEntries(
    [
      ...knobs,
      ['input', 'Input', -60, 0, 1],
      ['volume', 'Output', -12, 12, 0.1],
      ['mix', 'Mix', 0, 100, 1],
      ['stereo', 'Stereo', 0, 100, 1],
    ]
      .map(([key, name, min, max, step]) => [
        key,
        { name, control: { type: 'range', min, max, step } },
      ])
      .concat([['meter', { control: 'radio', options: [12, 20, 40] }]]),
  ),
  parameters: {
    docs: {
      description: { story: 'Interactive layout with simulated levels, no audio processing.' },
    },
  },
}

export const Compressor = {
  render: function Render(a) {
    const [, set, reset] = useArgs()
    const [{ theme }, setGlobals] = useGlobals()
    const [mode, brightness] = theme.split('-')
    const vintage = mode === 'vintage'
    const reduction =
      a.bypassed || !a.compression
        ? 0
        : Math.min(a.range, Math.max(0, a.input - a.threshold) * (1 - 1 / a.ratio))
    const output =
      a.input +
      (a.bypassed ? 0 : a.volume + (a.compression ? ((a.makeup - reduction) * a.mix) / 100 : 0))
    return html`<div class="plugin">
      <header>
        <gl-logo></gl-logo>
        <gl-button
          icon="diode"
          label="Vintage mode"
          .active=${vintage}
          @click=${() => setGlobals({ theme: (vintage ? 'classic' : 'vintage') + '-' + brightness })}
        ></gl-button>
        <div class="spacer"></div>
        <gl-meter
          labels
          .input=${((a.input + 60) * 100) / 60}
          .output=${((output + 60) * 100) / 60}
        ></gl-meter>
        <gl-button icon="refresh" hint="Reset parameters" @click=${() => reset()}></gl-button>
        <gl-button
          icon="${brightness === 'dark' ? 'light-theme' : 'dark-theme'}"
          hint="Switch theme"
          @click=${() => setGlobals({ theme: mode + (brightness === 'dark' ? '-light' : '-dark') })}
        ></gl-button>
      </header>
      <div class="strip">
        <section>
          <div class="title">
            <gl-button
              compact
              icon=${a.compression ? 'on' : 'off'}
              hint="Toggle compression"
              @click=${() => set({ compression: !a.compression })}
            ></gl-button
            >Compression
          </div>
          ${knobs.map(
            ([key, label, min, max, step, unit, ticks]) =>
              html`<gl-knob
                .label=${label}
                .min=${min}
                .max=${max}
                .value=${a[key]}
                .step=${step}
                .unit=${unit}
                .reset=${defaults[key]}
                .ticks=${ticks}
                .disabled=${!a.compression || a.bypassed}
                @input=${(e) => set({ [key]: e.detail.value })}
              ></gl-knob>`,
          )}
        </section>
        <section class="gauge">
          <div class="title">Meter</div>
          <gl-gauge .reduction=${reduction} .range=${a.meter}></gl-gauge>
          <div>
            Range<br /><gl-selector
              label="Meter range"
              .options=${['12 dB', '20 dB', '40 dB']}
              .value=${a.meter + ' dB'}
              @change=${(e) => set({ meter: parseInt(e.detail.value) })}
            ></gl-selector>
          </div>
          <div>
            Gain reduction
            <div class="readout">${reduction.toFixed(1)}<span>dB</span></div>
          </div>
        </section>
        <gl-out
          .mix=${a.mix}
          .volume=${a.volume}
          .stereo=${a.stereo}
          .bypassed=${a.bypassed}
          @input=${(e) => set(e.detail)}
        ></gl-out>
      </div>
    </div>`
  },
}
