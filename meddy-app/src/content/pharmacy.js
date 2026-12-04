// pharmacy.js — منهج الصيدلة
export const pharmacyCurriculum = {
  faculty: 'pharmacy',
  label: 'الصيدلة',
  en: 'Pharmacy',
  tracks: [
    {
      id: 'usmle-1',
      label: 'أساسيات علم الأدوية',
      en: 'Pharmacology Basics',
      units: [
        {
          id: 'pharm', system: 'pharm', title: 'علم الأدوية',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['pharm-pharm-1'] },
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['pharm-pharm-2'] },
            { id: 'terms', title: 'المصطلحات', lessons: ['pharm-pharm-3'] },
          ],
        },
        {
          id: 'pk', system: 'pharm', title: 'الحرائك الدوائية',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['pharm-pk-1'] },
          ],
        },
        {
          id: 'safety', system: 'pharm', title: 'السلامة الدوائية',
          stages: [
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['pharm-safety-1'] },
          ],
        },
      ],
    },
  ],
};