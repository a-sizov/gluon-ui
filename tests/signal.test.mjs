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
  const dry = channel.render(
    constant,
    {
      ...settings,
      bypassed: true,
      delta: 'clip',
      clip: true,
      drive: 100,
      bias: 100,
      volume: 12,
      makeup: 24,
    },
    true,
    audio,
  )
  assert.equal(dry.input, base.input)
  assert.equal(dry.output, dry.input)
  assert.equal(dry.reduction, 0)
  assert.deepEqual(audio, constant)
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

test('Delta isolates each stage and never includes downstream gain or a previous meter peak', () => {
  const process = (patch, input = constant) => {
    const out = new Float32Array(blockSize)
    new Channel().render(input, { ...settings, ...patch }, true, out)
    return out
  }
  const clipped = { clip: true, type: 'Hard', drive: 100 }
  const beforeMakeup = process({ makeup: 0 })
  const comp = process({ makeup: 2 })
  const onlyComp = process({
    ...clipped,
    makeup: 2,
    delta: 'compression',
    mix: 20,
    volume: -12,
    bias: 100,
  })
  const withClip = process({ ...clipped, makeup: 2 })
  const onlyClip = process({ ...clipped, makeup: 2, volume: 8, delta: 'clip' })
  for (let i = 0; i < blockSize; i++) {
    assert.ok(Math.abs(onlyComp[i] - (beforeMakeup[i] - constant[i])) < 1e-6)
    assert.ok(Math.abs(onlyClip[i] - (withClip[i] - comp[i])) < 1e-6)
  }
  const identity = process({ threshold: 0, makeup: 24, delta: 'compression' })
  assert.ok(identity.every((x) => x === 0))
  const channel = new Channel()
  channel.render(constant, settings, false)
  const quiet = channel.render(
    constant,
    { ...settings, ...clipped, drive: 0, delta: 'clip' },
    false,
  )
  assert.equal(quiet.output, 0)
  assert.ok(quiet.input > 0)
})
test('Ext in Delta monitors the detector filter and lookahead independently of compressor and clip', () => {
  const source = makeLoop(),
    out = new Float32Array(blockSize)
  const run = (patch) =>
    new Channel().render(
      source,
      { ...settings, ext: true, delta: 'ext', freq: 0, ...patch },
      false,
      out,
    )
  assert.equal(run({}).output, 0)
  run({ lookahead: 1 })
  for (let i = 0; i < blockSize; i++)
    assert.ok(Math.abs(out[i] - (source[i + 48] - source[i])) < 1e-6)
  for (const filter of ['LP', 'HP', 'BP']) {
    const filtered = run({ filter, freq: 180 })
    assert.ok(filtered.output > 0)
    assert.equal(
      run({ filter, freq: 180, threshold: 0, volume: -10, clip: true, drive: 100 }).output,
      filtered.output,
    )
  }
})
