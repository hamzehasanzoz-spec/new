export const ESCAPE_TIME_LIMIT = 600; // 10 minutes

export const ESCAPE_ROOMS = {
  medicine: {
    title: "The Crushing Hour",
    scenario:
      "A 58-year-old man is wheeled in with crushing central chest pain, sweating and a grey complexion. The door clicks shut behind you and the monitor starts to alarm.",
    puzzles: [
      {
        id: "med-esc-1",
        type: "Interpret the data",
        prompt:
          "Vitals: BP 88/54 mmHg, HR 118 bpm, SpO₂ 94%, cool peripheries. Troponin 480 ng/L, lactate 3.8 mmol/L. What is happening?",
        options: [
          "An acute myocardial infarction with cardiogenic shock",
          "Stable angina with normal perfusion",
          "A pulmonary embolism with normal cardiac output",
          "Anxiety with hyperventilation",
        ],
        answer: 0,
        explanation:
          "A high troponin with hypotension, tachycardia and a raised lactate means infarction with poor perfusion: cardiogenic shock.",
      },
      {
        id: "med-esc-2",
        type: "Choose the next step",
        prompt:
          "The ECG shows ST elevation in leads II, III and aVF. He stays hypotensive. What is the most appropriate next step?",
        options: [
          "Bedside echocardiography while activating the cath lab",
          "Wait for a second troponin before any treatment",
          "Exercise stress testing",
          "Discharge with analgesia and review in the morning",
        ],
        answer: 0,
        explanation:
          "Bedside echo identifies the cause of the shock, such as right ventricular involvement, without delaying emergency reperfusion.",
      },
      {
        id: "med-esc-3",
        type: "Pick the intervention",
        prompt:
          "He becomes bradycardic at 42 bpm with a falling blood pressure and ongoing inferior ischaemia. What do you give first?",
        options: [
          "Atropine 500 micrograms IV",
          "IV metoprolol",
          "IV adenosine",
          "Sublingual nitrate",
        ],
        answer: 0,
        explanation:
          "Inferior infarction often involves the AV node. Atropine reverses the vagally driven bradycardia; beta blockers, adenosine and nitrates would deepen the shock.",
      },
    ],
  },

  pharmacy: {
    title: "The Interaction Vault",
    scenario:
      "A 72-year-old woman on long-term warfarin arrives for a medication review. She started a new antibiotic four days ago. The INR machine beeps and the room goes quiet.",
    puzzles: [
      {
        id: "pharm-esc-1",
        type: "Interpret the data",
        prompt:
          "INR is 6.1 today; it was 2.4 two weeks ago. Platelets 180 × 10⁹/L, no bruising or active bleeding. What does this tell you?",
        options: [
          "A clinically significant drug interaction raising bleeding risk",
          "The INR result is a laboratory error",
          "Warfarin has stopped working",
          "Nothing has changed clinically",
        ],
        answer: 0,
        explanation:
          "A jump from 2.4 to 6.1 after a new drug is an interaction: antibiotics such as trimethoprim inhibit warfarin metabolism.",
      },
      {
        id: "pharm-esc-2",
        type: "Choose the next step",
        prompt: "Which is the most appropriate next step?",
        options: [
          "Review the new antibiotic, withhold warfarin and assess for bleeding",
          "Continue the same warfarin dose and recheck next month",
          "Increase the warfarin dose to stabilise the INR",
          "Stop all her medicines indefinitely",
        ],
        answer: 0,
        explanation:
          "Identify the interacting drug, stop the warfarin, and assess for bleeding before deciding whether reversal is needed.",
      },
      {
        id: "pharm-esc-3",
        type: "Pick the drug",
        prompt: "She has no active bleeding, only a small forearm bruise. Which treatment is correct?",
        options: [
          "Withhold warfarin and give low-dose oral vitamin K",
          "Give IV prothrombin complex concentrate immediately",
          "Give protamine sulfate",
          "Continue warfarin and add aspirin",
        ],
        answer: 0,
        explanation:
          "An INR of 6.1 without major bleeding is managed by withholding warfarin plus 1–2 mg oral vitamin K. Prothrombin complex is reserved for major bleeding.",
      },
    ],
  },

  dental: {
    title: "The Swollen Floor",
    scenario:
      "A 45-year-old man is brought in by his brother. His jaw is swollen on both sides, he is drooling and cannot lie flat. The treatment room door shuts behind you.",
    puzzles: [
      {
        id: "dent-esc-1",
        type: "Interpret the vitals",
        prompt:
          "Temperature 38.9 °C, HR 122 bpm, RR 24/min, SpO₂ 96%, trismus and a raised floor of the mouth. What do these signs indicate?",
        options: [
          "Sepsis with impending airway compromise",
          "A simple pericoronitis suitable for routine review",
          "A viral throat infection",
          "An anxiety attack",
        ],
        answer: 0,
        explanation:
          "Fever, tachycardia and tachypnoea with bilateral submandibular swelling and a raised floor of mouth is Ludwig's angina: the airway is at risk.",
      },
      {
        id: "dent-esc-2",
        type: "Choose the next step",
        prompt: "What is the correct immediate next step?",
        options: [
          "Emergency referral for airway assessment, with IV antibiotics started now",
          "Prescribe oral antibiotics and book him in next week",
          "Take a routine OPG and send him home",
          "Start a course of chlorhexidine mouthwash",
        ],
        answer: 0,
        explanation:
          "Airway protection comes first; definitive drainage happens in hospital with IV antibiotics already running.",
      },
      {
        id: "dent-esc-3",
        type: "Pick the drug",
        prompt: "Which antibiotic regimen is appropriate while transfer is arranged?",
        options: [
          "IV co-amoxiclav with metronidazole",
          "Oral amoxicillin alone and discharge",
          "Topical chlorhexidine only",
          "Oral ibuprofen alone",
        ],
        answer: 0,
        explanation:
          "Severe odontogenic infection needs broad anaerobic cover: IV co-amoxiclav plus metronidazole.",
      },
    ],
  },
};

export function getEscapeRoom(track) {
  return ESCAPE_ROOMS[track] ?? null;
}