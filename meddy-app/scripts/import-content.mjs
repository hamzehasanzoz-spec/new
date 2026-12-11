#!/usr/bin/env node
// import-content.mjs — يستورد مكتبة أسئلة (CSV/JSON) إلى ملفات مادة + manifest.
// الاستخدام:
//   node scripts/import-content.mjs content/medicine.csv
//   node scripts/import-content.mjs content/*.json --out public/content
//   node scripts/import-content.mjs content/new.csv --replace   (يستبدل ملف المادة بالكامل)
//   node scripts/import-content.mjs content/new.csv --dry-run
import fs from 'node:fs/promises';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { validateQuestion, validateSubjectContent } from '../src/content/schema.js';
import {
  parseCsv, rowsToQuestions, collectQuestions, normalizeAll, groupBySubject,
  mergeQuestions, subjectFileName,
} from './content-core.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DEFAULT_OUT = path.join(ROOT, 'public', 'content');

function parseArgs(argv) {
  const inputs = [];
  const options = { out: DEFAULT_OUT, replace: false, dryRun: false, minPerTopic: 8, minPerSubject: 20 };
  argv.forEach((arg) => {
    if (arg.startsWith('--out=')) options.out = path.resolve(ROOT, arg.slice(6));
    else if (arg.startsWith('--min-topic=')) options.minPerTopic = Number(arg.split('=')[1]) || 8;
    else if (arg.startsWith('--min-subject=')) options.minPerSubject = Number(arg.split('=')[1]) || 20;
    else if (arg === '--replace') options.replace = true;
    else if (arg === '--dry-run') options.dryRun = true;
    else if (!arg.startsWith('--')) inputs.push(arg);
  });
  return { inputs, options };
}

async function readInput(file) {
  const abs = path.resolve(ROOT, file);
  const text = await fs.readFile(abs, 'utf8');
  if (file.toLowerCase().endsWith('.csv')) {
    return rowsToQuestions(parseCsv(text));
  }
  if (file.toLowerCase().endsWith('.json')) {
    return collectQuestions(JSON.parse(text));
  }
  throw new Error(`Unsupported extension: ${file} (use .csv or .json)`);
}

async function readExisting(outDir, subjectId) {
  const file = path.join(outDir, 'subjects', subjectFileName(subjectId));
  try {
    const data = JSON.parse(await fs.readFile(file, 'utf8'));
    return normalizeAll(Array.isArray(data) ? data : (data.questions || []));
  } catch {
    return [];
  }
}

function sha1(text) {
  return crypto.createHash('sha1').update(text).digest('hex').slice(0, 10);
}

async function buildManifest(outDir) {
  const subjectsDir = path.join(outDir, 'subjects');
  const manifest = { schemaVersion: 1, generatedAt: new Date().toISOString(), subjects: {} };
  let files = [];
  try {
    files = (await fs.readdir(subjectsDir)).filter((name) => name.endsWith('.json')).sort();
  } catch {
    files = [];
  }
  for (const name of files) {
    const raw = await fs.readFile(path.join(subjectsDir, name), 'utf8');
    let data;
    try { data = JSON.parse(raw); } catch { continue; }
    const subjectId = data.subjectId || name.replace(/\.json$/, '');
    const questions = Array.isArray(data) ? data : (data.questions || []);
    manifest.subjects[subjectId] = {
      file: `subjects/${name}`,
      count: questions.length,
      version: sha1(raw),
    };
  }
  return manifest;
}

async function main() {
  const { inputs, options } = parseArgs(process.argv.slice(2));
  if (!inputs.length) {
    console.error('Usage: node scripts/import-content.mjs <file.csv|file.json> [...] [--out=public/content] [--replace] [--dry-run]');
    process.exit(1);
  }

  const allRaw = [];
  for (const input of inputs) {
    try {
      const rows = await readInput(input);
      console.log(`• ${input}: ${rows.length} row(s)`);
      rows.forEach((row) => allRaw.push({ row, input }));
    } catch (err) {
      console.error(`✖ ${input}: ${err.message}`);
      process.exit(1);
    }
  }

  const valid = [];
  const errors = [];
  allRaw.forEach(({ row, input }, index) => {
    const result = validateQuestion(row);
    if (result.ok) valid.push(result.question);
    else errors.push(`${input} #${index + 1}${row?.id ? ` (${row.id})` : ''}: ${result.errors.join(' · ')}`);
  });

  if (errors.length) {
    console.error(`\n✖ ${errors.length} invalid question(s):`);
    errors.slice(0, 40).forEach((message) => console.error(`   ${message}`));
    if (errors.length > 40) console.error(`   … and ${errors.length - 40} more`);
    process.exit(1);
  }

  const grouped = groupBySubject(valid);
  if (!grouped.size) {
    console.error('✖ No questions with a subjectId were found.');
    process.exit(1);
  }

  const subjectsDir = path.join(options.out, 'subjects');
  if (!options.dryRun) await fs.mkdir(subjectsDir, { recursive: true });

  let planned = 0;
  for (const [subjectId, incoming] of grouped.entries()) {
    const existing = options.replace ? [] : await readExisting(options.out, subjectId);
    const merged = mergeQuestions(existing, incoming);
    const result = validateSubjectContent(
      { subjectId, questions: merged },
      { minPerTopic: options.minPerTopic, minPerSubject: options.minPerSubject },
    );

    if (!result.ok) {
      console.error(`✖ ${subjectId}: ${result.errors.length} error(s) — file not written`);
      result.errors.slice(0, 20).forEach((message) => console.error(`   ${message}`));
      process.exit(1);
    }

    result.warnings.forEach((message) => console.log(`   WARN  ${subjectId}: ${message}`));

    const file = path.join(subjectsDir, subjectFileName(subjectId));
    const payload = {
      schemaVersion: 1,
      subjectId,
      updatedAt: new Date().toISOString(),
      questions: result.questions,
    };
    planned += result.questions.length;

    if (options.dryRun) {
      console.log(`~ ${subjectId}: ${existing.length} existing + ${incoming.length} incoming → ${result.questions.length} (dry run)`);
    } else {
      await fs.writeFile(file, `${JSON.stringify(payload, null, 2)}\n`, 'utf8');
      console.log(`✔ ${subjectId}: ${result.questions.length} questions → ${path.relative(ROOT, file)}`);
    }
  }

  if (!options.dryRun) {
    const manifest = await buildManifest(options.out);
    const manifestPath = path.join(options.out, 'manifest.json');
    await fs.writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`, 'utf8');
    console.log(`✔ manifest: ${Object.keys(manifest.subjects).length} subject(s) → ${path.relative(ROOT, manifestPath)}`);
  }

  console.log(`\nDone. ${planned} question(s) across ${grouped.size} subject(s).`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
