import { useCallback, useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { logActivity } from '../../lib/streak';
import { createConversation, listConversations, loadMessages, saveMessage, saveAnswerReport } from '../../lib/chatStorage';
import { toast, confirmDialog } from '../../lib/toast';
import { coachMascotAPI } from '../../lib/mascotApi';
import { consumeAskCoach } from '../../lib/askCoach';
import { friendlyError, friendlyAction } from '../../lib/friendlyError';
import { buildConversationHistory, buildStudentContext, consumeCoachStream } from '../../lib/coachStream';
import { apiUrl } from '../../lib/api';
import { buildFollowUps } from './followUps';

const GREETING = 'مرحباً بك. أنا مساعدك الطبي الذكي. كيف يمكنني مساعدتك اليوم؟';
const NEW_CHAT_GREETING = 'محادثة جديدة. كيف يمكنني مساعدتك؟';
const GREETING_TEXTS = [GREETING, NEW_CHAT_GREETING];
const STREAM_IDLE_TIMEOUT_MS = 45000;

/**
 * useChatCoach — منطق الدردشة وحده: الرسائل والمحادثات والطلب المتدفّق وإعادة المحاولة.
 * يرسل آخر الرسائل وسياق الطالب المختصر مع كل سؤال، ويستقبل الرد على شكل بثّ SSE
 * مع بيانات المصادر (من ملفاتك / إجابة عامة). الواجهة تستقبل الحالة والأفعال فقط.
 */
export default function useChatCoach({ session, profile, addToast }) {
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
  const [reportedIndexes, setReportedIndexes] = useState([]);
  const [reportIndex, setReportIndex] = useState(null);
  const userId = session?.user?.id;
  const profileRef = useRef(profile);
  const lastHistoryRef = useRef([]);

  useEffect(() => { profileRef.current = profile; }, [profile]);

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
    setMessages((prev) => (prev.length === 0 ? [{ role: 'assistant', content: GREETING, greeting: true }] : prev));
  }, []);

  const handleNewChat = useCallback(() => {
    setConversationId(null);
    setMessages([{ role: 'assistant', content: NEW_CHAT_GREETING, greeting: true }]);
    setLastStatus('idle');
    setChatError(null);
    setAskContext(null);
    setInput('');
    setIsUserTyping(false);
    setReportedIndexes([]);
    setReportIndex(null);
    lastHistoryRef.current = [];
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
      setReportedIndexes([]);
      setReportIndex(null);
      lastHistoryRef.current = [];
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

  const updateLastAssistant = useCallback((content, meta) => {
    setMessages((prev) => {
      const copy = [...prev];
      const lastIdx = copy.length - 1;
      if (copy[lastIdx]?.role === 'assistant') {
        copy[lastIdx] = {
          ...copy[lastIdx],
          content,
          ...(meta ? { mode: meta.mode, sources: meta.sources || [] } : {}),
        };
      }
      return copy;
    });
  }, []);

  /** الطلب نفسه فقط: يُستدعى للإرسال الأول ولإعادة المحاولة بلا تكرار حفظ الرسالة. */
  const requestAnswer = async (text, convId, history = []) => {
    setLoading(true);
    setLastStatus('thinking');
    coachMascotAPI.talking();
    setChatError(null);

    let assistantText = '';
    let timeoutId = null;
    const controller = new AbortController();
    const armTimeout = () => {
      if (timeoutId) clearTimeout(timeoutId);
      timeoutId = setTimeout(() => controller.abort(), STREAM_IDLE_TIMEOUT_MS);
    };

    try {
      armTimeout();
      const { data: { session: freshSession } } = await supabase.auth.getSession();
      if (!freshSession?.access_token) throw new Error('سجّل الدخول أولاً لإرسال الرسائل');

      let res;
      try {
        res = await fetch(apiUrl('/api/langgraph'), {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${freshSession.access_token}`,
          },
          body: JSON.stringify({
            query: text,
            depth,
            history,
            context: buildStudentContext(profileRef.current),
            stream: true,
          }),
          signal: controller.signal,
        });
      } catch (fetchErr) {
        if (fetchErr?.name === 'AbortError') {
          throw new Error('استغرقت الاستجابة وقتاً طويلاً. حاول مرة أخرى.');
        }
        throw fetchErr;
      }

      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `فشل الاتصال (${res.status})`);
      }

      const contentType = res.headers.get('content-type') || '';
      if (contentType.includes('text/event-stream')) {
        let streamedMeta = null;
        const result = await consumeCoachStream(res, {
          onMeta: (meta) => {
            streamedMeta = meta;
            updateLastAssistant(assistantText, meta);
          },
          onDelta: (_delta, full) => {
            armTimeout();
            assistantText = full;
            updateLastAssistant(full, streamedMeta || undefined);
          },
        });
        assistantText = result.text;
        updateLastAssistant(assistantText, result.meta);
      } else {
        const data = await res.json();
        if (!data.success) throw new Error(data.error || 'حدث خطأ');
        assistantText = data.finalAnswer;
        updateLastAssistant(assistantText, {
          mode: data.mode || 'general',
          sources: Array.isArray(data.sources) ? data.sources : [],
        });
      }

      setLastStatus('success');
      coachMascotAPI.success();
      setTimeout(() => setLastStatus('idle'), 2000);
      setPending(null);
      await saveMessage(convId, 'assistant', assistantText);
    } catch (err) {
      const friendly = err?.name === 'AbortError'
        ? friendlyError('استغرقت الاستجابة وقتاً طويلاً. حاول مرة أخرى.')
        : friendlyError(err);
      setLastStatus('error');
      coachMascotAPI.error();
      setTimeout(() => setLastStatus('idle'), 3000);
      setChatError(friendly);
      setPending(text);
      // نحفظ ما وصل من نص قبل الانقطاع كي لا يخسر الطالب إجابة جزئية.
      if (assistantText.trim() && convId) {
        saveMessage(convId, 'assistant', assistantText).catch(() => {});
      }
      // لا نكتب التفاصيل التقنية داخل المحادثة، ولا نترك فقاعة مساعد فارغة.
      setMessages((prev) => (
        prev.length && prev[prev.length - 1].role === 'assistant' && !prev[prev.length - 1].content
          ? prev.slice(0, -1)
          : prev
      ));
      addToast?.('error', `${friendly.title} — ${friendly.message}`);
    } finally {
      if (timeoutId) clearTimeout(timeoutId);
      setLoading(false);
    }
  };

  const sendText = async (raw) => {
    const text = (raw || '').trim();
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

    const history = buildConversationHistory(messages, { skip: GREETING_TEXTS });
    lastHistoryRef.current = history;
    setMessages((prev) => [...prev, { role: 'user', content: text }, { role: 'assistant', content: '' }]);

    try {
      await saveMessage(currentConvId, 'user', text);
      await logActivity(userId, 'chat');
    } catch {
      // الحفظ الخلفي لا يمنع الرد؛ نتابع حتى لا يخسر الطالب سؤاله.
    }

    await requestAnswer(text, currentConvId, history);
  };

  const sendMessage = () => sendText(input);
  const sendSuggestion = (text) => sendText(text);

  /** إعادة المحاولة تعيد الطلب الأخير فقط؛ الرسالة محفوظة مرة واحدة. */
  const retryLast = () => {
    if (!pending || loading) return;
    setChatError(null);
    setMessages((prev) => [...prev, { role: 'assistant', content: '' }]);
    requestAnswer(pending, conversationId, lastHistoryRef.current);
  };

  /** فتح بلاغ عن إجابة مساعد مكتملة (لا ترحيب) مع مقتطف السؤال السابق لها. */
  const openReport = (index) => {
    const message = messages[index];
    if (!message || message.role !== 'assistant' || message.greeting || !message.content.trim()) return;
    setReportIndex(index);
  };
  const closeReport = () => setReportIndex(null);

  const reportMessage = reportIndex == null ? null : messages[reportIndex];
  const reportDraft = reportMessage && reportMessage.role === 'assistant' && !reportMessage.greeting
    ? {
        question: [...messages.slice(0, reportIndex)].reverse().find((m) => m.role === 'user')?.content || '',
        answer: reportMessage.content,
      }
    : null;

  const submitReport = async (note) => {
    if (!reportDraft) return 'تعذّر إرسال البلاغ — أعد المحاولة بعد لحظات.';
    try {
      await saveAnswerReport({
        userId,
        conversationId,
        question: reportDraft.question,
        answer: reportDraft.answer,
        note,
      });
      setReportedIndexes((prev) => (prev.includes(reportIndex) ? prev : [...prev, reportIndex]));
      addToast?.('success', 'شكراً لك. أُرسل البلاغ لمراجعة المحتوى.');
      return true;
    } catch (err) {
      const message = friendlyAction('إرسال البلاغ', err);
      addToast?.('error', message);
      return message;
    }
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

  // اقتراحات المتابعة تظهر بعد اكتمال رد حقيقي (لا ترحيب) وبلا خطأ أو انتظار.
  const lastMessage = messages[messages.length - 1];
  const followUps = !loading && !chatError && lastMessage?.role === 'assistant'
    && !GREETING_TEXTS.includes(lastMessage.content)
    ? buildFollowUps(lastMessage)
    : [];

  return {
    messages,
    followUps,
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
    sendSuggestion,
    retryLast,
    reportedIndexes,
    reportDraft,
    openReport,
    closeReport,
    submitReport,
    handleDeleteConversation,
  };
}
