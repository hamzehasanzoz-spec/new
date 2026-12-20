import React from 'react';
import { MessageSquare, Pencil, Trash2, Clock } from 'lucide-react';
import { Panel, Badge } from '../../components/ui/Page';

// ═══════════════════════════════════════
// مجموعة محادثات
// ═══════════════════════════════════════
export default function ConversationGroup({
  title, conversations, formatDate, selectedIds, selectionMode,
  onToggle, onOpen, onDelete, onRename,
}) {
  if (conversations.length === 0) return null;

  return (
    <section>
      <h2 className="mb-2 flex items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wide text-content-subtle">
        {title}
        <Badge tone="neutral">{conversations.length}</Badge>
      </h2>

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
