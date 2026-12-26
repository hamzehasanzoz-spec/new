import { useEffect, useRef, useState } from 'react';
import { loadSupabase, hasStoredSession, hasRecoveryLink } from '../../lib/supabaseLazy';
import { authErrorMessage } from '../../lib/authErrors';
import { looksLikeEmail } from '../../lib/passwords';
import { toast } from '../../lib/toast';
import { track } from '../../lib/analytics';
import { siteUrl } from '../../lib/platform';

/**
 * useAppAuth — مصدر واحد للجلسة والملف الشخصي ودورة المصادقة.
 * يؤجّل تحميل SDK حتى نحتاجه فعلاً (جلسة محفوظة، استعادة، أو محاولة دخول).
 */
export default function useAppAuth({ onSignedOut } = {}) {
  const onSignedOutRef = useRef(onSignedOut);
  onSignedOutRef.current = onSignedOut;

  const [session, setSession] = useState(null);
  const [profile, setProfile] = useState(null);
  // الزائر بلا جلسة محفوظة يرى الواجهة فوراً بدل شاشة دوران لحظية.
  const [loading, setLoading] = useState(() => hasStoredSession() || hasRecoveryLink());
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [recovery, setRecovery] = useState(false);
  const [isSignUp, setIsSignUp] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const authClientRef = useRef(null);
  const authSubRef = useRef(null);

  const fetchProfile = async (userId) => {
    try {
      const client = await loadSupabase();
      const { data } = await client
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle();
      setProfile(data || null);
    } catch (err) {
      console.error('Error fetching profile:', err);
    } finally {
      setLoading(false);
    }
  };

  const applySession = (nextSession, event = '') => {
    setSession(nextSession);
    if (nextSession) {
      fetchProfile(nextSession.user.id);
      return;
    }
    setProfile(null);
    setLoading(false);
    // لا نعود لشاشة الترحيب إلا عند خروج صريح، كي لا تومض أثناء الدخول.
    if (event === 'SIGNED_OUT') onSignedOutRef.current?.();
  };

  const ensureAuthClient = async () => {
    if (!authClientRef.current) authClientRef.current = await loadSupabase();
    const client = authClientRef.current;
    if (!authSubRef.current) {
      const { data } = client.auth.onAuthStateChange((event, nextSession) => {
        if (event === 'PASSWORD_RECOVERY') setRecovery(true);
        applySession(nextSession, event);
      });
      authSubRef.current = data.subscription;
    }
    return client;
  };

  useEffect(() => {
    let alive = true;
    const recoveryLink = hasRecoveryLink();
    if (recoveryLink) setRecovery(true);

    if (!recoveryLink && !hasStoredSession()) {
      // زائر جديد: لا جلسة محفوظة ولا رابط استعادة → لا ننزّل SDK المصادقة.
      setLoading(false);
      return undefined;
    }

    ensureAuthClient()
      .then(async (client) => {
        const { data } = await client.auth.getSession();
        if (!alive) return;
        applySession(data?.session || null);
      })
      .catch(() => { if (alive) setLoading(false); });

    return () => {
      alive = false;
      authSubRef.current?.unsubscribe();
      authSubRef.current = null;
    };
    // يُشغَّل مرة واحدة عند الإقلاع؛ الدوال أعلاه تقرأ أحدث حالة عبر المراجع.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleAuth = async (e) => {
    e.preventDefault();
    if (authLoading) return;
    setAuthLoading(true);
    setAuthError('');
    try {
      const client = await ensureAuthClient();
      if (isSignUp) {
        const { data, error } = await client.auth.signUp({ email, password });
        if (error) throw error;
        track('auth_signup', { confirmed_now: !!data?.session });
        if (data?.session) {
          toast.success('تم إنشاء الحساب وتسجيل الدخول.');
        } else {
          toast.success('تم إنشاء الحساب. تحقق من بريدك الإلكتروني لتأكيده ثم سجّل الدخول.');
          setIsSignUp(false);
        }
      } else {
        const { error } = await client.auth.signInWithPassword({ email, password });
        if (error) throw error;
        track('auth_login', {});
      }
    } catch (err) {
      setAuthError(authErrorMessage(err));
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (resetLoading) return;
    if (!looksLikeEmail(email)) {
      setAuthError('أدخل بريدك الإلكتروني أولاً.');
      return;
    }
    setResetLoading(true);
    setAuthError('');
    try {
      const client = await loadSupabase();
      const { error } = await client.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: siteUrl('/'),
      });
      if (error) throw error;
      track('password_reset_request', {});
      toast.success('أرسلنا رابط الاستعادة إلى بريدك.');
    } catch (err) {
      setAuthError(authErrorMessage(err));
    } finally {
      setResetLoading(false);
    }
  };

  const handleSignOut = async () => {
    try {
      const client = authClientRef.current || await loadSupabase();
      await client.auth.signOut();
      track('auth_signout', {});
    } catch {}
  };

  const finishRecovery = () => {
    setRecovery(false);
    // أزل رمز الاستعادة من العنوان كي لا يعيد التحديث فتح الشاشة.
    try {
      if (/type=recovery/.test(window.location.hash + window.location.search)) {
        window.history.replaceState(null, '', window.location.pathname);
      }
    } catch {}
  };

  return {
    session,
    profile,
    loading,
    email,
    setEmail,
    password,
    setPassword,
    resetLoading,
    recovery,
    isSignUp,
    setIsSignUp,
    authLoading,
    authError,
    setAuthError,
    fetchProfile,
    handleAuth,
    handleForgotPassword,
    handleSignOut,
    finishRecovery,
  };
}
