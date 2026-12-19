import React from 'react';
import { Bot, Clock, MessageCircle, Plus, Search, X } from 'lucide-react';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import Input from '../../components/ui/Input';
import useDialogA11y from '../../hooks/useDialogA11y';

/**
 * ChatSidebar — سجل المحادثات: قائمة قابلة للبحث، ودرج حوار على الجوال
 * بفخ تركيز وإغلاق بـEscape عبر useDialogA11y.
 */
export default function ChatSidebar({
  isMobile,
  conversations,
  conversationId,
  searchQuery,
  showSearch,
  onSearchChange,
  onToggleSearch,
  onClose,
  onNewChat,
  onSelect,
}) {
  const drawerRef = useDialogA11y(isMobile, onClose);
  const filteredConversations = conversations.filter((conv) =>
    conv.title.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  return (
    <div
      className={`${isMobile ? 'fixed inset-0 z-50 bg-black/60 backdrop-blur-sm' : 'w-72 border-l border-border bg-surface-soft'} flex flex-col transition-all duration-300`}
    >
      {isMobile && <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />}
      <div
        ref={isMobile ? drawerRef : undefined}
        role={isMobile ? 'dialog' : undefined}
        aria-modal={isMobile ? 'true' : undefined}
        aria-labelledby={isMobile ? 'coach-conversations-title' : undefined}
        className={`${isMobile ? 'absolute right-0 h-full w-72 bg-surface flex flex-col' : 'flex-1 flex flex-col'}`}
      >
        <div className="flex items-center justify-between border-b border-border p-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand/10 text-brand">
              <Bot size={16} />
            </div>
            <div className="flex flex-col">
              <h2 id="coach-conversations-title" className="text-sm font-bold tracking-tight text-content">محادثاتي</h2>
              <span className="text-xs text-content-muted">MEDDY BUDDY</span>
            </div>
          </div>
          <div className="flex gap-1">
            <Button variant="ghost" size="sm" onClick={onClose} className="p-2" aria-label="إغلاق القائمة">
              <X size={16} />
            </Button>
            <Button variant="ghost" size="sm" onClick={onNewChat} className="p-2" aria-label="محادثة جديدة">
              <Plus size={16} />
            </Button>
            <Button variant="ghost" size="sm" onClick={onToggleSearch} className="p-2" aria-label="بحث في المحادثات">
              <Search size={16} />
            </Button>
          </div>
        </div>

        {showSearch && (
          <div className="border-b border-border p-3">
            <Input
              label="البحث في المحادثات"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="ابحث في محادثاتك..."
              size="sm"
            />
          </div>
        )}

        <div className="flex-1 space-y-1 overflow-y-auto p-2">
          {filteredConversations.length === 0 ? (
            <EmptyState
              variant="compact"
              icon={MessageCircle}
              title={showSearch ? 'لا توجد نتائج بحث' : 'لا توجد محادثات بعد'}
              description={showSearch ? 'جرب مصطلح بحث آخر' : 'ابدأ محادثة جديدة بطرح أي سؤال طبي على MEDDY BUDDY.'}
              actionLabel="محادثة جديدة"
              onAction={onNewChat}
              className="mx-4 mt-4"
              imageSize={50}
            />
          ) : (
            <div className="space-y-1">
              {filteredConversations.map((conv) => {
                const active = conversationId === conv.id;
                return (
                  <button
                    key={conv.id}
                    type="button"
                    onClick={() => onSelect(conv.id)}
                    aria-current={active ? 'true' : undefined}
                    className={`flex w-full items-center gap-3 truncate rounded-xl px-4 py-3 text-right text-sm transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50 ${
                      active
                        ? 'border border-brand/20 bg-brand/10 font-medium text-brand'
                        : 'text-content-muted hover:bg-surface-soft'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <Clock size={14} className="shrink-0 text-content-muted" />
                      <span className="truncate">{conv.title}</span>
                    </span>
                    {active && <span className="mr-auto h-2 w-2 shrink-0 rounded-full bg-brand" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
