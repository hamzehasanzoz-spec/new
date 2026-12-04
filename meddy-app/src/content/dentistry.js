// dentistry.js — منهج طب الأسنان
export const dentistryCurriculum = {
  faculty: 'dentistry',
  label: 'طب الأسنان',
  en: 'Dentistry',
  tracks: [
    {
      id: 'usmle-1',
      label: 'الأساسيات السريرية',
      en: 'Clinical Basics',
      units: [
        {
          id: 'dental', system: 'dental', title: 'طب الأسنان',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['dent-dental-1'] },
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['dent-dental-2'] },
          ],
        },
        {
          id: 'pharm', system: 'pharm', title: 'المخدرات الموضعية',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['dent-pharm-1'] },
          ],
        },
        {
          id: 'perio', system: 'dental', title: 'أمراض اللثة',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['dent-perio-1'] },
          ],
        },
        {
          id: 'endo', system: 'dental', title: 'علاج اللب',
          stages: [
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['dent-endo-1'] },
          ],
        },
      ],
    },
  ],
};