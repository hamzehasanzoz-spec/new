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
import { Page, PageHeader, Panel, Badge } from './ui/Page';
import Button from './ui/Button';

export default function MyConversations({ session, onOpenConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);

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
      toast.error('فشل الحذف: ' + err.message);
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog('حذف هذه المحادثة؟'))) return;
    try {
      await deleteConversations([id]);
      loadData();
      toast.success('تم الحذف');
    } catch (err) {
      toast.error('فشل الحذف: ' + err.message);
    }
  };

  const handleRename = async (id, currentTitle) => {
    const newTitle = prompt('العنوان الجديد:', currentTitle);
    if (!newTitle || newTitle === currentTitle) return;
    try {
      await renameConversation(id, newTitle.trim());
      loadData();
      toast.success('تم تعديل العنوان');
    } catch (err) {
      toast.error('فشل التعديل: ' + err.message);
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
        <Panel className="p-12 text-center">
          <div className="mx-auto h-9 w-9 animate-spin rounded-full border-2 border-border border-t-brand" />
          <p className="mt-3 text-sm text-content-muted">جاري التحميل...</p>
        </Panel>
      ) : filtered.length === 0 ? (
        <Panel className="p-12 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-surface-soft text-content-subtle">
            <MessageSquare size={22} />
          </div>
          {search ? (
            <>
              <p className="mt-3 text-sm font-semibold text-content">لا توجد نتائج لـ «{search}»</p>
              <p className="mt-1 text-xs text-content-muted">جرّب كلمة أخرى.</p>
            </>
          ) : (
            <>
              <p className="mt-3 text-sm font-semibold text-content">لا توجد محادثات بعد</p>
              <p className="mt-1 text-xs text-content-muted">ابدأ من صفحة الدردشة الذكية.</p>
            </>
          )}
        </Panel>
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
                  className="h-4 w-4 shrink-0 cursor-pointer accent-[var(--brand)]"
                />
              )}

              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-surface-soft text-content-muted">
                <MessageSquare size={16} />
              </div>

              <div className="min-w-0 flex-1">
                <div className="truncate text-sm font-semibold text-content">{conv.title}</div>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-[11px] text-content-subtle">
                  <span className="nums">{conv.message_count} رسالة</span>
                  <span className="inline-flex items-center gap-1">
                    <Clock size={11} /> {formatDate(conv.updated_at)}
                  </span>
                </div>
              </div>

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
