// مساعد اختبارات: محاكاة رد Supabase Auth على /auth/v1/user.
// التوكنات في الاختبارات شكلية؛ الخادم يتحقق منها عبر هذا المسار.

export const AUTH_TEST_ENV = {
  VITE_SUPABASE_URL: 'https://auth-test.supabase.co',
  VITE_SUPABASE_ANON_KEY: 'anon-test-key',
};

export function isAuthRequest(url) {
  return String(url).includes('/auth/v1/user');
}

export function authUserResponse(userId = 'user-1') {
  return new Response(JSON.stringify({ id: userId, email: `${userId}@example.test` }), {
    status: 200,
    headers: { 'Content-Type': 'application/json' },
  });
}

export function authErrorResponse(status = 401) {
  return new Response(JSON.stringify({ msg: 'invalid JWT' }), {
    status,
    headers: { 'Content-Type': 'application/json' },
  });
}
