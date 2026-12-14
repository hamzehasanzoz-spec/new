// مساعد قراءة ملفات المصدر في الاختبارات.
// على ويندوز قد يقفل مضاد الفيروسات ملفاً للحظات (EPERM/EBUSY) أثناء فحصه،
// فيفشل اختبار نصّي لا علاقة له بالكود. نعيد المحاولة قصيراً بدل الانهيار.
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const sleepBuffer = new Int32Array(new SharedArrayBuffer(4));
function pause(ms) {
  Atomics.wait(sleepBuffer, 0, 0, ms);
}

export function safeRead(file, attempts = 5) {
  let lastError;
  for (let i = 0; i < attempts; i += 1) {
    try {
      return readFileSync(file, 'utf8');
    } catch (error) {
      lastError = error;
      if (error.code !== 'EPERM' && error.code !== 'EBUSY' && error.code !== 'EACCES') throw error;
      pause(25);
    }
  }
  throw lastError;
}

export function walkSources(dir, files = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) walkSources(full, files);
    else if (/\.jsx?$/.test(name)) files.push(full);
  }
  return files;
}
