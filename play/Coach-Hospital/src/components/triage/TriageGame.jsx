import { useCallback, useEffect, useRef, useState } from "react";
import { TRIAGE_ZONES, drawTriagePatients, getFaculty } from "@/game/mockData";
import { useGame } from "@/game/GameContext";
import PatientCard from "@/components/triage/PatientCard";
import DropZone from "@/components/triage/DropZone";
import ParticleBurst from "@/components/triage/ParticleBurst";
import TriageTimer from "@/components/triage/TriageTimer";
import GameOverModal from "@/components/triage/GameOverModal";

const ROUND_SECONDS = 60;
const POINTS_CORRECT = 10;
const POINTS_WRONG = 5;
const PATIENTS_PER_ROUND = 5;

function pointerPoint(event) {
  if (!event) return null;
  const touch = event.changedTouches?.[0] ?? event.touches?.[0] ?? event;
  const x = touch?.clientX;
  const y = touch?.clientY;
  return typeof x === "number" && typeof y === "number" ? { x, y } : null;
}

export default function TriageGame({ facultyId }) {
  const { addScore } = useGame();
  const faculty = getFaculty(facultyId);

  const [round, setRound] = useState(0);
  const [patients, setPatients] = useState(null);
  const [secondsLeft, setSecondsLeft] = useState(ROUND_SECONDS);
  const [score, setScore] = useState(0);
  const [stats, setStats] = useState({ correct: 0, wrong: 0 });
  const [wrongId, setWrongId] = useState(null);
  const [overZone, setOverZone] = useState(null);
  const [burst, setBurst] = useState(null);
  const [status, setStatus] = useState("loading");

  const zoneRefs = useRef({});
  const timeouts = useRef([]);

  useEffect(() => () => timeouts.current.forEach((id) => window.clearTimeout(id)), []);

  // Draw a fresh random hand after mount so server and client markup always match.
  useEffect(() => {
    setPatients(drawTriagePatients(facultyId, PATIENTS_PER_ROUND));
    setSecondsLeft(ROUND_SECONDS);
    setScore(0);
    setStats({ correct: 0, wrong: 0 });
    setWrongId(null);
    setOverZone(null);
    setBurst(null);
    setStatus("playing");
  }, [facultyId, round]);

  useEffect(() => {
    if (status !== "playing") return undefined;
    const id = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === "playing" && secondsLeft === 0) setStatus("over");
  }, [status, secondsLeft]);

  const zoneAt = useCallback((event, info) => {
    const point = pointerPoint(event);
    const pagePoint = info?.point;
    const hit = TRIAGE_ZONES.find((zone) => {
      const el = zoneRefs.current[zone.id];
      if (!el) return false;
      const rect = el.getBoundingClientRect();
      if (point) {
        return (
          point.x >= rect.left &&
          point.x <= rect.right &&
          point.y >= rect.top &&
          point.y <= rect.bottom
        );
      }
      const left = rect.left + window.scrollX;
      const top = rect.top + window.scrollY;
      return Boolean(
        pagePoint &&
          pagePoint.x >= left &&
          pagePoint.x <= left + rect.width &&
          pagePoint.y >= top &&
          pagePoint.y <= top + rect.height
      );
    });
    return hit?.id ?? null;
  }, []);

  const handleDrop = useCallback(
    (patient, event, info) => {
      setOverZone(null);
      if (status !== "playing") return;

      const zoneId = zoneAt(event, info);
      if (!zoneId) return;

      if (zoneId === patient.correctTriageZone) {
        const rect = zoneRefs.current[zoneId]?.getBoundingClientRect();
        if (rect) {
          setBurst({ x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 });
          timeouts.current.push(window.setTimeout(() => setBurst(null), 700));
        }
        setScore((s) => s + POINTS_CORRECT);
        addScore(POINTS_CORRECT);
        setStats((s) => ({ ...s, correct: s.correct + 1 }));
        setPatients((list) => {
          const remaining = list.filter((p) => p.id !== patient.id);
          if (remaining.length === 0) {
            timeouts.current.push(window.setTimeout(() => setStatus("over"), 500));
          }
          return remaining;
        });
      } else {
        setScore((s) => s - POINTS_WRONG);
        addScore(-POINTS_WRONG);
        setStats((s) => ({ ...s, wrong: s.wrong + 1 }));
        setWrongId(patient.id);
        timeouts.current.push(window.setTimeout(() => setWrongId(null), 600));
      }
    },
    [status, zoneAt, addScore]
  );

  const frozen = status !== "playing";

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="eyebrow">ER Triage</p>
          <h1 className="mt-1.5 font-heading text-2xl font-semibold tracking-tight text-white sm:text-[1.75rem]">
            Drag each patient to the right zone
          </h1>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-[11px]">
          <span className="num rounded-full border border-white/10 px-2.5 py-1 text-white/70">
            Score {score}
          </span>
          <span className="num rounded-full border border-[#5CE08A]/30 bg-[#5CE08A]/10 px-2.5 py-1 text-[#7BEBA3]">
            {stats.correct} correct
          </span>
          <span className="num rounded-full border border-[#FF5C5C]/30 bg-[#FF5C5C]/10 px-2.5 py-1 text-[#FF8B8B]">
            {stats.wrong} wrong
          </span>
        </div>
      </div>

      <TriageTimer secondsLeft={secondsLeft} total={ROUND_SECONDS} />

      <section className="panel p-3 sm:p-4">
        <div className="mb-2.5 flex items-center justify-between">
          <h2 className="text-[10.5px] uppercase tracking-[0.16em] text-white/40">Waiting room</h2>
          <span className="num text-[10.5px] text-white/30">
            {patients?.length ?? 0} patients left
          </span>
        </div>

        {!patients ? (
          <div className="h-[128px] animate-pulse rounded-2xl bg-white/[0.04]" />
        ) : patients.length === 0 ? (
          <p className="py-10 text-center text-[12px] text-white/35">
            Waiting room empty — nice work.
          </p>
        ) : (
          <div className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-5 sm:overflow-visible sm:pb-0">
            {patients.map((patient) => (
              <PatientCard
                key={patient.id}
                patient={patient}
                frozen={frozen}
                wrong={wrongId === patient.id}
                onDragStart={() => setOverZone(null)}
                onDrag={(event, info) => setOverZone(zoneAt(event, info))}
                onDragEnd={(event, info) => handleDrop(patient, event, info)}
              />
            ))}
          </div>
        )}
      </section>

      <div className="grid grid-cols-3 gap-2 sm:gap-3">
        {TRIAGE_ZONES.map((zone) => (
          <DropZone
            key={zone.id}
            zone={zone}
            active={overZone === zone.id && !frozen}
            innerRef={(el) => {
              zoneRefs.current[zone.id] = el;
            }}
          />
        ))}
      </div>

      {burst && <ParticleBurst x={burst.x} y={burst.y} />}

      {status === "over" && (
        <GameOverModal
          score={score}
          stats={stats}
          cleared={patients?.length === 0}
          faculty={faculty}
          onReplay={() => setRound((r) => r + 1)}
        />
      )}
    </div>
  );
}