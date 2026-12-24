import React, { useEffect, useState } from 'react';
import { useIsMobile } from '../hooks/useMediaQuery';
import useChatCoach from '../features/chat/useChatCoach';
import ChatSidebar from '../features/chat/ChatSidebar';
import ChatHeader from '../features/chat/ChatHeader';
import ChatMessages from '../features/chat/ChatMessages';
import ChatComposer from '../features/chat/ChatComposer';

/**
 * المدرّب — منسّق رفيع: المنطق في useChatCoach، والسجل والرأس والرسائل والإدخال
 * في وحدات مستقلة. يحافظ على تجربة الدردشة نفسها مع فصل المسؤوليات.
 */
export default function ChatCoach({ session, profile, addToast }) {
  const isMobile = useIsMobile();
  const chat = useChatCoach({ session, profile, addToast });
  // على الجوال تبدأ الدردشة مركّزة على المحادثة (السجل عبر زر القائمة)، وعلى الشاشات الكبيرة يظهر السجل مباشرة.
  const [showSidebar, setShowSidebar] = useState(!isMobile);
  const [searchQuery, setSearchQuery] = useState('');
  const [showSearch, setShowSearch] = useState(false);

  useEffect(() => { setShowSidebar(!isMobile); }, [isMobile]);

  const selectConversation = async (id) => {
    const ok = await chat.handleSelectConversation(id);
    if (ok && isMobile) setShowSidebar(false);
  };

  const newChat = () => {
    chat.handleNewChat();
    setSearchQuery('');
  };

  return (
    <div className="mx-auto flex h-[calc(100vh-230px)] w-full max-w-6xl overflow-hidden rounded-xl border border-border bg-surface-card md:h-[calc(100vh-140px)]">
      {showSidebar && (
        <ChatSidebar
          isMobile={isMobile}
          conversations={chat.conversations}
          conversationId={chat.conversationId}
          searchQuery={searchQuery}
          showSearch={showSearch}
          onSearchChange={setSearchQuery}
          onToggleSearch={() => setShowSearch((v) => !v)}
          onClose={() => setShowSidebar(false)}
          onNewChat={newChat}
          onSelect={selectConversation}
        />
      )}

      <div className="relative flex flex-1 flex-col bg-surface">
        <ChatHeader
          loading={chat.loading}
          isUserTyping={chat.isUserTyping}
          showSidebar={showSidebar}
          onToggleSidebar={() => setShowSidebar((v) => !v)}
          onNewChat={newChat}
        />

        <ChatMessages
          messages={chat.messages}
          followUps={chat.followUps}
          onSuggestion={chat.sendSuggestion}
          reportedIndexes={chat.reportedIndexes}
          onReport={chat.openReport}
          reportDraft={chat.reportDraft}
          onCloseReport={chat.closeReport}
          onSubmitReport={chat.submitReport}
          loading={chat.loading}
          chatError={chat.chatError}
          pending={chat.pending}
          retryLast={chat.retryLast}
          isInitialLoading={chat.isInitialLoading}
        />

        <ChatComposer
          input={chat.input}
          onInputChange={chat.setInput}
          onSend={chat.sendMessage}
          loading={chat.loading}
          isUserTyping={chat.isUserTyping}
          setIsUserTyping={chat.setIsUserTyping}
          depth={chat.depth}
          onDepthChange={chat.setDepth}
          askContext={chat.askContext}
          onClearAskContext={chat.clearAskContext}
        />
      </div>
    </div>
  );
}
