#!/usr/bin/env node
// validate-content.mjs — يتحقق من ملفات المحتوى (JSON أو CSV) قبل النشر.
// الاستخدام:
//   node scripts/validate-content.mjs                      (يفحص public/content/subjects)
//   node scripts/validate-content.mjs path/to/file.json
//   node scripts/validate-content.mjs path/to/library.csv --min-topic=8 --min-subject=20
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateQuestion, validateSubjectContent } from '../src/content/schema.js';
import { parseCsv, rowsToQuestions, collectQuestions } from './content-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_DIR = path.join(ROOT, 'public', 'content', 'subjects');

function parseArgs(argv) {
  const files = [];
  const options = { minPerTopic: 8, minPerSubject: 20, quiet: false };
  argv.forEach((arg) => {
    if (arg.startsWith('--min-topic=')) options.minPerTopic = Number(arg.split('=')[1]) || 8;
    else if (arg.startsWith('--min-subject=')) options.minPerSubject = Number(arg.split('=')[1]) || 20;
    else if (arg === '--quiet') options.quiet = true;
    else if (!arg.startsWith('--')) files.push(arg);
  });
  return { files, options };
}

async function expandFiles(targets) {
  const files = [];
  const list = targets.length ? targets : [DEFAULT_DIR];
  for (const target of list) {
    const abs = path.resolve(ROOT, target);
    let stat;
    try {
      stat = await fs.stat(abs);
    } catch {
      console.error(`! Not found: ${target}`);
      continue;
    }
    if (stat.isDirectory()) {
      const entries = await fs.readdir(abs);
      // يقبل مجلد المحتوى الجذري (public/content) أو مجلد المواد مباشرة.
      const scanDir = entries.includes('subjects') ? path.join(abs, 'subjects') : abs;
      const contentFiles = await fs.readdir(scanDir);
      contentFiles
        .filter((name) => /\.(json|csv)$/i.test(name) && name !== 'manifest.json')
        .sort()
        .forEach((name) => files.push(path.join(scanDir, name)));
    } else {
      files.push(abs);
    }
  }
  return files;
}

async function readQuestions(file) {
  const text = await fs.readFile(file, 'utf8');
  if (file.toLowerCase().endsWith('.csv')) return rowsToQuestions(parseCsv(text));
  return collectQuestions(JSON.parse(text));
}

async function main() {
  const { files, options } = parseArgs(process.argv.slice(2));
  const targets = await expandFiles(files);

  if (!targets.length) {
    console.log('No content files found. Add files to public/content/subjects or pass paths.');
    process.exit(0);
  }

  let errors = 0;
  let warnings = 0;
  let questions = 0;
  let subjectCount = 0;

  for (const file of targets) {
    const rel = path.relative(ROOT, file);
    let rawList;
    try {
      rawList = await readQuestions(file);
    } catch (err) {
      errors += 1;
      console.error(`✖ ${rel}: تعذّر قراءة الملف (${err.message})`);
      continue;
    }

    const grouped = new Map();
    rawList.forEach((raw, index) => {
      const result = validateQuestion(raw);
      if (!result.ok) {
        errors += result.errors.length;
        console.error(`✖ ${rel} #${index + 1}${raw?.id ? ` (${raw.id})` : ''}: ${result.errors.join(' · ')}`);
        return;
      }
      const q = result.question;
      if (!grouped.has(q.subjectId)) grouped.set(q.subjectId, []);
      grouped.get(q.subjectId).push(q);
    });

    if (!rawList.length) {
      warnings += 1;
      console.log(`! ${rel}: لا يوجد أي سؤال في الملف`);
    }

    for (const [subjectId, list] of grouped.entries()) {
      subjectCount += 1;
      const result = validateSubjectContent(
        { subjectId, questions: list },
        { minPerTopic: options.minPerTopic, minPerSubject: options.minPerSubject },
      );

      questions += result.stats.total || 0;
      warnings += result.warnings.length;
      if (!result.ok) errors += result.errors.length;

      const label = result.ok ? '✔' : '✖';
      const { total = 0, topicCount = 0 } = result.stats;
      console.log(`${label} ${subjectId}: ${total} سؤالاً · ${topicCount} موضوعاً · ${rel}`);

      if (!options.quiet) {
        result.errors.forEach((message) => console.error(`   ERROR ${message}`));
        result.warnings.forEach((message) => console.log(`   WARN  ${message}`));
      }
    }
  }

  console.log(`\n${targets.length} ملف · ${subjectCount} مادة · ${questions} سؤالاً · ${errors} خطأ · ${warnings} تنبيه`);
  if (errors > 0) process.exit(1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
