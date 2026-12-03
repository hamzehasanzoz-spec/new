export const MODE_ORDER = ["rapid", "cases", "labs", "dose", "safety", "triage"];

export const QUESTION_BANK = {
  medicine: {
    rapid: [
      {
        id: "med-rapid-1",
        prompt: "What is the normal resting heart rate for a healthy adult?",
        options: ["40–59 bpm", "60–100 bpm", "101–120 bpm", "121–150 bpm"],
        answer: 1,
        explanation: "60–100 bpm at rest. Below 60 is bradycardia, above 100 is tachycardia.",
      },
      {
        id: "med-rapid-2",
        prompt: "What is the most common cause of community-acquired pneumonia?",
        options: ["Streptococcus pneumoniae", "Mycoplasma pneumoniae", "Legionella pneumophila", "Klebsiella pneumoniae"],
        answer: 0,
        explanation: "Streptococcus pneumoniae remains the most common pathogen in community-acquired pneumonia.",
      },
      {
        id: "med-rapid-3",
        prompt: "What is the first-line treatment for anaphylaxis?",
        options: ["Oral antihistamine", "IV hydrocortisone", "Intramuscular adrenaline", "Nebulised salbutamol"],
        answer: 2,
        explanation: "IM adrenaline into the anterolateral thigh is first-line; steroids and antihistamines are adjuncts.",
      },
      {
        id: "med-rapid-4",
        prompt: "Which vitamin deficiency causes night blindness?",
        options: ["Vitamin A", "Vitamin B12", "Vitamin C", "Vitamin D"],
        answer: 0,
        explanation: "Vitamin A is required for rhodopsin; deficiency causes night blindness and xerophthalmia.",
      },
    ],
    cases: [
      {
        id: "med-case-1",
        prompt:
          "A 58-year-old man arrives with crushing central chest pain and sweating. ECG shows ST elevation in leads II, III and aVF. What is the diagnosis?",
        options: ["Inferior STEMI", "Anterior STEMI", "Acute pericarditis", "Pulmonary embolism"],
        answer: 0,
        explanation: "ST elevation in the inferior leads (II, III, aVF) localises an inferior STEMI, usually from right coronary occlusion.",
      },
      {
        id: "med-case-2",
        prompt:
          "A 22-year-old woman reports weight gain, cold intolerance and constipation. TSH is high with a low free T4. What is the diagnosis?",
        options: ["Primary hypothyroidism", "Subclinical hyperthyroidism", "Secondary hypothyroidism", "Sick euthyroid syndrome"],
        answer: 0,
        explanation: "A high TSH with low free T4 means the thyroid gland itself is failing: primary hypothyroidism, most often Hashimoto.",
      },
      {
        id: "med-case-3",
        prompt:
          "A 34-year-old man has three weeks of fever, night sweats, weight loss and haemoptysis. Chest X-ray shows apical cavitation. What is the most likely diagnosis?",
        options: ["Pulmonary tuberculosis", "Community-acquired pneumonia", "Lung adenocarcinoma", "Bronchiectasis"],
        answer: 0,
        explanation: "Constitutional symptoms with upper-lobe cavitation is reactivation tuberculosis until proven otherwise.",
      },
      {
        id: "med-case-4",
        prompt:
          "A 6-year-old boy develops periorbital oedema and frothy urine. Albumin is low, proteinuria is 4+ and there are no red cell casts. What is the likely cause?",
        options: ["Minimal change disease", "IgA nephropathy", "Post-streptococcal glomerulonephritis", "Alport syndrome"],
        answer: 0,
        explanation: "A nephrotic picture with selective protein loss and no haematuria in a child points to minimal change disease.",
      },
    ],
    labs: [
      {
        id: "med-lab-1",
        prompt: "Arterial blood gas: pH 7.30, PaCO2 30 mmHg, bicarbonate 15 mmol/L. How do you describe this?",
        options: [
          "Metabolic acidosis with respiratory compensation",
          "Respiratory acidosis with metabolic compensation",
          "Metabolic alkalosis",
          "Respiratory alkalosis",
        ],
        answer: 0,
        explanation: "Low bicarbonate drives the acidosis and the low PaCO2 is the lungs compensating by hyperventilating.",
      },
      {
        id: "med-lab-2",
        prompt: "Potassium is 6.4 mmol/L with peaked T waves and a widening QRS. What is the immediate priority?",
        options: ["IV calcium gluconate", "Oral potassium binder", "Urgent dialysis", "IV furosemide"],
        answer: 0,
        explanation: "With ECG changes, calcium stabilises the myocardium first; insulin-dextrose and potassium removal follow.",
      },
      {
        id: "med-lab-3",
        prompt: "Hb 9.1 g/dL, MCV 72 fL, ferritin 8 ng/mL. What is the diagnosis?",
        options: ["Iron deficiency anaemia", "Vitamin B12 deficiency", "Thalassaemia trait", "Anaemia of chronic disease"],
        answer: 0,
        explanation: "Microcytic anaemia with a low ferritin is iron deficiency until proven otherwise.",
      },
      {
        id: "med-lab-4",
        prompt: "A patient on warfarin has an INR of 6.5 with no bleeding. What is the appropriate step?",
        options: [
          "Withhold warfarin and give oral vitamin K",
          "Give fresh frozen plasma immediately",
          "Continue the same dose and recheck in a week",
          "Start a heparin infusion",
        ],
        answer: 0,
        explanation: "An INR of 6.5 without bleeding is treated by withholding warfarin and giving low-dose oral vitamin K.",
      },
    ],
    dose: [
      {
        id: "med-dose-1",
        prompt: "A 70 kg adult needs IM adrenaline for anaphylaxis. What volume of 1 mg/mL (1:1000) solution do you draw up?",
        options: ["0.5 mL", "1 mL", "2 mL", "5 mL"],
        answer: 0,
        explanation: "The adult dose is 0.5 mg, which is 0.5 mL of the 1 mg/mL solution.",
      },
      {
        id: "med-dose-2",
        prompt: "What is the maximum daily dose of paracetamol for a healthy adult?",
        options: ["2 g", "3 g", "4 g", "6 g"],
        answer: 2,
        explanation: "4 g per day in divided doses; lower the ceiling in liver disease, low body weight or chronic alcohol use.",
      },
      {
        id: "med-dose-3",
        prompt: "Using the 4-2-1 rule, what hourly maintenance fluid rate does a 20 kg child need?",
        options: ["40 mL/h", "50 mL/h", "60 mL/h", "80 mL/h"],
        answer: 2,
        explanation: "4 mL/kg for the first 10 kg (40) plus 2 mL/kg for the next 10 kg (20) gives 60 mL/h.",
      },
      {
        id: "med-dose-4",
        prompt: "A patient needs 500 mL of fluid over 4 hours. What rate do you set on the pump?",
        options: ["75 mL/h", "100 mL/h", "125 mL/h", "150 mL/h"],
        answer: 2,
        explanation: "500 mL divided by 4 hours is 125 mL/h.",
      },
    ],
    safety: [
      {
        id: "med-safe-1",
        prompt: "A patient on ramipril develops swelling of the lips and tongue. What is the correct action?",
        options: [
          "Stop ramipril permanently and avoid all ACE inhibitors",
          "Halve the dose and review in a week",
          "Add an antihistamine and continue ramipril",
          "Switch to a higher dose of the same drug",
        ],
        answer: 0,
        explanation:
          "ACE inhibitor angioedema can be fatal on re-exposure. Stop the drug and never rechallenge; an ARB may be considered with caution.",
      },
      {
        id: "med-safe-2",
        prompt: "A patient stable on warfarin asks about ibuprofen for back pain. What do you advise?",
        options: [
          "Avoid NSAIDs and use paracetamol instead",
          "Take ibuprofen with food and continue warfarin",
          "Double the warfarin dose to compensate",
          "NSAIDs are safe with warfarin if the INR is normal",
        ],
        answer: 0,
        explanation:
          "NSAIDs add an antiplatelet effect and gastric irritation, so the bleeding risk on warfarin is substantial.",
      },
      {
        id: "med-safe-3",
        prompt: "Which result should make you withhold metformin before an iodinated contrast scan?",
        options: ["eGFR 28 mL/min/1.73m²", "eGFR 75 mL/min/1.73m²", "HbA1c 7.2%", "Random glucose 9 mmol/L"],
        answer: 0,
        explanation:
          "Below an eGFR of 30 the lactic acidosis risk rises, so metformin is held around contrast and renal function rechecked.",
      },
      {
        id: "med-safe-4",
        prompt:
          "A patient on sertraline starts tramadol and develops agitation, clonus and a temperature of 38.9 °C. What is this?",
        options: [
          "Serotonin syndrome",
          "Neuroleptic malignant syndrome",
          "Malignant hyperthermia",
          "Anticholinergic toxicity",
        ],
        answer: 0,
        explanation:
          "Clonus with agitation and fever after adding a serotonergic drug is serotonin syndrome: stop the agents and cool the patient.",
      },
    ],
    triage: [
      {
        id: "med-tri-1",
        prompt: "Four patients are waiting. Who do you see first?",
        options: [
          "A 62-year-old with crushing chest pain and sweating",
          "A 24-year-old with a twisted ankle",
          "A 40-year-old with a rash for three days",
          "A 19-year-old requesting a sick note",
        ],
        answer: 0,
        explanation: "Chest pain with sweating could be an acute coronary syndrome: time-critical and first in line.",
      },
      {
        id: "med-tri-2",
        prompt: "A patient is drowsy with a blood pressure of 78/44 and cool peripheries. What comes first?",
        options: [
          "Call for senior help and start a fluid bolus",
          "Order a chest X-ray",
          "Take a full social history",
          "Give oral rehydration and reassess in an hour",
        ],
        answer: 0,
        explanation: "This is shock. Escalate and restore circulation before any investigation.",
      },
      {
        id: "med-tri-3",
        prompt: "Which patient needs a side room and airborne precautions immediately?",
        options: [
          "A patient with three weeks of cough, weight loss and haemoptysis",
          "A patient with an uncomplicated urinary infection",
          "A patient with iron deficiency anaemia",
          "A patient with a rash that resolved last month",
        ],
        answer: 0,
        explanation:
          "Chronic cough with weight loss and haemoptysis suggests infectious tuberculosis: isolate before anything else.",
      },
      {
        id: "med-tri-4",
        prompt:
          "A 30-year-old describes a sudden 'worst headache of my life' that started while lifting. What is the priority?",
        options: [
          "Urgent CT head to look for subarachnoid haemorrhage",
          "Reassure and prescribe paracetamol",
          "Arrange an outpatient MRI in six weeks",
          "Send home with a headache diary",
        ],
        answer: 0,
        explanation: "Thunderclap headache is a subarachnoid haemorrhage until imaging says otherwise.",
      },
    ],
  },

  pharmacy: {
    rapid: [
      {
        id: "pharm-rapid-1",
        prompt: "Which statin carries the greatest burden of CYP3A4 drug interactions?",
        options: ["Simvastatin", "Rosuvastatin", "Pravastatin", "Fluvastatin"],
        answer: 0,
        explanation: "Simvastatin is heavily metabolised by CYP3A4, so inhibitors such as clarithromycin sharply raise its levels.",
      },
      {
        id: "pharm-rapid-2",
        prompt: "Which agent reverses warfarin in a patient with major bleeding?",
        options: ["Vitamin K1 with prothrombin complex concentrate", "Protamine sulfate", "Naloxone", "Flumazenil"],
        answer: 0,
        explanation: "Vitamin K1 plus prothrombin complex concentrate replaces the clotting factors warfarin has blocked.",
      },
      {
        id: "pharm-rapid-3",
        prompt: "A persistent dry cough in a patient on antihypertensive therapy points to which class?",
        options: ["ACE inhibitors", "Thiazide diuretics", "Calcium channel blockers", "Alpha blockers"],
        answer: 0,
        explanation: "ACE inhibitors raise bradykinin, causing the classic dry cough; switching to an ARB usually resolves it.",
      },
      {
        id: "pharm-rapid-4",
        prompt: "What is the rare but serious adverse effect of metformin?",
        options: ["Lactic acidosis", "Hypoglycaemia", "Nephrogenic diabetes insipidus", "Pulmonary fibrosis"],
        answer: 0,
        explanation: "Metformin rarely causes lactic acidosis, which is why it is stopped when eGFR falls below 30.",
      },
    ],
    cases: [
      {
        id: "pharm-case-1",
        prompt:
          "A 72-year-old stable on warfarin starts trimethoprim for a urinary infection. Three days later the INR is 6.1. Why?",
        options: [
          "Trimethoprim inhibits CYP2C9, slowing warfarin metabolism",
          "Trimethoprim induces CYP2C9, increasing warfarin effect",
          "Trimethoprim increases platelet aggregation",
          "There is no interaction; the INR drifted",
        ],
        answer: 0,
        explanation: "Trimethoprim inhibits CYP2C9 and displaces protein binding, so warfarin exposure rises quickly.",
      },
      {
        id: "pharm-case-2",
        prompt: "A 28-year-old with asthma is offered propranolol for migraine prophylaxis. What is the concern?",
        options: [
          "Non-selective beta blockade can trigger bronchospasm",
          "Propranolol causes hyperthyroidism",
          "Propranolol is ineffective in migraine",
          "It interacts with inhaled salbutamol to cause hypertension",
        ],
        answer: 0,
        explanation: "Non-selective beta blockers block β2 receptors in the airway. Avoid them in asthma.",
      },
      {
        id: "pharm-case-3",
        prompt: "A 26-year-old on a combined oral contraceptive starts rifampicin for tuberculosis. What is the key counselling point?",
        options: [
          "Rifampicin induces enzymes and can cause contraceptive failure",
          "Rifampicin raises oestrogen levels and increases clot risk",
          "No change is needed if she takes the pill at night",
          "She must stop the contraceptive immediately and permanently",
        ],
        answer: 0,
        explanation: "Strong enzyme induction lowers contraceptive hormone levels; add a barrier method or use an alternative.",
      },
      {
        id: "pharm-case-4",
        prompt: "A 55-year-old on lithium adds ibuprofen for back pain and develops tremor and confusion. What happened?",
        options: [
          "NSAIDs reduce renal lithium clearance, causing toxicity",
          "Ibuprofen binds lithium in the gut and lowers levels",
          "Ibuprofen induces lithium metabolism",
          "The symptoms are unrelated to the combination",
        ],
        answer: 0,
        explanation: "NSAIDs reduce renal perfusion and lithium clearance, so levels rise. Monitor and avoid the combination.",
      },
    ],
    labs: [
      {
        id: "pharm-lab-1",
        prompt: "Digoxin level 2.9 ng/mL with nausea, bradycardia and visual halos. What is the priority?",
        options: [
          "Hold digoxin, check potassium and consider digoxin-specific antibody",
          "Give a further dose to stabilise the rhythm",
          "Start a calcium channel blocker",
          "Increase the dose and recheck tomorrow",
        ],
        answer: 0,
        explanation: "This is digoxin toxicity. Hold the drug, correct electrolytes and use Fab fragments for severe cases.",
      },
      {
        id: "pharm-lab-2",
        prompt: "A patient with type 2 diabetes has an eGFR of 24 mL/min/1.73m². What should happen to metformin?",
        options: ["Stop metformin", "Double the dose", "Continue unchanged", "Switch to a higher dose with food"],
        answer: 0,
        explanation: "Metformin is contraindicated below an eGFR of 30 because of lactic acidosis risk.",
      },
      {
        id: "pharm-lab-3",
        prompt: "Phenytoin level is 7 mg/L (target 10–20) in a patient having breakthrough seizures. What is the right action?",
        options: [
          "Increase the dose and recheck the level",
          "Stop phenytoin completely",
          "Add a second antiepileptic without changing the dose",
          "Repeat the level in a year",
        ],
        answer: 0,
        explanation: "The level is subtherapeutic; adjust the dose and monitor, remembering phenytoin's saturable kinetics.",
      },
      {
        id: "pharm-lab-4",
        prompt: "TSH is 8.5 mIU/L in a patient on levothyroxine whose dose has not changed for three months. What comes first?",
        options: [
          "Assess adherence and administration timing",
          "Double the dose immediately",
          "Stop levothyroxine",
          "Add liothyronine",
        ],
        answer: 0,
        explanation: "Poor adherence, or taking it with iron or calcium, explains most unexplained TSH rises.",
      },
    ],
    dose: [
      {
        id: "pharm-dose-1",
        prompt: "Vancomycin loading dose is 25 mg/kg for an 80 kg patient. What dose do you prepare?",
        options: ["1 g", "1.5 g", "2 g", "3 g"],
        answer: 2,
        explanation: "25 mg × 80 kg = 2000 mg, given as a 2 g loading dose.",
      },
      {
        id: "pharm-dose-2",
        prompt: "Gentamicin 5 mg/kg once daily for a 60 kg patient. What dose?",
        options: ["150 mg", "240 mg", "300 mg", "400 mg"],
        answer: 2,
        explanation: "5 mg × 60 kg = 300 mg once daily, adjusted by levels and renal function.",
      },
      {
        id: "pharm-dose-3",
        prompt: "Enoxaparin 1 mg/kg twice daily for a 70 kg patient treated for a DVT. What is the dose?",
        options: ["40 mg once daily", "70 mg twice daily", "100 mg once daily", "140 mg twice daily"],
        answer: 1,
        explanation: "Treatment dosing is 1 mg/kg twice daily: 70 mg every 12 hours.",
      },
      {
        id: "pharm-dose-4",
        prompt: "A 2% lidocaine solution contains how many milligrams per millilitre?",
        options: ["2 mg/mL", "10 mg/mL", "20 mg/mL", "40 mg/mL"],
        answer: 2,
        explanation: "Percentage × 10 gives mg/mL: 2% is 20 mg/mL.",
      },
    ],
    safety: [
      {
        id: "pharm-safe-1",
        prompt: "A prescription reads methotrexate 7.5 mg daily for rheumatoid arthritis. What is the concern?",
        options: [
          "Methotrexate is weekly; daily dosing causes fatal marrow suppression",
          "The dose is too low to work",
          "It should be taken with calcium",
          "Daily dosing is standard for rheumatoid arthritis",
        ],
        answer: 0,
        explanation:
          "Methotrexate in rheumatology is once weekly. Daily dosing is a classic fatal error: clarify before dispensing.",
      },
      {
        id: "pharm-safe-2",
        prompt: "Which counselling point is essential before dispensing isotretinoin to a 22-year-old woman?",
        options: [
          "A pregnancy prevention programme with monthly testing",
          "Take it with antacids to reduce nausea",
          "Double the dose if the acne worsens",
          "It is safe in pregnancy at low doses",
        ],
        answer: 0,
        explanation: "Isotretinoin is highly teratogenic; a pregnancy prevention programme is mandatory.",
      },
      {
        id: "pharm-safe-3",
        prompt: "A patient takes levothyroxine each morning with a calcium supplement. What do you advise?",
        options: [
          "Separate them by at least four hours",
          "Take both together on an empty stomach",
          "Stop the calcium permanently",
          "Take the levothyroxine at night with the calcium",
        ],
        answer: 0,
        explanation: "Calcium and iron bind levothyroxine and cut absorption; separate the doses by four hours.",
      },
      {
        id: "pharm-safe-4",
        prompt: "Why should aspirin be avoided for fever in a child with a viral illness?",
        options: [
          "It is linked to Reye's syndrome",
          "It causes hyperglycaemia",
          "It is inactivated by viruses",
          "It causes rickets",
        ],
        answer: 0,
        explanation: "Aspirin in febrile viral illness in children is associated with Reye's syndrome: use paracetamol or ibuprofen.",
      },
    ],
    triage: [
      {
        id: "pharm-tri-1",
        prompt: "Which prescription do you query before anything else?",
        options: [
          "Digoxin 1.25 mg once daily (usual 0.125 mg)",
          "Paracetamol 1 g four times daily",
          "Amoxicillin 500 mg three times daily",
          "Omeprazole 20 mg daily",
        ],
        answer: 0,
        explanation:
          "That is a tenfold digoxin overdose on a narrow therapeutic index drug: stop and clarify immediately.",
      },
      {
        id: "pharm-tri-2",
        prompt: "A patient calls saying their lips are swelling after starting a new ACE inhibitor. What do you do?",
        options: [
          "Treat as an emergency: stop the drug and call an ambulance",
          "Book a routine review next week",
          "Advise an antihistamine and continuing the drug",
          "Suggest doubling the dose to build tolerance",
        ],
        answer: 0,
        explanation: "Angioedema can obstruct the airway. This needs emergency assessment, not a routine appointment.",
      },
      {
        id: "pharm-tri-3",
        prompt: "A patient with asthma asks for propranolol for migraine. What is your response?",
        options: [
          "Contact the prescriber: non-selective beta blockers can cause bronchospasm",
          "Dispense it with a salbutamol inhaler",
          "Dispense half the dose",
          "It is safe because the asthma is mild",
        ],
        answer: 0,
        explanation:
          "Non-selective beta blockade can trigger severe bronchospasm in asthma; the prescriber needs an alternative.",
      },
      {
        id: "pharm-tri-4",
        prompt: "A parent asks for something for a 3-year-old's fever. Which is the safest first choice?",
        options: [
          "Weight-based paracetamol with clear dosing instructions",
          "Adult aspirin tablets halved",
          "Codeine syrup",
          "Ibuprofen on an empty stomach",
        ],
        answer: 0,
        explanation:
          "Weight-based paracetamol is the standard first-line antipyretic in young children; aspirin and codeine are avoided.",
      },
    ],
  },

  dental: {
    rapid: [
      {
        id: "dent-rapid-1",
        prompt: "Which tooth is most commonly impacted?",
        options: ["Mandibular third molar", "Maxillary central incisor", "Mandibular first molar", "Maxillary canine"],
        answer: 0,
        explanation: "The lower third molar is the most frequently impacted tooth.",
      },
      {
        id: "dent-rapid-2",
        prompt: "Which local anaesthetic is used most routinely in dentistry?",
        options: [
          "Lidocaine 2% with 1:100,000 adrenaline",
          "Bupivacaine 0.5% plain",
          "Articaine 4% with 1:200,000 adrenaline",
          "Prilocaine 3% with felypressin",
        ],
        answer: 0,
        explanation: "Lidocaine 2% with 1:100,000 adrenaline is the standard: fast onset, reliable depth, vasoconstriction.",
      },
      {
        id: "dent-rapid-3",
        prompt: "Which nerve supplies the mandibular molars?",
        options: ["Inferior alveolar nerve", "Long buccal nerve", "Greater palatine nerve", "Nasopalatine nerve"],
        answer: 0,
        explanation: "The inferior alveolar nerve supplies the mandibular posterior teeth; the long buccal covers buccal soft tissue.",
      },
      {
        id: "dent-rapid-4",
        prompt: "What is the earliest clinically visible sign of dental caries?",
        options: ["White spot lesion", "Frank cavitation", "Pulpal exposure", "Periapical radiolucency"],
        answer: 0,
        explanation: "Demineralisation first appears as a chalky white spot, before the surface breaks down.",
      },
    ],
    cases: [
      {
        id: "dent-case-1",
        prompt:
          "A 28-year-old has sharp pain to cold that disappears seconds after the stimulus, with no spontaneous pain. What is the diagnosis?",
        options: ["Reversible pulpitis", "Irreversible pulpitis", "Periapical abscess", "Periodontal abscess"],
        answer: 0,
        explanation: "Stimulus-dependent, short-lived pain suggests reversible pulpitis; spontaneous lingering pain suggests irreversible disease.",
      },
      {
        id: "dent-case-2",
        prompt:
          "A 45-year-old presents with fever, bilateral submandibular swelling, a raised floor of the mouth and trismus after a lower molar infection. What is this?",
        options: ["Ludwig's angina", "Pericoronitis", "Sinusitis", "Trigeminal neuralgia"],
        answer: 0,
        explanation: "Bilateral submandibular and sublingual swelling with a raised floor of mouth is Ludwig's angina: emergency referral for airway protection.",
      },
      {
        id: "dent-case-3",
        prompt:
          "An 11-year-old has deep caries in a vital first permanent molar with an open apex and no periapical pathology. What is the preferred approach?",
        options: [
          "Vital pulp therapy (pulpotomy) to allow apexogenesis",
          "Immediate extraction",
          "Root canal treatment with an apical plug only",
          "Leave it and review in a year",
        ],
        answer: 0,
        explanation: "Vital pulp therapy preserves the pulp so the root can continue forming in an immature tooth.",
      },
      {
        id: "dent-case-4",
        prompt:
          "A 62-year-old smoker has a non-scrapable white patch on the buccal mucosa present for three months. What is the next step?",
        options: [
          "Biopsy to exclude dysplasia",
          "Reassure and review in six months",
          "Prescribe an antifungal and review",
          "Reassure and advise stopping smoking only",
        ],
        answer: 0,
        explanation: "A persistent non-scrapable white patch is leukoplakia and needs biopsy to rule out dysplasia or malignancy.",
      },
    ],
    labs: [
      {
        id: "dent-lab-1",
        prompt: "A patient on warfarin has an INR of 4.2 and needs an extraction. What do you do?",
        options: [
          "Defer and liaise with the physician managing anticoagulation",
          "Proceed immediately without changes",
          "Stop warfarin for two weeks and extract",
          "Give vitamin K and extract the same visit",
        ],
        answer: 0,
        explanation: "An INR above the usual extraction range needs medical review first; never adjust anticoagulation yourself.",
      },
      {
        id: "dent-lab-2",
        prompt: "Platelets are 55 × 10⁹/L before a surgical extraction. What is the concern?",
        options: [
          "High bleeding risk; defer and seek haematology advice",
          "High thrombosis risk; give aspirin",
          "No concern; platelets only matter below 20",
          "Risk of infection only",
        ],
        answer: 0,
        explanation: "Platelets under 50 increase bleeding substantially for surgery; plan with haematology input.",
      },
      {
        id: "dent-lab-3",
        prompt: "HbA1c is 10.2% in a patient with generalised periodontitis. What does this mean for care?",
        options: [
          "Poor glycaemic control worsens periodontal disease and healing",
          "Diabetes has no effect on periodontal health",
          "Extraction is contraindicated at any HbA1c",
          "The HbA1c should be repeated only after dental treatment",
        ],
        answer: 0,
        explanation: "Poor glycaemic control drives inflammation and impaired healing; coordinate care with the diabetes team.",
      },
      {
        id: "dent-lab-4",
        prompt: "Maximum lidocaine with adrenaline is 7 mg/kg. For a 70 kg patient, what is the ceiling?",
        options: ["280 mg", "350 mg", "490 mg", "700 mg"],
        answer: 2,
        explanation: "7 mg × 70 kg = 490 mg, roughly 24.5 mL of 2% lidocaine with adrenaline.",
      },
    ],
    dose: [
      {
        id: "dent-dose-1",
        prompt: "1:100,000 adrenaline contains how much adrenaline per millilitre?",
        options: ["0.001 mg/mL", "0.01 mg/mL", "0.1 mg/mL", "1 mg/mL"],
        answer: 1,
        explanation: "1 g in 100,000 mL equals 1 mg in 100 mL, or 0.01 mg/mL.",
      },
      {
        id: "dent-dose-2",
        prompt: "A patient takes ibuprofen 400 mg every 6 hours. What is the daily total?",
        options: ["800 mg", "1200 mg", "1600 mg", "2400 mg"],
        answer: 2,
        explanation: "Four doses of 400 mg gives 1600 mg per day.",
      },
      {
        id: "dent-dose-3",
        prompt: "A 20 kg child needs amoxicillin 25 mg/kg/day divided into two doses. What is each dose?",
        options: ["125 mg", "250 mg", "500 mg", "750 mg"],
        answer: 1,
        explanation: "25 mg × 20 kg = 500 mg per day, split into 250 mg twice daily.",
      },
      {
        id: "dent-dose-4",
        prompt: "How many millilitres of 2% lidocaine are in one standard dental cartridge?",
        options: ["1.0 mL", "1.8 mL", "2.2 mL", "3.0 mL"],
        answer: 1,
        explanation: "A standard dental cartridge holds 1.8 mL, so about 36 mg of lidocaine at 2%.",
      },
    ],
    safety: [
      {
        id: "dent-safe-1",
        prompt: "A patient with a prosthetic heart valve needs an extraction. What is the recommended prophylaxis?",
        options: [
          "Amoxicillin 2 g orally 30–60 minutes before the procedure",
          "No prophylaxis is ever needed",
          "Amoxicillin 500 mg for five days afterwards",
          "Clindamycin 600 mg after the extraction",
        ],
        answer: 0,
        explanation: "A single 2 g oral dose of amoxicillin 30–60 minutes before the procedure is the standard regimen.",
      },
      {
        id: "dent-safe-2",
        prompt: "A patient becomes pale and tachycardic seconds after an inferior alveolar injection. What is the likely cause?",
        options: [
          "Intravascular injection of adrenaline",
          "An allergic reaction to the needle",
          "Local anaesthetic underdose",
          "A delayed hypersensitivity reaction",
        ],
        answer: 0,
        explanation:
          "Immediate palpitations after injection usually mean the solution entered a vessel: stop, aspirate and monitor.",
      },
      {
        id: "dent-safe-3",
        prompt: "Which history makes you avoid ibuprofen after a dental extraction?",
        options: [
          "Aspirin-sensitive asthma",
          "Well-controlled hypothyroidism",
          "A childhood fracture",
          "Mild hay fever",
        ],
        answer: 0,
        explanation: "NSAIDs can trigger severe bronchospasm in aspirin-sensitive respiratory disease.",
      },
      {
        id: "dent-safe-4",
        prompt: "A patient with a documented penicillin allergy needs an antibiotic for a dental abscess. Which is appropriate?",
        options: ["Azithromycin", "Amoxicillin", "Co-amoxiclav", "Phenoxymethylpenicillin"],
        answer: 0,
        explanation: "Azithromycin is a suitable alternative in true penicillin allergy; the other three are penicillins.",
      },
    ],
    triage: [
      {
        id: "dent-tri-1",
        prompt: "Which patient must be referred immediately?",
        options: [
          "Bilateral submandibular swelling with a raised floor of mouth and difficulty swallowing",
          "A chipped incisor with no pain",
          "A carious molar with no swelling",
          "Mild gingivitis at a routine check",
        ],
        answer: 0,
        explanation: "That is Ludwig's angina with airway risk: emergency referral, not a routine appointment.",
      },
      {
        id: "dent-tri-2",
        prompt: "A patient is bleeding heavily from an extraction socket 30 minutes after leaving. What is the first step?",
        options: [
          "Sit them upright and apply firm pressure with a gauze pack",
          "Send them home with a mouth rinse",
          "Prescribe antibiotics",
          "Book them in for next week",
        ],
        answer: 0,
        explanation: "Direct pressure with a gauze pack for 10–20 minutes controls most post-extraction bleeding.",
      },
      {
        id: "dent-tri-3",
        prompt: "Which finding is a red flag for oral malignancy?",
        options: [
          "An ulcer that has not healed after three weeks",
          "An ulcer that resolved in five days",
          "A white patch from a recent burn",
          "A canker sore after spicy food",
        ],
        answer: 0,
        explanation: "Any ulcer persisting beyond three weeks needs urgent assessment and biopsy.",
      },
      {
        id: "dent-tri-4",
        prompt: "A child arrives with a permanent tooth knocked out and stored in milk. What is the priority?",
        options: [
          "Reimplant the tooth as soon as possible",
          "Scrub the root clean and leave it to dry",
          "Wait for the swelling to settle first",
          "Store it in water and review tomorrow",
        ],
        answer: 0,
        explanation:
          "Reimplanting quickly, ideally within 60 minutes, gives the best chance of the periodontal ligament surviving.",
      },
    ],
  },
};

export function getQuestions(track, modeId) {
  return QUESTION_BANK[track]?.[modeId] ?? [];
}

export function buildSimulation(track) {
  return MODE_ORDER.flatMap((modeId) => getQuestions(track, modeId).slice(0, 2)).slice(0, 8);
}