import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(scriptDir, '..');
const allowPartial = process.argv.includes('--allow-partial');

const sandbox = { window: null, globalThis: null, console };
sandbox.window = sandbox;
sandbox.globalThis = sandbox;
vm.createContext(sandbox);

const errors = [];
const warnings = [];

function loadScript(rel, { required = true } = {}) {
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    const msg = `Missing file: ${rel}`;
    if (required) errors.push(msg);
    else warnings.push(msg);
    return false;
  }
  try {
    const code = fs.readFileSync(full, 'utf8');
    vm.runInContext(code, sandbox, { filename: rel });
    return true;
  } catch (err) {
    errors.push(`Syntax/runtime error in ${rel}: ${err.message}`);
    return false;
  }
}

loadScript('data/schema.js', { required: true });
loadScript('data/resources.js', { required: true });
loadScript('data/interviews.js', { required: true });

if (errors.length > 0) {
  console.error('CORE LOAD ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}

const schema = sandbox.STUDY_SCHEMA;
const resourceApi = sandbox.STUDY_RESOURCES;
if (!schema || !Array.isArray(schema.TOPICS) || !Array.isArray(schema.TOPIC_FILES)) {
  console.error('STUDY_SCHEMA missing TOPICS or TOPIC_FILES');
  process.exit(1);
}
if (!resourceApi || typeof resourceApi.resolveQuestionResources !== 'function') {
  console.error('STUDY_RESOURCES missing resolveQuestionResources');
  process.exit(1);
}

let loadedTopicFiles = 0;
const missingTopicFiles = [];
for (const rel of schema.TOPIC_FILES) {
  const ok = loadScript(rel, { required: !allowPartial });
  if (ok) loadedTopicFiles++;
  else if (!fs.existsSync(path.join(root, rel))) missingTopicFiles.push(rel);
}

if (errors.length > 0) {
  console.error('TOPIC LOAD ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}

const OVERLAY_FILES = [
  'data/teach-overlays/loader.js',
  'data/teach-overlays/part-1.js',
  'data/teach-overlays/part-2.js',
  'data/teach-overlays/part-3.js',
  'data/teach-overlays/part-4.js',
  'data/teach-overlays/part-5.js'
];
for (const rel of OVERLAY_FILES) {
  loadScript(rel, { required: !allowPartial });
}

if (errors.length > 0) {
  console.error('OVERLAY LOAD ERRORS:\n' + errors.join('\n'));
  process.exit(1);
}

const { TOPICS } = schema;
const topicIds = new Set(TOPICS.map(t => t.id));
const interviews = Array.isArray(sandbox.STUDY_INTERVIEWS) ? sandbox.STUDY_INTERVIEWS : [];
const questions = Array.isArray(sandbox.STUDY_QUESTIONS) ? sandbox.STUDY_QUESTIONS : [];

const validSources = new Set(['xhs', 'hikarilan']);
const validTracks = new Set(['agent', 'backend', 'qa', 'frontend']);
const validOutcomes = new Set(['pass', 'reject', 'other']);
const validDiffs = new Set(['high', 'medium', 'basic']);
const validResKinds = new Set(Object.keys(resourceApi.RESOURCE_KINDS || {}));

let totalResources = 0;
for (const t of TOPICS) {
  const list = resourceApi.TOPIC_RESOURCES?.[t.id];
  if (!Array.isArray(list) || list.length < 3) {
    errors.push(`Topic "${t.id}": expected >= 3 curated resources in data/resources.js`);
    continue;
  }
  const seenUrls = new Set();
  list.forEach((r, idx) => {
    totalResources++;
    const rTag = `resources[${t.id}][${idx}]`;
    if (!r.title || typeof r.title !== 'string') errors.push(`${rTag}: missing title`);
    if (!r.url || typeof r.url !== 'string' || !/^https:\/\//.test(r.url)) {
      errors.push(`${rTag}: url must start with https://`);
    } else if (seenUrls.has(r.url)) {
      errors.push(`${rTag}: duplicate url ${r.url}`);
    } else {
      seenUrls.add(r.url);
    }
    if (!validResKinds.has(r.kind)) errors.push(`${rTag}: invalid kind "${r.kind}"`);
    if (!r.why || typeof r.why !== 'string' || r.why.trim().length < 8) {
      errors.push(`${rTag}: missing or too short why`);
    }
  });
}

const interviewById = new Map();
const interviewCountBySource = { xhs: 0, hikarilan: 0 };

for (const item of interviews) {
  if (!item || typeof item !== 'object') {
    errors.push('Non-object interview entry');
    continue;
  }
  const tag = item.id || '(missing interview id)';
  if (!item.id || typeof item.id !== 'string') {
    errors.push(`Invalid interview id: ${tag}`);
  } else if (interviewById.has(item.id)) {
    errors.push(`Duplicate interview id: ${item.id}`);
  } else {
    interviewById.set(item.id, item);
  }

  if (!validSources.has(item.source)) {
    errors.push(`Interview ${tag}: invalid source "${item.source}"`);
  } else {
    interviewCountBySource[item.source]++;
  }
  if (!item.displayId || typeof item.displayId !== 'string') errors.push(`Interview ${tag}: missing displayId`);
  if (!item.title || typeof item.title !== 'string') errors.push(`Interview ${tag}: missing title`);
  if (typeof item.date !== 'string') errors.push(`Interview ${tag}: invalid date`);
  if (!item.company || typeof item.company !== 'string') errors.push(`Interview ${tag}: missing company`);
  if (!item.companyDetail || typeof item.companyDetail !== 'string') errors.push(`Interview ${tag}: missing companyDetail`);
  if (!item.role || typeof item.role !== 'string') errors.push(`Interview ${tag}: missing role`);
  if (!item.category || typeof item.category !== 'string') errors.push(`Interview ${tag}: missing category`);
  if (!validTracks.has(item.track)) errors.push(`Interview ${tag}: invalid track "${item.track}"`);
  if (!item.duration || typeof item.duration !== 'string') errors.push(`Interview ${tag}: missing duration`);
  if (!item.result || typeof item.result !== 'string') errors.push(`Interview ${tag}: missing result`);
  if (!validOutcomes.has(item.outcomeGroup)) errors.push(`Interview ${tag}: invalid outcomeGroup "${item.outcomeGroup}"`);
  if (typeof item.author !== 'string') errors.push(`Interview ${tag}: invalid author`);
  if (item.likes !== null && (!Number.isInteger(item.likes) || item.likes < 0)) {
    errors.push(`Interview ${tag}: invalid likes ${JSON.stringify(item.likes)}`);
  }
  if (typeof item.url !== 'string') errors.push(`Interview ${tag}: invalid url`);
  if (typeof item.takeaways !== 'string') errors.push(`Interview ${tag}: invalid takeaways`);
  if (!Array.isArray(item.rawQuestions) || item.rawQuestions.length === 0) {
    errors.push(`Interview ${tag}: rawQuestions must be a non-empty array`);
  }
}

if (interviews.length !== 61) {
  errors.push(`Expected 61 interviews, got ${interviews.length}`);
}
if (interviewCountBySource.xhs !== 23) {
  errors.push(`Expected 23 xhs interviews, got ${interviewCountBySource.xhs}`);
}
if (interviewCountBySource.hikarilan !== 38) {
  errors.push(`Expected 38 hikarilan interviews, got ${interviewCountBySource.hikarilan}`);
}

function validateAnswer(tag, answer) {
  const issues = [];
  if (!answer || typeof answer !== 'object' || Array.isArray(answer)) {
    issues.push(`${tag}: missing or non-object answer`);
    return issues;
  }
  if (typeof answer.directAnswer !== 'string' || answer.directAnswer.trim().length < 30) {
    issues.push(`${tag}: answer.directAnswer must be a string with trimmed length >= 30`);
  }
  if (!Array.isArray(answer.steps) || answer.steps.length < 2) {
    issues.push(`${tag}: answer.steps must be an array with >= 2 items`);
  } else {
    answer.steps.forEach((step, idx) => {
      if (typeof step !== 'string' || step.trim().length < 8) {
        issues.push(`${tag}: answer.steps[${idx}] must be a string with trimmed length >= 8`);
      }
    });
  }
  if (answer.example !== undefined && typeof answer.example !== 'string') {
    issues.push(`${tag}: answer.example must be a string when present`);
  }
  return issues;
}

const seenIds = new Set();
const countByTopic = Object.fromEntries(TOPICS.map(t => [t.id, 0]));
const coveredPostIds = new Set();
let cardsWithValidAnswer = 0;
let cardsMissingAnswer = 0;
let cardsWithResources = 0;
let emDashViolations = 0;

for (const q of questions) {
  const tag = q && q.id ? q.id : '(missing id)';
  if (!q || typeof q !== 'object') {
    errors.push('Non-object question item');
    continue;
  }
  if (!q.id || typeof q.id !== 'string') errors.push(`Invalid id: ${tag}`);
  if (seenIds.has(q.id)) errors.push(`Duplicate id: ${q.id}`);
  seenIds.add(q.id);

  if (!topicIds.has(q.topicId)) errors.push(`${tag}: invalid topicId "${q.topicId}"`);
  else countByTopic[q.topicId]++;

  if (!q.subtopic || typeof q.subtopic !== 'string') errors.push(`${tag}: missing subtopic`);
  if (!q.question || typeof q.question !== 'string' || q.question.trim().length < 4) {
    errors.push(`${tag}: invalid question`);
  }
  if (!validDiffs.has(q.difficulty)) errors.push(`${tag}: invalid difficulty "${q.difficulty}"`);
  if (!Array.isArray(q.tracks) || q.tracks.length === 0 || q.tracks.some(t => !validTracks.has(t))) {
    errors.push(`${tag}: invalid tracks ${JSON.stringify(q.tracks)}`);
  }
  if (
    !Array.isArray(q.postIds) ||
    q.postIds.length === 0 ||
    q.postIds.some(p => typeof p !== 'string' || !interviewById.has(p))
  ) {
    errors.push(`${tag}: invalid postIds ${JSON.stringify(q.postIds)}`);
  } else {
    q.postIds.forEach(p => coveredPostIds.add(p));
  }

  if (q.answer === undefined) {
    cardsMissingAnswer++;
    if (!allowPartial) {
      errors.push(`${tag}: missing answer`);
    }
  } else {
    const answerIssues = validateAnswer(tag, q.answer);
    if (answerIssues.length === 0) {
      cardsWithValidAnswer++;
    } else {
      errors.push(...answerIssues);
    }
  }

  const kp = q.knowledgePoints;
  if (!kp || typeof kp !== 'object' || Array.isArray(kp)) {
    errors.push(`${tag}: missing knowledgePoints`);
  } else {
    if (typeof kp.summary !== 'string' || kp.summary.trim().length < 8) {
      errors.push(`${tag}: knowledgePoints.summary missing or too short (< 8 chars)`);
    }
    if (!Array.isArray(kp.keyPoints) || kp.keyPoints.length < 2 || kp.keyPoints.some(x => typeof x !== 'string' || !x.trim())) {
      errors.push(`${tag}: knowledgePoints.keyPoints must be an array of >= 2 non-empty strings`);
    }
    if (!Array.isArray(kp.followUps) || kp.followUps.length < 1 || kp.followUps.some(x => typeof x !== 'string' || !x.trim())) {
      const msg = `${tag}: knowledgePoints.followUps must be an array of >= 1 non-empty string`;
      if (allowPartial && Array.isArray(kp.followUps)) warnings.push(msg);
      else errors.push(msg);
    }
    if (!Array.isArray(kp.pitfalls) || kp.pitfalls.length < 1 || kp.pitfalls.some(x => typeof x !== 'string' || !x.trim())) {
      const msg = `${tag}: knowledgePoints.pitfalls must be an array of >= 1 non-empty string`;
      if (allowPartial && Array.isArray(kp.pitfalls)) warnings.push(msg);
      else errors.push(msg);
    }
    if (typeof kp.codeOrDiagram !== 'string') {
      errors.push(`${tag}: knowledgePoints.codeOrDiagram must be a string`);
    }
  }

  const resolvedResources = resourceApi.resolveQuestionResources(q);
  if (resolvedResources.length >= 3) {
    cardsWithResources++;
  } else {
    errors.push(`${tag}: resolved only ${resolvedResources.length} learning resources (expected >= 3)`);
  }

  const proseFields = [
    q.question,
    q.answer?.directAnswer,
    ...(q.answer?.steps || []),
    q.answer?.example,
    kp?.summary,
    ...(kp?.keyPoints || []),
    ...(kp?.followUps || []),
    ...(kp?.pitfalls || [])
  ].filter(Boolean);
  if (proseFields.some(s => /[—―]/.test(s))) {
    emDashViolations++;
    const msg = `${tag}: prose contains em-dash`;
    if (allowPartial) warnings.push(msg);
    else errors.push(msg);
  }
}

for (const t of TOPICS) {
  if (countByTopic[t.id] === 0) {
    const msg = `Topic "${t.id}" has 0 questions`;
    if (allowPartial) warnings.push(msg);
    else errors.push(msg);
  }
}

const uncoveredXhs = [];
const uncoveredHl = [];
let coveredXhs = 0;
let coveredHl = 0;

for (const iv of interviews) {
  const covered = coveredPostIds.has(iv.id);
  if (iv.source === 'xhs') {
    if (covered) coveredXhs++;
    else uncoveredXhs.push(iv.id);
  } else if (iv.source === 'hikarilan') {
    if (covered) coveredHl++;
    else uncoveredHl.push(iv.id);
  }
}

if (uncoveredXhs.length > 0 || uncoveredHl.length > 0) {
  const uncoveredAll = [...uncoveredXhs, ...uncoveredHl];
  const msg = `Uncovered interviews (${uncoveredAll.length}): ${uncoveredAll.join(', ')}`;
  if (allowPartial) warnings.push(msg);
  else errors.push(msg);
}

console.log(`Mode: ${allowPartial ? 'PARTIAL (--allow-partial)' : 'STRICT'}`);
console.log(`Total interviews: ${interviews.length} (xhs: ${interviewCountBySource.xhs}, hikarilan: ${interviewCountBySource.hikarilan})`);
console.log(`Loaded topic files: ${loadedTopicFiles}/${schema.TOPIC_FILES.length}` + (missingTopicFiles.length ? ` (missing: ${missingTopicFiles.join(', ')})` : ''));
console.log(`Curated learning resources: ${totalResources} across ${TOPICS.length} topics`);
console.log(`Total knowledge cards: ${questions.length}`);
console.log(`Cards with full valid answer: ${cardsWithValidAnswer}/${questions.length}` + (cardsMissingAnswer ? ` (${cardsMissingAnswer} missing answer)` : ''));
console.log(`Cards with >= 3 learning resources: ${cardsWithResources}/${questions.length}`);
const overlayIds = (sandbox.STUDY_TEACH_OVERLAY_IDS && typeof sandbox.STUDY_TEACH_OVERLAY_IDS.has === "function") ? sandbox.STUDY_TEACH_OVERLAY_IDS : new Set();
if (!allowPartial && overlayIds.size !== questions.length) {
  const missing = questions.filter(q => !overlayIds.has(q.id)).map(q => q.id);
  errors.push(`Missing pstack teach overlays (${missing.length}): ${missing.slice(0, 15).join(', ')}`);
}
console.log(`Cards with pstack teach overlay: ${overlayIds.size}/${questions.length}`);
console.log(`Cards with banned em-dashes: ${emDashViolations}`);
console.log('Cards per topic:');
for (const t of TOPICS) {
  console.log(`  - ${t.id.padEnd(20)} ${String(countByTopic[t.id]).padStart(3)} (${t.name})`);
}
console.log(
  `Covered interviews: ${coveredPostIds.size}/${interviews.length} ` +
  `(hikarilan: ${coveredHl}/${interviewCountBySource.hikarilan}, xhs: ${coveredXhs}/${interviewCountBySource.xhs})`
);
if (uncoveredHl.length) console.log(`  Uncovered hikarilan: ${uncoveredHl.join(', ')}`);
if (uncoveredXhs.length) console.log(`  Uncovered xhs: ${uncoveredXhs.join(', ')}`);

if (warnings.length > 0) {
  console.log(`\nWARNINGS (${warnings.length}):`);
  for (const w of warnings.slice(0, 20)) console.log(`  - ${w}`);
  if (warnings.length > 20) console.log(`  ... and ${warnings.length - 20} more warnings`);
}

if (errors.length > 0) {
  console.error(`\nVALIDATION FAILED (${errors.length} issues):\n` + errors.join('\n'));
  process.exit(1);
}

console.log(`\nVALIDATION PASSED (${allowPartial ? 'partial mode' : 'strict mode'}): 0 errors.`);
