import { useCallback, useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/streak';
import { createConversation, listConversations, loadMessages, saveMessage } from '../../lib/chatStorage';
import { toast, confirmDialog } from '../../lib/toast';
import { coachMascotAPI } from '../../components/FloatingCoachPro';
import { consumeAskCoach } from '../../lib/askCoach';
import { friendlyError, friendlyAction } from '../../lib/friendlyError';

const GREETING = 'مرحباً بك. أنا مساعدك الطبي الذكي. كيف يمكنني مساعدتك اليوم؟';
const NEW_CHAT_GREETING = 'محادثة جديدة. كيف يمكنني مساعدتك؟';

/**
 * useChatCoach — منطق الدردشة وحده: الرسائل والمحادثات والطلب وإعادة المحاولة.
 * الواجهة تستقبل الحالة والأفعال فقط، ما يسهّل تقسيم العرض واختبار المنطق.
 */
export default function useChatCoach({ session, addToast }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [lastStatus, setLastStatus] = useState('idle');
  const [chatError, setChatError] = useState(null);
  const [pending, setPending] = useState(null);
  const [depth, setDepth] = useState('simple');
  const [askContext, setAskContext] = useState(null);
  const userId = session?.user?.id;

  const refreshConversations = useCallback(async () => {
    try {
      const list = await listConversations(userId);
      setConversations(list);
    } catch {
      // قائمة المحادثات مساندة؛ لا نزعج الطالب برسالة خطأ عند تعذّر تحديثها.
    }
  }, [userId]);

  useEffect(() => {
    if (userId) refreshConversations();
  }, [userId, refreshConversations]);

  // نيّة «اسأل المدرّب عن هذا السؤال»: نعبّئ الحقل ونترك الإرسال للطالب.
  useEffect(() => {
    const ask = consumeAskCoach();
    if (!ask) return;
    setInput(ask.prompt);
    setAskContext({ context: ask.context, subject: ask.subject });
    setIsUserTyping(true);
  }, []);

  // ربط حالة الدردشة بمزامن الماسوك (Rive / fallback)
  useEffect(() => {
    if (lastStatus === 'thinking') coachMascotAPI.thinking();
    else if (lastStatus === 'success') coachMascotAPI.success();
    else if (lastStatus === 'error') coachMascotAPI.error();
    else if (lastStatus === 'idle') coachMascotAPI.idle();
  }, [lastStatus]);

  useEffect(() => {
    setMessages((prev) => (prev.length === 0 ? [{ role: 'assistant', content: GREETING }] : prev));
  }, []);

  const handleNewChat = useCallback(() => {
    setConversationId(null);
    setMessages([{ role: 'assistant', content: NEW_CHAT_GREETING }]);
    setLastStatus('idle');
    setChatError(null);
    setAskContext(null);
    setInput('');
    setIsUserTyping(false);
  }, []);

  const handleSelectConversation = async (id) => {
    if (id === conversationId) return false;
    try {
      setLoading(true);
      setLastStatus('loading');
      setChatError(null);
      const msgs = await loadMessages(id);
      setConversationId(id);
      setMessages(msgs.length > 0 ? msgs.map((m) => ({ role: m.role, content: m.content })) : []);
      setLastStatus('idle');
      return true;
    } catch (err) {
      setLastStatus('error');
      setChatError(friendlyError(err));
      addToast?.('error', friendlyAction('تحميل المحادثة', err));
      return false;
    } finally {
      setLoading(false);
    }
  };

  const updateLastAssistant = useCallback((content) => {
    setMessages((prev) => {
      const copy = [...prev];
      const lastIdx = copy.length - 1;
      if (copy[lastIdx]?.role === 'assistant') copy[lastIdx] = { ...copy[lastIdx], content };
      return copy;
    });
  }, []);

  /** الطلب نفسه فقط: يُستدعى للإرسال الأول ولإعادة المحاولة بلا تكرار حفظ الرسالة. */
  const requestAnswer = async (text, convId) => {
    setLoading(true);
    setLastStatus('thinking');
    coachMascotAPI.talking();
    setChatError(null);

    try {
      const { data: { session: freshSession } } = await supabase.auth.getSession();
      if (!freshSession?.access_token) throw new Error('سجّل الدخول أولاً لإرسال الرسائل');

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 45000);

      let res;
      try {
        res = await fetch('/api/langgraph', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ query: text, accessToken: freshSession.access_token, depth }),
          signal: controller.signal,
        });
      } catch (fetchErr) {
        if (fetchErr.name === 'AbortError') {
          throw new Error('استغرقت الاستجابة وقتاً طويلاً. حاول مرة أخرى.');
        }
        throw fetchErr;
      } finally {
        clearTimeout(timeoutId);
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `فشل الاتصال (${res.status})`);
      }
      const data = await res.json();
      if (!data.success) throw new Error(data.error || 'حدث خطأ');

      setLastStatus('success');
      coachMascotAPI.success();
      setTimeout(() => setLastStatus('idle'), 2000);
      updateLastAssistant(data.finalAnswer);
      setPending(null);
      await saveMessage(convId, 'assistant', data.finalAnswer);
    } catch (err) {
      const friendly = friendlyError(err);
      setLastStatus('error');
      coachMascotAPI.error();
      setTimeout(() => setLastStatus('idle'), 3000);
      setChatError(friendly);
      setPending(text);
      // لا نكتب التفاصيل التقنية داخل المحادثة، ولا نترك فقاعة مساعد فارغة.
      setMessages((prev) => (
        prev.length && prev[prev.length - 1].role === 'assistant' && !prev[prev.length - 1].content
          ? prev.slice(0, -1)
          : prev
      ));
      addToast?.('error', `${friendly.title} — ${friendly.message}`);
    } finally {
      setLoading(false);
    }
  };

  const sendMessage = async () => {
    const text = input.trim();
    if (!text || loading) return;

    setInput('');
    setIsUserTyping(false);
    setAskContext(null);

    let currentConvId = conversationId;
    if (!currentConvId) {
      try {
        const title = text.slice(0, 40) + (text.length > 40 ? '...' : '');
        const newConv = await createConversation(userId, title);
        currentConvId = newConv.id;
        setConversationId(currentConvId);
        refreshConversations();
      } catch (err) {
        addToast?.('error', friendlyAction('إنشاء المحادثة', err));
        return;
      }
    }

    setMessages((prev) => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '' }]);

    try {
      await saveMessage(currentConvId, 'user', text);
      await logActivity(userId, 'chat');
    } catch {
      // الحفظ الخلفي لا يمنع الرد؛ نتابع حتى لا يخسر الطالب سؤاله.
    }

    await requestAnswer(text, currentConvId);
  };

  /** إعادة المحاولة تعيد الطلب الأخير فقط؛ الرسالة محفوظة مرة واحدة. */
  const retryLast = () => {
    if (!pending || loading) return;
    setChatError(null);
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);
    requestAnswer(pending, conversationId);
  };

  const handleDeleteConversation = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المحادثة؟'))) return false;
    try {
      const { error } = await supabase.from('conversations').delete().eq('id', id);
      if (error) throw error;
      refreshConversations();
      if (conversationId === id) handleNewChat();
      toast.success('تم حذف المحادثة');
      return true;
    } catch (err) {
      toast.error(friendlyAction('حذف المحادثة', err));
      return false;
    }
  };

  const clearAskContext = () => {
    setAskContext(null);
    setInput('');
    setIsUserTyping(false);
  };

  return {
    messages,
    input,
    setInput,
    loading,
    isUserTyping,
    setIsUserTyping,
    conversationId,
    conversations,
    lastStatus,
    chatError,
    pending,
    depth,
    setDepth,
    askContext,
    clearAskContext,
    isInitialLoading: loading && messages.length <= 1,
    handleNewChat,
    handleSelectConversation,
    sendMessage,
    retryLast,
    handleDeleteConversation,
  };
}
