import { html } from 'lit'
import { iconNames } from '../src/icon'
import themes from '../tokens.json'
export default { title: 'Foundations/Library' }
export const Brand = { render: () => html`<div class="sample"><gl-logo></gl-logo></div>` }
export const Icons = {
  render: () =>
    html`<div class="sample" style="max-width:640px;gap:0">
      ${iconNames.map(
        (name) =>
          html`<div style="width:120px;display:grid;justify-items:center;gap:10px;padding:20px 0">
            <gl-icon .name=${name}></gl-icon>${name}
          </div>`,
      )}
    </div>`,
}
export const Themes = {
  render: () =>
    html`<div style="display:grid;grid-template-columns:repeat(2,minmax(280px,1fr));gap:10px">
      ${Object.entries(themes).map(
        ([name, t]) =>
          html`<div
            data-gluon=${name}
            style="padding:24px;background:var(--gl-background);color:var(--gl-primary);font:var(--gl-font);border-radius:var(--gl-radius-window)"
          >
            <div style="display:flex;align-items:center;justify-content:space-between">
              <gl-logo></gl-logo>${name}
            </div>
            <div style="display:flex;align-items:center;justify-content:space-around;margin:16px 0">
              <gl-knob bipolar value="4"></gl-knob
              ><gl-checkbox checked label="Updates"></gl-checkbox>
            </div>
            ${Object.entries(t)
              .filter(([, v]) => String(v).startsWith('#'))
              .map(
                ([key, v]) =>
                  html` <div
                    style="display:grid;grid-template-columns:18px 1fr auto;gap:10px;align-items:center;padding:3px 0"
                  >
                    <span
                      style="background:${v};height:18px;outline:1px solid var(--gl-auxiliary)"
                    ></span
                    >${key}<code>${v}</code>
                  </div>`,
              )}
          </div>`,
      )}
    </div>`,
}
