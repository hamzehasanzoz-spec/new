import React, { useState } from 'react';
import { GraduationCap, Pencil, Trash2 } from 'lucide-react';
import { SectionHeader, Panel } from '../../components/ui/Page';
import Button from '../../components/ui/Button';

const EMPTY_PROF = { name: '', faculty_slug: 'medicine', subject: '' };
const EMPTY_STYLE = { professor_id: '', explanation_style: '', question_style: '', focus_areas: '' };

/** الدكاترة — إضافة دكتور وأسلوبه، وقائمة الدكاترة مع تعديل/حذف. */
export default function AdminProfessors({
  professors,
  subjects,
  onAddProfessor,
  onAddStyle,
  onEdit,
  onDelete,
}) {
  const [newProf, setNewProf] = useState(EMPTY_PROF);
  const [newStyle, setNewStyle] = useState(EMPTY_STYLE);
  const [savingProf, setSavingProf] = useState(false);
  const [savingStyle, setSavingStyle] = useState(false);

  const submitProfessor = async (e) => {
    e.preventDefault();
    if (savingProf) return;
    setSavingProf(true);
    try {
      if (await onAddProfessor(newProf)) setNewProf(EMPTY_PROF);
    } finally {
      setSavingProf(false);
    }
  };

  const submitStyle = async (e) => {
    e.preventDefault();
    if (savingStyle) return;
    setSavingStyle(true);
    try {
      if (await onAddStyle(newStyle)) setNewStyle(EMPTY_STYLE);
    } finally {
      setSavingStyle(false);
    }
  };

  return (
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel className="p-5">
        <SectionHeader icon={GraduationCap} title="إضافة دكتور جديد" />
        <form onSubmit={submitProfessor} className="mt-4 space-y-3">
          <input
            required
            placeholder="اسم الدكتور"
            aria-label="اسم الدكتور"
            value={newProf.name}
            onChange={(e) => setNewProf({ ...newProf, name: e.target.value })}
            className="form-control"
          />
          <select
            aria-label="الكلية"
            value={newProf.faculty_slug}
            onChange={(e) => setNewProf({ ...newProf, faculty_slug: e.target.value })}
            className="form-control"
          >
            <option value="medicine">الطب البشري</option>
            <option value="dentistry">طب الأسنان</option>
            <option value="pharmacy">الصيدلة</option>
          </select>
          <select
            required
            aria-label="المادة"
            value={newProf.subject}
            onChange={(e) => setNewProf({ ...newProf, subject: e.target.value })}
            className="form-control"
          >
            <option value="">اختر المادة...</option>
            {subjects
              .filter((s) => s.faculty_slug === newProf.faculty_slug)
              .map((s) => (
                <option key={s.id} value={s.name}>{s.name} (السنة {s.year})</option>
              ))}
          </select>
          <Button type="submit" variant="primary" size="sm" className="w-full" loading={savingProf} disabled={savingProf}>
            إضافة
          </Button>
        </form>
      </Panel>

      <Panel className="p-5">
        <SectionHeader icon={GraduationCap} title="إضافة أسلوب دكتور" />
        <form onSubmit={submitStyle} className="mt-4 space-y-3">
          <select
            required
            aria-label="الدكتور"
            value={newStyle.professor_id}
            onChange={(e) => setNewStyle({ ...newStyle, professor_id: e.target.value })}
            className="form-control"
          >
            <option value="">اختر الدكتور...</option>
            {professors.map((p) => (
              <option key={p.id} value={p.id}>{p.name} - {p.subject}</option>
            ))}
          </select>
          <textarea
            placeholder="طريقة الشرح"
            aria-label="طريقة الشرح"
            value={newStyle.explanation_style}
            onChange={(e) => setNewStyle({ ...newStyle, explanation_style: e.target.value })}
            className="form-control resize-y"
            rows="2"
          />
          <textarea
            placeholder="نمط الأسئلة"
            aria-label="نمط الأسئلة"
            value={newStyle.question_style}
            onChange={(e) => setNewStyle({ ...newStyle, question_style: e.target.value })}
            className="form-control resize-y"
            rows="2"
          />
          <textarea
            placeholder="نقاط التركيز"
            aria-label="نقاط التركيز"
            value={newStyle.focus_areas}
            onChange={(e) => setNewStyle({ ...newStyle, focus_areas: e.target.value })}
            className="form-control resize-y"
            rows="2"
          />
          <Button type="submit" variant="primary" size="sm" className="w-full" loading={savingStyle} disabled={savingStyle}>
            حفظ
          </Button>
        </form>
      </Panel>

      <div className="lg:col-span-2">
        <SectionHeader icon={GraduationCap} title={`قائمة الدكاترة (${professors.length})`} />
        <div className="mt-3 grid grid-cols-1 gap-2 md:grid-cols-2">
          {professors.map((p) => (
            <Panel key={p.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <div className="truncate text-sm font-semibold text-content">{p.name}</div>
                <div className="mt-0.5 truncate text-[11px] text-content-subtle">{p.subject} · {p.faculty_slug}</div>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => onEdit(p)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline"
                >
                  <Pencil size={12} /> تعديل
                </button>
                <button
                  type="button"
                  onClick={() => onDelete(p.id)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-danger hover:underline"
                >
                  <Trash2 size={12} /> حذف
                </button>
              </div>
            </Panel>
          ))}
          {professors.length === 0 && (
            <Panel className="p-8 text-center text-sm text-content-muted md:col-span-2">لا يوجد دكاترة مضافون بعد.</Panel>
          )}
        </div>
      </div>
    </div>
  );
}
