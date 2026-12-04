// تحويل كلية المستخدم إلى مسار اللعبة
export function facultyToTrack(profile) {
  const f = profile?.faculty_slug;
  if (f === 'pharmacy') return 'pharmacy';
  if (f === 'dentistry' || f === 'dental') return 'dental';
  return 'medicine';
}

export const TRACK_LABELS = {
  medicine: 'الطب',
  pharmacy: 'الصيدلة',
  dental: 'طب الأسنان',
};