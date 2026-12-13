(function (global) {
  "use strict";

  const RESOURCE_KINDS = {
    doc: { label: "官方文档", className: "res-kind-doc" },
    paper: { label: "经典论文", className: "res-kind-paper" },
    blog: { label: "工程博客", className: "res-kind-blog" },
    book: { label: "经典书籍", className: "res-kind-book" },
    spec: { label: "协议规范", className: "res-kind-spec" },
    course: { label: "课程/百科", className: "res-kind-course" }
  };

  const TOPIC_RESOURCES = {
    "agent-arch": [
      {
        title: "Anthropic: Building Effective Agents",
        url: "https://www.anthropic.com/engineering/building-effective-agents",
        kind: "blog",
        why: "把单次 LLM、固定 Workflow 与自主 Agent Loop 的边界讲得最透彻的一手工程指南。",
        match: ["选型", "Workflow", "Agent Loop", "编排", "Multi-Agent"]
      },
      {
        title: "Anthropic: Effective Context Engineering for AI Agents",
        url: "https://www.anthropic.com/engineering/effective-context-engineering-for-ai-agents",
        kind: "blog",
        why: "拆解上下文压缩、工具返回裁剪、笔记外置与长程任务防退化的实战方法。",
        match: ["上下文", "压缩", "Memory", "记忆", "Harness", "Coding"]
      },
      {
        title: "Model Context Protocol (MCP) Official Specification",
        url: "https://modelcontextprotocol.io/specification",
        kind: "spec",
        why: "理解 MCP Client/Server 架构、JSON-RPC 传输、Tool Schema 与权限边界的权威规范。",
        match: ["MCP", "Function Calling", "Tool", "Schema", "Skills", "工具"]
      },
      {
        title: "ReAct: Synergizing Reasoning and Acting in Language Models",
        url: "https://arxiv.org/abs/2210.03629",
        kind: "paper",
        why: "Agent Loop 中 Thought-Action-Observation 闭环的源头论文，厘清推理与动作交替的本质。",
        match: ["Agent Loop", "执行控制", "Coding", "RSI", "进化"]
      },
      {
        title: "MemGPT: Towards LLMs as Operating Systems",
        url: "https://arxiv.org/abs/2310.08560",
        kind: "paper",
        why: "用操作系统虚拟内存隐喻解释工作记忆与归档记忆分层、换入换出与冲突治理。",
        match: ["Memory", "记忆", "冲突", "召回"]
      }
    ],
    "agent-infra": [
      {
        title: "vLLM: Efficient Memory Management with PagedAttention",
        url: "https://arxiv.org/abs/2309.06180",
        kind: "paper",
        why: "理解 KV Cache 显存碎片问题、分页管理与连续批处理（Continuous Batching）的核心论文。",
        match: ["KV Cache", "推理", "GPU", "并行"]
      },
      {
        title: "SGLang: Efficient Execution of Structured LM Programs (RadixAttention)",
        url: "https://arxiv.org/abs/2312.07104",
        kind: "paper",
        why: "讲透多轮 Agent 调用中 Prefix Cache 复用与基数树（Radix Tree）调度的工程实现。",
        match: ["KV Cache", "Prefix", "推理", "Harness", "延迟"]
      },
      {
        title: "Firecracker MicroVM Architecture",
        url: "https://firecracker-microvm.github.io/",
        kind: "doc",
        why: "深入对比容器、gVisor 与 MicroVM 隔离级别，理解毫秒级冷启动与沙箱池化方案。",
        match: ["Sandbox", "沙箱", "安全", "容错", "云原生"]
      },
      {
        title: "gVisor Security & Architecture Guide",
        url: "https://gvisor.dev/docs/architecture_guide/security/",
        kind: "doc",
        why: "拆解用户态内核拦截系统调用的机制，权衡安全性与 I/O 性能开销。",
        match: ["Sandbox", "沙箱", "安全", "工具执行"]
      },
      {
        title: "OpenTelemetry GenAI Semantic Conventions",
        url: "https://opentelemetry.io/docs/specs/semconv/gen-ai/",
        kind: "spec",
        why: "生产级 Agent 全链路 Trace、Token 成本计量与工具耗时指标的标准化规范。",
        match: ["可观测", "成本", "Harness", "协议"]
      }
    ],
    "rag-eval": [
      {
        title: "Anthropic: Contextual Retrieval",
        url: "https://www.anthropic.com/news/contextual-retrieval",
        kind: "blog",
        why: "展示如何用 Contextual Embeddings + BM25 + Rerank 将检索失败率大幅压低的完整实验。",
        match: ["RAG", "分块", "混合检索", "RRF", "召回", "BM25"]
      },
      {
        title: "HNSW: Efficient and Robust Approximate Nearest Neighbor Search",
        url: "https://arxiv.org/abs/1603.09320",
        kind: "paper",
        why: "掌握向量库最核心的分层可导航小世界图索引结构、M/efConstruction 参数与召回权衡。",
        match: ["HNSW", "Embedding", "向量", "相似度"]
      },
      {
        title: "SWE-bench: Can Language Models Resolve Real-World GitHub Issues?",
        url: "https://www.swebench.com/",
        kind: "paper",
        why: "理解 Coding Agent 评测基准构造、容器化真实单测验收与防数据泄露（Contamination）设计。",
        match: ["SWE-bench", "Benchmark", "评测", "Skill", "Replay", "代码库"]
      },
      {
        title: "Reciprocal Rank Fusion Outperforms Condorcet and Individual Rank Learning Methods",
        url: "https://plg.uwaterloo.ca/~gvcormac/cormacksigir09-rrf.pdf",
        kind: "paper",
        why: "BM25 与稠密向量融合排序中 RRF 公式 1/(k+rank) 为什么稳健且无需分数归一化的原论文。",
        match: ["RRF", "混合检索", "BM25", "RAG"]
      },
      {
        title: "Retrieval-Augmented Generation for Knowledge-Intensive NLP Tasks",
        url: "https://arxiv.org/abs/2005.11401",
        kind: "paper",
        why: "RAG 范式奠基论文，帮助理清参数化记忆与非参数化检索记忆的边界和幻觉来源。",
        match: ["RAG", "幻觉", "PDF", "记忆", "前沿"]
      }
    ],
    "algorithms": [
      {
        title: "Hello 算法（动画图解数据结构与算法）",
        url: "https://www.hello-algo.com/",
        kind: "book",
        why: "用可视化步骤拆解链表、树、堆、图、动态规划与排序，适合快速建立直觉。",
        match: ["链表", "树", "堆", "排序", "动态规划", "线性", "哈希"]
      },
      {
        title: "OI Wiki（中文算法与数据结构知识库）",
        url: "https://oi-wiki.org/",
        kind: "course",
        why: "覆盖二分、滑动窗口、并查集、图论最短路、位运算与复杂度证明的系统参考。",
        match: ["二分", "并查集", "图论", "位运算", "滑动窗口", "单调队列", "回溯"]
      },
      {
        title: "CP-Algorithms (e-maxx 英文算法精讲)",
        url: "https://cp-algorithms.com/",
        kind: "course",
        why: "对数据结构不变量、边界条件与时间复杂度上界给出严谨推导。",
        match: ["复杂度", "证明", "字符串", "矩阵", "随机", "概率", "海量"]
      },
      {
        title: "LeetCode Hot 100 高频面试题单",
        url: "https://leetcode.cn/studyplan/top-100-liked/",
        kind: "course",
        why: "与大厂手撕高频题高度重合，适合配合无 IDE 手写边界自测反复刷透。",
        match: ["手撕", "贪心", "缓存", "LRU", "数据", "解析"]
      }
    ],
    "network": [
      {
        title: "MDN Web Docs: HTTP 协议完全指南",
        url: "https://developer.mozilla.org/zh-CN/docs/Web/HTTP",
        kind: "doc",
        why: "从报文结构、缓存头、CORS、Cookie/Session 到 HTTP/2 与 HTTP/3 的一手权威文档。",
        match: ["HTTP", "HTTPS", "WebSocket", "Web", "URL"]
      },
      {
        title: "RFC 9293: Transmission Control Protocol (TCP)",
        url: "https://datatracker.ietf.org/doc/html/rfc9293",
        kind: "spec",
        why: "TCP 状态机、三次握手、四次挥手、TIME_WAIT、滑动窗口与拥塞控制的最新合并规范。",
        match: ["TCP", "UDP", "滑动窗口", "分层"]
      },
      {
        title: "Cloudflare Learning: TLS 握手与 HTTPS 加密原理",
        url: "https://www.cloudflare.com/learning/ssl/what-happens-in-a-tls-handshake/",
        kind: "blog",
        why: "分步图解非对称密钥交换、证书链校验与对称会话密钥协商，厘清 TLS 1.2 与 1.3 差异。",
        match: ["HTTPS", "TLS", "安全", "URL", "排障"]
      },
      {
        title: "RFC 9114: HTTP/3 (基于 QUIC)",
        url: "https://datatracker.ietf.org/doc/html/rfc9114",
        kind: "spec",
        why: "理解 QUIC 如何基于 UDP 消除 TCP 队头阻塞、实现 0-RTT 建连与连接迁移。",
        match: ["HTTP", "UDP", "RPC", "排障"]
      }
    ],
    "database": [
      {
        title: "MySQL 8.0 Reference Manual: InnoDB Architecture",
        url: "https://dev.mysql.com/doc/refman/8.0/en/innodb-architecture.html",
        kind: "doc",
        why: "官方内存结构（Buffer Pool、Change Buffer）与磁盘结构（Redo/Undo Log、表空间）全景图。",
        match: ["存储引擎", "InnoDB", "Undo", "Redo", "Binlog", "两阶段"]
      },
      {
        title: "Use The Index, Luke! (SQL 索引调优指南)",
        url: "https://use-the-index-luke.com/",
        kind: "book",
        why: "把 B+ 树结构、最左前缀、回表、覆盖索引与执行计划讲得最直观的免费在线书。",
        match: ["索引", "B+", "执行引擎", "慢查询", "SQL"]
      },
      {
        title: "PostgreSQL Official Docs: Concurrency Control & MVCC",
        url: "https://www.postgresql.org/docs/current/mvcc.html",
        kind: "doc",
        why: "对照 MySQL InnoDB 理解快照隔离、幻读边界与多版本并发控制的不同实现取舍。",
        match: ["事务", "隔离级别", "幻读", "MVCC", "锁", "Schema"]
      },
      {
        title: "CMU 15-445/645: Intro to Database Systems",
        url: "https://15445.courses.cs.cmu.edu/",
        kind: "course",
        why: "Andy Pavlo 经典数据库课程，系统补齐存储、索引、查询优化、并发控制与崩溃恢复。",
        match: ["建模", "NoSQL", "秒杀", "超卖", "优化器"]
      }
    ],
    "redis-mq": [
      {
        title: "Redis Official Docs: Data Types & Memory Optimization",
        url: "https://redis.io/docs/latest/develop/data-types/",
        kind: "doc",
        why: "掌握 SDS、listpack、跳表、哈希表渐进式 rehash 等底层编码与内存选型。",
        match: ["数据结构", "线程", "淘汰", "布隆", "过期"]
      },
      {
        title: "Redis Official Docs: Persistence (RDB & AOF)",
        url: "https://redis.io/docs/latest/operate/oss_and_stack/management/persistence/",
        kind: "doc",
        why: "理清 fork 写时复制、AOF 重写缓冲区、混合持久化与宕机恢复数据丢失窗口。",
        match: ["持久化", "宕机", "高可用", "雪崩", "一致性", "缓存"]
      },
      {
        title: "Martin Kleppmann: How to Do Distributed Locking",
        url: "https://martin.kleppmann.com/2016/02/08/how-to-do-distributed-locking.html",
        kind: "blog",
        why: "面试官追问分布式锁（Redlock、GC STW、Fencing Token）时最硬核的理论与工程依据。",
        match: ["分布式锁", "Lua", "竞态", "一致性"]
      },
      {
        title: "Apache Kafka Official Documentation: Design",
        url: "https://kafka.apache.org/documentation/#design",
        kind: "doc",
        why: "理解顺序写盘、零拷贝（sendfile）、分区保序、ISR 副本同步与 Exactly-Once 语义。",
        match: ["Kafka", "消息队列", "MQ", "保序", "可靠性"]
      }
    ],
    "java": [
      {
        title: "Oracle Java 21 HotSpot GC Tuning Guide",
        url: "https://docs.oracle.com/en/java/javase/21/gctuning/",
        kind: "doc",
        why: "一手掌握 G1、ZGC 分代回收原理、停顿时间目标（STW）与堆内存调优参数。",
        match: ["JVM", "GC", "执行引擎", "内存"]
      },
      {
        title: "The JSR-133 Java Memory Model FAQ",
        url: "https://www.cs.umd.edu/~pugh/java/memoryModel/jsr-133-faq.html",
        kind: "spec",
        why: "用 happens-before 规则彻底搞懂 volatile、synchronized、指令重排与并发可见性。",
        match: ["并发", "锁", "多线程", "容器"]
      },
      {
        title: "Spring Framework Reference: Core Technologies (IoC & AOP)",
        url: "https://docs.spring.io/spring-framework/reference/core.html",
        kind: "doc",
        why: "权威对照 Bean 生命周期、三级缓存解循环依赖、动态代理与事务传播行为。",
        match: ["Spring", "IoC", "Bean", "构建"]
      },
      {
        title: "Java SE 21 API Specification (java.util.concurrent)",
        url: "https://docs.oracle.com/en/java/javase/21/docs/api/java.base/java/util/concurrent/package-summary.html",
        kind: "doc",
        why: "查阅 ConcurrentHashMap、ThreadPoolExecutor、AQS 与 CompletableFuture 的精确契约。",
        match: ["基础", "集合", "并发", "容器"]
      }
    ],
    "languages-frontend": [
      {
        title: "Effective Go & The Go Memory Model",
        url: "https://go.dev/doc/effective_go",
        kind: "doc",
        why: "系统理解 Goroutine、Channel、GMP 调度器、接口隐式实现与 Go 并发惯用法。",
        match: ["Go", "GMP", "多语言"]
      },
      {
        title: "PEP 703: Making the Global Interpreter Lock Optional in CPython",
        url: "https://peps.python.org/pep-0703/",
        kind: "spec",
        why: "看懂 Python GIL 历史包袱、引用计数改造与 Free-Threaded Python 3.13+ 演进路线。",
        match: ["Python", "GIL", "内存", "垃圾回收"]
      },
      {
        title: "MDN: JavaScript 并发模型与事件循环",
        url: "https://developer.mozilla.org/zh-CN/docs/Web/JavaScript/Event_loop",
        kind: "doc",
        why: "理清调用栈、宏任务、微任务队列、原型链与浏览器渲染帧的执行顺序。",
        match: ["前端", "JavaScript", "Vue", "CSR", "SSR"]
      },
      {
        title: "Crafting Interpreters (在线免费全书)",
        url: "https://craftinginterpreters.com/",
        kind: "book",
        why: "手把手讲透词法分析（Lexer）、递归下降解析、AST 与字节码虚拟机的经典读物。",
        match: ["编译", "Lexer", "VM", "多语言"]
      }
    ],
    "os-linux": [
      {
        title: "Operating Systems: Three Easy Pieces (OSTEP)",
        url: "https://pages.cs.wisc.edu/~remzi/OSTEP/",
        kind: "book",
        why: "用极清透的叙事讲透虚拟化（进程/页表）、并发（锁/死锁）与持久化（文件系统）。",
        match: ["进程", "线程", "死锁", "操作系统", "底层"]
      },
      {
        title: "Kubernetes Official Concepts",
        url: "https://kubernetes.io/docs/concepts/",
        kind: "doc",
        why: "官方核心概念文档：Pod、Service、StatefulSet、HPA、CRD 与控制器调谐循环。",
        match: ["K8s", "StatefulSet", "云原生", "容器"]
      },
      {
        title: "Linux Kernel Documentation",
        url: "https://docs.kernel.org/",
        kind: "doc",
        why: "查阅 Namespace、Cgroups、OverlayFS、epoll 与 Linux 内存管理的一手内核说明。",
        match: ["Linux", "容器", "运维", "命令"]
      },
      {
        title: "Pro Git Book (中文免费在线版)",
        url: "https://git-scm.com/book/zh/v2",
        kind: "book",
        why: "从 Git 对象模型（blob/tree/commit）理解 rebase、cherry-pick 与 bisect 排障。",
        match: ["Git", "云原生", "运维"]
      }
    ],
    "qa-testing": [
      {
        title: "Martin Fowler: The Practical Test Pyramid",
        url: "https://martinfowler.com/articles/practical-test-pyramid.html",
        kind: "blog",
        why: "建立单元测试、集成/契约测试与 E2E 测试分层比例和 ROI 的经典框架。",
        match: ["测试理念", "方法论", "自动化", "接口"]
      },
      {
        title: "Google Testing Blog",
        url: "https://testing.googleblog.com/",
        kind: "blog",
        why: "Google 工程师沉淀的测试行为而非实现、Flaky Test 治理与代码可测性实战文章。",
        match: ["Bug", "质量", "自动化", "AI", "大模型"]
      },
      {
        title: "Apache JMeter User Manual",
        url: "https://jmeter.apache.org/usermanual/index.html",
        kind: "doc",
        why: "性能压测模型设计、梯度加压、TPS/P99 监控与瓶颈定位的官方参考。",
        match: ["性能", "压测", "监控", "游戏"]
      },
      {
        title: "Playwright Official Documentation",
        url: "https://playwright.dev/docs/intro",
        kind: "doc",
        why: "现代 Web 自动化测试的自动等待、Trace Viewer 与网络拦截最佳实践。",
        match: ["自动化", "测试用例", "接口", "AI"]
      }
    ],
    "system-design": [
      {
        title: "Designing Data-Intensive Applications (DDIA)",
        url: "https://dataintensive.net/",
        kind: "book",
        why: "分布式系统设计圣经：复制、分片、事务、一致性、批流处理与容错权衡的底层逻辑。",
        match: ["分布式", "高并发", "数据", "一致性", "Feed", "秒杀", "海量"]
      },
      {
        title: "Google SRE Book (Site Reliability Engineering)",
        url: "https://sre.google/sre-book/table-of-contents/",
        kind: "book",
        why: "限流熔断、过载保护、多租户隔离、AIOps 告警收敛与容灾演练的生产准则。",
        match: ["AIOps", "容灾", "多租户", "调度", "负载均衡", "云原生"]
      },
      {
        title: "The Raft Consensus Algorithm",
        url: "https://raft.github.io/",
        kind: "paper",
        why: "带交互动画的 Raft 共识算法主页，直观理解 Leader 选举、日志复制与脑裂防护。",
        match: ["分布式", "一致性", "配置", "游戏", "基础设施"]
      },
      {
        title: "System Design Primer",
        url: "https://github.com/donnemartin/system-design-primer",
        kind: "course",
        why: "系统设计面试高频组件清单：缓存、CDN、消息队列、分库分表、空间索引与估算模板。",
        match: ["秒杀", "Feed", "空间索引", "权限", "认证", "广告", "Agent"]
      }
    ],
    "behavioral": [
      {
        title: "Tech Interview Handbook: Behavioral Interviews",
        url: "https://www.techinterviewhandbook.org/behavioral-interview/",
        kind: "blog",
        why: "用 STAR 结构讲清项目背景、个人主导决策、量化收益与复盘反思的系统指南。",
        match: ["项目", "自我介绍", "表达", "行为", "协作", "冲突", "实习"]
      },
      {
        title: "Julia Evans: Get Your Work Recognized (Brag Documents)",
        url: "https://jvns.ca/blog/brag-documents/",
        kind: "blog",
        why: "教你如何把零散开发工作沉淀为可验证的数据指标与个人贡献边界，避免项目深挖露怯。",
        match: ["开源", "贡献", "数字", "复盘", "规划"]
      },
      {
        title: "Will Larson: StaffEng & Technical Decision Making",
        url: "https://staffeng.com/",
        kind: "blog",
        why: "训练从业务目标、架构权衡与组织协作视角拆解技术决策，提升反问与行业认知深度。",
        match: ["权衡", "AI", "行业", "反问", "HR", "OPC", "FDE"]
      }
    ]
  };

  function resolveQuestionResources(question) {
    if (!question || typeof question !== "object") return [];
    const seen = new Set();
    const out = [];

    function pushUnique(item) {
      if (!item || !item.url || seen.has(item.url)) return;
      seen.add(item.url);
      out.push(item);
    }

    if (Array.isArray(question.resources)) {
      for (const r of question.resources) pushUnique(r);
    }

    const pool = TOPIC_RESOURCES[question.topicId] || [];
    const haystack = `${question.subtopic || ""} ${question.question || ""}`.toLowerCase();

    const matched = [];
    const fallback = [];
    for (const item of pool) {
      const keywords = Array.isArray(item.match) ? item.match : [];
      const hit = keywords.some((kw) => haystack.includes(String(kw).toLowerCase()));
      if (hit) matched.push(item);
      else fallback.push(item);
    }

    for (const item of matched) pushUnique(item);
    for (const item of fallback) {
      if (out.length >= 3) break;
      pushUnique(item);
    }

    return out.slice(0, 4);
  }

  global.STUDY_RESOURCES = {
    RESOURCE_KINDS,
    TOPIC_RESOURCES,
    resolveQuestionResources
  };
})(typeof window !== "undefined" ? window : globalThis);
