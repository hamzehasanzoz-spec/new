export const grandCases = {
  med: {
    id: "med",
    title: "Crushing Central Chest Pain",
    subtitle: "47-year-old man · Resus bay 2 · 40 minutes of pain",
    opening:
      "02:14. He is wheeled in grey and sweating, one hand pressed flat against the centre of his chest. 'It feels like a band tightening,' he says, and then he stops talking to breathe. Blood pressure 148/92, pulse 102, SpO₂ 94%. He is forty minutes into the pain.",
    start: "m1",
    attendingNote:
      "The pathway: an ECG within ten minutes of arrival, recognition of the inferior ST elevation, and primary PCI — not imaging that cannot see the coronary artery. Every hour spent on a chest film or a bedside echo before the ECG is myocardium that never comes back. Once the artery is open, dual antiplatelet therapy and a high-intensity statin are not optional.",
    steps: {
      m1: {
        narrative:
          "The monitor chirps. He is diaphoretic and grey, and the pain has not moved in forty minutes. The cath lab is twenty-five minutes away.",
        actions: [
          {
            id: "m1-ecg",
            label: "Order a 12-lead ECG now",
            kind: "critical",
            points: 50,
            stability: 0,
            pending: {
              label: "12-lead ECG",
              result:
                "ST elevation of 3 mm in leads II, III and aVF with reciprocal depression in I and aVL.",
            },
            outcome:
              "An inferior STEMI is on the screen. The clock you were losing is now the only thing that matters.",
            next: "m2",
          },
          {
            id: "m1-cxr",
            label: "Order a chest X-ray first",
            kind: "unnecessary",
            points: -10,
            hours: 1,
            stability: -5,
            pending: {
              label: "Chest X-ray",
              result:
                "Normal cardiac silhouette, clear lung fields, no pneumothorax. The film cannot see a coronary artery.",
            },
            outcome:
              "An hour later the film is back: normal. Nothing explains a crushing chest pain — and an hour of his myocardium is gone.",
            next: "m1b",
          },
          {
            id: "m1-wait",
            label: "Wait and observe for an hour",
            kind: "delay",
            points: -15,
            hours: 1,
            stability: -20,
            outcome:
              "You watch the monitor for an hour. His pain climbs, his pulse climbs with it, and the sweat is running off his forehead.",
            next: "m2c",
          },
        ],
      },
      m1b: {
        narrative:
          "He is more diaphoretic than before. The pain has not moved an inch. The monitor now shows sinus tachycardia at 110.",
        actions: [
          {
            id: "m1b-ecg",
            label: "Order an ECG now",
            kind: "critical",
            points: 30,
            stability: -5,
            pending: {
              label: "12-lead ECG",
              result: "ST elevation of 2 mm in leads II, III and aVF.",
            },
            outcome:
              "The diagnosis was there all along, an hour ago. You have it now, and he is one hour poorer for it.",
            next: "m2",
          },
          {
            id: "m1b-antacid",
            label: "Give an antacid and reassess",
            kind: "harmful",
            points: -25,
            stability: -25,
            outcome:
              "The antacid does nothing. He turns pale and clammy and the monitor alarms at 128.",
            next: "m2c",
          },
          {
            id: "m1b-trop",
            label: "Wait for the troponin before deciding",
            kind: "delay",
            points: -15,
            hours: 2,
            stability: -20,
            outcome:
              "Two more hours pass. The troponin comes back at 640 ng/L. The delay has cost him myocardium he cannot regrow.",
            next: "m2c",
          },
        ],
      },
      m2: {
        narrative:
          "The inferior STEMI is on the screen. The cath lab is twenty-five minutes away. Thrombolysis could be running in five.",
        actions: [
          {
            id: "m2-pci",
            label: "Activate the cath lab for primary PCI",
            kind: "critical",
            points: 50,
            stability: 0,
            outcome:
              "The team is activated and he goes straight to the lab. The right coronary artery is stented at 03:10.",
            next: "m3",
          },
          {
            id: "m2-lytic",
            label: "Give thrombolysis immediately",
            kind: "suboptimal",
            points: -10,
            stability: -5,
            outcome:
              "The lytic goes in. Reperfusion is uncertain, and you have traded the better option for speed you did not need.",
            next: "m3",
          },
          {
            id: "m2-echo",
            label: "Order a bedside echo before committing",
            kind: "unnecessary",
            points: -10,
            hours: 1,
            stability: -10,
            pending: {
              label: "Bedside echocardiogram",
              result: "Inferior wall hypokinesia, ejection fraction 45%.",
            },
            outcome:
              "The echo confirms the inferior injury the ECG already showed you. Another hour is gone and the lab team is still waiting.",
            next: "m2b",
          },
        ],
      },
      m2b: {
        narrative:
          "The echo confirms inferior hypokinesia. The cath lab team has been holding for twelve minutes. He is still pain free and still grey.",
        actions: [
          {
            id: "m2b-pci",
            label: "Activate the cath lab now",
            kind: "critical",
            points: 40,
            stability: 0,
            outcome: "The lab takes him. The artery is open, later than it should have been.",
            next: "m3",
          },
          {
            id: "m2b-lytic",
            label: "Give thrombolysis instead",
            kind: "suboptimal",
            points: -10,
            stability: -5,
            outcome: "A lytic after a twelve-minute hold, with a lab standing by. It works, but it was not the answer.",
            next: "m3",
          },
          {
            id: "m2b-wait",
            label: "Wait for the cardiologist to review",
            kind: "delay",
            points: -15,
            hours: 1,
            stability: -15,
            outcome: "Another hour of review. He is now clammy and his pressure is falling.",
            next: "m2c",
          },
        ],
      },
      m2c: {
        narrative:
          "Blood pressure 92/60, pulse 118. He is grey to the lips. 'I feel like I'm going to pass out.' A run of ventricular ectopy crosses the monitor.",
        actions: [
          {
            id: "m2c-rescue",
            label: "ECG, aspirin and immediate cath lab activation",
            kind: "critical",
            points: 30,
            stability: 5,
            pending: {
              label: "12-lead ECG",
              result: "ST elevation in II, III and aVF with new hypotension.",
            },
            outcome:
              "The ECG confirms the inferior STEMI. He is rushed to the lab and the balloon goes up at 03:40.",
            next: "m3",
          },
          {
            id: "m2c-morphine",
            label: "Give morphine and reassess in twenty minutes",
            kind: "harmful",
            points: -25,
            stability: -25,
            end: "crashed",
            outcome:
              "The pain eases and the pressure falls with it. He arrests twenty minutes later with the artery still shut.",
          },
          {
            id: "m2c-icu",
            label: "Intubate and transfer to intensive care",
            kind: "harmful",
            points: -20,
            stability: -20,
            end: "crashed",
            outcome:
              "He is ventilated for a problem that needed a catheter lab. The occlusion is never treated.",
          },
        ],
      },
      m3: {
        narrative:
          "03:10. The right coronary artery is stented and the ST segments are settling. He is awake, pain free, blood pressure 118/72. The question now is what he leaves on.",
        actions: [
          {
            id: "m3-meds",
            label: "Start dual antiplatelet therapy and a high-intensity statin",
            kind: "critical",
            points: 50,
            stability: 0,
            end: "stabilized",
            outcome:
              "Aspirin, ticagrelor and atorvastatin are charted. He is transferred to coronary care in a stable rhythm.",
          },
          {
            id: "m3-mri",
            label: "Order a chest MRI to look for other causes",
            kind: "unnecessary",
            points: -10,
            hours: 2,
            stability: -5,
            pending: {
              label: "Chest MRI",
              result: "No additional findings. The angiogram already answered the question.",
            },
            outcome: "Two hours in the scanner for a question that was already closed.",
            next: "m3b",
          },
          {
            id: "m3-discharge",
            label: "Discharge him in the morning without a medication review",
            kind: "harmful",
            points: -30,
            stability: -10,
            end: "discharged",
            outcome:
              "He leaves with a fresh stent and no plan for his antiplatelets — a second event waiting to happen.",
          },
        ],
      },
      m3b: {
        narrative:
          "The MRI is normal. He is stable, pain free, and two hours have gone. The stent is unprotected.",
        actions: [
          {
            id: "m3b-meds",
            label: "Start dual antiplatelet therapy and a statin now",
            kind: "critical",
            points: 40,
            end: "stabilized",
            outcome: "The correct medication goes on — late, but on. He stays stable.",
          },
          {
            id: "m3b-home",
            label: "Send him home with an outpatient appointment",
            kind: "harmful",
            points: -25,
            end: "discharged",
            outcome:
              "He is discharged after a STEMI with no secondary prevention at all.",
          },
        ],
      },
    },
  },

  dent: {
    id: "dent",
    title: "Pain That Wakes Her at Night",
    subtitle: "34-year-old woman · Dental triage · Third night of pain",
    opening:
      "She has not slept properly in three nights. The pain is in the lower right, it wakes her, and a mouthful of cold water leaves her jaw throbbing for minutes afterwards. She cannot point to one tooth with any confidence. Temperature 37.4°C, no swelling, no trismus.",
    start: "d1",
    attendingNote:
      "The pathway: localise before you treat. A lingering cold response with percussion tenderness and no periapical radiolucency is symptomatic irreversible pulpitis in a restorable tooth — root canal treatment is the answer. Antibiotics do nothing for pulpal pain, extraction is a last resort, and a sedative dressing in an irreversibly inflamed pulp only buys an abscess.",
    steps: {
      d1: {
        narrative:
          "She is holding her jaw. The pain is spontaneous, it wakes her at night, and cold makes it worse for minutes afterwards.",
        actions: [
          {
            id: "d1-localise",
            label: "Localise with cold testing and percussion",
            kind: "critical",
            points: 50,
            stability: 0,
            pending: {
              label: "Clinical testing",
              result:
                "Lower right first molar: cold response lingering beyond 30 seconds, mild percussion tenderness. Adjacent teeth settle within seconds.",
            },
            outcome:
              "The lower right first molar lights up. A lingering response and percussion tenderness — the pulp is irreversibly inflamed.",
            next: "d2",
          },
          {
            id: "d1-antibiotics",
            label: "Prescribe antibiotics and send her home",
            kind: "harmful",
            points: -30,
            stability: -15,
            outcome:
              "Antibiotics do nothing for a pulpal pain. She is back in two days with a swelling.",
            next: "d1b",
          },
          {
            id: "d1-extract",
            label: "Extract the lower right second molar",
            kind: "harmful",
            points: -40,
            stability: -20,
            outcome:
              "The wrong tooth comes out. The pain does not change, and she now has a socket to heal as well.",
            next: "d1b",
          },
        ],
      },
      d1b: {
        narrative:
          "She is back, worse. There is a firm buccal swelling, she can only open two fingers, and her temperature is 38.4°C.",
        actions: [
          {
            id: "d1b-drain",
            label: "Localise properly, drain the swelling and open the tooth",
            kind: "critical",
            points: 40,
            stability: 10,
            end: "stabilized",
            outcome:
              "The abscess is drained, the correct tooth is opened and the infection settles over the next 48 hours.",
          },
          {
            id: "d1b-dose",
            label: "Increase the antibiotic dose",
            kind: "harmful",
            points: -25,
            stability: -20,
            end: "crashed",
            outcome:
              "The swelling spreads into the submandibular space. She is admitted for IV antibiotics and theatre.",
          },
          {
            id: "d1b-review",
            label: "Reassure her and review in a week",
            kind: "harmful",
            points: -30,
            stability: -25,
            end: "crashed",
            outcome:
              "A week later she cannot swallow. This is no longer a toothache — it is an airway emergency.",
          },
        ],
      },
      d2: {
        narrative:
          "The radiograph shows deep distal caries to within 0.5 mm of the pulp, a widened ligament space and no periapical radiolucency. The tooth is restorable.",
        actions: [
          {
            id: "d2-rct",
            label: "Complete root canal treatment and a permanent restoration",
            kind: "critical",
            points: 50,
            outcome:
              "The canal is cleaned, shaped and sealed. The pain is gone within 24 hours and the tooth is kept.",
            next: "d3",
          },
          {
            id: "d2-extract",
            label: "Extract the tooth",
            kind: "suboptimal",
            points: -15,
            end: "discharged",
            outcome:
              "The pain goes, and so does a restorable molar. Defensible, but not the best care she could have had.",
          },
          {
            id: "d2-dressing",
            label: "Place a sedative dressing and review in six weeks",
            kind: "harmful",
            points: -20,
            stability: -15,
            end: "crashed",
            outcome:
              "Six weeks later she returns with a periapical abscess and a tooth that is no longer restorable.",
          },
        ],
      },
      d3: {
        narrative:
          "The canal is sealed and she is out of pain. She mentions she flies to Istanbul next week and asks what else the tooth needs before she goes.",
        actions: [
          {
            id: "d3-restore",
            label: "Place the permanent restoration and plan a crown",
            kind: "critical",
            points: 40,
            end: "stabilized",
            outcome:
              "The tooth is restored and a crown is planned. She flies out with a functioning, symptom-free molar.",
          },
          {
            id: "d3-open",
            label: "Leave the tooth open with a cotton dressing",
            kind: "harmful",
            points: -20,
            stability: -10,
            end: "crashed",
            outcome:
              "An open canal and a week abroad. She returns with a flare-up and a swollen face.",
          },
          {
            id: "d3-antibiotics",
            label: "Prescribe a course of antibiotics just in case",
            kind: "unnecessary",
            points: -10,
            end: "discharged",
            outcome:
              "Antibiotics for a tooth that is already treated. No harm done, but nothing was gained.",
          },
        ],
      },
    },
  },

  pharm: {
    id: "pharm",
    title: "The Antibiotic That Should Not Be Given",
    subtitle: "68-year-old woman · Pharmacy review · Day 1 of a urine infection",
    opening:
      "She comes to the pharmacy counter with three days of burning and frequency. She takes warfarin 5 mg for a mechanical mitral valve; her INR was 2.8 last week and she has never bled. She wants something to clear it up before the weekend.",
    start: "p1",
    attendingNote:
      "The pathway: reconcile the medication list before choosing an antibiotic. Co-trimoxazole and ciprofloxacin both inhibit warfarin metabolism; nitrofurantoin does not. If the INR is already supratherapeutic with bleeding, stop warfarin, give vitamin K and recheck — fresh frozen plasma is for major haemorrhage, not for bleeding gums.",
    steps: {
      p1: {
        narrative:
          "Dysuria and frequency for three days. Warfarin 5 mg daily, mechanical mitral valve, INR 2.8 last week. No fever, no flank pain, no allergies.",
        actions: [
          {
            id: "p1-review",
            label: "Review her medication list and interaction profile first",
            kind: "critical",
            points: 50,
            stability: 0,
            pending: {
              label: "Interaction review",
              result:
                "Co-trimoxazole: inhibits CYP2C9 and displaces warfarin from albumin — major interaction. Ciprofloxacin: potentiates warfarin — moderate. Nitrofurantoin: no clinically significant interaction.",
            },
            outcome:
              "The screen is unambiguous. Two of the three obvious antibiotics would push her INR, and one would not.",
            next: "p2",
          },
          {
            id: "p1-cotrim",
            label: "Prescribe co-trimoxazole empirically",
            kind: "harmful",
            points: -30,
            stability: -20,
            outcome:
              "She starts co-trimoxazole that evening. Three days later her gums are bleeding when she brushes.",
            next: "p3",
          },
          {
            id: "p1-culture",
            label: "Order a urine culture and hold antibiotics for 48 hours",
            kind: "delay",
            points: -15,
            hours: 48,
            stability: -10,
            outcome:
              "Forty-eight hours untreated. She is back with right loin pain and a temperature of 38.6°C.",
            next: "p2c",
          },
        ],
      },
      p2: {
        narrative:
          "The interaction chart is on the screen. Her renal function is normal, she has no allergies, and the local resistance profile favours nitrofurantoin for uncomplicated cystitis.",
        actions: [
          {
            id: "p2-nitro",
            label: "Nitrofurantoin for five days, continue warfarin, INR in three days",
            kind: "critical",
            points: 50,
            end: "stabilized",
            outcome:
              "The infection clears, the INR stays at 2.9, and she never bleeds. The valve stays covered throughout.",
          },
          {
            id: "p2-cotrim",
            label: "Co-trimoxazole with a reduced warfarin dose",
            kind: "harmful",
            points: -25,
            stability: -15,
            outcome:
              "A dose reduction does not cover a CYP2C9 inhibitor. Her INR climbs anyway.",
            next: "p3",
          },
          {
            id: "p2-cipro",
            label: "Ciprofloxacin for seven days",
            kind: "suboptimal",
            points: -10,
            stability: -5,
            outcome:
              "Ciprofloxacin also potentiates warfarin and covers less than nitrofurantoin here. Her INR drifts to 4.2.",
            next: "p3b",
          },
        ],
      },
      p2c: {
        narrative:
          "She is now febrile with right loin tenderness — this has become pyelonephritis. The earlier culture returns E. coli, sensitive to co-trimoxazole and to ceftriaxone.",
        actions: [
          {
            id: "p2c-admit",
            label: "Admit for IV ceftriaxone with warfarin cover and INR monitoring",
            kind: "critical",
            points: 35,
            end: "stabilized",
            outcome:
              "The pyelonephritis settles on ceftriaxone, her INR is checked daily, and she goes home on day four.",
          },
          {
            id: "p2c-cotrim",
            label: "Start oral co-trimoxazole at home",
            kind: "harmful",
            points: -25,
            stability: -20,
            end: "crashed",
            outcome:
              "She is admitted septic with an INR of 6.8. Two problems, one of them caused by the treatment.",
          },
          {
            id: "p2c-nitro",
            label: "Give nitrofurantoin alone",
            kind: "suboptimal",
            points: -10,
            stability: -10,
            end: "crashed",
            outcome:
              "Nitrofurantoin does not reach kidney tissue. The fever climbs and she is admitted two days later.",
          },
        ],
      },
      p3: {
        narrative:
          "She is back with bleeding gums and black stools. INR 6.8, haemoglobin 9.2 g/dL from a baseline of 13.4. She is pale but not shocked, and the valve is still mechanical.",
        actions: [
          {
            id: "p3-vitk",
            label: "Stop warfarin, give oral vitamin K, repeat the INR tomorrow",
            kind: "critical",
            points: 40,
            stability: 10,
            end: "stabilized",
            outcome:
              "The INR falls to 2.4 over 24 hours, the bleeding stops, and a bridging plan keeps the valve covered.",
          },
          {
            id: "p3-continue",
            label: "Continue warfarin and monitor closely",
            kind: "harmful",
            points: -30,
            stability: -25,
            end: "crashed",
            outcome:
              "The bleeding does not stop. She is admitted with a haemoglobin of 6.8 and a gastrointestinal bleed.",
          },
          {
            id: "p3-ffp",
            label: "Give fresh frozen plasma immediately",
            kind: "suboptimal",
            points: -10,
            stability: 0,
            end: "stabilized",
            outcome:
              "Plasma is given for a bleed vitamin K would have reversed. She stabilises, with volume she did not need.",
          },
        ],
      },
      p3b: {
        narrative:
          "INR 4.2 with no bleeding at all. She is three days into ciprofloxacin and feeling well. The next move decides whether she bleeds.",
        actions: [
          {
            id: "p3b-switch",
            label: "Stop ciprofloxacin, switch to nitrofurantoin, hold one warfarin dose",
            kind: "critical",
            points: 40,
            end: "stabilized",
            outcome:
              "The interacting drug goes, the INR returns to target, and she never bleeds.",
          },
          {
            id: "p3b-continue",
            label: "Continue both and recheck in a week",
            kind: "harmful",
            points: -25,
            stability: -20,
            outcome:
              "A week later she is bruising from wrist to elbow and her INR is 7.1.",
            next: "p3",
          },
        ],
      },
    },
  },
};

export function getGrandCase(facultyId) {
  return grandCases[facultyId] ?? grandCases.med;
}

export function decisionLine(decision) {
  switch (decision.kind) {
    case "critical":
      return { title: "Critical Action Taken", detail: decision.label };
    case "unnecessary":
      return { title: "Unnecessary Test Ordered", detail: decision.label };
    case "delay":
      return { title: `Time Wasted: ${decision.hours ?? 1} hours`, detail: decision.label };
    case "harmful":
      return { title: "Harmful Decision", detail: decision.label };
    default:
      return { title: "Suboptimal Choice", detail: decision.label };
  }
}