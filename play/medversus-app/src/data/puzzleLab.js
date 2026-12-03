export const PUZZLE_SECONDS = 300;

export const LAB_TYPES = [
  { id: "ranking", label: "Drag & rank" },
  { id: "matching", label: "Match" },
  { id: "spot-error", label: "Spot the error" },
];

export const LAB_PUZZLES = {
  medicine: {
    ranking: {
      type: "ranking",
      title: "The First Hour of Septic Shock",
      brief: "Drag the steps of the sepsis bundle into the order you would actually do them.",
      steps: [
        {
          id: "cultures",
          label: "Take blood cultures before the first antibiotic dose",
          teaching: "Cultures taken before antibiotics identify the organism; once the drug is in, the yield falls sharply.",
        },
        {
          id: "lactate",
          label: "Measure serum lactate",
          teaching: "A lactate above 2 mmol/L marks hypoperfusion and tracks response to resuscitation.",
        },
        {
          id: "antibiotics",
          label: "Give broad-spectrum IV antibiotics within the hour",
          teaching: "Every hour of delay in septic shock raises mortality, so antibiotics come before imaging or transfer.",
        },
        {
          id: "fluids",
          label: "Give a 30 mL/kg crystalloid bolus for hypotension or lactate ≥ 4",
          teaching: "Fluid resuscitation restores preload; reassess after each bolus rather than giving a fixed total.",
        },
        {
          id: "oxygen",
          label: "Titrate oxygen to keep saturations at 94–98%",
          teaching: "Targeted oxygen avoids hypoxaemia without the harm of unnecessary hyperoxia.",
        },
        {
          id: "urine",
          label: "Catheterise and record hourly urine output",
          teaching: "Hourly urine output is the bedside measure of whether perfusion is being restored.",
        },
      ],
      initialOrder: ["fluids", "cultures", "urine", "antibiotics", "oxygen", "lactate"],
    },
    matching: {
      type: "matching",
      title: "Resuscitation Drugs",
      brief: "Match each drug to the mechanism it works through.",
      pairs: [
        {
          id: "adrenaline",
          drug: "Adrenaline",
          mechanism: "Alpha- and beta-adrenergic agonist",
          teaching: "Alpha effects raise systemic vascular resistance; beta effects increase rate, contractility and bronchodilation.",
        },
        {
          id: "atropine",
          drug: "Atropine",
          mechanism: "Muscarinic (vagal) antagonist",
          teaching: "Blocking vagal tone speeds the sinus node, which is why it works in vagally mediated bradycardia.",
        },
        {
          id: "amiodarone",
          drug: "Amiodarone",
          mechanism: "Potassium channel blocker (class III)",
          teaching: "It prolongs the action potential and refractory period, and also has sodium-channel and beta-blocking effects.",
        },
        {
          id: "adenosine",
          drug: "Adenosine",
          mechanism: "Transient AV nodal block",
          teaching: "A single rapid bolus interrupts re-entry through the AV node, terminating most SVTs.",
        },
        {
          id: "naloxone",
          drug: "Naloxone",
          mechanism: "Competitive opioid receptor antagonist",
          teaching: "It reverses opioid-induced respiratory depression but is short-acting, so observe for re-sedation.",
        },
      ],
      mechanismOrder: ["amiodarone", "naloxone", "adenosine", "adrenaline", "atropine"],
    },
    "spot-error": {
      type: "spot-error",
      title: "The Flawed Asthma Plan",
      brief: "Three lines of this plan are wrong. Select the three you would change.",
      planTitle: "Plan for a 24-year-old with acute severe asthma",
      lines: [
        {
          id: "a",
          text: "Sit the patient upright and give oxygen titrated to SpO₂ 94–98%",
          isError: false,
          teaching: "Sitting upright improves ventilation, and oxygen is titrated rather than blasted at every patient.",
        },
        {
          id: "b",
          text: "Give nebulised salbutamol 5 mg with ipratropium 0.5 mg",
          isError: false,
          teaching: "Inhaled bronchodilators are first line; adding ipratropium improves severe exacerbations.",
        },
        {
          id: "c",
          text: "Give oral propranolol to slow the tachycardia",
          isError: true,
          teaching: "Beta-blockers can precipitate bronchospasm and are contraindicated in acute asthma.",
        },
        {
          id: "d",
          text: "Start oral prednisolone 40 mg daily for five days",
          isError: false,
          teaching: "Systemic steroids reduce inflammation and relapse; they must start early even though they act slowly.",
        },
        {
          id: "e",
          text: "Sedate with intravenous diazepam if the patient remains agitated",
          isError: true,
          teaching: "Sedation depresses respiration in someone already fighting for airflow. Treat the asthma, not the agitation.",
        },
        {
          id: "f",
          text: "Discharge home once the wheeze becomes quiet",
          isError: true,
          teaching: "A quiet chest in a deteriorating asthmatic signals poor airflow, not improvement. Reassess peak flow and gases.",
        },
      ],
    },
  },

  pharmacy: {
    ranking: {
      type: "ranking",
      title: "Bringing Potassium Down",
      brief: "Order the steps of acute hyperkalaemia management.",
      steps: [
        {
          id: "monitor",
          label: "Attach the cardiac monitor and record a 12-lead ECG",
          teaching: "Peaked T waves progressing to a wide QRS tell you how close the patient is to arrest.",
        },
        {
          id: "calcium",
          label: "Give IV calcium gluconate if the ECG shows changes",
          teaching: "Calcium stabilises the myocardium immediately but does not lower the potassium itself.",
        },
        {
          id: "insulin",
          label: "Give IV insulin with dextrose to shift potassium into cells",
          teaching: "Insulin drives potassium intracellularly within 15–30 minutes; glucose prevents hypoglycaemia.",
        },
        {
          id: "salbutamol",
          label: "Add nebulised salbutamol as an adjunct shift",
          teaching: "Beta-2 agonism shifts potassium into cells and buys time while definitive treatment is arranged.",
        },
        {
          id: "remove",
          label: "Remove potassium from the body: stop offending drugs, then binder or dialysis",
          teaching: "Shifting is temporary. Stopping the ACE inhibitor, potassium-sparing diuretic or NSAID is the step that lasts.",
        },
      ],
      initialOrder: ["insulin", "monitor", "remove", "calcium", "salbutamol"],
    },
    matching: {
      type: "matching",
      title: "Signature Adverse Effects",
      brief: "Match each drug to the adverse effect it is known for.",
      pairs: [
        {
          id: "amiodarone",
          drug: "Amiodarone",
          mechanism: "Thyroid dysfunction and pulmonary fibrosis",
          teaching: "Iodine-rich amiodarone disturbs thyroid function, and its lung toxicity can be irreversible.",
        },
        {
          id: "aminoglycoside",
          drug: "Aminoglycosides",
          mechanism: "Ototoxicity and nephrotoxicity",
          teaching: "Both are dose- and duration-related, which is why levels and renal function are monitored.",
        },
        {
          id: "metformin",
          drug: "Metformin",
          mechanism: "Lactic acidosis",
          teaching: "Rare, but the risk rises with renal impairment, hypoxia, sepsis and contrast studies.",
        },
        {
          id: "clozapine",
          drug: "Clozapine",
          mechanism: "Neutropenia",
          teaching: "Regular full blood counts are mandatory because agranulocytosis can develop quickly.",
        },
        {
          id: "ace",
          drug: "ACE inhibitors",
          mechanism: "Dry cough and hyperkalaemia",
          teaching: "Bradykinin accumulation causes the cough; reduced aldosterone raises potassium.",
        },
      ],
      mechanismOrder: ["metformin", "ace", "amiodarone", "clozapine", "aminoglycoside"],
    },
    "spot-error": {
      type: "spot-error",
      title: "The Flawed Renal Plan",
      brief: "Three lines of this plan are unsafe. Select the three you would change.",
      planTitle: "Plan for a 78-year-old with an eGFR of 24 and knee pain",
      lines: [
        {
          id: "a",
          text: "Start ibuprofen 400 mg three times daily for the knee pain",
          isError: true,
          teaching: "An NSAID on top of an ACE inhibitor with an eGFR of 24 invites acute kidney injury. Use paracetamol.",
        },
        {
          id: "b",
          text: "Prescribe nitrofurantoin for her urinary infection",
          isError: true,
          teaching: "Nitrofurantoin is ineffective and risky below an eGFR of 30; choose an agent suited to her renal function.",
        },
        {
          id: "c",
          text: "Continue ramipril and repeat potassium and creatinine in one week",
          isError: false,
          teaching: "Continuing the ACE inhibitor is reasonable with planned monitoring, provided the NSAID is stopped.",
        },
        {
          id: "d",
          text: "Add spironolactone for the ankle swelling",
          isError: true,
          teaching: "A potassium-sparing diuretic with an ACE inhibitor in CKD risks dangerous hyperkalaemia.",
        },
        {
          id: "e",
          text: "Review every renally cleared medicine and adjust the dose to her eGFR",
          isError: false,
          teaching: "Dose review against renal function is the core pharmacy intervention in this patient.",
        },
        {
          id: "f",
          text: "Book a review in one week with repeat U&E and a full medication review",
          isError: false,
          teaching: "A short follow-up interval catches deterioration early and gives a chance to deprescribe.",
        },
      ],
    },
  },

  dental: {
    ranking: {
      type: "ranking",
      title: "The Knocked-Out Incisor",
      brief: "Order the immediate management of an avulsed permanent tooth.",
      steps: [
        {
          id: "handle",
          label: "Handle the tooth by the crown and rinse it briefly in saline or milk",
          teaching: "Touching the root damages the periodontal ligament cells that decide whether reimplantation succeeds.",
        },
        {
          id: "reimplant",
          label: "Reimplant immediately if the tooth has been out for under an hour",
          teaching: "Extra-oral dry time is the single biggest predictor of failure; reimplant before imaging if you can.",
        },
        {
          id: "splint",
          label: "Hold the tooth in place and apply a flexible splint to the neighbours",
          teaching: "A flexible splint for about two weeks allows physiological movement and reduces ankylosis.",
        },
        {
          id: "radiograph",
          label: "Check the occlusion and take a radiograph",
          teaching: "Confirm the tooth is seated in the socket and look for associated root or alveolar fracture.",
        },
        {
          id: "review",
          label: "Advise a soft diet, give antibiotics if indicated and review in two weeks",
          teaching: "Follow-up watches for necrosis, resorption and loss of vitality, which may need root canal treatment.",
        },
      ],
      initialOrder: ["splint", "radiograph", "handle", "review", "reimplant"],
    },
    matching: {
      type: "matching",
      title: "Everyday Dental Drugs",
      brief: "Match each drug to how it does its job.",
      pairs: [
        {
          id: "adrenaline",
          drug: "Adrenaline in local anaesthetic",
          mechanism: "Vasoconstriction that prolongs anaesthesia",
          teaching: "It keeps the anaesthetic at the site, deepens the block and reduces bleeding.",
        },
        {
          id: "chlorhexidine",
          drug: "Chlorhexidine gluconate",
          mechanism: "Antiseptic that disrupts bacterial cell membranes",
          teaching: "It reduces plaque and gingivitis but stains teeth with long use and does not penetrate deep pockets.",
        },
        {
          id: "amoxicillin",
          drug: "Amoxicillin",
          mechanism: "Beta-lactam that blocks bacterial cell wall synthesis",
          teaching: "First line for odontogenic infection when antibiotics are genuinely indicated alongside drainage.",
        },
        {
          id: "ibuprofen",
          drug: "Ibuprofen",
          mechanism: "COX inhibition reducing prostaglandin-driven pain",
          teaching: "Effective for dental pain, but avoid it in renal impairment, peptic ulcer disease and third-trimester pregnancy.",
        },
        {
          id: "tranexamic",
          drug: "Tranexamic acid",
          mechanism: "Antifibrinolytic that stabilises the clot",
          teaching: "A mouthwash or soaked gauze controls persistent bleeding after extraction without systemic effects.",
        },
      ],
      mechanismOrder: ["ibuprofen", "tranexamic", "adrenaline", "amoxicillin", "chlorhexidine"],
    },
    "spot-error": {
      type: "spot-error",
      title: "The Flawed Infection Plan",
      brief: "Three lines of this plan are wrong. Select the three you would change.",
      planTitle: "Plan for a 35-year-old with a buccal swelling from a necrotic lower molar",
      lines: [
        {
          id: "a",
          text: "Prescribe oral amoxicillin and send him home without drainage",
          isError: true,
          teaching: "An abscess needs drainage. Antibiotics alone cannot reach a collection under pressure.",
        },
        {
          id: "b",
          text: "Achieve drainage through the root canal or by incision",
          isError: false,
          teaching: "Drainage is the definitive step: it relieves pain and removes the bacterial load.",
        },
        {
          id: "c",
          text: "Take a periapical radiograph to confirm the source tooth",
          isError: false,
          teaching: "Imaging identifies the offending tooth and the extent of the lesion before treatment.",
        },
        {
          id: "d",
          text: "Prescribe aspirin for the pain",
          isError: true,
          teaching: "Aspirin as an analgesic increases bleeding at the drainage site. Use paracetamol or ibuprofen.",
        },
        {
          id: "e",
          text: "Reassess in 24 to 48 hours, or sooner if the swelling spreads",
          isError: false,
          teaching: "Early review catches spreading infection before the airway is involved.",
        },
        {
          id: "f",
          text: "Advise lying flat with a hot compress on the swelling",
          isError: true,
          teaching: "Heat and lying flat encourage spread. Keep the patient upright and use cold externally.",
        },
      ],
    },
  },
};

export function getLabPuzzle(track, typeId) {
  return LAB_PUZZLES[track]?.[typeId] ?? null;
}