import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { existsSync } from 'node:fs'
import { preview } from 'vite'

const server = await preview({
  configFile: false,
  build: { outDir: 'storybook-static' },
  preview: { host: '127.0.0.1', port: 6100 },
})
const url = server.resolvedUrls.local[0]
let browser
try {
  browser = await chromium.launch({
    executablePath:
      process.env.CHROMIUM || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  })
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (err) => errors.push(err.message))
  p.setDefaultTimeout(5000)
  const open = async (id, theme = 'classic-dark') => {
    await p.goto(url + 'iframe.html?viewMode=story&id=' + id + '&globals=theme:' + theme)
    await p.locator('.stage[data-gluon="' + theme + '"]').waitFor()
  }
  const stories = Object.values((await (await fetch(url + 'index.json')).json()).entries).filter(
    (s) => s.type === 'story',
  )
  for (const story of stories) await open(story.id)
  console.log(stories.length, 'stories rendered')
  for (const theme of ['classic-dark', 'classic-light', 'vintage-dark', 'vintage-light']) {
    await open('controls-checkbox--default', theme)
    const box = p.getByRole('checkbox')
    assert.equal(
      await box.evaluate((e) => getComputedStyle(e).borderRadius),
      theme.startsWith('classic') ? '5px' : '0px',
    )
    await box.check()
    await p.locator('gl-icon[name=check]').waitFor()
    await open('meters-in-out--gluon-map', theme)
    assert.deepEqual(
      await p
        .getByRole('meter')
        .evaluateAll((nodes) => nodes.map((el) => [el.offsetWidth, el.offsetHeight])),
      [
        [54, 6],
        [54, 6],
      ],
    )
    await open('foundations-library--icons', theme)
    assert.equal(await p.locator('gl-icon svg:visible').count(), 20)
  }
  await open('controls-knob--bipolar')
  const knob = p.getByRole('slider')
  const value = async (n) => knob.and(p.locator('[aria-valuenow="' + n + '"]')).waitFor()
  await value(0)
  await knob.press('ArrowLeft')
  await value(-0.1)
  await knob.press('End')
  await value(12)
  await knob.dblclick()
  await value(0)
  const { x, y } = await knob.boundingBox()
  await p.mouse.move(x + 50, y + 50)
  await p.mouse.down()
  await p.mouse.move(x + 50, y + 10, { steps: 10 })
  await p.mouse.up()
  await value(6)
  await open('gluon-playground--compressor')
  await p.getByRole('button', { name: 'Vintage mode' }).click()
  await p.locator('[data-gluon="vintage-dark"]').waitFor()
  await p.getByRole('button', { name: '12 dB' }).click()
  await p.locator('gl-gauge').evaluate((el) => el.updateComplete)
  assert.equal(await p.locator('gl-gauge').evaluate((el) => el.range), 12)
  const power = p.getByRole('button', { name: 'Output enabled' })
  await power.click()
  await p.locator('gl-out [role=slider][aria-disabled=true]').first().waitFor()
  assert.equal(await p.locator('gl-out [role=slider][aria-disabled=true]').count(), 3)
  await power.click()
  await p.locator('gl-out [role=slider][aria-disabled=false]').first().waitFor()
  assert.deepEqual(errors, [])
  console.log('Themes, icons, meter sizing, keyboard, drag, reset, selector and bypass passed')
} finally {
  await browser?.close()
  await server.close()
}
