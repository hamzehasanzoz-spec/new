export const NOT_READY_MESSAGE =
  "This result is not back yet. You can review other aspects of the case or come back later.";

export const NOT_ORDERED_MESSAGE = "You have not ordered this test yet. Order it from the tests panel.";

const CASE = {
  id: "cap-58-copd",
  title: "Fever, cough and a failing oxygen supply",
  subtitle: "Community-acquired pneumonia in a patient with COPD",
  guideline: "IDSA/ATS 2019 guideline for community-acquired pneumonia",
  startNode: "arrival",

  vignette: {
    name: "Mr A. Haddad",
    age: 58,
    sex: "Male",
    presentation:
      "Three days of fever, productive cough and progressive breathlessness. He is on home oxygen and has needed more of it since yesterday.",
    history: [
      "COPD (GOLD 3), home oxygen 2 L/min",
      "40 pack-year smoking history, still smoking",
      "Hypertension on ramipril 5 mg",
    ],
    vitals: [
      { label: "Temperature", value: "38.6 °C" },
      { label: "Heart rate", value: "112 /min" },
      { label: "Blood pressure", value: "96/62 mmHg" },
      { label: "Respiratory rate", value: "28 /min" },
      { label: "SpO₂", value: "88% on 2 L" },
      { label: "Consciousness", value: "Alert and oriented" },
    ],
    exam: "Reduced air entry at the right base with coarse crackles. No rash, no calf tenderness, no oedema.",
  },

  tests: {
    abg: {
      id: "abg",
      name: "Arterial blood gas",
      etaSeconds: 45,
      result: "pH 7.30 · PaCO₂ 6.4 kPa · PaO₂ 7.6 kPa on FiO₂ 0.35 · HCO₃ 23 · lactate 2.4",
      finding: "Type 1 respiratory failure on 35% oxygen: PaO₂/FiO₂ ratio about 217.",
    },
    cbc: {
      id: "cbc",
      name: "Full blood count",
      etaSeconds: 60,
      result: "WCC 17.8 ×10⁹/L (neutrophils 15.2) · Hb 128 g/L · platelets 240 ×10⁹/L",
      finding: "Neutrophilic leukocytosis consistent with bacterial infection.",
    },
    bmp: {
      id: "bmp",
      name: "Urea and electrolytes",
      etaSeconds: 75,
      result: "Sodium 133 · potassium 4.1 · urea 9.1 mmol/L · creatinine 112 µmol/L",
      finding: "Urea above 7 mmol/L — one CURB-65 point.",
    },
    cxr: {
      id: "cxr",
      name: "Chest X-ray",
      etaSeconds: 90,
      result: "Right lower lobe consolidation with air bronchograms. No effusion, no pneumothorax.",
      finding: "Confirms the pneumonia and its lobar extent.",
    },
    crp: {
      id: "crp",
      name: "C-reactive protein",
      etaSeconds: 90,
      result: "CRP 228 mg/L",
      finding: "Marked inflammation supporting a bacterial cause.",
    },
    lactate: {
      id: "lactate",
      name: "Serum lactate",
      etaSeconds: 50,
      result: "Lactate 2.4 mmol/L",
      finding: "Mildly raised lactate — hypoperfusion until proven otherwise.",
    },
    cultures: {
      id: "cultures",
      name: "Blood cultures",
      etaSeconds: 180,
      result: "Two sets taken before the first antibiotic dose. No growth at 24 hours.",
      finding: "Cultures taken before antibiotics stay interpretable; growth may still appear.",
    },
    sputum: {
      id: "sputum",
      name: "Sputum culture",
      etaSeconds: 240,
      result: "Gram stain: gram-positive diplococci. Culture pending.",
      finding: "Morphology typical of Streptococcus pneumoniae.",
    },
    procalcitonin: {
      id: "procalcitonin",
      name: "Procalcitonin",
      etaSeconds: 150,
      result: "1.8 ng/mL",
      finding: "Supports a bacterial cause and can help shorten antibiotic duration.",
    },
  },

  essentialTests: [
    { id: "cxr", why: "Imaging confirms the diagnosis and its extent — required before you can commit to a plan." },
    { id: "abg", why: "The gas quantifies the hypoxia and hypercapnia that decide where he is treated." },
    { id: "cultures", why: "Blood cultures before antibiotics are what makes the empirical choice reviewable later." },
    { id: "bmp", why: "Urea feeds the CURB-65 score and the renal function drives dosing." },
  ],

  nodes: {
    arrival: {
      id: "arrival",
      title: "Initial assessment",
      prompt: "He is in a side room on 2 L of oxygen, talking in short sentences. What is your first move?",
      choices: [
        {
          id: "full",
          label: "Full ABCDE assessment, observations, arterial blood gas and a focused respiratory exam, then score severity with CURB-65.",
          points: 12,
          next: "oxygen",
          rationale:
            "IDSA/ATS decide where a patient is treated from severity, not from how well they look. Hypoxia and a raised respiratory rate are what move him out of outpatient care.",
        },
        {
          id: "clinic",
          label: "Send him for a chest X-ray and arrange a respiratory clinic review next week.",
          points: 2,
          next: "oxygen",
          delays: true,
          rationale:
            "A CURB-65/PSI assessment comes first; sending a hypoxic patient down a corridor delays both oxygen and antibiotics.",
        },
        {
          id: "ward-round",
          label: "Wait for the ward round before examining him in detail.",
          points: 0,
          next: "oxygen",
          delays: true,
          rationale:
            "Time to assessment and time to the first antibiotic dose both track mortality in CAP, so waiting has a cost.",
        },
      ],
    },

    oxygen: {
      id: "oxygen",
      title: "Oxygen therapy",
      prompt: "His saturations are 88% on 2 L and he is using accessory muscles. How do you give oxygen?",
      choices: [
        {
          id: "targeted",
          label: "Titrate through a Venturi mask to a target of 88–92%, then repeat the blood gas.",
          points: 12,
          next: "workup",
          rationale:
            "In COPD with a risk of hypercapnia the target is 88–92%: enough oxygen to protect the brain and heart without washing out his respiratory drive.",
        },
        {
          id: "high-flow",
          label: "Put him on a 15 L/min non-rebreathe mask to bring saturations up to 100%.",
          points: 4,
          next: "workup",
          delays: true,
          rationale:
            "Uncontrolled high-flow oxygen in COPD can raise CO₂ and depress breathing; saturations of 100% are not a target here.",
        },
        {
          id: "leave",
          label: "Leave him on his home 2 L/min and reassess after the antibiotics are written up.",
          points: 0,
          next: "workup",
          delays: true,
          rationale:
            "Hypoxia is the immediate threat. Correcting it is a resuscitation step, not something to schedule later.",
        },
      ],
    },

    workup: {
      id: "workup",
      title: "Imaging and cultures",
      prompt: "Which diagnostic plan do you commit to before the first antibiotic dose?",
      choices: [
        {
          id: "cxr-cultures",
          label: "Portable chest X-ray now, plus blood cultures and sputum before the first dose of antibiotics.",
          points: 12,
          next: "antibiotics",
          rationale:
            "IDSA/ATS rely on chest imaging to confirm pneumonia, and blood cultures taken before antibiotics in severe CAP preserve the chance of a microbiological diagnosis.",
        },
        {
          id: "ct",
          label: "CT chest with contrast before any treatment is started.",
          points: 4,
          next: "antibiotics",
          delays: true,
          rationale:
            "A plain film answers the question. CT delays antibiotics without changing the first hour of management.",
        },
        {
          id: "blind",
          label: "Start antibiotics blind and skip imaging altogether.",
          points: 2,
          next: "antibiotics",
          delays: true,
          rationale:
            "Without imaging you cannot confirm pneumonia, judge its extent, or spot an effusion that needs drainage.",
        },
      ],
    },

    antibiotics: {
      id: "antibiotics",
      title: "Empirical antibiotics",
      prompt: "No resistant organisms have ever grown from him. Which empirical regimen, and when?",
      choices: [
        {
          id: "beta-lactam-macrolide",
          label: "Ceftriaxone plus azithromycin, started within the hour, with a planned review at 48–72 hours.",
          points: 15,
          next: "interpret",
          rationale:
            "For severe CAP IDSA/ATS recommend a beta-lactam plus a macrolide (or a beta-lactam plus a respiratory fluoroquinolone). Reviewing at 48–72 hours is part of the recommendation, not an extra.",
        },
        {
          id: "meropenem-vanco",
          label: "Meropenem plus vancomycin in case something resistant is involved.",
          points: 3,
          next: "interpret",
          rationale:
            "Antipseudomonal and MRSA cover belong to patients with defined risk factors, such as prior resistant isolates or recent hospitalisation. Using them here drives resistance and Clostridioides difficile.",
        },
        {
          id: "monotherapy",
          label: "Azithromycin alone, because he has a macrolide-responsive history.",
          points: 2,
          next: "interpret",
          rationale:
            "Macrolide monotherapy is reserved for uncomplicated outpatient CAP in people without comorbidity; COPD and hypoxia make him neither.",
        },
        {
          id: "wait-cultures",
          label: "Hold antibiotics until the cultures come back.",
          points: 0,
          next: "interpret",
          delays: true,
          rationale:
            "IDSA/ATS want the first dose within the hour in severe CAP; cultures inform the review, they do not gate treatment.",
        },
      ],
    },

    interpret: {
      id: "interpret",
      title: "Interpreting the results",
      prompt: "The film, the gas and the bloods are back. What do they mean together?",
      requires: ["cxr", "cbc", "abg"],
      choices: [
        {
          id: "severe",
          label: "Right lower lobe pneumonia with PaO₂/FiO₂ around 217, urea 9 and a CURB-65 of 2: severe CAP — start fluids, repeat the lactate and involve critical care.",
          points: 15,
          next: "escalation",
          rationale:
            "A PaO₂/FiO₂ of 250 or less is one of the IDSA/ATS minor criteria that define severe CAP, so this patient needs critical-care involvement regardless of his CURB-65.",
        },
        {
          id: "copd-only",
          label: "The film is close enough to normal — treat it as a COPD exacerbation only.",
          points: 2,
          next: "escalation",
          delays: true,
          rationale:
            "Consolidation on the film plus a neutrophilia and a raised CRP make pneumonia the working diagnosis; missing it withholds the antibiotics that matter.",
        },
        {
          id: "wait-sputum",
          label: "Wait for the sputum culture before drawing any conclusion.",
          points: 0,
          next: "escalation",
          delays: true,
          rationale:
            "Microbiology refines therapy at 48–72 hours; the decision to treat and to escalate is made on the clinical picture and the plain film.",
        },
      ],
    },

    escalation: {
      id: "escalation",
      title: "Level of care",
      prompt: "He has had 30 mL/kg of crystalloid, his pressure is 96/60 and he is still on 88% saturations. Where should he be?",
      choices: [
        {
          id: "icu",
          label: "Escalate to critical care now: he meets a minor severity criterion and is still hypotensive after fluids.",
          points: 15,
          next: "stabilise",
          rationale:
            "IDSA/ATS list hypotension requiring vasopressors and a PaO₂/FiO₂ of 250 or less among the minor criteria — one is enough to consider ICU, and he has more than one risk marker.",
        },
        {
          id: "ward",
          label: "Keep him on the respiratory ward with four-hourly observations and see how he goes.",
          points: 3,
          next: "stabilise",
          delays: true,
          rationale:
            "A ward without continuous monitoring is the wrong place for a patient who is not responding to fluids; escalation decided late is escalation denied.",
        },
        {
          id: "discharge",
          label: "Send him home with oral antibiotics and a follow-up appointment.",
          points: 0,
          next: "stabilise",
          rationale:
            "He is hypoxic, hypotensive and has multilobar risk markers — outpatient management is unsafe at any CURB-65 score.",
        },
      ],
    },

    stabilise: {
      id: "stabilise",
      title: "Supportive care",
      prompt: "What else belongs in the first hours of severe CAP care?",
      choices: [
        {
          id: "bundle",
          label: "30 mL/kg crystalloid, hourly urine output, repeat lactate, oxygen to target and VTE prophylaxis.",
          points: 12,
          next: "discharge",
          rationale:
            "These are the sepsis-bundle elements that sit alongside antibiotics: fluids for hypoperfusion, a measured response, and the routine safety measures that are easy to forget in a deteriorating patient.",
        },
        {
          id: "small-bolus",
          label: "Give 500 mL of fluid and reassess in the morning.",
          points: 3,
          next: "discharge",
          delays: true,
          rationale:
            "A token bolus without a measured response leaves hypoperfusion untreated; fluids are titrated against pressure, lactate and urine output.",
        },
        {
          id: "diuretic",
          label: "Start furosemide for the crackles at the right base.",
          points: 0,
          next: "discharge",
          delays: true,
          rationale:
            "The crackles are consolidation, not pulmonary oedema. Diuresis removes preload from a patient who is already underfilled.",
        },
      ],
    },

    discharge: {
      id: "discharge",
      title: "Discharge planning",
      prompt: "Day four: he is afebrile, off oxygen by day, eating and walking. What is the plan?",
      choices: [
        {
          id: "oral-step-down",
          label: "Switch to oral when stable and tolerating, complete 5–7 days in total, arrange smoking cessation, inhaler review and vaccines, and a repeat film at 6–8 weeks.",
          points: 15,
          next: "final",
          rationale:
            "IDSA/ATS support early oral switch in a stable patient and a minimum of five days, and a follow-up film at 6–8 weeks is what excludes an underlying malignancy behind a lobar opacity.",
        },
        {
          id: "long-iv",
          label: "Complete 14 days of intravenous antibiotics and discharge tomorrow with no review.",
          points: 3,
          next: "final",
          rationale:
            "Longer courses do not improve outcomes in uncomplicated CAP and add line infections and cost; duration follows clinical stability.",
        },
        {
          id: "stop-early",
          label: "Stop antibiotics now that he has been afebrile for 24 hours, with no follow-up arranged.",
          points: 0,
          next: "final",
          rationale:
            "Stopping early risks relapse and misses the follow-up film that screens for an obstructing lesion in a heavy smoker.",
        },
      ],
    },
  },

  deterioration: [
    {
      at: 2,
      id: "shock",
      title: "Deterioration event: septic shock",
      text: "His pressure falls to 82/50, lactate rises to 4.2 and he becomes clammy. He needs 30 mL/kg of crystalloid, vasopressor support and critical care.",
      penalty: -8,
      rationale:
        "Delayed antibiotics and fluids in septic shock raise mortality hour by hour. IDSA/ATS put prompt appropriate antibiotics at the centre of CAP care for exactly this reason.",
    },
    {
      at: 4,
      id: "respiratory-failure",
      title: "Deterioration event: respiratory failure",
      text: "Respiratory rate climbs to 38, saturations fall to 82% on 15 L and he becomes drowsy. He now needs intubation and ventilation.",
      penalty: -12,
      rationale:
        "Escalation delayed turns a reversible hypoxic failure into a ventilated one. A PaO₂/FiO₂ of 250 or less is itself an IDSA/ATS minor criterion for severe CAP.",
    },
  ],

  final: {
    prompt: "Submit your final diagnosis and the management plan you would hand over.",
    diagnoses: [
      {
        id: "cap-severe",
        label: "Severe community-acquired pneumonia (right lower lobe) in COPD, meeting a minor severity criterion",
        points: 10,
        rationale:
          "Lobar consolidation with a PaO₂/FiO₂ around 217 and a raised urea is severe CAP by IDSA/ATS minor criteria, not a simple COPD exacerbation.",
      },
      {
        id: "copd-exacerbation",
        label: "Infective exacerbation of COPD without pneumonia",
        points: 2,
        rationale:
          "An exacerbation alone does not explain lobar consolidation, a neutrophilia and a CRP of 228.",
      },
      {
        id: "pe",
        label: "Pulmonary embolism",
        points: 0,
        rationale:
          "No pleuritic pain, no calf findings and a focal consolidation make PE an alternative to exclude, not the working diagnosis.",
      },
      {
        id: "heart-failure",
        label: "Acute decompensated heart failure",
        points: 0,
        rationale:
          "Fever, purulent sputum and a lobar opacity point to infection; there is no oedema, raised JVP or cardiomegaly.",
      },
    ],
    plans: [
      {
        id: "guideline-plan",
        label: "Complete the beta-lactam plus macrolide course with early oral switch, total 5–7 days, smoking cessation, inhaler review, vaccines and a repeat film at 6–8 weeks",
        points: 10,
        rationale:
          "This follows the IDSA/ATS recommendations on regimen, duration, oral switch and follow-up imaging after a lobar pneumonia in a smoker.",
      },
      {
        id: "long-iv",
        label: "Fourteen days of intravenous antibiotics with no follow-up",
        points: 3,
        rationale:
          "Longer intravenous courses add harm without benefit in uncomplicated CAP and leave the underlying lesion unscreened.",
      },
      {
        id: "broad",
        label: "Meropenem and vancomycin for the full course",
        points: 1,
        rationale:
          "Broadening without a resistant isolate is the stewardship error the guideline is written to prevent.",
      },
      {
        id: "stop-early",
        label: "Stop antibiotics after 24 hours afebrile and arrange nothing further",
        points: 0,
        rationale:
          "Early withdrawal risks relapse, and no follow-up imaging leaves an obstructing lesion undetected.",
      },
    ],
  },
};

export const SIM_CASES = [CASE];

export function caseById(id) {
  return SIM_CASES.find((item) => item.id === id) ?? SIM_CASES[0];
}

// A stable case per UTC day, rotating as more cases are authored.
export function caseForDate(dateKey) {
  const dayNumber = Math.floor(Date.parse(`${dateKey}T00:00:00Z`) / 86400000);
  return SIM_CASES[dayNumber % SIM_CASES.length];
}

export function maxScoreFor(caseData) {
  const nodeMax = Object.values(caseData.nodes).reduce(
    (sum, node) => sum + Math.max(...node.choices.map((choice) => choice.points)),
    0,
  );
  const diagnosisMax = Math.max(...caseData.final.diagnoses.map((item) => item.points));
  const planMax = Math.max(...caseData.final.plans.map((item) => item.points));
  return nodeMax + diagnosisMax + planMax;
}

export function optimalChoices(caseData) {
  return Object.values(caseData.nodes).map((node) => ({
    node,
    choice: node.choices.reduce((best, choice) => (choice.points > best.points ? choice : best), node.choices[0]),
  }));
}

export const DECISION_COUNT = Object.keys(CASE.nodes).length;