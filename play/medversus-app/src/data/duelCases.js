export const DUEL_CASES = {
  medicine: {
    duel: {
      title: "The Bloody Diarrhoea",
      vignette:
        "A 28-year-old woman has had six weeks of bloody diarrhoea with urgency and crampy lower abdominal pain. She has lost 3 kg and looks pale.",
      diagnoses: [
        {
          id: "uc",
          label: "Ulcerative colitis",
          note: "Continuous mucosal inflammation starting in the rectum, without skip lesions. That is the pattern described here.",
        },
        {
          id: "crohns",
          label: "Crohn's disease",
          note: "Crohn's is patchy, transmural and often spares the rectum. Nothing in the vignette points that way.",
        },
      ],
      answer: "uc",
      findings: [
        {
          id: "continuous",
          text: "Inflammation continuous from the rectum, with no skip lesions",
          answer: true,
          note: "Continuity from the rectum is the single most discriminating finding: it separates ulcerative colitis from Crohn's.",
        },
        {
          id: "granuloma",
          text: "Transmural inflammation with non-caseating granulomas",
          answer: false,
          note: "This is the Crohn's pattern, so it argues against the diagnosis you chose.",
        },
        {
          id: "perianal",
          text: "Perianal fissures and a fistulous tract",
          answer: false,
          note: "Fistulising perianal disease belongs to Crohn's, not ulcerative colitis.",
        },
        {
          id: "calprotectin",
          text: "Raised faecal calprotectin",
          answer: false,
          note: "Sensitive but not specific: it rises in both diseases, so it cannot discriminate.",
        },
      ],
      takeaway:
        "Both diseases cause bloody diarrhoea. Continuity from the rectum, without skip lesions, is what separates ulcerative colitis from Crohn's.",
    },
    detective: {
      title: "The Cold and the Fog",
      intro:
        "A 46-year-old woman comes in with three months of fatigue, weight gain and feeling cold. She takes no regular medicines.",
      clues: [
        "She has gained 6 kg despite eating less, and her voice has become hoarse.",
        "Her pulse is 52 bpm and her blood pressure 138/92 mmHg. She moves and speaks noticeably slowly.",
        "Her skin is dry and coarse, her hair is thinning, and the outer third of her eyebrows is sparse.",
        "There is a diffuse, firm goitre with a small, painless nodule.",
        "TSH is 18 mIU/L with a free T4 of 6 pmol/L, and anti-TPO antibodies are strongly positive.",
      ],
      suspects: [
        { id: "hypothyroid", label: "Hypothyroidism" },
        { id: "depression", label: "Major depression" },
        { id: "anaemia", label: "Iron-deficiency anaemia" },
        { id: "cfs", label: "Chronic fatigue syndrome" },
      ],
      answer: "hypothyroid",
      explanation:
        "Cold intolerance, weight gain, bradycardia, dry skin, a goitre and a high TSH with positive anti-TPO antibodies all point to Hashimoto's hypothyroidism.",
    },
    ranking: {
      scenario:
        "A 24-year-old student describes five years of recurrent throbbing headaches on one side, with nausea, light sensitivity and a strong family history.",
      prompt: "Rank these from most to least likely.",
      items: [
        {
          id: "migraine",
          label: "Migraine without aura",
          note: "Recurrent unilateral throbbing headache with nausea, photophobia and family history: classic migraine.",
        },
        {
          id: "tension",
          label: "Tension-type headache",
          note: "Possible, but tension headache is usually bilateral and pressure-like, and rarely causes vomiting.",
        },
        {
          id: "sah",
          label: "Subarachnoid haemorrhage",
          note: "Least likely: a thunderclap first-ever headache, not a five-year recurring pattern.",
        },
      ],
      correctOrder: ["migraine", "tension", "sah"],
    },
  },

  pharmacy: {
    duel: {
      title: "The Agitated Fever",
      vignette:
        "A 34-year-old woman on sertraline is started on tramadol for back pain. Two days later she is agitated, sweating, tremulous and febrile at 38.6 °C.",
      diagnoses: [
        {
          id: "serotonin",
          label: "Serotonin syndrome",
          note: "Rapid onset after adding a second serotonergic drug, with agitation, tremor, clonus and fever. This fits.",
        },
        {
          id: "nms",
          label: "Neuroleptic malignant syndrome",
          note: "NMS follows dopamine antagonists, builds over days, and gives lead-pipe rigidity with bradyreflexia. No antipsychotic here.",
        },
      ],
      answer: "serotonin",
      findings: [
        {
          id: "clonus",
          text: "Onset within 24 hours of adding a serotonergic drug, with hyperreflexia and ankle clonus",
          answer: true,
          note: "Speed of onset plus clonus and hyperreflexia is the most discriminating feature of serotonin syndrome.",
        },
        {
          id: "ck",
          text: "Lead-pipe rigidity with a creatine kinase above 10 000 U/L",
          answer: false,
          note: "That is NMS: rigidity with low reflexes and massive muscle breakdown.",
        },
        {
          id: "bradyreflexia",
          text: "Bradyreflexia with a fluctuating, muttering level of consciousness",
          answer: false,
          note: "Bradyreflexia points away from serotonin syndrome, which makes reflexes brisk.",
        },
        {
          id: "fever",
          text: "Fever and sweating",
          answer: false,
          note: "Both syndromes cause fever and autonomic instability, so it does not discriminate.",
        },
      ],
      takeaway:
        "Both are drug-induced hyperthermic emergencies. Serotonin syndrome is fast, with clonus and hyperreflexia; NMS is slow, with lead-pipe rigidity and bradyreflexia.",
    },
    detective: {
      title: "The Yellow Halos",
      intro:
        "A 78-year-old man on digoxin and amiodarone for atrial fibrillation presents with nausea, confusion and a slow pulse.",
      clues: [
        "He has vomited twice today and says everything looks yellow, with halos around the lights.",
        "His pulse is 44 bpm and irregular, and his blood pressure is 96/58 mmHg.",
        "Amiodarone was started three weeks ago for rhythm control.",
        "Potassium is 5.9 mmol/L and creatinine has risen from 88 to 140 µmol/L.",
        "The digoxin level is 3.4 nmol/L, well above the therapeutic range.",
      ],
      suspects: [
        { id: "digoxin", label: "Digoxin toxicity" },
        { id: "gastro", label: "Gastroenteritis" },
        { id: "acs", label: "Acute coronary syndrome" },
        { id: "uti", label: "Urinary tract infection" },
      ],
      answer: "digoxin",
      explanation:
        "Visual halos, vomiting, bradycardia and a raised digoxin level, precipitated by amiodarone and worsening renal function, is digoxin toxicity.",
    },
    ranking: {
      scenario:
        "A 55-year-old man on ramipril and spironolactone for heart failure has a potassium of 6.4 mmol/L on routine bloods. He feels entirely well.",
      prompt: "Rank these from most to least likely.",
      items: [
        {
          id: "drug",
          label: "Drug-induced hyperkalaemia",
          note: "An ACE inhibitor with a potassium-sparing diuretic is the commonest cause of a potassium this high, especially with mild renal impairment.",
        },
        {
          id: "haemolysis",
          label: "A haemolysed sample",
          note: "Always worth repeating, but it rarely pushes potassium to 6.4 mmol/L with no other abnormality.",
        },
        {
          id: "addison",
          label: "Adrenal insufficiency",
          note: "Least likely: Addison's would usually bring hypotension, weight loss and hyponatraemia.",
        },
      ],
      correctOrder: ["drug", "haemolysis", "addison"],
    },
  },

  dental: {
    duel: {
      title: "The Aching Molar",
      vignette:
        "A 40-year-old man has had a dull ache in an upper molar for three days. The tooth is tender to bite and there is a small swelling on the buccal gingiva near the root apex.",
      diagnoses: [
        {
          id: "periapical",
          label: "Periapical abscess",
          note: "A non-vital tooth with a carious lesion and apical swelling fits a periapical abscess.",
        },
        {
          id: "periodontal",
          label: "Periodontal abscess",
          note: "A periodontal abscess arises from a deep pocket on a vital tooth, with pus draining from the gingival margin.",
        },
      ],
      answer: "periapical",
      findings: [
        {
          id: "nonvital",
          text: "The tooth does not respond to cold testing and has a large carious lesion",
          answer: true,
          note: "Loss of vitality with caries is the most discriminating finding: the pulp is necrotic and the infection is apical.",
        },
        {
          id: "pocket",
          text: "A deep periodontal pocket with pus expressed from the gingival margin",
          answer: false,
          note: "That is the periodontal abscess pattern, so it argues against the diagnosis you chose.",
        },
        {
          id: "boneloss",
          text: "Generalised horizontal bone loss with grade II mobility",
          answer: false,
          note: "Chronic periodontitis, but not the cause of this acute swelling.",
        },
        {
          id: "percussion",
          text: "Tenderness to percussion with buccal swelling",
          answer: false,
          note: "Both abscesses are tender to percussion and both swell, so it does not discriminate.",
        },
      ],
      takeaway:
        "Both swell and both hurt on biting. Vitality testing and the presence of a deep pocket are what separate an apical from a periodontal abscess.",
    },
    detective: {
      title: "The Ulcer That Stayed",
      intro:
        "A 58-year-old man returns with a sore on the side of his tongue that has not healed. He smokes 20 a day and drinks most evenings.",
      clues: [
        "The ulcer has been present for six weeks and is completely painless.",
        "It has a rolled, raised edge with an indurated base, and it bleeds when he eats.",
        "He has had two courses of antibiotics from his GP with no change.",
        "A firm, non-tender lymph node is palpable at level II in the neck.",
        "He has lost 5 kg unintentionally over three months.",
      ],
      suspects: [
        { id: "scc", label: "Oral squamous cell carcinoma" },
        { id: "traumatic", label: "Traumatic ulcer" },
        { id: "aphthous", label: "Recurrent aphthous ulcer" },
        { id: "candidiasis", label: "Oral candidiasis" },
      ],
      answer: "scc",
      explanation:
        "A painless, indurated ulcer with a rolled edge, lasting six weeks, in a smoker with a fixed neck node and weight loss is oral squamous cell carcinoma until proven otherwise.",
    },
    ranking: {
      scenario:
        "A 30-year-old woman using a high-dose inhaled steroid has a burning mouth with white patches on the buccal mucosa that wipe off, leaving red mucosa beneath.",
      prompt: "Rank these from most to least likely.",
      items: [
        {
          id: "candidiasis",
          label: "Oral candidiasis",
          note: "Inhaled steroids deposit locally, and patches that wipe off leaving red mucosa are the classic picture.",
        },
        {
          id: "lichen",
          label: "Oral lichen planus",
          note: "Possible, but lichen planus shows fixed white striae that do not wipe off.",
        },
        {
          id: "scc",
          label: "Oral squamous cell carcinoma",
          note: "Least likely: a carcinoma is a persistent indurated ulcer or fixed plaque, not removable white patches.",
        },
      ],
      correctOrder: ["candidiasis", "lichen", "scc"],
    },
  },
};

export function getDuelCase(track) {
  return DUEL_CASES[track] ?? null;
}