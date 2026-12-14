import { readFileSync, writeFileSync } from 'node:fs'

const tokens = JSON.parse(readFileSync('tokens.json', 'utf8'))
const weights = { Regular: 400, Medium: 500, SemiBold: 600 }
const css = Object.entries(tokens).map(([name, theme], i) => {
  const vintage = name.startsWith('vintage')
  const vars = Object.entries(theme).map(([key, v]) => {
    const k = key.toLowerCase().replaceAll(/[ /]/g, '-')
    if (key.startsWith('Opacity')) v = v / 100
    else if (key.endsWith('Style')) v = weights[v]
    else if (key.endsWith('Family')) v = '"' + v + ' Variable"'
    else if (typeof v === 'number') v += 'px'
    return `  --gl-${k}: ${v};`
  })
  vars.push(
    `  --gl-classic: ${vintage ? 'none' : 'inline-block'};`,
    `  --gl-vintage: ${vintage ? 'inline-block' : 'none'};`,
    `  --gl-caption-font: var(--gl-typography-caption-style) var(--gl-typography-caption-size)/var(--gl-typography-caption-line-height) var(--gl-typography-family), sans-serif;`,
    `  --gl-font: var(--gl-typography-body-style) var(--gl-typography-body-size)/var(--gl-typography-body-line-height) var(--gl-typography-family), sans-serif;`,
  )
  return `${i ? '' : ':root, '}[data-gluon="${name}"] {\n${vars.join('\n')}\n}`
})
writeFileSync(
  'src/themes.css',
  '/* Generated from tokens.json by npm run tokens */\n' + css.join('\n') + '\n',
)
