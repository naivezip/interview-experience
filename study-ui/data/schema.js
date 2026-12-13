(function (global) {
  const SOURCES = {
    all: { id: "all", label: "全部来源" },
    xhs: { id: "xhs", label: "小红书 2026 AI & 大厂" },
    hikarilan: { id: "hikarilan", label: "HikariLan 校招/实习" }
  };

  const TOPICS = [
    {
      id: "agent-arch",
      name: "Agent 架构、Memory 与工具协议",
      shortName: "Agent 架构",
      description: "Agent Loop、Harness、上下文压缩、记忆分层与冲突治理、MCP / Function Calling / Skills、Coding Agent 与 Multi-Agent",
      color: "#0f766e"
    },
    {
      id: "agent-infra",
      name: "Agent Infra、沙箱与推理基础设施",
      shortName: "Agent Infra",
      description: "Sandbox 隔离与毫秒级池化、Checkpoint 容灾、Prefix Cache、LLM 分布式并行推理 (PP/PCP/DCP/Ring Attention)、GPU 与可观测性",
      color: "#1d4ed8"
    },
    {
      id: "rag-eval",
      name: "RAG 检索、幻觉治理与 Agent 评测",
      shortName: "RAG/评测",
      description: "文档分块与 PDF 解析、BM25+向量混合检索与加权 RRF、HNSW、幻觉治理、SWE-bench / LongMemo 指标与评测集设计",
      color: "#9333ea"
    },
    {
      id: "algorithms",
      name: "算法与数据结构",
      shortName: "算法",
      description: "手撕代码题、高频数据结构、排序复杂度、随机抽样、大数据与智力概率题",
      color: "#2563eb"
    },
    {
      id: "network",
      name: "计算机网络与安全",
      shortName: "计网",
      description: "网络分层、TCP 抓包级细节、HTTP/HTTPS/RPC、路由协议、网络安全与排障",
      color: "#0891b2"
    },
    {
      id: "database",
      name: "数据库与 SQL",
      shortName: "数据库",
      description: "MySQL/PostgreSQL 存储引擎、B+ 树索引优化、执行计划、事务隔离级别与 SQL 实战",
      color: "#059669"
    },
    {
      id: "redis-mq",
      name: "Redis 与消息队列",
      shortName: "缓存/MQ",
      description: "Redis 数据结构、持久化、缓存三大问题、布隆过滤器、分布式锁与 Kafka 保序",
      color: "#dc2626"
    },
    {
      id: "java",
      name: "Java 基础、并发与 JVM",
      shortName: "Java",
      description: "集合框架、多线程与锁优化、JVM 内存与 GC（G1/STW）、JIT/JNI、Spring 生态",
      color: "#d97706"
    },
    {
      id: "languages-frontend",
      name: "Go / Python / 前端与多语言",
      shortName: "多语言/前端",
      description: "Go GMP/GC/协程、Python GIL/爬虫、JS 原型链/CSR/SSR/Vue 与多语言对比",
      color: "#7c3aed"
    },
    {
      id: "os-linux",
      name: "操作系统、Linux、Git 与云原生",
      shortName: "OS/Linux",
      description: "进程线程协程、IPC、页表与换页、IO 多路复用、Linux 实战命令、Git 与 Docker/K8s",
      color: "#475569"
    },
    {
      id: "qa-testing",
      name: "测试开发与质量保障",
      shortName: "测开/QA",
      description: "测试方法论、自动化框架、JMeter 性能压测、线上监控与经典测试用例设计",
      color: "#db2777"
    },
    {
      id: "system-design",
      name: "系统设计与业务场景实战",
      shortName: "系统设计",
      description: "秒杀防超卖、千万级 Feed、64GB Top100、差旅/外卖 Agent、AIOps、高并发多租户与游戏服务端架构",
      color: "#4f46e5"
    },
    {
      id: "behavioral",
      name: "项目深挖、AI 习惯与 HR 行为面",
      shortName: "项目/HR",
      description: "项目架构权衡、AI-Native 编程习惯、OPC/FDE 认知、开源二开与个人贡献界定、高频反问与 HR 面",
      color: "#65a30d"
    }
  ];

  const MASTERY_STATES = {
    unseen: { id: "unseen", label: "未学习", order: 0 },
    review: { id: "review", label: "待复习", order: 1 },
    learning: { id: "learning", label: "学习中", order: 2 },
    mastered: { id: "mastered", label: "已掌握", order: 3 }
  };

  const TRACKS = {
    all: "全部方向",
    agent: "Agent / AI Infra",
    backend: "后端 / 游戏服务端",
    qa: "测试开发 / 测试",
    frontend: "前端 / 全栈"
  };

  const TOPIC_FILES = [
    "data/topics/agent-arch.js",
    "data/topics/agent-infra.js",
    "data/topics/rag-eval.js",
    "data/topics/xhs-backend-cs.js",
    "data/topics/xhs-system-algo-hr.js",
    "data/topics/algorithms.js",
    "data/topics/network.js",
    "data/topics/database.js",
    "data/topics/redis-mq.js",
    "data/topics/java.js",
    "data/topics/languages-frontend.js",
    "data/topics/os-linux.js",
    "data/topics/qa-testing.js",
    "data/topics/system-design.js",
    "data/topics/behavioral.js"
  ];

  global.STUDY_SCHEMA = {
    SOURCES,
    TOPICS,
    MASTERY_STATES,
    TRACKS,
    TOPIC_FILES
  };

  global.STUDY_QUESTIONS = global.STUDY_QUESTIONS || [];
  global.STUDY_REGISTER_QUESTIONS = function registerQuestions(items) {
    if (!Array.isArray(items)) return;
    for (const item of items) {
      global.STUDY_QUESTIONS.push(item);
    }
  };
})(typeof window !== "undefined" ? window : globalThis);
