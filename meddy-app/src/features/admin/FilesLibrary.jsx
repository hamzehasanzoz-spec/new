import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload, FileText, Download, Search, Link2, Image as ImageIcon, Trash2,
  WifiOff, CheckCircle2, Clock, Plus, X, FolderOpen, ExternalLink,
} from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { supabase } from '../../lib/supabase';
import { getFacultyTracks, FACULTIES } from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  getFiles, addFile, deleteFile, updateFile, CONTENT_EVENT,
  FILE_KINDS, LICENSES, STATUS_LABELS,
} from './contentStore';
import { toast } from '../../lib/toast';

const KIND_ICON = { pdf: FileText, image: ImageIcon, link: Link2, doc: FileText };

function flattenSubjects(faculty) {
  const out = [];
  const seen = new Set();
  getFacultyTracks(faculty).forEach((tr) => tr.units.forEach((u) => (u.subjects || []).forEach((s) => {
    if (seen.has(s.id)) return;
    seen.add(s.id);
    out.push({ ...s, unitLabel: u.year ? `السنة ${u.year}` : u.title });
  })));
  return out;
}

function formatSize(bytes) {
  if (!bytes) return '—';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export default function FilesLibrary({ session, profile, adminMode = false }) {
  const isAdmin = adminMode || profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);
  const [faculty, setFaculty] = useState(lockedFaculty);
  const [files, setFiles] = useState(() => getFiles());
  const [docs, setDocs] = useState([]);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({
    title: '', subjectId: '', kind: 'pdf', url: '', license: 'مصدر داخلي', offline: false, dataUrl: '', size: 0,
  });

  useEffect(() => {
    const refresh = () => setFiles(getFiles());
    window.addEventListener(CONTENT_EVENT, refresh);
    return () => window.removeEventListener(CONTENT_EVENT, refresh);
  }, []);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const { data } = await supabase
          .from('documents')
          .select('id, filename, file_type, file_size, status, created_at')
          .order('created_at', { ascending: false })
          .limit(100);
        if (alive) setDocs(data || []);
      } catch {
        if (alive) setDocs([]);
      }
    })();
    return () => { alive = false; };
  }, []);

  const subjects = useMemo(() => flattenSubjects(faculty), [faculty]);
  const subjectName = (id) => subjects.find((s) => s.id === id)?.ar || '';

  const merged = useMemo(() => {
    const local = files.map((f) => ({ ...f, source: 'library' }));
    const cloud = docs.map((d) => ({
      id: `doc_${d.id}`,
      title: d.filename || 'ملف',
      kind: d.file_type?.includes('image') ? 'image' : 'doc',
      url: '',
      size: d.file_size || 0,
      subjectId: '',
      license: 'مصدر داخلي',
      offline: false,
      status: d.status === 'approved' ? 'published' : 'review',
      source: 'my-files',
      createdAt: d.created_at,
    }));
    return [...local, ...cloud];
  }, [files, docs]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return merged
      .filter((f) => (isAdmin ? true : f.status === 'published' || f.source === 'my-files'))
      .filter((f) => (!subjectFilter ? true : f.subjectId === subjectFilter))
      .filter((f) => (!kindFilter ? true : f.kind === kindFilter))
      .filter((f) => (!q ? true : `${f.title} ${subjectName(f.subjectId)}`.toLowerCase().includes(q)))
      .sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || '')));
  }, [merged, isAdmin, subjectFilter, kindFilter, search, subjects]);

  const resetForm = () => setForm({
    title: '', subjectId: '', kind: 'pdf', url: '', license: 'مصدر داخلي', offline: false, dataUrl: '', size: 0,
  });

  const pickFile = (file) => {
    if (!file) return;
    if (file.size > 4 * 1024 * 1024) {
      toast.error('الحد الأقصى 4MB للملفات المحلية');
      return;
    }
    const kind = file.type.startsWith('image/') ? 'image' : file.type.includes('pdf') ? 'pdf' : 'doc';
    const reader = new FileReader();
    reader.onload = () => {
      setForm((f) => ({
        ...f,
        title: f.title || file.name,
        kind,
        dataUrl: String(reader.result || ''),
        size: file.size,
        offline: true,
      }));
    };
    reader.readAsDataURL(file);
  };

  const submit = (e) => {
    e.preventDefault();
    if (!form.title.trim()) { toast.error('اكتب عنوان الملف'); return; }
    if (!form.subjectId) { toast.error('اربط الملف بمادة'); return; }
    if (!form.dataUrl && !form.url.trim()) { toast.error('أضف ملفاً أو رابطاً'); return; }
    setBusy(true);
    try {
      addFile({
        ...form,
        url: form.url.trim(),
        status: isAdmin ? 'published' : 'review',
      });
      toast.success(isAdmin ? 'أُضيف الملف إلى المكتبة' : 'أُرسل الملف للمراجعة');
      resetForm();
      setShowForm(false);
    } finally {
      setBusy(false);
    }
  };

  const cacheOffline = async (file) => {
    const target = file.dataUrl || file.url;
    if (!target) { toast.error('لا يوجد رابط لهذا الملف'); return; }
    if (target.startsWith('data:')) {
      toast.success('الملف محفوظ محلياً ويعمل دون اتصال');
      return;
    }
    try {
      if (!('caches' in window)) throw new Error('unsupported');
      const cache = await caches.open('meddy-files-v1');
      await cache.add(target);
      toast.success('تم حفظ الملف للاستخدام دون اتصال');
    } catch {
      toast.error('تعذّر حفظ الملف دون اتصال');
    }
  };

  const download = (file) => {
    const target = file.dataUrl || file.url;
    if (!target) { toast.info('الملف مخزّن في سجلاتك — افتحه من ملفاتي'); return; }
    if (file.kind === 'link') { window.open(target, '_blank', 'noreferrer'); return; }
    const a = document.createElement('a');
    a.href = target;
    a.download = file.title || 'file';
    a.target = '_blank';
    a.rel = 'noreferrer';
    a.click();
  };

  const remove = (file) => {
    if (!window.confirm('حذف هذا الملف من المكتبة؟')) return;
    deleteFile(file.id);
    toast.success('حُذف الملف');
  };

  return (
    <div className="max-w-5xl mx-auto pb-10 space-y-5" dir="rtl">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <h1 className="text-2xl font-bold text-content flex items-center gap-2">
            <FolderOpen size={24} className="text-brand" /> المكتبة
          </h1>
          <p className="text-sm text-content-muted">ملفات وروابط مرتبطة بموادك — مع بحث وتنزيل للاستخدام دون اتصال.</p>
        </div>
        <Button variant="primary" size="sm" onClick={() => setShowForm((v) => !v)}>
          {showForm ? <X size={15} /> : <Upload size={15} />} {showForm ? 'إغلاق' : 'رفع ملف'}
        </Button>
      </div>

      {isAdmin && (
        <div className="flex gap-2 flex-wrap">
          {FACULTIES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setFaculty(f.id); setSubjectFilter(''); }}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-colors ${
                faculty === f.id ? 'bg-brand text-white border-transparent' : 'bg-surface-card text-content-muted border-border hover:border-brand/40'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <Card variant="default" className="p-4" hover={false}>
          <form onSubmit={submit} className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <label className="block space-y-1 md:col-span-2">
              <span className="text-[11px] font-semibold text-content-muted">العنوان</span>
              <input
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                placeholder="مثال: ملزمة القلب والأوعية"
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-content-muted">المادة</span>
              <select
                value={form.subjectId}
                onChange={(e) => setForm({ ...form, subjectId: e.target.value })}
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              >
                <option value="">اختر المادة…</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar} · {s.unitLabel}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-content-muted">النوع</span>
              <select
                value={form.kind}
                onChange={(e) => setForm({ ...form, kind: e.target.value })}
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              >
                {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-content-muted">الترخيص</span>
              <select
                value={form.license}
                onChange={(e) => setForm({ ...form, license: e.target.value })}
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              >
                {LICENSES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </label>
            <label className="block space-y-1">
              <span className="text-[11px] font-semibold text-content-muted">رابط خارجي (اختياري)</span>
              <input
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://…"
                dir="ltr"
                className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
              />
            </label>
            <label className="block space-y-1 md:col-span-2">
              <span className="text-[11px] font-semibold text-content-muted">أو اختر ملفاً (PDF / صورة / مستند — حتى 4MB)</span>
              <input
                type="file"
                accept=".pdf,image/*,.doc,.docx,.txt"
                onChange={(e) => pickFile(e.target.files?.[0])}
                className="block w-full text-xs text-content-muted file:mr-3 file:px-3 file:py-2 file:rounded-lg file:border-0 file:bg-brand file:text-white"
              />
              {form.dataUrl && <span className="text-[10px] text-accent">تم تجهيز الملف · {formatSize(form.size)}</span>}
            </label>
            <label className="flex items-center gap-2 text-xs text-content-muted">
              <input
                type="checkbox"
                checked={form.offline}
                onChange={(e) => setForm({ ...form, offline: e.target.checked })}
              />
              حفظ للاستخدام دون اتصال
            </label>
            <div className="flex justify-end md:col-span-2">
              <Button variant="primary" size="sm" type="submit" disabled={busy}>
                <Plus size={15} /> {isAdmin ? 'إضافة للمكتبة' : 'إرسال للمراجعة'}
              </Button>
            </div>
          </form>
        </Card>
      )}

      <Card variant="default" className="p-3" hover={false}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
          <div className="relative">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-content-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في المكتبة…"
              className="w-full bg-surface-soft border border-border rounded-lg pr-9 pl-3 py-2 text-sm text-content"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
          >
            <option value="">كل المواد</option>
            {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
          </select>
          <select
            value={kindFilter}
            onChange={(e) => setKindFilter(e.target.value)}
            className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content"
          >
            <option value="">كل الأنواع</option>
            {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </div>
      </Card>

      {visible.length === 0 ? (
        <Card variant="default" className="p-10 text-center space-y-2" hover={false}>
          <FolderOpen size={32} className="mx-auto text-content-subtle" />
          <p className="text-sm text-content-muted">لا ملفات مطابقة بعد. ارفع أول ملف واربطه بمادة.</p>
        </Card>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {visible.map((f) => {
            const Icon = KIND_ICON[f.kind] || FileText;
            const isMine = f.source === 'my-files';
            return (
              <Card key={f.id} variant="default" className="p-4 space-y-3" hover={false}>
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-brand/10 text-brand flex items-center justify-center shrink-0">
                    <Icon size={20} />
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="font-bold text-content truncate">{f.title}</div>
                    <div className="text-[11px] text-content-subtle truncate">
                      {subjectName(f.subjectId) || (isMine ? 'ملفاتي المرفوعة' : 'غير مرتبط بمادة')}
                      {f.size ? ` · ${formatSize(f.size)}` : ''}
                    </div>
                    <div className="flex items-center gap-1.5 mt-1.5 flex-wrap">
                      <span className="text-[10px] bg-surface-soft border border-border rounded-full px-2 py-0.5 text-content-muted">
                        {FILE_KINDS[f.kind] || 'ملف'}
                      </span>
                      {f.license && (
                        <span className="text-[10px] bg-surface-soft border border-border rounded-full px-2 py-0.5 text-content-muted">{f.license}</span>
                      )}
                      {f.status !== 'published' && (
                        <span className="text-[10px] text-warn bg-warn/10 border border-warn/20 rounded-full px-2 py-0.5 inline-flex items-center gap-1">
                          <Clock size={10} /> {STATUS_LABELS[f.status] || f.status}
                        </span>
                      )}
                      {f.offline && (
                        <span className="text-[10px] text-accent bg-accent/10 border border-accent/20 rounded-full px-2 py-0.5 inline-flex items-center gap-1">
                          <WifiOff size={10} /> دون اتصال
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 flex-wrap">
                  <Button variant="outline" size="sm" onClick={() => download(f)} disabled={!f.dataUrl && !f.url}>
                    <Download size={14} /> {f.kind === 'link' ? 'فتح' : 'تنزيل'}
                  </Button>
                  {f.offline && (
                    <Button variant="ghost" size="sm" onClick={() => cacheOffline(f)}>
                      <WifiOff size={14} /> حفظ دون اتصال
                    </Button>
                  )}
                  {isAdmin && f.status === 'review' && (
                    <Button
                      variant="primary"
                      size="sm"
                      onClick={() => { updateFile(f.id, { status: 'published' }); toast.success('نُشر الملف'); }}
                    >
                      <CheckCircle2 size={14} /> نشر
                    </Button>
                  )}
                  {isAdmin && f.source === 'library' && (
                    <Button variant="ghost" size="sm" onClick={() => remove(f)}>
                      <Trash2 size={14} /> حذف
                    </Button>
                  )}
                  {f.url && !f.dataUrl && (
                    <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[11px] text-brand hover:underline px-1">
                      <ExternalLink size={12} /> فتح الرابط
                    </a>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
