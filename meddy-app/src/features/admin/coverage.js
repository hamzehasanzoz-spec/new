// coverage.js — حساب تغطية المنهاج لكل كلية/سنة/مادة/محور.
// المصدر: أسئلة المنهاج في المستودع (منشورة) + الأسئلة المحلية (مسودة/مراجعة/منشورة).
import { getFaculty, getFacultyTracks, getPrimer } from '../../content/curriculum';
import { poolForSubject } from '../learn/sessions';
import { getQuestions } from './contentStore';

// الحد الأدنى المطلوب لكل مادة: 8 جلسات × 8 أسئلة.
export const REQUIRED_PER_SUBJECT = 64;

function pct(part, whole) {
  if (!whole) return 0;
  return Math.min(100, Math.round((part / whole) * 100));
}

function countTypes(list) {
  const out = {};
  list.forEach((q) => {
    const t = q.type || 'mcq';
    out[t] = (out[t] || 0) + 1;
  });
  return out;
}

function subjectCoverage(subject, localQuestions) {
  const repo = poolForSubject(subject);
  const local = localQuestions.filter((q) => q.subjectId === subject.id);
  const inReview = local.filter((q) => q.status === 'review').length;
  const drafts = local.filter((q) => q.status === 'draft').length;
  const publishedLocal = local.filter((q) => q.status === 'published');
  const published = repo.length + publishedLocal.length;
  const authored = repo.length + local.length;
  const all = [...repo, ...local];

  const primer = getPrimer(subject);
  const topicNames = Array.isArray(primer?.topics) && primer.topics.length ? primer.topics : ['عام'];
  const topicRequired = Math.ceil(REQUIRED_PER_SUBJECT / topicNames.length);

  const topicMap = new Map();
  topicNames.forEach((t) => topicMap.set(t, { topic: t, authored: 0, published: 0, required: topicRequired }));
  all.forEach((q) => {
    const t = q.topic || 'عام';
    if (!topicMap.has(t)) topicMap.set(t, { topic: t, authored: 0, published: 0, required: topicRequired });
    const row = topicMap.get(t);
    row.authored += 1;
    if (repo.some((r) => r.id === q.id) || q.status === 'published') row.published += 1;
  });

  return {
    id: subject.id,
    ar: subject.ar,
    en: subject.en,
    type: subject.type,
    system: subject.system,
    required: REQUIRED_PER_SUBJECT,
    authored,
    inReview,
    drafts,
    published,
    pct: pct(published, REQUIRED_PER_SUBJECT),
    gap: Math.max(0, REQUIRED_PER_SUBJECT - published),
    types: countTypes(all),
    sources: all.filter((q) => q.source).length,
    sourcePct: pct(all.filter((q) => q.source).length, all.length),
    topics: Array.from(topicMap.values()).map((t) => ({ ...t, pct: pct(t.published, t.required) })),
  };
}

export function buildCoverage(faculty) {
  const tracks = getFacultyTracks(faculty);
  const localQuestions = getQuestions();
  const units = [];
  const totals = { subjects: 0, required: 0, authored: 0, inReview: 0, published: 0, sources: 0, questions: 0 };

  tracks.forEach((track) => {
    track.units.forEach((unit) => {
      const subjects = (unit.subjects || []).map((s) => subjectCoverage(s, localQuestions));
      if (!subjects.length) return;
      const unitRow = {
        id: unit.id,
        title: unit.title,
        year: unit.year,
        trackId: track.id,
        trackLabel: track.label,
        subjects,
      };
      units.push(unitRow);
      subjects.forEach((s) => {
        totals.subjects += 1;
        totals.required += s.required;
        totals.authored += s.authored;
        totals.inReview += s.inReview;
        totals.published += s.published;
        totals.sources += s.sources;
        totals.questions += s.authored;
      });
    });
  });

  totals.pct = pct(totals.published, totals.required);
  totals.sourcePct = pct(totals.sources, totals.questions);
  return { faculty, facultyDef: getFaculty(faculty), units, totals };
}

/** ملخص لكل الكليات — لبطاقات النظرة العامة. */
export function buildAllFacultiesCoverage() {
  return ['medicine', 'dentistry', 'pharmacy'].map((f) => {
    const c = buildCoverage(f);
    return { id: f, label: c.facultyDef.label, ...c.totals };
  });
}
