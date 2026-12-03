export const INVESTIGATION_TABS = [
  { id: "history", label: "History" },
  { id: "exam", label: "Physical Exam" },
  { id: "labs", label: "Labs" },
  { id: "imaging", label: "Imaging" },
];

export const investigationFindings = {
  "case-med-01": {
    history: [
      {
        id: "h1",
        label: "Ask about the character and radiation of the pain",
        highYield: true,
        result:
          "Heavy and crushing, right in the centre of the chest. It spreads to the left arm and jaw, and he is short of breath lying flat. Nothing relieves it.",
      },
      {
        id: "h2",
        label: "Ask about cardiac history and risk factors",
        highYield: true,
        result:
          "Stented in 2019. He ran out of aspirin and his statin a week ago, smokes a pack a day for thirty years, and his father had a heart attack at 61.",
      },
      {
        id: "h3",
        label: "Ask about recent travel or immobility",
        highYield: false,
        result:
          "No flights, no long car journeys and no leg swelling. Nothing in the travel history points anywhere.",
      },
    ],
    exam: [
      {
        id: "e1",
        label: "Inspect for distress and diaphoresis",
        highYield: true,
        result:
          "Grey and clammy, visibly sweating across the forehead, speaking in short sentences. He looks unwell from the end of the bed.",
      },
      {
        id: "e2",
        label: "Auscultate the chest",
        highYield: false,
        result: "Clear throughout. No crackles, no wheeze, no murmur — a normal chest examination.",
      },
      {
        id: "e3",
        label: "Palpate the abdomen",
        highYield: false,
        result: "Soft and non-tender, no guarding or rebound. Does not explain the presentation.",
      },
    ],
    labs: [
      {
        id: "l1",
        label: "Order high-sensitivity troponin",
        highYield: true,
        result: "Troponin I 480 ng/L against a reference of < 14 ng/L — markedly elevated.",
      },
      {
        id: "l2",
        label: "Order a full blood count",
        highYield: false,
        result:
          "Haemoglobin 14.1 g/dL, white cells 11.2 ×10⁹/L, platelets 240 ×10⁹/L. No anaemia, no clear infection.",
      },
      {
        id: "l3",
        label: "Order a lipid profile",
        highYield: false,
        result:
          "Total cholesterol 6.4 mmol/L. A risk factor worth treating later, but it changes nothing about the next hour.",
      },
    ],
    imaging: [
      {
        id: "i1",
        label: "Order a 12-lead ECG",
        highYield: true,
        result:
          "Sinus tachycardia at 102 bpm. ST elevation of 2–3 mm in leads II, III and aVF with reciprocal depression in I and aVL — an inferior injury pattern.",
      },
      {
        id: "i2",
        label: "Order a chest X-ray",
        highYield: false,
        result:
          "Normal cardiac silhouette, clear lung fields, no pneumothorax and no mediastinal widening.",
      },
      {
        id: "i3",
        label: "Order a bedside echocardiogram",
        highYield: true,
        result:
          "Inferior wall hypokinesia with an ejection fraction of 45%. No pericardial effusion, no valve vegetation.",
      },
    ],
  },

  "case-dent-01": {
    history: [
      {
        id: "h1",
        label: "Ask about the pattern and timing of the pain",
        highYield: true,
        result:
          "Spontaneous and throbbing, it wakes her from sleep and lingers for minutes after anything cold. Four days of it now.",
      },
      {
        id: "h2",
        label: "Ask about swelling, fever or difficulty swallowing",
        highYield: true,
        result:
          "No swelling, no fever, no trismus and she can swallow normally. Nothing suggests spreading infection.",
      },
      {
        id: "h3",
        label: "Ask about recent dental treatment abroad",
        highYield: false,
        result: "No treatment in the last two years and no recent travel. No bearing on the diagnosis.",
      },
    ],
    exam: [
      {
        id: "e1",
        label: "Percuss the suspect tooth",
        highYield: true,
        result:
          "Mild tenderness to percussion on the lower right first molar. The adjacent teeth are non-tender.",
      },
      {
        id: "e2",
        label: "Probe the periodontal pockets",
        highYield: false,
        result: "Probing depths 2–3 mm all round, no bleeding, no mobility. The periodontium is healthy.",
      },
      {
        id: "e3",
        label: "Examine the temporomandibular joint",
        highYield: false,
        result: "Normal opening with no click or tenderness. The joint is not the source.",
      },
    ],
    labs: [
      {
        id: "l1",
        label: "Test pulp vitality with cold stimulus",
        highYield: true,
        result:
          "An exaggerated cold response lasting more than 30 seconds on the lower right first molar. Adjacent teeth settle within seconds.",
      },
      {
        id: "l2",
        label: "Order a full blood count",
        highYield: false,
        result: "White cells 6.8 ×10⁹/L, all indices normal. No infective picture.",
      },
      {
        id: "l3",
        label: "Order C-reactive protein",
        highYield: false,
        result: "CRP 3 mg/L — normal. Adds nothing to the clinical picture.",
      },
    ],
    imaging: [
      {
        id: "i1",
        label: "Take a periapical radiograph",
        highYield: true,
        result:
          "Deep distal caries reaching to within 0.5 mm of the pulp, with a widened periodontal ligament space and no periapical radiolucency.",
      },
      {
        id: "i2",
        label: "Request a CBCT of the mandible",
        highYield: false,
        result:
          "No root fracture and no extra canal. It confirms the radiograph and costs her a second dose of radiation.",
      },
      {
        id: "i3",
        label: "Take a panoramic radiograph",
        highYield: false,
        result: "No other pathology, third molars absent. Nothing new for this tooth.",
      },
    ],
  },

  "case-pharm-01": {
    history: [
      {
        id: "h1",
        label: "Ask which medicines he takes",
        highYield: true,
        result:
          "Warfarin for a mechanical mitral valve, plus metoprolol and atorvastatin. Same 5 mg dose for a year.",
      },
      {
        id: "h2",
        label: "Ask what has changed in the last two weeks",
        highYield: true,
        result:
          "He finished a seven-day course of co-trimoxazole for a urine infection last week. Nothing else has changed.",
      },
      {
        id: "h3",
        label: "Ask about diet, alcohol and herbal products",
        highYield: false,
        result:
          "Greens most days and two glasses of wine at the weekend, both unchanged for a year. No herbal products.",
      },
    ],
    exam: [
      {
        id: "e1",
        label: "Look for bleeding and bruising",
        highYield: true,
        result:
          "Gums bleeding on inspection, two recent nosebleeds, black stool on the glove and widespread bruises over both forearms.",
      },
      {
        id: "e2",
        label: "Check for a postural drop",
        highYield: false,
        result:
          "Blood pressure falls 8 mmHg on standing with mild light-headedness. Consistent with the anaemia, but not diagnostic.",
      },
      {
        id: "e3",
        label: "Auscultate the chest",
        highYield: false,
        result: "Clear. The mechanical valve click is audible with no new murmur.",
      },
    ],
    labs: [
      {
        id: "l1",
        label: "Order an INR",
        highYield: true,
        result: "INR 6.8 against a target of 2.5–3.5 for a mechanical mitral valve. Markedly supratherapeutic.",
      },
      {
        id: "l2",
        label: "Order a full blood count",
        highYield: true,
        result:
          "Haemoglobin 9.2 g/dL from a baseline of 13.4, MCV 88 fL, platelets 210 ×10⁹/L — a normocytic anaemia with normal platelets.",
      },
      {
        id: "l3",
        label: "Order a liver panel",
        highYield: false,
        result: "ALT 28 U/L, albumin 38 g/L. No hepatic cause for the rising INR.",
      },
    ],
    imaging: [
      {
        id: "i1",
        label: "Review the mechanical valve on echocardiography",
        highYield: true,
        result:
          "The mechanical mitral valve is functioning normally with no thrombus and no significant gradient. The valve is not the problem.",
      },
      {
        id: "i2",
        label: "Order an erect chest X-ray",
        highYield: false,
        result: "No free air under the diaphragm and no consolidation.",
      },
      {
        id: "i3",
        label: "Request a CT of the abdomen",
        highYield: false,
        result:
          "No mass, no perforation, no active extravasation. It does not find the bleeding point and does not change management.",
      },
    ],
  },
};

export function findingsFor(caseId, tabId) {
  return investigationFindings[caseId]?.[tabId] ?? [];
}

export function diagnosisOptions(gameCase) {
  const correct = gameCase.diagnoses.find((d) => d.isCorrect);
  const others = gameCase.diagnoses.filter((d) => !d.isCorrect).slice(0, 3);
  if (!correct || others.length < 3) return gameCase.diagnoses.slice(0, 4);
  return [others[0], others[1], correct, others[2]];
}