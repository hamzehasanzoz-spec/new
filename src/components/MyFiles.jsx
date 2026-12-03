import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { extractText } from '../lib/fileExtractor';
import { Upload, FileText, Delete, Download, Eye, ChevronRight } from 'lucide-react';
import Card from './ui/Card';
import Button from './ui/Button';
import Input from './ui/Input';
import EmptyState from './ui/EmptyState';
import ErrorState from './ui/ErrorState';
import Skeleton from './ui/Skeleton';
import ToastContainer from './ui/Toast';
import { toast, confirmDialog } from '../lib/toast';

export default function MyFiles({ session }) {
  const [documents, setDocuments] = useState([]);
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState('');
  const [error, setError] = useState(null);
  const [fileInfo, setFileInfo] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDocuments();
  }, []);

  const loadDocuments = async () => {
    setLoading(true);
    setError(null);
    try {
      const { data, error: dbError } = await supabase
        .from('documents')
        .select('*')
        .order('created_at', { ascending: false });
      if (dbError) throw dbError;
      setDocuments(data || []);
    } catch (err) {
      console.error('فشل جلب الملفات:', err);
      setError('فشل تحميل قائمة الملفات. يرجى إعادة المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  const formatSize = (bytes) => {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('ar-SA', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';

    setError(null);
    setFileInfo({ name: file.name, size: file.size });

    if (file.size > 15 * 1024 * 1024) {
      setError(`حجم الملف ${formatSize(file.size)} يتجاوز الحد الأقصى (15 ميجابايت).`);
      return;
    }

    const allowedTypes = ['application/pdf', 'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document', 'text/plain'];
    if (!allowedTypes.includes(file.type)) {
      setError('نوع الملف غير مدعوم. يرجى رفع ملف PDF أو Word أو نص.');
      return;
    }

    setUploading(true);
    setUploadProgress('📖 قراءة الملف...');

    try {
      const text = await extractText(file);

      if (!text || text.trim().length < 50) {
        throw new Error('لم يتم العثور على نص كافٍ في هذا الملف. تأكد من أنه يحتوي على نص قابل للقراءة.');
      }

      const textSize = new Blob([text]).size;
      const textSizeMB = (textSize / (1024 * 1024)).toFixed(2);
      setUploadProgress(`✂️ استُخرج ${textSizeMB} MB نص. جاري توليد المتجهات...`);

      const { data: { session: freshSession }, error: sessionError } =
        await supabase.auth.getSession();

      if (sessionError || !freshSession?.access_token) {
        throw new Error('انتهت الجلسة. الرجاء تسجيل الدخول مجددًا.');
      }

      const res = await fetch('/api/upload', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${freshSession.access_token}`,
        },
        body: JSON.stringify({
          filename: file.name,
          text,
          fileSize: file.size,
          fileType: file.type || 'application/pdf',
        }),
      });

      if (!res.ok) throw new Error('فشل رفع الملف إلى الخادم');
      const result = await res.json();

      setUploading(false);
      setUploadProgress('');
      setFileInfo(null);
      setError(null);
      loadDocuments();
    } catch (err) {
      setUploading(false);
      setUploadProgress('');
      setError(err.message || 'حدث خطأ غير متوقع أثناء رفع الملف.');
    }
  };

  const handleDelete = async (id) => {
    if (!(await confirmDialog('هل أنت متأكد من حذف هذا الملف؟'))) return;
    setLoading(true);
    try {
      const { error: dbError } = await supabase
        .from('documents')
        .delete()
        .eq('id', id);
      if (dbError) throw dbError;
      loadDocuments();
      toast.success('تم حذف الملف');
    } catch (err) {
      console.error('فشل حذف الملف:', err);
      toast.error('فشل حذف الملف. يرجى إعادة المحاولة.');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto pb-10" dir="rtl">
        <Card variant="elevated" className="p-8">
          <div className="flex items-center gap-4 mb-6">
            <div className="w-10 h-10 rounded-xl bg-brand/10 flex items-center justify-center">
              <Upload size={20} className="text-brand" />
            </div>
            <h2 className="text-xl font-bold text-content">ملفاتي</h2>
          </div>
          <div className="flex flex-col gap-4">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} variant="card" height="100px" className="w-full" />
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-5xl mx-auto pb-10" dir="rtl">
        <ErrorState error={error} title="فشل تحميل الملفات" onRetry={loadDocuments} className="max-w-md mx-auto" />
        <ToastContainer />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto pb-10 space-y-6" dir="rtl">
      {/* Header */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-content mb-1">ملفاتي</h1>
          <p className="text-sm text-content-muted">إدارة ملفاتك الدراسية والمحاضرات المرفوعة</p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" size="sm" onClick={loadDocuments}>
            <RefreshCcw size={16} /> تحديث
          </Button>
        </div>
      </div>

      {/* Upload Section */}
      <Card variant="elevated" className="p-6 border-2 border-dashed border-border hover:border-brand/50 transition-all duration-300 group">
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6">
          <div className="flex-1">
            <label className="block cursor-pointer">
              <input
                type="file"
                accept=".pdf,.doc,.docx,.txt"
                onChange={handleFileSelect}
                disabled={uploading}
                className="sr-only"
              />
              <div className="flex items-center justify-center p-8 rounded-2xl border-2 border-dashed border-border group-hover:border-brand/50 hover:bg-brand/5 transition-all duration-300 cursor-pointer">
                <div className="flex flex-col items-center gap-3">
                  <Upload size={32} className="text-content-muted group-hover:text-brand transition-colors" />
                  <span className={`text-sm font-medium ${uploading ? 'text-brand' : 'text-content-muted'}`}>
                    {uploading ? 'جاري الرفع...' : 'سحب وإفلات الملف أو انقر للاختيار'}
                  </span>
                  <span className="text-xs text-content-subtle">PDF, Word, Text (بحد أقصى 15 ميجابايت)</span>
                </div>
              </div>
            </label>
            {fileInfo && (
              <div className="mt-4 flex items-center gap-3 p-3 rounded-xl bg-surface-soft border border-border/50">
                <FileText size={18} className="text-brand" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-content truncate">{fileInfo.name}</p>
                  <p className="text-xs text-content-muted">{formatSize(fileInfo.size)}</p>
                </div>
              </div>
            )}
          </div>
          {uploading && (
            <div className="w-full md:w-auto flex flex-col gap-2">
              <div className="w-full bg-surface-soft rounded-full h-2">
                <div className="h-full bg-brand rounded-full transition-all duration-300" style={{ width: '60%' }} />
              </div>
              <p className="text-xs text-content-muted text-center">{uploadProgress}</p>
            </div>
          )}
        </div>
      </Card>

      {/* Documents List */}
      <Card variant="elevated" className="p-0 overflow-hidden">
        {documents.length === 0 ? (
          <div className="p-12">
            <EmptyState
              icon="📁"
              title="لا توجد ملفات مرفوعة"
              description="ابدأ برفع ملفاتك الدراسية (محاضرات، ملخصات، مراجع) لاستخدامها في الدردشة والاختبارات."
              actionLabel="رفع ملف أول"
              className="mx-auto max-w-md"
              imageSize={70}
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-right">
              <thead>
                <tr className="bg-surface-soft border-b border-border">
                  <th className="px-6 py-4 text-xs font-semibold text-content-subtle uppercase">اسم الملف</th>
                  <th className="px-6 py-4 text-xs font-semibold text-content-subtle uppercase">النوع</th>
                  <th className="px-6 py-4 text-xs font-semibold text-content-subtle uppercase">الحجم</th>
                  <th className="px-6 py-4 text-xs font-semibold text-content-subtle uppercase">التاريخ</th>
                  <th className="px-6 py-4 text-xs font-semibold text-content-subtle uppercase">الإجراءات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {documents.map((doc) => (
                  <tr key={doc.id} className="hover:bg-surface-soft transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-surface-soft flex items-center justify-center text-content-muted">
                          <FileText size={18} />
                        </div>
                        <div>
                          <p className="text-sm text-content font-medium truncate">{doc.filename}</p>
                          <p className="text-xs text-content-muted">{doc.file_type || 'PDF'}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-brand/10 text-brand text-xs font-medium">
                        <span className="w-1.5 h-1.5 rounded-full bg-brand"></span>
                        {doc.file_type || 'PDF'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-sm text-content-muted">{formatSize(doc.file_size || 0)}</td>
                    <td className="px-6 py-4 text-sm text-content-muted">{formatDate(doc.created_at)}</td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Button variant="ghost" size="sm" onClick={() => handleDelete(doc.id)} className="text-red-500 hover:bg-red-50/50">
                          <Delete size={16} />
                        </Button>
                        <Button variant="ghost" size="sm" className="text-brand hover:bg-brand/50">
                          <Eye size={16} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <ToastContainer />
    </div>
  );
}

// مكون محدث للتحديث (لأننا حذفنا الاستيراد غير الموجود)
function RefreshCcw({ size = 16 }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M1 4v6a10 10 0 0 0 10 10h6" />
      <path d="M23 20v-6a10 10 0 0 0-10-10H4" />
    </svg>
  );
}