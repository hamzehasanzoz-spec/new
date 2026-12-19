// كشف تكرار أسماء: import يُحجب بتعريف محلي بنفس الاسم في نفس الملف.
// الاستخدام: findShadowingIssues(walkSources(join(root, 'src'))).

import { readFileSync } from 'node:fs';

function importedNamesFromList(list) {
  const names = new Set();
  for (const part of list.split(',')) {
    const t = part.trim();
    if (!t) continue;
    const asMatch = t.match(/^(.+?)\s+as\s+([A-Za-z_$][\w$]*)$/);
    if (asMatch) names.add(asMatch[2]);
    else names.add(t);
  }
  return names;
}

function collectImported(src) {
  const imported = new Set();
  for (const m of src.matchAll(/import\s+(?:(\w+)[,]\s*)?\{([^}]*)\}\s*from/g)) {
    if (m[1]) imported.add(m[1]);
    for (const n of importedNamesFromList(m[2])) imported.add(n);
  }
  for (const m of src.matchAll(/import\s+(\w+)\s+from/g)) imported.add(m[1]);
  return imported;
}

function collectShadowed(src, imported) {
  const issues = [];
  for (const m of src.matchAll(/^\s*(?:const|let)\s+([A-Za-z_$][\w$]*)/gm)) {
    if (imported.has(m[1])) issues.push(`'${m[1]}' const/let shadow import`);
  }
  for (const m of src.matchAll(/^\s*function\s+([A-Za-z_$][\w$]*)/gm)) {
    if (imported.has(m[1])) issues.push(`'${m[1]}' function shadow import`);
  }
  for (const m of src.matchAll(/^\s*class\s+([A-Za-z_$][\w$]*)/gm)) {
    if (imported.has(m[1])) issues.push(`'${m[1]}' class shadow import`);
  }
  for (const m of src.matchAll(/const\s*\[\s*([A-Za-z_$][\w$]*)/g)) {
    if (imported.has(m[1])) issues.push(`'${m[1]}' state destructuring shadow import`);
  }
  for (const m of src.matchAll(/const\s*\{([^}]*)\}\s*=/g)) {
    for (const n of importedNamesFromList(m[1])) {
      if (imported.has(n)) issues.push(`'${n}' destructured shadow import`);
    }
  }
  return issues;
}

/** @param {string[]} files - مسارات ملفات المصدر */
export function findShadowingIssues(files) {
  const issues = [];
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    const imported = collectImported(src);
    for (const issue of collectShadowed(src, imported)) issues.push(`${file}: ${issue}`);
  }
  return issues;
}
