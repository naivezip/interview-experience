import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '../..');

const hlOrgPath = path.join(repoRoot, 'hikarilan-interviews', 'interview-questions-organized.md');
const hlRawPath = path.join(repoRoot, 'hikarilan-interviews', 'raw-all-38.md');
const xhsPath = path.join(repoRoot, 'xhs-interviews', 'xhs-all-extracted.json');
const outPath = path.join(repoRoot, 'study-ui', 'data', 'interviews.js');

const COMPANY_PREFIX_RULES = [
  { prefix: '字节跳动', canonical: '字节跳动' },
  { prefix: '阿里', canonical: '阿里巴巴' },
  { prefix: '腾讯', canonical: '腾讯' },
  { prefix: '小红书', canonical: '小红书' },
  { prefix: 'MiniMax', canonical: 'MiniMax' },
  { prefix: '美团', canonical: '美团' },
  { prefix: '灵犀互娱', canonical: '灵犀互娱' }
];

const HIKARILAN_TRACK_LABELS = {
  backend: '后端 / 游戏服务端',
  qa: '测试开发 / 测试',
  frontend: '前端 / 全栈'
};

const SOURCE_BADGES = {
  image: '[图]',
  both: '[图文]',
  text: '[文]'
};

function normalizeCompany(rawCompany) {
  const cleaned = String(rawCompany || '').trim();
  for (const rule of COMPANY_PREFIX_RULES) {
    if (cleaned.startsWith(rule.prefix)) return rule.canonical;
  }
  return cleaned;
}

function parseLikes(rawLikes) {
  if (rawLikes === null || rawLikes === undefined || rawLikes === '') return null;
  if (typeof rawLikes === 'number' && Number.isFinite(rawLikes)) return Math.round(rawLikes);
  const str = String(rawLikes).trim();
  if (!str) return null;
  const wanMatch = str.match(/^(\d+(?:\.\d+)?)万$/);
  if (wanMatch) return Math.round(Number(wanMatch[1]) * 10000);
  const num = Number(str.replace(/,/g, ''));
  return Number.isFinite(num) ? Math.round(num) : null;
}

function inferXhsTrack(category) {
  if (category === 'Agent Infra' || category === 'Agent 开发' || category === 'AI 初创/独角兽') {
    return 'agent';
  }
  if (category === '后端开发') return 'backend';
  return /agent|ai/i.test(category) ? 'agent' : 'backend';
}

function inferXhsOutcomeGroup(outcome) {
  const text = String(outcome || '');
  if (/凉经|挂/.test(text)) return 'reject';
  if (/通过|Offer|意向|OC/i.test(text)) return 'pass';
  return 'other';
}

function formatXhsQuestion(q) {
  const sourceBadge = SOURCE_BADGES[q.source] || '';
  const roundBadge = q.round && q.round !== '通用' ? `【${q.round.trim()}】` : '';
  const body = String(q.question || '').trim();
  const notes = String(q.candidateNotes || '').trim();
  const notesSuffix = notes ? `（原帖笔记：${notes}）` : '';
  return `${sourceBadge}${roundBadge}${body}${notesSuffix}`;
}

function loadXhsInterviews() {
  const rawEntries = JSON.parse(fs.readFileSync(xhsPath, 'utf8'));
  const authentic = rawEntries
    .filter(n => n.isAuthenticInterview !== false)
    .sort((a, b) => a.seq - b.seq);

  return authentic.map(n => {
    const companyDetail = String(n.company || '').trim();
    const category = String(n.category || '').trim();
    const result = String(n.outcome || '未知').trim();
    const rawQuestions = (n.questions || [])
      .map(formatXhsQuestion)
      .filter(Boolean);

    if (rawQuestions.length === 0) {
      throw new Error(`Missing questions for XHS #${n.seq}`);
    }

    return {
      id: `xhs-${n.seq}`,
      displayId: `XHS #${n.seq}`,
      source: 'xhs',
      title: String(n.title || '').trim(),
      date: String(n.published_at || '').trim(),
      company: normalizeCompany(companyDetail),
      companyDetail,
      role: String(n.role || '').trim(),
      category,
      track: inferXhsTrack(category),
      duration: '未注明',
      result,
      outcomeGroup: inferXhsOutcomeGroup(result),
      author: String(n.author || '').trim(),
      likes: parseLikes(n.likes),
      url: String(n.url || '').trim(),
      takeaways: String(n.takeaways || '').trim(),
      rawQuestions
    };
  });
}

function parseHikariLanTitles(rawText) {
  const titles = new Map();
  for (const line of rawText.split(/\r?\n/)) {
    const m = line.match(/^## (\d+)\.\s+(.+)$/);
    if (m) titles.set(Number(m[1]), m[2].trim());
  }
  return titles;
}

function inferHikariLanTrack(role) {
  if (/测开|测试/.test(role)) return 'qa';
  if (/前端|全栈/.test(role)) return 'frontend';
  return 'backend';
}

function inferHikariLanOutcomeGroup(result) {
  if (/意向|Offer|OC|通过|约二面|约三面|进 HR/.test(result) && !/挂|未去/.test(result)) return 'pass';
  if (/挂|结束|转岗/.test(result)) return 'reject';
  return 'other';
}

function loadHikariLanInterviews() {
  const orgText = fs.readFileSync(hlOrgPath, 'utf8');
  const rawText = fs.readFileSync(hlRawPath, 'utf8');
  const titlesById = parseHikariLanTitles(rawText);

  const tableRows = new Map();
  for (const line of orgText.split(/\r?\n/)) {
    const m = line.match(/^\|\s*(\d+)\s*\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*([^|]+)\|\s*\[链接\]\(([^)]+)\)\s*\|/);
    if (!m) continue;
    const id = Number(m[1]);
    tableRows.set(id, {
      id,
      date: m[2].trim(),
      company: m[3].trim(),
      role: m[4].trim(),
      duration: m[5].trim(),
      result: m[6].trim(),
      url: m[7].trim()
    });
  }

  const section3 = orgText.split('## 三、按公司与场次完整问题清单')[1] || '';
  const blocks = section3.split(/\r?\n(?=#### \[#\d+\])/);
  const questionsByPost = new Map();

  for (const blk of blocks) {
    const head = blk.match(/^#### \[#(\d+)\]\s*(.+)/);
    if (!head) continue;
    const id = Number(head[1]);
    const lines = blk.split(/\r?\n/).slice(1);
    const items = [];
    let currentPrefix = '';
    for (const l of lines) {
      const trimmed = l.trim();
      if (!trimmed) continue;
      if (trimmed.startsWith('### ')) break;
      const subHead = trimmed.match(/^-\s*\*\*([^*]+)\*\*[：:]\s*(.*)$/);
      if (subHead) {
        if (subHead[2]) {
          items.push(`${subHead[1]}：${subHead[2]}`);
          currentPrefix = '';
        } else {
          currentPrefix = `${subHead[1]} · `;
        }
        continue;
      }
      const numbered = trimmed.match(/^\d+\.\s+(.+)$/);
      if (numbered) {
        items.push(currentPrefix + numbered[1].replace(/\*\*/g, ''));
        continue;
      }
      const bullet = trimmed.match(/^-\s+(.+)$/);
      if (bullet && items.length > 0) {
        items[items.length - 1] += '；' + bullet[1].replace(/\*\*/g, '');
      }
    }
    questionsByPost.set(id, items);
  }

  const interviews = [];
  for (let id = 1; id <= 38; id++) {
    const row = tableRows.get(id);
    if (!row) throw new Error(`Missing table row for HL #${id}`);
    const rawQuestions = questionsByPost.get(id) || [];
    if (rawQuestions.length === 0) throw new Error(`Missing questions for HL #${id}`);
    const track = inferHikariLanTrack(row.role);
    const duration = !row.duration || row.duration === '—' ? '未注明' : row.duration;

    interviews.push({
      id: `hl-${id}`,
      displayId: `HL #${id}`,
      source: 'hikarilan',
      title: titlesById.get(id) || `${row.company} ${row.role}`,
      date: row.date,
      company: normalizeCompany(row.company),
      companyDetail: row.company,
      role: row.role,
      category: HIKARILAN_TRACK_LABELS[track],
      track,
      duration,
      result: row.result,
      outcomeGroup: inferHikariLanOutcomeGroup(row.result),
      author: 'HikariLan',
      likes: null,
      url: row.url,
      takeaways: '',
      rawQuestions
    });
  }

  return interviews;
}

const xhsInterviews = loadXhsInterviews();
const hlInterviews = loadHikariLanInterviews();
const interviews = [...xhsInterviews, ...hlInterviews];

const output = `(function (global) {
  global.STUDY_INTERVIEWS = ${JSON.stringify(interviews, null, 2)};
})(typeof window !== "undefined" ? window : globalThis);
`;

fs.mkdirSync(path.dirname(outPath), { recursive: true });
fs.writeFileSync(outPath, output, 'utf8');

const totalRawQuestions = interviews.reduce((s, x) => s + x.rawQuestions.length, 0);
console.log(
  `Generated ${interviews.length} interviews (${xhsInterviews.length} xhs + ${hlInterviews.length} hikarilan) with ${totalRawQuestions} raw question entries.`
);
