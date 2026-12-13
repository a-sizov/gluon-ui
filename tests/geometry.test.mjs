import { test } from 'node:test'
import assert from 'node:assert/strict'
import { angle, arc, point, drivePath } from '../src/geometry.ts'
import { readFileSync } from 'node:fs'

test('Bipolar zero, asymmetric ranges and endpoints', () => {
  assert.deepEqual(
    [-50, -24, -12, 0, 6, 12, 99].map((v) => angle(v, -24, 12, true)),
    [-135, -135, -67.5, 0, 67.5, 135, 135],
  )
  assert.deepEqual(point(0, 30), [50, 5])
  assert.equal(arc(0, 0, 29), '')
  assert.match(arc(0, -90, 29), /0 0 0 /)
  assert.match(arc(0, 90, 29), /0 0 1 /)
})
test('Continuous sweep and degenerate ranges', () => {
  assert.deepEqual(
    [0, 50, 100].map((v) => angle(v, 0, 100, false)),
    [-135, 0, 135],
  )
  assert.equal(angle(3, 3, 3, false), 0)
  assert.match(arc(-135, 135, 29), /0 1 1 /)
})
test('Theme keys and Classic-only rounding', () => {
  const themes = JSON.parse(readFileSync('tokens.json', 'utf8'))
  assert.equal(Object.keys(themes).length, 4)
  for (const [name, t] of Object.entries(themes)) {
    assert.deepEqual(Object.keys(t).sort(), Object.keys(themes['classic-dark']).sort())
    assert.equal(t['Radius/Checkbox'], name.startsWith('classic') ? 5 : 0)
    if (name.startsWith('classic')) assert.equal(t['Brand/GLU'], '#C81C1C')
  }
})

test('Drive response starts linear and bends progressively at 50 and 100 percent', () => {
  for (const type of ['Soft', 'Hard']) assert.equal(drivePath(type, 0), 'M0 70L80 10')
  assert.equal(drivePath('Hard', 100), 'M0 70H32L48 10H80')
  assert.ok(Math.abs(parseFloat(drivePath('Hard', 50).split('H')[1]) - 70 / 3) < 0.001)
  const heights = [1, 25, 50, 75, 100].map((drive) => {
    const points = drivePath('Soft', drive)
      .slice(1)
      .split('L')
      .map((pair) => pair.split(',').map(Number))
    assert.deepEqual(points[40], [40, 40])
    for (let i = 1; i < points.length; i++) {
      assert.ok(points[i][0] > points[i - 1][0])
      assert.ok(points[i][1] <= points[i - 1][1])
    }
    return points[25][1]
  })
  assert.ok(heights.every((y, i) => i === 0 || y > heights[i - 1]))
})
