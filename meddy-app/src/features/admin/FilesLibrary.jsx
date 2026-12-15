import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload, FileText, Download, Search, Link2, Image as ImageIcon, Trash2,
  WifiOff, CheckCircle2, Clock, Plus, X, FolderOpen, ExternalLink, ChevronDown,
} from 'lucide-react';
import {
  Page, PageHeader, Panel, Badge,
} from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import EmptyState from '../../components/ui/EmptyState';
import { supabase } from '../../lib/supabase';
import { getFacultyTracks, FACULTIES } from '../../content/curriculum';
import { facultySlugToKey } from '../../content';
import {
  getFiles, addFile, deleteFile, updateFile, CONTENT_EVENT,
  FILE_KINDS, LICENSES, STATUS_LABELS,
} from './contentStore';
import { toast, confirmDialog } from '../../lib/toast';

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
      addFile({ ...form, url: form.url.trim(), status: isAdmin ? 'published' : 'review' });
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

  const remove = async (file) => {
    if (!(await confirmDialog('حذف هذا الملف من المكتبة؟'))) return;
    deleteFile(file.id);
    toast.success('حُذف الملف');
  };

  return (
    <Page>
      <PageHeader
        icon={FolderOpen}
        title="المكتبة"
        description="ملفات وروابط مرتبطة بموادك — بحث، تنزيل، وحفظ للاستخدام دون اتصال."
        actions={(
          <Button variant={showForm ? 'outline' : 'primary'} size="sm" onClick={() => setShowForm((v) => !v)}>
            {showForm ? <X size={15} /> : <Upload size={15} />} {showForm ? 'إغلاق' : 'رفع ملف'}
          </Button>
        )}
      />

      {isAdmin && (
        <div className="flex flex-wrap items-center gap-2">
          {FACULTIES.map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => { setFaculty(f.id); setSubjectFilter(''); }}
              className={`rounded-lg border px-3.5 py-2 text-xs font-bold transition-colors ${
                faculty === f.id
                  ? 'border-brand/30 bg-brand/10 text-brand'
                  : 'border-border bg-surface-card text-content-muted hover:border-brand/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      )}

      {showForm && (
        <Panel className="p-5">
          <h3 className="text-sm font-bold text-content">إضافة إلى المكتبة</h3>
          <p className="mt-0.5 text-xs text-content-muted">
            {isAdmin ? 'يُنشر مباشرة بعد الإضافة.' : 'يُرسل للمراجعة قبل الظهور للطلاب.'}
          </p>
          <form onSubmit={submit} className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="md:col-span-2">
              <Field label="العنوان">
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="مثال: ملزمة القلب والأوعية"
                  className="form-control"
                />
              </Field>
            </div>
            <Field label="المادة">
              <select value={form.subjectId} onChange={(e) => setForm({ ...form, subjectId: e.target.value })} className="form-control">
                <option value="">اختر المادة…</option>
                {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar} · {s.unitLabel}</option>)}
              </select>
            </Field>
            <Field label="النوع">
              <select value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })} className="form-control">
                {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            </Field>
            <Field label="الترخيص">
              <select value={form.license} onChange={(e) => setForm({ ...form, license: e.target.value })} className="form-control">
                {LICENSES.map((l) => <option key={l} value={l}>{l}</option>)}
              </select>
            </Field>
            <Field label="رابط خارجي (اختياري)">
              <input
                value={form.url}
                onChange={(e) => setForm({ ...form, url: e.target.value })}
                placeholder="https://…"
                dir="ltr"
                className="form-control"
              />
            </Field>

            <div className="md:col-span-2">
              <span className="mb-1 block text-xs font-semibold text-content-muted">أو اختر ملفاً (PDF / صورة / مستند — حتى 4MB)</span>
              <input
                type="file"
                accept=".pdf,image/*,.doc,.docx,.txt"
                onChange={(e) => pickFile(e.target.files?.[0])}
                aria-label="ملف المكتبة"
                className="block w-full text-xs text-content-muted file:mr-3 file:rounded-lg file:border-0 file:bg-brand file:px-3 file:py-2 file:text-white"
              />
              {form.dataUrl && (
                <span className="mt-1 inline-flex items-center gap-1 text-[11px] text-accent">
                  <CheckCircle2 size={12} /> تم تجهيز الملف · {formatSize(form.size)}
                </span>
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-content-muted">
              <input
                type="checkbox"
                checked={form.offline}
                onChange={(e) => setForm({ ...form, offline: e.target.checked })}
                className="accent-brand"
              />
              حفظ للاستخدام دون اتصال
            </label>

            <div className="flex justify-end md:col-span-2">
              <Button variant="primary" size="sm" type="submit" disabled={busy}>
                <Plus size={15} /> {isAdmin ? 'إضافة للمكتبة' : 'إرسال للمراجعة'}
              </Button>
            </div>
          </form>
        </Panel>
      )}

      <Panel className="p-3">
        <div className="grid grid-cols-1 gap-2 md:grid-cols-[1fr_180px_150px]">
          <div className="relative">
            <Search size={15} className="absolute right-3 top-1/2 -translate-y-1/2 text-content-subtle" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="ابحث في المكتبة…"
              aria-label="ابحث في المكتبة"
              className="w-full rounded-lg border border-border bg-surface-soft py-2 pl-3 pr-9 text-sm text-content"
            />
          </div>
          <div className="relative">
            <select
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value)}
              aria-label="تصفية حسب المادة"
              className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
            >
              <option value="">كل المواد</option>
              {subjects.map((s) => <option key={s.id} value={s.id}>{s.ar}</option>)}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
          </div>
          <div className="relative">
            <select
              value={kindFilter}
              onChange={(e) => setKindFilter(e.target.value)}
              aria-label="تصفية حسب النوع"
              className="w-full appearance-none rounded-lg border border-border bg-surface-soft px-3 py-2 pl-8 text-sm text-content"
            >
              <option value="">كل الأنواع</option>
              {Object.entries(FILE_KINDS).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
            <ChevronDown size={15} className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-content-subtle" />
          </div>
        </div>
      </Panel>

      {visible.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={FolderOpen}
          title={search || subjectFilter || kindFilter ? 'لا ملفات مطابقة' : 'لا ملفات بعد'}
          description={
            search || subjectFilter || kindFilter
              ? 'جرّب كلمة أو مرشّحاً آخر.'
              : 'ارفع أول ملف واربطه بمادة ليظهر هنا.'
          }
        />
      ) : (
        <>
          <div className="flex items-center justify-between">
            <span className="text-xs text-content-muted"><b className="nums text-content">{visible.length}</b> ملف</span>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {visible.map((f) => {
              const Icon = KIND_ICON[f.kind] || FileText;
              const isMine = f.source === 'my-files';
              return (
                <Panel key={f.id} className="flex flex-col p-4">
                  <div className="flex items-start gap-3">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-brand/10 text-brand">
                      <Icon size={19} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="truncate text-sm font-semibold text-content">{f.title}</div>
                      <div className="mt-0.5 truncate text-xs text-content-muted">
                        {subjectName(f.subjectId) || (isMine ? 'ملفاتي المرفوعة' : 'غير مرتبط بمادة')}
                        {f.size ? ` · ${formatSize(f.size)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge>{FILE_KINDS[f.kind] || 'ملف'}</Badge>
                    {f.license && <Badge>{f.license}</Badge>}
                    {f.status !== 'published' && (
                      <Badge tone="warn"><Clock size={10} /> {STATUS_LABELS[f.status] || f.status}</Badge>
                    )}
                    {f.offline && <Badge tone="success"><WifiOff size={10} /> دون اتصال</Badge>}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    <Button variant="outline" size="sm" onClick={() => download(f)} disabled={!f.dataUrl && !f.url}>
                      <Download size={14} /> {f.kind === 'link' ? 'فتح' : 'تنزيل'}
                    </Button>
                    {f.offline && (
                      <Button variant="ghost" size="sm" onClick={() => cacheOffline(f)}>
                        <WifiOff size={14} /> حفظ
                      </Button>
                    )}
                    {isAdmin && f.status === 'review' && (
                      <Button variant="primary" size="sm" onClick={() => { updateFile(f.id, { status: 'published' }); toast.success('نُشر الملف'); }}>
                        <CheckCircle2 size={14} /> نشر
                      </Button>
                    )}
                    {isAdmin && f.source === 'library' && (
                      <Button variant="ghost" size="sm" onClick={() => remove(f)}>
                        <Trash2 size={14} /> حذف
                      </Button>
                    )}
                    {f.url && !f.dataUrl && (
                      <a href={f.url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 px-1 text-[11px] text-brand hover:underline">
                        <ExternalLink size={12} /> الرابط
                      </a>
                    )}
                  </div>
                </Panel>
              );
            })}
          </div>
        </>
      )}
    </Page>
  );
}

function Field({ label, children }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-semibold text-content-muted">{label}</span>
      {children}
    </label>
  );
}
