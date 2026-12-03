export const TRIAGE_TIME_LIMIT = 60;
export const RAPID_STEP_SECONDS = 20;

export const TRIAGE_CATEGORIES = [
  { id: "immediate", label: "Immediate", hint: "Life-threatening · now" },
  { id: "urgent", label: "Urgent", hint: "Serious · within 30 min" },
  { id: "less-urgent", label: "Less urgent", hint: "Stable · within 2 h" },
  { id: "non-urgent", label: "Non-urgent", hint: "Can wait · redirect" },
];

export const TRIAGE_CASES = {
  medicine: {
    title: "Night Shift · Bay 3",
    shiftNote: "Four patients are brought in at the same time. Sort every one of them before the clock runs out.",
    patients: [
      {
        id: "med-t1",
        bed: "Bay 1",
        name: "68-year-old man",
        presentation:
          "Crushing central chest pain for 40 minutes, grey and sweating. Pulse 110, BP 92/60, SpO₂ 95%.",
        category: "immediate",
        rationale: "Suspected acute coronary syndrome with shock: resuscitation and reperfusion now.",
      },
      {
        id: "med-t2",
        bed: "Bay 2",
        name: "54-year-old man",
        presentation: "Fever 39.2 °C with rigors, right flank pain and vomiting. Pulse 112, BP 108/70.",
        category: "urgent",
        rationale: "Pyelonephritis with early sepsis: fluids and IV antibiotics within the hour, not minutes.",
      },
      {
        id: "med-t3",
        bed: "Bay 3",
        name: "27-year-old woman",
        presentation: "Twisted her ankle three hours ago. Swollen but weight-bearing, no bony tenderness.",
        category: "less-urgent",
        rationale: "A stable soft-tissue injury: imaging and strapping can wait behind the sick patients.",
      },
      {
        id: "med-t4",
        bed: "Bay 4",
        name: "21-year-old man",
        presentation: "Sore throat for two days, no fever, eating and drinking normally. Asking for antibiotics.",
        category: "non-urgent",
        rationale: "A self-limiting viral illness: redirect to primary care instead of treating in the department.",
      },
    ],
    rapid: {
      patientId: "med-t1",
      intro: "Bay 1's chest pain patient is on the monitor when he slumps forward mid-sentence. The alarm sounds.",
      steps: [
        {
          id: "airway",
          label: "Airway",
          prompt: "He is unresponsive. What is your first action?",
          options: [
            { id: "a", text: "Call for help, open the airway and look, listen and feel for breathing for 10 seconds" },
            { id: "b", text: "Give sublingual GTN and sit him upright" },
            { id: "c", text: "Send for a chest X-ray before touching him" },
            { id: "d", text: "Insert an oropharyngeal airway without checking breathing" },
          ],
          answer: "a",
          rationale:
            "Unresponsive means airway first: call for help, open the airway and assess breathing before anything else.",
        },
        {
          id: "breathing",
          label: "Breathing",
          prompt: "He is not breathing normally. You hear only occasional gasps. What now?",
          options: [
            { id: "a", text: "Start chest compressions immediately and attach the defibrillator" },
            { id: "b", text: "Give two rescue breaths and wait for a pulse check" },
            { id: "c", text: "Apply a 15 L/min oxygen mask and observe" },
            { id: "d", text: "Nebulise salbutamol for the noisy breathing" },
          ],
          answer: "a",
          rationale: "Agonal gasps are cardiac arrest: begin compressions at once and get the defibrillator on.",
        },
        {
          id: "circulation",
          label: "Circulation",
          prompt: "The monitor shows ventricular fibrillation. What is the correct action?",
          options: [
            { id: "a", text: "Deliver a single shock and resume compressions immediately" },
            { id: "b", text: "Give adrenaline 1 mg IV before any shock" },
            { id: "c", text: "Give amiodarone 300 mg and wait for a rhythm change" },
            { id: "d", text: "Print a 12-lead ECG before treating" },
          ],
          answer: "a",
          rationale:
            "A shockable rhythm gets one shock, then straight back to compressions for two minutes before reassessing.",
        },
      ],
    },
  },

  pharmacy: {
    title: "Night Shift · Medicines Bay",
    shiftNote: "Four patients arrive together. Sort every one of them before the clock runs out.",
    patients: [
      {
        id: "pharm-t1",
        bed: "Bay 1",
        name: "72-year-old woman",
        presentation: "Sudden severe headache with vomiting. On warfarin, INR 6.2. Drowsy, BP 190/110.",
        category: "immediate",
        rationale: "A possible intracranial bleed on over-anticoagulation: reverse and image immediately.",
      },
      {
        id: "pharm-t2",
        bed: "Bay 2",
        name: "34-year-old woman",
        presentation:
          "Lip and tongue swelling 30 minutes after starting an ACE inhibitor. No stridor, SpO₂ 97%, BP 118/76.",
        category: "urgent",
        rationale: "Angioedema without airway compromise: stop the drug, treat, and watch closely for stridor.",
      },
      {
        id: "pharm-t3",
        bed: "Bay 3",
        name: "45-year-old man",
        presentation: "Three days of burning on urination and frequency, temperature 37.8 °C, no flank pain.",
        category: "less-urgent",
        rationale: "Uncomplicated cystitis: a short antibiotic course, but it can wait behind the emergencies.",
      },
      {
        id: "pharm-t4",
        bed: "Bay 4",
        name: "29-year-old woman",
        presentation: "Wants a repeat supply of her salbutamol inhaler. No symptoms, and her inhaler at home still works.",
        category: "non-urgent",
        rationale: "A routine repeat prescription: redirect to her GP or community pharmacy.",
      },
    ],
    rapid: {
      patientId: "pharm-t1",
      intro: "Bay 1's headache patient becomes drowsy and starts to vomit while you are taking her history.",
      steps: [
        {
          id: "airway",
          label: "Airway",
          prompt: "She is drowsy and vomiting. What is your first action?",
          options: [
            { id: "a", text: "Call for help, place her in the recovery position and clear the airway" },
            { id: "b", text: "Lay her flat and give oral vitamin K" },
            { id: "c", text: "Send her straight to CT without touching the airway" },
            { id: "d", text: "Sit her upright and give her a drink" },
          ],
          answer: "a",
          rationale: "A drowsy, vomiting patient cannot protect her airway: recovery position and suction come first.",
        },
        {
          id: "breathing",
          label: "Breathing",
          prompt:
            "After the vomit she is breathing 8/min with SpO₂ 89% on air and coarse sounds in the upper airway. What now?",
          options: [
            { id: "a", text: "Suction the airway, give high-flow oxygen and reassess" },
            { id: "b", text: "Give naloxone 400 micrograms IV" },
            { id: "c", text: "Nebulise salbutamol and observe" },
            { id: "d", text: "Leave her on air and repeat the observations in 15 minutes" },
          ],
          answer: "a",
          rationale:
            "Aspiration is the threat here: clear the airway, oxygenate, then reassess. Naloxone and salbutamol treat other causes.",
        },
        {
          id: "circulation",
          label: "Circulation",
          prompt: "BP is now 88/54, pulse 118, GCS 12, INR 6.2. What is the correct action?",
          options: [
            {
              id: "a",
              text: "Call the resuscitation team, give IV vitamin K with prothrombin complex concentrate and start a fluid bolus",
            },
            { id: "b", text: "Give oral vitamin K and repeat the INR in six hours" },
            { id: "c", text: "Transfuse platelets first" },
            { id: "d", text: "Wait for the CT result before reversing the anticoagulant" },
          ],
          answer: "a",
          rationale:
            "Shock with major bleeding on warfarin: reverse at once with IV vitamin K plus prothrombin complex concentrate and resuscitate.",
        },
      ],
    },
  },

  dental: {
    title: "Night Shift · Dental Bay",
    shiftNote: "Four patients are booked into the same slot. Sort every one of them before the clock runs out.",
    patients: [
      {
        id: "dent-t1",
        bed: "Bay 1",
        name: "58-year-old man",
        presentation:
          "Bilateral swelling under the jaw, muffled voice, drooling and difficulty swallowing. Temperature 38.9 °C.",
        category: "immediate",
        rationale: "Ludwig's angina with a threatened airway: senior help and airway assessment now.",
      },
      {
        id: "dent-t2",
        bed: "Bay 2",
        name: "24-year-old man",
        presentation: "Upper central incisor knocked out 45 minutes ago, kept in a glass of milk.",
        category: "urgent",
        rationale: "An avulsed permanent tooth is time-critical: reimplant within the hour for the best chance.",
      },
      {
        id: "dent-t3",
        bed: "Bay 3",
        name: "35-year-old woman",
        presentation: "Constant throbbing pain in a lower molar for two days, no swelling, no fever, taking paracetamol.",
        category: "less-urgent",
        rationale: "Irreversible pulpitis without spread: needs root canal treatment, but can wait a couple of hours.",
      },
      {
        id: "dent-t4",
        bed: "Bay 4",
        name: "42-year-old man",
        presentation: "Wants a check-up and a scale and polish before a wedding next month. No pain, no swelling.",
        category: "non-urgent",
        rationale: "Routine care with no acute problem: book it into a normal appointment.",
      },
    ],
    rapid: {
      patientId: "dent-t1",
      intro: "Bay 1's swelling is spreading. His voice thickens and he can no longer lie back in the chair.",
      steps: [
        {
          id: "airway",
          label: "Airway",
          prompt: "He is agitated, drooling and cannot lie flat. What is your first action?",
          options: [
            {
              id: "a",
              text: "Keep him upright, call for senior anaesthetic and ENT help, and prepare for a difficult airway",
            },
            { id: "b", text: "Lay him flat to examine the submandibular swelling" },
            { id: "c", text: "Prescribe oral antibiotics and review him in the morning" },
            { id: "d", text: "Take a panoramic radiograph before doing anything else" },
          ],
          answer: "a",
          rationale:
            "Never lie a patient with a threatened airway flat: sit him up, get senior help and plan for a difficult airway.",
        },
        {
          id: "breathing",
          label: "Breathing",
          prompt: "Respiratory rate 28/min, SpO₂ 91% on air, inspiratory stridor. What now?",
          options: [
            { id: "a", text: "Give high-flow oxygen and call for immediate airway support" },
            { id: "b", text: "Nebulise salbutamol and reassess in ten minutes" },
            { id: "c", text: "Insert a nasopharyngeal airway and observe" },
            { id: "d", text: "Start bag-mask ventilation at 15 L/min" },
          ],
          answer: "a",
          rationale:
            "Stridor with hypoxia is airway obstruction: oxygen plus the team who can secure the airway, not asthma treatment.",
        },
        {
          id: "circulation",
          label: "Circulation",
          prompt: "BP 92/58, pulse 124, temperature 39.1 °C, mottled peripheries. What is the correct action?",
          options: [
            { id: "a", text: "Start IV fluids, take blood cultures and give IV antibiotics for severe sepsis" },
            { id: "b", text: "Give oral amoxicillin and discharge with follow-up" },
            { id: "c", text: "Give IM adrenaline for anaphylaxis" },
            { id: "d", text: "Wait for the CT scan before any treatment" },
          ],
          answer: "a",
          rationale: "Septic shock from an odontogenic infection: fluids, cultures and IV antibiotics without delay.",
        },
      ],
    },
  },
};

export function getTriageCase(track) {
  return TRIAGE_CASES[track] ?? null;
}

export function triageCategoryLabel(categoryId) {
  return TRIAGE_CATEGORIES.find((category) => category.id === categoryId)?.label ?? "Unassigned";
}