import React from 'react';
import {
  MessageSquare, Search, Trash2, CheckSquare, X,
} from 'lucide-react';
import { Page, PageHeader, Panel } from './ui/Page';
import { SkeletonList } from './ui/Skeleton';
import EmptyState from './ui/EmptyState';
import Button from './ui/Button';
import useMyConversations from '../features/chat/useMyConversations';
import ConversationGroup from '../features/chat/ConversationGroup';
import RenameConversationDialog from '../features/chat/RenameConversationDialog';

export default function MyConversations({ session, onOpenConversation }) {
  const {
    conversations, loading, search, setSearch, filtered, grouped, selectedIds, selectionMode,
    renameTarget, renameValue, setRenameValue, toggleSelect, toggleSelectAll, startSelection,
    cancelSelection, handleBulkDelete, handleDelete, handleRename, closeRename, submitRename,
    handleOpen, formatDate, totalMessages,
  } = useMyConversations({ session, onOpenConversation });

  return (
    <Page width="narrow">
      <PageHeader
        icon={MessageSquare}
        title="محادثاتي"
        description={`${conversations.length} محادثة · ${totalMessages} رسالة`}
        actions={
          !selectionMode ? (
            <Button
              variant="outline"
              size="sm"
              disabled={conversations.length === 0}
              onClick={startSelection}
            >
              <CheckSquare size={14} /> تحديد
            </Button>
          ) : (
            <>
              <Button variant="outline" size="sm" onClick={toggleSelectAll}>
                {selectedIds.length === filtered.length ? 'إلغاء الكل' : 'تحديد الكل'}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={cancelSelection}
              >
                <X size={14} /> إلغاء
              </Button>
            </>
          )
        }
      />

      <Panel className="p-4 space-y-3">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-content-subtle" />
          <input
            type="text"
            placeholder="ابحث في المحادثات..."
            aria-label="ابحث في المحادثات"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="form-control"
            style={{ paddingRight: '2.25rem' }}
          />
        </div>

        {selectionMode && selectedIds.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-danger/25 bg-danger/10 p-3">
            <span className="text-sm font-semibold text-danger">
              <span className="nums">{selectedIds.length}</span> محادثة محددة
            </span>
            <Button variant="ghost" size="sm" onClick={handleBulkDelete}>
              <Trash2 size={14} /> حذف المحدد
            </Button>
          </div>
        )}
      </Panel>

      {loading ? (
        <SkeletonList count={3} />
      ) : filtered.length === 0 ? (
        search ? (
          <EmptyState
            variant="compact"
            icon={MessageSquare}
            title={`لا توجد نتائج لـ «${search}»`}
            description="جرّب كلمة أخرى."
          />
        ) : (
          <EmptyState
            variant="compact"
            icon={MessageSquare}
            title="لا توجد محادثات بعد"
            description="ابدأ محادثة جديدة مع المدرّب."
          />
        )
      ) : (
        <div className="space-y-5">
          <ConversationGroup
            title="اليوم"
            conversations={grouped.today}
            formatDate={formatDate}
            selectedIds={selectedIds}
            selectionMode={selectionMode}
            onToggle={toggleSelect}
            onOpen={handleOpen}
            onDelete={handleDelete}
            onRename={handleRename}
          />
          <ConversationGroup
            title="الأمس"
            conversations={grouped.yesterday}
            formatDate={formatDate}
            selectedIds={selectedIds}
            selectionMode={selectionMode}
            onToggle={toggleSelect}
            onOpen={handleOpen}
            onDelete={handleDelete}
            onRename={handleRename}
          />
          <ConversationGroup
            title="آخر 7 أيام"
            conversations={grouped.lastWeek}
            formatDate={formatDate}
            selectedIds={selectedIds}
            selectionMode={selectionMode}
            onToggle={toggleSelect}
            onOpen={handleOpen}
            onDelete={handleDelete}
            onRename={handleRename}
          />
          <ConversationGroup
            title="أقدم"
            conversations={grouped.older}
            formatDate={formatDate}
            selectedIds={selectedIds}
            selectionMode={selectionMode}
            onToggle={toggleSelect}
            onOpen={handleOpen}
            onDelete={handleDelete}
            onRename={handleRename}
          />
        </div>
      )}

      {renameTarget && (
        <RenameConversationDialog
          renameValue={renameValue}
          onChange={(e) => setRenameValue(e.target.value)}
          onClose={closeRename}
          onSubmit={submitRename}
        />
      )}
    </Page>
  );
}
