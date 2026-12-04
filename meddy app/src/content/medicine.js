// medicine.js — منهج الطب البشري (USMLE Step 1 & 2)
export const medicineCurriculum = {
  faculty: 'medicine',
  label: 'الطب البشري',
  en: 'Medicine',
  tracks: [
    {
      id: 'usmle-1',
      label: 'USMLE Step 1',
      en: 'Step 1',
      units: [
        {
          id: 'cardio', system: 'cardio', title: 'القلب والأوعية',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['med-cardio-1'] },
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['med-cardio-2'] },
          ],
        },
        {
          id: 'neuro', system: 'neuro', title: 'الأعصاب',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['med-neuro-1'] },
            { id: 'terms', title: 'المصطلحات', lessons: ['med-neuro-2'] },
          ],
        },
        {
          id: 'resp', system: 'resp', title: 'الجهاز التنفسي',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['med-resp-1'] },
          ],
        },
        {
          id: 'endo', system: 'endo', title: 'الغدد الصماء',
          stages: [
            { id: 'clinical', title: 'التطبيق السريري', lessons: ['med-endo-1'] },
          ],
        },
        {
          id: 'pharm', system: 'pharm', title: 'علم الأدوية',
          stages: [
            { id: 'foundations', title: 'التأسيس', lessons: ['med-pharm-1'] },
          ],
        },
      ],
    },
    {
      id: 'usmle-2',
      label: 'USMLE Step 2',
      en: 'Step 2',
      units: [
        {
          id: 'cardio', system: 'cardio', title: 'القلب والأوعية',
          stages: [
            { id: 'clinical', title: 'حالات سريرية', lessons: ['med-cardio-2'] },
          ],
        },
        {
          id: 'resp', system: 'resp', title: 'الجهاز التنفسي',
          stages: [
            { id: 'clinical', title: 'حالات سريرية', lessons: ['med-resp-1'] },
          ],
        },
        {
          id: 'endo', system: 'endo', title: 'الغدد الصماء',
          stages: [
            { id: 'clinical', title: 'حالات سريرية', lessons: ['med-endo-1'] },
          ],
        },
      ],
    },
  ],
};