import fs from 'node:fs';
import path from 'node:path';

const scratchDir = 'C:/Users/zzp/.gemini/antigravity/brain/30970dba-c9db-45f7-a792-603b4329c09c/scratch/xhs_extracted';
const outDir = 'd:/TalkToLearn/xhs-interviews';
fs.mkdirSync(outDir, { recursive: true });

const allNotes = [];
for (let b = 1; b <= 5; b++) {
  const file = path.join(scratchDir, `batch_${b}.json`);
  const arr = JSON.parse(fs.readFileSync(file, 'utf8'));
  allNotes.push(...arr);
}
allNotes.sort((a, b) => a.seq - b.seq);

if (allNotes.length !== 24) {
  throw new Error(`Expected 24 notes, got ${allNotes.length}`);
}

// Save merged structured JSON for downstream use (e.g., Study UI integration)
fs.writeFileSync(path.join(outDir, 'xhs-all-extracted.json'), JSON.stringify(allNotes, null, 2), 'utf8');

const authenticNotes = allNotes.filter(n => n.isAuthenticInterview !== false);
const flaggedNotes = allNotes.filter(n => n.isAuthenticInterview === false);

// Helper for source badge
function srcBadge(src) {
  if (src === 'image') return '[图]';
  if (src === 'text') return '[文]';
  return '[图文]';
}

// 1. Generate xhs-interviews-raw.md (complete per-note archive)
const rawLines = [];
rawLines.push('# 小红书大厂 & AI 初创面经 / 凉经全集（opencli 抓取 + 图片视觉转录）');
rawLines.push('');
rawLines.push(`> 抓取范围：Agent 开发、Agent Infra / AI Infra、大厂后端 / AI 后端、AI 初创独角兽（含面经与凉经）`);
rawLines.push(`> 统计：共抓取 24 篇图文笔记、读取全部 ${allNotes.reduce((s, n) => s + n.imageCount, 0)} 张图片；其中 **${authenticNotes.length} 篇**为真实面经/凉经（另 ${flaggedNotes.length} 篇经核验为疑似模板拼接帖，已单列于文末附录注明）。`);
rawLines.push('');
rawLines.push('## 总览索引');
rawLines.push('');
rawLines.push('| # | 方向 | 公司 / 部门 | 岗位与轮次 | 结果 | 点赞 | 图片数 | 提取题数 | 真实性 | 原文 |');
rawLines.push('| :-: | :-: | --- | --- | :-: | :-: | :-: | :-: | :-: | :-: |');

for (const n of allNotes) {
  const authLabel = n.isAuthenticInterview === false ? '疑似模板' : (n.seq === 2 ? '同源复盘(#1)' : '真实');
  rawLines.push(`| ${n.seq} | ${n.category} | ${n.company} | ${n.role} | ${n.outcome} | ${n.likes} | ${n.imageCount} | ${n.questions.length} | ${authLabel} | [链接](${n.url}) |`);
}

rawLines.push('');
rawLines.push('---');
rawLines.push('');
rawLines.push('## 真实面经 / 凉经逐篇详情（共 ' + authenticNotes.length + ' 篇）');
rawLines.push('');

for (const n of authenticNotes) {
  rawLines.push(`### [#${n.seq}] ${n.company} · ${n.role}（${n.outcome}）`);
  rawLines.push('');
  rawLines.push(`- 标题：${n.title}`);
  rawLines.push(`- 分类：${n.category} | 作者：${n.author} | 发布时间：${n.published_at || '未知'} | 点赞：${n.likes} | 图片：${n.imageCount} 张`);
  rawLines.push(`- 原文链接：${n.url}`);
  if (n.seq === 2) {
    rawLines.push(`- 说明：经核验与 [#1] 为同一场 2026-09-17 字节跳动 Agent Infra 面试，但本帖第 8~14 张图片补充了完整答题思路与框架。`);
  }
  rawLines.push('');
  if (n.questions.length > 0) {
    rawLines.push(`#### 提取面试题（共 ${n.questions.length} 条）`);
    rawLines.push('');
    n.questions.forEach((q, idx) => {
      const roundPart = q.round && q.round !== '通用' ? `【${q.round}】` : '';
      rawLines.push(`${idx + 1}. ${srcBadge(q.source)} ${roundPart}**[${q.topic}]** ${q.question}`);
      if (q.candidateNotes && q.candidateNotes.trim()) {
        rawLines.push(`   - 原帖笔记/踩坑：${q.candidateNotes.trim()}`);
      }
    });
    rawLines.push('');
  }
  if (n.takeaways && n.takeaways.trim()) {
    rawLines.push('#### 凉经复盘 / 面试官反馈');
    rawLines.push('');
    rawLines.push(`> ${n.takeaways.trim().replace(/\n+/g, '\n> ')}`);
    rawLines.push('');
  }
  rawLines.push('---');
  rawLines.push('');
}

if (flaggedNotes.length > 0) {
  rawLines.push('## 附录：经视觉核验标记为疑似拼接/模板帖（不计入真实统计）');
  rawLines.push('');
  for (const n of flaggedNotes) {
    rawLines.push(`### [#${n.seq}] ${n.title}`);
    rawLines.push('');
    rawLines.push(`- 作者：${n.author} | 点赞：${n.likes} | 图片：${n.imageCount} 张 | 原文：${n.url}`);
    rawLines.push(`- 核验说明：${n.takeaways}`);
    rawLines.push('');
  }
}

fs.writeFileSync(path.join(outDir, 'xhs-interviews-raw.md'), rawLines.join('\n'), 'utf8');

// 2. Generate xhs-questions-organized.md (categorized study bank from authentic notes; skip duplicate questions from seq 2 if seq 1 already has them, keeping seq 2's reference answers clearly noted)
const topicOrder = [
  {
    key: 'Agent 架构',
    title: '一、Agent 核心架构、Loop、Harness、Memory 与工具协议（MCP / Skills）',
    desc: '涵盖 Agent Loop、Harness vs Orchestrator、KV Cache 前缀命中、上下文压缩、长短期记忆分层与一致性、MCP vs Function Calling vs Skills、CLI / Coding Agent 与自我进化。'
  },
  {
    key: 'Agent Infra',
    title: '二、Agent Infra、沙箱、安全与大模型推理基础设施',
    desc: '涵盖 OpenHands / E2B Sandbox 池化与毫秒级冷启动、Checkpoint 与故障恢复、工具权限隔离、Trace 可观测性、K8s 与 GPU 稳定性，以及 LLM 分布式推理并行（Ring Attention / PP / PCP / DCP / MTP / KV Cache）。'
  },
  {
    key: 'LLM/RAG/评测',
    title: '三、RAG 检索、向量索引、幻觉治理与 Agent 评测（Benchmark / Eval）',
    desc: '涵盖 BM25+向量混合检索、RRF、HNSW、Redis 与向量库一致性、幻觉治理、SWE-bench 指标、从零设计 Bug-Fix Benchmark、评测抽样与防作弊。'
  },
  {
    key: '后端/中间件',
    title: '四、后端核心、数据库、缓存与语言底层（大厂高频挂点）',
    desc: '涵盖 MySQL 事务隔离/MVCC/索引失效/undo & redo log、Redis 热点/一致性/分布式锁、秒杀防超卖与双库存漏洞、Go GMP / Java JVM Spring / Python VM 与 GIL。'
  },
  {
    key: 'OS/网络',
    title: '五、操作系统、计算机网络与底层基础',
    desc: '涵盖堆栈内存、TCP/UDP、滑动窗口、浏览器输入回车全流程、容器与系统底层基础。'
  },
  {
    key: '系统设计',
    title: '六、系统设计与业务场景实战题',
    desc: '涵盖差旅订票 Agent、点外卖 Agent、AIOps 架构、音乐 Feed 关联笔记、64GB 海量日志 Top 100、数据防丢可观测架构等。'
  },
  {
    key: '算法手撕',
    title: '七、2026 大厂与 AI 初创高频手撕算法题',
    desc: '汇总真实面试中现场手撕或在线文档编写的全部算法与数据结构题。'
  },
  {
    key: '项目深挖',
    title: '八、项目与实习深挖高频追问',
    desc: '涵盖简历项目架构权衡、高并发/稳定性改造、开源/实习产出拷打。'
  },
  {
    key: 'HR/复盘',
    title: '九、AI 使用习惯、反问与 HRG / 综合素质题',
    desc: '涵盖日常如何使用 AI 工具、岗位认知、反问问题与 HRG 追问。'
  }
];

const orgLines = [];
orgLines.push('# 小红书 2026 大厂 & AI 初创面经问题分类整理（Agent / Agent Infra / 后端）');
orgLines.push('');
orgLines.push('> 数据来源：通过 `opencli` 抓取小红书 24 篇高赞图文面经/凉经，视觉转录全部 94 张图片后剔除 1 篇疑似拼接模板帖，基于 **23 篇真实面经/凉经**（含 10+ 篇凉经）整理而成。');
orgLines.push('> 完整逐篇原文与图片转录见：[xhs-interviews-raw.md](./xhs-interviews-raw.md)');
orgLines.push('');

// Count authentic questions by topic (note: exclude seq 2 from raw duplicate count in topic buckets, or include with explicit note? Let's include seq 2's enriched answers only where unique or label clearly as [字节 Agent Infra #2 含参考答案] so no answer framework is lost!)
const buckets = new Map(topicOrder.map(t => [t.key, []]));
const otherBucket = [];

let totalAuthQuestions = 0;
let imageOnlyCount = 0;

for (const n of authenticNotes) {
  for (const q of n.questions) {
    totalAuthQuestions++;
    if (q.source === 'image') imageOnlyCount++;
    const entry = {
      seq: n.seq,
      company: n.company,
      role: n.role,
      outcome: n.outcome,
      category: n.category,
      round: q.round,
      source: q.source,
      question: q.question,
      candidateNotes: q.candidateNotes || ''
    };
    if (buckets.has(q.topic)) {
      buckets.get(q.topic).push(entry);
    } else {
      otherBucket.push({ ...entry, topic: q.topic });
    }
  }
}

const companyCounts = new Map();
for (const n of authenticNotes) {
  let group = n.company;
  if (/字节/.test(group)) group = '字节跳动';
  else if (/阿里/.test(group)) group = '阿里巴巴 / 阿里云';
  else if (/腾讯/.test(group)) group = '腾讯 / WXG';
  else if (/小红书/.test(group)) group = '小红书';
  else if (/美团/.test(group)) group = '美团';
  else if (/MiniMax/i.test(group)) group = 'MiniMax';
  else if (/月之暗面|Kimi/i.test(group)) group = '月之暗面 (Kimi)';
  else if (/智谱/.test(group)) group = '智谱 AI';
  else group = 'AI 初创公司';
  companyCounts.set(group, (companyCounts.get(group) || 0) + 1);
}
const companySummary = Array.from(companyCounts.entries())
  .sort((a, b) => b[1] - a[1])
  .map(([k, v]) => `${k}（${v} 篇）`)
  .join('、');

orgLines.push('## 核心统计与分布');
orgLines.push('');
orgLines.push(`- **有效真实面经 / 凉经**：${authenticNotes.length} 篇（其中明确凉经 **${authenticNotes.filter(n => n.outcome === '凉经').length} 篇**，含 [#2] 为 [#1] 同场面试的参考答案整理版）`);
orgLines.push(`- **覆盖公司**：${companySummary}`);
orgLines.push(`- **提取真实面试问题总数**：${totalAuthQuestions} 条（其中 **${imageOnlyCount} 条（${Math.round(imageOnlyCount * 100 / totalAuthQuestions)}%）仅存在于图片截图中**，正文未写）`);
orgLines.push('');
orgLines.push('| 专题分类 | 问题数量 |');
orgLines.push('| --- | :-: |');
for (const t of topicOrder) {
  orgLines.push(`| ${t.title.replace(/^[一二三四五六七八九]、/, '')} | ${buckets.get(t.key).length} |`);
}
if (otherBucket.length) {
  orgLines.push(`| 其他 | ${otherBucket.length} |`);
}
orgLines.push('');

// Section 0: High-frequency 2026 trends & rejection pitfalls
const rejectNotes = authenticNotes.filter(n => n.outcome === '凉经' && n.takeaways && n.takeaways.trim());
orgLines.push(`## 2026 大厂 & AI 初创凉经复盘（共 ${rejectNotes.length} 篇明确凉经的核心挂因）`);
orgLines.push('');
for (const n of rejectNotes) {
  orgLines.push(`- **[#${n.seq} ${n.company} · ${n.role}]**：${n.takeaways.trim().replace(/\n+/g, ' ')}`);
}
orgLines.push('');
orgLines.push('---');
orgLines.push('');

for (const t of topicOrder) {
  const list = buckets.get(t.key);
  orgLines.push(`## ${t.title}（${list.length} 题）`);
  orgLines.push('');
  orgLines.push(`> ${t.desc}`);
  orgLines.push('');
  list.forEach((item, idx) => {
    const tag = `[#${item.seq} ${item.company} · ${item.outcome === '凉经' ? '凉经' : item.category}${item.round && item.round !== '通用' ? ' · ' + item.round : ''}]`;
    orgLines.push(`${idx + 1}. ${srcBadge(item.source)} **${tag}** ${item.question}`);
    if (item.candidateNotes && item.candidateNotes.trim()) {
      orgLines.push(`   - 笔记/参考：${item.candidateNotes.trim()}`);
    }
  });
  orgLines.push('');
}

if (otherBucket.length) {
  orgLines.push(`## 其他问题（${otherBucket.length} 题）`);
  orgLines.push('');
  otherBucket.forEach((item, idx) => {
    orgLines.push(`${idx + 1}. ${srcBadge(item.source)} **[#${item.seq} ${item.company} · ${item.topic}]** ${item.question}`);
  });
  orgLines.push('');
}

fs.writeFileSync(path.join(outDir, 'xhs-questions-organized.md'), orgLines.join('\n'), 'utf8');

console.log(`Compiled successfully!`);
console.log(`  Total notes: ${allNotes.length} (authentic=${authenticNotes.length}, flagged=${flaggedNotes.length})`);
console.log(`  Authentic questions: ${totalAuthQuestions} (image-only=${imageOnlyCount}, ${Math.round(imageOnlyCount * 100 / totalAuthQuestions)}%)`);
for (const t of topicOrder) {
  console.log(`    ${t.key.padEnd(14)}: ${buckets.get(t.key).length}`);
}
