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
        [58, 6],
        [58, 6],
      ],
    )
    await open('foundations-library--icons', theme)
    assert.equal(await p.locator('gl-icon svg:visible').count(), 20)
  }
  await p.emulateMedia({ reducedMotion: 'reduce' })
  await open('gluon-screens--long-instance-list', 'vintage-light')
  const list = p.getByRole('region', { name: 'Instance list' })
  assert.equal(await list.locator('.instance').count(), 24)
  assert.equal(await p.locator('.map .count').innerText(), '24')
  assert.ok(await list.evaluate((el) => el.scrollHeight > el.clientHeight))
  assert.equal(await list.evaluate((el) => el.clientWidth), 798)
  assert.equal(await list.evaluate((el) => getComputedStyle(el).scrollbarWidth), 'none')
  await list.hover()
  await p.mouse.wheel(0, 240)
  await p.waitForFunction(
    () =>
      document.querySelector('gl-preview gl-compressor').shadowRoot.querySelector('.map-scroll')
        .scrollTop > 0,
  )
  await list.evaluate((el) => {
    el.scrollTop = 0
  })
  const header = p.getByText('Track', { exact: true })
  const before = await header.boundingBox()
  await list.focus()
  await list.press('End')
  await p.waitForFunction(
    () =>
      document.querySelector('gl-preview gl-compressor').shadowRoot.querySelector('.map-scroll')
        .scrollTop > 0,
  )
  assert.equal((await header.boundingBox()).y, before.y)
  const last = p.getByRole('button', { name: '24-Addictive Drums 2 Mix' })
  await last.scrollIntoViewIfNeeded()
  await last.press('ArrowDown')
  assert.equal(await last.innerText(), '99.9')
  await p.getByRole('button', { name: 'Settings', exact: true }).click()
  await p.getByRole('dialog', { name: 'Settings' }).waitFor()
  const aboveMap = await p.locator('gl-compressor').evaluate((plugin) => {
    const root = plugin.shadowRoot
    const header = root.querySelector('.global').getBoundingClientRect()
    const dialog = root.querySelector('.dialog')
    const bounds = dialog.getBoundingClientRect()
    const scrim = root.querySelector('.scrim')
    const background = root.querySelector('[inert]')
    if (!background) return false
    // Include the inert header in hit testing to check the visual stacking order.
    background.inert = false
    try {
      const y = header.top + header.height / 2
      const center = root.elementFromPoint(bounds.left + bounds.width / 2, y)
      const outside = root.elementFromPoint(header.left + 20, y)
      return dialog.contains(center) && outside === scrim
    } finally {
      background.inert = true
    }
  })
  assert.ok(aboveMap, 'Settings and its backdrop must cover the sticky map header')
  await p.getByRole('button', { name: 'Close Settings', exact: true }).click()
  assert.equal(await list.locator('.instance').count(), 24)
  await p.emulateMedia({ reducedMotion: null })
  console.log('Long list scroll, editable rows, and Settings stacking passed')
  await open('controls-button--compact')
  const compact = p.getByRole('button', { name: 'Learn', exact: true })
  await compact.click()
  await compact.locator('.progress').waitFor()
  assert.equal(await compact.locator('rect').evaluate((el) => el.getBBox().width), 18)
  await compact.click()
  await compact.locator('.progress').waitFor({ state: 'hidden' })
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
  await knob.press('F2')
  const knobInput = p.getByRole('textbox', { name: 'Out Vol' })
  await knobInput.fill('2.9')
  await knobInput.press('Enter')
  for (const [i, text] of ['+2.9 dB', '+3.0 dB', '+3.1 dB'].entries()) {
    if (i > 0) await knob.press('ArrowRight')
    await knob.locator('.readout').getByText(text, { exact: true }).waitFor()
    assert.equal(await knob.getAttribute('aria-valuetext'), text)
  }
  await open('controls-knob--continuous', 'vintage-dark')
  const mixKnob = p.getByRole('slider', { name: 'Mix', exact: true })
  await mixKnob.press('End')
  for (const text of ['100.0%', '99.9%', '99.8%']) {
    await mixKnob.locator('.readout').getByText(text, { exact: true }).waitFor()
    await mixKnob.press('ArrowLeft')
  }
  for (const [from, expected] of [
    ['99.1', '99.0%'],
    ['90.0', '89.9%'],
  ]) {
    await mixKnob.press('F2')
    const input = p.getByRole('textbox', { name: 'Mix' })
    await input.fill(from)
    await input.press('Enter')
    await mixKnob.press('ArrowLeft')
    await mixKnob.locator('.readout').getByText(expected, { exact: true }).waitFor()
  }
  await open('gluon-screens--compressor')
  await p.getByRole('button', { name: 'Vintage mode' }).click()
  await p.locator('.stage[data-gluon="vintage-dark"]').waitFor()
  await p.getByRole('button', { name: '12 db' }).click()
  await p.locator('gl-gauge').evaluate((el) => el.updateComplete)
  assert.equal(await p.locator('gl-gauge').evaluate((el) => el.range), 12)
  const power = p.getByRole('button', { name: 'Output enabled' })
  await power.click()
  await p.locator('gl-out [role=slider][aria-disabled=true]').first().waitFor()
  assert.equal(await p.locator('gl-out [role=slider][aria-disabled=true]').count(), 3)
  await power.click()
  await p.locator('gl-out [role=slider][aria-disabled=false]').first().waitFor()
  const button = (name) => p.getByRole('button', { name, exact: true })
  const click = (name) => button(name).click()
  const screen = async (name) => p.locator(`gl-compressor[screen="${name}"]`).waitFor()
  const slider = (name) => p.getByRole('slider', { name, exact: true })
  const textValue = (name) => slider(name).getAttribute('aria-valuetext')
  const selectRate = (label, val) =>
    p
      .getByRole('group', { name: label, exact: true })
      .getByRole('button', { name: val, exact: true })
      .click()
  for (const [slug, route] of Object.entries({
    compressor: 'compressor',
    presets: 'presets',
    oversampling: 'oversampling',
    'gluon-map': 'map',
    settings: 'settings',
  })) {
    await open('gluon-screens--' + slug)
    await screen(route)
  }
  for (const theme of ['classic-dark', 'classic-light', 'vintage-dark', 'vintage-light']) {
    await open('gluon-screens--compressor', theme)
    const buttons = await p.locator('.top .buttons').evaluate((group) => {
      const [mode, map] = group.children
      return [
        group.offsetWidth,
        mode.offsetWidth,
        map.getBoundingClientRect().left - mode.getBoundingClientRect().right,
      ]
    })
    assert.deepEqual(buttons, theme.startsWith('vintage') ? [322, 127, 0] : [304, 115, 0])
    await click('Presets')
    await screen('presets')
    assert.deepEqual(
      await p
        .locator('.preset, .presets')
        .evaluateAll((nodes) => nodes.map((el) => el.offsetWidth)),
      [230, 230],
    )
    assert.equal(
      await button('Save settings as default').evaluate((el) => el.scrollWidth <= el.clientWidth),
      true,
    )
    await click('Drum Punch')
    await screen('compressor')
    assert.equal(await textValue('Attack'), '30 ms')
    await click('Undo')
    assert.equal(await textValue('Attack'), '0.3 ms')
    await click('Redo')
    await click('Copy')
    await click('B')
    assert.equal(await textValue('Attack'), '0.3 ms')
    await click('Paste')
    assert.equal(await textValue('Attack'), '30 ms')
    await click('A')
    await click('Oversampling')
    await screen('oversampling')
    await selectRate('Online', '16x')
    await selectRate('Offline', '2x')
    await p.keyboard.press('Escape')
    await screen('compressor')
    assert.equal((await button('Oversampling').innerText()).trim(), '16x')
    await click('Gluon map')
    await screen('map')
    await click('Decrease all Mix')
    assert.deepEqual(await p.locator('.instance button[aria-label$=" Mix"]').allInnerTexts(), [
      '99.9',
      '99.9',
      '99.9',
      '99.9',
    ])
    await button('CURRENT Mix').press('ArrowUp')
    await click('CURRENT Out')
    for (const name of ['CURRENT Mix', 'CURRENT F.type', 'CURRENT Ext', 'Learn CURRENT']) {
      assert.ok(await button(name).isDisabled(), name)
    }
    await click('Decrease all Mix')
    assert.equal(await button('CURRENT Mix').innerText(), '100.0')
    assert.equal(await button('2-Addictive Drums 2 Mix').innerText(), '99.8')
    await click('Settings')
    await screen('settings')
    const dialog = p.getByRole('dialog')
    assert.equal(
      await dialog.getByRole('button', { name: '16x', exact: true, pressed: true }).count(),
      1,
    )
    assert.equal(
      await dialog.getByRole('button', { name: '2x', exact: true, pressed: true }).count(),
      1,
    )
    await click(theme.endsWith('light') ? 'Dark' : 'Light')
    await p.getByRole('checkbox').check()
    await click('Close Settings')
    await screen('map')
    await click('Close Gluon Map')
    await screen('compressor')
    assert.equal(await textValue('Mix'), '100.0%')
    assert.equal(await textValue('Threshold'), '-18.0 db')
    assert.equal(await button('Output enabled').getAttribute('aria-pressed'), 'false')
    assert.equal(await p.locator('.controls section button:enabled').count(), 0)
    assert.equal(await p.locator('.controls [role=slider][aria-disabled=true]').count(), 12)
    assert.equal(await p.locator('.curve').getAttribute('aria-disabled'), 'true')
    await click('Output enabled')
    assert.equal(await p.locator('.controls [role=slider][aria-disabled=true]').count(), 0)
    await click('Settings')
    await p.locator('.scrim').click({ position: { x: 12, y: 12 } })
    await screen('map')
    await p.keyboard.press('Escape')
    await screen('compressor')
    await click('HP')
    await click('Soft')
    await click('Learn CURRENT')
    await click('Gluon map')
    assert.equal((await button('CURRENT F.type').innerText()).trim(), 'HP')
    assert.equal(await p.locator('.instance gl-meter .track').count(), 8)
    assert.deepEqual(
      await p
        .locator('.instance gl-meter .track')
        .first()
        .evaluate((el) => [el.offsetWidth, el.offsetHeight]),
      [58, 6],
    )
    await click('Gluon map')
    await click('Oversampling')
    await p.locator('gl-logo').click()
    await screen('compressor')
  }
  console.log('Transitions, current and global controls, A/B and history passed across four themes')
  await p.goto(url + 'app/')
  await screen('compressor')
  const drag = async (el, amount) => {
    const box = await el.boundingBox()
    const x = box.x + box.width / 2,
      y = box.y + box.height / 2
    await p.mouse.move(x, y)
    await p.mouse.down()
    await p.mouse.move(x, y - amount, { steps: 10 })
    await p.mouse.up()
    assert.equal(await p.evaluate(() => document.getSelection().toString()), '')
  }
  const enter = async (text, key = 'Enter') => {
    const editor = p.getByRole('textbox')
    await editor.fill(text)
    await editor.press(key)
    await editor.waitFor({ state: 'hidden' })
  }
  const caption = async (name, text, y = 90) => {
    await slider(name).dblclick({ position: { x: 50, y } })
    await enter(text)
  }
  await click('Vintage mode')
  await p.locator('.mono').waitFor()
  assert.equal(
    await button('Vintage mode').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(244, 114, 30)',
  )
  await click('Presets')
  await button('Default Preset').hover()
  assert.equal(
    await button('Default Preset').evaluate((el) => getComputedStyle(el).backgroundColor),
    'rgb(77, 96, 128)',
  )
  await p.keyboard.press('Escape')
  for (const [scale, labels] of [
    [40, [0, 8, 16, 24, 32, 40]],
    [20, [0, 4, 8, 12, 16, 20]],
    [12, [0, 2, 4, 6, 8, 10, 12]],
  ]) {
    await click(scale + ' db')
    assert.deepEqual((await p.locator('gl-gauge text').allTextContents()).map(Number), labels)
    assert.equal(await p.locator('gl-gauge path').count(), scale === 12 ? 31 : 21)
  }
  const range = slider('Range')
  assert.equal(await textValue('Range'), 'Full')
  await range.press('ArrowDown')
  assert.equal(await textValue('Range'), '40.0 db')
  await range.press('ArrowUp')
  assert.equal(await textValue('Range'), 'Full')
  await range.press('Home')
  assert.equal(await textValue('Range'), '0.0 db')
  assert.equal(await p.locator('gl-gauge path[stroke-width="8"]').count(), 1)
  await range.press('ArrowUp')
  assert.equal(await textValue('Range'), '0.1 db')
  await caption('Range', 'Full')
  assert.equal(await textValue('Range'), 'Full')
  await caption('Range', '10')
  assert.equal(await p.locator('gl-gauge path[stroke-width="8"]').count(), 1)
  await slider('Range').dblclick()
  assert.equal(await p.locator('gl-gauge path[stroke-width="8"]').count(), 0)
  const meterState = async () => [
    await p.locator('gl-gauge .needle').evaluate((el) => el.style.transform),
    await p.locator('.meter .readout').innerText(),
  ]
  const output = await p.locator('.meter .readout output').boundingBox()
  const unit = await p.locator('.meter .readout span').boundingBox()
  assert.equal(unit.y, output.y + output.height)
  assert.equal(unit.x + unit.width / 2, output.x + output.width / 2)
  const idle = await meterState()
  await slider('Threshold').press('Home')
  assert.deepEqual(await meterState(), idle)
  // A single host sample should animate over several frames without re-rendering the panel.
  const motion = await p.locator('gl-compressor').evaluate(async (el) => {
    const gauge = el.shadowRoot.querySelector('gl-gauge')
    const needle = gauge.shadowRoot.querySelector('.needle')
    const angle = () => parseFloat(needle.style.transform.slice(7))
    let renders = 0
    for (const component of [el, gauge]) {
      const render = component.render
      component.render = function () {
        renders++
        return render.call(this)
      }
    }
    const angles = [angle()]
    el.gainReduction = 4.2
    const end = performance.now() + 550
    do {
      await new Promise(requestAnimationFrame)
      angles.push(angle())
    } while (performance.now() < end)
    delete el.render
    delete gauge.render
    return { angles, renders }
  })
  assert.equal(motion.renders, 0)
  assert.ok(new Set(motion.angles).size > 3)
  assert.ok(motion.angles.every((a, i, all) => !i || a >= all[i - 1]))
  assert.equal(motion.angles.at(-1), -67.5 + (135 * 4.2) / 12)
  const measured = await meterState()
  assert.notDeepEqual(measured, idle)
  await slider('Threshold').press('End')
  assert.deepEqual(await meterState(), measured)
  await p.locator('gl-compressor').evaluate((el) => {
    el.gainReduction = 6.1
    el.gainReduction = 8.3
  })
  await p.locator('.readout').getByText('8.3', { exact: true }).waitFor()
  await range.press('Home')
  assert.deepEqual(await meterState(), idle)
  await p.locator('gl-compressor').evaluate((el) => (el.gainReduction = 0))
  await range.dblclick()
  await slider('Freq').press('End')
  assert.equal(await textValue('Freq'), '20000 Hz')
  await slider('Freq').press('Home')
  assert.equal(await textValue('Freq'), 'Off')
  await caption('Freq', '14321 Hz')
  await click('Toggle Compression')
  assert.ok(await button('Learn CURRENT').isDisabled())
  await click('Gluon map')
  assert.ok(await button('Learn CURRENT').isDisabled())
  assert.equal(await button('CURRENT Freq').innerText(), '14321')
  await button('CURRENT Freq').dblclick()
  await enter('21000')
  assert.equal(await button('CURRENT Freq').innerText(), '20000')
  await click('Close Gluon Map')
  await click('Output enabled')
  await click('Output enabled')
  assert.ok(await button('Learn CURRENT').isDisabled())
  assert.equal(await textValue('Freq'), '20000 Hz')
  await click('Toggle Compression')
  assert.ok(await button('Learn CURRENT').isEnabled())
  for (const type of ['Soft', 'Hard']) {
    await click(type)
    await slider('Drive').press('Home')
    assert.equal(await p.locator('.curve path').last().getAttribute('d'), 'M0 70L80 10')
    await slider('Drive').press('End')
    assert.notEqual(await p.locator('.curve path').last().getAttribute('d'), 'M0 70L80 10')
  }
  console.log('Meter scale and compression band, Freq, Learn, Drive and bypass restoration passed')
  const drive = slider('Drive')
  await drag(drive, -16)
  assert.equal(await textValue('Drive'), '90.0%')
  assert.equal(await drive.evaluate((el) => getComputedStyle(el).outlineStyle), 'none')
  await caption('Drive', '86,5%', 10)
  assert.equal(await textValue('Drive'), '86.5%')
  const curve = p.locator('.curve')
  const original = await curve.locator('path').last().getAttribute('d')
  await click('Toggle Clip')
  assert.equal(await curve.locator('path').last().getAttribute('d'), original)
  assert.equal(await curve.evaluate((el) => getComputedStyle(el).opacity), '0.33')
  const edges = await p.locator('.controls > *').evaluateAll((nodes) =>
    nodes.map((node) => {
      const edge = getComputedStyle(node, '::before')
      return [edge.opacity, edge.borderLeftWidth, edge.borderRightWidth]
    }),
  )
  assert.deepEqual(edges.slice(2), [
    ['1', '0px', '1px'],
    ['0.33', '0px', '0px'],
    ['1', '1px', '1px'],
  ])
  await click('Toggle Clip')
  await click('Lim')
  const limiter = p.locator('.clip')
  const ahead = limiter.getByRole('slider', { name: 'Lookahead' })
  assert.equal(await ahead.getAttribute('aria-valuetext'), '1 ms')
  assert.equal(
    await limiter.getByRole('slider', { name: 'Release' }).getAttribute('aria-valuetext'),
    'Auto',
  )
  await ahead.press('ArrowRight')
  assert.equal(await ahead.getAttribute('aria-valuetext'), '2 ms')
  assert.equal(
    await p.getByRole('slider', { name: 'Lookahead' }).first().getAttribute('aria-valuetext'),
    '0 ms',
  )
  await click('Hard')
  assert.equal(await textValue('Drive'), '86.5%')
  await drive.dblclick()
  assert.equal(await textValue('Drive'), '100.0%')
  await caption('Range', '23.4')
  assert.equal(await textValue('Range'), '23.4 db')
  await slider('Range').press('ArrowUp')
  assert.equal(await textValue('Range'), '23.5 db')
  await caption('Attack', '3')
  assert.equal(await textValue('Attack'), '3 ms')
  await click('Gluon map')
  const second = button('2-Addictive Drums 2 Range')
  await second.dblclick()
  assert.equal(await p.getByRole('textbox').inputValue(), 'Full')
  await enter('40')
  assert.equal(await second.innerText(), '40.0')
  await click('Increase all Range')
  assert.equal(await second.innerText(), 'Full')
  await click('Decrease all Range')
  assert.equal(await second.innerText(), '40.0')
  await click('Increase all Range')
  await button('CURRENT Range').press('ArrowDown')
  await second.dblclick()
  await enter('0')
  assert.equal(await second.innerText(), '0.0')
  await drag(second, 40)
  assert.equal(await second.innerText(), '10.0')
  await second.dblclick()
  await enter('18,6')
  assert.equal(await second.innerText(), '18.6')
  await second.dblclick()
  await enter('5', 'Escape')
  assert.equal(await second.innerText(), '18.6')
  await button('CURRENT Attack').dblclick()
  await enter('0.3')
  await drag(button('CURRENT Range'), 4)
  assert.equal(await button('CURRENT Range').innerText(), '24.5')
  assert.equal(await button('3-Addictive Drums 2 Range').innerText(), 'Full')
  assert.equal(await button('4-Addictive Drums 2 Range').innerText(), 'Full')
  await click('Close Gluon Map')
  assert.equal(await textValue('Attack'), '0.3 ms')
  assert.equal(await textValue('Range'), '24.5 db')
  await click('Undo')
  assert.equal(await textValue('Range'), '23.5 db')
  await click('Presets')
  await click('Drum Punch')
  await caption('Drive', '43.7')
  await drive.dblclick()
  assert.equal(await textValue('Drive'), '85.0%')
  console.log(
    'Precision, text editing, hover, limiter, disabled curve, map isolation and gesture undo passed',
  )
  await open('gluon-screens--compressor')
  const checkLocks = async (locked) => {
    for (const name of ['Makeup', 'Mix', 'Stereo', 'Out Vol'])
      assert.equal(
        await slider(name).getAttribute('aria-disabled'),
        String(locked.includes(name)),
        name,
      )
  }
  await click('Learn CURRENT')
  await click('Compression Delta')
  assert.ok(await button('Learn CURRENT').isDisabled())
  assert.notEqual(await button('Learn CURRENT').getAttribute('aria-busy'), 'true')
  await checkLocks(['Makeup', 'Mix', 'Out Vol'])
  await click('Toggle Compression')
  assert.equal(await button('Compression Delta').getAttribute('aria-pressed'), 'true')
  assert.ok(await button('Compression Delta').isDisabled())
  await checkLocks(['Makeup'])
  await click('Toggle Compression')
  await checkLocks(['Makeup', 'Mix', 'Out Vol'])
  await click('Gluon map')
  for (const key of ['Mix', 'Makeup/Learn']) assert.ok(await button('CURRENT ' + key).isDisabled())
  await click('Decrease all Mix')
  await click('Increase all Makeup/Learn')
  assert.equal(await button('CURRENT Mix').innerText(), '100.0')
  assert.equal(await button('CURRENT Makeup/Learn').innerText(), '+3.2')
  assert.equal(await button('2-Addictive Drums 2 Mix').innerText(), '99.9')
  await click('Close Gluon Map')
  await click('Clip Delta')
  await checkLocks(['Out Vol'])
  await click('Toggle Clip')
  assert.equal(await button('Clip Delta').getAttribute('aria-pressed'), 'true')
  await checkLocks([])
  await click('Toggle Clip')
  await checkLocks(['Out Vol'])
  await click('Ext in Delta')
  await checkLocks([])
  await click('Gluon map')
  await click('CURRENT Ext')
  await click('Increase all Ext')
  await click('Close Gluon Map')
  assert.equal(await button('Ext in Delta').getAttribute('aria-pressed'), 'true')
  await click('Ext in Delta')
  await checkLocks([])
  console.log('Delta selection, per-stage locks, Learn cancellation and map isolation passed')
  await p.goto(url + 'app/')
  await screen('compressor')
  const learn = button('Learn CURRENT')
  const busy = async (control) => (await control.getAttribute('aria-busy')) === 'true'
  await click('Learn CURRENT')
  assert.ok(await busy(learn))
  assert.equal(await slider('Makeup').getAttribute('aria-disabled'), 'true')
  assert.equal(
    await learn.locator('.progress').evaluate((el) => getComputedStyle(el).animationDuration),
    '10s',
  )
  await click('Gluon map')
  assert.ok(await busy(learn))
  assert.ok(await button('CURRENT Makeup/Learn').isDisabled())
  const other = button('Learn 2-Addictive Drums 2')
  await other.click()
  await click('Increase all Makeup/Learn')
  assert.equal(await button('CURRENT Makeup/Learn').innerText(), '+3.2')
  assert.equal(await button('2-Addictive Drums 2 Makeup/Learn').innerText(), '+3.2')
  assert.equal(await button('3-Addictive Drums 2 Makeup/Learn').innerText(), '+3.3')
  await other.click()
  assert.ok(!(await busy(other)))
  await click('Close Gluon Map')
  assert.ok(await busy(learn))
  assert.ok(
    await learn
      .locator('.progress')
      .evaluate((el) => parseFloat(getComputedStyle(el).animationDelay) < 0),
  )
  await learn.locator('.progress').waitFor({ state: 'hidden', timeout: 11000 })
  assert.equal(await textValue('Makeup'), '6.3 db')
  assert.equal(await slider('Makeup').getAttribute('aria-disabled'), 'false')
  await click('Undo')
  assert.equal(await textValue('Makeup'), '3.2 db')
  assert.ok(!(await busy(learn)))
  for (const name of ['Output enabled', 'Toggle Compression', 'B']) {
    await learn.click()
    await click(name)
    await click(name === 'B' ? 'A' : name)
    assert.ok(!(await busy(learn)))
    assert.equal(await textValue('Makeup'), '3.2 db')
  }
  console.log(
    'Learn animation, one-shot gain, undo, map continuity, isolation and cancellation passed',
  )
  await slider('Threshold').press('ArrowDown')
  await click('Presets')
  await click('Save Preset...')
  await p.getByRole('textbox').fill('Test bus')
  await click('Save')
  await p.reload()
  await click('Presets')
  await click('Test bus')
  assert.equal(await textValue('Threshold'), '-20.1 db')
  await p.locator('gl-compressor').evaluate((el) => {
    const params = { ...el.session.current.params, learn: true, range: 0 }
    localStorage.setItem(
      'gluon.userPresets.v1',
      JSON.stringify({ presets: [['Old bus', params]], defaults: params }),
    )
    localStorage.removeItem('gluon.userPresets.v2')
  })
  await p.reload()
  await click('Presets')
  await click('Old bus')
  assert.equal(await textValue('Range'), 'Full')
  assert.ok(!(await busy(learn)))
  await range.press('Home')
  await click('Presets')
  await click('Save Preset...')
  await p.getByRole('textbox').fill('Zero')
  await click('Save')
  await p.reload()
  await click('Presets')
  await click('Zero')
  assert.equal(await textValue('Range'), '0.0 db')
  await p.setViewportSize({ width: 390, height: 700 })
  await p.waitForFunction(
    () =>
      document
        .querySelector('gl-compressor')
        .shadowRoot.querySelector('.panel')
        .getBoundingClientRect().width <= 391,
  )
  assert.equal(await p.evaluate(() => document.documentElement.scrollWidth), 390)
  console.log('Standalone entry, preset persistence and narrow viewport passed')

  await p.setViewportSize({ width: 1320, height: 800 })
  assert.equal(await p.locator('gl-preview').count(), 0)
  await p.addInitScript(() => {
    window.openedAudioContexts = 0
    for (const key of ['AudioContext', 'webkitAudioContext']) {
      if (window[key])
        window[key] = class extends window[key] {
          constructor(...args) {
            window.openedAudioContexts++
            super(...args)
          }
        }
    }
  })
  await p.goto(url + '?path=/story/gluon-screens--compressor')
  const canvas = p.frameLocator('#storybook-preview-iframe')
  const plugin = canvas.locator('gl-compressor')
  const inside = (name) => canvas.getByRole('button', { name, exact: true })
  await plugin.waitFor({ timeout: 15000 })
  assert.equal(await canvas.locator('gl-preview main').evaluate((el) => el.offsetHeight), 552)
  assert.equal(
    await canvas.locator('.panel').evaluate((el) => getComputedStyle(el).borderTopLeftRadius),
    '0px',
  )
  assert.equal(await canvas.locator('.caption').innerText(), 'Gluon/Addictive Drums 2')
  const titleStyle = await canvas.locator('.caption').evaluate((el) => {
    const { fontSize, fontFamily } = getComputedStyle(el)
    return { fontSize, fontFamily }
  })
  assert.equal(titleStyle.fontSize, '12px')
  assert.match(titleStyle.fontFamily, /SF Pro Text/)
  const transport = canvas.locator('gl-preview header .caption + button')
  assert.equal(await transport.innerText(), 'Play')
  const bias = canvas.getByRole('slider', { name: 'Bias' })
  assert.equal(await bias.count(), 0)
  await inside('Vintage mode').click()
  assert.equal(await inside('Vintage mode').getAttribute('aria-pressed'), 'true')
  assert.equal(await bias.getAttribute('aria-valuetext'), '0.0%')
  assert.equal(await bias.evaluate((el) => el.offsetWidth), 69)
  await bias.press('End')
  assert.equal(await bias.getAttribute('aria-valuetext'), '100.0%')
  await bias.dblclick({ position: { x: 50, y: 15 } })
  assert.equal(await bias.getAttribute('aria-valuetext'), '0.0%')
  await bias.dblclick({ position: { x: 10, y: 15 } })
  await canvas.getByRole('textbox').fill('37')
  await canvas.getByRole('textbox').press('Enter')
  await inside('Vintage mode').click()
  await inside('Vintage mode').click()
  assert.equal(await bias.getAttribute('aria-valuetext'), '37.0%')
  await canvas.getByRole('slider', { name: 'Threshold' }).press('Home')
  const rd = canvas.getByRole('slider', { name: 'Range', exact: true })
  await rd.press('F2')
  await canvas.getByRole('textbox').fill('10')
  await canvas.getByRole('textbox').press('Enter')
  await transport.click()
  await canvas.locator('gl-preview[playing]').waitFor()
  await button('Stop').waitFor()
  assert.equal(await transport.innerText(), 'Stop')
  const samples = async () =>
    plugin.evaluate(async (el) => {
      const a = []
      for (let i = 0; i < 12; i++) {
        await new Promise((resolve) => setTimeout(resolve, 45))
        const m = el.shadowRoot.querySelector('gl-meter')
        a.push([m.input, m.output, el.shadowRoot.querySelector('gl-gauge').reduction])
      }
      return a
    })
  const live = await samples()
  assert.ok(new Set(live.map((a) => a[0])).size > 1)
  assert.ok(live.some(([input, output, gr]) => input > 0 && output > 0 && gr.toFixed(1) === '10.0'))
  assert.ok(live.every((a) => a[2] <= 10))
  await inside('Ext in Delta').click()
  assert.ok((await samples()).every(([input, output]) => input > 0 && output === 0))
  await inside('Compression Delta').click()
  assert.ok((await samples()).some(([, output]) => output > 0))
  assert.equal(await inside('Ext in Delta').getAttribute('aria-pressed'), 'false')
  await inside('Clip Delta').click()
  assert.equal(await inside('Compression Delta').getAttribute('aria-pressed'), 'false')
  await canvas.getByRole('slider', { name: 'Drive' }).press('Home')
  await p.waitForTimeout(500)
  assert.ok((await samples()).every(([, output]) => output === 0))
  await inside('Clip Delta').click()
  assert.ok((await samples()).every(([, output]) => output > 0))
  await inside('Output enabled').click()
  assert.ok(
    (await samples()).every(([input, output, gr]) => input > 0 && output === input && gr === 0),
  )
  assert.deepEqual(
    await canvas
      .locator('.controls > *')
      .evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el, '::before').opacity)),
    Array(5).fill('0.33'),
  )
  assert.deepEqual(
    await canvas
      .locator('.controls gl-selector [role=group]')
      .evaluateAll((nodes) => nodes.map((el) => getComputedStyle(el).opacity)),
    Array(3).fill('0.33'),
  )
  assert.equal(await plugin.evaluate(() => window.openedAudioContexts), 0)
  assert.equal(await p.evaluate(() => window.openedAudioContexts), 0)
  await inside('Gluon map').click()
  assert.ok(
    await canvas
      .locator('.instance gl-meter')
      .evaluateAll(
        (nodes) => nodes[0].output === nodes[0].input && nodes[0].input > 0 && nodes[1].output > 0,
      ),
  )
  await click('Stop')
  await canvas.locator('gl-preview[playing]').waitFor({ state: 'detached' })
  assert.ok(
    await canvas
      .locator('.instance gl-meter')
      .evaluateAll((nodes) => nodes.every((m) => !m.input && !m.output)),
  )
  await click('Play')
  await inside('Stop').click()
  await button('Play').waitFor()
  assert.equal(await transport.getAttribute('aria-pressed'), 'false')
  assert.equal(await plugin.evaluate(() => window.openedAudioContexts), 0)
  console.log(
    'Storybook Play, live metering, silent bypass, isolated Delta, disabled borders, Range cap, Bias and window presentation passed',
  )
  assert.deepEqual(errors, [])
  console.log('Themes, icons, meter sizing, keyboard, drag, reset, selector and bypass passed')
} finally {
  await browser?.close()
  await server.close()
}
