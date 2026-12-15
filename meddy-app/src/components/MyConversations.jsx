import React, { useState, useEffect, useMemo } from 'react';
import {
  MessageSquare, Search, Pencil, Trash2, CheckSquare, X, Clock,
} from 'lucide-react';
import {
  listConversationsWithCounts,
  deleteConversations,
  renameConversation,
} from '../lib/chatStorage';
import { toast, confirmDialog } from '../lib/toast';
import { friendlyAction } from '../lib/friendlyError';
import { Page, PageHeader, Panel, Badge } from './ui/Page';
import { SkeletonList } from './ui/Skeleton';
import EmptyState from './ui/EmptyState';
import Button from './ui/Button';
import useDialogA11y from '../hooks/useDialogA11y';

export default function MyConversations({ session, onOpenConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const userId = session?.user?.id;

  useEffect(() => {
    if (userId) loadData();
  }, [userId]);

  const loadData = async () => {
    setLoading(true);
    try {
      const data = await listConversationsWithCounts(userId);
      setConversations(data);
    } catch (err) {
      console.error('فشل التحميل:', err);
    } finally {
      setLoading(false);
    }
  };

  const filtered = useMemo(() => {
    if (!search.trim()) return conversations;
    const q = search.trim().toLowerCase();
    return conversations.filter((c) => c.title?.toLowerCase().includes(q));
  }, [conversations, search]);

  const grouped = useMemo(() => {
    const now = new Date();
    now.setHours(0, 0, 0, 0);
    const today = now.getTime();
    const yesterday = today - 86400000;
    const lastWeek = today - 7 * 86400000;

    const groups = { today: [], yesterday: [], lastWeek: [], older: [] };

    filtered.forEach((c) => {
      const d = new Date(c.updated_at);
      d.setHours(0, 0, 0, 0);
      const t = d.getTime();
      if (t >= today) groups.today.push(c);
      else if (t >= yesterday) groups.yesterday.push(c);
      else if (t >= lastWeek) groups.lastWeek.push(c);
      else groups.older.push(c);
    });

    return groups;
  }, [filtered]);

  const toggleSelect = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const toggleSelectAll = () => {
    if (selectedIds.length === filtered.length) setSelectedIds([]);
    else setSelectedIds(filtered.map((c) => c.id));
  };

  const handleBulkDelete = async () => {
    if (selectedIds.length === 0) return;
    if (!(await confirmDialog(`حذف ${selectedIds.length} محادثة؟ لا يمكن التراجع.`))) return;
    try {
      await deleteConversations(selectedIds);
      setSelectedIds([]);
      setSelectionMode(false);
      loadData();
      toast.success('تم الحذف');
    } catch (err) {
      toast.error(friendlyAction('حذف المحادثات', err));
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog('حذف هذه المحادثة؟'))) return;
    try {
      await deleteConversations([id]);
      loadData();
      toast.success('تم الحذف');
    } catch (err) {
      toast.error(friendlyAction('حذف المحادثة', err));
    }
  };

  const handleRename = (id, currentTitle) => {
    setRenameTarget({ id, title: currentTitle });
    setRenameValue(currentTitle);
  };

  const closeRename = () => setRenameTarget(null);
  const renameRef = useDialogA11y(!!renameTarget, closeRename);

  const submitRename = async (event) => {
    event.preventDefault();
    const target = renameTarget;
    const next = renameValue.trim();
    if (!target) return;
    if (!next) {
      toast.warning('العنوان لا يمكن أن يكون فارغاً');
      return;
    }
    if (next === target.title) {
      closeRename();
      return;
    }
    try {
      await renameConversation(target.id, next);
      closeRename();
      loadData();
      toast.success('تم تعديل العنوان');
    } catch (err) {
      toast.error(friendlyAction('تعديل العنوان', err));
    }
  };

  const handleOpen = (id) => {
    if (selectionMode) toggleSelect(id);
    else if (onOpenConversation) onOpenConversation(id);
  };

  const formatDate = (iso) => {
    return new Date(iso).toLocaleDateString('ar-EG', {
      day: 'numeric',
      month: 'short',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  const totalMessages = conversations.reduce((acc, c) => acc + (c.message_count || 0), 0);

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
              onClick={() => setSelectionMode(true)}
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
                onClick={() => { setSelectionMode(false); setSelectedIds([]); }}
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
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={closeRename}
        >
          <div
            ref={renameRef}
            role="dialog"
            aria-modal="true"
            aria-labelledby="rename-dialog-title"
            className="w-full max-w-sm rounded-2xl border border-border bg-surface-card p-5 shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <h2 id="rename-dialog-title" className="text-base font-bold text-content">
              تعديل عنوان المحادثة
            </h2>
            <form onSubmit={submitRename} className="mt-4 space-y-4">
              <div>
                <label htmlFor="rename-conversation-input" className="mb-1 block text-xs font-semibold text-content-muted">
                  العنوان
                </label>
                <input
                  id="rename-conversation-input"
                  value={renameValue}
                  onChange={(e) => setRenameValue(e.target.value)}
                  maxLength={80}
                  autoComplete="off"
                  className="form-control"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button type="button" variant="ghost" size="sm" onClick={closeRename}>إلغاء</Button>
                <Button type="submit" variant="primary" size="sm">حفظ</Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </Page>
  );
}

// ═══════════════════════════════════════
// مجموعة محادثات
// ═══════════════════════════════════════
function ConversationGroup({
  title, conversations, formatDate, selectedIds, selectionMode,
  onToggle, onOpen, onDelete, onRename,
}) {
  if (conversations.length === 0) return null;

  return (
    <section>
      <h3 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-content-subtle">
        {title}
        <Badge tone="neutral">{conversations.length}</Badge>
      </h3>

      <Panel className="divide-y divide-border overflow-hidden">
        {conversations.map((conv) => {
          const isSelected = selectedIds.includes(conv.id);
          return (
            <div
              key={conv.id}
              onClick={() => onOpen(conv.id)}
              className={`flex cursor-pointer items-center gap-3 px-4 py-3 transition-colors ${
                isSelected ? 'bg-brand/5' : 'hover:bg-surface-soft/60'
              }`}
            >
              {selectionMode && (
                <input
                  type="checkbox"
                  checked={isSelected}
                  onChange={() => onToggle(conv.id)}
                  onClick={(e) => e.stopPropagation()}
                  aria-label={`تحديد المحادثة: ${conv.title}`}
                  className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand)]"
                />
              )}

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-soft text-content-muted">
                <MessageSquare size={16} />
              </div>

              <button
                type="button"
                onClick={(e) => { e.stopPropagation(); onOpen(conv.id); }}
                className="min-w-0 flex-1 rounded-md text-right focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/50"
              >
                <span className="block truncate text-sm font-semibold text-content">{conv.title}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-content-subtle">
                  <span className="nums">{conv.message_count} رسالة</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} /> {formatDate(conv.updated_at)}
                  </span>
                </span>
              </button>

              {!selectionMode && (
                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onRename(conv.id, conv.title); }}
                    aria-label="تعديل العنوان"
                    className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-surface-soft hover:text-content"
                  >
                    <Pencil size={14} />
                  </button>
                  <button
                    type="button"
                    onClick={(e) => { e.stopPropagation(); onDelete(conv.id); }}
                    aria-label="حذف"
                    className="rounded-md p-1.5 text-content-subtle transition-colors hover:bg-danger/10 hover:text-danger"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </Panel>
    </section>
  );
}
