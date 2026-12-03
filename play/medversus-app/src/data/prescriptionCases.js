export const PRESCRIPTION_CASES = {
  medicine: {
    title: "The Breathless Admission",
    patient: "68-year-old man",
    summary:
      "Three days of wheeze, purulent sputum and rising breathlessness. He is already on six regular medicines and his kidneys are not what they were.",
    comorbidities: ["COPD · GOLD 3", "Type 2 diabetes", "CKD stage 3b · eGFR 38", "Benign prostatic hyperplasia"],
    currentMedications: [
      "Salbutamol inhaler, 2 puffs when needed",
      "Tiotropium 18 µg inhaled daily",
      "Theophylline 300 mg twice daily",
      "Metformin 1 g twice daily",
      "Amlodipine 10 mg daily",
      "Tamsulosin 0.4 mg nightly",
    ],
    build: {
      prompt: "Select the medicines you would prescribe for this exacerbation.",
      formulary: [
        {
          id: "prednisolone",
          name: "Prednisolone",
          detail: "30 mg daily for 5 days",
          verdict: "appropriate",
          note: "A short oral steroid course shortens recovery and reduces treatment failure in an infective COPD exacerbation.",
        },
        {
          id: "amoxicillin",
          name: "Amoxicillin",
          detail: "500 mg three times daily for 5 days",
          verdict: "appropriate",
          note: "First-line antibiotic when the sputum turns purulent alongside worsening breathlessness.",
        },
        {
          id: "ciprofloxacin",
          name: "Ciprofloxacin",
          detail: "500 mg twice daily for 5 days",
          verdict: "interaction",
          note: "Ciprofloxacin blocks CYP1A2 and pushes theophylline into toxicity: vomiting, arrhythmia and seizures. A safer antibiotic is needed.",
        },
        {
          id: "propranolol",
          name: "Propranolol",
          detail: "40 mg twice daily",
          verdict: "contraindication",
          note: "Non-selective beta blockade causes bronchospasm in COPD and blocks the effect of his salbutamol.",
        },
        {
          id: "ibuprofen",
          name: "Ibuprofen",
          detail: "400 mg three times daily",
          verdict: "contraindication",
          note: "An NSAID at an eGFR of 38 risks acute kidney injury, fluid retention and hyperkalaemia.",
        },
      ],
    },
    deprescribe: {
      prompt: "Three weeks later he takes six regular medicines. Which one is unsafe to continue?",
      medications: [
        {
          id: "salbutamol",
          name: "Salbutamol inhaler",
          detail: "2 puffs when needed",
          safe: true,
          note: "His reliever for breathlessness. Keep it available.",
        },
        {
          id: "tiotropium",
          name: "Tiotropium",
          detail: "18 µg inhaled daily",
          safe: true,
          note: "Maintenance bronchodilator that reduces exacerbations.",
        },
        {
          id: "theophylline",
          name: "Theophylline",
          detail: "300 mg twice daily",
          safe: true,
          note: "A narrow therapeutic index, so it needs level monitoring, but it is not the medicine to stop here.",
        },
        {
          id: "metformin",
          name: "Metformin",
          detail: "1 g twice daily",
          safe: true,
          note: "Continue at an eGFR of 38 with a dose review. It is not the unsafe medicine.",
        },
        {
          id: "amlodipine",
          name: "Amlodipine",
          detail: "10 mg daily",
          safe: true,
          note: "Controls his blood pressure without touching his airways.",
        },
        {
          id: "propranolol",
          name: "Propranolol",
          detail: "40 mg twice daily, started for tremor",
          safe: false,
          note: "Added for tremor: non-selective beta blockade in COPD causes bronchospasm and blocks salbutamol. Stop it.",
        },
      ],
    },
  },

  pharmacy: {
    title: "The Frail Discharge",
    patient: "79-year-old woman",
    summary:
      "Three weeks of worsening knee pain after a fall. She is anticoagulated for atrial fibrillation, her heart is failing, and her kidneys are frail.",
    comorbidities: [
      "Atrial fibrillation · warfarin, INR 2.6",
      "Heart failure with reduced ejection fraction",
      "CKD stage 3a · eGFR 52",
      "Osteoarthritis of both knees",
      "Depression",
    ],
    currentMedications: [
      "Warfarin, dose adjusted to INR",
      "Bisoprolol 5 mg daily",
      "Furosemide 40 mg daily",
      "Sertraline 50 mg daily",
      "Paracetamol 1 g when needed",
    ],
    build: {
      prompt: "Select the analgesia you would add for her knee pain.",
      formulary: [
        {
          id: "paracetamol",
          name: "Paracetamol",
          detail: "1 g four times daily",
          verdict: "appropriate",
          note: "First-line analgesia in older adults and safe alongside warfarin, heart failure and reduced renal function.",
        },
        {
          id: "topical-diclofenac",
          name: "Topical diclofenac gel",
          detail: "2% gel, 2 g four times daily to the knee",
          verdict: "appropriate",
          note: "Topical NSAIDs give local relief with minimal systemic absorption, so warfarin, the heart and the kidneys are largely spared.",
        },
        {
          id: "ibuprofen",
          name: "Ibuprofen",
          detail: "400 mg three times daily",
          verdict: "interaction",
          note: "An oral NSAID with warfarin multiplies gastrointestinal bleeding risk, and it destabilises heart failure and renal function.",
        },
        {
          id: "diclofenac",
          name: "Diclofenac",
          detail: "50 mg twice daily",
          verdict: "contraindication",
          note: "Oral NSAIDs are contraindicated in heart failure with reduced ejection fraction: fluid retention and decompensation.",
        },
        {
          id: "amitriptyline",
          name: "Amitriptyline",
          detail: "25 mg at night",
          verdict: "contraindication",
          note: "Anticholinergic burden in a 79-year-old means confusion, falls and urinary retention, and it adds serotonergic risk with sertraline.",
        },
      ],
    },
    deprescribe: {
      prompt: "She is now on seven medicines. Which one should be stopped?",
      medications: [
        {
          id: "warfarin",
          name: "Warfarin",
          detail: "dose adjusted, INR 2.6",
          safe: true,
          note: "Stroke prevention in atrial fibrillation. Keep it.",
        },
        {
          id: "bisoprolol",
          name: "Bisoprolol",
          detail: "5 mg daily",
          safe: true,
          note: "Evidence-based in heart failure with reduced ejection fraction.",
        },
        {
          id: "furosemide",
          name: "Furosemide",
          detail: "40 mg daily",
          safe: true,
          note: "Keeps her congested heart dry.",
        },
        {
          id: "sertraline",
          name: "Sertraline",
          detail: "50 mg daily",
          safe: true,
          note: "Treats her depression and is not the culprit.",
        },
        {
          id: "omeprazole",
          name: "Omeprazole",
          detail: "20 mg daily",
          safe: true,
          note: "Gastroprotection on top of warfarin at her age.",
        },
        {
          id: "ibuprofen",
          name: "Ibuprofen",
          detail: "400 mg three times daily, started three weeks ago",
          safe: false,
          note: "Started by an urgent care doctor for knee pain: with warfarin and heart failure it causes bleeding and decompensation. Stop it and use paracetamol with topical gel.",
        },
      ],
    },
  },

  dental: {
    title: "The Extraction List",
    patient: "62-year-old man",
    summary:
      "A surgical extraction of a lower molar this afternoon. He is anticoagulated, diabetic, and has bled from an ulcer before.",
    comorbidities: [
      "Atrial fibrillation · warfarin, INR 2.5",
      "Type 2 diabetes · HbA1c 8.1%",
      "Previous peptic ulcer",
      "Hypertension",
    ],
    currentMedications: [
      "Warfarin 4 mg daily",
      "Ramipril 5 mg daily",
      "Metformin 1 g twice daily",
      "Atorvastatin 20 mg nightly",
      "Omeprazole 20 mg daily",
    ],
    build: {
      prompt: "Select what you would prescribe for after the extraction.",
      formulary: [
        {
          id: "paracetamol",
          name: "Paracetamol",
          detail: "1 g four times daily",
          verdict: "appropriate",
          note: "The analgesic of choice with anticoagulation and a peptic ulcer history.",
        },
        {
          id: "chlorhexidine",
          name: "Chlorhexidine 0.2% mouthwash",
          detail: "10 ml twice daily, starting tomorrow",
          verdict: "appropriate",
          note: "Reduces plaque at the socket without any systemic effect. Rinsing waits 24 hours so the clot is not disturbed.",
        },
        {
          id: "ibuprofen",
          name: "Ibuprofen",
          detail: "400 mg three times daily",
          verdict: "contraindication",
          note: "An NSAID with warfarin and a previous ulcer is a high-risk combination for gastrointestinal bleeding, and it delays socket healing.",
        },
        {
          id: "aspirin",
          name: "Aspirin",
          detail: "300 mg three times daily",
          verdict: "interaction",
          note: "Adds antiplatelet effect on top of warfarin, so bleeding risk rises sharply. This is not an analgesic dose either.",
        },
        {
          id: "metronidazole",
          name: "Metronidazole",
          detail: "400 mg three times daily",
          verdict: "interaction",
          note: "Inhibits warfarin metabolism and can send the INR into a dangerous range, and it is unnecessary after an uncomplicated extraction.",
        },
      ],
    },
    deprescribe: {
      prompt: "At his review he takes six medicines. Which one should be stopped?",
      medications: [
        {
          id: "warfarin",
          name: "Warfarin",
          detail: "4 mg daily, INR 2.5",
          safe: true,
          note: "Continue for his atrial fibrillation; extractions can proceed at this INR with local measures.",
        },
        {
          id: "ramipril",
          name: "Ramipril",
          detail: "5 mg daily",
          safe: true,
          note: "Blood pressure control, with no bearing on the socket.",
        },
        {
          id: "metformin",
          name: "Metformin",
          detail: "1 g twice daily",
          safe: true,
          note: "Diabetes control, unrelated to the bleeding risk.",
        },
        {
          id: "atorvastatin",
          name: "Atorvastatin",
          detail: "20 mg nightly",
          safe: true,
          note: "Cardiovascular prevention, safe to continue.",
        },
        {
          id: "omeprazole",
          name: "Omeprazole",
          detail: "20 mg daily",
          safe: true,
          note: "Protects his ulcer history while he is anticoagulated.",
        },
        {
          id: "ibuprofen",
          name: "Ibuprofen",
          detail: "400 mg three times daily, started after the extraction",
          safe: false,
          note: "An NSAID with warfarin and a previous ulcer: high bleeding risk and poor socket healing. Stop it.",
        },
      ],
    },
  },
};

export function getPrescriptionCase(track) {
  return PRESCRIPTION_CASES[track] ?? null;
}