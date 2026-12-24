import React, { useEffect, useMemo, useState } from 'react';
import {
  Upload, FileText, Download, Link2, Image as ImageIcon, Trash2,
  WifiOff, CheckCircle2, Clock, X, FolderOpen, ExternalLink, Sparkles,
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
  FILE_KINDS, STATUS_LABELS,
} from './contentStore';
import { toast, confirmDialog } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';
import { formatSize } from './adminFormat';
import FilesForm from './FilesForm';
import FilesFilters from './FilesFilters';
import IndexDocumentPanel from './IndexDocumentPanel';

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

export default function FilesLibrary({ session, profile, adminMode = false }) {
  const isAdmin = adminMode || profile?.role === 'admin';
  const lockedFaculty = facultySlugToKey(profile?.faculty_slug);
  const [faculty, setFaculty] = useState(lockedFaculty);
  const [files, setFiles] = useState(() => getFiles());
  const [docs, setDocs] = useState([]);
  const [docsRefresh, setDocsRefresh] = useState(0);
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [kindFilter, setKindFilter] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [showIndexer, setShowIndexer] = useState(false);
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
        let query = supabase
          .from('documents')
          .select('id, user_id, title, filename, mime_type, size_bytes, status, chunk_count, created_at');
        if (session?.user?.id) query = query.eq('user_id', session.user.id);
        const { data, error } = await query
          .order('created_at', { ascending: false })
          .limit(100);
        if (error) throw error;
        if (alive) setDocs(data || []);
      } catch {
        if (alive) setDocs([]);
      }
    })();
    return () => { alive = false; };
  }, [session?.user?.id, docsRefresh]);

  const subjects = useMemo(() => flattenSubjects(faculty), [faculty]);
  const subjectName = (id) => subjects.find((s) => s.id === id)?.ar || '';

  const merged = useMemo(() => {
    const local = files.map((f) => ({ ...f, source: 'library' }));
    const cloud = docs.map((d) => {
      const isPdf = d.mime_type === 'application/pdf' || /\.pdf$/i.test(d.filename || '');
      return {
        id: `doc_${d.id}`,
        docId: d.id,
        title: d.title || d.filename || 'ملف',
        kind: isPdf ? 'pdf' : 'doc',
        url: '',
        size: d.size_bytes || 0,
        subjectId: '',
        license: 'فهرس المدرّب',
        offline: false,
        status: d.status === 'approved' ? 'published' : 'review',
        reviewStatus: d.status,
        source: 'my-files',
        chunks: d.chunk_count || 0,
        createdAt: d.created_at,
      };
    });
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

  const showFilters = merged.length > 0 || Boolean(search || subjectFilter || kindFilter);

  const resetForm = () => setForm({
    title: '', subjectId: '', kind: 'pdf', url: '', license: 'مصدر داخلي', offline: false, dataUrl: '', size: 0,
  });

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

  const removeIndexed = async (file) => {
    if (!(await confirmDialog(`حذف «${file.title}» من ملفاتك المفهرسة؟`))) return;
    try {
      const { error } = await supabase.from('documents').delete().eq('id', file.docId);
      if (error) throw error;
      setDocs((prev) => prev.filter((d) => d.id !== file.docId));
      toast.success('حُذف الملف من الفهرس');
    } catch (err) {
      toast.error(friendlyAction('حذف الملف من الفهرس', err));
    }
  };

  return (
    <Page>
      <PageHeader
        icon={FolderOpen}
        title="المكتبة"
        description="ملفاتك وروابطك الدراسية."
        actions={(
          <>
            {!adminMode && (
              <Button
                variant="outline"
                size="sm"
                onClick={() => { setShowIndexer((v) => !v); setShowForm(false); }}
                aria-expanded={showIndexer}
                aria-controls="index-document-panel"
              >
                {showIndexer ? <X size={15} aria-hidden="true" /> : <Sparkles size={15} aria-hidden="true" />}
                {showIndexer ? 'إغلاق الفهرسة' : 'فهرسة للمدرّب'}
              </Button>
            )}
            <Button
              variant={showForm ? 'outline' : 'primary'}
              size="sm"
              onClick={() => { setShowForm((v) => !v); setShowIndexer(false); }}
            >
              {showForm ? <X size={15} aria-hidden="true" /> : <Upload size={15} aria-hidden="true" />}
              {showForm ? 'إغلاق' : 'رفع ملف'}
            </Button>
          </>
        )}
      />

      {showIndexer && (
        <IndexDocumentPanel
          onClose={() => setShowIndexer(false)}
          onIndexed={() => setDocsRefresh((n) => n + 1)}
        />
      )}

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
        <FilesForm
          form={form}
          setForm={setForm}
          subjects={subjects}
          isAdmin={isAdmin}
          busy={busy}
          submit={submit}
        />
      )}

      {showFilters && (
        <FilesFilters
          search={search}
          setSearch={setSearch}
          subjectFilter={subjectFilter}
          setSubjectFilter={setSubjectFilter}
          kindFilter={kindFilter}
          setKindFilter={setKindFilter}
          subjects={subjects}
        />
      )}

      {visible.length === 0 ? (
        <EmptyState
          variant="compact"
          icon={FolderOpen}
          title={search || subjectFilter || kindFilter ? 'لا ملفات مطابقة' : 'لا ملفات بعد'}
          description={
            search || subjectFilter || kindFilter
              ? 'جرّب كلمة أو مرشّحاً آخر.'
              : 'ارفع ملفاً أو أضف رابطاً، أو افهرس ملف PDF/TXT ليستعين به المدرّب.'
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
                        {subjectName(f.subjectId) || (isMine ? 'ملف مفهرس من ملفاتي' : 'غير مرتبط بمادة')}
                        {f.size ? ` · ${formatSize(f.size)}` : ''}
                      </div>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-1.5">
                    <Badge>{FILE_KINDS[f.kind] || 'ملف'}</Badge>
                    {isMine ? (
                      <>
                        <Badge tone="brand">
                          <Sparkles size={10} aria-hidden="true" /> مفهرس للمدرّب
                          {f.chunks ? ` · ${f.chunks}` : ''}
                        </Badge>
                        {f.reviewStatus && f.reviewStatus !== 'approved' && (
                          <Badge tone={f.reviewStatus === 'rejected' ? 'danger' : 'warn'}>
                            <Clock size={10} aria-hidden="true" />
                            {f.reviewStatus === 'rejected' ? 'مرفوض' : 'قيد المراجعة'}
                          </Badge>
                        )}
                      </>
                    ) : (
                      <>
                        {f.license && <Badge>{f.license}</Badge>}
                        {f.status !== 'published' && (
                          <Badge tone="warn"><Clock size={10} /> {STATUS_LABELS[f.status] || f.status}</Badge>
                        )}
                      </>
                    )}
                    {f.offline && <Badge tone="success"><WifiOff size={10} /> دون اتصال</Badge>}
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-1.5 border-t border-border pt-3">
                    {isMine ? (
                      <Button variant="ghost" size="sm" onClick={() => removeIndexed(f)}>
                        <Trash2 size={14} aria-hidden="true" /> حذف من الفهرس
                      </Button>
                    ) : (
                      <Button variant="outline" size="sm" onClick={() => download(f)} disabled={!f.dataUrl && !f.url}>
                        <Download size={14} /> {f.kind === 'link' ? 'فتح' : 'تنزيل'}
                      </Button>
                    )}
                    {f.offline && (
                      <Button variant="ghost" size="sm" onClick={() => cacheOffline(f)}>
                        <WifiOff size={14} /> حفظ
                      </Button>
                    )}
                    {isAdmin && !isMine && f.status === 'review' && (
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
