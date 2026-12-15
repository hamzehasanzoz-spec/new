import React, { useState, useRef, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { logActivity } from '../lib/streak';
import { createConversation, listConversations, loadMessages, saveMessage } from '../lib/chatStorage';
import { useIsMobile } from '../hooks/useMediaQuery';
import { Send, User, Menu, Plus, RefreshCcw, Clock, Bot, Search, X, ChevronDown, MessageCircle, Check } from 'lucide-react';
import Button from './ui/Button';
import Card from './ui/Card';
import Skeleton from './ui/Skeleton';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Input from './ui/Input';
import MarkdownLite from './ui/MarkdownLite';
import { toast, confirmDialog } from '../lib/toast';
import ToastContainer from './ui/Toast';
import { coachMascotAPI } from './FloatingCoachPro';
import { consumeAskCoach } from '../lib/askCoach';
import useDialogA11y from '../hooks/useDialogA11y';
import { friendlyError, friendlyAction } from '../lib/friendlyError';
import { scrollBehavior } from '../lib/motionPref';

export default function ChatCoach({ profile, session, addToast }) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [isUserTyping, setIsUserTyping] = useState(false);
  const [conversationId, setConversationId] = useState(null);
  const [conversations, setConversations] = useState([]);
  const [lastStatus, setLastStatus] = useState('idle');
  const [chatError, setChatError] = useState(null);
  const [pending, setPending] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);
  const [depth, setDepth] = useState('simple');
  const [depthOpen, setDepthOpen] = useState(false);
  const [askContext, setAskContext] = useState(null);

  const messagesRef = useRef(null);
  const textareaRef = useRef(null);
  const isMobile = useIsMobile();
  // على الجوال تبدأ الدردشة مركّزة على المحادثة (السجل عبر زر القائمة)، وعلى الشاشات الكبيرة يظهر السجل مباشرة.
  const [showSidebar, setShowSidebar] = useState(!isMobile);
  const userId = session?.user?.id;

  useEffect(() => { setShowSidebar(!isMobile); }, [isMobile]);
  useEffect(() => { if (userId) refreshConversations(); }, [userId]);
  // نمرّر نافذة الرسائل نفسها فقط؛ scrollIntoView كان يحرّك الصفحة كلها
  useEffect(() => {
    const el = messagesRef.current;
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: scrollBehavior() });
  }, [messages, loading]);

  // نيّة «اسأل المدرّب عن هذا السؤال»: نعبّئ الحقل ونترك الإرسال للطالب.
  useEffect(() => {
    const ask = consumeAskCoach();
    if (!ask) return;
    setInput(ask.prompt);
    setAskContext({ context: ask.context, subject: ask.subject });
    setIsUserTyping(true);
    setTimeout(() => {
      const el = textareaRef.current;
      if (!el) return;
      el.focus();
      el.style.height = 'auto';
      el.style.height = `${Math.min(el.scrollHeight, 200)}px`;
    }, 80);
  }, []);

  // ربط حالة الدردشة بمزامن الماسوك (Rive / fallback)
  useEffect(() => {
    if (lastStatus === 'thinking') coachMascotAPI.thinking();
    else if (lastStatus === 'success') coachMascotAPI.success();
    else if (lastStatus === 'error') coachMascotAPI.error();
    else if (lastStatus === 'idle') coachMascotAPI.idle();
  }, [lastStatus]);

  useEffect(() => {
    if (messages.length === 0 && !conversationId) {
      setMessages([{ role: 'assistant', content: 'مرحباً بك. أنا مساعدك الطبي الذكي. كيف يمكنني مساعدتك اليوم؟' }]);
    }
  }, []);

  const refreshConversations = useCallback(async () => {
    try { const list = await listConversations(userId); setConversations(list); } catch (err) {}
  }, [userId]);

  const handleNewChat = useCallback(() => {
    setConversationId(null);
    setMessages([{ role: 'assistant', content: 'محادثة جديدة. كيف يمكنني مساعدتك؟' }]);
    setLastStatus('idle');
    setChatError(null);
    setSearchQuery('');
    setAskContext(null);
    setInput('');
    setIsUserTyping(false);
  }, []);

  const handleSelectConversation = async (id) => {
    if (id === conversationId) return;
    try {
      setLoading(true);
      setLastStatus('loading');
      setChatError(null);
      const msgs = await loadMessages(id);
      setConversationId(id);
      setMessages(msgs.length > 0 ? msgs.map(m => ({ role: m.role, content: m.content })) : []);
      setLastStatus('idle');
      if (isMobile) setShowSidebar(false);
    } catch (err) {
      setLastStatus('error');
      setChatError(friendlyError(err));
      addToast?.('error', friendlyAction('تحميل المحادثة', err));
    } finally { setLoading(false); }
  };

  const updateLastAssistant = useCallback((content) => {
    setMessages(prev => {
      const copy = [...prev];
      const lastIdx = copy.length - 1;
      if (copy[lastIdx].role === 'assistant') copy[lastIdx] = { ...copy[lastIdx], content };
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
    if (textareaRef.current) textareaRef.current.style.height = 'auto';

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
    } catch (err) {}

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
    if (!(await confirmDialog('هل أنت متأكد من حذف هذه المحادثة؟'))) return;
    try {
      const { error } = await supabase.from('conversations').delete().eq('id', id);
      if (error) throw error;
      refreshConversations();
      if (conversationId === id) {
        handleNewChat();
      }
      toast.success('تم حذف المحادثة');
    } catch (err) {
      toast.error(friendlyAction('حذف المحادثة', err));
    }
  };

  const filteredConversations = conversations.filter(conv =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase())
  );

  // عرض شاشة تحميل أولية عندما يكون هناك تحميل ولا توجد رسائل بعد
  const isInitialLoading = loading && messages.length <= 1;

  const drawerRef = useDialogA11y(isMobile && showSidebar, () => setShowSidebar(false));

  return (
    <div className="mx-auto flex h-[calc(100vh-230px)] w-full max-w-6xl overflow-hidden rounded-xl border border-border bg-surface-card md:h-[calc(100vh-140px)]">
      
      {/* Sidebar - الجوال وسطح المكتب */}
      {showSidebar && (
        <div className={`${isMobile ? 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm' : 'w-72 border-l border-border bg-surface-soft'} flex flex-col transition-all duration-300`}>
          {isMobile && <div className="absolute inset-0" onClick={() => setShowSidebar(false)} />}
          <div
            ref={isMobile ? drawerRef : undefined}
            role={isMobile ? 'dialog' : undefined}
            aria-modal={isMobile ? 'true' : undefined}
            aria-labelledby={isMobile ? 'coach-conversations-title' : undefined}
            className={`${isMobile ? 'absolute right-0 w-72 h-full bg-surface flex flex-col' : 'flex-1 flex flex-col'}`}
          >
            <div className="p-4 border-b border-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-brand/10 flex items-center justify-center text-brand">
                  <Bot size={16} />
                </div>
                <div className="flex flex-col">
                  <h2 id="coach-conversations-title" className="font-bold text-sm text-content tracking-tight">محادثاتي</h2>
                  <span className="text-xs text-content-muted">MEDDY BUDDY</span>
                </div>
              </div>
              <div className="flex gap-1">
                <Button variant="ghost" size="sm" onClick={() => setShowSidebar(false)} className="p-2" aria-label="إغلاق القائمة">
                  <X size={16} />
                </Button>
                <Button variant="ghost" size="sm" onClick={handleNewChat} className="p-2" aria-label="محادثة جديدة">
                  <Plus size={16} />
                </Button>
                <Button variant="ghost" size="sm" onClick={() => setShowSearch(!showSearch)} className="p-2" aria-label="بحث في المحادثات">
                  <Search size={16} />
                </Button>
              </div>
            </div>

            {/* البحث في المحادثات */}
            {showSearch && (
              <div className="p-3 border-b border-border">
                <Input
                  label="البحث في المحادثات"
                  value={searchQuery}
                  onChange={e => setSearchQuery(e.target.value)}
                  placeholder="ابحث في محادثاتك..."
                  size="sm"
                />
              </div>
            )}

            {/* قائمة المحادثات */}
            <div className="flex-1 overflow-y-auto p-2 space-y-1">
              {filteredConversations.length === 0 ? (
                <EmptyState
                  icon={MessageCircle}
                  title={showSearch ? 'لا توجد نتائج بحث' : 'لا توجد محادثات بعد'}
                  description={showSearch ? 'جرب مصطلح بحث آخر' : 'ابدأ محادثة جديدة بطرح أي سؤال طبي على MEDDY BUDDY.'}
                  actionLabel="محادثة جديدة"
                  onAction={handleNewChat}
                  className="mx-4 mt-4"
                  imageSize={50}
                />
              ) : (
                <div className="space-y-1">
                  {filteredConversations.map(conv => (
                    <div
                      key={conv.id}
                      onClick={() => handleSelectConversation(conv.id)}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm cursor-pointer truncate transition-all duration-200 group ${conversationId === conv.id ? 'bg-brand/10 text-brand font-medium border border-brand/20' : 'hover:bg-surface-soft text-content-muted'}`}
                    >
                      <div className="flex items-center gap-2">
                        <Clock size={14} className="text-content-muted" />
                        <span className="truncate">{conv.title}</span>
                      </div>
                      {conversationId === conv.id && (
                        <div className="w-2 h-2 rounded-full bg-brand"></div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Main Chat Area */}
      <div className="flex-1 flex flex-col bg-surface relative">
        
        {/* Header with coach status */}
        <div className="h-16 shrink-0 border-b border-border flex items-center px-4 md:px-5 bg-surface-card/80 backdrop-blur-md sticky top-0 z-20">
          <div className="flex items-center gap-3 w-full">
            <button onClick={() => setShowSidebar(!showSidebar)} aria-label={showSidebar ? 'إغلاق قائمة المحادثات' : 'فتح قائمة المحادثات'} aria-expanded={showSidebar} className="p-2 -ml-2 text-content-muted hover:text-content transition-all duration-200">
              <Menu size={20} />
            </button>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1 mb-0.5">
                <div className="font-bold text-sm text-content truncate">MEDDY BUDDY</div>
                <div className="w-2 h-2 rounded-full bg-accent"></div>
              </div>
              <div className="text-xs text-brand font-medium flex items-center gap-1" role="status" aria-live="polite">
                {loading ? 'جارٍ التفكير...' : isUserTyping ? 'يستمع إليك...' : lastStatus === 'success' ? <span className="inline-flex items-center gap-1">رد بنجاح <Check size={13} /></span> : 'متصل وجاهز'}
              </div>
            </div>

            <div className="flex gap-1 ml-2">
              <Button variant="ghost" size="sm" onClick={handleNewChat} className="p-1.5" aria-label="بدء محادثة جديدة">
                <RefreshCcw size={16} />
              </Button>
            </div>
          </div>
        </div>

        {/* Messages Area */}
        <div ref={messagesRef} className="flex-1 overflow-y-auto p-4 md:p-6" data-lenis-prevent>
          <div className="max-w-3xl mx-auto space-y-6">
          {/* حالة الخطأ في الدردشة */}
          {chatError && (
            <div className="flex justify-center">
              <ErrorState
                error={chatError.message}
                title={chatError.title}
                onRetry={chatError.retryable && pending ? retryLast : undefined}
                className="w-full max-w-md"
              />
            </div>
          )}

          {messages.map((msg, i) => {
            const isUser = msg.role === 'user';
            const isEmpty = !isUser && msg.content === '' && loading;

            return (
              <div key={i} className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''} animate-fade-in`}>
                {!isUser ? (
                  <div className="w-8 h-8 shrink-0 rounded-full bg-brand/10 border border-brand/20 text-brand flex items-center justify-center mt-1 font-bold text-xs">
                    M
                  </div>
                ) : (
                  <div className="w-8 h-8 shrink-0 rounded-full bg-surface-soft text-content flex items-center justify-center mt-1">
                    <User size={16} />
                  </div>
                )}
                
                <div className={`flex flex-col max-w-[85%] ${isUser ? 'items-end' : 'items-start'}`}>
                  <div className={`
                    ${isUser 
                      ? 'bg-brand text-white px-5 py-3 rounded-2xl rounded-tr-sm' 
                      : 'text-content text-[15px] leading-relaxed pt-1'
                    }
                  `}>
                    {isEmpty ? (
                      <div className="flex items-center gap-2 h-6 text-content-muted text-sm">
                        <span className="flex gap-1">
                          <span className="w-1.5 h-1.5 bg-brand rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 bg-brand rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 bg-brand rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                        </span>
                        <span>يكتب الآن...</span>
                      </div>
                    ) : isUser ? (
                      <p className="whitespace-pre-wrap break-words">{msg.content}</p>
                    ) : (
                      <MarkdownLite text={msg.content} />
                    )}
                  </div>
                </div>
              </div>
            );
          })}
           
          {/* شاشة تحميل أولية عندما لا توجد رسائل بعد */}
          {isInitialLoading && messages.length <= 1 && (
            <div className="flex justify-center items-center h-full">
              <Skeleton variant="text" count={3} className="w-full max-w-md mx-4" />
            </div>
          )}
           
          </div>
        </div>

        {/* Input Area */}
        <div className="p-3 md:p-4 bg-surface-card border-t border-border">
          <div className="max-w-3xl mx-auto">
            {askContext && (
              <div className="mb-2 flex items-start gap-2 rounded-xl border border-brand/20 bg-brand/[0.04] px-3 py-2">
                <span className="mt-0.5 shrink-0 text-brand"><Bot size={14} /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-[10px] font-bold text-brand">سؤالك من الجلسة</p>
                  <p className="truncate text-[11px] text-content-muted" title={askContext.context}>
                    {askContext.subject ? `${askContext.subject} · ` : ''}{askContext.context}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { setAskContext(null); setInput(''); setIsUserTyping(false); }}
                  aria-label="إلغاء سؤال الجلسة"
                  className="shrink-0 rounded-md p-0.5 text-content-subtle transition-colors hover:text-content"
                >
                  <X size={13} />
                </button>
              </div>
            )}
            <div className="relative flex items-end gap-2 bg-surface-soft border border-border rounded-2xl px-3 py-2 focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20 transition-all duration-300">
              <textarea
                ref={textareaRef}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  setIsUserTyping(e.target.value.length > 0);
                  const el = e.target;
                  el.style.height = 'auto';
                  el.style.height = Math.min(el.scrollHeight, 200) + 'px';
                }}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } }}
                placeholder="اسأل عن أي شيء طبي..."
                aria-label="اكتب سؤالك للمدرّب"
                disabled={loading}
                rows={1}
                className="flex-1 bg-transparent text-base text-content resize-none placeholder:text-content-muted focus:outline-none max-h-[200px] leading-relaxed py-2"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={sendMessage}
                disabled={loading || !input.trim()}
                loading={loading}
                className="shrink-0 w-9 h-9 !px-0 rounded-xl"
                aria-label="إرسال"
              >
                {loading ? null : <Send size={16} />}
              </Button>
            </div>
            <div className="flex items-center justify-between mt-2 px-1">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setDepthOpen((v) => !v)}
                  className="flex items-center gap-1.5 text-xs font-semibold text-content-muted hover:text-brand transition-colors duration-200"
                >
                  <span>عمق الإجابة: {depth === 'simple' ? 'بسيط' : depth === 'medium' ? 'متوسط' : 'عميق'}</span>
                  <ChevronDown size={14} className={`transition-transform duration-300 ${depthOpen ? 'rotate-180' : ''}`} />
                </button>
                {depthOpen && (
                  <div className="absolute bottom-full right-0 mb-2 w-40 bg-surface-card border border-border rounded-xl shadow-xl z-30 overflow-hidden">
                    {['simple', 'medium', 'deep'].map((d) => (
                      <button
                        key={d}
                        type="button"
                        onClick={() => { setDepth(d); setDepthOpen(false); }}
                        className={`w-full text-start px-4 py-2.5 text-sm font-semibold transition-colors duration-200 ${depth === d ? 'bg-brand/10 text-brand' : 'text-content-muted hover:bg-surface'}`}
                      >
                        {d === 'simple' ? 'بسيط' : d === 'medium' ? 'متوسط' : 'عميق'}
                      </button>
                    ))}
                  </div>
                )}
              </div>
              <span className="text-[11px] text-content-subtle">Enter للإرسال · Shift+Enter لسطر جديد</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}