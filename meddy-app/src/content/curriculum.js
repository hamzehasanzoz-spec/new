// curriculum.js — سجل المنهاج الجديد (المرحلة C)
// البنية: كلية → سنة (وحدة) → مادة (مرحلة) → جلسات
// المصدر النهائي لأسماء المواد هو قالب المنهاج (public/curriculum-template.html)
// ثم يُحوَّل إلى ACADEMIC_SUBJECTS أدناه. حالياً الطب/الأسنان/الصيدلة بلا مواد أكاديمية
// حتى تصل بيانات الكليات، بينما Step 1 / Step 2 والمواد التجريبية جاهزة من المحتوى الحالي.

import {
  HeartPulse, Brain, Wind, Activity, Droplets, Bone, Eye, Ear,
  Baby, ShieldPlus, Pill, Microscope, Stethoscope,
} from 'lucide-react';

export const FACULTIES = [
  { id: 'medicine', label: 'الطب البشري', en: 'Medicine', kind: 'academic', years: [1, 2, 3, 4, 5, 6] },
  { id: 'dentistry', label: 'طب الأسنان', en: 'Dentistry', kind: 'academic', years: [1, 2, 3, 4, 5] },
  { id: 'pharmacy', label: 'الصيدلة', en: 'Pharmacy', kind: 'academic', years: [1, 2, 3, 4, 5] },
];

export const TYPE_LABELS = {
  academic: 'أكاديمية',
  clinical: 'سريرية',
  mixed: 'مختلطة',
};

const ICON = {
  cardio: HeartPulse, renal: Droplets, resp: Wind, gi: Activity, endo: Activity,
  neuro: Brain, msk: Bone, heme: Droplets, micro: Microscope, pharm: Pill,
  preventive: ShieldPlus, dental: Stethoscope, peds: Baby, eye: Eye, ent: Ear,
};

function subject(base) {
  return {
    type: 'academic',
    system: null,
    topics: [],
    legacyLessons: [],
    questions: [],
    ...base,
    icon: base.icon || ICON[base.system] || Stethoscope,
  };
}

/* ═══════════════════════════════════════════════════════════════════════════
   ACADEMIC_SUBJECTS — تُملأ من قالب المنهاج بعد جمع أسماء المواد.
   الشكل: { medicine: { 1: [subject...], 2: [...] }, dentistry: {...}, ... }
   كل مادة: { id, ar, en, type, semester?, credits?, topics: [], notes? }
   ═══════════════════════════════════════════════════════════════════════════ */
export const ACADEMIC_SUBJECTS = {
  medicine: {},
  dentistry: {},
  pharmacy: {},
};

/* ── Step 1: حسب الأجهزة والأنظمة ─────────────────────────────────────────── */
export const STEP1_SUBJECTS = [
  subject({
    id: 'step1-cardiovascular', ar: 'القلب والأوعية', en: 'Cardiovascular', system: 'cardio',
    topics: ['Physiology', 'ECG', 'Heart failure', 'Valvular disease', 'Ischemic heart disease'],
    legacyLessons: ['med-cardio-1', 'med-cardio-2'],
  }),
  subject({
    id: 'step1-renal', ar: 'الكلية والجهاز البولي', en: 'Renal', system: 'renal',
    topics: ['GFR', 'Acid–base', 'Electrolytes', 'Glomerular disease', 'Dialysis'],
    legacyLessons: ['med-renal-1'],
  }),
  subject({
    id: 'step1-respiratory', ar: 'الجهاز التنفسي', en: 'Respiratory', system: 'resp',
    topics: ['Lung mechanics', 'ABG', 'Asthma', 'COPD', 'Pneumonia'],
    legacyLessons: ['med-resp-1'],
  }),
  subject({
    id: 'step1-gastrointestinal', ar: 'الجهاز الهضمي', en: 'Gastrointestinal', system: 'gi',
    topics: ['Digestion', 'Liver', 'Biliary', 'Peptic ulcer', 'Malabsorption'],
    legacyLessons: ['med-gi-1'],
  }),
  subject({
    id: 'step1-endocrine', ar: 'الغدد الصم', en: 'Endocrine', system: 'endo',
    topics: ['Thyroid', 'Diabetes', 'Adrenal', 'Pituitary', 'Calcium'],
    legacyLessons: ['med-endo-1'],
  }),
  subject({
    id: 'step1-neurology', ar: 'الجهاز العصبي', en: 'Neurology', system: 'neuro',
    topics: ['Neuroanatomy', 'Stroke', 'Seizures', 'Neuropathy', 'CNS infections'],
    legacyLessons: ['med-neuro-1', 'med-neuro-2'],
  }),
  subject({
    id: 'step1-msk', ar: 'العضلي الهيكلي', en: 'Musculoskeletal', system: 'msk',
    topics: ['Bones', 'Joints', 'Muscles', 'Osteoporosis', 'Arthritis'],
    legacyLessons: ['med-msk-1'],
  }),
  subject({
    id: 'step1-hematology', ar: 'الدم والأورام', en: 'Hematology & Oncology', system: 'heme',
    topics: ['Anemia', 'Coagulation', 'Leukemia', 'Lymphoma', 'Transfusion'],
    legacyLessons: ['med-heme-1'],
  }),
  subject({
    id: 'step1-reproductive', ar: 'الجهاز التناسلي', en: 'Reproductive', system: 'peds',
    topics: ['Embryology', 'Menstrual cycle', 'Pregnancy', 'Contraception', 'STIs'],
  }),
  subject({
    id: 'step1-behavioral', ar: 'العلوم السلوكية', en: 'Behavioral Science', system: 'neuro',
    topics: ['Development', 'Ethics', 'Biopsychosocial', 'Substance use', 'Doctor–patient'],
  }),
  subject({
    id: 'step1-biostat', ar: 'الإحصاء والوبائيات', en: 'Biostatistics & Epidemiology', system: 'preventive',
    topics: ['Study design', 'Sensitivity & specificity', 'P-value', 'Bias', 'Screening'],
  }),
  subject({
    id: 'step1-biochem', ar: 'الكيمياء الحيوية والوراثة', en: 'Biochemistry & Genetics', system: 'micro',
    topics: ['Metabolism', 'Vitamins', 'Enzymes', 'Inheritance', 'Molecular biology'],
  }),
  subject({
    id: 'step1-micro', ar: 'الأحياء الدقيقة والمناعة', en: 'Microbiology & Immunology', system: 'micro',
    topics: ['Bacteria', 'Viruses', 'Fungi', 'Immunity', 'Vaccines'],
    legacyLessons: ['med-micro-1'],
  }),
  subject({
    id: 'step1-pharmacology', ar: 'علم الأدوية', en: 'Pharmacology', system: 'pharm',
    topics: ['Pharmacokinetics', 'Autonomic drugs', 'Antimicrobials', 'Cardiovascular drugs', 'Toxicity'],
    legacyLessons: ['med-pharm-1'],
  }),
  subject({
    id: 'step1-pathology', ar: 'الباثولوجيا', en: 'Pathology', system: 'micro',
    topics: ['Cell injury', 'Inflammation', 'Neoplasia', 'Hemodynamics', 'Genetics'],
  }),
];

/* ── Step 2: حسب التخصصات السريرية ────────────────────────────────────────── */
export const STEP2_SUBJECTS = [
  subject({
    id: 'step2-internal', ar: 'الباطنة', en: 'Internal Medicine', type: 'clinical', system: 'cardio',
    topics: ['Cardiology', 'Endocrinology', 'Nephrology', 'Gastroenterology', 'Hematology'],
    legacyLessons: ['med-cardio-2', 'med-endo-1', 'med-renal-1', 'med-gi-1'],
  }),
  subject({
    id: 'step2-surgery', ar: 'الجراحة', en: 'Surgery', type: 'clinical', system: 'msk',
    topics: ['Pre-op', 'Post-op', 'Trauma', 'Abdomen', 'Wounds'],
    legacyLessons: ['med-msk-1'],
  }),
  subject({
    id: 'step2-pediatrics', ar: 'الأطفال', en: 'Pediatrics', type: 'clinical', system: 'peds',
    topics: ['Growth', 'Neonatology', 'Vaccines', 'Congenital', 'Pediatric emergencies'],
  }),
  subject({
    id: 'step2-obgyn', ar: 'النساء والتوليد', en: 'Obstetrics & Gynecology', type: 'clinical', system: 'peds',
    topics: ['Pregnancy', 'Labor', 'Bleeding', 'Infertility', 'Gynecologic oncology'],
  }),
  subject({
    id: 'step2-psychiatry', ar: 'الطب النفسي', en: 'Psychiatry', type: 'clinical', system: 'neuro',
    topics: ['Mood disorders', 'Psychosis', 'Anxiety', 'Substance use', 'Therapy'],
  }),
  subject({
    id: 'step2-neurology', ar: 'الأعصاب', en: 'Neurology', type: 'clinical', system: 'neuro',
    topics: ['Stroke', 'Epilepsy', 'Headache', 'Neuromuscular', 'Dementia'],
    legacyLessons: ['med-neuro-1', 'med-neuro-2'],
  }),
  subject({
    id: 'step2-family', ar: 'طب الأسرة', en: 'Family Medicine', type: 'clinical', system: 'preventive',
    topics: ['Screening', 'Chronic care', 'Prevention', 'Counseling', 'Home care'],
    legacyLessons: ['med-preventive-1'],
  }),
  subject({
    id: 'step2-emergency', ar: 'الطوارئ', en: 'Emergency Medicine', type: 'clinical', system: 'cardio',
    topics: ['ABCDE', 'Shock', 'Trauma', 'Toxicology', 'Airway'],
    legacyLessons: ['med-cardio-2', 'med-renal-1'],
  }),
  subject({
    id: 'step2-dermatology', ar: 'الجلدية', en: 'Dermatology', type: 'clinical', system: 'dental',
    topics: ['Rashes', 'Infections', 'Skin tumors', 'Autoimmune', 'Therapy'],
  }),
  subject({
    id: 'step2-preventive', ar: 'الطب الوقائي', en: 'Preventive Medicine', type: 'clinical', system: 'preventive',
    topics: ['Vaccines', 'Screening', 'Epidemiology', 'Health policy', 'Occupational health'],
    legacyLessons: ['med-preventive-1'],
  }),
];

/* ── المحتوى التجريبي الحالي (يختفي تلقائياً عند وصول المنهاج الحقيقي) ─────── */
const DENTISTRY_LEGACY = [
  subject({ id: 'legacy-dent-basics', ar: 'أساسيات طب الأسنان', en: 'Dental Basics', system: 'dental', legacyLessons: ['dent-dental-1', 'dent-dental-2'] }),
  subject({ id: 'legacy-dent-anesthesia', ar: 'التخدير الموضعي', en: 'Local Anesthesia', system: 'pharm', legacyLessons: ['dent-pharm-1'] }),
  subject({ id: 'legacy-dent-perio', ar: 'أمراض اللثة', en: 'Periodontics', system: 'dental', legacyLessons: ['dent-perio-1'] }),
  subject({ id: 'legacy-dent-endo', ar: 'علاج اللب', en: 'Endodontics', system: 'dental', legacyLessons: ['dent-endo-1'] }),
];

const PHARMACY_LEGACY = [
  subject({ id: 'legacy-pharm-basics', ar: 'أساسيات علم الأدوية', en: 'Pharmacology Basics', system: 'pharm', legacyLessons: ['pharm-pharm-1', 'pharm-pharm-2', 'pharm-pharm-3'] }),
  subject({ id: 'legacy-pharm-pk', ar: 'الحرائك الدوائية', en: 'Pharmacokinetics', system: 'pharm', legacyLessons: ['pharm-pk-1'] }),
  subject({ id: 'legacy-pharm-safety', ar: 'السلامة الدوائية', en: 'Drug Safety', system: 'pharm', legacyLessons: ['pharm-safety-1'] }),
];

/* ── تجميع المسارات ───────────────────────────────────────────────────────── */

function academicSubjectsFor(facultyId, year) {
  const byYear = ACADEMIC_SUBJECTS[facultyId] || {};
  const list = byYear[year] || [];
  return list.map((s) => subject({
    ...s,
    id: s.id || `${facultyId}-y${year}-${(s.en || '').toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    faculty: facultyId,
    year,
  }));
}

function yearUnits(faculty) {
  return faculty.years.map((y) => ({
    id: `${faculty.id}-y${y}`,
    year: y,
    title: `السنة ${y}`,
    subtitle: `المواد الدراسية — السنة ${y}`,
    subjects: academicSubjectsFor(faculty.id, y),
  }));
}

export function getFaculty(facultyId) {
  return FACULTIES.find((f) => f.id === facultyId) || FACULTIES[0];
}

/** كل مسارات الكلية: السنوات + Step 1/2 (للطب) أو المحتوى التجريبي */
export function getFacultyTracks(facultyId) {
  const faculty = getFaculty(facultyId);
  const tracks = [{
    id: `${faculty.id}-years`,
    label: 'السنوات',
    en: 'Academic Years',
    kind: 'years',
    units: yearUnits(faculty),
  }];

  if (faculty.id === 'medicine') {
    tracks.push({
      id: 'step1', label: 'أساسي', en: 'USMLE Step 1', kind: 'path',
      units: [{ id: 'step1', year: 0, title: 'العلوم الأساسية', subtitle: 'حسب الأجهزة والأنظمة', subjects: STEP1_SUBJECTS.map((s) => ({ ...s, faculty: 'medicine' })) }],
    });
    tracks.push({
      id: 'step2', label: 'سريري', en: 'USMLE Step 2', kind: 'path',
      units: [{ id: 'step2', year: 0, title: 'العلوم السريرية', subtitle: 'حسب التخصصات السريرية', subjects: STEP2_SUBJECTS.map((s) => ({ ...s, faculty: 'medicine' })) }],
    });
  } else {
    const legacy = faculty.id === 'dentistry' ? DENTISTRY_LEGACY : PHARMACY_LEGACY;
    tracks.push({
      id: `${faculty.id}-legacy`, label: 'محتوى تجريبي', en: 'Provisional', kind: 'legacy',
      units: [{ id: `${faculty.id}-legacy`, year: 0, title: 'محتوى تجريبي', subtitle: 'مواد مبدئية لحين اكتمال المنهاج', subjects: legacy.map((s) => ({ ...s, faculty: faculty.id })) }],
    });
  }

  return tracks;
}

/** أول مسار يحتوي مواد فعلية (وإلا أول مسار) */
export function getDefaultTrack(facultyId) {
  const tracks = getFacultyTracks(facultyId);
  return tracks.find((tr) => tr.units.some((u) => u.subjects.length > 0)) || tracks[0];
}

export function trackSubjectCount(track) {
  return track.units.reduce((acc, u) => acc + u.subjects.length, 0);
}

export function findSubject(facultyId, subjectId) {
  const tracks = getFacultyTracks(facultyId);
  for (const tr of tracks) {
    for (const u of tr.units) {
      const found = u.subjects.find((s) => s.id === subjectId);
      if (found) return found;
    }
  }
  return null;
}

/** تهيئة المادة: شرح مختصر + محاور. تُستخدم في بداية كل مادة. */
export function getPrimer(subject) {
  if (!subject) return null;
  const topics = subject.topics || [];
  const focus = topics.length
    ? `هذه المادة تغطي ${topics.slice(0, 3).join('، ')}${topics.length > 3 ? ' وغيرها' : ''}.`
    : 'ستبدأ هذه المادة بشرح مختصر للمصطلحات الأساسية.';
  const intro = subject.primer
    || `${focus} سنبدأ بمصطلحات سريعة ثم جلسات قصيرة من 8–12 سؤالاً، والنجاح 60%.`;
  return {
    intro,
    topics,
    tip: subject.type === 'clinical'
      ? 'ركّز على الخطوات التشخيصية أولاً، ثم العلاج والمضاعفات.'
      : 'افهم المفهوم قبل الحفظ: كل سؤال في الجلسة مرتبط بمحور من المحاور أعلاه.',
  };
}

export { ICON };
