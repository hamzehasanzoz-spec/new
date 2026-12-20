import { useEffect, useMemo, useState } from 'react';
import {
  listConversationsWithCounts,
  deleteConversations,
  renameConversation,
} from '../../lib/chatStorage';
import { toast, confirmDialog } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';

/**
 * useMyConversations — منطق شاشة «محادثاتي»: التحميل، البحث، التجميع الزمني،
 * التحديد والحذف الجماعي، وإعادة التسمية. الواجهة تستقبل الحالة والأفعال فقط.
 */
export default function useMyConversations({ session, onOpenConversation }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [selectionMode, setSelectionMode] = useState(false);
  const [renameTarget, setRenameTarget] = useState(null);
  const [renameValue, setRenameValue] = useState('');

  const userId = session?.user?.id;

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

  useEffect(() => {
    if (userId) loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [userId]);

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

  const startSelection = () => setSelectionMode(true);
  const cancelSelection = () => {
    setSelectionMode(false);
    setSelectedIds([]);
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

  return {
    conversations, loading, search, setSearch,
    filtered, grouped, selectedIds, selectionMode,
    renameTarget, renameValue, setRenameValue,
    toggleSelect, toggleSelectAll, startSelection, cancelSelection,
    handleBulkDelete, handleDelete, handleRename, closeRename, submitRename,
    handleOpen, formatDate, totalMessages,
  };
}
