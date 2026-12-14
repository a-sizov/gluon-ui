import { LitElement, html, nothing, type PropertyValues } from 'lit'
import {
  FULL_RANGE,
  LEARN_DURATION_MS,
  Session,
  activeDelta,
  deltaLocks,
  columns,
  factory,
  filters,
  format,
  limits,
  rates,
  scales,
  steps,
  type Column,
  type Params,
  type Screen,
} from './session'
import { snap } from './numeric'
import { drivePath } from './geometry'
import { panelStyles } from './panel-styles'

type ValueEvent = CustomEvent<{ value: string }>
const trackName = (index: number) => (index ? `${index + 1}-Addictive Drums 2` : 'CURRENT')
const fields = Object.keys(columns) as Column[]
const mapLabels: Partial<Record<Column, string>> = {
  release: 'Rls',
  makeup: 'Makeup',
  filter: 'Filt',
}
const storeKey = 'gluon.userPresets.v2'

// Older user presets encoded Full as zero and persisted the Learn toggle.
function migratePreset({ learn, ...params }: Params & { learn?: boolean }): Params {
  return { ...params, range: params.range === 0 ? FULL_RANGE : params.range }
}

export class GlCompressor extends LitElement {
  static styles = panelStyles
  static properties = {
    screen: { reflect: true },
    theme: { attribute: 'data-gluon', reflect: true },
    scale: { type: Number },
    instanceCount: { type: Number, attribute: 'instance-count' },
    gainReduction: { type: Number, noAccessor: true },
    levels: { attribute: false, noAccessor: true },
    online: {},
    offline: {},
    automatic: { type: Boolean },
    status: { state: true },
    saving: { state: true },
    fit: { state: true },
  }
  screen: Screen = 'compressor'
  theme = 'classic-dark'
  // Signal updates only touch visible meters. Rebind them when the panel changes.
  private currentReduction = 0
  private currentLevels: { input: number; output: number }[] = []
  private meters: HTMLElementTagNameMap['gl-meter'][] = []
  private gauge: HTMLElementTagNameMap['gl-gauge'] | null = null
  private readout: HTMLElement | null = null
  private nextReadout = 0
  private readoutTimer?: number

  get gainReduction() {
    return this.currentReduction
  }
  set gainReduction(value: number) {
    this.currentReduction = value
    this.syncReduction(value === 0)
  }
  get levels() {
    return this.currentLevels
  }
  set levels(value: { input: number; output: number }[]) {
    this.currentLevels = value
    this.syncLevels()
  }
  private syncReduction(immediate: boolean) {
    if (!this.gauge || !this.readout) return
    this.gauge.reduction = this.reduction
    // Keep digits readable while the needle follows every sample. Flush the last
    // value even when an external host stops sending updates mid-stream.
    const wait = this.nextReadout - performance.now()
    if (immediate || wait <= 0) this.showReduction()
    else if (this.readoutTimer === undefined)
      this.readoutTimer = window.setTimeout(this.showReduction, wait)
  }
  private showReduction = () => {
    this.cancelReadout()
    if (!this.readout) return
    const label = this.reduction.toFixed(1)
    if (this.readout.textContent === label) return
    this.readout.textContent = label
    this.nextReadout = this.reduction === 0 ? 0 : performance.now() + 80
  }
  private cancelReadout() {
    if (this.readoutTimer !== undefined) window.clearTimeout(this.readoutTimer)
    this.readoutTimer = undefined
  }
  private syncLevels() {
    const rows = this.session.rows
    this.meters.forEach((meter, i) => {
      const levels = this.levels[i]
      meter.input = levels?.input ?? 0
      meter.output = rows[i]?.bypassed ? meter.input : (levels?.output ?? 0)
    })
  }
  instanceCount = 4
  scale = 1
  online = '4x'
  offline = '8x'
  automatic = false
  session = new Session()
  // Measurements are transient. Presets and undo snapshots only store the final gain.
  private measurements = new Map<number, { started: number; duration: number; timer: number }>()
  private saving = false
  private status = ''
  private fit = 1
  private overMap = false
  private observer = new ResizeObserver(([entry]) => {
    this.fit = Math.min(1, entry.contentRect.width / 820)
  })
  private get params() {
    return this.session.current.params
  }
  private get vintage() {
    return this.theme.startsWith('vintage')
  }
  private get mapVisible() {
    return (
      this.screen === 'map' ||
      this.screen === 'settings' ||
      (this.screen === 'oversampling' && this.overMap)
    )
  }
  private get reduction() {
    const p = this.params
    return p.bypassed || !p.compression
      ? 0
      : Math.min(p.range === FULL_RANGE ? Infinity : p.range, Math.max(0, this.gainReduction))
  }

  connectedCallback() {
    super.connectedCallback()
    this.observer.observe(this)
    document.addEventListener('keydown', this.escape)
    document.addEventListener('pointerdown', this.outside, true)
  }
  disconnectedCallback() {
    super.disconnectedCallback()
    for (const index of this.measurements.keys()) this.cancelLearn(index)
    this.cancelReadout()
    this.observer.disconnect()
    document.removeEventListener('keydown', this.escape)
    document.removeEventListener('pointerdown', this.outside, true)
  }
  protected firstUpdated() {
    try {
      const data = JSON.parse(localStorage.getItem(storeKey) ?? 'null')
      if (data) {
        this.session.presets = new Map(
          data.presets.map(([name, params]: [string, Params]) => [
            name,
            { ...params, bias: params.bias ?? 0 },
          ]),
        )
        this.session.defaults = { bias: 0, ...data.defaults }
        this.requestUpdate()
      } else {
        const old = JSON.parse(localStorage.getItem('gluon.userPresets.v1') ?? 'null')
        if (!old) return
        this.session.presets = new Map(
          old.presets.map(([name, params]: [string, Params]) => [name, migratePreset(params)]),
        )
        this.session.defaults = migratePreset(old.defaults)
        this.persist()
        this.requestUpdate()
      }
    } catch {
      /* Storage can be disabled by an embedding host. */
    }
  }
  private persist() {
    try {
      localStorage.setItem(
        storeKey,
        JSON.stringify({ presets: [...this.session.presets], defaults: this.session.defaults }),
      )
    } catch {
      this.status = 'Saved for this session only'
    }
  }
  private outside = (e: PointerEvent) => {
    const path = e.composedPath()
    if (path.includes(this)) this.session.startGesture()
    if (this.screen !== 'presets' && this.screen !== 'oversampling') return
    if (!path.some((el) => el instanceof HTMLElement && el.matches('.popup, .trigger')))
      this.close()
  }
  private escape = (e: KeyboardEvent) => {
    if (
      e.key === 'Escape' &&
      this.screen !== 'compressor' &&
      (!this.ownerDocument.activeElement ||
        this.ownerDocument.activeElement === this ||
        this.ownerDocument.activeElement === document.body)
    ) {
      e.preventDefault()
      this.close()
    }
  }
  private go(next: Screen) {
    this.overMap = next === 'oversampling' && this.mapVisible
    this.saving = false
    this.status = ''
    this.screen = next
    this.dispatchEvent(
      new CustomEvent('screen-change', { detail: { screen: next }, bubbles: true, composed: true }),
    )
  }
  private close() {
    if (this.saving) {
      this.saving = false
      return
    }
    const old = this.screen
    this.go(old === 'settings' || (old === 'oversampling' && this.overMap) ? 'map' : 'compressor')
    this.updateComplete.then(() =>
      this.renderRoot
        .querySelector<HTMLElement>('[data-opens="' + old + '"]')
        ?.focus({ preventScroll: true }),
    )
  }
  protected willUpdate(changed: PropertyValues) {
    if (
      !changed.has('instanceCount') ||
      !Number.isSafeInteger(this.instanceCount) ||
      this.instanceCount < 1
    )
      return
    for (const index of this.measurements.keys()) {
      if (index >= this.instanceCount) this.cancelLearn(index)
    }
    this.session.resize(this.instanceCount)
  }

  protected updated(changed: PropertyValues) {
    this.meters = Array.from(this.renderRoot.querySelectorAll('gl-meter'))
    this.gauge = this.renderRoot.querySelector('gl-gauge')
    this.readout = this.renderRoot.querySelector('.readout output')
    this.syncLevels()
    this.syncReduction(true)
    if (changed.has('screen') && this.screen === 'settings')
      this.renderRoot.querySelector<HTMLElement>('.dialog .close')?.focus({ preventScroll: true })
    if (this.saving) this.renderRoot.querySelector('input')?.focus({ preventScroll: true })
  }
  private setTheme(theme: string) {
    this.theme = theme
    this.dispatchEvent(
      new CustomEvent('theme-change', { detail: { theme }, bubbles: true, composed: true }),
    )
  }
  private refresh() {
    for (const index of this.measurements.keys()) {
      const row = this.session.rows[index]
      if (row.bypassed || !row.compression || activeDelta(row) === 'compression')
        this.cancelLearn(index)
    }
    this.requestUpdate()
    this.dispatchEvent(
      new CustomEvent('parameters-change', {
        detail: { ...this.params },
        bubbles: true,
        composed: true,
      }),
    )
  }
  private patch(change: Partial<Params>, gesture = '') {
    this.session.apply(change, undefined, gesture)
    this.refresh()
  }
  private header() {
    const rateOpen = this.screen === 'oversampling'
    return html`<header class="top">
      <gl-logo></gl-logo>
      <span class="space"></span>
      ${
        this.vintage
          ? html`<gl-knob
              small
              .light=${this.theme.endsWith('light')}
              label="Bias"
              unit="%"
              min="0"
              max="100"
              .step=${limits.bias[2]}
              .value=${this.params.bias}
              .reset=${this.session.current.baseline.bias}
              .disabled=${this.params.bypassed}
              @input=${(e: CustomEvent<{ value: number }>) => this.patch({ bias: e.detail.value }, 'bias')}
            ></gl-knob>`
          : nothing
      }
      <div class="buttons" role="group" aria-label="Plugin controls">
        <button
          class="vintage"
          aria-pressed=${this.vintage}
          @click=${() => this.setTheme((this.vintage ? 'classic' : 'vintage') + '-' + this.theme.split('-')[1])}
        >
          <gl-icon name="diode"></gl-icon>Vintage mode
        </button>
        <button
          class="map-launch"
          data-opens="map"
          aria-pressed=${this.mapVisible}
          @click=${() => this.go(this.mapVisible ? 'compressor' : 'map')}
        >
          <gl-icon name="link-map"></gl-icon>Gluon map
        </button>
        <button
          class="trigger rate accent"
          aria-label="Oversampling"
          data-opens="oversampling"
          aria-expanded=${rateOpen}
          @click=${() => (rateOpen ? this.close() : this.go('oversampling'))}
        >
          ${this.online}
        </button>
        <button
          aria-label="Reset parameters"
          title="Reset parameters"
          @click=${() => this.load('Default Preset')}
        >
          <gl-icon name="refresh"></gl-icon>
        </button>
        <button
          data-opens="settings"
          title="Settings"
          aria-label="Settings"
          @click=${() => this.go('settings')}
        >
          <gl-icon name="settings"></gl-icon>
        </button>
      </div>
    </header>`
  }
  private load(name: string) {
    const params =
      name === 'Default Preset'
        ? this.session.defaults
        : (this.session.presets.get(name) ?? factory[name])
    if (!params) return
    this.cancelLearn(0)
    this.session.apply(params, name)
    this.go(this.mapVisible ? 'map' : 'compressor')
    this.refresh()
  }
  private toolbar() {
    const s = this.session
    return html`<div class="toolbar">
      <button
        class="trigger preset"
        data-opens="presets"
        aria-label="Presets"
        aria-expanded=${this.screen === 'presets'}
        @click=${() => (this.screen === 'presets' ? this.close() : this.go('presets'))}
      >
        <span>${s.current.name}${s.current.dirty ? ' *' : ''}</span
        ><gl-icon name="dropdown"></gl-icon>
      </button>
      <gl-selector
        label="Compare"
        .options=${['A', 'B']}
        .value=${s.active}
        @change=${(e: ValueEvent) => {
          this.cancelLearn(0)
          s.active = e.detail.value as 'A' | 'B'
          this.refresh()
        }}
      ></gl-selector>
      <div class="tools">
        <gl-button
          icon="undo"
          hint="Undo"
          .disabled=${!s.bank.previous.length}
          @click=${() => {
            this.cancelLearn(0)
            s.history(true)
            this.refresh()
          }}
        ></gl-button>
        <gl-button
          icon="redo"
          hint="Redo"
          .disabled=${!s.bank.next.length}
          @click=${() => {
            this.cancelLearn(0)
            s.history(false)
            this.refresh()
          }}
        ></gl-button>
        <gl-button
          icon="copy"
          hint="Copy"
          @click=${() => {
            s.copied = { ...this.params }
            this.requestUpdate()
          }}
        ></gl-button>
        <gl-button
          icon="paste"
          hint="Paste"
          .disabled=${!s.copied}
          @click=${() => {
            if (!s.copied) return
            this.cancelLearn(0)
            this.patch(s.copied)
          }}
        ></gl-button>
      </div>
      <gl-meter labels></gl-meter>
    </div>`
  }
  private save(e: SubmitEvent) {
    e.preventDefault()
    const input = (e.target as HTMLFormElement).querySelector('input')!
    const name = input.value.trim()
    if (!name || Object.hasOwn(factory, name) || this.session.presets.has(name)) {
      input.setCustomValidity('Choose a unique preset name')
      input.reportValidity()
      return
    }
    this.session.presets.set(name, { ...this.params })
    this.load(name)
    this.persist()
  }
  private presets() {
    const s = this.session
    const option = (name: string) => html`<button @click=${() => this.load(name)}>${name}</button>`
    return html`<div role="group" aria-label="Preset library" class="popup presets">
      ${Object.keys(factory).map(option)}
      <div class="user">
        ${s.presets.size ? [...s.presets.keys()].map(option) : html`<button disabled>No user presets yet</button>`}
      </div>
      ${
        this.saving
          ? html`<form @submit=${this.save}>
              <input
                aria-label="Preset name"
                placeholder="Preset name"
                maxlength="24"
                required
                @input=${(e: Event) => (e.target as HTMLInputElement).setCustomValidity('')}
              />
              <button class="accent" type="submit">Save</button>
            </form>`
          : html`<button class="accent" @click=${() => (this.saving = true)}>
              Save Preset...
            </button>`
      }
      <button
        @click=${() => {
          s.defaults = { ...this.params }
          this.close()
          this.persist()
        }}
      >
        Save settings as default
      </button>
    </div>`
  }
  private sampleRate(key: 'online' | 'offline', vertical = false) {
    const title = key === 'online' ? 'Online' : 'Offline'
    return html`<div class="choice">
      <span>${title}</span>
      <gl-selector
        .label=${title}
        .options=${rates}
        .value=${this[key]}
        .vertical=${vertical}
        @change=${(e: ValueEvent) => (this[key] = e.detail.value)}
      ></gl-selector>
    </div>`
  }
  private oversampling() {
    return html`<div class="popup rates">
      <div>Oversampling</div>
      ${this.sampleRate('online', true)}${this.sampleRate('offline', true)}
    </div>`
  }
  private section(key: 'ext' | 'compression' | 'clip', title: string) {
    const p = this.params,
      delta = p.delta === key
    return html`<div class="title">
      <button
        class="small"
        aria-label="Toggle ${title}"
        aria-pressed=${p[key]}
        ?disabled=${p.bypassed}
        @click=${() => this.patch({ [key]: !p[key] })}
      >
        <gl-icon name=${p[key] ? 'on' : 'off'}></gl-icon>
      </button>
      <span>${title}</span>
      <button
        class="small delta"
        aria-label="${title} Delta"
        aria-pressed=${delta}
        ?disabled=${p.bypassed || !p[key]}
        @click=${() => this.patch({ delta: delta ? '' : key })}
      >
        <gl-icon name="delta"></gl-icon>
      </button>
    </div>`
  }
  private knob(
    key: keyof typeof limits | keyof typeof steps,
    label: string,
    enabled: boolean,
    unit: string,
  ) {
    const p = this.params
    const values = Object.hasOwn(steps, key) ? steps[key as keyof typeof steps] : undefined
    const [min, max, step] = values ? [0, values.length - 1, 1] : limits[key as keyof typeof limits]
    const val = p[key]
    const baseline = this.session.current.baseline[key]
    const aliases: Record<string, number> = {}
    if (key === 'range') aliases.full = FULL_RANGE
    if (key === 'freq') aliases.off = 0
    if (key === 'limiterRelease') aliases.auto = max
    const special = Object.keys(aliases).find((k) => aliases[k] === val)
    const readout = special
      ? special[0].toUpperCase() + special.slice(1)
      : (step === 0.1 ? val.toFixed(1) : val) + unit
    return html`<gl-knob
      .label=${label}
      .min=${min}
      .max=${max}
      .step=${step}
      .readout=${readout}
      .values=${values}
      .aliases=${aliases}
      .disabled=${p.bypassed || !enabled}
      .value=${values ? values.indexOf(val) : val}
      .ticks=${values?.length ?? 0}
      .reset=${values ? values.indexOf(baseline) : baseline}
      @input=${(e: CustomEvent<{ value: number }>) => this.patch({ [key]: values ? values[e.detail.value] : e.detail.value }, key)}
    >
    </gl-knob>`
  }
  private cancelLearn(index: number) {
    const job = this.measurements.get(index)
    if (!job) return
    window.clearTimeout(job.timer)
    this.measurements.delete(index)
    this.requestUpdate()
    this.dispatchEvent(
      new CustomEvent('learn-cancel', { detail: { index }, bubbles: true, composed: true }),
    )
  }
  private toggleLearn(index: number) {
    if (this.measurements.has(index)) return this.cancelLearn(index)
    const row = this.session.rows[index]
    if (row.bypassed || !row.compression || activeDelta(row) === 'compression') return
    const duration = LEARN_DURATION_MS
    const started = performance.now()
    const timer = window.setTimeout(() => {
      this.measurements.delete(index)
      this.requestUpdate()
      // The audio host supplies a single measured result in dB. No audio is read here.
      const detail: { index: number; makeup?: number } = { index }
      this.dispatchEvent(new CustomEvent('learn-finish', { detail, bubbles: true, composed: true }))
      if (detail.makeup === undefined || !Number.isFinite(detail.makeup)) return
      const [min, max, step] = limits.makeup
      const makeup = snap(detail.makeup, min, max, step)
      if (makeup !== this.session.rows[index].makeup) {
        this.session.updateRow(index, { makeup })
        this.refresh()
      }
    }, duration)
    this.measurements.set(index, { started, duration, timer })
    this.requestUpdate()
    this.dispatchEvent(
      new CustomEvent('learn-start', {
        detail: { index, duration },
        bubbles: true,
        composed: true,
      }),
    )
  }
  private learn(index: number) {
    const row = this.session.rows[index]
    return html`<gl-button
      compact
      label="L"
      hint="Learn ${trackName(index)}"
      .disabled=${row.bypassed || !row.compression || activeDelta(row) === 'compression'}
      .progress=${this.measurements.get(index)}
      @click=${() => this.toggleLearn(index)}
    ></gl-button>`
  }
  private compressor() {
    const p = this.params
    const dial = this.knob.bind(this)
    return html`<div class="controls">
      <section ?data-inactive=${p.bypassed || !p.ext} aria-disabled=${p.bypassed}>
        ${this.section('ext', 'Ext in')}
        <div>
          <span class="type-label">Type</span><br /><gl-selector
            label="Filter type"
            vertical
            .options=${filters}
            .icons=${['lowpass', 'highpass', 'bandpass']}
            .disabled=${p.bypassed || !p.ext}
            .value=${p.filter}
            @change=${(e: ValueEvent) => this.patch({ filter: e.detail.value })}
          ></gl-selector>
        </div>
        ${dial('lookahead', 'Lookahead', p.ext, ' ms')} ${dial('freq', 'Freq', p.ext, ' Hz')}
      </section>
      <section
        ?data-inactive=${p.bypassed || !p.compression}
        aria-disabled=${p.bypassed}
        class="compression"
      >
        ${this.section('compression', 'Compression')}
        ${dial('attack', 'Attack', p.compression, ' ms')}
        ${dial('range', 'Range', p.compression, ' db')}
        ${dial('ratio', 'Ratio', p.compression, ':1')}
        ${dial('threshold', 'Threshold', p.compression, ' db')}
        ${dial('release', 'Release', p.compression, ' s')}
        <div class="makeup">
          ${dial('makeup', 'Makeup', p.compression && activeDelta(p) !== 'compression' && !this.measurements.has(0), ' db')}${this.learn(0)}
        </div>
      </section>
      <section ?data-inactive=${p.bypassed} aria-disabled=${p.bypassed} class="meter">
        <div>Meter</div>
        <gl-gauge .range=${p.meter} .compressionRange=${p.range}></gl-gauge>
        <div class="meter-range">
          <span>Range</span><br /><gl-selector
            .disabled=${p.bypassed}
            label="Meter range"
            .options=${['12 db', '20 db', '40 db']}
            .value=${p.meter + ' db'}
            @change=${(e: ValueEvent) => this.patch({ meter: parseInt(e.detail.value) })}
          ></gl-selector>
        </div>
        <div>
          Gain reduction
          <div class="readout"><output aria-live="off"></output><span>db</span></div>
        </div>
      </section>
      <section
        ?data-inactive=${p.bypassed || !p.clip}
        aria-disabled=${p.bypassed}
        class="clip"
        aria-label="Clip"
      >
        ${this.section('clip', 'Clip')}
        <div>
          <span class="type-label">Type</span><br /><gl-selector
            label="Clip type"
            vertical
            .value=${p.type}
            .disabled=${p.bypassed || !p.clip}
            @change=${(e: ValueEvent) => this.patch({ type: e.detail.value })}
          ></gl-selector>
        </div>
        ${
          p.type === 'Lim'
            ? html`
                ${dial('limiterLookahead', 'Lookahead', p.clip, ' ms')}
                ${dial('limiterRelease', 'Release', p.clip, ' ms')}
              `
            : html`<svg
                  class="curve"
                  aria-disabled=${p.bypassed || !p.clip}
                  role="img"
                  aria-label="Clip response"
                  viewBox="0 0 80 80"
                >
                  <path d="M0 40H80 M40 0V80" stroke="var(--gl-auxiliary)" />
                  <path
                    d=${drivePath(p.type, p.drive)}
                    stroke="var(--gl-accent)"
                    fill="none"
                    stroke-width="2"
                  />
                </svg>
                ${dial('drive', 'Drive', p.clip, '%')}`
        }
      </section>
      <gl-out
        ?data-inactive=${p.bypassed}
        .baseline=${this.session.current.baseline}
        .mix=${p.mix}
        .volume=${p.volume}
        .stereo=${p.stereo}
        .bypassed=${p.bypassed}
        .delta=${activeDelta(p)}
        @input=${(e: CustomEvent) => this.patch(e.detail, 'out')}
      ></gl-out>
    </div>`
  }
  private closeButton(label: string) {
    return html`<button class="small close" aria-label="Close ${label}" @click=${this.close}>
      <gl-icon name="close"></gl-icon>
    </button>`
  }
  private adjust(key: Column, direction: number, index?: number) {
    this.session.adjust(key, direction, index, key === 'makeup' ? this.measurements : undefined)
    this.refresh()
  }
  private cell(key: Column, p: Params, i: number) {
    const label = trackName(i) + ' ' + columns[key]
    if (key === 'bypassed')
      return html`<button
        class="small"
        aria-pressed=${!p.bypassed}
        aria-label=${label}
        @click=${() => this.adjust(key, 1, i)}
      >
        <gl-icon name=${p.bypassed ? 'off' : 'on'}></gl-icon>
      </button>`
    if (key === 'ext' || key === 'filter')
      return html`<button
        ?disabled=${p.bypassed}
        aria-label=${label}
        @click=${(e: MouseEvent) => this.adjust(key, e.shiftKey ? -1 : 1, i)}
      >
        ${format(p, key)}
      </button>`
    const values = key === 'attack' || key === 'release' || key === 'ratio' ? steps[key] : undefined
    const [min, max, step] = values ? [0, values.length - 1, 1] : limits[key as keyof typeof limits]
    const control = html`<gl-map-value
      .disabled=${p.bypassed || deltaLocks(activeDelta(p), key) || (key === 'makeup' && this.measurements.has(i))}
      .label=${label}
      .readout=${format(p, key)}
      .value=${p[key]}
      .min=${min}
      .max=${max}
      .step=${step}
      .values=${values}
      .aliases=${key === 'range' ? { full: FULL_RANGE } : key === 'freq' ? { off: 0 } : undefined}
      @input=${(e: CustomEvent<{ value: number }>) => {
        this.session.updateRow(i, { [key]: e.detail.value }, key)
        this.refresh()
      }}
    ></gl-map-value>`
    return key === 'makeup' ? html`<div class="learn">${control}${this.learn(i)}</div>` : control
  }
  private map() {
    const rows = this.session.rows
    return html`<div class="map">
      <div class="bar">
        Global control<span class="count accent">${rows.length}</span
        ><span class="space"></span>${this.closeButton('Gluon Map')}
      </div>
      <div class="map-scroll" tabindex="0" role="region" aria-label="Instance list">
        <div class="global">
          <div class="grid">
            <span aria-hidden="true"></span>${fields.map(
              (key) =>
                html`<div class="arrows">
                  ${[-1, 1].map(
                    (d) =>
                      html`<button
                        class="small"
                        aria-label="${d === 1 ? 'Increase' : 'Decrease'} all ${columns[key]}"
                        @click=${() => this.adjust(key, d)}
                      >
                        <gl-icon name="dropdown"></gl-icon>
                      </button>`,
                  )}
                </div>`,
            )}
          </div>
          <div class="grid">
            <span>Track</span
            >${fields.map((key) => html`<span>${mapLabels[key] ?? columns[key]}</span>`)}<span
              >In/Out</span
            >
          </div>
        </div>
        ${rows.map(
          (row, i) =>
            html`<div class="grid instance">
              <span class=${i ? 'track-name' : 'track-name accent'} title=${trackName(i)}
                >${trackName(i)}</span
              >
              ${fields.map((key) => this.cell(key, row, i))} <gl-meter></gl-meter>
            </div>`,
        )}
      </div>
    </div>`
  }

  private async copyInfo() {
    const info = `Gluon UI · Web Components · ${this.theme} · ${this.scale}x · Online ${this.online} · Offline ${this.offline}`
    try {
      await navigator.clipboard.writeText(info)
      this.status = 'Tech data copied.'
    } catch {
      this.status = 'Clipboard unavailable in this preview.'
    }
  }
  private settings() {
    const dark = this.theme.endsWith('dark')
    return html`<div class="scrim" @click=${this.close}></div>
      <div role="dialog" aria-modal="true" aria-label="Settings" class="dialog">
        <div class="bar">Settings<span class="space"></span>${this.closeButton('Settings')}</div>
        <div class="content">
          <div class="group">
            <div class="accent">Appearance</div>
            <div class="choice">
              Theme
              <gl-selector
                label="Theme"
                class="theme"
                .options=${['Dark', 'Light']}
                .icons=${['dark-theme', 'light-theme']}
                .value=${dark ? 'Dark' : 'Light'}
                @change=${(e: ValueEvent) => this.setTheme((this.vintage ? 'vintage-' : 'classic-') + e.detail.value.toLowerCase())}
              ></gl-selector>
            </div>
            <div class="choice">
              Scale<gl-selector
                label="Scale"
                .options=${scales}
                .value=${this.scale + 'x'}
                @change=${(e: ValueEvent) => (this.scale = parseFloat(e.detail.value))}
              ></gl-selector>
            </div>
            <div class="dim">Reopen plugin window if host keeps old size</div>
          </div>
          <hr />
          <div class="group">
            <div class="accent">Oversampling</div>
            ${this.sampleRate('online')}${this.sampleRate('offline')}
          </div>
          <hr />
          <div class="group">
            <div class="accent">Updates</div>
            <div class="between">
              <gl-checkbox
                .checked=${this.automatic}
                @change=${(e: CustomEvent) => {
                  this.automatic = e.detail.checked
                  this.status = ''
                }}
              ></gl-checkbox>
              <button class="primary" @click=${() => (this.status = 'Preview only. No data sent.')}>
                Check now
              </button>
            </div>
            <div class="dim">
              Sends version and basic system info to nclear.pro. No personal data.
            </div>
            <div class="accent" role="status">
              ${this.status || `Automatic checks are ${this.automatic ? 'on' : 'off'}.`}
            </div>
          </div>
          <hr />
          <div class="group">
            <div class="accent">Support</div>
            <div class="support">
              <span>Gluon v1.2.1  © 2026 nclear</span>
              <a
                class="accent"
                href="https://plugins.nclear.pro/"
                target="_blank"
                rel="noopener noreferrer"
                >plugins.nclear.pro</a
              >
              <span class="space"></span
              ><gl-button label="Copy Tech-Data" icon="copy" @click=${this.copyInfo}></gl-button>
            </div>
          </div>
        </div>
      </div>`
  }
  render() {
    const zoom = this.fit * this.scale
    return html`<div class="window" style="width:${820 * zoom}px;height:${520 * zoom}px">
      <div
        class="panel ${this.vintage ? 'mono' : ''}"
        style="transform:scale(${zoom})"
        @keydown=${() => this.session.startGesture()}
      >
        <div ?inert=${this.screen === 'settings'}>
          ${this.header()}
          ${this.mapVisible ? this.map() : html`${this.toolbar()}${this.compressor()}`}
          ${this.screen === 'presets' ? this.presets() : nothing}
          ${this.screen === 'oversampling' ? this.oversampling() : nothing}
        </div>
        ${this.screen === 'settings' ? this.settings() : nothing}
      </div>
    </div>`
  }
}
