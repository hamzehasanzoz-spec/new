import React from 'react';
import { Check, Menu, RefreshCcw } from 'lucide-react';
import Button from '../../components/ui/Button';

/** ChatHeader — رأس الدردشة: حالة المدرّب وفتح السجل وبدء محادثة جديدة. */
export default function ChatHeader({
  loading,
  isUserTyping,
  lastStatus,
  showSidebar,
  onToggleSidebar,
  onNewChat,
}) {
  return (
    <div className="sticky top-0 z-20 flex h-16 shrink-0 items-center border-b border-border bg-surface-card/80 px-4 backdrop-blur-md md:px-5">
      <div className="flex w-full items-center gap-3">
        <button
          type="button"
          onClick={onToggleSidebar}
          aria-label={showSidebar ? 'إغلاق قائمة المحادثات' : 'فتح قائمة المحادثات'}
          aria-expanded={showSidebar}
          className="-ml-2 p-2 text-content-muted transition-all duration-200 hover:text-content"
        >
          <Menu size={20} />
        </button>

        <div className="min-w-0 flex-1">
          <div className="mb-0.5 flex items-center gap-1">
            <h1 className="truncate text-sm font-bold text-content">MEDDY BUDDY</h1>
            <div className="h-2 w-2 rounded-full bg-accent" aria-hidden="true" />
          </div>
          <div className="flex items-center gap-1 text-xs font-medium text-brand" role="status" aria-live="polite">
            {loading ? 'جارٍ التفكير...' : isUserTyping ? 'يستمع إليك...' : lastStatus === 'success' ? <span className="inline-flex items-center gap-1">رد بنجاح <Check size={13} /></span> : 'متصل وجاهز'}
          </div>
        </div>

        <div className="ml-2 flex gap-1">
          <Button variant="ghost" size="sm" onClick={onNewChat} className="p-1.5" aria-label="بدء محادثة جديدة">
            <RefreshCcw size={16} />
          </Button>
        </div>
      </div>
    </div>
  );
}
