export const MAX_CLUES = 6;

// Fixed epoch so every player sees the same puzzle number on a given day.
const EPOCH = Date.UTC(2026, 0, 1);

export const WORDLE_BANK = {
  medicine: [
    { label: "Acute appendicitis", category: "gastro" },
    { label: "ST-elevation myocardial infarction", category: "cardio" },
    { label: "Graves' disease", category: "endo" },
    { label: "Community-acquired pneumonia", category: "resp" },
    { label: "Bacterial meningitis", category: "infectious" },
    { label: "Diabetic ketoacidosis", category: "endo" },
    { label: "Acute cholecystitis", category: "gastro" },
    { label: "Acute pancreatitis", category: "gastro" },
    { label: "Unstable angina", category: "cardio" },
    { label: "Heart failure", category: "cardio" },
    { label: "Pulmonary embolism", category: "resp" },
    { label: "Asthma exacerbation", category: "resp" },
    { label: "Hypothyroidism", category: "endo" },
    { label: "Acute kidney injury", category: "renal" },
    { label: "Iron-deficiency anaemia", category: "haematology" },
    { label: "Migraine", category: "neuro" },
    { label: "Ischaemic stroke", category: "neuro" },
    { label: "Rheumatoid arthritis", category: "rheumatology" },
    { label: "Cellulitis", category: "dermatology" },
    { label: "Urinary tract infection", category: "renal" },
    { label: "Anaphylaxis", category: "immunology" },
    { label: "Nephrotic syndrome", category: "renal" },
    { label: "Peptic ulcer disease", category: "gastro" },
    { label: "Diverticulitis", category: "gastro" },
  ],
  pharmacy: [
    { label: "Digoxin toxicity", category: "toxicity" },
    { label: "Serotonin syndrome", category: "toxicity" },
    { label: "Warfarin over-anticoagulation", category: "anticoagulation" },
    { label: "Statin-induced myopathy", category: "adverse-effect" },
    { label: "ACE inhibitor-induced hyperkalaemia", category: "renal" },
    { label: "Sulfonylurea-induced hypoglycaemia", category: "endocrine" },
    { label: "Opioid-induced respiratory depression", category: "toxicity" },
    { label: "Neuroleptic malignant syndrome", category: "toxicity" },
    { label: "Angioedema from an ACE inhibitor", category: "adverse-effect" },
    { label: "Clozapine-induced neutropenia", category: "adverse-effect" },
    { label: "Aminoglycoside nephrotoxicity", category: "renal" },
    { label: "Corticosteroid-induced hyperglycaemia", category: "endocrine" },
    { label: "Anticholinergic toxicity", category: "toxicity" },
    { label: "Paracetamol overdose", category: "toxicity" },
    { label: "Beta-blocker-induced bradycardia", category: "cardiovascular" },
    { label: "Drug-induced liver injury", category: "hepatotoxicity" },
    { label: "Metformin-associated lactic acidosis", category: "toxicity" },
    { label: "Salicylate toxicity", category: "toxicity" },
    { label: "Vancomycin infusion reaction", category: "adverse-effect" },
    { label: "Rifampicin enzyme induction", category: "interaction" },
    { label: "Lithium toxicity", category: "toxicity" },
    { label: "Allopurinol hypersensitivity syndrome", category: "adverse-effect" },
  ],
  dental: [
    { label: "Irreversible pulpitis", category: "endodontic" },
    { label: "Periapical abscess", category: "endodontic" },
    { label: "Ludwig's angina", category: "infection" },
    { label: "Oral squamous cell carcinoma", category: "mucosal" },
    { label: "Temporomandibular disorder", category: "tmj" },
    { label: "Chronic periodontitis", category: "periodontal" },
    { label: "Reversible pulpitis", category: "endodontic" },
    { label: "Periodontal abscess", category: "periodontal" },
    { label: "Acute necrotising ulcerative gingivitis", category: "periodontal" },
    { label: "Dental avulsion", category: "trauma" },
    { label: "Mandibular fracture", category: "trauma" },
    { label: "Oral candidiasis", category: "mucosal" },
    { label: "Oral lichen planus", category: "mucosal" },
    { label: "Recurrent aphthous ulcer", category: "mucosal" },
    { label: "Dentigerous cyst", category: "oral-surgery" },
    { label: "Dry socket", category: "oral-surgery" },
    { label: "Trigeminal neuralgia", category: "neuro" },
    { label: "Bruxism", category: "tmj" },
    { label: "Gingival hyperplasia", category: "periodontal" },
    { label: "Odontogenic sinusitis", category: "infection" },
    { label: "Cellulitis of the face", category: "infection" },
    { label: "Maxillary sinusitis", category: "infection" },
  ],
};

export const WORDLE_PUZZLES = {
  medicine: [
    {
      id: "med-w1",
      answer: "Acute appendicitis",
      clues: [
        "A 22-year-old has vague central abdominal pain that began overnight and is now settling low on the right.",
        "He has no appetite, feels sick and has vomited once. Temperature 37.9 °C.",
        "The pain worsens when he coughs and when he drops his heels onto the floor.",
        "There is guarding and rebound tenderness at McBurney's point.",
        "White cells are 14.2 × 10⁹/L with neutrophilia, and CRP is 68 mg/L.",
        "Ultrasound shows a 9 mm non-compressible tubular structure containing a faecalith.",
      ],
      explanation:
        "Pain that migrates from the umbilicus to the right iliac fossa, localised peritoneal signs and a raised white count point to an obstructed, inflamed appendix.",
      keyFeatures: [
        "Migratory pain to the right iliac fossa",
        "McBurney's point guarding and rebound",
        "Anorexia and low-grade fever",
        "Non-compressible appendix over 6 mm on ultrasound",
      ],
    },
    {
      id: "med-w2",
      answer: "ST-elevation myocardial infarction",
      clues: [
        "A 61-year-old smoker has 40 minutes of heavy central chest pressure that started at rest.",
        "He is grey, clammy and nauseated. Pulse 98, blood pressure 138/86.",
        "The pain radiates to the left jaw and down the left arm.",
        "ECG shows 3 mm ST elevation in leads II, III and aVF with reciprocal depression in aVL.",
        "Troponin is 480 ng/L and rising, with a lactate of 2.6 mmol/L.",
        "He has hypertension and a strong family history of early coronary disease.",
      ],
      explanation:
        "Rest pain with diaphoresis and inferior ST elevation with reciprocal change is an acute inferior infarction, not pericarditis or stable angina.",
      keyFeatures: [
        "Rest pain lasting more than 20 minutes",
        "ST elevation in II, III and aVF with reciprocal depression",
        "Rising troponin",
        "Needs emergency reperfusion",
      ],
    },
    {
      id: "med-w3",
      answer: "Graves' disease",
      clues: [
        "A 29-year-old woman has lost 8 kg in three months despite a good appetite.",
        "She feels hot when others are cold, and her heart races at rest.",
        "She has palpitations, tremor and anxiety, and her periods have become light.",
        "There is a smooth diffuse goitre with a bruit, and lid lag with exophthalmos.",
        "Pulse is 108 and irregular, with fine tremor and warm, moist skin.",
        "TSH is suppressed with a raised free T4, and TSH-receptor antibodies are positive.",
      ],
      explanation:
        "Weight loss with heat intolerance, tremor and eye signs is thyrotoxicosis; a diffuse goitre with TSH-receptor antibodies makes Graves' disease the cause.",
      keyFeatures: [
        "Weight loss with preserved appetite",
        "Heat intolerance, tremor and palpitations",
        "Diffuse goitre with a bruit, plus eye signs",
        "Suppressed TSH with positive TSH-receptor antibodies",
      ],
    },
    {
      id: "med-w4",
      answer: "Community-acquired pneumonia",
      clues: [
        "A 68-year-old man has three days of fever, productive cough and breathlessness.",
        "He is confused at times and has become unsteady on his feet.",
        "Temperature 38.9 °C, respiratory rate 26, SpO₂ 91% on air.",
        "There is dullness and bronchial breathing at the right base.",
        "Chest X-ray shows right lower lobe consolidation with air bronchograms.",
        "White cells 16.8 × 10⁹/L, CRP 210 mg/L, and a CURB-65 score of 2.",
      ],
      explanation:
        "Fever with a productive cough and focal signs is pneumonia; new confusion in an older patient is a severity marker, not a separate diagnosis.",
      keyFeatures: [
        "Fever, productive cough and hypoxia",
        "Focal dullness with bronchial breathing",
        "Lobar consolidation on chest X-ray",
        "New confusion raises the CURB-65 score",
      ],
    },
    {
      id: "med-w5",
      answer: "Bacterial meningitis",
      clues: [
        "A 19-year-old student has 12 hours of severe headache, fever and neck stiffness.",
        "He is photophobic and has vomited three times.",
        "He is drowsy and difficult to rouse, with a temperature of 39.4 °C.",
        "There is neck stiffness and a non-blanching petechial rash on the trunk.",
        "Blood pressure 88/54, pulse 124, capillary refill 4 seconds.",
        "Lumbar puncture shows 2 400 white cells/µL, mostly neutrophils, with low glucose and high protein.",
      ],
      explanation:
        "Fever, neck stiffness and a non-blanching rash with shock is meningococcal sepsis until proven otherwise; the neutrophilic, low-glucose CSF confirms bacterial meningitis.",
      keyFeatures: [
        "Fever, headache and neck stiffness",
        "Non-blanching petechial rash",
        "Drowsiness with shock",
        "Neutrophilic CSF with low glucose and high protein",
      ],
    },
    {
      id: "med-w6",
      answer: "Diabetic ketoacidosis",
      clues: [
        "A 24-year-old with type 1 diabetes is brought in with vomiting and abdominal pain.",
        "He has been unwell with a flu-like illness for two days and has not taken his insulin.",
        "He is drowsy and dehydrated, breathing deeply at 30/min.",
        "His breath smells of acetone, and his abdomen is diffusely tender without rigidity.",
        "Capillary glucose is 28 mmol/L, ketones 5.8 mmol/L, pH 7.12 and bicarbonate 9 mmol/L.",
        "Potassium is 5.4 mmol/L with a creatinine of 132 µmol/L.",
      ],
      explanation:
        "Vomiting and abdominal pain with Kussmaul breathing, ketonaemia and a metabolic acidosis is ketoacidosis; the serum potassium is high while total body potassium is depleted.",
      keyFeatures: [
        "Vomiting and abdominal pain in a person with diabetes",
        "Kussmaul breathing with ketotic breath",
        "Hyperglycaemia, ketonaemia and acidosis",
        "Total body potassium depletion despite a normal or high serum value",
      ],
    },
  ],

  pharmacy: [
    {
      id: "pharm-w1",
      answer: "Digoxin toxicity",
      clues: [
        "A 78-year-old on digoxin for atrial fibrillation has become nauseated and confused.",
        "He says everything looks yellow and he sees halos around lights.",
        "His pulse is 42 and irregular, and he has vomited twice.",
        "Amiodarone was started three weeks ago for rhythm control.",
        "Potassium is 5.9 mmol/L and creatinine has risen from 88 to 140 µmol/L.",
        "The digoxin level is 3.4 nmol/L, above the therapeutic range.",
      ],
      explanation:
        "Visual halos, vomiting, bradycardia and a supratherapeutic level, precipitated by amiodarone and worsening renal function, is digoxin toxicity.",
      keyFeatures: [
        "Visual disturbance with halos and yellow vision",
        "Nausea, vomiting and confusion",
        "Bradyarrhythmia",
        "Amiodarone interaction and declining renal function",
      ],
    },
    {
      id: "pharm-w2",
      answer: "Serotonin syndrome",
      clues: [
        "A 34-year-old on sertraline was started on tramadol for back pain two days ago.",
        "She is agitated, sweaty and trembling, with a temperature of 38.6 °C.",
        "Her reflexes are brisk and her ankles show clonus.",
        "She has dilated pupils and increased bowel sounds with diarrhoea.",
        "Rigidity is present but creatine kinase is only mildly raised.",
        "Symptoms began within 24 hours of adding the second serotonergic drug.",
      ],
      explanation:
        "Rapid onset after adding a serotonergic drug, with clonus and hyperreflexia, separates serotonin syndrome from the slow rigidity and bradyreflexia of NMS.",
      keyFeatures: [
        "Onset within 24 hours of a new serotonergic drug",
        "Clonus and hyperreflexia",
        "Agitation, sweating and fever",
        "Dilated pupils and diarrhoea",
      ],
    },
    {
      id: "pharm-w3",
      answer: "Warfarin over-anticoagulation",
      clues: [
        "A 72-year-old on long-term warfarin attends for a routine INR check.",
        "She started trimethoprim for a urinary infection five days ago.",
        "She has noticed easy bruising on her forearms but no active bleeding.",
        "Her INR today is 6.1; it was 2.4 two weeks ago.",
        "Platelets and liver function are normal, and her diet has not changed.",
        "The antibiotic is the only new medicine, and she takes no herbal remedies.",
      ],
      explanation:
        "A jump from 2.4 to 6.1 after starting an antibiotic is a pharmacokinetic interaction: trimethoprim inhibits warfarin metabolism and raises bleeding risk.",
      keyFeatures: [
        "Sharp INR rise after a new medicine",
        "Trimethoprim inhibits warfarin metabolism",
        "Bruising without major bleeding",
        "Normal platelets and liver function",
      ],
    },
    {
      id: "pharm-w4",
      answer: "Statin-induced myopathy",
      clues: [
        "A 64-year-old started a higher dose of simvastatin six weeks ago.",
        "She now has aching weakness in both thighs and struggles to climb stairs.",
        "She has also been taking clarithromycin for a chest infection.",
        "Her urine has darkened over the past two days.",
        "Creatine kinase is 8 400 U/L and creatinine has risen from 76 to 118 µmol/L.",
        "Muscle tenderness is diffuse and power is reduced proximally in both legs.",
      ],
      explanation:
        "Proximal weakness with a massively raised creatine kinase and dark urine is rhabdomyolysis, here from simvastatin potentiated by clarithromycin.",
      keyFeatures: [
        "Proximal muscle weakness and tenderness",
        "Creatine kinase above 10 times normal",
        "Dark urine with rising creatinine",
        "CYP3A4 inhibitor such as clarithromycin as the trigger",
      ],
    },
    {
      id: "pharm-w5",
      answer: "ACE inhibitor-induced hyperkalaemia",
      clues: [
        "A 70-year-old with heart failure has become more breathless and lethargic over a week.",
        "He started an ACE inhibitor and a potassium-sparing diuretic after a recent admission.",
        "He has also taken ibuprofen daily for knee pain since then.",
        "His urine output has fallen and he feels nauseated.",
        "Potassium is 6.4 mmol/L, creatinine 210 µmol/L from a baseline of 95, and urea 18 mmol/L.",
        "ECG shows peaked T waves with a normal QRS width.",
      ],
      explanation:
        "An ACE inhibitor with spironolactone, plus an NSAID, is a classic triple hit on renal function and potassium handling, producing hyperkalaemia with acute kidney injury.",
      keyFeatures: [
        "ACE inhibitor plus potassium-sparing diuretic",
        "NSAID added as the third insult",
        "Peaked T waves on ECG",
        "Rising creatinine with reduced urine output",
      ],
    },
    {
      id: "pharm-w6",
      answer: "Sulfonylurea-induced hypoglycaemia",
      clues: [
        "A 76-year-old with type 2 diabetes is found confused and sweating at home.",
        "He missed breakfast and has had gastroenteritis for two days.",
        "His capillary glucose is 2.1 mmol/L and he improves with oral glucose.",
        "He takes gliclazide twice daily alongside metformin.",
        "He has had two similar episodes in the past month, both after skipped meals.",
        "Renal function has declined since his last review, with an eGFR of 38.",
      ],
      explanation:
        "Sweating with confusion and a glucose of 2.1 mmol/L is hypoglycaemia; a sulfonylurea still drives insulin release when meals are missed, and declining renal function prolongs it.",
      keyFeatures: [
        "Sweating, tremor and confusion",
        "Glucose below 3 mmol/L, relieved by glucose",
        "Sulfonylurea that does not switch off between meals",
        "Skipped meals and declining renal function as triggers",
      ],
    },
  ],

  dental: [
    {
      id: "dent-w1",
      answer: "Irreversible pulpitis",
      clues: [
        "A 35-year-old woman has two days of throbbing pain in a lower molar.",
        "The pain wakes her at night and lingers after anything cold.",
        "She cannot say exactly which tooth it is.",
        "The tooth is tender to percussion but there is no swelling.",
        "Cold testing reproduces severe pain that lasts a minute after the stimulus is removed.",
        "The radiograph shows a deep carious lesion approaching the pulp with no periapical radiolucency.",
      ],
      explanation:
        "Lingering, spontaneous night pain with a hypersensitive response to cold means the pulp is irreversibly inflamed; there is no periapical change yet.",
      keyFeatures: [
        "Spontaneous throbbing pain that wakes the patient",
        "Pain lingers after the cold stimulus is removed",
        "Poor localisation of the tooth",
        "Deep caries with no periapical radiolucency",
      ],
    },
    {
      id: "dent-w2",
      answer: "Periapical abscess",
      clues: [
        "A 40-year-old man has a dull ache in an upper molar that has built over three days.",
        "The tooth is tender to bite on and feels slightly raised.",
        "There is a small fluctuant swelling on the buccal gingiva near the apex.",
        "The tooth does not respond to cold testing and has a large carious lesion.",
        "He has no fever and no difficulty swallowing or opening his mouth.",
        "The radiograph shows a periapical radiolucency at the apex of the non-vital tooth.",
      ],
      explanation:
        "A non-vital tooth with apical swelling and a periapical radiolucency is a periapical abscess; the absence of systemic signs means the airway is not involved.",
      keyFeatures: [
        "Non-vital tooth with deep caries",
        "Tenderness to percussion, tooth feels raised",
        "Fluctuant swelling near the apex",
        "Periapical radiolucency on the radiograph",
      ],
    },
    {
      id: "dent-w3",
      answer: "Ludwig's angina",
      clues: [
        "A 58-year-old man has a rapidly spreading swelling under both sides of the jaw.",
        "His voice is muffled and he is drooling.",
        "He cannot lie flat and has difficulty swallowing.",
        "Temperature 38.9 °C with trismus and a raised floor of the mouth.",
        "The swelling is firm and tender, and the tongue is displaced upwards and backwards.",
        "He has a lower molar with a necrotic pulp and recently finished oral antibiotics.",
      ],
      explanation:
        "Bilateral submandibular swelling with a raised floor of mouth, drooling and a muffled voice is Ludwig's angina: a spreading odontogenic infection threatening the airway.",
      keyFeatures: [
        "Bilateral submandibular swelling",
        "Raised floor of the mouth and tongue displacement",
        "Drooling, muffled voice, trismus",
        "Airway compromise needing emergency referral",
      ],
    },
    {
      id: "dent-w4",
      answer: "Oral squamous cell carcinoma",
      clues: [
        "A 58-year-old man has a sore on the side of his tongue that will not heal.",
        "The ulcer has been present for six weeks and does not hurt.",
        "He smokes 20 cigarettes a day and drinks most evenings.",
        "The ulcer has a rolled, raised edge with an indurated base and bleeds when he eats.",
        "A firm, non-tender lymph node is palpable at level II in the neck.",
        "He has lost 5 kg unintentionally, and two courses of antibiotics changed nothing.",
      ],
      explanation:
        "A painless, indurated ulcer with a rolled edge lasting six weeks in a smoker, with a fixed neck node, is oral squamous cell carcinoma until proven otherwise.",
      keyFeatures: [
        "Painless ulcer lasting more than three weeks",
        "Rolled edge with an indurated base",
        "Fixed cervical lymph node",
        "Smoking and alcohol as risk factors",
      ],
    },
    {
      id: "dent-w5",
      answer: "Temporomandibular disorder",
      clues: [
        "A 27-year-old woman has pain in front of her ear that started three weeks ago.",
        "It is worse on waking and when she chews hard food.",
        "She hears a click when she opens wide, and her jaw sometimes catches.",
        "There is tenderness over the masseter and lateral pterygoid on the same side.",
        "Maximum opening is 32 mm with deviation towards the painful side.",
        "The radiograph shows no bony abnormality, and she has been clenching during exams.",
      ],
      explanation:
        "Joint pain worsened by chewing, with a click, limited opening and muscular tenderness but normal radiographs, is a temporomandibular disorder driven by clenching.",
      keyFeatures: [
        "Pre-auricular pain worse on chewing and waking",
        "Clicking and catching of the joint",
        "Masseter and pterygoid tenderness",
        "Limited opening with deviation, normal radiograph",
      ],
    },
    {
      id: "dent-w6",
      answer: "Chronic periodontitis",
      clues: [
        "A 46-year-old smoker attends because his gums bleed when he brushes.",
        "He says his teeth look longer and one lower incisor has started to move.",
        "There is generalised gingival inflammation with visible plaque and calculus.",
        "Probing depths of 5 to 7 mm are found on several molars, with bleeding on probing.",
        "The radiograph shows horizontal bone loss affecting more than half the root length.",
        "He has no pain and no swelling, and all the teeth remain vital.",
      ],
      explanation:
        "Bleeding, drifting teeth and deep pockets with horizontal bone loss on vital teeth is chronic periodontitis; smoking masks the inflammation while accelerating attachment loss.",
      keyFeatures: [
        "Bleeding on brushing and visible calculus",
        "Teeth drifting with lengthened clinical crowns",
        "Probing depths of 5 mm or more",
        "Horizontal bone loss on radiographs",
      ],
    },
  ],
};

export function puzzleNumber(dateKey) {
  const ms = Date.parse(`${dateKey}T00:00:00Z`);
  if (Number.isNaN(ms)) return 1;
  return Math.max(1, Math.floor((ms - EPOCH) / 86400000) + 1);
}

export function getDailyPuzzle(track, dateKey) {
  const list = WORDLE_PUZZLES[track];
  if (!list || list.length === 0) return null;
  return list[(puzzleNumber(dateKey) - 1) % list.length];
}

export function diagnosisCategory(track, label) {
  const match = WORDLE_BANK[track]?.find((entry) => entry.label.toLowerCase() === String(label).toLowerCase());
  return match?.category ?? null;
}

export function gridFor(track, answer, guesses) {
  const answerCategory = diagnosisCategory(track, answer);
  return guesses.map((guess) => {
    if (guess === answer) return "🟩";
    return diagnosisCategory(track, guess) === answerCategory ? "🟨" : "🟥";
  });
}