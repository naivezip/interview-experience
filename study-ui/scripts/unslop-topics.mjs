import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const topicsDir = path.resolve(scriptDir, '..', 'data', 'topics');
const checkOnly = process.argv.includes('--check');

const files = fs.readdirSync(topicsDir).filter((f) => f.endsWith('.js')).sort();

let totalReplacements = 0;
const touched = [];

for (const file of files) {
  const full = path.join(topicsDir, file);
  const orig = fs.readFileSync(full, 'utf8');
  let count = 0;

  const updated = orig.replace(/\s*——\s*|\s*—\s*/g, (match, offset, str) => {
    count += 1;
    const before = str.slice(Math.max(0, offset - 20), offset);
    const after = str.slice(offset + match.length, offset + match.length + 10);
    const lastPunct = Math.max(
      before.lastIndexOf('。'),
      before.lastIndexOf('；'),
      before.lastIndexOf('，'),
      before.lastIndexOf('：'),
      before.lastIndexOf('"'),
      before.lastIndexOf('`')
    );
    const clause = before.slice(lastPunct + 1);
    if (before.endsWith('：') || before.endsWith('，') || before.endsWith('；')) {
      return '';
    }
    if (clause.includes('：') || before.lastIndexOf('（') > before.lastIndexOf('）')) {
      return '，';
    }
    if (/^[0-9A-Za-z\u4e00-\u9fa5「“]/.test(after)) {
      return '：';
    }
    return '，';
  });

  if (count > 0) {
    totalReplacements += count;
    touched.push(`${file} (${count})`);
    if (!checkOnly) {
      fs.writeFileSync(full, updated, 'utf8');
    }
  }
}

if (checkOnly) {
  console.log(`Check mode: ${totalReplacements} em-dash occurrences across ${touched.length} files.`);
  if (totalReplacements > 0) process.exit(1);
} else {
  console.log(`Normalized ${totalReplacements} em-dash occurrences across ${touched.length} files.`);
  for (const item of touched) console.log(`  - ${item}`);
}
