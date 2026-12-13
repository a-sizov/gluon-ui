import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'

mkdirSync('dist/licenses', { recursive: true })
for (const name of [
  'lit',
  'lit-element',
  'lit-html',
  '@lit/reactive-element',
  '@fontsource-variable/kode-mono',
  '@fontsource-variable/roboto',
]) {
  copyFileSync(`node_modules/${name}/LICENSE`, `dist/licenses/${name.replace('/', '-')}.txt`)
}
// The distributed CSS already includes the fonts. Don't require source CSS paths in declarations.
const path = 'dist/index.d.ts'
writeFileSync(path, readFileSync(path, 'utf8').replace(/^import ['"].+?['"];\n/gm, ''))
