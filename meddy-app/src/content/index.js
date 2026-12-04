// index.js — فهرس المحتوى والمناهج للكليات الثلاث
import { medicineCurriculum } from './medicine';
import { dentistryCurriculum } from './dentistry';
import { pharmacyCurriculum } from './pharmacy';
import { LESSONS, getLesson } from './lessons';
import { SYSTEMS, getSystem } from './systems';

export const CURRICULA = {
  medicine: medicineCurriculum,
  dentistry: dentistryCurriculum,
  pharmacy: pharmacyCurriculum,
};

export const FACULTIES = Object.values(CURRICULA).map((c) => ({
  id: c.faculty,
  label: c.label,
  en: c.en,
}));

export function getCurriculum(faculty) {
  return CURRICULA[faculty] || CURRICULA.medicine;
}

/** تحويل faculty_slug القادم من الملف الشخصي إلى كلية من المحتوى */
export function facultySlugToKey(slug) {
  if (slug === 'pharmacy') return 'pharmacy';
  if (slug === 'dentistry' || slug === 'dental') return 'dentistry';
  return 'medicine';
}

export function getTrack(curriculum, trackId) {
  return curriculum.tracks.find((t) => t.id === trackId) || curriculum.tracks[0];
}

export function getUnit(track, unitId) {
  return track.units.find((u) => u.id === unitId) || track.units[0];
}

export function getStage(unit, stageId) {
  return unit.stages.find((s) => s.id === stageId) || unit.stages[0];
}

/** قائمة مسطّحة بكل الدروس في مسار (track) بالترتيب */
export function flattenTrackLessons(track) {
  const out = [];
  track.units.forEach((u) => {
    u.stages.forEach((s) => {
      s.lessons.forEach((lessonId) => {
        const lesson = getLesson(lessonId);
        if (lesson) out.push({ unitId: u.id, unitTitle: u.title, stageId: s.id, stageTitle: s.title, lesson });
      });
    });
  });
  return out;
}

export { LESSONS, getLesson, SYSTEMS, getSystem };