import { countdown } from '../js/timer.js';
import { current } from '../js/config.js';
import test from 'node:test';
import assert from 'node:assert/strict';
test('Cambio de inicio a fin en hora de Madrid', () => {
  assert.deepEqual(countdown(current, Date.parse(current.start) - 1).parts, [0, 0, 0, 1]);
  assert.deepEqual(countdown(current, Date.parse(current.start)).parts, [25, 0, 0, 0]);
});
test('Cierre y revisión', () => {
  assert.deepEqual(countdown(current, Date.parse(current.endExclusive) - 10).parts, [0, 0, 0, 1]);
  assert.equal(countdown(current, Date.parse(current.endExclusive)).label, 'Cierre en revisión');
});
