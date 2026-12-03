export const FACULTIES = [
  {
    id: "med",
    label: "Medicine",
    accent: "#4FC7C4",
    accentSoft: "rgba(79, 199, 196, 0.16)",
    accentLine: "rgba(79, 199, 196, 0.35)",
    accentInk: "#06211F",
    tagline: "Acute medicine & emergency care",
  },
  {
    id: "dent",
    label: "Dentistry",
    accent: "#8DA2FF",
    accentSoft: "rgba(141, 162, 255, 0.16)",
    accentLine: "rgba(141, 162, 255, 0.35)",
    accentInk: "#0A1030",
    tagline: "Oral medicine & restorative care",
  },
  {
    id: "pharm",
    label: "Pharmacy",
    accent: "#78D9A0",
    accentSoft: "rgba(120, 217, 160, 0.16)",
    accentLine: "rgba(120, 217, 160, 0.35)",
    accentInk: "#06281A",
    tagline: "Therapeutics & medication safety",
  },
];

export function getFaculty(id) {
  return FACULTIES.find((f) => f.id === id) ?? FACULTIES[0];
}

export const TRIAGE_LEVELS = [
  { level: 1, label: "Immediate", color: "#FF6B6B", description: "Life-threatening — resuscitation now" },
  { level: 2, label: "Emergent", color: "#FF9F5A", description: "High risk — seen within 10 minutes" },
  { level: 3, label: "Urgent", color: "#FFD166", description: "Stable — workup within 30 minutes" },
  { level: 4, label: "Less urgent", color: "#7BD88F", description: "Can safely wait up to 60 minutes" },
  { level: 5, label: "Non-urgent", color: "#7FB2FF", description: "Routine — suitable for clinic" },
];

export function getTriageLevel(level) {
  return TRIAGE_LEVELS.find((t) => t.level === level) ?? TRIAGE_LEVELS[2];
}

export const cases = [
  {
    id: "case-med-01",
    title: "Crushing Chest Pain",
    faculty: "med",
    difficulty: "Intermediate",
    triageLevel: 2,
    triageRationale:
      "Ongoing ischaemic-sounding chest pain with diaphoresis and a cardiac history is high risk and needs an ECG and review within minutes — emergent, not immediate resuscitation.",
    patientInfo: {
      age: 58,
      gender: "Male",
      complaint:
        "Crushing central chest pain radiating to the left arm for 40 minutes, with sweating and nausea.",
    },
    vitals: { bp: "148/92", hr: 102, temp: 36.8, spo2: 94, rr: 22 },
    historyQuestions: [
      {
        id: "h1",
        question: "When did the pain start, and what were you doing?",
        answer:
          "Sudden onset 40 minutes ago while carrying groceries. It has been constant since, 9 out of 10 severity.",
      },
      {
        id: "h2",
        question: "Does the pain spread anywhere?",
        answer:
          "It spreads to my left arm and jaw, and I feel short of breath when I lie flat.",
      },
      {
        id: "h3",
        question: "Any sweating, nausea or palpitations?",
        answer: "I'm drenched in sweat and I felt like vomiting twice on the way in.",
      },
      {
        id: "h4",
        question: "Any history of heart disease, diabetes or high cholesterol?",
        answer:
          "I had a stent in 2019 and I take aspirin and a statin — but I ran out last week.",
      },
      {
        id: "h5",
        question: "Does anything make the pain better or worse?",
        answer:
          "Nothing helps. Rest doesn't ease it and two antacids did nothing at all.",
      },
      {
        id: "h6",
        question: "Do you smoke, and any family history of heart attack?",
        answer: "A pack a day for thirty years. My father had a heart attack at 61.",
      },
    ],
    tests: [
      {
        id: "t1",
        name: "12-Lead ECG",
        category: "Cardiac",
        result:
          "Sinus tachycardia at 102 bpm. ST elevation of 2–3 mm in leads II, III and aVF with reciprocal depression in I and aVL — inferior STEMI pattern.",
      },
      {
        id: "t2",
        name: "High-sensitivity troponin",
        category: "Blood",
        result: "Troponin I 480 ng/L (reference < 14). Markedly elevated.",
      },
      {
        id: "t3",
        name: "Chest X-ray",
        category: "Imaging",
        result:
          "Normal cardiac silhouette, clear lung fields, no pneumothorax, no mediastinal widening.",
      },
      {
        id: "t4",
        name: "Full blood count",
        category: "Blood",
        result: "Haemoglobin 14.1 g/dL, white cells 11.2 ×10⁹/L, platelets 240 ×10⁹/L.",
      },
      {
        id: "t5",
        name: "Renal & electrolyte panel",
        category: "Blood",
        result: "Creatinine 1.0 mg/dL, potassium 4.1 mmol/L, eGFR within normal range.",
      },
      {
        id: "t6",
        name: "Bedside echocardiogram",
        category: "Imaging",
        result:
          "Inferior wall hypokinesia, ejection fraction 45%, no pericardial effusion, no valve vegetation.",
      },
    ],
    diagnoses: [
      { id: "d1", label: "Acute inferior ST-elevation myocardial infarction", isCorrect: true },
      { id: "d2", label: "Acute pericarditis", isCorrect: false },
      { id: "d3", label: "Gastro-oesophageal reflux disease", isCorrect: false },
      { id: "d4", label: "Pulmonary embolism", isCorrect: false },
      { id: "d5", label: "Aortic dissection", isCorrect: false },
    ],
    treatment: [
      {
        id: "tr1",
        label: "Activate the cath lab for primary PCI with aspirin and a P2Y12 inhibitor",
        isCorrect: true,
      },
      { id: "tr2", label: "Proton-pump inhibitor and observe for six hours", isCorrect: false },
      { id: "tr3", label: "IV antibiotics and fluids for presumed pneumonia", isCorrect: false },
      { id: "tr4", label: "Discharge with antacids and outpatient follow-up", isCorrect: false },
      { id: "tr5", label: "Thrombolysis without confirming the ECG pattern", isCorrect: false },
    ],
    debrief:
      "This is an inferior STEMI. The give-away is ST elevation in II, III and aVF with reciprocal changes in I and aVL, backed by a troponin of 480 ng/L and inferior wall hypokinesia. The priority is reperfusion: the cath lab should be activated immediately with dual antiplatelet therapy. Antacids and observation are the classic traps — reflux does not cause diaphoresis, exertional radiation or reciprocal ECG change. Ordering the ECG first is the highest-yield move in any chest pain.",
  },
  {
    id: "case-dent-01",
    title: "Pain That Wakes Her at Night",
    faculty: "dent",
    difficulty: "Intermediate",
    triageLevel: 4,
    triageRationale:
      "Severe dental pain with no swelling, fever or airway involvement is distressing but not time-critical — it can safely wait for a dental review within the hour.",
    patientInfo: {
      age: 34,
      gender: "Female",
      complaint:
        "Severe throbbing pain in the lower right molar for three nights, waking her from sleep and worse with hot drinks.",
    },
    vitals: { bp: "122/78", hr: 88, temp: 37.4, spo2: 99, rr: 16 },
    historyQuestions: [
      {
        id: "h1",
        question: "How long has the pain been there, and what triggers it?",
        answer:
          "Four days. Hot and cold drinks set off a sharp pain that lingers for minutes, and at night it throbs badly.",
      },
      {
        id: "h2",
        question: "Can you point to the tooth, or does it feel spread out?",
        answer:
          "It's the lower right back tooth, but sometimes the whole side of my jaw aches.",
      },
      {
        id: "h3",
        question: "Does biting or tapping on the tooth hurt?",
        answer: "Biting is a little uncomfortable, but most of the pain comes on its own.",
      },
      {
        id: "h4",
        question: "Any swelling, fever or bad taste in the mouth?",
        answer: "No swelling and no fever, but my mouth tastes odd in the mornings.",
      },
      {
        id: "h5",
        question: "Any recent dental work or trauma to that tooth?",
        answer: "I had a deep filling in that tooth about two years ago.",
      },
      {
        id: "h6",
        question: "Do painkillers help?",
        answer:
          "Ibuprofen settles it for two or three hours, then the throbbing comes straight back.",
      },
    ],
    tests: [
      {
        id: "t1",
        name: "Percussion test",
        category: "Clinical",
        result:
          "Mild tenderness to percussion on the lower right first molar; adjacent teeth are non-tender.",
      },
      {
        id: "t2",
        name: "Cold (ethyl chloride) test",
        category: "Clinical",
        result:
          "Exaggerated response lasting more than 30 seconds on the lower right first molar; adjacent teeth respond and settle normally.",
      },
      {
        id: "t3",
        name: "Periapical radiograph",
        category: "Imaging",
        result:
          "Deep distal caries approaching the pulp of the lower right first molar, widened periodontal ligament space, no periapical radiolucency.",
      },
      {
        id: "t4",
        name: "Electric pulp test",
        category: "Clinical",
        result:
          "Reduced response threshold in the affected molar compared with the contralateral tooth.",
      },
      {
        id: "t5",
        name: "CBCT of the mandible",
        category: "Imaging",
        result:
          "No root fracture. Caries extends to within 0.5 mm of the pulp horn. Bone levels preserved.",
      },
      {
        id: "t6",
        name: "Periodontal probing",
        category: "Clinical",
        result:
          "Probing depths 2–3 mm around the affected tooth, no bleeding on probing, no mobility.",
      },
    ],
    diagnoses: [
      { id: "d1", label: "Symptomatic irreversible pulpitis", isCorrect: true },
      { id: "d2", label: "Reversible pulpitis", isCorrect: false },
      { id: "d3", label: "Acute apical abscess", isCorrect: false },
      { id: "d4", label: "Trigeminal neuralgia", isCorrect: false },
      { id: "d5", label: "Periodontal abscess", isCorrect: false },
    ],
    treatment: [
      { id: "tr1", label: "Complete root canal treatment of the lower right first molar", isCorrect: true },
      { id: "tr2", label: "Place a sedative dressing and review in six weeks", isCorrect: false },
      { id: "tr3", label: "Extract the tooth at this visit", isCorrect: false },
      { id: "tr4", label: "Prescribe antibiotics alone and reassess", isCorrect: false },
      { id: "tr5", label: "Desensitising toothpaste and fluoride varnish", isCorrect: false },
    ],
    debrief:
      "Spontaneous, throbbing, night-time pain that lingers after a cold stimulus is the signature of irreversible pulpitis — the pulp is inflamed beyond recovery, but the tooth is still restorable. The lingering cold response and reduced pulp-test threshold confirm it, while the lack of periapical radiolucency and normal probing rule out an abscess. Reversible pulpitis settles within seconds of removing the stimulus; this pain does not. Antibiotics do nothing for pulpal pain, and extraction is a last resort: root canal treatment removes the inflamed tissue and keeps the tooth.",
  },
  {
    id: "case-pharm-01",
    title: "Bruising After the Antibiotics",
    faculty: "pharm",
    difficulty: "Advanced",
    triageLevel: 3,
    triageRationale:
      "Active bleeding with a dangerously high INR is urgent — haemodynamically stable now, but it needs reversal and a review within 30 minutes.",
    patientInfo: {
      age: 67,
      gender: "Male",
      complaint:
        "Bleeding gums, black stools and unusual bruising for three days, after finishing a course of antibiotics.",
    },
    vitals: { bp: "138/84", hr: 92, temp: 36.9, spo2: 97, rr: 18 },
    historyQuestions: [
      {
        id: "h1",
        question: "Which medicines do you take regularly?",
        answer:
          "Warfarin for my mechanical heart valve, plus metoprolol and atorvastatin.",
      },
      {
        id: "h2",
        question: "Have you started or stopped anything recently?",
        answer:
          "I finished a seven-day course of co-trimoxazole for a urine infection last week.",
      },
      {
        id: "h3",
        question: "Is there bleeding from anywhere else?",
        answer:
          "My gums bleed when I brush, I've had two nosebleeds, and my stools have been black.",
      },
      {
        id: "h4",
        question: "Any dizziness, weakness or fainting?",
        answer: "I feel light-headed when I stand up quickly.",
      },
      {
        id: "h5",
        question: "How consistent are your warfarin dose and your diet?",
        answer:
          "Same 5 mg daily for a year and I eat greens most days. I haven't missed a dose.",
      },
      {
        id: "h6",
        question: "Any alcohol, herbal products or new supplements?",
        answer: "Two glasses of wine at the weekend, and no herbal products.",
      },
    ],
    tests: [
      {
        id: "t1",
        name: "INR",
        category: "Blood",
        result:
          "INR 6.8 (target 2.5–3.5 for a mechanical mitral valve). Markedly supratherapeutic.",
      },
      {
        id: "t2",
        name: "Full blood count",
        category: "Blood",
        result:
          "Haemoglobin 9.2 g/dL (baseline 13.4), MCV 88 fL, platelets 210 ×10⁹/L — a normocytic anaemia with normal platelets.",
      },
      {
        id: "t3",
        name: "Renal & liver panel",
        category: "Blood",
        result:
          "Creatinine 1.1 mg/dL, ALT 28 U/L, albumin 38 g/L — no hepatic or renal cause for the rising INR.",
      },
      {
        id: "t4",
        name: "Drug interaction screen",
        category: "Pharmacology",
        result:
          "Co-trimoxazole inhibits CYP2C9 and displaces warfarin from albumin; combined exposure markedly raises INR. Interaction severity: major.",
      },
      {
        id: "t5",
        name: "Faecal occult blood",
        category: "Clinical",
        result: "Positive.",
      },
      {
        id: "t6",
        name: "12-Lead ECG",
        category: "Cardiac",
        result: "Sinus rhythm at 92 bpm, no ischaemic changes, mechanical valve sounds present.",
      },
    ],
    diagnoses: [
      {
        id: "d1",
        label: "Warfarin–co-trimoxazole interaction causing over-anticoagulation and GI bleeding",
        isCorrect: true,
      },
      { id: "d2", label: "Warfarin failure from excess dietary vitamin K", isCorrect: false },
      { id: "d3", label: "Immune thrombocytopenic purpura", isCorrect: false },
      { id: "d4", label: "Acute peptic ulcer unrelated to medication", isCorrect: false },
      { id: "d5", label: "Mechanical valve thrombosis", isCorrect: false },
    ],
    treatment: [
      {
        id: "tr1",
        label: "Stop warfarin, give IV vitamin K and arrange urgent endoscopy",
        isCorrect: true,
      },
      { id: "tr2", label: "Continue warfarin and add a proton-pump inhibitor", isCorrect: false },
      { id: "tr3", label: "Increase the warfarin dose to stabilise the INR", isCorrect: false },
      { id: "tr4", label: "Swap to a direct oral anticoagulant immediately", isCorrect: false },
      { id: "tr5", label: "Transfuse platelets and continue current therapy", isCorrect: false },
    ],
    debrief:
      "Co-trimoxazole is both a potent CYP2C9 inhibitor and a protein-binding competitor, so a routine urinary-tract course can push a stable warfarin patient from therapeutic to an INR of 6.8 within a week. The normal platelets, normal liver panel and stable diet exclude the other causes. With active bleeding the answer is to stop warfarin, reverse with IV vitamin K and find the bleeding source with urgent endoscopy. Raising the dose would deepen the bleed, and swapping to a DOAC mid-bleed in a mechanical-valve patient is unsafe. The teachable point: always reconcile new antibiotics against a patient's anticoagulant.",
  },
];

export function casesForFaculty(facultyId) {
  return cases.filter((c) => c.faculty === facultyId);
}

export function getCase(id) {
  return cases.find((c) => c.id === id) ?? null;
}

export function getDailyCase(date = new Date()) {
  const epoch = Date.UTC(2024, 0, 1);
  const today = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
  const day = Math.floor((today - epoch) / 86400000);
  return cases[((day % cases.length) + cases.length) % cases.length];
}

export const TRIAGE_ZONES = [
  {
    id: "resuscitation",
    label: "Resuscitation",
    hint: "Immediate · life-threatening",
    color: "#FF5C5C",
    glow: "rgba(255, 92, 92, 0.55)",
  },
  {
    id: "observation",
    label: "Observation",
    hint: "Urgent · needs workup",
    color: "#FFD166",
    glow: "rgba(255, 209, 102, 0.5)",
  },
  {
    id: "discharge",
    label: "Discharge",
    hint: "Stable · routine care",
    color: "#5CE08A",
    glow: "rgba(92, 224, 138, 0.5)",
  },
];

export function hasAbnormalVitals(vitals) {
  const systolic = Number(String(vitals.bp).split("/")[0]);
  return (
    systolic >= 160 ||
    systolic <= 90 ||
    vitals.hr >= 110 ||
    vitals.hr <= 50 ||
    vitals.temp >= 38 ||
    vitals.spo2 < 94 ||
    vitals.rr >= 22
  );
}

export const triageRoster = [
  // Medicine
  { id: "med-t1", faculty: "med", name: "Omar Haddad", age: 58, gender: "Male", complaint: "Crushing chest pain, grey and drenched in sweat", vitals: { bp: "148/92", hr: 102, temp: 36.8, spo2: 94, rr: 22 }, correctTriageZone: "resuscitation" },
  { id: "med-t2", faculty: "med", name: "Layla Nasser", age: 24, gender: "Female", complaint: "Throat closing and wheeze minutes after a prawn curry", vitals: { bp: "92/58", hr: 124, temp: 36.9, spo2: 89, rr: 28 }, correctTriageZone: "resuscitation" },
  { id: "med-t3", faculty: "med", name: "Hassan Ali", age: 62, gender: "Male", complaint: "Sudden facial droop and slurred speech 20 minutes ago", vitals: { bp: "168/94", hr: 88, temp: 36.7, spo2: 97, rr: 18 }, correctTriageZone: "resuscitation" },
  { id: "med-t4", faculty: "med", name: "Sara Mansour", age: 45, gender: "Female", complaint: "Asthma flare, speaking in short sentences", vitals: { bp: "138/86", hr: 112, temp: 37.0, spo2: 92, rr: 26 }, correctTriageZone: "observation" },
  { id: "med-t5", faculty: "med", name: "Yusuf Karim", age: 71, gender: "Male", complaint: "Confusion and a swollen calf after a long flight", vitals: { bp: "132/80", hr: 96, temp: 37.9, spo2: 93, rr: 20 }, correctTriageZone: "observation" },
  { id: "med-t6", faculty: "med", name: "Rami Aziz", age: 19, gender: "Male", complaint: "Twisted ankle at football, able to walk on it", vitals: { bp: "118/74", hr: 78, temp: 36.6, spo2: 99, rr: 16 }, correctTriageZone: "discharge" },
  { id: "med-t7", faculty: "med", name: "Nadia Farah", age: 30, gender: "Female", complaint: "Migraine exactly like her usual ones, no red flags", vitals: { bp: "112/72", hr: 72, temp: 36.5, spo2: 99, rr: 14 }, correctTriageZone: "discharge" },
  { id: "med-t8", faculty: "med", name: "Dina Rahal", age: 27, gender: "Female", complaint: "Burning on urination for two days, no fever", vitals: { bp: "116/74", hr: 84, temp: 37.6, spo2: 99, rr: 16 }, correctTriageZone: "discharge" },

  // Dentistry
  { id: "dent-t1", faculty: "dent", name: "Tarek Saleh", age: 41, gender: "Male", complaint: "Swelling under the jaw and cannot swallow saliva", vitals: { bp: "138/86", hr: 112, temp: 38.9, spo2: 95, rr: 22 }, correctTriageZone: "resuscitation" },
  { id: "dent-t2", faculty: "dent", name: "Karim Daoud", age: 39, gender: "Male", complaint: "Fever, trismus and a hot tense swelling of the cheek", vitals: { bp: "132/84", hr: 118, temp: 39.2, spo2: 94, rr: 22 }, correctTriageZone: "resuscitation" },
  { id: "dent-t3", faculty: "dent", name: "Hiba Kassem", age: 34, gender: "Female", complaint: "Night-time throbbing toothache, worse with hot drinks", vitals: { bp: "122/78", hr: 88, temp: 37.4, spo2: 99, rr: 16 }, correctTriageZone: "observation" },
  { id: "dent-t4", faculty: "dent", name: "Fadi Homsi", age: 52, gender: "Male", complaint: "Jaw pain after a punch, cannot open the mouth fully", vitals: { bp: "126/80", hr: 92, temp: 36.8, spo2: 98, rr: 18 }, correctTriageZone: "observation" },
  { id: "dent-t5", faculty: "dent", name: "Mona Sabbagh", age: 28, gender: "Female", complaint: "Socket still bleeding two hours after an extraction", vitals: { bp: "118/76", hr: 96, temp: 36.9, spo2: 99, rr: 17 }, correctTriageZone: "observation" },
  { id: "dent-t6", faculty: "dent", name: "Sami Jaber", age: 23, gender: "Male", complaint: "Sharp twinge on cold drinks, settles in seconds", vitals: { bp: "120/74", hr: 74, temp: 36.6, spo2: 99, rr: 15 }, correctTriageZone: "discharge" },
  { id: "dent-t7", faculty: "dent", name: "Rania Chami", age: 46, gender: "Female", complaint: "Broken filling, no pain and eating normally", vitals: { bp: "124/78", hr: 76, temp: 36.5, spo2: 99, rr: 14 }, correctTriageZone: "discharge" },
  { id: "dent-t8", faculty: "dent", name: "Nour Deeb", age: 31, gender: "Female", complaint: "Gums bleed when brushing for the past week", vitals: { bp: "116/72", hr: 78, temp: 36.7, spo2: 99, rr: 16 }, correctTriageZone: "discharge" },

  // Pharmacy
  { id: "pharm-t1", faculty: "pharm", name: "Amal Fares", age: 54, gender: "Female", complaint: "Widespread rash and lip swelling after a new antibiotic", vitals: { bp: "104/66", hr: 108, temp: 37.2, spo2: 96, rr: 20 }, correctTriageZone: "resuscitation" },
  { id: "pharm-t2", faculty: "pharm", name: "Zeina Murad", age: 35, gender: "Female", complaint: "Took a handful of paracetamol tablets an hour ago", vitals: { bp: "118/76", hr: 88, temp: 36.8, spo2: 98, rr: 16 }, correctTriageZone: "resuscitation" },
  { id: "pharm-t3", faculty: "pharm", name: "Bassel Kanaan", age: 29, gender: "Male", complaint: "Missed insulin for two days, thirsty and vomiting", vitals: { bp: "112/70", hr: 118, temp: 37.1, spo2: 97, rr: 26 }, correctTriageZone: "resuscitation" },
  { id: "pharm-t4", faculty: "pharm", name: "Salim Rahme", age: 67, gender: "Male", complaint: "Bleeding gums and black stools on warfarin", vitals: { bp: "138/84", hr: 92, temp: 36.9, spo2: 97, rr: 18 }, correctTriageZone: "observation" },
  { id: "pharm-t5", faculty: "pharm", name: "Walid Najjar", age: 72, gender: "Male", complaint: "Dizzy and confused since doubling his diuretic", vitals: { bp: "98/58", hr: 104, temp: 36.4, spo2: 95, rr: 20 }, correctTriageZone: "observation" },
  { id: "pharm-t6", faculty: "pharm", name: "Imad Sleiman", age: 61, gender: "Male", complaint: "Itchy rash on the chest after a new statin", vitals: { bp: "128/80", hr: 82, temp: 36.7, spo2: 98, rr: 16 }, correctTriageZone: "discharge" },
  { id: "pharm-t7", faculty: "pharm", name: "Ghada Rizk", age: 48, gender: "Female", complaint: "Needs a repeat prescription, feeling well", vitals: { bp: "120/78", hr: 74, temp: 36.6, spo2: 99, rr: 15 }, correctTriageZone: "discharge" },
  { id: "pharm-t8", faculty: "pharm", name: "Lina Aoun", age: 26, gender: "Female", complaint: "Wants advice on her inhaler technique", vitals: { bp: "114/72", hr: 72, temp: 36.5, spo2: 99, rr: 14 }, correctTriageZone: "discharge" },
];

export function drawTriagePatients(facultyId, count = 5) {
  const pool = triageRoster.filter((patient) => patient.faculty === facultyId);
  const shuffled = [...pool];
  for (let i = shuffled.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.slice(0, Math.min(count, shuffled.length));
}