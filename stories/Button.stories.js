import { html } from 'lit'
import { LEARN_DURATION_MS } from '../src/session'
import { useArgs, useState, useEffect } from 'storybook/preview-api'
import { iconNames } from '../src/icon'
export default {
  title: 'Controls/Button',
  tags: ['autodocs'],
  args: { label: 'Gluon map', icon: 'link-map', active: false, compact: false, disabled: false },
  argTypes: { icon: { control: 'select', options: ['', ...iconNames] } },
  render: function Render(a) {
    const [, set] = useArgs()
    return html`<div class="sample">
      <gl-button
        .label=${a.label}
        .icon=${a.icon}
        .active=${a.active}
        .compact=${a.compact}
        .disabled=${a.disabled}
        @click=${() => !a.disabled && set({ active: !a.active })}
      ></gl-button>
    </div>`
  },
}
export const Default = {}
export const Compact = {
  args: { label: 'L', icon: '', compact: true },
  parameters: { controls: { include: ['disabled'] } },
  render: function Render({ disabled }) {
    const [progress, setProgress] = useState(undefined)
    useEffect(() => {
      if (!progress) return
      if (disabled) {
        setProgress(undefined)
        return
      }
      const timer = setTimeout(() => setProgress(undefined), progress.duration)
      return () => clearTimeout(timer)
    }, [progress, disabled])
    return html`<div class="sample">
      <gl-button
        label="L"
        hint="Learn"
        compact
        .disabled=${disabled}
        .progress=${progress}
        @click=${() => !disabled && setProgress(progress ? undefined : { started: performance.now(), duration: LEARN_DURATION_MS })}
      ></gl-button>
    </div>`
  },
}
export const Icon = { args: { icon: 'settings', label: '' } }
