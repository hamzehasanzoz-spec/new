// lessons.js — بنك دروس USMLE-style (عربي + مصطلحات إنجليزية)
// مصادر: محتوى عام/مفتوح، مُعاد صياغته لأغراض تعليمية.
// نوع الدرس: mcq | terms | vignette

export const LESSONS = {
  // ═══ الطب البشري — USMLE Step 1 ═══
  'med-cardio-1': {
    id: 'med-cardio-1', type: 'mcq', system: 'cardio', title: 'أساسيات القلب', xp: 20,
    payload: {
      prompt: 'ما هو المسار الطبيعي للجهد الكهربائي في القلب؟',
      options: ['العقدة الجيبية → العقدة الأذينية البطينية → حزمة هيز', 'العقدة الأذينية البطينية → العقدة الجيبية → حزمة هيز', 'حزمة هيز → العقدة الجيبية → العقدة الأذينية البطينية', 'العقدة الجيبية → حزمة هيز → العقدة الأذينية البطينية'],
      answer: 0,
      explanation: 'يبدأ النبض من العقدة الجيبية (SA node) ثم العقدة الأذينية البطينية (AV node) ثم حزمة هيز (Bundle of His) ومنها إلى ألياف بوركنجي.',
    },
  },
  'med-cardio-2': {
    id: 'med-cardio-2', type: 'vignette', system: 'cardio', title: 'حالة سريرية: ألم صدر', xp: 30,
    payload: {
      prompt: 'رجل في السادسة والخمسين يعاني من ألم صدري ضاغط ينتشر إلى الذراع اليسرى مع تعرق. تخطيط القلب (ECG) يُظهر ارتفاع ST في التجاويف II و III و aVF. ما التشخيص؟',
      options: ['احتشاء عضلة القلب السفلي (Inferior STEMI)', 'احتشاء أمامي (Anterior STEMI)', 'التهاب التامور (Pericarditis)', 'انسداد رئوي (PE)'],
      answer: 0,
      explanation: 'ارتفاع ST في التجاويف السفلية (II, III, aVF) يشير إلى احتشاء سفلي غالباً بسبب انسداد الشريان التاجي الأيمن (RCA).',
    },
  },
  'med-neuro-1': {
    id: 'med-neuro-1', type: 'mcq', system: 'neuro', title: 'أساسيات الأعصاب', xp: 20,
    payload: {
      prompt: 'أي عصب قحفي يتحكم في عضلات المضغ؟',
      options: ['العصب الثلاثي (CN V)', 'العصب الوجهي (CN VII)', 'العصب البلعومي اللساني (CN IX)', 'العصب المبهم (CN X)'],
      answer: 0,
      explanation: 'العصب الثلاثي (Trigeminal, CN V) مسؤول عن الإحساس بالوجه والتحكم في عضلات المضغ.',
    },
  },
  'med-neuro-2': {
    id: 'med-neuro-2', type: 'terms', system: 'neuro', title: 'مصطلحات: السكتة', xp: 15,
    payload: {
      cards: [
        { term: 'Ischemic stroke', def: 'سكتة إقفارية — انسداد وعاء دموي' },
        { term: 'Hemorrhagic stroke', def: 'سكتة نزفية — تمزق وعاء دموي' },
        { term: 'Aphasia', def: 'فقدان القدرة على الكلام' },
        { term: 'Hemiparesis', def: 'ضعف نصفي في أحد جانبي الجسم' },
      ],
    },
  },
  'med-resp-1': {
    id: 'med-resp-1', type: 'mcq', system: 'resp', title: 'الالتهاب الرئوي', xp: 20,
    payload: {
      prompt: 'ما أكثر مسبب للالتهاب الرئوي المكتسب من المجتمع (CAP)؟',
      options: ['Streptococcus pneumoniae', 'Mycoplasma pneumoniae', 'Legionella pneumophila', 'Klebsiella pneumoniae'],
      answer: 0,
      explanation: 'المكورات الرئوية (S. pneumoniae) هي السبب الأكثر شيوعاً للالتهاب الرئوي المكتسب من المجتمع.',
    },
  },
  'med-endo-1': {
    id: 'med-endo-1', type: 'vignette', system: 'endo', title: 'حالة: فرط نشاط الغدة', xp: 30,
    payload: {
      prompt: 'امرأة في التاسعة والعشرين تعاني من فقدان وزن رغم شهية جيدة، خفقان، ورعشة. الفحص يُظهر درقاً منتشراً وبروز العينين. TSH منخفض و free T4 مرتفع. ما التشخيص؟',
      options: ['مرض غريفز (Graves\' disease)', 'قصور الغدة الدرقية', 'التهاب الغدة الدرقية هاشيموتو', 'متلازمة التغذية المفرطة'],
      answer: 0,
      explanation: 'الثالوث (فقدان وزن + درق منتشر + علامات العين) مع TSH منخفض و free T4 مرتفع وأجسام مضادة لمستقبلات TSH هو مرض غريفز.',
    },
  },
  'med-pharm-1': {
    id: 'med-pharm-1', type: 'mcq', system: 'pharm', title: 'مبادئ علم الأدوية', xp: 20,
    payload: {
      prompt: 'ما آلية عمل مثبطات الإنزيم المحول للأنجيوتنسين (ACE inhibitors)؟',
      options: ['تثبيط تحويل الأنجيوتنسين I إلى II', 'حجب مستقبلات الأنجيوتنسين II', 'تثبيط فسفوديستراز', 'تنشيط مستقبلات بيتا'],
      answer: 0,
      explanation: 'مثبطات ACE تمنع الإنزيم المحول من تحويل الأنجيوتنسين I إلى الأنجيوتنسين II المضيّق للأوعية.',
    },
  },

  // ═══ طب الأسنان ═══
  'dent-dental-1': {
    id: 'dent-dental-1', type: 'mcq', system: 'dental', title: 'أساسيات طب الأسنان', xp: 20,
    payload: {
      prompt: 'ما أقدم علامة سريرية مرئية لتسوس الأسنان (dental caries)؟',
      options: ['بقعة بيضاء (white spot lesion)', 'تجويف واضح (cavitation)', 'انكشاف اللب (pulpal exposure)', 'إشعاع حول القمة (periapical radiolucency)'],
      answer: 0,
      explanation: 'نزع المعادن (demineralization) يظهر أولاً كبقعة بيضاء طباشيرية قبل انهيار السطح.',
    },
  },
  'dent-dental-2': {
    id: 'dent-dental-2', type: 'vignette', system: 'dental', title: 'حالة: تورم وجه', xp: 30,
    payload: {
      prompt: 'رجل في الثامنة والخمسين يعاني من تورم سريع الانتشار تحت جانبي الفك، صوت مكتوم، وصعوبة في البلع مع حمى. ما التشخيص؟',
      options: ['لودفيغ أنجينا (Ludwig\'s angina)', 'التهاب حول القمة (Pericoronitis)', 'التهاب الجيب (Sinusitis)', 'التهاب العصب الثلاثي'],
      answer: 0,
      explanation: 'تورم ثنائي تحت الفك مع ارتفاع أرضية الفم وتساقط اللعاب هو لودفيغ أنجينا — حالة طارئة تهدد مجرى الهواء.',
    },
  },
  'dent-pharm-1': {
    id: 'dent-pharm-1', type: 'mcq', system: 'pharm', title: 'مخدر الأسنان الموضعي', xp: 20,
    payload: {
      prompt: 'ما المخدر الموضعي الأكثر استخداماً روتينياً في طب الأسنان؟',
      options: ['ليدوكائين 2% مع أدرينالين 1:100,000', 'بوفيباكائين 0.5%', 'أرتيكائين 4%', 'بريلوكائين 3%'],
      answer: 0,
      explanation: 'الليدوكائين 2% مع الأدرينالين هو المعيار: بدء سريع، عمق موثوق، وتضييق وعائي.',
    },
  },

  // ═══ الصيدلة ═══
  'pharm-pharm-1': {
    id: 'pharm-pharm-1', type: 'mcq', system: 'pharm', title: 'تفاعلات الأدوية', xp: 20,
    payload: {
      prompt: 'أي ستاتين يحمل أكبر عبء من تفاعلات CYP3A4 الدوائية؟',
      options: ['سيمفاستاتين (Simvastatin)', 'روسوفاستاتين (Rosuvastatin)', 'برافاستاتين (Pravastatin)', 'فلوفاستاتين (Fluvastatin)'],
      answer: 0,
      explanation: 'السيمفاستاتين يُستقلب بكثافة عبر CYP3A4، لذا ترفع مثبطاته مثل الكلاريثروميسين مستوياته بشكل حاد.',
    },
  },
  'pharm-pharm-2': {
    id: 'pharm-pharm-2', type: 'vignette', system: 'pharm', title: 'حالة: INR مرتفع', xp: 30,
    payload: {
      prompt: 'رجل في الثانية والسبعين مستقر على الوارفارين بدأ التريميثوبريم لعدوى بولية. بعد ثلاثة أيام INR = 6.1. ما الآلية؟',
      options: ['التريميثوبريم يثبط CYP2C9 فيبطئ استقلاب الوارفارين', 'التريميثوبريم يحفز CYP2C9', 'التريميثوبريم يزيد تجمع الصفائح', 'لا يوجد تفاعل'],
      answer: 0,
      explanation: 'التريميثوبريم يثبط CYP2C9 ويزاحم ربط البروتين، فيرتفع تركيز الوارفارين والـ INR بسرعة.',
    },
  },
  'pharm-pharm-3': {
    id: 'pharm-pharm-3', type: 'terms', system: 'pharm', title: 'مصطلحات: السلامة الدوائية', xp: 15,
    payload: {
      cards: [
        { term: 'Bioavailability', def: 'التوافر الحيوي — نسبة الدواء التي تصل للدورة الدموية' },
        { term: 'Half-life', def: 'نصف العمر — زمن انخفاض التركيز للنصف' },
        { term: 'Therapeutic index', def: 'المؤشر العلاجي — هامش الأمان بين الجرعة السامة والفعالة' },
        { term: 'First-pass effect', def: 'تأثير العبور الأول — استقلاب الدواء قبل وصوله للدورة' },
      ],
    },
  },
};

export function getLesson(id) {
  return LESSONS[id] || null;
}