import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeft, Clock, FlaskConical, AlertTriangle, CheckCircle2, FileText, Send, RotateCcw } from 'lucide-react';
import Card from '../../components/ui/Card';
import Button from '../../components/ui/Button';
import { DAILY_CASE, maxScoreFor } from '../data/dailyChallengeAr';
import { saveGameResult, hasPlayedToday } from '../lib/store';
import { toast } from '../../lib/toast';

const CASE = DAILY_CASE;
const MAX_SCORE = maxScoreFor(CASE);

export default function DailyChallenge({ session, profile, onBack }) {
  const userId = session?.user?.id;
  const [nodeId, setNodeId] = useState(CASE.startNode);
  const [decisions, setDecisions] = useState([]); // {nodeId, choiceId, points, delays}
  const [orders, setOrders] = useState({}); // testId -> readyAt(ms)
  const [seen, setSeen] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [note, setNote] = useState('');
  const [diagnosis, setDiagnosis] = useState(null);
  const [plan, setPlan] = useState(null);
  const [finished, setFinished] = useState(false);
  const [playedToday, setPlayedToday] = useState(false);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (userId) hasPlayedToday(userId, 'daily').then(setPlayedToday);
  }, [userId]);

  const delaysCount = decisions.filter((d) => d.delays).length;
  const events = CASE.deterioration.filter((e) => delaysCount >= e.at);
  const penalty = events.reduce((s, e) => s + (e.penalty || 0), 0);

  const score = useMemo(() => {
    let s = decisions.reduce((sum, d) => sum + d.points, 0);
    if (finished) {
      s += diagnosis?.points || 0;
      s += plan?.points || 0;
      s += penalty;
    }
    return Math.max(0, s);
  }, [decisions, finished, diagnosis, plan, penalty]);

  const node = CASE.nodes[nodeId];

  const choose = (choice) => {
    setDecisions((prev) => [...prev, { nodeId, choiceId: choice.id, points: choice.points, delays: !!choice.delays }]);
    setNodeId(choice.next);
  };

  const orderTest = (testId) => {
    if (orders[testId]) return;
    const eta = CASE.tests[testId]?.etaSeconds || 60;
    setOrders((prev) => ({ ...prev, [testId]: Date.now() + eta * 1000 }));
  };

  const openResult = (testId) => {
    setSeen((prev) => (prev.includes(testId) ? prev : [...prev, testId]));
  };

  const submitFinal = async () => {
    if (!diagnosis || !plan) {
      toast.warning('اختر التشخيص والخطة أولاً');
      return;
    }
    setFinished(true);
    setSaving(true);
    const xp = Math.round((score / MAX_SCORE) * 150);
    await saveGameResult(userId, { mode: 'daily', score, maxScore: MAX_SCORE, xp, meta: { caseId: CASE.id } });
    setSaving(false);
    setPlayedToday(true);
    toast.success('تم حفظ نتيجة التحدي اليومي');
  };

  const restart = () => {
    setNodeId(CASE.startNode);
    setDecisions([]);
    setOrders({});
    setSeen([]);
    setNote('');
    setDiagnosis(null);
    setPlan(null);
    setFinished(false);
  };

  if (finished) {
    const pct = Math.round((score / MAX_SCORE) * 100);
    return (
      <div className="max-w-3xl mx-auto space-y-5" dir="rtl">
        <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> رجوع</Button>
        <Card variant="elevated" className="p-6 text-center">
          <div className="text-5xl font-extrabold text-brand mb-2">{pct}%</div>
          <p className="text-content-muted mb-1">النتيجة: {score} من {MAX_SCORE}</p>
          <p className="text-sm text-content-subtle">+{Math.round((score / MAX_SCORE) * 150)} XP</p>
        </Card>

        <Card variant="elevated" className="p-6 space-y-4">
          <h3 className="font-bold text-content">مراجعة القرارات</h3>
          {decisions.map((d, i) => {
            const n = CASE.nodes[d.nodeId];
            const c = n?.choices.find((x) => x.id === d.choiceId);
            return (
              <div key={i} className="border-b border-border pb-3">
                <p className="text-xs text-content-subtle mb-1">{n?.title}</p>
                <p className="text-sm text-content mb-1">{c?.label}</p>
                <p className="text-xs text-content-muted">{c?.rationale}</p>
              </div>
            );
          })}
          <div className="border-b border-border pb-3">
            <p className="text-xs text-content-subtle mb-1">التشخيص النهائي</p>
            <p className="text-sm text-content mb-1">{CASE.final.diagnoses.find((x) => x.id === diagnosis?.id)?.label}</p>
            <p className="text-xs text-content-muted">{diagnosis?.rationale}</p>
          </div>
          <div>
            <p className="text-xs text-content-subtle mb-1">الخطة</p>
            <p className="text-sm text-content mb-1">{CASE.final.plans.find((x) => x.id === plan?.id)?.label}</p>
            <p className="text-xs text-content-muted">{plan?.rationale}</p>
          </div>
        </Card>

        <div className="flex gap-3">
          <Button variant="outline" onClick={restart}><RotateCcw size={16} /> إعادة</Button>
          <Button variant="primary" onClick={onBack}>العودة للألعاب</Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-4" dir="rtl">
      <Button variant="ghost" size="sm" onClick={onBack}><ArrowLeft size={16} /> الألعاب</Button>

      {/* الرأس */}
      <Card variant="elevated" className="p-5">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div>
            <h1 className="text-lg font-bold text-content">{CASE.title}</h1>
            <p className="text-sm text-content-muted">{CASE.subtitle}</p>
          </div>
          <div className="flex items-center gap-2 text-xs text-content-subtle">
            <Clock size={14} /> {playedToday ? 'لعبت اليوم ✓' : 'تحدي اليوم'}
          </div>
        </div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="space-y-4 md:col-span-2">
          {/* الحالة */}
          <Card variant="elevated" className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-content">
              <FileText size={18} className="text-brand" />
              <span className="font-bold">{CASE.vignette.name} — {CASE.vignette.age} سنة — {CASE.vignette.sex}</span>
            </div>
            <p className="text-sm text-content leading-relaxed">{CASE.vignette.presentation}</p>
            <ul className="text-xs text-content-muted list-disc pr-5 space-y-0.5">
              {CASE.vignette.history.map((h, i) => <li key={i}>{h}</li>)}
            </ul>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
              {CASE.vignette.vitals.map((v, i) => (
                <div key={i} className="bg-surface-soft rounded-lg px-3 py-2">
                  <p className="text-[10px] text-content-subtle">{v.label}</p>
                  <p className="text-sm font-bold text-content">{v.value}</p>
                </div>
              ))}
            </div>
            <p className="text-xs text-content-muted">{CASE.vignette.exam}</p>
          </Card>

          {/* أحداث التدهور */}
          {events.map((e) => (
            <div key={e.id} className="rounded-xl border border-danger/40 bg-danger/10 px-4 py-3">
              <p className="inline-flex items-center gap-1.5 text-[10px] uppercase text-danger font-bold"><AlertTriangle size={12} /> {e.title}</p>
              <p className="mt-1 text-[13px] text-content leading-relaxed">{e.text}</p>
            </div>
          ))}

          {/* القرار أو التقديم النهائي */}
          {nodeId === 'final' ? (
            <Card variant="elevated" className="p-5 space-y-4">
              <h3 className="font-bold text-content">{CASE.final.prompt}</h3>
              <div>
                <p className="text-xs font-semibold text-content-muted mb-2">التشخيص</p>
                <div className="space-y-2">
                  {CASE.final.diagnoses.map((d) => (
                    <button key={d.id} type="button" onClick={() => setDiagnosis(d)}
                      className={`w-full text-start px-4 py-2.5 rounded-xl border text-sm transition-all ${diagnosis?.id === d.id ? 'bg-brand/10 border-brand text-brand' : 'border-border text-content-muted hover:bg-surface'}`}>
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>
              <div>
                <p className="text-xs font-semibold text-content-muted mb-2">الخطة</p>
                <div className="space-y-2">
                  {CASE.final.plans.map((p) => (
                    <button key={p.id} type="button" onClick={() => setPlan(p)}
                      className={`w-full text-start px-4 py-2.5 rounded-xl border text-sm transition-all ${plan?.id === p.id ? 'bg-brand/10 border-brand text-brand' : 'border-border text-content-muted hover:bg-surface'}`}>
                      {p.label}
                    </button>
                  ))}
                </div>
              </div>
              <Button variant="primary" onClick={submitFinal} disabled={saving} loading={saving} fullWidth>
                <Send size={16} /> تسليم الحالة
              </Button>
            </Card>
          ) : node ? (
            <Card variant="elevated" className="p-5 space-y-3">
              <h3 className="font-bold text-content">{node.title}</h3>
              <p className="text-sm text-content leading-relaxed">{node.prompt}</p>
              <div className="space-y-2">
                {node.choices.map((c) => (
                  <button key={c.id} type="button" onClick={() => choose(c)}
                    className="w-full text-start px-4 py-3 rounded-xl border border-border text-sm text-content hover:bg-brand/5 hover:border-brand/40 transition-all">
                    {c.label}
                  </button>
                ))}
              </div>
            </Card>
          ) : null}
        </div>

        {/* اللوحة الجانبية: الفحوصات + الملاحظة */}
        <div className="space-y-4">
          <Card variant="elevated" className="p-4">
            <div className="flex items-center gap-2 mb-3">
              <FlaskConical size={16} className="text-brand" />
              <span className="font-bold text-sm text-content">الفحوصات</span>
            </div>
            <div className="space-y-2">
              {Object.values(CASE.tests).map((t) => {
                const readyAt = orders[t.id];
                const ready = readyAt && now >= readyAt;
                const remaining = readyAt ? Math.max(0, Math.ceil((readyAt - now) / 1000)) : t.etaSeconds;
                return (
                  <div key={t.id} className="border border-border rounded-lg p-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-content">{t.name}</span>
                      {!readyAt && (
                        <button onClick={() => orderTest(t.id)} className="text-[11px] text-brand font-semibold hover:underline">طلب</button>
                      )}
                      {readyAt && !ready && <span className="text-[11px] text-content-subtle">{remaining}ث</span>}
                      {ready && (
                        <button onClick={() => openResult(t.id)} className="text-[11px] text-accent font-semibold hover:underline inline-flex items-center gap-1">
                          <CheckCircle2 size={12} /> {seen.includes(t.id) ? 'عرض' : 'نتيجة'}
                        </button>
                      )}
                    </div>
                    {ready && seen.includes(t.id) && (
                      <div className="mt-2 text-[11px] text-content-muted space-y-1">
                        <p className="text-content">{t.result}</p>
                        <p>{t.finding}</p>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>

          <Card variant="elevated" className="p-4">
            <p className="text-xs font-semibold text-content-muted mb-2">ملاحظة سريرية</p>
            <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={3}
              placeholder="اكتب ملاحظاتك..."
              className="w-full bg-surface-soft border border-border rounded-lg px-3 py-2 text-sm text-content resize-none focus:outline-none focus:border-brand" />
          </Card>
        </div>
      </div>
    </div>
  );
}