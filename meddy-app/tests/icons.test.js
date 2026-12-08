import { test } from 'node:test';
import assert from 'node:assert/strict';
import React, { forwardRef, memo, lazy } from 'react';
import { isIconComponent } from '../src/lib/icons.js';

test('المكوّن الدال يُعتبر أيقونة صالحة', () => {
  assert.equal(isIconComponent(function Icon() { return null; }), true);
});

test('أيقونة forwardRef (نمط Lucide) تُعتبر صالحة', () => {
  const Icon = forwardRef(function Icon() { return null; });
  assert.equal(isIconComponent(Icon), true);
});

test('أيقونة memo تُعتبر صالحة', () => {
  assert.equal(isIconComponent(memo(function Icon() { return null; })), true);
});

test('أيقونة lazy تُعتبر صالحة', () => {
  const Icon = lazy(() => Promise.resolve({ default: function Icon() { return null; } }));
  assert.equal(isIconComponent(Icon), true);
});

test('عنصر React جاهز لا يُعتبر مكوّناً', () => {
  const element = React.createElement('span');
  assert.equal(isIconComponent(element), false);
});

test('النص والقيم الفارغة لا تُعتبر أيقونات', () => {
  assert.equal(isIconComponent('★'), false);
  assert.equal(isIconComponent(undefined), false);
  assert.equal(isIconComponent(null), false);
  assert.equal(isIconComponent(42), false);
});
