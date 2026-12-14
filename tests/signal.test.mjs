import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Channel, blockSize, makeLoop } from '../example/preview/signal.js'

const settings = {
  compression: true,
  threshold: -20,
  ratio: 4,
  attack: 0.1,
  release: 0.6,
  range: 40.1,
  makeup: 0,
  mix: 100,
  volume: 0,
  drive: 0,
  clip: false,
}
const constant = new Float32Array(blockSize).fill(0.5)
test('The input is independent of threshold, makeup and output power', () => {
  const process = (patch) => new Channel().render(constant, { ...settings, ...patch }, false)
  const base = process({})
  const uncompressed = process({ threshold: 0 })
  assert.equal(uncompressed.reduction, 0)
  assert.equal(uncompressed.input, uncompressed.output)
  assert.equal(base.input, uncompressed.input)
  assert.ok(Math.abs(base.reduction - (20 + 20 * Math.log10(0.5)) * 0.75) < 1e-4)
  const louder = process({ makeup: 4 })
  assert.equal(louder.input, base.input)
  assert.equal(louder.reduction, base.reduction)
  assert.ok(louder.output > base.output)
  const channel = new Channel()
  const audio = new Float32Array(blockSize)
  channel.render(constant, settings, false, audio)
  assert.ok(audio.some((x) => x > 0))
  const muted = channel.render(constant, { ...settings, bypassed: true }, false, audio)
  assert.equal(muted.input, base.input)
  assert.equal(muted.output, 0)
  assert.equal(muted.reduction, 0)
  assert.ok(audio.every((x) => x === 0))
})
test('Lowering Range immediately limits measured reduction even in release', () => {
  const channel = new Channel()
  const render = (range) => channel.render(constant, { ...settings, threshold: -40, range }, false)
  assert.ok(render(40.1).reduction > 10)
  assert.equal(render(10).reduction, 10)
  assert.equal(render(0).reduction, 0)
})
test('The loop has attacks and rests and Learn receives pre-clip energies', () => {
  const source = makeLoop(),
    channel = new Channel(),
    levels = []
  for (let i = 0; i < 100; i++) {
    const block = channel.render(source, { ...settings, range: 10 }, false)
    assert.ok(block.reduction <= 10)
    assert.ok(block.dryEnergy >= block.blendEnergy)
    levels.push(block.input)
  }
  assert.ok(Math.max(...levels) - Math.min(...levels) > 20)
  const before = new Channel().render(source, settings, false)
  const clipped = new Channel().render(
    source,
    { ...settings, makeup: 6, clip: true, drive: 100, type: 'Hard' },
    false,
  )
  assert.equal(before.blendEnergy, clipped.blendEnergy)
})
