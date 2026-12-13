(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "db-01",
      topicId: "database",
      subtopic: "存储引擎与选型",
      question: "MySQL 常见存储引擎有哪些？InnoDB 与 MyISAM 的核心区别是什么？为什么默认使用 InnoDB？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-24", "hl-25"],
      answer: {
        directAnswer: "MySQL 常见引擎有 InnoDB、MyISAM 和 Memory。默认用 InnoDB，核心因为它支持 ACID 事务、Redo/Undo Log 崩溃恢复以及行锁加 MVCC 并发读写；MyISAM 无事务外键、宕机易坏表且只有表锁，并发写会堵死整表，如今连系统表都已全面迁到 InnoDB。",
        steps: [
          "事务与崩溃恢复对比：InnoDB 支持完整事务和 WAL 机制，断电重启靠 Redo Log 自动恢复；MyISAM 无事务且写缓冲异常中断容易损坏表文件。",
          "锁粒度与并发能力对比：InnoDB 支持索引行锁、间隙锁以及 MVCC 无锁快照读，读写互不阻塞；MyISAM 只有表锁，一次写就会堵死整张表的读写（仅在无并发纯读下略快）。",
          "索引组织与 COUNT(*) 差异：InnoDB 是聚簇索引，主键 B+ 树叶子直接存整行数据且支持外键；MyISAM 是非聚簇索引，叶子存行物理地址；MyISAM 额外记了总行数所以无条件 COUNT(*) 是 O(1)，InnoDB 因 MVCC 多版本必须扫最小索引树实时统计。"
        ],
        example: "面试官追问“InnoDB 行锁什么时候会退化成全表锁”时，直接答：当 UPDATE/DELETE 的 WHERE 条件没命中索引或索引失效走全表扫描时，InnoDB 会在 RR 下给扫描过的所有记录和间隙加上临键锁，实际效果等同锁整表。"
      },
      knowledgePoints: {
        summary: "InnoDB 凭借事务 ACID、行级锁、MVCC 与崩溃恢复能力成为 MySQL 5.5+ 默认引擎，适合绝大多数高并发读写业务。",
        keyPoints: [
          "常见引擎：InnoDB（默认，事务型）、MyISAM（读多写少、无事务）、Memory（内存临时表，重启丢失）。",
          "事务与崩溃恢复：InnoDB 支持完整 ACID 事务与 Redo/Undo Log 崩溃恢复；MyISAM 不支持事务，异常宕机易损坏表。",
          "并发锁粒度：InnoDB 支持行级锁（基于索引）与 MVCC 非阻塞快照读；MyISAM 仅支持表级锁，写入会阻塞整表读写。",
          "索引与外键：InnoDB 采用聚簇索引（主键叶子存整行数据）并支持外键；MyISAM 为非聚簇索引（叶子存行物理地址），且不支持外键。",
          "COUNT(*) 差异：MyISAM 单独保存总行数，无条件 COUNT(*) 为 O(1)；InnoDB 因 MVCC 多版本并发需实时扫最小索引树统计。"
        ],
        followUps: [
          "InnoDB 什么时候会退化成表锁：UPDATE/DELETE 条件未命中索引或索引失效导致全表扫描时，会锁住全部记录（RR 下加临键锁）。",
          "既然 MyISAM 读快，现在还有必要用吗：极少使用；现代 MySQL 8.0 系统表也已迁移至 InnoDB，读扩展通常用缓存或只读副本。"
        ],
        pitfalls: [
          "误以为 MyISAM 任何情况下都比 InnoDB 快——在并发读写下，MyISAM 表锁争用会远慢于 InnoDB 行锁 + Buffer Pool 缓冲。",
          "只说“支持事务和行锁”，漏掉崩溃恢复（Redo Log）和聚簇索引结构差异。"
        ],
        codeOrDiagram: [
          "维度          | InnoDB (默认)            | MyISAM",
          "--------------+--------------------------+------------------------",
          "事务 ACID     | 支持 (Redo + Undo Log)   | 不支持",
          "锁粒度        | 行锁 + 间隙锁 + MVCC     | 仅表锁",
          "索引组织      | 聚簇索引 (主键叶子存行)  | 非聚簇索引 (叶子存地址)",
          "外键 / 恢复   | 支持外键 / 支持崩溃恢复  | 不支持外键 / 恢复能力弱",
          "无条件COUNT(*)| 扫最小索引树实时统计     | 直接读元数据 O(1)"
        ].join("\n")
      }
    },
    {
      id: "db-02",
      topicId: "database",
      subtopic: "存储引擎与选型",
      question: "MySQL 与 PostgreSQL 有哪些核心区别？业务选型时应如何权衡？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-9"],
      answer: {
        directAnswer: "MySQL 单进程多线程、InnoDB 聚簇索引配原地更新与 Undo Log，适合高并发简单 OLTP 和热点行高频更新；PostgreSQL 多进程、堆表配新版本元组与 Autovacuum，强在复杂查询优化器、并行查询及 JSONB/PostGIS/pgvector/GIN 等丰富扩展。",
        steps: [
          "并发模型与连接开销：MySQL 单进程多线程，建连轻量；PG 每条连接起一个独立进程，隔离性强但高连接数下内存和上下文切换大，生产通常前置 PgBouncer 连接池。",
          "MVCC 与存储结构差异：InnoDB 原地更新并把旧版本写进 Undo Log，对同一热点行的高频 UPDATE 更友好，主键聚簇索引让按主键查极快；PG 更新会追加新元组并留死元组，容易引发索引写放大和表膨胀，必须做好 Autovacuum 调优。",
          "功能与选型落地：简单高并发互联网核心交易、团队运维熟悉 MySQL 生态就选 MySQL；涉及复杂多表分析 JOIN、严格 SQL 标准、JSONB 检索、地理空间（PostGIS）或 AI 向量检索（pgvector）时优先选 PostgreSQL。"
        ],
        example: "比如电商库存扣减这种对单行热点商品高频 UPDATE 的场景，InnoDB 原地更新优势很明显；而如果要在一个库里同时存业务数据、半结构化 JSONB 配置和 AI 向量检索，PostgreSQL 配合 GIN 和 pgvector 就能一套搞定。"
      },
      knowledgePoints: {
        summary: "MySQL 偏向高并发简单 OLTP 与轻量读写生态；PostgreSQL 以严格 SQL 标准、丰富数据类型/索引和复杂分析查询见长。",
        keyPoints: [
          "并发架构：MySQL 采用单进程多线程模型，连接开销小；PostgreSQL 采用多进程模型（每连接一进程），隔离性好但高连接数需配 PgBouncer 连接池。",
          "MVCC 实现：MySQL InnoDB 将旧版本写入独立 Undo Log，原地更新数据页；PostgreSQL 采用多版本元组（Append-only），更新产生死元组，依赖 Autovacuum 回收空间，需关注表膨胀与事务 ID 回卷。",
          "数据类型与索引：PostgreSQL 原生支持 JSONB、数组、范围类型、PostGIS 地理空间，以及 B-Tree/GIN/GiST/BRIN 等多种索引；MySQL 索引以 B+ 树为主，JSON 支持相对轻量。",
          "查询优化器与 SQL 能力：PG 优化器对复杂多表 JOIN、子查询、CTE、窗口函数及并行查询（Parallel Query）支持更强；MySQL 8.0 已补齐窗口函数与 CTE，但复杂分析仍弱于 PG。",
          "集群与生态：MySQL 在互联网高并发 OLTP、主从复制与分库分表生态成熟；PG 在政企、地理信息、AI 向量（pgvector）及复杂事务/混合分析场景优势明显。"
        ],
        followUps: [
          "高并发频繁 UPDATE 同一行，MySQL 和 PG 谁更有优势：MySQL 原地更新 + Undo Log 对热点行更新更友好；PG 每次更新产生新版本元组，容易触发索引放大与 VACUUM 压力（虽有 HOT 优化）。",
          "为什么 PG 常搭配连接池：多进程模式下每条连接占用独立进程与内存，直连数千连接会导致上下文切换和内存暴涨。"
        ],
        pitfalls: [
          "笼统回答“PG 更高级、MySQL 更流行”，没有点出 MVCC（Undo vs VACUUM）、进程/线程模型和索引类型差异。",
          "忽略 MySQL 8.0 已经支持 CTE 和窗口函数，停留在 MySQL 5.7 的旧认知。"
        ],
        codeOrDiagram: [
          "对比项      | MySQL (InnoDB)                | PostgreSQL",
          "------------+-------------------------------+------------------------------",
          "并发模型    | 单进程多线程                  | 多进程 (高并发常配 PgBouncer)",
          "MVCC 机制   | 原地更新 + Undo Log 版本链    | 写新版本元组 + Autovacuum 清理",
          "主键存储    | 聚簇索引 (IOT)                | 堆表 (Heap) + 独立主键索引",
          "高级特性    | 轻量 OLTP、主从生态成熟       | JSONB/GIS/pgvector/GIN/并行查询"
        ].join("\n")
      }
    },
    {
      id: "db-03",
      topicId: "database",
      subtopic: "索引底层原理",
      question: "数据库索引有哪些常见类型？为什么 InnoDB 底层选用 B+ 树而不是哈希表、红黑树或其他 O(n log n) 结构？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-10", "hl-27", "hl-28"],
      answer: {
        directAnswer: "InnoDB 选 B+ 树的核心决定因素是「磁盘 I/O 次数」和「范围查询」。哈希不支持范围和排序，红黑树千万数据树高超 20 层落盘 I/O 爆炸；B+ 树对齐 16KB 页、非叶只存键和指针，3 层即可管两千万行（仅 1~3 次页读），且叶子双向链表极利范围扫描。",
        steps: [
          "梳理常见索引分类：按物理存储分聚簇索引（主键）和二级索引；按逻辑功能分主键索引、唯一索引、普通索引、联合索引、前缀索引和全文索引。",
          "逐一淘汰其他数据结构：哈希表不支持 >、<、BETWEEN、ORDER BY 和最左前缀；红黑树等二叉树分支太少，磁盘场景树太高 I/O 爆炸；普通 B 树非叶节点也存整行数据，导致单页能放的键数大减、树变深，且范围查询得反复回溯上层。",
          "点出 InnoDB 主键设计推论：B+ 树配合自增短整型主键可以顺序追加写、大幅减少页分裂，同时二级索引叶子存的是主键值，短主键能顺带把所有二级索引体积都压小。"
        ],
        example: "面试直接算一笔硬账：假设单行 1KB，16KB 叶子页存 16 行；非叶页 16KB 除以 (8B 主键 + 6B 页指针) ≈ 1170 个指针，3 层 B+ 树就能装 1170 × 1170 × 16 ≈ 2190 万行，且根页常驻 Buffer Pool，实际查一行往往只需 1~2 次磁盘 I/O。"
      },
      knowledgePoints: {
        summary: "磁盘 I/O 是数据库最大瓶颈；B+ 树高扇出矮树高把千万级检索压缩到 3~4 次磁盘页读取，同时以叶子双向链表高效支持范围扫描与排序。",
        keyPoints: [
          "常见索引分类：按存储分聚簇索引（主键）与二级/非聚簇索引；按功能分主键索引、唯一索引、普通索引、联合索引、前缀索引、全文索引。",
          "为什么不用哈希表：Hash 仅支持等值查询（=、IN），无法支持范围查询（>、<、BETWEEN）、ORDER BY 排序及最左前缀匹配，且存在哈希冲突与动态扩容成本。",
          "为什么不用红黑树/AVL 等二叉树：每个节点只有 2 个分支，千万数据树高超过 20 层，磁盘场景下意味着 20+ 次随机 I/O，延迟不可接受。",
          "为什么选 B+ 树而非 B 树：B+ 树非叶子节点只存 Key 和页指针（不存整行数据），16KB 数据页单页可存上千指针，3 层即可支撑约 2000 万行；且所有叶子节点通过双向链表串联，范围查询无需反复回溯上层。",
          "自增主键优势：顺序追加减少页分裂与随机写；且二级索引叶子存主键值，短整型主键能大幅缩小所有二级索引体积。"
        ],
        followUps: [
          "一棵 3 层高的 B+ 树大概能存多少行数据：假设单行 1KB，叶子页存 16 行；非叶子页 16KB / (8B+6B) ≈ 1170 指针，3 层约 1170 × 1170 × 16 ≈ 2190 万行。",
          "InnoDB 里完全没有哈希索引吗：InnoDB 内部有自适应哈希索引（AHI），会对热点页自动在内存中建哈希加速等值查询，但无法由用户手动指定替代 B+ 树。"
        ],
        pitfalls: [
          "把算法复杂度 O(log n) 当作全部依据，忽略磁盘页（16KB）读取次数与局部性原理才是核心决定因素。",
          "用随机 UUID 做 InnoDB 主键却不知后果：既导致聚簇索引频繁页分裂，又让每个二级索引体积膨胀。"
        ],
        codeOrDiagram: [
          "          [ 10 | 50 | 90 ]               <-- 非叶子页: 仅存 Key + 指针 (高扇出)",
          "         /       |        \\",
          "  [1..9] <-> [10..49] <-> [50..89] <-> [90..]  <-- 叶子页: 存完整行/主键值 + 双向链表",
          "",
          "3层树高估算: 1170(指针) * 1170(指针) * 16(行/页) ≈ 2,190 万行 (仅 3 次页读)"
        ].join("\n")
      }
    },
    {
      id: "db-04",
      topicId: "database",
      subtopic: "索引查询优化",
      question: "表有主键 id 和字段 a、b、c，仅建普通索引 idx_a 时 SELECT * FROM t WHERE a = ? 的完整查询过程是什么？若换成联合索引 idx_a_b_c 会怎样？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-10"],
      answer: {
        directAnswer: "只有 idx_a 时会触发「回表」：先查 idx_a 二级索引树拿匹配的主键 id，再逐一回到聚簇索引树取整行数据。换成联合索引 idx_a_b_c 后，叶子已包含 (a, b, c, id) 全部列，直接构成「覆盖索引」（Extra: Using index），0 次回表直接返回。",
        steps: [
          "仅建 idx_a 的完整链路：定位 idx_a 叶子拿到主键值 → 逐条回查聚簇索引取完整行（随机 I/O）；注意如果 a 命中的行数过多（如超过全表 20%~30%），优化器会估算随机回表比顺序扫全表还贵，从而主动放弃索引走 ALL。",
          "换成 idx_a_b_c 的覆盖索引收益：二级索引叶子自动附带主键值，正好覆盖本表的 id, a, b, c 四列，0 次回表且二级索引比聚簇索引更瘦、单页装的记录更多，扫描页数也大幅减少。",
          "顺带区分 ICP 与 MRR：若表里还有列 d 导致无法完全覆盖，联合索引配合索引下推（ICP，Using index condition）可先在引擎层过滤掉不满足条件的记录再回表；MRR 则把回表主键先排序再批量读，化随机 I/O 为近似顺序 I/O。"
        ],
        example: "如果表里还多了一个字段 d，执行 SELECT * 时就算建了 idx_a_b_c 也还是会为字段 d 回表；因此线上规范一定要避免 SELECT *，只查真正需要的列来吃满覆盖索引红利。"
      },
      knowledgePoints: {
        summary: "普通索引需先查二级索引拿主键，再“回表”查聚簇索引取完整行；使用覆盖索引 idx_a_b_c 可直接在二级索引返回全部所需列，消除回表开销。",
        keyPoints: [
          "普通索引 idx_a 查询路径：先在 idx_a 的 B+ 树中按 a 定位所有匹配叶子项（存有 a 和主键 id），再逐个拿主键 id 回到聚簇索引树查出完整行数据，这一步称为“回表”。",
          "索引下推（ICP，MySQL 5.6+）：若查询如 WHERE a = ? AND b LIKE 'x%' 且存在联合索引 (a, b)，引擎层可在回表前先用索引里的 b 过滤掉不满足条件的记录，大幅减少回表次数（EXPLAIN Extra 显示 Using index condition）。",
          "换成联合索引 idx_a_b_c（覆盖索引）：二级索引叶子已包含 (a, b, c, id) 全部字段，执行 SELECT id, a, b, c FROM t WHERE a = ?（若表仅有这四列则 SELECT * 亦同）可直接返回，无需回表（EXPLAIN Extra 显示 Using index）。",
          "成本权衡：当 a 匹配行数过多（如超过全表 20%~30%），优化器会估算随机回表成本高于顺序全表扫描，从而主动放弃 idx_a 走 ALL。"
        ],
        followUps: [
          "如果表里还有字段 d，建 idx_a_b_c 执行 SELECT * 还能覆盖索引吗：不能，仍需为字段 d 回表；应把 SELECT * 改为明确只查所需列。",
          "MRR（Multi-Range Read）如何优化回表：将二级索引查出的乱序主键在缓冲区排序后再批量回表，把随机 I/O 转为近似顺序 I/O。"
        ],
        pitfalls: [
          "误以为二级索引叶子存的是行物理地址（那是 MyISAM，InnoDB 存的是主键值）。",
          "混淆索引下推（ICP，减少回表）与覆盖索引（完全不回表）。"
        ],
        codeOrDiagram: [
          "情况1: 仅 idx_a (发生回表)",
          "  idx_a B+树: a='foo' -> 得到主键 id=42",
          "       |",
          "       v  (回表: 随机查聚簇索引)",
          "  聚簇索引 B+树: id=42 -> 取出整行 (id, a, b, c)",
          "",
          "情况2: 联合索引 idx_a_b_c (覆盖索引, Extra: Using index)",
          "  idx_a_b_c B+树: a='foo' -> 叶子直接包含 (a, b, c, id) -> 直接返回, 0次回表"
        ].join("\n")
      }
    },
    {
      id: "db-05",
      topicId: "database",
      subtopic: "索引查询优化",
      question: "什么是联合索引的最左匹配原则（最左前缀原则）？底层原因是什么？遇到范围查询会怎样？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-10"],
      answer: {
        directAnswer: "最左匹配原则指联合索引 (a,b,c) 必须从最左列连续匹配。底层因为只建一棵 B+ 树，先按 a 排、a 等才按 b 排，跳过 a 全局无序无法二分定位。遇到 >、< 范围查询时，范围列能走索引，但右侧列区间内无序不能再做树定位（可走 ICP 过滤减回表）。",
        steps: [
          "从 B+ 树排序本质讲透原因：举例叶子节点 (1,1,5)→(1,2,1)→(2,1,3)，a 全局有序，b 在 a=1 和 a=2 之间跳变无序，所以单查 b=2 没法二分定位；另外 WHERE b=2 AND a=1 不违反原则，优化器会自动重排 AND 顺序。",
          "精准拆解范围查询截断与特例：WHERE a=1 AND b>5 AND c=3 中，a、b 参与树定位，c 不能定位但可走 ICP 引擎层过滤；而 >=、<=、BETWEEN 在边界等值处能利用下一列；MySQL 8.0 在最左列基数极低时还可能触发 Index Skip Scan。",
          "给出建联合索引的工程口诀：高频等值查询列放最左、区分度高的列放前面、范围查询列放后面，并兼顾 ORDER BY/GROUP BY 消除 filesort；建了 (a,b) 就别再建冗余的单列 (a)。"
        ],
        example: "常见追问“建了 idx(a, b)，查 WHERE b = 2 时 EXPLAIN 居然显示走了索引，怎么回事？”：看它的 type 一定是 index（全索引树扫描）而不是 ref/range——因为 SELECT 刚好被索引覆盖，优化器觉得扫瘦小的二级索引树比扫整张聚簇表便宜，但本质上依然没有用到最左前缀二分定位。"
      },
      knowledgePoints: {
        summary: "联合索引 (a, b, c) 按从左到右字典序构建单棵 B+ 树，因此查询必须从最左列连续匹配才能利用全局有序性，遇到范围条件后右侧列通常退化为无序。",
        keyPoints: [
          "底层原因：联合索引 (a, b, c) 只建一棵 B+ 树，先按 a 排序；仅在 a 相等时 b 才有序；仅在 (a, b) 均相等时 c 才有序。跳过 a 直接查 b，全局无序，无法二分定位。",
          "WHERE 书写顺序无关：WHERE b = 2 AND a = 1 会被优化器重排以匹配 (a, b)，不影响索引命中。",
          "范围查询截断：WHERE a = 1 AND b > 5 AND c = 3 中，a、b 走索引，但 b > 5 范围内 c 整体无序，无法用 c 做树定位（但 MySQL 5.6+ 可用 ICP 在引擎层过滤 c）。",
          "边界细节：>=、<=、BETWEEN 在边界等值处可利用下一列；MySQL 8.0 支持 Index Skip Scan（当最左列区分度极低如性别时可跳过枚举，但仍属特例）。",
          "建联合索引列顺序口诀：高频等值列放前、区分度（基数）高的列放前、范围查询列放后、尽量兼顾 ORDER BY/GROUP BY 消除 filesort。"
        ],
        followUps: [
          "联合索引 (a, b, c) 查 WHERE a = 1 AND c = 3 走索引吗：走，仅 a 用于索引定位，c 不能用于索引二分定位，但可通过索引下推（ICP）在引擎层过滤以减少回表。",
          "什么时候可以只查 b 却也看到走了联合索引 idx_a_b：如果查询列全在索引内，优化器可能走 index（全索引树扫描），注意 type=index 是扫整棵二级索引树而非高效范围查找。"
        ],
        pitfalls: [
          "误以为 WHERE b = 2 AND a = 1 违反最左前缀——优化器会自动调整 AND 条件顺序。",
          "以为建了 (a, b) 还需要单独建 (a)——单独的 (a) 属于冗余索引，只会拖慢写入并浪费空间。"
        ],
        codeOrDiagram: [
          "联合索引 idx(a, b, c) 叶子节点排序示例:",
          "(1, 1, 5) -> (1, 2, 1) -> (1, 2, 9) -> (2, 1, 3) -> (2, 3, 2)",
          " ^ 全局有序    ^ 仅在 a 相同时有序       ^ 仅在 (a,b) 相同时有序",
          "",
          "WHERE a=1 AND b=2         -> 命中 (a, b)",
          "WHERE a=1 AND b>1 AND c=9 -> 命中 (a, b), c 走 ICP 过滤",
          "WHERE b=2 AND c=1         -> 无法走树查找 (破坏最左前缀)"
        ].join("\n")
      }
    },
    {
      id: "db-06",
      topicId: "database",
      subtopic: "索引查询优化",
      question: "MySQL 常见的索引失效场景有哪些？LIKE 查询在什么情况下会走索引或失效？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-29", "hl-32"],
      answer: {
        directAnswer: "索引失效归根结底就两类：破坏列有序性导致定不出 B+ 树区间（如函数计算、隐式类型转换、违反最左前缀、OR 连无索引列），或优化器觉得回表比全表还贵而放弃。LIKE 中右模糊 'abc%' 可走 range 索引，左/全模糊 '%abc%' 破坏前缀顺序会失效。",
        steps: [
          "归纳五大高频失效场景：① 对索引列做函数或运算（如 DATE(created_at)、age+1=20），应改写为闭开区间范围比较；② 隐式类型转换（varchar 列的 phone 传数字 138...，等价对列加 CAST 函数）；③ 左模糊/全模糊 LIKE '%xxx'；④ 破坏最左前缀或 OR 连接未建索引的列；⑤ 两表 JOIN 字段字符集/排序规则不一致引发隐式转码。",
          "理性看待 !=、NOT IN、IS NULL：不要死背“绝对不走索引”，MySQL 基于成本决策，如果字段区分度很高、满足条件的行极少，IS NULL 依然可能走 ref。",
          "给出模糊搜索的工程替代方案：业务必须支持 '%abc%' 时，中小表尽量利用覆盖索引扫或反转字符串建前缀索引（针对后缀匹配），真正的大表全文检索直接上 Elasticsearch 或全文索引。"
        ],
        example: "经典反例与改写：WHERE YEAR(create_time) = 2025 会彻底废掉时间索引，改成 WHERE create_time >= '2025-01-01' AND create_time < '2026-01-01' 立刻恢复 range 扫描；同样 WHERE phone = 13800138000 加上单引号写成字符串即可避免隐式转码失效。"
      },
      knowledgePoints: {
        summary: "凡是破坏索引列原始有序性、无法确定 B+ 树扫描区间，或优化器评估回表成本高于全表扫描的写法，都会导致索引失效。",
        keyPoints: [
          "LIKE 模糊匹配：前缀匹配 LIKE 'abc%' 可利用 B+ 树有序性走 range 索引；左模糊 LIKE '%abc' 或全模糊 LIKE '%abc%' 破坏前缀顺序，导致索引失效（若必须全模糊，可考虑覆盖索引扫、反转字符串前缀索引或全文索引/Elasticsearch）。",
          "对索引列做函数或计算：如 WHERE YEAR(created_at) = 2024 或 WHERE age + 1 = 20，无法直接比对 B+ 树原始值；应改写为范围比较 WHERE created_at >= '2024-01-01' AND created_at < '2025-01-01'。",
          "隐式类型转换：如 varchar 类型的 phone 写成 WHERE phone = 13800138000，MySQL 会把字段转成数值 CAST(phone AS SIGNED)，等价于对索引列加函数导致失效。",
          "OR 连接非索引列：WHERE a = 1 OR d = 2（d 无索引），整体退化为全表扫描；需为 d 建索引或改写为 UNION ALL。",
          "其他高频原因：违反最左前缀、字符集/排序规则不一致（JOIN 两表 utf8mb4 与 utf8）、!= / <> / NOT IN 导致高回表比例、低区分度字段被优化器主动放弃。"
        ],
        followUps: [
          "LIKE '%abc%' 一定走全表扫描（type=ALL）吗：不一定，若 SELECT 只查索引列和主键，优化器可能走全索引扫描（type=index，Extra=Using index），虽比全表快但仍需扫完整棵二级索引。",
          "为什么 int 列和字符串比较（WHERE id = '123'）不会失效：MySQL 规则是将字符串转数值，因此是对常量 '123' 做转换，索引列 id 本身未被函数包裹。"
        ],
        pitfalls: [
          "死记“IS NULL / != / OR 一定不走索引”——实际上是否走索引由优化器基于成本决定，例如 IS NULL 在高区分度下仍可走 ref。",
          "忽略字符集不一致导致 JOIN 隐式转码，从而引发线上极难察觉的索引失效。"
        ],
        codeOrDiagram: [
          "-- 反例 (索引失效)                              -- 正例 (命中索引)",
          "WHERE name LIKE '%lan%'                        WHERE name LIKE 'lan%'",
          "WHERE DATE(create_time) = '2025-01-01'         WHERE create_time >= '2025-01-01'",
          "                                                 AND create_time <  '2025-01-02'",
          "WHERE phone = 13800138000 -- phone是varchar    WHERE phone = '13800138000'",
          "WHERE a = 1 OR unindexed_col = 2               SELECT ... WHERE a=1 UNION ALL ..."
        ].join("\n")
      }
    },
    {
      id: "db-07",
      topicId: "database",
      subtopic: "执行引擎与优化器",
      question: "数据库从接收一条 SQL 到返回结果的完整执行流程是什么？多表 JOIN 底层如何执行及通过动态规划优化连接顺序？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-17"],
      answer: {
        directAnswer: "SQL 在 Server 层依次经连接器、解析器(AST)、预处理器、代价优化器和执行器，再调 InnoDB 读写 Buffer Pool（写操作配合 Undo/Redo 与 Binlog 两阶段提交）。多表 JOIN 底层走 INLJ 或 Hash Join，并用 System R 状压 DP 按表子集算出代价最小的连接顺序。",
        steps: [
          "串清 Server 层到引擎层全链路：连接器 → 解析器(AST) → 预处理器 → 优化器(CBO) → 执行器 → InnoDB Buffer Pool；写语句额外走 WAL 两阶段提交（写 Undo → 写 Redo prepare → 写 Binlog → Redo commit）保证崩溃恢复和主从一致；顺带提一句 MySQL 8.0 因锁竞争和失效频繁已彻底移除查询缓存。",
          "讲清 JOIN 三种执行算法：被驱动表连接键有索引走 Index Nested-Loop Join（INLJ），遵循“过滤后结果集小的表驱动大表”；无索引旧版走 Block Nested-Loop（借 join_buffer 批量比对），MySQL 8.0 升级为 Hash Join 大幅提速等值连接。",
          "讲透 JOIN 顺序动态规划（CBO）：N 张表全排列达 N!，优化器把已连接的表集合作为状态 S，按子集大小从 1 到 N 递推 dp[S] = min(dp[S\\{t}] + join_cost)，剪枝淘汰高代价计划；当表数超过 optimizer_search_depth 时切换贪心避免优化本身耗时过长。"
        ],
        example: "面试官追问“小表驱动大表里的‘小表’看总行数吗？”时，准确回答：看的是经过 WHERE 条件过滤后真正参与 JOIN 的中间结果集大小；另外 LEFT JOIN 语义上默认锁定左表作驱动表，除非 WHERE 条件把它等价化成了 INNER JOIN。"
      },
      knowledgePoints: {
        summary: "SQL 依次经过连接器、词法/语法解析、预处理、基于代价的优化器与执行器，再调用存储引擎读写；多表 JOIN 通过代价模型与动态规划选出最小中间结果集的连接顺序。",
        keyPoints: [
          "Server 层执行链路：连接器（鉴权/连接管理）→ 词法与语法分析（生成 AST）→ 预处理器（校验表列权限、展开视图）→ 优化器（生成最优执行计划）→ 执行器（按计划调存储引擎接口并校验权限）。",
          "InnoDB 写链路（WAL 两阶段提交）：命中 Buffer Pool 修改内存页 → 写 Undo Log → 写 Redo Log（prepare）→ 写 Binlog → Redo Log 提交（commit），保证主从与崩溃恢复一致。",
          "多表 JOIN 底层执行方式：Index Nested-Loop Join（INLJ，驱动表逐行查被驱动表索引，优先小表驱动大表）、Block Nested-Loop（BNL，无索引时借助 join_buffer 批量比对），MySQL 8.0 引入 Hash Join 替代 BNL 处理等值无索引连接。",
          "JOIN 顺序动态规划优化：N 张表全排列有 N! 种连接顺序，优化器（System R 风格）用状态压缩 DP 自底向上计算子集最优代价 dp[S] = min(dp[S\\{t}] + join_cost)，剪枝过滤高代价分支；表过多时受 optimizer_search_depth 限制转为贪心搜索。"
        ],
        followUps: [
          "MySQL 8.0 为什么移除了查询缓存（Query Cache）：表上任何一次写操作都会使整表缓存失效，高并发写场景下缓存命中率极低且全局锁争用严重。",
          "小表驱动大表里的“小表”是指总行数少吗：不是，是指经过 WHERE 条件过滤后参与 JOIN 的结果集更小的表。"
        ],
        pitfalls: [
          "只背“解析→优化→执行”三个词，漏掉 InnoDB Buffer Pool 与两阶段提交，也说不清优化器如何决策多表 JOIN。",
          "把 LEFT JOIN 的驱动表说错：LEFT JOIN 语义固定左表为驱动表（除非 WHERE 把它等价化为 INNER JOIN）。"
        ],
        codeOrDiagram: [
          "Client -> 连接器 -> 解析器(AST) -> 预处理器 -> 优化器(CBO/JOIN DP) -> 执行器",
          "                                                                       |",
          "                                                                       v",
          "                     [Storage Engine: InnoDB Buffer Pool / B+Tree / Redo & Undo]",
          "",
          "JOIN 顺序 DP 思路:",
          "  子集大小 1 -> 2 -> ... -> N, 记录每个表子集 S 的最小估算代价(I/O + CPU)",
          "  dp[S] = min_{t in S} ( dp[S - {t}] + cost(Join(S - {t}, t)) )"
        ].join("\n")
      }
    },
    {
      id: "db-08",
      topicId: "database",
      subtopic: "慢查询排查与调优",
      question: "线上出现 SQL 慢查询的常见原因有哪些？如何使用 EXPLAIN 等工具定位并系统性优化复杂查询或性能差的表？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-9", "hl-23", "hl-25", "hl-27", "hl-29", "hl-31"],
      answer: {
        directAnswer: "慢查询排查走「慢日志抓 Top SQL → EXPLAIN/EXPLAIN ANALYZE 查计划 → 定根因 → 精准治理」闭环。根因多为缺/失效索引、大回表、深分页、filesort/临时表或锁等待；重点盯 type、key_len、rows 和 Extra，90% 靠建覆盖索引和改写 SQL 即可解决。",
        steps: [
          "采集与定位工具链：开启慢日志定位 Top SQL；用 EXPLAIN 看预估计划，MySQL 8.0.18+ 可直接跑 EXPLAIN ANALYZE 看每一步真实耗时和实际扫描行数；若计划走索引却依然很慢，立刻查 SHOW PROCESSLIST 和 SHOW ENGINE INNODB STATUS 排查行锁/MDL 锁等待或统计信息过期（ANALYZE TABLE）。",
          "EXPLAIN 核心信号解读：type 至少要达到 range 或 ref，警惕 ALL（全表）和 index（全索引树）；看 key_len 确认联合索引到底用上了几列；Extra 里看到 Using index（覆盖索引）是好信号，看到 Using filesort 或 Using temporary 必须重点治理。",
          "针对性优化手段：给高频查询建合理联合/覆盖索引消除回表与排序；深分页 LIMIT 100000, 20 改成游标分页（WHERE id > last_id）或延迟关联（先覆盖索引查主键再 JOIN 回表）；拆分大事务与复杂多表 JOIN，超大表最后再做归档冷热分离或分库分表。"
        ],
        example: "深分页延迟关联写法非常实用：`SELECT t.* FROM orders t JOIN (SELECT id FROM orders WHERE status = 1 ORDER BY id LIMIT 100000, 20) s ON t.id = s.id`，把原本 10 万次随机回表直接压成最后 20 次回表，耗时常能从秒级降到几毫秒。"
      },
      knowledgePoints: {
        summary: "慢查询排查遵循“抓取慢 SQL → EXPLAIN 看执行计划 → 区分索引/回表/排序/锁等待根因 → 精准改写与结构治理”的闭环流程。",
        keyPoints: [
          "常见根因：缺少索引或索引失效全表扫描、回表量过大、深分页（LIMIT 100000, 10）、复杂 JOIN/子查询触发 Using temporary / Using filesort、行锁/元数据锁阻塞、单表数据量过大或 Buffer Pool 命中率低。",
          "定位步骤：开启 slow_query_log（配合 pt-query-digest 聚合 Top 慢 SQL）→ 用 EXPLAIN / EXPLAIN ANALYZE 查看真实执行计划与耗时 → 必要时查 SHOW PROCESSLIST、performance_schema 定位锁等待与 I/O 瓶颈。",
          "EXPLAIN 核心关注字段：type（访问类型，至少达到 range/ref，警惕 ALL/index）、key（实际使用索引）、rows（估算扫描行数）、filtered（过滤比例）、Extra（警惕 Using filesort、Using temporary；期望 Using index / Using index condition）。",
          "高频优化手段：建合理联合/覆盖索引消除回表与 filesort；深分页改游标分页（WHERE id > last_id）或延迟关联（先查主键再 JOIN 回表）；拆分大查询、避免 SELECT *、冷热分离或分库分表。"
        ],
        followUps: [
          "如果 EXPLAIN 显示走了索引，但 SQL 依然很慢怎么办：检查扫描 rows 是否过大、是否回表严重、是否存在锁阻塞（SHOW ENGINE INNODB STATUS）、统计信息过期（ANALYZE TABLE）或磁盘 I/O 抖动。",
          "EXPLAIN ANALYZE（MySQL 8.0.18+）比普通 EXPLAIN 多了什么：会实际执行 SQL，给出每一步的真实行数、循环次数和毫秒级耗时，而非仅靠统计信息估算。"
        ],
        pitfalls: [
          "只看 EXPLAIN 的 key 非空就以为没问题，忽视了 type=index 实际是扫整棵索引树或 Extra 出现 Using filesort。",
          "一上来就提“分库分表”，忽略了 90% 的慢查询只需正确建索引和改写 SQL 即可解决。"
        ],
        codeOrDiagram: [
          "EXPLAIN 核心字段速查:",
          "  type (优->劣): system > const > eq_ref > ref > range > index > ALL",
          "  possible_keys / key : 候选索引 / 实际命中索引",
          "  key_len             : 联合索引实际生效字节数 (判断是否用全列)",
          "  rows / filtered     : 预估扫描行数 / 条件过滤后占比",
          "  Extra 信号          : Using index (覆盖,好) | Using filesort / Using temporary (警惕)",
          "",
          "-- 深分页延迟关联优化:",
          "SELECT t.* FROM orders t",
          "JOIN (SELECT id FROM orders WHERE status = 1 ORDER BY id LIMIT 100000, 20) s",
          "  ON t.id = s.id;"
        ].join("\n")
      }
    },
    {
      id: "db-09",
      topicId: "database",
      subtopic: "事务与隔离级别",
      question: "数据库事务的 ACID 特性分别如何实现？SQL 标准有哪四种隔离级别，MySQL 默认及线上最常用的是哪几种？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-6", "hl-10", "hl-16"],
      answer: {
        directAnswer: "InnoDB 中，A 靠 Undo Log 回滚，D 靠 Redo Log 预写（WAL），I 靠锁与 MVCC，C 由前三者加约束和业务共同保障。SQL 四级隔离为 RU、RC、RR、Serializable；MySQL 默认 RR，线上高并发最常在 RR 与无间隙锁、死锁更少的 RC 之间权衡。",
        steps: [
          "精准对应 ACID 与底层机制：点出 Redo Log 之所以快，是因为它是顺序追加写小日志，而直接刷脏页是 16KB 随机磁盘写；别忘了说明一致性不是靠某一个单一日志实现的，它依赖业务代码与数据库约束共同维护。",
          "对比四种隔离级别的能力：RU 啥都不防几乎不用；RC 解决脏读（每次快照读生成新 ReadView）；RR 解决脏读和不可重复读（仅首次快照读生成 ReadView，配合临键锁基本防住当前读幻读）；Serializable 读写互锁并发极差。",
          "说明线上为何常在 RR 与 RC 间取舍：MySQL 默认 RR 是历史原因（早期 Statement 格式 binlog 在 RC 下会主从不一致）；现在普遍开启 ROW 格式 binlog，很多高并发互联网业务会改成 RC，因为 RC 没有间隙锁、死锁概率显著降低、锁粒度更小吞吐更高。"
        ],
        example: "面试官常顺手问“Oracle 和 PostgreSQL 默认隔离级别也是 RR 吗？”：正好借机区分——Oracle 和 PostgreSQL 默认都是读已提交（RC），只有 MySQL InnoDB 默认是可重复读（RR）。"
      },
      knowledgePoints: {
        summary: "ACID 通过 Undo Log、Redo Log 和锁/MVCC 共同保障；InnoDB 默认可重复读（RR），而互联网高并发场景常在 RR 与读已提交（RC）间按锁竞争与一致性需求权衡。",
        keyPoints: [
          "ACID 实现机制：原子性（A）靠 Undo Log 失败回滚；持久性（D）靠 Redo Log（WAL 预写日志 + 双写缓冲）；隔离性（I）靠锁机制 + MVCC；一致性（C）是最终目标，由 A/I/D 与约束及业务逻辑共同保证。",
          "四种隔离级别：读未提交（RU）、读已提交（RC）、可重复读（RR，MySQL InnoDB 默认）、串行化（Serializable）。",
          "线上最常用选择：默认使用 RR（同一事务内多次快照读结果一致）；但不少大厂高并发业务改为 RC，因为 RC 无间隙锁、死锁概率更低、并发吞吐更高（配合 binlog_format=ROW 保证主从安全）。",
          "隔离级别越高，并发性能越低；Serializable 读写互锁，几乎不用于常规线上业务。"
        ],
        followUps: [
          "为什么早年 MySQL 默认选 RR 而不是 RC：MySQL 5.0 时代默认 Statement 格式 binlog 在 RC 下会导致主从数据不一致，RR 配合间隙锁规避了该问题。",
          "Redo Log 为什么比直接刷脏页快：Redo Log 是顺序追加写，且单条日志极小；直接刷数据页是 16KB 随机磁盘写，吞吐差一个数量级。"
        ],
        pitfalls: [
          "把隔离级别和 ACID 混为一谈，或漏说一致性（C）依赖业务层正确性而不仅是数据库机制。",
          "说错默认隔离级别：Oracle/PostgreSQL 默认是 RC，MySQL InnoDB 默认是 RR。"
        ],
        codeOrDiagram: [
          "隔离级别          | 脏读   | 不可重复读 | 幻读         | InnoDB 备注",
          "------------------+--------+------------+--------------+------------------------",
          "Read Uncommitted  | 可能   | 可能       | 可能         | 几乎不用",
          "Read Committed    | 避免   | 可能       | 可能         | 每次快照读建新 ReadView",
          "Repeatable Read   | 避免   | 避免       | 基本解决*    | MySQL 默认 (MVCC+临键锁)",
          "Serializable      | 避免   | 避免       | 避免         | 全加锁, 并发极差",
          "*注: InnoDB RR 快照读靠 MVCC, 当前读靠 Next-Key Lock 防止幻读插入"
        ].join("\n")
      }
    },
    {
      id: "db-10",
      topicId: "database",
      subtopic: "事务、MVCC 与锁",
      question: "什么是脏读、不可重复读与幻读（请举具体场景）？什么业务必须用事务？InnoDB 的 MVCC 与锁机制如何解决并发问题？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-23", "hl-24", "hl-29", "hl-30"],
      answer: {
        directAnswer: "脏读是读到未提交后来回滚的数据，不可重复读是同事务两次读同行值变了，幻读是范围查询两次行数增多。转账、下单扣库存等原子业务必须用事务。InnoDB 用 MVCC（Undo 版本链+ReadView）实现无锁快照读，用行锁和临键锁保障当前读与写入一致。",
        steps: [
          "用清晰案例区分三个异常：脏读针对“未提交”，不可重复读针对“同记录 UPDATE/DELETE”，幻读针对“范围条件下的 INSERT 新增行”。",
          "讲透 MVCC 的两大基石：每行隐藏列 trx_id 和 roll_pointer 把历史版本串成 Undo Log 版本链；快照读时拿 ReadView（活跃事务列表 m_ids、min_trx_id、max_trx_id）沿版本链找第一个对当前事务可见的版本。RC 每次 SELECT 新建 ReadView，RR 仅首次 SELECT 建一次并全程复用。",
          "讲清 InnoDB 锁体系与 RR 防幻读边界：普通 SELECT 不加锁，FOR UPDATE/DML 属于当前读才加锁；行锁细分为记录锁、间隙锁（锁开区间防插入）和临键锁（左开右闭，RR 默认）。顺带点出 RR 仍有极少数“快照读→当前读 UPDATE 新插入行→再快照读”触发幻读的特例。"
        ],
        example: "比如索引已有记录 10、20、30，RR 事务执行 SELECT * FROM t WHERE id = 20 FOR UPDATE（非唯一索引）时，InnoDB 会加临键锁锁住 (10, 20] 及后续间隙 (20, 30)，阻塞其他事务往区间里 INSERT 15 或 25，从而在当前读上拦住幻读。"
      },
      knowledgePoints: {
        summary: "脏读读到未提交数据，幻读针对范围记录数变化；InnoDB 通过 MVCC 解决普通快照读并发冲突，通过行锁、间隙锁与临键锁保障当前读与写入一致性。",
        keyPoints: [
          "三大并发问题与案例：脏读——事务 A 给账户加 100 元尚未提交，事务 B 读到新余额并据此消费，随后 A 回滚导致资金凭空出错；不可重复读——同一事务两次查同一行，期间另一事务 UPDATE 提交导致值变了；幻读——事务按范围查（如 age > 20）两次，期间另一事务 INSERT 了新记录导致行数增多。",
          "必须使用事务的场景：资金转账/支付扣款、电商下单扣库存+建订单+扣优惠券、多表强关联状态流转，凡是“要么全成功、要么全回滚”的原子业务均需事务。",
          "MVCC 核心原理：每行隐藏列 trx_id、roll_pointer 将历史版本串成 Undo Log 版本链；快照读时按 ReadView（含活跃事务列表 m_ids、min_trx_id、max_trx_id）判断版本可见性。RC 每次 SELECT 生成新 ReadView，RR 仅首次 SELECT 生成并复用。",
          "InnoDB 锁体系：按粒度分全局锁、表锁（含 MDL 元数据锁、意向锁 IS/IX）、行锁；行锁细分为记录锁（Record Lock）、间隙锁（Gap Lock，锁开区间防插入）、临键锁（Next-Key Lock，左开右闭，RR 默认行锁单位）；业务层常配版本号 CAS 实现乐观锁。"
        ],
        followUps: [
          "InnoDB 在 RR 级别下真的完全没有幻读吗：存在特例——若事务先快照读，另一事务插入提交后，当前事务对新行执行 UPDATE（当前读）会把该行 trx_id 改成自己，随后再快照读就能看到这行“幻影”。",
          "意向锁（IS/IX）的作用是什么：让后续申请表锁的事务无需逐行扫描检查是否有行锁冲突，O(1) 判断表级锁兼容性。"
        ],
        pitfalls: [
          "混淆不可重复读（侧重同一行 UPDATE/DELETE）与幻读（侧重范围条件下的 INSERT 新增行）。",
          "误以为普通 SELECT 在 RR 下会加行锁——普通 SELECT 是无锁 MVCC 快照读，只有 FOR UPDATE / LOCK IN SHARE MODE / DML 才是加锁的当前读。"
        ],
        codeOrDiagram: [
          "Undo Log 版本链 (MVCC 快照读):",
          "  当前行 (val=300, trx_id=105) --roll_ptr--> (val=200, trx_id=102) --roll_ptr--> (val=100, trx_id=98)",
          "  ReadView 规则: 若 trx_id < min_trx_id 或等于自身 -> 可见; 否则沿 roll_ptr 找历史版本",
          "",
          "RR 当前读防幻读 (索引值 10, 20, 30):",
          "  Next-Key Lock 锁住 (10, 20] + 间隙 (20, 30), 阻塞其他事务 INSERT 15 或 25"
        ].join("\n")
      }
    },
    {
      id: "db-11",
      topicId: "database",
      subtopic: "数据建模与 NoSQL",
      question: "SQL 与 NoSQL 的核心区别是什么？主键、外键与多对多关系在两类数据库中如何设计？什么场景适合选 MongoDB？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-20", "hl-24"],
      answer: {
        directAnswer: "SQL 重固定 Schema、规范化 JOIN 和强 ACID；NoSQL 用灵活模式与原生水平分片换高吞吐。多对多在 SQL 拆独立中间表，在 NoSQL 按基数选内嵌数组或引用集合。MongoDB 最适合结构多变、深嵌套的文档业务，如 CMS、商品多规格、游戏背包与海量日志。",
        steps: [
          "主键与外键的工程规范：主键非空且唯一标识一行；外键表达引用关系，但在高并发互联网系统中通常只在逻辑上保留外键字段、由应用层校验，不建数据库物理外键约束，避免级联锁死和后续分库分表受阻。",
          "两类库的多对多建模对比：关系型拆出 user_role(user_id, role_id) 中间表并建联合主键，切忌把多个 ID 拼逗号字符串塞进一列；NoSQL 按访问模式权衡——若一侧基数有限且常整体读取（如文章与标签）就直接内嵌子数组，若双向高基数无限增长（如千万粉丝/评论）必须拆独立集合引用，避免撞穿 MongoDB 16MB 单文档上限。",
          "MongoDB 适用与不适用边界：适合半结构化配置、嵌套对象、2dsphere 地理空间和快速原型迭代；虽从 4.0+ 起支持多文档 ACID 事务，但开销远大于单文档原子写，因此多表强一致财务账务依然应选关系型数据库。"
        ],
        example: "游戏后端很常见的选型对比：玩家充值流水和元宝余额强一致放 MySQL，而玩家的装备背包、任务进度这种嵌套 JSON 且每个版本频繁加字段的数据直接放 MongoDB，按 player_id 单文档原子读写既快又省改表 DDL。"
      },
      knowledgePoints: {
        summary: "SQL 强调固定表结构、强事务一致性与规范化关联；NoSQL 以灵活模式和水平扩展换取高吞吐，多对多常通过适度冗余或双向引用设计，MongoDB 尤其适合半结构化文档场景。",
        keyPoints: [
          "SQL vs NoSQL 对比：SQL 为表结构强 Schema、支持复杂 JOIN 与强 ACID，通常纵向扩容；NoSQL 包含键值（Redis）、文档（MongoDB）、列族（HBase/Cassandra）、图（Neo4j），Schema 灵活、原生易分片水平扩展，多遵循 BASE 最终一致性。",
          "主键与外键：主键（PK）非空且唯一标识每条记录；外键（FK）约束引用完整性。高并发互联网架构常在逻辑上保留外键字段，但不在 DB 层建物理外键约束，避免级联锁与分库分表障碍。",
          "多对多关系设计：关系型数据库拆出独立中间表（如 user_role(user_id, role_id) 设联合主键）；NoSQL 根据访问模式权衡——若一侧基数小且常一起读则内嵌子文档/ID 数组（如文章内嵌标签），若双向高基数则独立集合存映射或双向冗余并由应用层维护一致。",
          "MongoDB 适用场景：数据结构多变/嵌套深的业务（CMS 内容、商品多规格属性、游戏玩家背包/道具配置）、海量日志/埋点写入、地理空间（2dsphere）索引及需要快速迭代原型的场景；不适合多表强 ACID 财务账务。"
        ],
        followUps: [
          "MongoDB 现在支持多文档事务吗：MongoDB 4.0+ 副本集与 4.2+ 分片集群已支持多文档 ACID 事务，但性能开销高于单文档原子操作，建模时仍应优先通过内嵌设计让高频写落在单文档内。",
          "什么时候在 NoSQL 中不该内嵌文档：当子数组会无限增长（如千万级评论、粉丝列表，可能突破 MongoDB 16MB 单文档上限）或子实体被多处高频独立更新时，应改为引用。"
        ],
        pitfalls: [
          "把 NoSQL 简单等同于 Redis，忽略文档型（MongoDB）、列族与图数据库的各自定位。",
          "在关系型设计中直接把多个 ID 拼成逗号字符串存在一列（如 '1,2,3'），破坏第一范式且无法走索引关联。"
        ],
        codeOrDiagram: [
          "-- 关系型多对多 (标准中间表):",
          "student(id, name)  <--  student_course(student_id, course_id)  -->  course(id, title)",
          "",
          "// NoSQL (MongoDB) 多对多按读模式选型:",
          "// 1) 有限基数内嵌 (文章-标签): { _id: 1, title: '...', tags: ['mysql', 'index'] }",
          "// 2) 大基数引用/独立关系集合:   { user_id: 101, role_id: 5 }"
        ].join("\n")
      }
    },
    {
      id: "db-12",
      topicId: "database",
      subtopic: "SQL 实战手写",
      question: "【SQL 实战】给定员工表 employee(id, name, salary)，如何查询薪水排名第二高的员工信息？（需处理并列第一与不足两档的边界）",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-23"],
      answer: {
        directAnswer: "不能直接 ORDER BY LIMIT 1 OFFSET 1，否则并列第一时会误返第一名。MySQL 8.0+ 首选用窗口函数 DENSE_RANK() OVER (ORDER BY salary DESC) 取 rk = 2，兼容并列第二；MySQL 5.7 可用子查询先 DISTINCT salary 取第二高值，再外层反查完整员工行。",
        steps: [
          "优先给出 MySQL 8.0 窗口函数解法：子查询算出 DENSE_RANK() OVER (ORDER BY salary DESC) AS rk，外层 SELECT id, name, salary WHERE rk = 2；既跳过并列第一，又能把所有并列第二的员工完整查出来。",
          "给出 MySQL 5.7 兼容解法与空值兜底：WHERE salary = (SELECT DISTINCT salary FROM employee ORDER BY salary DESC LIMIT 1 OFFSET 1)；若题目要求不足两档薪资时显式返回一行 NULL，可在外层套标量子查询或 IFNULL(..., NULL)。",
          "顺带区分三个窗口排名函数并做推广：对 [100, 100, 90]，ROW_NUMBER 是 [1,2,3]，RANK 是 [1,1,3]，只有 DENSE_RANK 是 [1,1,2]；若追问每个部门分别找第 N 高，只需加上 PARTITION BY dept_id 并改 WHERE rk = N。"
        ],
        example: "用数据 [100, 100, 90, 90] 验算：直接 LIMIT 1 OFFSET 1 错返 100，RANK() 跳号根本没有 rk=2，只有 DENSE_RANK() 给 90 标上 rk=2，能精准返回两位薪资为 90 的员工完整信息。"
      },
      knowledgePoints: {
        summary: "首选窗口函数 DENSE_RANK() 或先对 salary 去重再反查整行，既能正确处理并列第一，也能一次返回所有并列第二高的员工。",
        keyPoints: [
          "基础版局限：直接 ORDER BY salary DESC LIMIT 1 OFFSET 1 若存在两名并列第一（如 100, 100, 90），会错误返回 100。",
          "推荐写法一（MySQL 8.0+ 窗口函数）：用 DENSE_RANK() OVER (ORDER BY salary DESC) 给相同薪资同排名且不跳号，外层筛选 rk = 2，可直接返回完整员工行并兼容多个并列第二。",
          "推荐写法二（兼容 MySQL 5.7）：子查询先 SELECT DISTINCT salary ORDER BY salary DESC LIMIT 1 OFFSET 1 取出第二高薪资，再在外层 WHERE salary = (...) 查员工信息。",
          "空值兜底：若题目像 LeetCode 176 要求“不存在第二高时返回 NULL”，可在最外层套 SELECT (...) AS SecondHighestSalary 或 IFNULL(..., NULL)。"
        ],
        followUps: [
          "ROW_NUMBER()、RANK() 和 DENSE_RANK() 的区别：对 [100, 100, 90]，三者排名依次为 [1,2,3]、[1,1,3]、[1,1,2]；求“第二高薪资”应选 DENSE_RANK。",
          "如何推广到求第 N 高薪资，且每个部门分别求第二高：把 OVER (ORDER BY salary DESC) 改为 OVER (PARTITION BY dept_id ORDER BY salary DESC) 并筛选 rk = N。"
        ],
        pitfalls: [
          "忘记对 salary 去重，导致并列第一时返回错误结果。",
          "直接把 LIMIT 1 OFFSET 1 写在只查 salary 的语句里，却没按题目要求返回完整员工信息（id, name, salary）。"
        ],
        codeOrDiagram: [
          "-- 解法1: 窗口函数 (MySQL 8.0+, 推荐, 自动处理并列)",
          "SELECT id, name, salary",
          "FROM (",
          "  SELECT id, name, salary,",
          "         DENSE_RANK() OVER (ORDER BY salary DESC) AS rk",
          "  FROM employee",
          ") t",
          "WHERE rk = 2;",
          "",
          "-- 解法2: 去重子查询 (兼容 MySQL 5.7)",
          "SELECT id, name, salary",
          "FROM employee",
          "WHERE salary = (",
          "  SELECT DISTINCT salary",
          "  FROM employee",
          "  ORDER BY salary DESC",
          "  LIMIT 1 OFFSET 1",
          ");"
        ].join("\n")
      }
    },
    {
      id: "db-13",
      topicId: "database",
      subtopic: "SQL 实战手写",
      question: "【SQL 实战】给定访问记录表 user(id, user_id, time)，如何统计最近一个月每天的 DAU（日活跃用户数）？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-27"],
      answer: {
        directAnswer: "统计近一个月每日 DAU 抓牢三点：必须用 COUNT(DISTINCT user_id) 去重避免算成 PV；WHERE 用半开区间 time >= CURDATE() - INTERVAL 29 DAY AND time < CURDATE() + INTERVAL 1 DAY 保住 time 索引（禁写 DATE(time)）；再按 DATE(time) 分组排序。",
        steps: [
          "先确认口径并写出索引友好的 WHERE：和面试官确认“最近一个月”是近 30 天还是上个自然月以及时区；过滤条件保持 time 列裸露走 B+ 树 range 扫描。",
          "去重聚合与零活跃日补齐：SELECT DATE(time) AS dt, COUNT(DISTINCT user_id) AS dau FROM user WHERE ... GROUP BY DATE(time) ORDER BY dt；若要求 0 活跃的日期也不能缺行，用日期维表或递归 CTE 生成连续 30 天再 LEFT JOIN 并 COALESCE(dau, 0)。",
          "亿级日志性能优化延伸：线上大表直接跑 COUNT(DISTINCT) 很重，数据库侧可建 (time, user_id) 联合索引走覆盖索引，架构侧可离线按天预聚合，实时大盘则用 Redis HyperLogLog（允许极小误差极省内存）或 Bitmap 统计。"
        ],
        example: "标准查询模板里写 `WHERE time >= CURDATE() - INTERVAL 29 DAY AND time < CURDATE() + INTERVAL 1 DAY` 而不是 `WHERE DATE(time) >= ...`，仅这一处细节就能避免千万级日志表全表扫描，是面试官重点看的 SQL 工程素养。"
      },
      knowledgePoints: {
        summary: "用 WHERE 范围过滤最近 30 天（不包裹时间列以保索引），按 DATE(time) 分组并用 COUNT(DISTINCT user_id) 去重统计每日活跃人数。",
        keyPoints: [
          "核心聚合逻辑：同一用户一天可能有多条登录/访问日志，必须用 COUNT(DISTINCT user_id) 去重，而非 COUNT(*)。",
          "时间过滤索引优化：WHERE time >= CURDATE() - INTERVAL 30 DAY（或 DATE_SUB(CURDATE(), INTERVAL 1 MONTH)）且 < CURDATE() + INTERVAL 1 DAY；切忌写成 WHERE DATE(time) >= ...，否则 time 字段索引失效。",
          "自然日 vs 近 30 天：面试时先确认“最近一个月”是近 30 天（含今天）还是上一个自然月，以及时区口径。",
          "补零与扩展：如果某天 0 活跃记录，直接 GROUP BY 会缺失该日期行，需要用日期维表（或递归 CTE 生成连续 30 天）LEFT JOIN 结果表并用 COALESCE(dau, 0) 补零。"
        ],
        followUps: [
          "如果该表每天有上亿条日志，直接 COUNT(DISTINCT user_id) 会很慢怎么优化：提前建联合索引 (time, user_id) 走松散/覆盖索引，或离线按天预聚合，实时场景可用 Redis HyperLogLog / Bitmap 统计 DAU。",
          "如何顺便算出近 30 天的次日留存率：把每日去重 (dt, user_id) 临时表自连接，条件为 t2.user_id = t1.user_id AND t2.dt = DATE_ADD(t1.dt, INTERVAL 1 DAY)。"
        ],
        pitfalls: [
          "写成 COUNT(user_id) 漏掉 DISTINCT，算成的是日 PV 而非 DAU。",
          "在 WHERE 子句对 time 列使用 DATE(time) 或 DATE_FORMAT(time, ...)，导致时间索引彻底失效。"
        ],
        codeOrDiagram: [
          "-- 标准写法: 统计近 30 天每日 DAU (可命中 time 索引)",
          "SELECT",
          "  DATE(time) AS dt,",
          "  COUNT(DISTINCT user_id) AS dau",
          "FROM user",
          "WHERE time >= CURDATE() - INTERVAL 29 DAY",
          "  AND time <  CURDATE() + INTERVAL 1 DAY",
          "GROUP BY DATE(time)",
          "ORDER BY dt ASC;"
        ].join("\n")
      }
    },
    {
      id: "db-14",
      topicId: "database",
      subtopic: "SQL 实战手写",
      question: "【SQL 实战】如何在员工表中查出所有重名的员工姓名及各自重复次数？WHERE 与 HAVING 的区别是什么？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-30"],
      answer: {
        directAnswer: "查重名直接写 GROUP BY name HAVING COUNT(*) > 1（并先 WHERE name IS NOT NULL 排空）。WHERE 与 HAVING 核心差在执行时机：WHERE 在分组前滤原始行、可用索引且不能写聚合函数；HAVING 在分组聚合后滤分组，用于筛选 COUNT/SUM 等聚合结果。",
        steps: [
          "写出标准分组聚合与空值防护：加上 WHERE name IS NOT NULL 防止多条脏 NULL 记录被 GROUP BY 归到一组误算成重名；如果面试官进一步要求返回所有重名员工的完整明细行（含 id、薪资），改用窗口函数 COUNT(*) OVER (PARTITION BY name) > 1 或 WHERE name IN (...) 子查询。",
          "背清 SQL 逻辑执行顺序：FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT，这就直接解释了为什么 WHERE 里写 COUNT(*) > 1 会语法报错。",
          "点出性能与 COUNT 细节：能放 WHERE 的行级过滤绝不放 HAVING，否则会先把无关数据全部分组聚合再丢弃；同时明确 COUNT(*) 和 COUNT(1) 计入 NULL 且在 InnoDB 下等价优化，COUNT(col) 则跳过 NULL。"
        ],
        example: "例如表里有两条 name 为 NULL 的脏数据、三条 '张三'、一条 '李四'：不写 WHERE name IS NOT NULL 会把 NULL 也当成重复 2 次的姓名输出，加上空值过滤就能精准只输出 ('张三', 3)。"
      },
      knowledgePoints: {
        summary: "按 name 分组后用 HAVING COUNT(*) > 1 过滤出重复分组；WHERE 在分组前过滤原始行，HAVING 在分组聚合后过滤分组。",
        keyPoints: [
          "标准聚合写法：SELECT name, COUNT(*) AS dup_cnt FROM employee GROUP BY name HAVING COUNT(*) > 1 ORDER BY dup_cnt DESC;。",
          "SQL 逻辑执行顺序：FROM → JOIN → WHERE → GROUP BY → HAVING → SELECT → DISTINCT → ORDER BY → LIMIT。因此 WHERE 不能使用聚合函数，聚合条件必须写在 HAVING。",
          "若需返回所有重名员工的完整行记录（含 id、部门等）：可通过 WHERE name IN (SELECT name FROM employee GROUP BY name HAVING COUNT(*) > 1) 或窗口函数 COUNT(*) OVER (PARTITION BY name) > 1 实现。",
          "空值细节：若 name 允许为 NULL，GROUP BY 会把所有 NULL 归为同一组；通常应先加 WHERE name IS NOT NULL 排除异常空数据。"
        ],
        followUps: [
          "COUNT(*)、COUNT(1) 和 COUNT(col) 有什么区别：COUNT(*) 和 COUNT(1) 统计全部行数（含 NULL，InnoDB 对两者做了同等优化）；COUNT(col) 会跳过 col 为 NULL 的行。",
          "能在 WHERE 里过滤的条件写在 HAVING 里有什么坏处：会先把无关数据全部分组聚合再丢弃，无法利用 WHERE 阶段索引过滤，性能明显变差。"
        ],
        pitfalls: [
          "把聚合条件误写到 WHERE 中（如 WHERE COUNT(*) > 1），直接触发 SQL 语法报错。",
          "忘记排除 name IS NULL，导致多条脏数据被统计成“重名”。"
        ],
        codeOrDiagram: [
          "-- 1) 查重名及重复次数",
          "SELECT name, COUNT(*) AS dup_cnt",
          "FROM employee",
          "WHERE name IS NOT NULL",
          "GROUP BY name",
          "HAVING COUNT(*) > 1",
          "ORDER BY dup_cnt DESC;",
          "",
          "-- 2) 若需返回所有重名员工完整明细 (MySQL 8.0+)",
          "SELECT id, name, salary",
          "FROM (",
          "  SELECT id, name, salary,",
          "         COUNT(*) OVER (PARTITION BY name) AS cnt",
          "  FROM employee",
          "  WHERE name IS NOT NULL",
          ") t",
          "WHERE cnt > 1;"
        ].join("\n")
      }
    },
    {
      id: "db-15",
      topicId: "database",
      subtopic: "SQL 实战手写",
      question: "【SQL 实战】学生表与课程表按 class_id 做多表 JOIN 及综合查询怎么写？INNER / LEFT JOIN 以及 ON 与 WHERE 的过滤时机有何区别？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-16", "hl-28"],
      answer: {
        directAnswer: "只取匹配行用 INNER JOIN，保留左表全量行用 LEFT JOIN，查未选课学生用 LEFT JOIN 配 WHERE c.class_id IS NULL 反连接。核心陷阱是 LEFT JOIN 的右表条件：放 ON 在连接前过滤且保留左表未匹配行，放 WHERE 则会筛掉 NULL 行，退化成 INNER JOIN。",
        steps: [
          "明确 ON 与 WHERE 的结果差异：比如查所有学生及其“启用状态”的课程，必须写 LEFT JOIN course c ON s.class_id = c.class_id AND c.status = 1；若把 c.status = 1 挪到 WHERE，没课或课程停用的学生都会被错误丢弃。",
          "掌握三类高频综合写法：① 反连接查未选课学生用 LEFT JOIN ... WHERE c.class_id IS NULL；② 按课程统计学生人数必须用 COUNT(s.student_id) 而不是 COUNT(*)，否则 0 人课程因为保留了 1 条 NULL 行会被错算成 1；③ 条件聚合用 SUM(CASE WHEN score >= 60 THEN 1 ELSE 0 END)，每班 Top-K 用 ROW_NUMBER() OVER (PARTITION BY class_id ORDER BY score DESC)。",
          "补齐性能与数据放大避坑：被驱动表的关联键（class_id）必须建索引且两表类型与字符集严格一致；一对多 JOIN 后千万别直接 SUM 主表字段，否则主表金额会被右表多行重复放大，应先子查询聚合再 JOIN。"
        ],
        example: "假设课程“编译原理”有 0 名学生选课，执行 `SELECT c.course_name, COUNT(*) FROM course c LEFT JOIN student s ON c.class_id = s.class_id GROUP BY c.class_id` 会错把人数算成 1；改成 `COUNT(s.student_id)` 才会因为跳过 NULL 准确返回 0。"
      },
      knowledgePoints: {
        summary: "多表关联需按“是否保留未匹配主表行”选择 INNER 或 LEFT JOIN，并牢记 LEFT JOIN 中右表过滤条件放 ON 与放 WHERE 会产生截然不同的结果集。",
        keyPoints: [
          "JOIN 类型选型：INNER JOIN 只返回两表匹配行；LEFT JOIN 保留左表全量行，右表无匹配字段补 NULL；查“未选课的学生”用反连接 LEFT JOIN ... WHERE c.class_id IS NULL。",
          "ON 与 WHERE 的关键陷阱：LEFT JOIN 时，右表条件写在 ON 中（如 ON s.class_id = c.class_id AND c.status = 1）会在连接前过滤右表，左表未匹配行仍保留；若写在 WHERE c.status = 1 中，NULL 行会被过滤掉，实质退化为 INNER JOIN。",
          "高频综合查询模板：按课程统计选课人数（LEFT JOIN + COUNT(s.id)，注意不能用 COUNT(*) 否则 0 人课程会被算成 1）、条件聚合（SUM(CASE WHEN score >= 60 THEN 1 ELSE 0 END)）、每班成绩 Top-K（ROW_NUMBER() OVER (PARTITION BY class_id ORDER BY score DESC)）。",
          "关联索引规范：确保被驱动表的关联键（如 course.class_id）建有索引，且两表关联字段数据类型与字符集完全一致。"
        ],
        followUps: [
          "LEFT JOIN 查每个课程的学生数，为什么 COUNT(*) 会出错：当某课程没有学生时，LEFT JOIN 仍会生成 1 条右表全 NULL 的行，COUNT(*) 返回 1，必须用 COUNT(s.student_id) 才会正确返回 0。",
          "多表关联时 EXISTS 和 IN 如何选择：外表小、内表大且内表连接列有索引时 EXISTS 往往更好；内表结果集很小则 IN 更优（MySQL 8.0 优化器大多会自动半连接优化，但仍需以 EXPLAIN 为准）。"
        ],
        pitfalls: [
          "在 LEFT JOIN 的 WHERE 中直接对右表列做等值判断，无意把左连接变成了内连接。",
          "关联字段未加索引或一对多 JOIN 后直接 SUM 主表金额，导致主表数据被重复放大计算。"
        ],
        codeOrDiagram: [
          "-- 1) 学生关联课程 (保留无课学生, 仅匹配启用状态课程)",
          "SELECT s.student_id, s.name, c.course_name",
          "FROM student s",
          "LEFT JOIN course c",
          "  ON s.class_id = c.class_id AND c.status = 1;",
          "",
          "-- 2) 查未分配/无对应课程的学生 (Anti-Join)",
          "SELECT s.student_id, s.name",
          "FROM student s",
          "LEFT JOIN course c ON s.class_id = c.class_id",
          "WHERE c.class_id IS NULL;",
          "",
          "-- 3) 统计每个课程的学生数 (注意用 COUNT(s.student_id) 防 0 误算为 1)",
          "SELECT c.class_id, c.course_name, COUNT(s.student_id) AS stu_cnt",
          "FROM course c",
          "LEFT JOIN student s ON c.class_id = s.class_id",
          "GROUP BY c.class_id, c.course_name;"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
