import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  WAVE, buildPathLayout, pathHeight, pathD, pathProgress, currentNode, withStates,
} from '../src/features/learn/pathLayout.js';

test('WAVE يحتوي 8 مواضع متكرّرة', () => {
  assert.equal(WAVE.length, 8);
  assert.deepEqual(WAVE, [0, 1, 2, 1, 0, -1, -2, -1]);
});

test('buildPathLayout ينتج عقدة لكل مرحلة بإحداثيات صحيحة', () => {
  const stages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const pts = buildPathLayout(stages);
  assert.equal(pts.length, 3);
  assert.equal(pts[0].x, 160);           // width/2
  assert.equal(pts[0].y, 56);            // padX
  assert.equal(pts[1].y, 56 + 104);      // gapY
  assert.equal(pts[2].y, 56 + 208);
});

test('buildPathLayout لا يتجاوز حدود العرض', () => {
  const stages = Array.from({ length: 20 }, (_, i) => ({ id: `s${i}` }));
  const pts = buildPathLayout(stages, { width: 320, amplitude: 52, padX: 56 });
  pts.forEach((p) => {
    assert.ok(p.x >= 28 && p.x <= 292, `x=${p.x} خارج الحدود`);
  });
});

test('buildPathLayout يتعامل مع قائمة فارغة', () => {
  assert.deepEqual(buildPathLayout([]), []);
  assert.deepEqual(buildPathLayout(null), []);
});

test('pathHeight يحسب ارتفاعاً كافياً', () => {
  const pts = buildPathLayout([{ id: 'a' }, { id: 'b' }]);
  const h = pathHeight(pts);
  assert.ok(h > pts[1].y);
  assert.equal(pathHeight([]), 112); // padX*2
});

test('pathD ينتج مسار SVG صالحاً', () => {
  assert.equal(pathD([]), '');
  const pts = buildPathLayout([{ id: 'a' }, { id: 'b' }]);
  const d = pathD(pts);
  assert.ok(d.startsWith('M '));
  assert.ok(d.includes(' C '));
});

test('pathProgress يعيد 0..1', () => {
  const stages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }];
  const all = buildPathLayout(stages.map((s) => ({ ...s, state: 'done' })));
  assert.equal(pathProgress(all), 1);
  const none = buildPathLayout(stages);
  assert.equal(pathProgress(none), 0);
});

test('currentNode يجد العقدة الحالية', () => {
  const pts = buildPathLayout([
    { id: 'a', state: 'done' },
    { id: 'b', state: 'current' },
    { id: 'c', state: 'locked' },
  ]);
  assert.equal(currentNode(pts).id, 'b');
});

test('withStates يحسب الحالات من عدد المكتمل', () => {
  const stages = [{ id: 'a' }, { id: 'b' }, { id: 'c' }, { id: 'd' }];
  const out = withStates(stages, 1);
  assert.equal(out[0].state, 'done');
  assert.equal(out[1].state, 'current');
  assert.equal(out[2].state, 'locked');
  assert.equal(out[3].state, 'locked');
});