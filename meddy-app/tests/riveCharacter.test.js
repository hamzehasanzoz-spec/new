import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { safeRead, walkSources } from './helpers/sourceScan.js';
import {
  MEDDY_ARTBOARD,
  MEDDY_STATE_MACHINE,
  MEDDY_VIEW_MODEL,
  MASCOT_STATES,
  MEDDY_MOODS,
  MEDDY_MOUTHS,
  MEDDY_HANDS,
  MEDDY_VIEW_MODEL_PROPERTIES,
  MASCOT_STATE_POSES,
  MEDDY_SCENARIOS,
  MEDDY_SYMPTOMS,
  isValidMeddyPose,
  resolveMeddyPose,
  getMeddyScenario,
  getMeddySymptom,
} from '../src/lib/rive/meddyContract.js';
import {
  applyMeddyPose,
  setMeddyLook,
  setMeddyHover,
  setMeddyDrag,
  triggerMeddyPoke,
  resetMeddyInteraction,
  resolveMeddyViewModel,
} from '../src/lib/rive/meddyVm.js';
import {
  isSlowConnection,
  shouldLoadRive,
  getNavigatorConnection,
  shouldUseIntersectionObserver,
  isDocumentHidden,
} from '../src/lib/rive/riveVisibility.js';
import {
  configureRiveRuntime,
  resetRiveRuntimeConfig,
} from '../src/lib/rive/riveRuntime.js';
import {
  MASCOT_EVENTS,
  coachMascotAPI,
} from '../src/lib/mascotApi.js';
import {
  MASCOT_VISIBLE_KEY,
  readMascotVisible,
  writeMascotVisible,
} from '../src/lib/rive/mascotPrefs.js';
import { RIVE_WASM_URL } from '../src/lib/rive/riveAssets.js';
import { getRiveMascotSrc, isRiveEnabled } from '../src/lib/riveConfig.js';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (rel) => safeRead(join(root, rel));

/* ─── عقد الشخصية مقابل ملفات المصدر ─── */

function rmlEnumKeys(data, name) {
  const block = data.match(new RegExp(`<DataEnumCustom name="${name}"[^>]*>([\\s\\S]*?)<\\/DataEnumCustom>`));
  assert.ok(block, `enum ${name} not found in data.rml`);
  return [...block[1].matchAll(/key="([^"]+)"/g)].map((m) => m[1]);
}

test('عقد meddyContract يطابق data.rml وscene.rml حرفياً', () => {
  const data = read('meddy-character/data.rml');
  const scene = read('meddy-character/scene.rml');

  assert.equal(MEDDY_ARTBOARD, 'Meddy');
  assert.equal(MEDDY_STATE_MACHINE, 'Meddy Machine');
  assert.equal(MEDDY_VIEW_MODEL, 'Meddy');
  assert.match(scene, new RegExp(`<Artboard name="${MEDDY_ARTBOARD}"`));
  assert.match(scene, new RegExp(`<StateMachine name="${MEDDY_STATE_MACHINE}"`));
  assert.match(data, new RegExp(`<ViewModel [^>]*name="${MEDDY_VIEW_MODEL}"`));

  assert.deepEqual(MEDDY_MOODS, rmlEnumKeys(data, 'Mood'));
  assert.deepEqual(MEDDY_MOUTHS, rmlEnumKeys(data, 'Mouth'));
  assert.deepEqual(MEDDY_HANDS, rmlEnumKeys(data, 'Hand'));

  const vmBlock = data.match(/<ViewModel [^>]*>([\s\S]*?)<\/ViewModel>/)[1];
  const props = [...vmBlock.matchAll(/<ViewModelProperty\w+ [^>]*name="([^"]+)"/g)].map((m) => m[1]);
  assert.deepEqual(MEDDY_VIEW_MODEL_PROPERTIES, props);
});

test('خرائط حالات التطبيق تغطي كل الحالات وكلها وضعيات صحيحة', () => {
  const states = Object.values(MASCOT_STATES);
  assert.ok(states.includes('celebrate'));
  assert.deepEqual(Object.keys(MASCOT_STATE_POSES).sort(), [...states].sort());
  for (const state of states) {
    const pose = resolveMeddyPose(state);
    assert.ok(isValidMeddyPose(pose), `invalid pose for ${state}`);
  }
  assert.equal(isValidMeddyPose(null), false);
  assert.equal(isValidMeddyPose({ mood: 'neutral', mouth: 'rest', hand: 'nope' }), false);
  assert.deepEqual(resolveMeddyPose('unknown'), MASCOT_STATE_POSES[MASCOT_STATES.IDLE]);
});

function extractDemoList(html, name) {
  const start = html.indexOf(`var ${name} = [`);
  assert.ok(start >= 0, `${name} not found in demo`);
  const end = html.indexOf('\n  ];', start);
  assert.ok(end > start, `${name} end not found in demo`);
  const block = html.slice(start, end);
  return [...block.matchAll(/\{([\s\S]*?)\}/g)].map((m) => {
    const body = m[1];
    const field = (key) => {
      const hit = body.match(new RegExp(`${key}:\\s*'([^']*)'`));
      return hit ? hit[1] : undefined;
    };
    const duration = body.match(/duration:\s*(\d+)/);
    return {
      id: field('id'),
      label: field('label'),
      mood: field('mood'),
      mouth: field('mouth'),
      hand: field('hand'),
      duration: Number(duration?.[1]),
      text: field('text'),
    };
  });
}

test('السيناريوهات الطبية والأعراض منقولة من الديمو بلا انحراف', () => {
  const html = read('meddy-character/demo/index.html');
  assert.equal(MEDDY_SCENARIOS.length, 5);
  assert.equal(MEDDY_SYMPTOMS.length, 10);
  assert.deepEqual(MEDDY_SCENARIOS, extractDemoList(html, 'SCENARIOS'));
  assert.deepEqual(MEDDY_SYMPTOMS, extractDemoList(html, 'SYMPTOMS'));
  for (const def of [...MEDDY_SCENARIOS, ...MEDDY_SYMPTOMS]) {
    assert.ok(isValidMeddyPose(def), `invalid pose in ${def.id}`);
    assert.ok(def.duration > 0);
  }
  assert.equal(getMeddyScenario('medReminder').mood, 'speaking');
  assert.equal(getMeddyScenario('missing'), null);
  assert.equal(getMeddySymptom('headache').mood, 'empathetic');
  assert.equal(getMeddySymptom('missing'), null);
});

/* ─── كتابة View Model ─── */

function makeVm() {
  const ops = [];
  const values = {};
  const prop = (kind, name) => {
    if (!values[name]) {
      values[name] = {
        get value() { return this._v; },
        set value(v) { this._v = v; ops.push([kind, name, v]); },
      };
    }
    return values[name];
  };
  return {
    ops,
    values,
    enum: (name) => (['mood', 'mouth', 'hand'].includes(name) ? prop('enum', name) : null),
    number: (name) => (['lookX', 'lookY', 'talk'].includes(name) ? prop('number', name) : null),
    boolean: (name) => (['hover', 'drag'].includes(name) ? prop('boolean', name) : null),
    trigger: (name) => (name === 'poke' ? { trigger: () => ops.push(['trigger', name]) } : null),
  };
}

test('applyMeddyPose يكتب hand ثم mood ثم mouth ويقصّ talk', () => {
  const vm = makeVm();
  assert.equal(applyMeddyPose(vm, { mood: 'happy', mouth: 'smileOpen', hand: 'wave' }, { talk: 2 }), true);
  assert.deepEqual(vm.ops.slice(0, 4), [
    ['enum', 'hand', 'wave'],
    ['enum', 'mood', 'happy'],
    ['enum', 'mouth', 'smileOpen'],
    ['number', 'talk', 1],
  ]);

  const vm2 = makeVm();
  applyMeddyPose(vm2, { mood: 'thinking', mouth: 'smallO', hand: 'rest' }, { talk: -3 });
  assert.deepEqual(vm2.ops.at(-1), ['number', 'talk', 0]);

  const vm3 = makeVm();
  applyMeddyPose(vm3, { mood: 'thinking', mouth: 'smallO', hand: 'rest' }, { talk: 'bad' });
  assert.deepEqual(vm3.ops.at(-1), ['number', 'talk', 0]);

  assert.equal(applyMeddyPose(null, { mood: 'happy', mouth: 'rest', hand: 'rest' }), false);
  assert.equal(applyMeddyPose(vm, null), false);
  assert.equal(applyMeddyPose({}, { mood: 'happy', mouth: 'rest', hand: 'rest' }), false);
});

test('تفاعل View Model: النظرة والتحويم والسحب واللمزة وإعادة الضبط', () => {
  const vm = makeVm();
  setMeddyLook(vm, 3, -3);
  setMeddyHover(vm, true);
  setMeddyDrag(vm, 1);
  triggerMeddyPoke(vm);
  assert.deepEqual(vm.ops, [
    ['number', 'lookX', 1],
    ['number', 'lookY', -1],
    ['boolean', 'hover', true],
    ['boolean', 'drag', true],
    ['trigger', 'poke'],
  ]);

  vm.ops.length = 0;
  resetMeddyInteraction(vm);
  assert.deepEqual(vm.ops, [
    ['number', 'lookX', 0],
    ['number', 'lookY', 0],
    ['boolean', 'hover', false],
    ['boolean', 'drag', false],
  ]);

  assert.doesNotThrow(() => {
    setMeddyLook(null, 0, 0);
    setMeddyHover(null, true);
    setMeddyDrag(null, true);
    triggerMeddyPoke(null);
    resetMeddyInteraction(null);
    setMeddyLook({}, 0.5, -0.5);
    triggerMeddyPoke({ trigger: () => null });
  });
});

test('resolveMeddyViewModel يفضّل autoBind ثم يربط يدوياً عند الحاجة', () => {
  const bound = { id: 'bound' };
  assert.equal(resolveMeddyViewModel({ viewModelInstance: bound }), bound);
  assert.equal(resolveMeddyViewModel(null), null);

  const calls = [];
  const instance = { id: 'manual' };
  const manual = {
    viewModelInstance: null,
    viewModelByName: (name) => {
      calls.push(['byName', name]);
      return { defaultInstance: () => instance };
    },
    setViewModelInstance: (v) => calls.push(['set', v]),
    bind: () => calls.push(['bind']),
  };
  assert.equal(resolveMeddyViewModel(manual), instance);
  assert.deepEqual(calls, [['byName', 'Meddy'], ['set', instance], ['bind']]);

  const viaDefault = {
    viewModelInstance: null,
    viewModelByName: () => null,
    defaultViewModel: () => ({ defaultInstance: () => instance }),
    setViewModelInstance: () => {},
    bind: () => {},
  };
  assert.equal(resolveMeddyViewModel(viaDefault), instance);

  const broken = {
    viewModelInstance: null,
    viewModelByName: () => { throw new Error('boom'); },
  };
  assert.equal(resolveMeddyViewModel(broken), null);
  assert.equal(resolveMeddyViewModel({ viewModelInstance: null }), null);
});

/* ─── ناقل الأحداث ─── */

test('coachMascotAPI يرسل أحداث الحالة والسيناريو والإخفاء/الإظهار', () => {
  const events = [];
  globalThis.window = {
    dispatchEvent: (event) => { events.push(event); return true; },
  };
  try {
    assert.equal(coachMascotAPI.happy(), true);
    assert.equal(coachMascotAPI.celebrate(), true);
    assert.equal(coachMascotAPI.talking(), true);
    assert.equal(coachMascotAPI.setState('success'), true);
    assert.equal(events[0].type, MASCOT_EVENTS.STATE);
    assert.equal(events[0].detail.state, 'happy');
    assert.equal(events[1].detail.state, 'celebrate');
    assert.equal(events[2].detail.state, 'talking');
    assert.equal(events[3].detail.state, 'success');

    events.length = 0;
    const def = coachMascotAPI.play('medReminder');
    assert.equal(def.id, 'medReminder');
    assert.equal(events[0].type, MASCOT_EVENTS.SCENARIO);
    assert.deepEqual(events[0].detail, def);

    events.length = 0;
    assert.equal(coachMascotAPI.play('missing'), null);
    assert.equal(events.length, 0);

    const symptom = coachMascotAPI.symptom('headache');
    assert.equal(symptom.id, 'headache');
    assert.equal(events[0].type, MASCOT_EVENTS.SCENARIO);

    events.length = 0;
    assert.equal(coachMascotAPI.symptom('missing'), null);
    assert.equal(events.length, 0);

    assert.equal(coachMascotAPI.hide(), true);
    assert.equal(coachMascotAPI.show(), true);
    assert.equal(events[0].type, MASCOT_EVENTS.HIDE);
    assert.equal(events[1].type, MASCOT_EVENTS.SHOW);
  } finally {
    delete globalThis.window;
  }
  assert.equal(coachMascotAPI.happy(), false, 'بلا window لا ينكسر الناقل');
});

/* ─── قرار التحميل والتقليل ─── */

test('shouldLoadRive يحترم المفتاح وتقليل الحركة والشبكة والاتصال', () => {
  assert.equal(shouldLoadRive(), true);
  assert.equal(shouldLoadRive({ enabled: false }), false);
  assert.equal(shouldLoadRive({ reducedMotion: true }), false);
  assert.equal(shouldLoadRive({ online: false }), false);
  assert.equal(shouldLoadRive({ connection: { saveData: true } }), false);
  assert.equal(shouldLoadRive({ connection: { effectiveType: 'slow-2g' } }), false);
  assert.equal(shouldLoadRive({ connection: { effectiveType: '2g' } }), false);
  assert.equal(shouldLoadRive({ connection: { effectiveType: '3g' } }), true);
  assert.equal(shouldLoadRive({ connection: { effectiveType: '4g' } }), true);
  assert.equal(shouldLoadRive({ connection: null }), true);

  assert.equal(isSlowConnection(null), false);
  assert.equal(isSlowConnection({ effectiveType: '4g' }), false);
  assert.equal(isSlowConnection({ effectiveType: '2g' }), true);
  assert.equal(isSlowConnection({ saveData: true }), true);

  assert.equal(getNavigatorConnection({ connection: { effectiveType: '4g' } }).effectiveType, '4g');
  assert.equal(getNavigatorConnection({ mozConnection: { effectiveType: '3g' } }).effectiveType, '3g');
  assert.equal(getNavigatorConnection({ webkitConnection: { effectiveType: '2g' } }).effectiveType, '2g');
  assert.equal(getNavigatorConnection({}), null);
  assert.equal(getNavigatorConnection(null), null);

  assert.equal(shouldUseIntersectionObserver({ IntersectionObserver: function IO() {} }), true);
  assert.equal(shouldUseIntersectionObserver({}), false);
  assert.equal(shouldUseIntersectionObserver(null), false);

  assert.equal(isDocumentHidden({ hidden: true }), true);
  assert.equal(isDocumentHidden({ visibilityState: 'hidden' }), true);
  assert.equal(isDocumentHidden({ hidden: false, visibilityState: 'visible' }), false);
  assert.equal(isDocumentHidden(null), false);
});

/* ─── ضبط WASM المستضاف ─── */

test('configureRiveRuntime يضبط WASM المحلي ويعطّل fallback وthreads مرة واحدة', () => {
  resetRiveRuntimeConfig();
  const calls = [];
  const loader = {
    setWasmUrl: (url) => calls.push(['url', url]),
    setWasmFallbackUrl: (url) => calls.push(['fallback', url]),
    setWasmThreadsUrl: (url) => calls.push(['threads', url]),
  };
  assert.equal(configureRiveRuntime(loader), true);
  assert.deepEqual(calls, [
    ['url', RIVE_WASM_URL],
    ['fallback', null],
    ['threads', null],
  ]);
  assert.equal(configureRiveRuntime(loader), false);
  assert.equal(calls.length, 3);
  assert.equal(configureRiveRuntime(null), false);

  resetRiveRuntimeConfig();
  const partial = [];
  const partialLoader = {
    setWasmUrl: (url) => partial.push(url),
    setWasmFallbackUrl: (url) => partial.push(url),
  };
  assert.equal(configureRiveRuntime(partialLoader, '/custom.wasm'), true);
  assert.deepEqual(partial, ['/custom.wasm', null]);
  resetRiveRuntimeConfig();
});

/* ─── إزالة الماسكوت القديم والتفضيلات ─── */

test('لا صور WebP ولا مكوّنات للماسكوت القديم في التطبيق', () => {
  assert.equal(existsSync(join(root, 'public/assets')), false, 'public/assets القديم ما زال موجوداً');
  assert.equal(existsSync(join(root, 'src/components/CoachMascotPro.jsx')), false);
  assert.equal(existsSync(join(root, 'src/components/RiveMascotPro.jsx')), false);
  assert.equal(existsSync(join(root, 'src/lib/rive/meddyPoster.js')), false);
  const legacyRefs = SRC_FILES.filter((f) => /CoachMascotPro|RiveMascotPro|meddyPoster|neutral\.webp|happy\.webp|curious\.webp|thinking\.webp|sad\.webp|welcome\.webp/.test(f.text));
  assert.deepEqual(legacyRefs.map((f) => f.rel), [], 'بقيت إشارات للماسكوت القديم في src');
});

test('تفضيل إظهار الماسكوت محفوظ محلياً ويتحمّل التخزين المعطّل', () => {
  const store = new Map();
  const scope = {
    localStorage: {
      getItem: (k) => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => store.set(k, String(v)),
    },
  };
  assert.equal(MASCOT_VISIBLE_KEY, 'meddy_mascot_visible_v1');
  assert.equal(readMascotVisible(scope), true);
  assert.equal(writeMascotVisible(false, scope), true);
  assert.equal(store.get(MASCOT_VISIBLE_KEY), '0');
  assert.equal(readMascotVisible(scope), false);
  writeMascotVisible(true, scope);
  assert.equal(readMascotVisible(scope), true);
  store.set(MASCOT_VISIBLE_KEY, 'weird');
  assert.equal(readMascotVisible(scope), true);

  const throwing = {
    localStorage: {
      getItem: () => { throw new Error('denied'); },
      setItem: () => { throw new Error('denied'); },
    },
  };
  assert.equal(readMascotVisible(throwing), true);
  assert.equal(writeMascotVisible(false, throwing), false);
  assert.equal(readMascotVisible({}), true);
  assert.equal(writeMascotVisible(true, {}), false);
});

test('getRiveMascotSrc يشير إلى meddy.riv المرفق ومفتاح Rive مفعّل افتراضياً', () => {
  const src = getRiveMascotSrc();
  assert.match(src, /meddy\.riv$/);
  assert.ok(existsSync(join(root, 'src/assets/rive/meddy.riv')));
  assert.equal(isRiveEnabled(), true);
});

/* ─── ربط المكوّنات وحواجز الأداء والوصولية ─── */

const SRC_FILES = walkSources(join(root, 'src')).map((full) => ({
  rel: full.slice(root.length + 1).replace(/\\/g, '/'),
  text: readFileSync(full, 'utf8'),
}));

test('FloatingCoachPro يُركَّب مرة واحدة، ويحمل RiveStage كسولاً فقط', () => {
  const layout = read('src/features/app/AppLayout.jsx');
  assert.equal((layout.match(/<FloatingCoachPro\b/g) || []).length, 1, 'ماسكوت واحد فقط في الشجرة');

  const shell = read('src/components/FloatingCoachPro.jsx');
  assert.equal(shell.includes("import RiveStage"), false, 'RiveStage لا يُستورد ثابتاً في غلاف الماسكوت');
  assert.equal(shell.includes('@rive-app'), false, 'runtime Rive لا يدخل حزمة FloatingCoachPro');
  assert.equal(/export\s+const\s+coachMascotAPI/.test(shell), false, 'coachMascotAPI له مصدر واحد');
  assert.match(shell, /export \{ coachMascotAPI, MASCOT_STATES \}/);
  assert.match(shell, /const riveActive = riveAllowed && !reducedMotion && !riveFailed;/);
  assert.match(shell, /shouldLoadRive\(/);
  assert.match(shell, /runWhenIdle\(/);
  assert.match(shell, /useMotionReduced\(\)/);
  assert.match(shell, /readMascotVisible/);
  assert.match(shell, /writeMascotVisible/);
  assert.match(shell, /MASCOT_EVENTS\.SCENARIO/);
  assert.match(shell, /isValidMeddyPose/);
  assert.match(shell, /if \(!riveActive\) return null;/);
  assert.equal(shell.includes('<img'), false, 'غلاف الماسكوت لا يعرض صوراً قديمة');
  assert.equal(shell.includes('.webp'), false);

  const character = read('src/components/MeddyCharacter.jsx');
  assert.match(character, /const RiveStage = lazyWithRetry\(\(\) => import\('\.\/RiveStage'\)\)/);
  assert.equal(character.includes("from './RiveStage'"), false);
  assert.equal(character.includes('@rive-app'), false);
  assert.match(character, /role="button"/);
  assert.match(character, /aria-label=\{label\}/);
  assert.match(character, /tabIndex=\{hidden \? -1 : 0\}/);
  assert.match(character, /aria-hidden=\{hidden \|\| undefined\}/);
  assert.match(character, /componentDidCatch/);
  assert.match(character, /onKeyDown=\{handleKeyDown\}/);
  assert.match(character, /pointerEvents: interactive && !hidden \? 'auto' : 'none'/);
  assert.match(character, /if \(!riveActive \|\| !src\) return null;/);
  assert.equal(character.includes('<img'), false, 'لا صور احتياطية قديمة داخل الشخصية');
  assert.equal(character.includes('.webp'), false);
  assert.equal(character.includes('meddyPoster'), false);

  // RiveStage هو الموضع الوحيد الذي يستورد runtime Rive ويستدعي useRive.
  const runtimeUsers = SRC_FILES.filter((f) => /(?:from\s+|import\()\s*'@rive-app/.test(f.text));
  assert.deepEqual(runtimeUsers.map((f) => f.rel), ['src/components/RiveStage.jsx']);
  const useRiveUsers = SRC_FILES.filter((f) => /\buseRive\(/.test(f.text));
  assert.deepEqual(useRiveUsers.map((f) => f.rel), ['src/components/RiveStage.jsx']);
  assert.equal(existsSync(join(root, 'src/components/RiveMascotPro.jsx')), false);
  assert.equal(SRC_FILES.some((f) => f.text.includes('RiveMascotPro')), false);
  assert.equal(SRC_FILES.some((f) => /jsdelivr|unpkg/.test(f.text)), false, 'لا روابط CDN في src');
});

test('RiveStage يضبط العقد الصحيح ويطبّق View Model ويوقف الرسم عند الإخفاء', () => {
  const stage = read('src/components/RiveStage.jsx');
  assert.match(stage, /configureRiveRuntime\(RuntimeLoader\)/);
  assert.match(stage, /artboard: MEDDY_ARTBOARD/);
  assert.match(stage, /stateMachine: MEDDY_STATE_MACHINE/);
  assert.match(stage, /autoBind: true/);
  assert.match(stage, /enableRiveAssetCDN: false/);
  assert.match(stage, /resolveMeddyViewModel\(rive\)/);
  assert.match(stage, /applyMeddyPose\(vmRef\.current/);
  assert.match(stage, /triggerMeddyPoke\(vmRef\.current\)/);
  assert.match(stage, /shouldUseIntersectionObserver\(\)/);
  assert.match(stage, /document\.addEventListener\('visibilitychange'/);
  assert.match(stage, /rive\.startRendering\?\.\(\)/);
  assert.match(stage, /rive\.stopRendering\?\.\(\)/);
  assert.match(stage, /onLoadError: \(\) => callbacksRef\.current\.onError\?\.\(\)/);
  assert.match(stage, /LOAD_TIMEOUT_MS/);
  assert.match(stage, /pointerEvents: 'none'/);
  assert.match(stage, /aria-hidden="true"/);
});

test('كل مستهلكي الماسكوت يستوردون coachMascotAPI من الوحدة النقية', () => {
  const consumers = [
    'src/features/chat/useChatCoach.js',
    'src/features/learn/useSessionPlayer.js',
    'src/features/learn/ActivityPlayer.jsx',
    'src/features/exam/useExam.js',
  ];
  for (const rel of consumers) {
    const src = read(rel);
    assert.match(src, /import \{ coachMascotAPI \} from '\.\.\/\.\.\/lib\/mascotApi';/, rel);
    assert.equal(src.includes("from '../../components/FloatingCoachPro'"), false, rel);
  }
  assert.equal(
    SRC_FILES.some((f) => /coachMascotAPI\s*\}\s*from\s*'[^']*FloatingCoachPro'/.test(f.text)),
    false,
  );
});

test('أنماط الماسكوت تحترم الجوال وشريط التنقل السفلي وحزمة Rive الكسولة', () => {
  const css = read('src/index.css');
  assert.match(css, /\.meddy-mascot-dock\s*\{[\s\S]*?position:\s*fixed/);
  assert.match(css, /\.meddy-mascot-dock\s*\{[\s\S]*?bottom:\s*calc\(112px \+ env\(safe-area-inset-bottom, 0px\)\)/);
  assert.match(css, /@media \(min-width: 768px\)\s*\{\s*\.meddy-mascot-dock\s*\{[\s\S]*?bottom:\s*24px/);
  assert.match(css, /\.meddy-mascot-float\s*\{[\s\S]*?animation:\s*meddyMascotFloat/);
  assert.match(css, /@keyframes meddyMascotFloat/);
  assert.match(css, /\.meddy-mascot-toggle\s*\{/);
  assert.match(css, /\.meddy-mascot-toggle\s*\{[\s\S]*?border-radius:\s*9999px/);

  const budget = read('scripts/check-bundle-size.mjs');
  assert.match(budget, /'RiveStage'/);
  assert.equal(budget.includes('RiveMascotPro'), false);
});
