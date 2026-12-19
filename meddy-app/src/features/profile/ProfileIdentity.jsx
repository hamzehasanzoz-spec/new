import React, { useEffect, useState } from 'react';
import { Save, ShieldCheck, User } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import Avatar from '../../components/Avatar';
import { uploadAvatar, deleteAvatar } from '../../lib/avatar';
import { Panel, Badge } from '../../components/ui/Page';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import { toast } from '../../lib/toast';
import { friendlyAction } from '../../lib/friendlyError';

const EMPTY_FORM = { full_name: '', university: '', current_stage: '', score_goal: '' };

/**
 * ProfileIdentity — بطاقة الهوية ونموذج تعديل البيانات الأساسية.
 * يُبقي نموذج التعديل داخل <form> ليعمل الإرسال بمفتاح Enter ويُعلن الخطأ محلياً.
 */
export default function ProfileIdentity({
  profile, session, editing, onEditingChange, onUpdate,
}) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!editing) return;
    setForm({
      full_name: profile?.full_name || '',
      university: profile?.university || '',
      current_stage: profile?.current_stage || '',
      score_goal: profile?.score_goal || '',
    });
    setError('');
  }, [editing, profile]);

  const saveProfile = async () => {
    if (saving) return;
    const clean = {
      full_name: form.full_name.trim(),
      university: form.university.trim(),
      current_stage: form.current_stage.trim(),
      score_goal: form.score_goal.trim(),
    };
    if (!clean.full_name) {
      setError('أدخل اسمك الكامل أولاً.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      const { error: saveError } = await supabase
        .from('profiles')
        .update(clean)
        .eq('id', session.user.id);
      if (saveError) throw saveError;
      toast.success('حُفظت بياناتك');
      onEditingChange(false);
      if (onUpdate) await onUpdate();
    } catch (err) {
      setError(friendlyAction('حفظ التعديلات', err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <Panel className="relative overflow-hidden p-5 sm:p-6">
        <div className="pointer-events-none absolute -left-16 -top-16 h-48 w-48 rounded-full bg-brand/10 blur-3xl" />
        <div className="relative flex flex-col gap-5 sm:flex-row sm:items-center">
          <div className="flex justify-center sm:justify-start">
            <Avatar
              profile={profile}
              size={88}
              editable
              onUpload={async (file) => {
                await uploadAvatar(session.user.id, file);
                if (onUpdate) await onUpdate();
              }}
              onDelete={async () => {
                await deleteAvatar(session.user.id);
                if (onUpdate) await onUpdate();
              }}
            />
          </div>

          <div className="min-w-0 flex-1 text-center sm:text-right">
            <div className="flex flex-wrap items-center justify-center gap-2 sm:justify-start">
              <h2 className="truncate text-xl font-bold text-content">{profile?.full_name || 'طالب جديد'}</h2>
              {profile?.status === 'active' && (
                <Badge tone="success"><ShieldCheck size={12} /> نشط</Badge>
              )}
            </div>
            <p className="mt-1 text-sm text-content-muted">
              {[profile?.faculty_name, profile?.year ? `السنة ${profile.year}` : null].filter(Boolean).join(' · ') || 'أكمل بياناتك من تعديل البيانات'}
            </p>
            <p className="mt-1 truncate text-xs text-content-subtle">
              {[profile?.current_stage, profile?.university, session?.user?.email].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </Panel>

      {editing && (
        <Panel className="p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              saveProfile();
            }}
            className="space-y-4"
          >
            <h2 className="flex items-center gap-2 text-base font-bold text-content">
              <User size={17} className="text-brand" /> المعلومات الأساسية
            </h2>
            {error && (
              <div role="alert" className="rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs font-medium text-danger">
                {error}
              </div>
            )}
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              <Input
                label="الاسم الكامل"
                value={form.full_name}
                onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                placeholder="أدخل اسمك الكامل"
                maxLength={80}
                required
              />
              <Input
                label="الجامعة"
                value={form.university}
                onChange={(e) => setForm({ ...form, university: e.target.value })}
                placeholder="اسم الجامعة"
                maxLength={120}
              />
              <Input
                label="المرحلة الدراسية"
                value={form.current_stage}
                onChange={(e) => setForm({ ...form, current_stage: e.target.value })}
                placeholder="مثال: السنة الخامسة"
                maxLength={80}
              />
              <Input
                label="الهدف الدراسي"
                value={form.score_goal}
                onChange={(e) => setForm({ ...form, score_goal: e.target.value })}
                placeholder="مثال: 90%"
                maxLength={40}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="sm" onClick={() => onEditingChange(false)}>
                إلغاء
              </Button>
              <Button type="submit" variant="primary" size="sm" disabled={saving} loading={saving}>
                <Save size={15} /> حفظ
              </Button>
            </div>
          </form>
        </Panel>
      )}
    </>
  );
}
