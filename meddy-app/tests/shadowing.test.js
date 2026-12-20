import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';
import { findShadowingIssues } from './helpers/shadowingScan.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

test('SessionPlayer: feedback الكتّال لا يُحجب بالstate feedback', () => {
  const src = read('src/features/learn/useSessionPlayer.js');
  // الـ import مسمّى بـ tactileFeedback حتى لا يتجاور مع state feedback.
  assert.match(src, /import \{ feedback as tactileFeedback \} from '\.\.\/\.\.\/lib\/feedback';/);
  assert.match(src, /tactileFeedback\.success\(\)/);
  assert.match(src, /tactileFeedback\.error\(\)/);
  assert.equal(/feedback\.success\(\)/.test(src), false, 'لا يسمح بحجب الـ import به');
  assert.equal(/feedback\.error\(\)/.test(src), false, 'لا يسمح بحجب الـ import به');
  // state feedback بقي كما هو (نفس السلوك الموجود في الشاشات).
  assert.match(src, /const \[feedback, setFeedback\] = useState\(null\);/);
});

test('LearnPath: track المحل لا يحجب track (analytics)', () => {
  const src = read('src/features/learn/LearnPath.jsx');
  assert.equal(/const track =/.test(src), false, 'لا تسمية محلية تُحجب track المستورد');
  assert.match(src, /track\('hearts_blocked'/, 'نداء track (analytics) ما زال موجوداً');
  assert.match(src, /const selectedTrack = tracks\.find\(\(x\) => x\.id === trackId\) \|\| tracks\[0\];/, 'المتغير المحلي المُعرَّف بديل');
  assert.match(src, /activeUnitFor\(selectedTrack\.units, progress\.completed\)/);
  assert.match(src, /units=\{selectedTrack\.units\}/);
});

test('الفحص الشامل يكشف أي تكرار أسماء آخر في src', () => {
  const srcDir = join(root, 'src');
  const issues = findShadowingIssues(walkSources(srcDir));
  assert.deepEqual(issues, [], issues.join('\n'));
});
