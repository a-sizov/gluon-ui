import { Player } from '../example/preview/player.js'
class PreviewWindow extends HTMLElement {
  static observedAttributes = ['playing', 'track']
  connectedCallback() {
    if (!this.shadowRoot) {
      const root = this.attachShadow({ mode: 'open' })
      root.innerHTML = `<style>
        :host{display:block;width:100%;min-width:0;color-scheme:dark;--title:#363638;--ink:#ebebed}
        :host([light]){color-scheme:light;--title:#e9e9eb;--ink:#2e2e2e}
        main{margin:auto;box-shadow:0 14px 36px -5px #0005,0 0 0 1px #0005;border-radius:12px;overflow:hidden}
        header{display:flex;align-items:center;height:32px;background:var(--title);color:var(--ink);font:600 12px/16px -apple-system,BlinkMacSystemFont,"SF Pro Text","SF Pro",system-ui,sans-serif;user-select:none}
        .caption{overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0;margin-right:8px}
        .lights{display:flex;gap:9px;padding-left:9px;margin-right:17px}
        i{width:14px;height:14px;border-radius:50%;background:#ff7166;box-shadow:inset 0 0 0 .5px #0002}
        i+i{background:#ffbf31}i+i+i{background:#24c63f}
        button{margin:0 8px 0 auto;cursor:pointer;background:transparent;color:inherit;border:0;border-radius:6px;display:flex;align-items:center;gap:6px;padding:4px 10px;font:inherit;flex-shrink:0}
        button:hover{background:#8883}
        button:before{content:'';border-block:5px solid transparent;border-left:8px solid}
        :host([playing]) button:before{border:0;width:9px;height:9px;background:currentColor;border-radius:1px}
        ::slotted(gl-compressor){--gl-radius-window:0px !important;margin:0 auto}
      </style><main><header><span class="lights" aria-hidden="true"><i></i><i></i><i></i></span><span class="caption"></span><button type="button">Play</button></header><slot></slot></main>`
      root.querySelector('button').onclick = () => {
        const playing = this.toggleAttribute('playing')
        this.dispatchEvent(new CustomEvent('playing-change', { detail: { playing } }))
      }
    }
    this.startHost = () => this.mount()
    if (this.querySelector('gl-compressor')) this.mount()
    else
      this.shadowRoot
        .querySelector('slot')
        .addEventListener('slotchange', this.startHost, { once: true })
  }
  async mount() {
    await customElements.whenDefined('gl-compressor')
    const plugin = this.querySelector('gl-compressor')
    if (!plugin) return
    await plugin.updateComplete
    if (!this.isConnected || this.player) return
    this.player = new Player(plugin)
    const update = () => {
      this.toggleAttribute('light', plugin.theme.endsWith('light'))
      const width = this.clientWidth
      this.shadowRoot.querySelector('main').style.width = Math.min(820, width) * plugin.scale + 'px'
      plugin.style.width = Math.min(820, width) + 'px'
      plugin.style.marginInlineStart =
        (Math.min(820, width) * Math.min(0, plugin.scale - 1)) / 2 + 'px'
    }
    this.resize = new ResizeObserver(update)
    this.resize.observe(this)
    this.theme = new MutationObserver(update)
    this.theme.observe(plugin, { attributeFilter: ['data-gluon'] })
    this.theme.observe(plugin.shadowRoot.querySelector('.window'), { attributeFilter: ['style'] })
    update()
    this.sync()
  }
  attributeChangedCallback() {
    this.sync()
  }
  sync() {
    if (!this.player) return
    this.shadowRoot.querySelector('.caption').textContent = 'Gluon/' + this.getAttribute('track')
    const playing = this.hasAttribute('playing')
    const button = this.shadowRoot.querySelector('button')
    button.textContent = playing ? 'Stop' : 'Play'
    button.setAttribute('aria-pressed', String(playing))
    if (playing) this.player.start()
    else this.player.stop()
  }
  disconnectedCallback() {
    this.player?.dispose()
    this.player = null
    this.resize?.disconnect()
    this.theme?.disconnect()
  }
}
if (!customElements.get('gl-preview')) customElements.define('gl-preview', PreviewWindow)
