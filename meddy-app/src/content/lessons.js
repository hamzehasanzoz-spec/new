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
  // ═══ الطب البشري — أنظمة إضافية ═══
  'med-gi-1': {
    id: 'med-gi-1', type: 'mcq', system: 'gi', title: 'الجهاز الهضمي', xp: 20,
    payload: {
      prompt: 'ما أكثر سبب لقرحة المعدة النشطة؟',
      options: ['بكتيريا الملوية البوابية (H. pylori)', 'الإجهاد النفسي', 'التدخين وحده', 'نقص فيتامين B12'],
      answer: 0,
      explanation: 'عدوى H. pylori هي السبب الأكثر شيوعاً للقرحة الهضمية، تليها مضادات الالتهاب غير الستيرويدية (NSAIDs).',
    },
  },
  'med-renal-1': {
    id: 'med-renal-1', type: 'vignette', system: 'renal', title: 'حالة: إصابة كلية', xp: 30,
    payload: {
      prompt: 'رجل في السبعينيات يتناول مثبط ACE ومدر بول يحفظ البوتاسيوم، وأضاف الإيبوبروفين. انخفض إخراج البول وارتفع الكرياتينين. البوتاسيوم 6.4. ما الآلية؟',
      options: ['ضربة ثلاثية على وظيفة الكلى (ACE + مدر بول + NSAID)', 'تفاعل تحسسي', 'عدوى بولية', 'حصوة كلوية'],
      answer: 0,
      explanation: 'المزيج يقلل تروية الكلى ويضعف طرح البوتاسيوم، فينتج فرط بوتاسيوم مع إصابة كلية حادة.',
    },
  },
  'med-heme-1': {
    id: 'med-heme-1', type: 'mcq', system: 'heme', title: 'فقر الدم', xp: 20,
    payload: {
      prompt: 'فقر دم صغير الحجم (microcytic) مع فيريتين منخفض. ما التشخيص؟',
      options: ['فقر دم نقص الحديد', 'فقر دم نقص B12', 'صفات ثالاسيميا', 'فقر دم المرض المزمن'],
      answer: 0,
      explanation: 'الفيريتين المنخفض هو أفضل مؤشر لنقص الحديد، وهو أكثر أسباب فقر الدم الصغير الحجم شيوعاً.',
    },
  },
  'med-msk-1': {
    id: 'med-msk-1', type: 'mcq', system: 'msk', title: 'العضلات والعظام', xp: 20,
    payload: {
      prompt: 'ما المسبب الأكثر شيوعاً لهشاشة العظام الأولية؟',
      options: ['نقص هرمون الاستروجين (بعد انقطاع الطمث)', 'نقص فيتامين C', 'فرط نشاط الغدة الدرقية', 'التهاب المفاصل الروماتويدي'],
      answer: 0,
      explanation: 'نقص الاستروجين بعد انقطاع الطمث يزيد دوران العظام ويقلل كثافته، وهو السبب الأول لهشاشة العظام.',
    },
  },
  'med-micro-1': {
    id: 'med-micro-1', type: 'terms', system: 'micro', title: 'مصطلحات: الأحياء الدقيقة', xp: 15,
    payload: {
      cards: [
        { term: 'Gram-positive', def: 'إيجابي الجرام — يحتفظ بصبغة الكريستال البنفسجي' },
        { term: 'Gram-negative', def: 'سلبي الجرام — لا يحتفظ بالصبغة البنفسجية' },
        { term: 'Aerobic', def: 'هوائي — يحتاج الأكسجين' },
        { term: 'Anaerobic', def: 'لاهوائي — يعيش دون أكسجين' },
      ],
    },
  },
  'med-preventive-1': {
    id: 'med-preventive-1', type: 'mcq', system: 'preventive', title: 'الطب الوقائي', xp: 20,
    payload: {
      prompt: 'ما هو المثال الأفضل للوقاية الأولية (Primary prevention)؟',
      options: ['التطعيم ضد شلل الأطفال', 'فحص الثدي للكشف المبكر', 'العلاج المبكر للسكري', 'إعادة التأهيل بعد الجلطة'],
      answer: 0,
      explanation: 'الوقاية الأولية تمنع المرض قبل حدوثه (مثل التطعيم)، بينما الكشف المبكر وقاية ثانوية والعلاج ثانوي/ثالثي.',
    },
  },

  // ═══ طب الأسنان — توسيع ═══
  'dent-perio-1': {
    id: 'dent-perio-1', type: 'mcq', system: 'dental', title: 'أمراض اللثة', xp: 20,
    payload: {
      prompt: 'ما المرحلة الأولى من التهاب اللثة؟',
      options: ['التهاب اللثة (Gingivitis)', 'التهاب اللثة الناخر', 'تضخم اللثة', 'سرطان الفم'],
      answer: 0,
      explanation: 'التهاب اللثة (Gingivitis) هو المرحلة الأولى القابلة للعكس، وينتقل إلى التهاب اللثة العظمي إذا أُهمل.',
    },
  },
  'dent-endo-1': {
    id: 'dent-endo-1', type: 'vignette', system: 'dental', title: 'حالة: ألم ضرس', xp: 30,
    payload: {
      prompt: 'امرأة في الخامسة والثلاثين لديها ألم نابض يوقظها ليلاً ويستمر بعد البرد. الاختبار البارد يسبب ألماً شديداً يستمر دقيقة. ما التشخيص؟',
      options: ['التهاب لب لا رجعة فيه (Irreversible pulpitis)', 'التهاب لب قابل للعكس', 'خراج حول القمة', 'التهاب اللثة'],
      answer: 0,
      explanation: 'الألم المستمر التلقائي الذي يوقظ المريض ويستمر بعد إزالة المحفز هو التهاب لب لا رجعة فيه.',
    },
  },

  // ═══ الصيدلة — توسيع ═══
  'pharm-pk-1': {
    id: 'pharm-pk-1', type: 'mcq', system: 'pharm', title: 'الحرائك الدوائية', xp: 20,
    payload: {
      prompt: 'ما المقصود بنصف عمر الدواء (half-life)؟',
      options: ['الزمن الذي ينخفض فيه التركيز إلى النصف', 'الزمن حتى يبدأ مفعول الدواء', 'الزمن حتى يصل التركيز للذروة', 'الزمن الذي يستمر فيه الدواء في الدم'],
      answer: 0,
      explanation: 'نصف العمر هو الزمن اللازم لانخفاض تركيز الدواء في الدم إلى 50% من قيمته، ويحدد عدد الجرعات والجرعة التحميلية.',
    },
  },
  'pharm-safety-1': {
    id: 'pharm-safety-1', type: 'vignette', system: 'pharm', title: 'حالة: جرعة زائدة', xp: 30,
    payload: {
      prompt: 'طفل في الثالثة من عمره تناول جرعة زائدة من الباراسيتامول. ما هو الترياق (antidote)؟',
      options: ['الأسيتيل سيستئين (N-acetylcysteine)', 'النالوكسون (Naloxone)', 'الفلومازينيل (Flumazenil)', 'فيتامين K'],
      answer: 0,
      explanation: 'الأسيتيل سيستئين هو الترياق المحدد لتسمم الباراسيتامول، ويعطى في أقرب وقت ممكن.',
    },
  },
};

export function getLesson(id) {
  return LESSONS[id] || null;
}