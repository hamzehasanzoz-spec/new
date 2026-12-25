import { test } from 'node:test';
import assert from 'node:assert/strict';

/* ── بيئة localStorage وهمية ──────────────────────────────────────────────── */
const mem = new Map();
globalThis.localStorage = {
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
  setItem: (k, v) => mem.set(k, String(v)),
  removeItem: (k) => mem.delete(k),
  clear: () => mem.clear(),
};

const {
  isPushSupported, pushSupport, isPushConfigured, isPushDeliveryEnabled,
  urlBase64ToUint8Array, subscriptionToRow, saveSubscription, removeSubscription,
  enableDailyPush, disableDailyPush, markReminderDay, remindedToday,
  PUSH_TABLE, LAST_REMINDER_KEY,
} = await import('../src/lib/push.js');

const VAPID = 'B'.repeat(87);

/* ── أشياء وهمية ──────────────────────────────────────────────────────────── */
function fakeSubscription(onUnsubscribe) {
  return {
    endpoint: 'https://push.example.com/abc',
    toJSON: () => ({
      endpoint: 'https://push.example.com/abc',
      expirationTime: null,
      keys: { p256dh: 'p256dh-value', auth: 'auth-value' },
    }),
    unsubscribe: async () => { onUnsubscribe?.(); return true; },
  };
}

function fakeClient({ failUpsert = false, failDelete = false } = {}) {
  const calls = { upserts: [], deletes: [] };
  const builder = {
    upsert(row, options) {
      if (failUpsert) return Promise.resolve({ error: new Error('nope') });
      calls.upserts.push({ row, options });
      return Promise.resolve({ error: null });
    },
    delete() { return this; },
    eq(column, value) {
      calls.deletes.push({ column, value });
      return failDelete ? Promise.resolve({ error: new Error('nope') }) : Promise.resolve({ error: null });
    },
  };
  return { calls, from(table) { calls.table = table; return builder; } };
}

function fakeScope({ permission = 'default', granted = 'granted', sub = null, failSubscribe = false } = {}) {
  const state = { permission, sub };
  const registration = {
    pushManager: {
      getSubscription: async () => state.sub,
      subscribe: async () => {
        if (failSubscribe) throw new Error('no');
        state.sub = fakeSubscription(() => { state.sub = null; });
        return state.sub;
      },
    },
  };
  return {
    state,
    window: { PushManager: function PushManager() {} },
    navigator: {
      serviceWorker: {
        ready: Promise.resolve(registration),
        getRegistration: async () => registration,
      },
    },
    Notification: {
      get permission() { return state.permission; },
      requestPermission: async () => {
        state.permission = granted;
        return granted;
      },
    },
  };
}

/* ── الاختبارات ───────────────────────────────────────────────────────────── */
test('isPushSupported يتطلب العناصر الثلاثة كلها', () => {
  assert.equal(isPushSupported(fakeScope()), true);
  assert.equal(isPushSupported({ navigator: {}, window: {} }), false);
  assert.equal(isPushSupported({}), false);
  const partial = fakeScope();
  delete partial.window.PushManager;
  assert.equal(isPushSupported(partial), false);
  assert.equal(pushSupport(fakeScope()).notification, true);
});

test('isPushConfigured يقيس طول المفتاح العام و isPushDeliveryEnabled يفحص التفعيل الصريح', () => {
  assert.equal(isPushConfigured(VAPID), true);
  assert.equal(isPushConfigured('short'), false);
  assert.equal(isPushConfigured(''), false);
  // في اختبارات Node (بلا Vite) التسليم معطّل افتراضياً
  assert.equal(isPushDeliveryEnabled(), false);
  assert.equal(isPushDeliveryEnabled(true), true);
  assert.equal(isPushDeliveryEnabled('true'), false);
});

test('urlBase64ToUint8Array يفكّ الترميز بحشو أو بدونه', () => {
  const plain = urlBase64ToUint8Array('AQIDBA'); // 01 02 03 04
  assert.deepEqual(Array.from(plain), [1, 2, 3, 4]);

  const urlSafe = urlBase64ToUint8Array('-_8');
  assert.deepEqual(Array.from(urlSafe), [251, 255]);

  assert.equal(urlBase64ToUint8Array(VAPID).length, 65);
});

test('subscriptionToRow يبني صفاً صالحاً ويقصّ الساعة', () => {
  const row = subscriptionToRow(fakeSubscription(), {
    userId: 'u1', hour: 31, timezone: 'Asia/Damascus', now: 1700000000000,
  });
  assert.equal(row.user_id, 'u1');
  assert.equal(row.endpoint, 'https://push.example.com/abc');
  assert.equal(row.p256dh, 'p256dh-value');
  assert.equal(row.auth, 'auth-value');
  assert.equal(row.reminder_hour, 23);
  assert.equal(row.timezone, 'Asia/Damascus');
  assert.equal(row.updated_at, new Date(1700000000000).toISOString());

  assert.equal(subscriptionToRow(null, { userId: 'u1' }), null);
  assert.equal(subscriptionToRow(fakeSubscription(), {}), null);
  assert.equal(subscriptionToRow({ endpoint: 'e', keys: {} }, { userId: 'u1' }), null);
});

test('saveSubscription و removeSubscription يتحمّلان الفشل', async () => {
  const client = fakeClient();
  assert.equal(await saveSubscription('u1', fakeSubscription(), { client, hour: 8 }), true);
  assert.equal(client.calls.table, PUSH_TABLE);
  assert.equal(client.calls.upserts[0].options.onConflict, 'endpoint');
  assert.equal(client.calls.upserts[0].row.reminder_hour, 8);

  assert.equal(await saveSubscription('u1', fakeSubscription(), { client: fakeClient({ failUpsert: true }) }), false);
  assert.equal(await saveSubscription('', fakeSubscription(), { client }), false);

  assert.equal(await removeSubscription('https://push.example.com/abc', { client }), true);
  assert.equal(client.calls.deletes[0].column, 'endpoint');
  assert.equal(await removeSubscription('', { client }), false);
  assert.equal(await removeSubscription('e', { client: fakeClient({ failDelete: true }) }), false);
});

test('enableDailyPush: المسار الكامل من الإذن إلى الحفظ', async () => {
  const scope = fakeScope();
  const client = fakeClient();
  const outcome = await enableDailyPush('u1', {
    scope, client, vapidKey: VAPID, hour: 20, deliveryEnabled: true,
  });
  assert.equal(outcome, 'enabled');
  assert.equal(scope.state.permission, 'granted');
  assert.equal(client.calls.upserts.length, 1);
  assert.equal(client.calls.upserts[0].row.user_id, 'u1');
});

test('enableDailyPush لا يشترك حين يكون التسليم معطّلاً حتى لو المفتاح موجود', async () => {
  const scope = fakeScope();
  const client = fakeClient();
  const outcome = await enableDailyPush('u1', { scope, client, vapidKey: VAPID, hour: 20 });
  assert.equal(outcome, 'unconfigured');
  assert.equal(client.calls.upserts.length, 0);
  assert.equal(scope.state.permission, 'default', 'لا يطلب الإذن أصلاً');
});

test('enableDailyPush يعيد الأسباب بوضوح', async () => {
  assert.equal(await enableDailyPush('', { scope: fakeScope(), vapidKey: VAPID }), 'error');
  assert.equal(await enableDailyPush('u1', { scope: {}, vapidKey: VAPID }), 'unsupported');
  assert.equal(
    await enableDailyPush('u1', {
      scope: fakeScope(), client: fakeClient(), vapidKey: 'short', deliveryEnabled: true,
    }),
    'unconfigured',
  );
  assert.equal(
    await enableDailyPush('u1', {
      scope: fakeScope({ granted: 'denied' }), client: fakeClient(), vapidKey: VAPID, deliveryEnabled: true,
    }),
    'denied',
  );
  // فشل الحفظ يلغي الاشتراك ولا يترك حالة كاذبة
  const failing = fakeScope();
  const outcome = await enableDailyPush('u1', {
    scope: failing, client: fakeClient({ failUpsert: true }), vapidKey: VAPID, deliveryEnabled: true,
  });
  assert.equal(outcome, 'error');
  const broken = fakeScope({ failSubscribe: true });
  assert.equal(
    await enableDailyPush('u1', {
      scope: broken, client: fakeClient(), vapidKey: VAPID, deliveryEnabled: true,
    }),
    'error',
  );
});

test('disableDailyPush يلغي الاشتراك ويحذفه من السحابة', async () => {
  const scope = fakeScope({ permission: 'granted', sub: null });
  scope.state.sub = fakeSubscription(() => { scope.state.sub = null; });
  const client = fakeClient();
  assert.equal(await disableDailyPush({ scope, client }), true);
  assert.equal(client.calls.deletes.length, 1);
  assert.equal(scope.state.sub, null);

  const empty = fakeScope({ permission: 'granted', sub: null });
  assert.equal(await disableDailyPush({ scope: empty, client }), true);
  const noSupport = fakeScope();
  delete noSupport.window.PushManager;
  assert.equal(await disableDailyPush({ scope: noSupport }), true);
});

test('علامة آخر تذكير تمنع التكرار داخل اليوم', () => {
  mem.clear();
  assert.equal(remindedToday(globalThis.localStorage, '2026-12-13'), false);
  assert.equal(markReminderDay(globalThis.localStorage, '2026-12-13'), true);
  assert.equal(remindedToday(globalThis.localStorage, '2026-12-13'), true);
  assert.equal(remindedToday(globalThis.localStorage, '2026-12-14'), false);
  assert.equal(globalThis.localStorage.getItem(LAST_REMINDER_KEY), '2026-12-13');
});

/* ── طرف الإرسال: حساب الساعة المحلية ─────────────────────────────────────── */
const { localHour, isDueNow } = await import('../server/pushTime.js');

test('localHour يحسب الساعة في المنطقة الزمنية ويتعامل مع منتصف الليل', () => {
  const at = new Date('2026-12-13T17:00:00Z');
  assert.equal(localHour('UTC', at), 17);
  assert.equal(localHour('Asia/Riyadh', at), 20);
  assert.equal(localHour('America/New_York', at), 12);
  assert.equal(localHour('bad/zone', at), 17);

  // منتصف الليل في الرياض = 21:00 UTC — بعض المتصفحات تكتب 24
  assert.equal(localHour('Asia/Riyadh', new Date('2026-12-12T21:00:00Z')), 0);
});

test('isDueNow يرسل فقط عند الساعة المطلوبة', () => {
  const at = new Date('2026-12-13T17:00:00Z'); // 20:00 في الرياض
  assert.equal(isDueNow({ reminder_hour: 20, timezone: 'Asia/Riyadh' }, at), true);
  assert.equal(isDueNow({ reminder_hour: 19, timezone: 'Asia/Riyadh' }, at), false);
  assert.equal(isDueNow({ reminder_hour: 17, timezone: 'UTC' }, at), true);
  assert.equal(isDueNow({ timezone: 'UTC' }, at), false);
  assert.equal(isDueNow(null, at), false);
});
