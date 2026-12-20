// progressMistakes.js — بنك الأخطاء (يُقرأ ويُكتب فوق progressStore).
import { read, write } from './progressStore.js';

export function addMistakes(questions) {
  const p = read();
  (questions || []).forEach((q) => {
    if (!q || !q.id) return;
    const prev = p.mistakes[q.id];
    p.mistakes[q.id] = {
      id: q.id,
      prompt: q.prompt || '',
      explanation: q.explanation || '',
      source: q.source || '',
      subjectId: q.subjectId || '',
      at: new Date().toISOString(),
      times: (prev?.times || 0) + 1,
    };
  });
  write(p);
  return Object.keys(p.mistakes).length;
}

export function removeMistake(id) {
  const p = read();
  delete p.mistakes[id];
  write(p);
  return Object.keys(p.mistakes).length;
}

export function clearMistakes() {
  const p = read();
  p.mistakes = {};
  write(p);
}

export function getMistakes() {
  return Object.values(read().mistakes).sort((a, b) => String(b.at).localeCompare(String(a.at)));
}
