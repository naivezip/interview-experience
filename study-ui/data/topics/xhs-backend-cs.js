(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "xhs-be-01",
      topicId: "database",
      subtopic: "索引分类与联合索引实战排查",
      question: "MySQL 索引如何分类？为什么采用 B+ 树？唯一索引是否允许插入多个 NULL？联合索引失效如何在实战中排查而不是死背口诀？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-1", "xhs-2", "xhs-8", "xhs-20"],
      answer: {
        directAnswer: "物理上分聚簇索引（主键叶子存整行）和二级索引，逻辑上分主键、唯一、普通、联合、前缀和全文索引。InnoDB 选 B+ 树是靠 16KB 高扇出将千万级查询压到 3 层 I/O 且支持范围有序扫描。唯一索引允许多个 NULL（因 NULL != NULL）。排查联合索引失效不能死背口诀，要结合版本、数据分布和 EXPLAIN 实测。",
        steps: [
          "明确口径：区分 InnoDB 物理存储分类（聚簇/二级）与逻辑用途分类，点出 B+ 树矮树高与范围有序优势。",
          "解释唯一索引与 NULL：SQL 语义下 NULL 表示未知且 NULL != NULL，因此 InnoDB 唯一索引允许多行写入 NULL（联合唯一索引只要任一列为 NULL 同样放行）。",
          "按四步法排查索引失效：① 看最左前缀是否连续；② 查列上函数/运算/隐式类型转换/前导 %；③ 看范围条件后列是否退化及 OR 是否缺索引；④ 用 EXPLAIN 验证优化器是否因回表成本过高主动放弃索引。"
        ],
        example: "反例：varchar 列 phone 上写 WHERE phone = 13800138000，MySQL 会把字符串列隐式转浮点导致索引失效；联合索引 (a,b,c) 查 WHERE a=1 AND b>10 AND c=2，a、b 走索引定位，c 仅能用于索引下推（ICP）过滤。字节一面明确提醒：必须贴合真实 SQL 和 EXPLAIN 的 type/key/key_len/Extra 讲解，切忌死背口诀。"
      },
      knowledgePoints: {
        summary: "索引选 B+ 树本质是降磁盘随机 I/O；唯一索引允许多个 NULL；索引是否生效最终由优化器成本模型决定，必须以 EXPLAIN 为准。",
        keyPoints: [
          "物理 vs 逻辑分类：聚簇索引每表仅一棵（主键 -> 非空唯一索引 -> 隐藏 6B row_id）；二级索引查询若非覆盖索引，需拿主键回表查聚簇索引。",
          "B+ 树优势：非叶子节点只存 Key 和页指针，单 16KB 页可存约 1170 个指针，3 层支撑约 2000 万行；所有数据在叶子层且双向链表相连，范围扫描与排序极稳。",
          "唯一索引与多个 NULL：InnoDB 将 NULL 视为彼此不等，若业务需要“空值也唯一”，需用默认空串/占位值，或在 MySQL 8.0 建函数索引 COALESCE(col, '')。",
          "常见失效与版本边界：列上函数/算术运算、字符串列传数字隐式转换、LIKE '%abc'、非全索引列 OR、违反最左前缀（MySQL 8.0 对低基数前导列支持 Index Skip Scan 例外）；以及回表比例过高（常超过约 20%~30%）时优化器主动选全表扫描。",
          "EXPLAIN 核心字段：重点看 type（const/eq_ref/ref/range 优于 index/ALL）、key（实际命中）、key_len（算出联合索引到底用到第几列）、rows 和 Extra（Using index 覆盖索引 / Using index condition 索引下推）。"
        ],
        followUps: [
          "联合索引 (a, b, c) 查询 WHERE a = 1 AND b >= 10 AND c = 2，c 能走索引定位吗？答：对于 b = 10 这条精确边界 c 有序可利用，但对 b > 10 部分 c 无序无法用于 B+ 树范围界定，不过 MySQL 5.6+ 会开启 ICP 在存储引擎层用 c 提前过滤减少回表。",
          "为什么 EXPLAIN 里 possible_keys 有索引但 key 为 NULL？答：通常是优化器根据统计信息估算走二级索引回表的随机 I/O 成本高于顺序全表扫描，或统计信息过期（可 ANALYZE TABLE 或评估覆盖索引）。"
        ],
        pitfalls: [
          "把“索引失效”背成死口诀（如武断地说“OR / != / NOT IN 一定不走索引”），忽略覆盖索引、高选择性以及 MySQL 8.0 Skip Scan 带来的例外。",
          "联合唯一索引 (user_id, biz_key) 某列允许 NULL，导致线上插入多条 (100, NULL) 脏数据却以为唯一约束会拦住。"
        ],
        codeOrDiagram: [
          "EXPLAIN 实战排查四步法：",
          "1. 检查最左前缀 -> key_len 判断联合索引 (a,b,c) 实际命中了几列",
          "2. 检查列操作   -> 避免 DATE(created_at)=...、col+1=10、varchar=int 隐式转换",
          "3. 检查范围与OR -> > / < 阻断后续列定位；OR 两侧必须均有索引才可能走 index_merge",
          "4. 检查成本估算 -> 回表行数占比过大时优化器宁选 ALL；改覆盖索引 (Using index) 可破局"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-02",
      topicId: "database",
      subtopic: "索引代价与事务内读写可见性",
      question: "MySQL 建索引有什么空间与性能代价？应该给哪些字段建索引？同一事务内先 INSERT 再 SELECT，在 COMMIT 之前能读到刚插入的数据吗？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-21"],
      answer: {
        directAnswer: "给每个字段建索引不会变快，反而带来磁盘膨胀、挤占 Buffer Pool、DML 写放大与页分裂以及优化器选错计划的代价；应优先给高基数、高频过滤排序列建联合/覆盖索引。同一事务内先 INSERT 再 SELECT，COMMIT 前一定能读到，因为 InnoDB MVCC ReadView 第一条规则就是本事务 trx_id 直接可见。",
        steps: [
          "拆解索引代价：存储空间膨胀、Buffer Pool 缓存页被挤占、DML 写放大（二级索引维护与页分裂）、以及过多候选索引拉高优化器解析与选型风险。",
          "给出选列原则：高基数高选择性、高频 WHERE/JOIN/ORDER BY 列优先；联合索引把等值高区分度列放前面；避免给低区分度枚举（如性别）或高频变动长文本建索引。",
          "讲清事务内读写可见性：InnoDB 每行记录含隐藏列 DB_TRX_ID，MVCC ReadView 判断规则第一条就是 DB_TRX_ID == creator_trx_id 直接可见，因此未 COMMIT 时本事务自己读得到，其他事务按隔离级别（RC/RR）读不到。"
        ],
        example: "SQL 验证（RR 隔离级别）：BEGIN; INSERT INTO orders(id, user_id) VALUES (9001, 42); SELECT * FROM orders WHERE id = 9001; -- COMMIT 前本事务立即返回 9001（因该行 DB_TRX_ID 等于当前事务 ID），而并发的另一个事务此时查询返回空。"
      },
      knowledgePoints: {
        summary: "索引是“以空间和写入换查询”，必须克制且精准建模；同一事务内未提交修改对自身必然可见（DB_TRX_ID == creator_trx_id）。",
        keyPoints: [
          "建索引的四大代价：① 磁盘空间成倍增长（二级索引含索引列 + 主键值）；② Buffer Pool 内存命中率下降，挤占热数据页；③ 写性能退化（每次 INSERT/UPDATE/DELETE 需同步更新所有相关 B+ 树，随机写触发页分裂与 Change Buffer 合并）；④ 优化器评估索引成本上升且更易选错索引。",
          "科学建索引原则：单表索引建议控制在 5 个以内；用联合索引覆盖多组合查询并避免冗余前缀（有 (a,b) 就别单建 (a)）；长字符串可用前缀索引（注意前缀索引无法用于 ORDER BY 和覆盖索引）。",
          "MVCC ReadView 四条可见性判定：① trx_id == creator_trx_id（本事务改的，可见）；② trx_id < min_trx_id（生成视图前已提交，可见）；③ trx_id >= max_trx_id（未来事务，不可见）；④ 在区间内且不在活跃列表 m_ids 中（已提交，可见），否则顺着 DB_ROLL_PTR 找 Undo Log 旧版本。",
          "原子性与一致性视角：若本事务先 INSERT 后自己在提交前读不到，事务内“读己之所写（Read Your Own Writes）”语义就会被破坏，复杂业务逻辑根本无法编写。"
        ],
        followUps: [
          "二级索引更新太慢，InnoDB 有什么底层优化？答：Change Buffer（写缓冲）。对于非唯一二级索引，若目标数据页不在 Buffer Pool，InnoDB 先把变更记入 Change Buffer 避免随机读盘，待后续该页读入内存时再 Merge；唯一索引因为必须判重，无法使用 Change Buffer。",
          "如果在同一事务里先 INSERT，再 ROLLBACK，写入的数据页怎么恢复？答：依靠插入时同步记录的 Insert Undo Log，回滚时定位并物理删除对应记录，并释放事务持有的锁。"
        ],
        pitfalls: [
          "只答出“占磁盘、写变慢”，忽略了 Buffer Pool 缓存污染、唯一索引无法走 Change Buffer 以及优化器成本估算开销。",
          "混淆了“本事务可读”与“其他事务可读”，误以为只有 COMMIT 之后连自己都才能 SELECT 到。"
        ],
        codeOrDiagram: [
          "同一事务内 ReadView 可见性检查：",
          "Txn T1 (trx_id = 105):",
          "  1. BEGIN;",
          "  2. INSERT row(id=9001)  --> 行隐藏列 DB_TRX_ID = 105 (尚在 Buffer Pool + Undo/Redo)",
          "  3. SELECT id=9001       --> ReadView.creator_trx_id(105) == DB_TRX_ID(105) => 直接可见!",
          "Txn T2 (trx_id = 106, RR):",
          "  SELECT id=9001          --> 105 在 m_ids(活跃未提交列表) 中 => 不可见 (防脏读)"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-03",
      topicId: "database",
      subtopic: "事务隔离级别与幻读边界",
      question: "MySQL InnoDB 有哪四种事务隔离级别？默认的可重复读（RR）能彻底解决幻读吗？快照读与当前读的边界在哪里？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-1", "xhs-2", "xhs-24"],
      answer: {
        directAnswer: "MySQL InnoDB 有读未提交、读已提交、可重复读（RR，默认）和串行化四种隔离级别。RR 大幅缓解但不能彻底解决幻读：纯快照读靠事务级 MVCC ReadView 防幻读，纯当前读靠 Next-Key Lock 锁记录与间隙防插入；一旦事务内先快照读、再通过当前读 UPDATE 修改了其他事务新提交的行，后续快照读就会看到幻影行。",
        steps: [
          "按标准对比四种级别：RU 允许脏读；RC 每次快照读新建 ReadView 消除脏读但有不可重复读；RR 首次快照读固定 ReadView；Serializable 读写加共享/排他锁。",
          "说明 RR 防幻读的双机制：快照读（普通 SELECT）依赖 MVCC 版本链；当前读（FOR UPDATE / UPDATE / DELETE）依赖 Next-Key Lock（行锁 + 间隙锁）阻止并发插入。",
          "直接指出 RR 无法彻底解决幻读的两个经典边界：快照读后接当前读 UPDATE（把新行 DB_TRX_ID 改成自己），以及快照读后直接执行 FOR UPDATE 当前读。"
        ],
        example: "RR 幻读复现时序：T1 开启事务后 SELECT * FROM t WHERE id > 5（快照读为空）-> T2 INSERT id=6 并 COMMIT -> T1 执行 UPDATE t SET val=1 WHERE id > 5（当前读命中并更新 id=6，DB_TRX_ID 变为 T1）-> T1 再次普通 SELECT，id=6 凭空出现！"
      },
      knowledgePoints: {
        summary: "InnoDB RR 用 MVCC 护快照读、用 Next-Key Lock 护当前读，但两者混用时仍存在幻读缝隙，必须业务侧尽早加当前读锁规避。",
        keyPoints: [
          "四种级别核心差异：RU（无视图，直接读最新）；RC（每条 SELECT 语句生成新 ReadView，仅行锁无 Gap Lock，互联网大厂如阿里/字节常改用 RC 减少死锁）；RR（事务内首次普通 SELECT 生成 ReadView 并复用，加 Next-Key Lock）；Serializable（普通 SELECT 隐式加 LOCK IN SHARE MODE）。",
          "快照读 vs 当前读：普通 SELECT 走快照读不加锁（性能高）；SELECT ... FOR UPDATE / LOCK IN SHARE MODE、INSERT、UPDATE、DELETE 均走当前读，读取最新已提交版本并加锁。",
          "Next-Key Lock 锁区间：锁住记录本身及前面开区间，如 (5, 10]，防止并发事务在区间内插入新行；但在唯一索引等值查询命中时，Next-Key Lock 会退化为纯 Record Lock 减少锁冲突。",
          "工程规避方式：若事务内后续要基于查询结果修改数据，开篇就直接用 SELECT ... FOR UPDATE 走当前读锁住范围，不要先快照读再写。"
        ],
        followUps: [
          "为什么很多互联网大厂把 MySQL 隔离级别从默认 RR 调成 RC？答：RC 下没有间隙锁（Gap Lock），大大降低了高并发插入场景的死锁概率和锁等待；同时配合 Binlog ROW 格式已不再依赖 RR 来保证主从同步一致性。",
          "RR 下 UPDATE 的 WHERE 条件没命中索引会发生什么？答：会触发全表扫描，InnoDB 会给聚簇索引上的每一条记录及所有间隙加上 Next-Key Lock，效果等价于锁整张表，极易引发线上雪崩。"
        ],
        pitfalls: [
          "直接回答“MySQL RR 通过 MVCC 彻底解决了幻读”——这是面试官最喜欢追问扣分的错误结论，漏掉了 Next-Key Lock 和混用读写边界。",
          "没有先限定 MySQL InnoDB 引擎，把 SQL-92 理论标准（RR 允许幻读）与 InnoDB 具体实现混为一谈。"
        ],
        codeOrDiagram: [
          "隔离级别      | 脏读 | 不可重复读 | 幻读(InnoDB) | ReadView 生成时机",
          "--------------+------+------------+--------------+-------------------",
          "RU (读未提交) | 有   | 有         | 有           | 不用 ReadView",
          "RC (读已提交) | 无   | 有         | 有           | 每条 SELECT 新建",
          "RR (可重复读) | 无   | 无         | 混用时仍有   | 首次 SELECT 固定",
          "Serializable  | 无   | 无         | 无           | 加锁串行执行",
          "",
          "RR 幻读缝隙: T1(快照读) -> T2(INSERT+COMMIT) -> T1(UPDATE当前读改trx_id) -> T1(快照读看到新行!)"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-04",
      topicId: "database",
      subtopic: "Undo Log / Redo Log / Binlog 与两阶段提交",
      question: "MySQL 中 Undo Log、Redo Log 和 Binlog 的核心职责与底层区别是什么？为什么提交事务必须用两阶段提交（2PC）？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-24"],
      answer: {
        directAnswer: "千万别记反：Redo Log 是 InnoDB 循环写的物理日志，按 WAL 记“页的新值”保崩溃恢复和持久性 D；Undo Log 是 InnoDB 逻辑日志，记反向操作和旧版本链保回滚（原子性 A）与 MVCC（隔离性 I）；Binlog 是 Server 层追加写的逻辑日志，管主从同步与归档。两阶段提交保证 Redo 与 Binlog 崩溃时一致。",
        steps: [
          "用一句话死锁记忆防记反：Redo（重做）保持久，防掉电丢已提交数据；Undo（撤销）保回滚与 MVCC，存旧版本；Binlog（归档）做主从同步与备份恢复。",
          "讲清三者底层属性：Redo Log 属于 InnoDB、固定大小循环写（ib_logfile）、物理页偏移量变更；Undo Log 属于 InnoDB、记录逻辑逆操作并在无活跃 ReadView 时由 Purge 线程清理；Binlog 属于 Server 层、追加写可切换文件、有 ROW/STATEMENT/MIXED 三种格式。",
          "推导两阶段提交（2PC）必要性：把 Redo 写入拆成 Prepare -> 写 Binlog -> Commit；崩溃恢复时，若 Redo 处于 Prepare 且 Binlog 完整存在则自动提交，否则回滚，彻底杜绝主库与从库数据漂移。"
        ],
        example: "美团一面真实凉经反例（#24）：候选人八股生疏把 Undo Log 和 Redo Log 作用说反直接丢分。推演 2PC 反证：若先写完 Redo 再写 Binlog，中间宕机导致主库恢复出新数据、但 Binlog 缺失，从库永远少这条更新；反之先写 Binlog 再写 Redo 中间宕机，主库回滚而从库多出一条脏更新。"
      },
      knowledgePoints: {
        summary: "Redo 管持久（WAL 物理循环写），Undo 管回滚与 MVCC（逻辑版本链），Binlog 管复制与归档（Server 层追加写），2PC 锁死两者崩溃一致性。",
        keyPoints: [
          "Redo Log 与 WAL（Write-Ahead Logging）：修改数据时先改内存 Buffer Pool 脏页并顺序写 Redo Log，避免每次事务都随机刷盘；刷盘策略由 innodb_flush_log_at_trx_commit 控制，生产强一致“双 1 配置”将其与 sync_binlog 均设为 1。",
          "Undo Log 双重职责：① 事务 ROLLBACK 时按逻辑逆操作恢复（INSERT 对应 DELETE，UPDATE 对应反向 UPDATE）；② 每行记录的 DB_ROLL_PTR 指向 Undo Log 形成历史版本链，支撑 MVCC 无锁快照读。",
          "Binlog 三种格式：STATEMENT 记录原始 SQL（体积小但 now()/rand() 可能导致主从不一致）；ROW 记录每行变更前后镜像（默认且最安全，但大批量更新日志量大）；MIXED 自动混合。",
          "两阶段提交恢复规则：重启扫描处于 Prepare 状态的 Redo Log，拿其中的 XID 去校验 Binlog 是否已完整落盘——Binlog 完整则补提交，不完整则用 Undo 回滚，保证主从逻辑完全对齐。"
        ],
        followUps: [
          "既然有 Redo Log 了，为什么不能直接用它做主从复制，还要单独搞个 Binlog？答：Redo Log 是固定大小循环写，写满会覆盖旧内容，无法做全量归档和任意时间点恢复；且 Redo Log 是 InnoDB 专属，Binlog 在 Server 层兼容所有引擎并支持跨表/异构订阅（如 Canal）。",
          "长事务为什么会导致 Undo Log 暴涨甚至打满磁盘？答：只要存在未提交的长事务持有老的 ReadView，Purge 线程就无法清理在这之后产生的所有历史 Undo 版本链，导致表空间膨胀并拖慢所有查询的版本链遍历。"
        ],
        pitfalls: [
          "把 Undo Log 和 Redo Log 记反（#24 美团凉经原题挂点）：记住“Redo = Re-do 重做新值保不丢，Undo = Un-do 撤销旧值保回滚”。",
          "把 Redo Log 当作逻辑日志、或误以为 Binlog 也具备崩溃恢复（Crash-Safe）能力——Server 层 Binlog 不知道哪些脏页已经刷盘，无法独立完成页级崩溃恢复。"
        ],
        codeOrDiagram: [
          "日志类型  | 所属层   | 日志性质 | 写入方式 | 核心职责",
          "----------+----------+----------+----------+---------------------------",
          "Redo Log  | InnoDB   | 物理页改 | 循环写   | WAL 崩溃恢复、持久性 (D)",
          "Undo Log  | InnoDB   | 逻辑逆向 | 回滚段   | 事务回滚 (A)、MVCC (I)",
          "Binlog    | Server层 | 逻辑记录 | 追加写   | 主从同步、PITR 恢复、CDC",
          "",
          "两阶段提交 (2PC) 流程：",
          "改内存页+写Undo -> Redo Log [Prepare] -> 写 Binlog 落盘 -> Redo Log [Commit]"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-05",
      topicId: "database",
      subtopic: "在线 Schema 变更与版本向前兼容",
      question: "如果 2.0 版本的数据库新增了字段或者新表，如何保证 1.0 老版本在线服务在灰度发布和回滚期间还能正常运行？",
      difficulty: "medium",
      tracks: ["backend", "agent"],
      postIds: ["xhs-10"],
      answer: {
        directAnswer: "核心遵循 Expand-and-Contract（扩展-迁移-收缩）向前兼容原则：让 1.0 和 2.0 在灰度及回滚窗口共存于同一套 Schema。新表独立建，新字段必须允许 NULL 或带安全默认值，严禁老代码写 SELECT * 或无列名 INSERT；涉及语义变更先双写并异步回填，DDL 走 INSTANT 或 gh-ost 防锁表，待 1.0 下线后再删旧结构。",
        steps: [
          "安全扩展（Expand）：新表直接建不影响老逻辑；新增列必须设为 NULLABLE 或提供 DEFAULT 默认值，绝不直接加 NOT NULL 无默认值约束，防止 1.0 写入报错。",
          "约束代码契约：排查 1.0 服务中是否用 SELECT * 强绑定列顺序或无列名 INSERT INTO t VALUES(...)，ORM 忽略未知列，保证老代码读新表不反序列化失败。",
          "防在线 DDL 锁表：大表加字段优先用 MySQL 8.0 ALGORITHM=INSTANT（仅改元数据秒级完成）或 INPLACE，必要时走 gh-ost / pt-osc 影子表无锁变更，并监控主从延迟。",
          "灰度与收缩（Contract）：涉及旧字段迁移到新表/新列时，先双写+历史数据回填对账，2.0 全量稳定且度过回滚窗口后，在下个迭代再删旧字段。"
        ],
        example: "典型事故反例：2.0 给 orders 表加了 `trace_id VARCHAR(64) NOT NULL`（未设 DEFAULT），结果刚跑完 DDL，还没切流的 1.0 节点所有下单 INSERT 语句瞬间全部报错 `Field 'trace_id' doesn't have a default value` 导致全站下单不可用。"
      },
      knowledgePoints: {
        summary: "在线发布必定存在 1.0 与 2.0 混跑窗口，数据库必须先做向后/向前兼容扩展（Expand），严控锁表，等旧版本彻底退场再收缩（Contract）。",
        keyPoints: [
          "新旧版本共存窗口：滚动发布、蓝绿切换、灰度验证和紧急回滚都意味着 1.0 与 2.0 会同时读写同一数据库，因此“停服改表同步发版”在生产不可接受。",
          "新增字段安全规范：允许 NULL 或带明确 DEFAULT；新加唯一约束/外键不能在老版本还在写脏数据时立刻强加；若新字段需要老版本写入时也有值，可在新版本做读时兜底或用 Binlog 异步补齐。",
          "Online DDL 细节：MySQL 8.0 在表末尾新增非全文/非压缩列支持 ALGORITHM=INSTANT（毫秒级不拷贝表）；修改列类型或中间加列通常需要 COPY/INPLACE，大表必须通过 gh-ost（基于 Binlog，无触发器开销）平滑切换并限速防主从复制延迟。",
          "回滚预案：2.0 回滚回 1.0 时，2.0 写入的新字段/新表数据应被 1.0 无害忽略；若存在双写，回滚后需确保写回路径不会产生数据覆盖或脏状态。"
        ],
        followUps: [
          "如果 2.0 需要把一个大字段拆到新表（纵向分表），怎么做到零停机无损迁移？答：分五步走——① 建新表；② 2.0 上线双写旧列与新表（此时仍读旧列）；③ 离线任务按主键分批回填历史数据并持续对账；④ 切读流量到新表（可灰度和旁路比对）；⑤ 稳定后停写旧列，下个周期删除旧列。",
          "为什么执行一个很快的 ALTER TABLE 有时候也会把整个线上业务卡死？答：触发了元数据锁（MDL）排队！只要表上有一个未提交的慢查询/长事务持有 MDL 读锁，ALTER 申请 MDL 写锁被阻塞，后续所有普通 SELECT/UPDATE 都会排在 MDL 写锁后面全部卡死。执行 DDL 前必须检查长事务并设置 lock_wait_timeout。"
        ],
        pitfalls: [
          "只想到“加个默认值就行”，忽略了 MDL 锁排队、大表 COPY 锁表、主从同步延迟以及 2.0 紧急回滚回 1.0 时的反向兼容。",
          "遗漏 1.0 代码里无列名 INSERT 或强位置映射的 SELECT * 带来的结构破坏。"
        ],
        codeOrDiagram: [
          "Expand-and-Contract 零停机演进流水线：",
          "Stage 1 [Expand]   : ALTER TABLE ADD COLUMN new_col ... DEFAULT '' (INSTANT/gh-ost)",
          "                     -> 1.0 正常运行 (忽略 new_col)",
          "Stage 2 [Migrate]  : 2.0 灰度上线 (双写/兼容读) -> 全量替换 1.0 -> 历史数据回填校验",
          "Stage 3 [Contract] : 确认无需回滚回 1.0 -> 下一版本安全下线 old_col"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-06",
      topicId: "database",
      subtopic: "秒杀防超卖与 MQ 异步削峰本质",
      question: "不考虑性能时，纯 MySQL 能否完成秒杀购买资格判断、库存扣减与防超卖？引入 MQ 异步削峰后，到底减少或转移了哪些数据库操作？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-21"],
      answer: {
        directAnswer: "不考虑高并发性能，纯 MySQL 完全能强一致完成秒杀：同事务内用 `(user_id, activity_id)` 唯一索引防重购，用 `UPDATE sku SET stock=stock-1 WHERE id=? AND stock>=1` 借行锁防超卖。引入 Redis + MQ 后，减少的是 99% 无效请求的 DB 校验与热点行锁争用，并将有效下单、流水等同步写转移为匀速异步消费。",
        steps: [
          "正面回答纯 MySQL 方案：单事务内先插入带唯一索引的资格/订单记录（或查限购），再执行 `UPDATE stock SET count=count-1 WHERE sku_id=? AND count>=1` 并校验 affected_rows == 1，天然满足 ACID 且绝不超卖。",
          "指出纯 MySQL 的瓶颈所在：秒杀核心瓶颈不是“写成功那几百单”，而是瞬间十万并发争抢同一行 sku 记录的 X 锁，导致连接池打满、大量事务排队超时和死锁。",
          "拆解引入 Redis + MQ 后被减少和转移的 DB 操作：① 被彻底消灭的 DB 操作：99% 售罄/重复请求/无资格请求的 SELECT 校验与失败 UPDATE 行锁争用（全被 Redis Lua 拦下）；② 被转移削峰的 DB 操作：成功抢到资格后的订单落库、扣减真实库存、发券/积分/通知，转为 MQ 匀速或批量写入。"
        ],
        example: "典型扣库存 SQL 对比：错误写法是先 SELECT stock 判断 > 0 再 UPDATE stock = stock - 1（并发下必超卖）；正确纯 MySQL 写法是在单条原子 SQL 中下推判断：`UPDATE sku_stock SET stock = stock - 1 WHERE sku_id = 1001 AND stock >= 1;`，利用 InnoDB 当前读行锁串行化保护，受影响行数为 0 即立刻判定售罄回滚。"
      },
      knowledgePoints: {
        summary: "纯 MySQL 靠行锁条件更新 + 唯一索引完全能防超卖；MQ 削峰的核心是配合 Redis 拦截 99% 无效争用，并把剩余有效写流量从瞬时尖峰拉平。",
        keyPoints: [
          "纯 MySQL 防超卖与防重：用 `WHERE stock >= ?` 将判断和扣减合成原子当前读；用 `UNIQUE KEY uk_user_act (user_id, act_id)` 兜底一人一单，即使应用层并发穿透也能在存储层报错回滚。",
          "事务顺序优化细节：若纯 MySQL 在同事务内先插订单再扣热点库存，热点行锁（UPDATE sku）应放在事务的最后一步，尽量缩短热点行锁的持有时间直到 COMMIT。",
          "引入 Redis + MQ 后 DB 压力骤降的两层逻辑：① 流量漏斗剪枝——Redis Lua 原子校验用户资格与预扣库存，把 99% 无效流量直接挡在 DB 门外，消灭了最致命的热点行锁排队；② 写流量削峰填谷——真正抢到名额的请求发 MQ 立刻返回“排队中”，消费者按 DB 最佳水位匀速消费、甚至合并批量落库。",
          "异步引入的新一致性问题：必须设计发 MQ 失败补偿（或本地消息表/事务消息）、消费者幂等（靠唯一订单号/资格表唯一键）以及超时未支付释放 Redis 与 DB 双库存。"
        ],
        followUps: [
          "只引入 MQ 而不前置 Redis 预扣库存，能解决秒杀数据库压力吗？答：只能削峰不能防洪！如果不前置 Redis 过滤，10 万条请求全进 MQ 消费者再去打 DB 抢 100 个库存，只是把瞬时打死 DB 变成了持续高压排队，且用户迟迟拿不到售罄反馈；必须“Redis 拦截无效请求 + MQ 削峰有效订单”。",
          "单条热点商品库存行锁并发太高，数据库层还能怎么优化？答：库存分段（Inventory Sharding），把 1000 件库存拆成 10 行（每行 100 件），请求按 user_id 哈希或随机路由到不同分片扣减，锁争用降低 10 倍，单分片不足时再跨分片借调。"
        ],
        pitfalls: [
          "被面试官追问“MQ 到底减少了哪些 DB 操作”时只泛泛说“异步解耦降低了压力”，答不出“消灭了无效请求的校验与锁争用 + 转移了有效订单与衍生业务同步写”。",
          "误认为纯 MySQL 无法防超卖，或写出“先 SELECT 查库存，应用层判断 > 0 再 UPDATE”的经典超卖 Bug 代码。"
        ],
        codeOrDiagram: [
          "纯 MySQL 秒杀事务 (强一致，低并发可用)：",
          "BEGIN;",
          "  INSERT INTO seckill_order(user_id, act_id, sku_id) ...; -- 唯一索引防重",
          "  UPDATE sku SET stock = stock - 1 WHERE id=? AND stock >= 1; -- 行锁放最后缩短持锁",
          "  IF affected_rows == 0 THEN ROLLBACK;",
          "COMMIT;",
          "",
          "高并发架构分工：用户请求 -> [Redis Lua 拦 99% 无效请求] -> [MQ 削峰] -> [DB 匀速落库+幂等]"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-07",
      topicId: "redis-mq",
      subtopic: "过期/淘汰策略、热点治理与雪崩击穿",
      question: "Redis 的过期删除策略与内存淘汰策略分别是什么？什么是热点数据、如何识别？缓存雪崩与缓存击穿如何系统应对？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-8", "xhs-10", "xhs-21", "xhs-24"],
      answer: {
        directAnswer: "Redis 用“惰性删除 + 定期随机抽样”清理过期 Key，触达 maxmemory 时按 allkeys-lru / allkeys-lfu 等策略淘汰。热点数据指极少数承载超高 QPS 导致单分片倾斜的 Key，可由客户端滑动窗口、代理统计或 LFU `--hotkeys` 识别。雪崩靠 TTL 打散、集群高可用与降级；击穿靠互斥锁或逻辑过期配合本地缓存。",
        steps: [
          "区分“过期删除”与“内存淘汰”：过期针对设了 TTL 的 Key（惰性访问删 + 定期抽样删）；淘汰是内存满时的保命机制（8 种策略，核心区分 allkeys vs volatile、LRU vs LFU）。",
          "定义与识别热点数据：给出真实业务例子（如热搜词、秒杀 SKU、公共知识库配置），说明离线分析与在线实时探测（京东 HotKey 探测、Envoy/Proxy 采样、Redis 4.0+ LFU `redis-cli --hotkeys`）。",
          "拆解雪崩与击穿对策：雪崩（大面积失效/宕机）-> 过期时间打散 + 永不过期后台刷新 + 多级缓存 + 熔断降级；击穿（单热点 Key 过期）-> Singleflight/分布式锁互斥回源，或 Value 存逻辑过期时间异步重建。"
        ],
        example: "美团一面（#24）连环追问“什么叫热点数据”：不要只答“访问多的数据”，要量化——例如在 100 万商品中，Top 0.1% 的 Key 承载了 60%+ 的读流量，单 Key QPS 超过单分片 Redis 负载阈值（如 > 2万 QPS）导致分片 CPU 飙高倾斜，此时即使加 Redis 节点也无法横向分摊，必须下沉到本地缓存或做 Key 复制打散。"
      },
      knowledgePoints: {
        summary: "过期看惰性+定期，满内存看 LRU/LFU 淘汰；热点看流量倾斜与本地下沉；雪崩打散保高可用，击穿互斥锁或逻辑过期。",
        keyPoints: [
          "过期删除双机制：惰性删除在读写时检查 expire dict，对 CPU 友好但可能残留大量已过期未访问的冷 Key；定期删除默认每秒执行 10 次（hz=10），每次随机抽 20 个过期 Key 删除，若过期比例 > 25% 继续抽，单次有时间上限（默认 25ms）防止阻塞主线程。",
          "8 种内存淘汰策略：默认 noeviction（写报错）；按范围分 volatile-*（仅设了 TTL）与 allkeys-*（全部 Key）；按算法分 lru（近似 LRU 随机采样）、lfu（Redis 4.0+ 基于访问频率衰减，抗突发扫描污染能力远强于 LRU）、random、ttl。",
          "热点 Key 治理三板斧：① 实时发现（客户端本地统计上报、代理层统计、Redis 4.0+ `--hotkeys`）；② 本地多级缓存（下沉到 Caffeine，短 TTL 抗单点流量）；③ Key 拆分复制（如 `hotkey#1..N` 分散到不同 Cluster 槽位）。",
          "雪崩 vs 击穿 vs 穿透：雪崩是大量 Key 同失效或集群宕机（TTL 随机化 + 主从哨兵/Cluster + 限流熔断）；击穿是单个热点 Key 过期（互斥锁/Singleflight/逻辑过期）；穿透是查根本不存在的数据（布隆过滤器 + 缓存短 TTL 空对象）。"
        ],
        followUps: [
          "Redis 的 LRU 为什么叫“近似 LRU”？LFU 相比 LRU 解决了什么痛点？答：严格 LRU 维护全局双向链表太耗内存，Redis 随机采样 N 个 Key（默认 maxmemory-samples=5）淘汰最久未用的；但 LRU 怕偶发全量扫描把真正热点挤掉，LFU 用 24bit 中的 16bit 记录衰减时间、8bit 记录对数访问频次，精准保留长期高频热点。",
          "热点 Key 导致 Redis Cluster 单个分片网卡打满怎么办？答：在客户端或配置中心识别到该热点后，一方面推送至应用本地缓存（如 Caffeine 设 5~30 秒 TTL），另一方面对该只读热点写多份副本 Key 加随机后缀打散到不同 Slot，读时随机选副本。"
        ],
        pitfalls: [
          "把“过期删除策略（惰性+定期）”和“内存淘汰策略（LRU/LFU）”混为一谈（#8 字节凉经基础挂点之一）。",
          "防缓存击穿只提“加分布式锁”，没考虑锁等待导致大量请求堆积打满线程池——超高并发热点更适合用“逻辑过期 + 异步重建”，宁可短暂返回旧值也不阻塞用户。"
        ],
        codeOrDiagram: [
          "问题类型 | 触发原因               | 核心解决方案",
          "---------+------------------------+-----------------------------------------",
          "缓存雪崩 | 大量Key同过期 / 宕机   | TTL+随机抖动、高可用集群、多级缓存、限流",
          "缓存击穿 | 单热点Key过期并发回源  | Singleflight/互斥锁、逻辑过期异步刷新",
          "缓存穿透 | 查询根本不存在的Key    | 参数校验、布隆过滤器、缓存短TTL空值",
          "热点倾斜 | 单Key QPS打爆单分片    | 热点探测 + 本地Caffeine + 多副本Key打散"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-08",
      topicId: "redis-mq",
      subtopic: "Lua 脚本原子性与不回滚陷阱",
      question: "Redis Lua 脚本与直接执行普通命令有什么区别？如果 Lua 脚本执行到一半某条指令报错，前面已经执行的修改会整体回滚吗？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-21"],
      answer: {
        directAnswer: "与普通命令相比，Lua 脚本能把多条“读-判断-写”合并为一次网络往返（降 RTT），并且由于 Redis 单线程顺序执行整个脚本，期间不会被其他客户端命令插队，具备隔离执行特性。但要特别注意高频坑：Lua 脚本不是关系型数据库事务，中途某条命令运行报错时，前面已经执行成功的写操作绝对不会回滚，而是保留生效并中断返回错误。",
        steps: [
          "对比普通命令的三大优势：① 执行过程不被其他命令打断（避免客户端先 GET 再 SET 的并发竞态）；② 多次命令合为一次网络开销（大幅降 RTT）；③ 支持 EVALSHA 缓存脚本摘要复用。",
          "正面拆穿回滚误区：Redis 的 MULTI/EXEC 和 Lua 脚本都不支持回滚（Redis 作者为保持简单与高性能，不维护 Undo Log）；语法错误会在执行前整段拒绝，但运行时错误发生后已写入的数据会真实落库。",
          "给出工程防坑规范：在 Lua 脚本里严格执行“先全量读取与校验，全部通过后再集中执行写操作”；脚本必须极简无慢循环，且在 Redis Cluster 下通过 Hash Tag `{key}` 确保涉及的所有 Key 落在同一槽位。"
        ],
        example: "小红书一面真实追问（#21）：假设 Lua 脚本第 1 行 `SET stock 99` 成功，第 2 行对一个 Hash 类型的 Key 执行 `INCR user_info` 抛出 WRONGTYPE 运行时错误——结果脚本立刻中止返回报错，但 `stock` 已经被改成了 99，绝不会自动回滚到 100！"
      },
      knowledgePoints: {
        summary: "Redis Lua 保证“执行隔离 + 降 RTT”，但不提供“失败回滚”；必须把所有校验放在写操作之前，避免半写入脏状态。",
        keyPoints: [
          "Lua vs Pipeline vs MULTI/EXEC：Pipeline 仅批量打包降 RTT，不保证原子隔离（命令间会穿插其他客户端请求）；MULTI/EXEC 无法根据前一条命令结果做条件分支（除非配 WATCH 乐观锁）；Lua 既降 RTT 又支持复杂条件逻辑与隔离执行。",
          "报错分两种情况：① 编译/语法错误（如脚本语法非法）：整段脚本拒绝执行，无副作用；② 运行时错误（如类型不匹配、参数错误）：报错前的写命令全部保留不回滚，报错后的命令不再执行。",
          "阻塞与终止风险：Lua 运行期间阻塞整个 Redis 主线程，若出现死循环超时（默认 `lua-time-limit 5000ms`），若脚本尚未写数据可用 `SCRIPT KILL` 终止；一旦已执行过写命令，`SCRIPT KILL` 会被拒绝，只能 `SHUTDOWN NOSAVE` 避免破坏主从/AOF 一致性。",
          "Cluster 路由限制：Redis Cluster 要求单次 Lua 脚本操作的 KEYS 必须落在同一 Hash Slot，跨槽会报错 CROSSSLOT；需用 `{same_tag}` 强制路由到同一槽位。"
        ],
        followUps: [
          "为什么 Redis 事务和 Lua 都不设计回滚机制？答：Redis 定位是极速内存数据库，官方认为运行时命令错误属于开发阶段的编程 Bug（而非生产常规冲突），引入 Undo Log 回滚会破坏 Redis 内部简洁性并拖累核心吞吐性能。",
          "如果一个 Lua 脚本必须先改 A 再改 B，怎么防止中间出错留脏数据？答：① 执行写之前把所有前置条件、数据类型（甚至用 `TYPE` 检查）和边界一次性校验完；② Redis 7.0+ 可结合 Redis Functions 统一托管并通过单元测试覆盖所有类型边界；③ 若需跨多 Key 强回滚语义，应交给数据库事务或业务补偿机制。"
        ],
        pitfalls: [
          "一听“Lua 脚本具有原子性”就想当然回答“中途失败会整体回滚”（#21 小红书高频杀手题）——Redis 里的原子性指执行不可分割（隔离性），而非 ACID 里的全成功/全回滚。",
          "忽略 Redis Cluster 下多 Key Lua 脚本的 CROSSSLOT 限制，上线分片集群后直接报错。"
        ],
        codeOrDiagram: [
          "-- 正确范式：先全量读与校验，最后集中写（防半写入）",
          "local stock = tonumber(redis.call('GET', KEYS[1]))",
          "if not stock or stock < tonumber(ARGV[1]) then",
          "  return -1  -- 校验失败直接退出，零写入副作用",
          "end",
          "if redis.call('SISMEMBER', KEYS[2], ARGV[2]) == 1 then",
          "  return -2  -- 已购买直接退出，零写入副作用",
          "end",
          "-- 所有检查通过后再集中修改",
          "redis.call('DECRBY', KEYS[1], ARGV[1])",
          "redis.call('SADD', KEYS[2], ARGV[2])",
          "return 1"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-09",
      topicId: "redis-mq",
      subtopic: "多级缓存架构与并发旧值回填竞态",
      question: "Caffeine 本地缓存与 Redis 有何区别？多级缓存的读写回填流程是怎样的？“先更新 DB 再删缓存”在高并发读下为何仍可能读到旧值，旧数据会留存多久？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-21", "xhs-24"],
      answer: {
        directAnswer: "Caffeine 是进程内堆缓存，纳秒级无网络 IO 但节点间不共享；Redis 是分布式共享缓存，亚毫秒级但有网络 RTT。多级缓存读走 Caffeine -> Redis -> DB 反向回填。即便严格“先更 DB 再删缓存”，缓存失效瞬间仍可能出现慢读线程在删缓存后把旧值晚到回填，脏数据会一直留存到 TTL 过期或下次写入覆盖。",
        steps: [
          "对比 Caffeine 与 Redis：从性能（纳秒无序列化 vs 亚毫秒网络+序列化）、共享性（单机各节点独立易短暂不一致 vs 全局共享视图）、容量（受 JVM 堆与 GC 约束 vs GB/TB 级）和适用场景（极热读多写少配置/元数据 vs 共享会话/分布式状态）四维切分。",
          "画出多级缓存读写链路：读走 L1(Caffeine) -> L2(Redis) -> DB 并逐层回填（防击穿加本地锁/Singleflight）；写走 DB -> 删 Redis -> 通过 Redis PubSub / MQ 广播清理各实例 L1 Caffeine。",
          "精确推演并发旧值回填与留存时长：缓存刚失效时，读 A 查 DB 拿到旧值 V1 后卡顿 -> 写 B 更新 DB=V2 并删除缓存 -> 读 A 恢复并将 V1 回填进缓存；这份脏数据会存活直到 Redis/Caffeine 的 TTL 到期或下一次写请求触发删缓存。"
        ],
        example: "小红书一面连环追问（#21）：假设 Redis TTL=10 分钟，Caffeine TTL=2 分钟。若读线程 A 在 t=1ms 拿到旧值 V1，写线程 B 在 t=5ms 更新 DB=V2 并删 Redis，A 在 t=20ms 把 V1 写回 Redis——那么 V1 在 Redis 最多留存 10 分钟；若在第 9 分 50 秒某节点 Caffeine 回源读到这个旧值，最坏可见旧值时间甚至可达 10 + 2 = 12 分钟！"
      },
      knowledgePoints: {
        summary: "Cache-Aside“先更 DB 再删缓存”只是极小概率竞态而非绝对零脏读；旧值留存时长由 TTL 上限决定，强一致需靠版本校验或 Binlog 异步更新。",
        keyPoints: [
          "Caffeine 底层亮点：采用 W-TinyLFU 淘汰算法（结合布隆/Count-Min Sketch 频次统计与窗口区），在低内存开销下命中率显著优于传统 LRU；支持异步刷新（refreshAfterWrite）防读阻塞。",
          "为什么推荐“先更 DB 再删缓存”而非“先删缓存再更 DB”：写 DB 耗时通常远大于读 DB。先删缓存极易在写 DB 期间被并发读迅速回填旧值；先更 DB 再删缓存只有在“缓存恰好失效 + 读 DB 比写 DB+删缓存还慢”的极端时序才会脏回填，概率低几个数量级。",
          "旧值留存与 TTL 关系：一旦发生晚到回填，脏数据在没有新写入的情况下会一直存活到 TTL 到期；因此任何允许缓存不一致窗口的业务，都必须设置合理的业务可容忍 TTL 作为最终一致性兜底，多级缓存 L1 TTL 应远小于 L2 TTL。",
          "工程根治方案：① 延迟双删（缓解但延迟时间难精准定）；② Canal 订阅 MySQL Binlog 异步删/更新 Redis 并配合版本号/时间戳校验（仅当 `new_version > cached_version` 才允许回填）；③ 极强一致场景直接读写分布式锁或读主库绕过缓存。"
        ],
        followUps: [
          "如果先更新 DB 成功了，但删 Redis 缓存因为网络抖动失败了怎么办？答：引入重试与异步补偿——轻量级可在业务层有限次数重试或发本地/延迟 MQ 异步重试删除；更稳健的方案是用 Canal 监听 MySQL Binlog，由消费者保证至少一次成功删除 Redis（删操作天然幂等）。",
          "多级缓存中，怎么让 100 台机器的本地 Caffeine 缓存同时失效？答：更新完 DB 并删完 Redis 后，发一条轻量失效通知到 Redis Pub/Sub 或 MQ 广播 Topic（如 RocketMQ 广播消费），各实例监听后精准 `cache.invalidate(key)`，同时配短 TTL（如 30s~60s）防止广播丢消息。"
        ],
        pitfalls: [
          "回答“先更新 DB 再删缓存就绝对不会读到旧值”（#21 连续三问精准针对此误区）——必须能完整画出读线程 A 晚到回填的并发时序图。",
          "多级缓存中给 Caffeine 设了很长的 TTL 却没配广播失效机制，导致节点间长时间读到新旧混杂的数据。"
        ],
        codeOrDiagram: [
          "先更 DB 再删缓存的极端旧值回填时序 (Cache Miss 瞬间)：",
          "Time | 读线程 A (慢)                 | 写线程 B (快)",
          "-----+-------------------------------+----------------------------",
          " t1  | 查 Redis Miss                 |",
          " t2  | 查 DB 拿到旧值 V1             |",
          " t3  | (GC/调度卡顿...)              | UPDATE DB = V2 (成功)",
          " t4  | (仍卡顿...)                   | DEL Redis (成功)",
          " t5  | 将旧值 V1 回填进 Redis!       |  <-- 脏值存活至 TTL 到期!",
          "",
          "兜底：回填带版本号 Lua CAS (只写新版本) + 合理短 TTL + Binlog 异步校对"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-10",
      topicId: "redis-mq",
      subtopic: "Agent 场景 Redis 与向量库一致性及宕机恢复",
      question: "在 Agent 记忆系统中，如何保证 Redis 与向量库（ChromaDB）的数据一致性？如果工作记忆直接存 Redis，Redis 宕机了怎么恢复？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-12"],
      answer: {
        directAnswer: "不能在代码里裸双写 Redis 和 ChromaDB。一致性应确立单一真相源（如 Postgres 存原文与版本号），用本地消息表（Outbox）+ 确定性 ID 幂等同步向量库并辅以定时对账。Redis 宕机恢复除主从哨兵与 AOF 每秒刷盘外，工作记忆每轮对话和摘要 Checkpoint 须落盘 DB，故障或 Miss 时自动回源重建上下文。",
        steps: [
          "确立 SSOT（单一真相源）解双写一致性：先将记忆记录（含确定性 memory_id、version、status=PENDING、deleted 标记）写入关系型 DB 事务，同事务写 Outbox 事件，杜绝“写完 Redis 挂了导致向量库缺数据”。",
          "幂等同步与对账兜底：异步 Worker 消费 Outbox 计算 Embedding，以确定性 `memory_id` 幂等 Upsert/Delete ChromaDB，成功后标记 SYNCED 并刷新 Redis；配定时对账任务比对 updated_at/version 清理孤儿向量。",
          "设计 Redis 宕机两层恢复方案：基础设施层用 Redis Sentinel/Cluster + AOF `appendfsync everysec` 降丢数窗口；业务架构层把 Redis 定位为“热工作记忆缓存”，每轮消息与压缩 Checkpoint 均落盘 Postgres/S3，Redis 故障时无感降级回源重建。"
        ],
        example: "阿里淘天一面真实凉经复盘（#12）：候选人简历写了“Redis 存工作记忆 + ChromaDB 存长期记忆”，面试官连追“双写怎么一致”和“Redis 挂了工作记忆怎么恢复”，因未设计持久化兜底与同步对账直接成核心挂因。改进后架构：每轮用户问与模型答落 Postgres `chat_turns` 表 -> Outbox 异步建向量 -> Redis 挂掉后回源重建最近 10 轮 + 最新 Summary，RT 仅微增且对话不断链。"
      },
      knowledgePoints: {
        summary: "把 Redis 降级为热缓存而非唯一存储，以关系型 DB 为 SSOT + Outbox 异步幂等同步向量库 + DB Checkpoint 重建工作记忆。",
        keyPoints: [
          "为什么不能同步双写 Redis + ChromaDB：向量化（调 Embedding 模型）耗时几十到几百毫秒且易失败，与内存操作放在同步链路既拖慢主响应，又无法实现跨存储原子事务，必然产生半写脏数据。",
          "Outbox + 确定性 ID 幂等：给每条记忆分配全局唯一 ID 与递增 version，ChromaDB 写入时用 `upsert(ids=[memory_id], ...)`，删除时先标软删除再删向量，避免消息重试产生重复切片或“删了又被召回”的幽灵记忆。",
          "高可用与持久化配置：Redis 开启 AOF（`appendfsync everysec`）+ RDB 混合持久化（`aof-use-rdb-preamble yes`）兼顾秒级恢复与最多丢 1 秒数据；配合主从哨兵自动 Failover，但主从异步复制仍可能丢未同步的最后几轮。",
          "工作记忆冷热分层恢复：用户发消息时先写 DB（或可靠 WAL）再更新 Redis List/Stream；一旦检测到 Redis 熔断或 Cache Miss，Memory Manager 透明回源 DB，拉取 `latest_checkpoint_summary + 之后的增量 turns` 重建工作窗口并异步回填 Redis。"
        ],
        followUps: [
          "如果用户删除或更正了一条记忆，向量库删除还没完成前被检索出来怎么办？答：引入软删除墓碑（Tombstone）或检索后二次过滤——向量库召回 TopK 的 memory_id 后，回查 Redis/DB 元数据校验 `deleted == false` 且 `version == latest`，直接过滤掉已删或过期版本。",
          "每轮对话都同步写 Postgres 会不会拖慢 Agent 首字延迟（TTFT）？答：不会。用户输入落盘单行主键 INSERT 仅 1~3ms，相对 LLM 几百毫秒的 TTFT 可忽略；且可在发起 LLM 请求前同步写 user turn，流式输出结束时再落 assistant turn，即使中途服务重启也能保留完整输入。"
        ],
        pitfalls: [
          "把 Redis 当作唯一持久化数据库，仅靠“我开了 RDB 快照”搪塞（#12 挂点）——RDB 间隔几分钟，宕机会直接丢掉大量正在进行的会话记忆。",
          "在代码里写 `redis.set(); chroma.add()` 却忽略 Embedding 超时、部分失败以及更新同一条记忆时旧向量未覆盖的问题。"
        ],
        codeOrDiagram: [
          "Agent 记忆可靠架构 (SSOT + 异步同步 + 宕机回源)：",
          "                 +---> [Redis 热工作记忆] (挂了可降级/重建)",
          "                 |            ^ (Cache Miss 回源重建)",
          "Agent 写入 ---> [PostgreSQL SSOT + Outbox 表] (每轮对话+Summary Checkpoint)",
          "                              |",
          "                    (异步幂等 Worker + Embedding)",
          "                              v",
          "                    [ChromaDB 向量库] <--- 定时对账 & 召回后 version 过滤"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-11",
      topicId: "redis-mq",
      subtopic: "分布式锁实战与方案对比",
      question: "生产环境如何正确实现 Redis 分布式锁？如何解决锁过期与误删问题？Redis 锁、Redlock、ZooKeeper 和数据库乐观锁如何选型？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-8", "xhs-13"],
      answer: {
        directAnswer: "Redis 分布式锁三大底线：加锁用原子 `SET key token NX PX ttl`，解锁用 Lua 校验 token 防误删他人锁，耗时不确定则用 Watchdog 看门狗定时续期。选型上，高并发低延迟用 Redis 锁并配业务幂等或 Fencing Token；强一致选主协调选 ZooKeeper/etcd；低冲突状态更新直接用 DB 乐观锁最简单可靠。",
        steps: [
          "讲清 Redis 锁三大核心要素：唯一随机 Value（防误删）+ 原子 `SET NX PX`（防加锁后进程崩溃死锁）+ Lua 脚本原子校验释放。",
          "解决长耗时业务与主从丢锁痛点：用后台守护线程每 `TTL/3` 自动续期（Watchdog）；点明 Redis 主从异步复制在主节点宕机切换时可能出现双持锁问题，以及 Redlock 的多独立实例多数派思路与局限。",
          "对比四大方案给出落地选型：高吞吐抢占（秒杀/防重）-> Redis；强一致选主/元数据锁 -> ZK/etcd（临时顺序节点 + Watch）；状态机/账户余额并发修改 -> DB 乐观锁（version）+ Fencing Token 终极兜底。"
        ],
        example: "经典误删故障：线程 A 拿到锁（TTL 10s）但触发 Full GC 卡了 12s，锁在第 10s 自动过期被线程 B 拿到；第 12s 线程 A 醒来直接执行裸 `DEL lock_key`，把正在干活的线程 B 的锁删了导致线程 C 也闯进来。必须用 `if redis.call('GET', KEYS[1]) == ARGV[1] then return redis.call('DEL', KEYS[1]) end` 拦截。"
      },
      knowledgePoints: {
        summary: "Redis 锁靠 SET NX PX + 唯一 Token + Lua 解锁 + Watchdog 续期；真正金融级安全还需存储层 Fencing Token 校验或强一致共识组件。",
        keyPoints: [
          "四个基本属性：互斥性（任意时刻仅一客户端持锁）、防死锁（必有 TTL）、归属校验（解铃还须系铃人）、高可用与可重入（Hash 结构存 `field=threadId, val=count` 支持同线程重入）。",
          "Redisson Watchdog 机制：调用 `lock()` 不显式指定 leaseTime 时，默认设 30s TTL，并启动定时任务每 10s 检查锁是否仍由当前线程持有，若持有则自动续期到 30s；若 JVM 进程宕机，定时任务停止，30s 后锁自动释放防死锁。",
          "Redlock 争议与 Fencing Token：Redlock 向 5 个完全独立的 Redis 主节点依次加锁，半数以上（≥3）成功且总耗时小于有效期才算成功。但分布式专家 Martin Kleppmann 指出，遇到进程 GC 长停顿或时钟跳跃仍可能破坏互斥，终极防御是锁服务发放单调递增的 Fencing Token，下游存储（如 DB）拒绝旧 Token 的写入。",
          "ZooKeeper / etcd 锁原理：利用临时顺序节点（Ephemeral Sequential）+ Watch 监听前一个节点释放，客户端断连自动删节点防死锁，强一致（ZAB/Raft）无主从丢锁问题，但写入吞吐远低于 Redis。"
        ],
        followUps: [
          "如果 Redisson 加锁时手动传了 `leaseTime = 10s`，Watchdog 还会自动续期吗？答：不会！手动指定租期后 Redisson 认为开发者自行掌控超时，不会开启 Watchdog，到期强制释放，因此不确定执行时长时应使用无参 `lock()`。",
          "既然分布式锁本身在极端 GC 下都可能失效，生产上如何保证资金扣款绝不重复？答：分布式锁只用于“效率优化与挡住大部分并发冲突”，正确性兜底必须靠下游存储层的**幂等唯一约束**或**乐观锁/Fencing Token**（如 `UPDATE ... WHERE version = ?`）。"
        ],
        pitfalls: [
          "把 `SETNX` 和 `EXPIRE` 分两条命令执行，中间进程挂掉直接产生永久死锁。",
          "把 Redlock 吹成“绝对强一致万能银弹”，没意识到时钟回拨与客户端 GC STW 带来的安全边界。"
        ],
        codeOrDiagram: [
          "方案         | 性能吞吐 | 一致性   | 续期/容错机制             | 最佳场景",
          "-------------+----------+----------+---------------------------+-------------------",
          "Redis 单主从 | 极高     | AP(弱)   | Watchdog 续期; 主从可能丢 | 高并发防重/效率锁",
          "Redlock      | 高       | 较高     | 独立多主多数派; 怕时钟跳  | 无ZK环境提升可用性",
          "ZK / etcd    | 中       | CP(强)   | 临时节点+Session租约/Raft | 选主、强一致协调",
          "DB 乐观锁    | 低-中    | CP(强)   | version/条件更新无锁等待  | 低冲突库存/状态机"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-12",
      topicId: "java",
      subtopic: "并发容器与锁机制高频连问",
      question: "HashMap 为什么用红黑树而不用 AVL 树或 B+ 树？ConcurrentHashMap 如何保证线程安全？synchronized、CAS、ReentrantLock 与虚拟线程等并发方式怎么选型？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["xhs-20"],
      answer: {
        directAnswer: "JDK 8 HashMap 在链表达 8 且容量 ≥ 64 时转红黑树，选它而非 AVL/B+ 树是因为红黑树平衡了查询与写入旋转成本且贴合内存场景。ConcurrentHashMap 用 CAS + 桶级 synchronized 锁头节点提升并发。锁按竞争选 synchronized、CAS 或 ReentrantLock；并发方式除线程池外，还有 CompletableFuture、Reactive 和 JDK 21 虚拟线程。",
        steps: [
          "拆解 HashMap 结构与选树权衡：数组长度保持 2 的幂方便 `(n-1)&hash` 取模；红黑树最多 2~3 次旋转完成再平衡，比 AVL 更适合高频写入，且相比 B+ 树无磁盘块对齐包袱。",
          "对比 ConcurrentHashMap 演进：JDK 7 分段锁 Segment（默认 16 并发度），JDK 8 改为 Node 数组 + CAS + synchronized 锁单个桶头节点，并发度随扩容线性提升，并支持多线程协助数据迁移。",
          "横向对比锁与并发模型：synchronized（JVM 锁升级、自动释放）、CAS（硬件无锁指令、防 ABA 用版本号）、ReentrantLock（AQS 实现，支持公平/可中断/超时/多 Condition）；高 IO 并发优先考虑 JDK 21 Virtual Threads 或异步编排。"
        ],
        example: "字节交易与广告一面连环追问（#20）：面试官从 HashMap 底层结构一路追到红黑树选型、ConcurrentHashMap 线程安全、synchronized/CAS/ReentrantLock、再到“除了线程还有哪些并发方式”——此时答出 CompletableFuture、ForkJoinPool、Netty/Reactor 事件循环和 JDK 21 虚拟线程（M:N 挂载、IO 挂起不占 OS 线程）能明显拉开差距。"
      },
      knowledgePoints: {
        summary: "HashMap 选红黑树平衡查写开销，ConcurrentHashMap 靠 CAS+桶级 synchronized 提并发，锁按竞争特征选型，高 IO 并发靠虚拟线程/异步流。",
        keyPoints: [
          "HashMap 8 与 6 的玄机：源码注释基于泊松分布，良好 hash 下单桶链表长度达 8 的概率不到千万分之一；退化阈值设为 6 而非 7，是留出滞回区间防止在 7/8 之间频繁插入删除导致树与链表反复抖动转换。",
          "HashMap 线程不安全表现：JDK 7 头插法并发扩容可能造成环形链表死循环；JDK 8 改为尾插法虽避免死循环，但仍会发生并发覆盖写丢失数据与 `size` 统计不准。",
          "synchronized vs ReentrantLock vs CAS：synchronized 经锁升级（无锁 -> 轻量级 CAS 自旋 -> 重量级 Monitor，JDK 15+ 默认废弃偏向锁）在低中竞争下性能极佳；需要超时获取 `tryLock`、响应中断、公平锁或多条件队列时选 ReentrantLock；纯单变量计数/状态位切换用 CAS（如 `AtomicInteger` / `LongAdder` 分段消热点）。",
          "Java 多样化并发方式：① `ThreadPoolExecutor` 线程池（核心参数与拒绝策略）；② `CompletableFuture` 异步 DAG 编排；③ `ForkJoinPool` 分治与工作窃取；④ 响应式非阻塞流（Project Reactor / Netty）；⑤ JDK 21 虚拟线程（用户态轻量协程，遇阻塞 IO 自动 unmount 释放载体 OS 线程）。"
        ],
        followUps: [
          "高并发下用 AtomicLong 累加 QPS 为什么性能不好？怎么优化？答：大量线程同时 CAS 修改同一个内存地址导致缓存行激烈失效和大量空转自旋；改用 `LongAdder`，内部采用 Cell 数组分散热点（Striping），各线程 CAS 自己的 Cell，最终 `sum()` 汇总，吞吐提升一个数量级。",
          "JDK 21 虚拟线程有什么常见踩坑点？答：在虚拟线程中如果使用 `synchronized` 块包裹阻塞 IO 或调用 JNI 本地方法，在 JDK 21~23 会发生 Carrier Thread Pinning（固定载体线程无法卸载，JDK 24 JEP 491 已解决 synchronized pinning），因此老版本建议改用 `ReentrantLock`；同时不要把虚拟线程放进池里复用，按任务随用随建即可。"
        ],
        pitfalls: [
          "回答 HashMap 转红黑树只说“长度达到 8”，漏掉了“数组容量还必须 ≥ 64（`MIN_TREEIFY_CAPACITY`），否则先触发扩容而非转树”。",
          "问到“除了线程还有哪些并发方式”时卡壳，只背了 `Runnable`/`Callable`/`ExecutorService`。"
        ],
        codeOrDiagram: [
          "JDK 8 ConcurrentHashMap put 核心路径：",
          "1. 计算 spread(hash) 定位桶 i",
          "2. 桶为空   --> CAS 无锁直接写入新 Node (零锁开销)",
          "3. 正在扩容 --> 当前线程加入 helpTransfer() 协助迁移",
          "4. 哈希冲突 --> synchronized(桶头节点 f) 遍历链表或红黑树更新",
          "5. 计数     --> 类似 LongAdder 的 CounterCell 分段累加 size"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-13",
      topicId: "java",
      subtopic: "Java 基础核心与 Spring IoC / Bean 生命周期",
      question: "String / StringBuilder / StringBuffer、值传递、深浅拷贝的核心区别是什么？Spring IoC 的本质与 Bean 的完整生命周期是怎样的？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["xhs-20"],
      answer: {
        directAnswer: "String 底层不可变且线程安全；StringBuilder 可变单线程最快；StringBuffer 加锁线程安全。Java 只有值传递（引用类型传地址副本）；浅拷贝共享子引用，深拷贝递归独立复制。Spring IoC 由容器接管对象创建与注入，Bean 生命周期核心经实例化、属性填充、Aware、初始化及 BeanPostProcessor（AOP 代理在此生成）和销毁。",
        steps: [
          "速答 Java 基础三连：String 不可变（JDK 9+ `final byte[]`）利于常量池与缓存 hash；值传递用“方法内 `obj = new Obj()` 不改变外部指向”一锤定音；深浅拷贝区分引用共享与独立克隆。",
          "解释 Spring IoC 与 DI：IoC 是控制反转思想（对象创建权从业务代码交给容器），DI（依赖注入）是实现手段，配合接口编程实现解耦与易测性。",
          "串讲 Bean 生命周期主干：加载 BeanDefinition -> 构造器实例化 -> 属性填充（三级缓存解单例 Setter 循环依赖） -> Aware 接口 -> BeanPostProcessor 前置 -> 初始化（@PostConstruct/InitializingBean/init-method） -> BeanPostProcessor 后置（AOP 代理） -> 使用 -> 销毁。"
        ],
        example: "循环依赖与生命周期联动例：Bean A 和 Bean B 互相 @Autowired 属性注入。A 实例化后先将自己的 ObjectFactory 放入三级缓存（`singletonFactories`）-> 填充 B 时触发 B 创建 -> B 反查 A 命中三级缓存，若 A 需要 AOP 则提前生成代理对象并升入二级缓存（`earlySingletonObjects`）-> B 创建完毕返回给 A -> A 完成初始化进一级缓存（`singletonObjects`）。"
      },
      knowledgePoints: {
        summary: "Java 基础重在内存语义（不可变、地址值拷贝、对象图独立性），Spring 核心在于 BeanPostProcessor 扩展点驱动的生命周期与三级缓存机制。",
        keyPoints: [
          "String 不可变的好处：支持字符串常量池复用省内存；作为 HashMap Key 时 hashCode 可缓存且不变；天然线程安全，适合做类加载名和网络地址参数。",
          "Java 值传递判定：基本类型传递值拷贝；对象类型传递引用的内存地址拷贝，因此在方法内修改 `user.setName(...)` 会影响外部对象状态，但重新赋值 `user = new User()` 对外部变量毫无影响。",
          "深拷贝实现方式：实现拷贝构造器/手写复制（性能最好）、MapStruct 编译期生成代码、或序列化反序列化（JSON/Java 序列化，慢但通用）；`Object.clone()` 默认仅做浅拷贝。",
          "Spring Bean 生命周期关键钩子：真正让 Spring 极其强大的是 `BeanPostProcessor`——`@Autowired` 注入靠 `AutowiredAnnotationBeanPostProcessor`，AOP 动态代理靠 `AnnotationAwareAspectJAutoProxyCreator` 在 `postProcessAfterInitialization` 阶段织入。"
        ],
        followUps: [
          "Spring 三级缓存为什么不能直接用两级缓存解决循环依赖？答：如果不涉及 AOP，两级缓存就能解决；但若 Bean 需要生成 AOP 代理，正常代理是在初始化完成后生成的，三级缓存存 `ObjectFactory` 回调，保证只在**真的发生循环依赖时**才提前创建代理，没有循环依赖则仍按正常生命周期在最后生成代理，维护了设计规范。",
          "构造器注入发生循环依赖时 Spring 能解决吗？答：不能！因为对象还没调用完构造方法实例化，根本没机会提前暴露引用到三级缓存，会直接抛出 `BeanCurrentlyInCreationException`（可用 `@Lazy` 代理打破或重构拆分职责）。"
        ],
        pitfalls: [
          "回答“基本类型是值传递，对象是引用传递”——这是经典概念错误，Java 规范明确一切参数传递均为值传递（Pass-by-Value）。",
          "背 Spring Bean 生命周期时漏掉 `BeanPostProcessor` 这一最关键扩展点，回答不出 AOP 代理到底是在哪一步生成的。"
        ],
        codeOrDiagram: [
          "Spring Bean 核心生命周期：",
          "[BeanDefinition] -> 1. 实例化 (Constructor, 暴露三级缓存)",
          "                 -> 2. 属性填充 (Populate Properties / DI)",
          "                 -> 3. Aware 回调 (BeanName / BeanFactory / ApplicationContext)",
          "                 -> 4. BeanPostProcessor.before (@PostConstruct)",
          "                 -> 5. 初始化 (InitializingBean / init-method)",
          "                 -> 6. BeanPostProcessor.after (**AOP 动态代理生成**)",
          "                 -> 7. 进一级缓存就绪使用 -> 容器关闭触发 Destroy"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-14",
      topicId: "languages-frontend",
      subtopic: "Python VM 内存管理底层",
      question: "CPython 虚拟机（Python VM）的内存是如何分层管理的？pymalloc 内存池（Arena / Pool / Block）与引用计数、分代 GC 之间是什么关系？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-4"],
      answer: {
        directAnswer: "CPython 内存分四层：OS 虚拟内存、C malloc、面向 ≤512B 小对象的 pymalloc 内存池和顶层小整数/freelist 缓冲。pymalloc 按 Arena(256KB) -> Pool(4KB) -> Block 三级池化实现 O(1) 分配降碎片。回收靠引用计数即时释放加三代循环 GC，但小对象释放后常退回 Pool 复用，仅整块 Arena 全空才归还 OS。",
        steps: [
          "自底向上画四层架构：Layer 0 OS mmap -> Layer 1 C malloc/free -> Layer 2 pymalloc 小对象分配器（≤512B 走池，>512B 直接走 malloc）-> Layer 3 对象级缓冲（小整数 [-5,256]、短字符串 intern、list/dict freelist）。",
          "拆解 pymalloc 三级结构：Arena（256KB，唯一向 OS 申请/归还的粒度）-> Pool（4KB 对齐 OS 页，单 Pool 只切同一尺寸的 Block，按状态挂在 used/full/empty 链表）-> Block（具体放 PyObject，空闲块用单链表串起 O(1) 取用）。",
          "串联内存回收与线上 RSS 现象：对象引用计数归零时内存立刻回收到对应 Pool（循环引用靠三代 GC 清理）；只有当一整块 256KB Arena 里的 64 个 Pool 全部为空时，CPython 才会调用 munmap 归还给 OS，这就是 Python 服务内存常“只涨不降”的根因。"
        ],
        example: "阿里智能引擎 Agent Infra 一面深挖（#4）：线上 Python Agent 服务处理完一批 10MB 大 JSON 解析后，即使执行 `del data; gc.collect()`，监控看到进程 RSS 依然居高不下。原因正是大量碎片化小字典/字符串散布在不同 Arena 中，哪怕每块 256KB Arena 只剩 1 个活跃对象没释放，整块 Arena 都无法归还 OS（解决：大任务放独立子进程跑完即销毁，或流式解析/改用 Rust/C 扩展结构）。"
      },
      knowledgePoints: {
        summary: "pymalloc 用 Arena(256KB)/Pool(4KB)/Block 三级池化消除小对象系统调用与碎片；归还 OS 以整块 Arena 为单位，决定了 Python 进程 RSS 高水位特性。",
        keyPoints: [
          "为什么要设计 pymalloc：Python 中万物皆对象，哪怕一个 int 或小 dict 都要动态分配几十字节，直接频繁调 C `malloc/free` 会带来巨大锁开销、系统调用切换与严重内存碎片。",
          "Size Class 分档机制：pymalloc 把 1~512 字节按步长（64 位常见 16B 对齐）划分成若干尺寸档位，每个 4KB Pool 只服务单一档位，彻底避免 Pool 内部的外部碎片，分配只需从 `freeblock` 指针弹出即可。",
          "对象专属缓冲（Freelist）：除 pymalloc 外，float、tuple、list、dict 等内置类型还有独立空闲列表（如 dict 保留最多 80 个已释放对象壳），避免反复走底层分配器。",
          "引用计数 + 分代 GC 协作：`PyObject` 头部含 `ob_refcnt`，正常对象计数归零立即触发 `tp_dealloc` 归还 Block；只有可能产生循环引用的容器对象会挂到 GC 双向链表（0/1/2 三代），达到阈值触发标记清除。"
        ],
        followUps: [
          "Python 线上排查内存持续上涨（疑似内存泄漏）怎么定位？答：先区分是 Arena 碎片滞留还是真实引用泄漏。用标准库 `tracemalloc` 对比两次快照定位增长最多的代码行与对象类型，用 `objgraph` / `gc.get_referrers()` 查是谁还拽着对象引用（常见真凶：全局 dict 缓存无上限、闭包/回调循环引用未解绑、未关闭的文件/协程任务引用）。",
          "Python 3.13/3.14 去除 GIL 后，pymalloc 还能继续用吗？答：不能直接复用！传统 pymalloc 依赖 GIL 保证全局链表无锁安全，Free-Threaded 构建（PEP 703）已改用微软开源的线程安全分配器 **mimalloc**，通过线程本地堆避免跨核锁争用。"
        ],
        pitfalls: [
          "只背“引用计数 + 分代回收”，完全没提到 pymalloc 的 Arena/Pool/Block 分层分配机制（#4 面试官明说团队偏底层，只背 GC 过不了关）。",
          "误以为 `gc.collect()` 执行完就一定会立刻把内存还给操作系统使 `top` 里的 RSS 下降。"
        ],
        codeOrDiagram: [
          "CPython 内存管理四层模型：",
          "  Layer 3: 对象缓冲 (小整数[-5,256], intern字符串, dict/list freelist)",
          "  Layer 2: pymalloc (<= 512B 小对象分配器)         (> 512B 直接走 Layer 1)",
          "           Arena (256KB, mmap 申请/全空才 munmap 归还 OS)",
          "            └─ 64 x Pool (4KB, 单一 Size Class, used/full/empty 链表)",
          "                     └─ N x Block (8B~512B, freeblock 单链表 O(1) 分配)",
          "  Layer 1: C malloc / free",
          "  Layer 0: OS 虚拟内存 (mmap / VirtualAlloc)"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-15",
      topicId: "languages-frontend",
      subtopic: "Python GIL 演进、Free-Threaded 与协程/队列阻塞治理",
      question: "Python 最初为什么设计 GIL？Python 3.13/3.14 去除 GIL（Free-Threaded）的核心工程难点是什么？Python 协程原理及遇到队列阻塞时该如何治理？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-4", "xhs-11"],
      answer: {
        directAnswer: "早期设 GIL 是因引用计数若加细粒度锁会拖垮单线程且提高 C 扩展门槛。Python 3.13/3.14 去 GIL 难点在于：用偏置引用计数与不朽对象防原子操作伪共享、用 mimalloc 换掉 pymalloc、加容器细粒度锁并兼容海量 C 扩展。协程基于单线程事件循环，遇队列阻塞先排查同步代码卡死循环，再用有界队列+异步背压+超时池化治理。",
        steps: [
          "讲清 GIL 历史成因：不是“设计失误”，而是引用计数 + 单线程极致性能 + C 扩展低门槛（成就了 NumPy/PyTorch）下的工程权衡。",
          "拆解 PEP 703 去 GIL 的四大硬核难点：① 偏置引用计数 + 不朽对象解决原子增减与缓存行乒乓；② 用 mimalloc 替换非线程安全 pymalloc；③ 容器细粒度锁与临界区防死锁；④ 兼容 C-API 生态且单线程性能回退可控（控制在 ~5%-10% 内）。",
          "讲清协程与队列阻塞治理：asyncio 靠事件循环 + epoll/kqueue + await 协作切换；遇到队列阻塞先查是否误用阻塞同步 `queue.Queue` 卡死事件循环（应换 `asyncio.Queue` 或 `to_thread`），再看生产消费速率失衡（加 maxsize 背压、多 Worker 协程池、`asyncio.wait_for` 超时和降级丢弃）。"
        ],
        example: "阿里（#4）与腾讯 WXG（#11）组合实战场景：Agent 后端用 FastAPI + asyncio 跑多路并发 LLM 调用，某同学在 async 函数里调用了标准库同步 `queue.Queue().get()` 或同步 `requests.get()`，直接把整个单线程 Event Loop 锁死，所有其他用户的对话请求同时超时！排查用 `asyncio.get_running_loop().set_debug(True)` 抓出耗时超 100ms 的慢回调，改为 `asyncio.Queue` + `httpx.AsyncClient` + 有界背压后恢复。"
      },
      knowledgePoints: {
        summary: "GIL 用全局大锁换来了单线程速度与 C 生态；去 GIL 靠偏置引用计数+mimalloc+细粒度锁破局；协程高并发核心是绝不阻塞事件循环并控好队列背压。",
        keyPoints: [
          "GIL 真实影响边界：GIL 限制的是同一进程内多核并行执行 Python 字节码（CPU 密集型无法利用多核）；但在磁盘/网络 IO 或 C 扩展释放 GIL（如 NumPy/PyTorch 计算）期间，多线程依然可以并发。",
          "去 GIL（PEP 703, Python 3.13 实验 / 3.14 正式支持 Free-Threaded）关键技术：① 偏置引用计数（Biased Refcounting）：对象归属创建线程本地计数无锁操作，其他线程改共享计数，避免多核原子指令缓存行震荡；② 不朽对象（Immortal Objects，PEP 683）：`None`/`True`/小整数/类型对象永不改计数；③ mimalloc 替换 pymalloc；④ 延迟引用计数（Deferred RC）缓解模块/函数等热点对象争用。",
          "为什么拖了十几年才落地：历史上 Gilectomy 等项目都因为细粒度原子引用计数导致单线程暴跌 30%+ 且破坏 C 扩展兼容性而被否决；PEP 703 直到通过偏置计数+不朽对象+生态双版本过渡（`python3.14t`）才真正破冰。",
          "Python 队列阻塞治理清单：① 确认阻塞类型（同步 `queue.Queue` / `multiprocessing.Queue` 管道缓冲满导致子进程写阻塞 / `asyncio.Queue` 满导致 `await put()` 挂起）；② 给队列设 `maxsize` 显式背压并加超时 `timeout`；③ 消费者异常必须 `try/finally` 调用 `task_done()` 防 `join()` 永久死等；④ 消费慢时扩消费者协程池、合并批量处理或引入持久化外部 MQ（Redis Stream/Kafka）。"
        ],
        followUps: [
          "多进程 `multiprocessing.Queue` 为什么有时候子进程 `put()` 了数据却卡死不退出？答：底层走操作系统管道（Pipe），管道缓冲区有限（通常 64KB）；若父进程先 `p.join()` 等子进程结束而没把队列里的数据读空，子进程后台 feeder 线程会一直阻塞等待刷新管道，造成父子进程死锁！必须先消费完队列再 `join()`。",
          "在 Python 3.12 之前，做 CPU 密集型任务如何绕过 GIL？答：三种主流方案——① `multiprocessing` / `ProcessPoolExecutor` 多进程；② 核心计算下沉到释放 GIL 的 C/C++/Rust（PyO3）/Cython 扩展；③ 分布式任务队列（Celery/Ray）横向扩节点。"
        ],
        pitfalls: [
          "一提到去 GIL 就只会说“加上锁保护线程安全就行了”，说不出偏置引用计数、缓存行伪共享、mimalloc 和 C 扩展 ABI 兼容这几个决定成败的工程难点（#4 一面原题追问）。",
          "在 `asyncio` 协程里混用同步阻塞队列或同步 SDK，不知道单线程事件循环只要被卡住 1 秒，整个实例并发吞吐就归零。"
        ],
        codeOrDiagram: [
          "PEP 703 去 GIL 四大支柱：",
          "1. 偏置引用计数 (Biased RC)  -> 本线程无锁改 local_refcnt，跨线程原子改 shared_refcnt",
          "2. 不朽对象 (Immortal)       -> None/True/小整数跳过计数，彻底消除热点伪共享",
          "3. mimalloc 分配器           -> 替代非线程安全 pymalloc，支持多线程无锁本地堆",
          "4. 细粒度锁 + C-API 兼容     -> 字典/列表临界区锁；未声明 GIL-free 的扩展自动重开 GIL"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-16",
      topicId: "languages-frontend",
      subtopic: "Go GMP 调度模型与 Go vs Java 选型",
      question: "详解 Go 的 GMP 调度模型（G、M、P 各自职责、调度时机与 Work Stealing），并从工程落地角度对比 Go 与 Java 的核心区别。",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-16", "xhs-24"],
      answer: {
        directAnswer: "Go GMP 解耦了轻量协程 G、内核线程 M 和逻辑处理器 P：P 持本地队列 LRQ 与内存缓存消除全局锁争用，M 消费本地空了再查全局队列、netpoller 或 Work Stealing 偷一半 G，并由 sysmon 异步抢占。相比 Java，Go 胜在原生单二进制、低内存、快启动与极简并发，适合云原生与 Infra；Java 胜在 JIT 峰值性能与深厚企业级生态。",
        steps: [
          "定义三要素职责：G（Goroutine，初始栈仅 2KB 可动态扩缩）、M（OS 线程，真正执行指令，须绑 P 才能跑 Go 代码）、P（逻辑处理器，数量由 GOMAXPROCS 决定，含 256 槽本地队列 LRQ 和 mcache）。",
          "串讲调度流程与四大时机：找 G 顺序为 LRQ（每 61 次先查 GRQ 防饥饿）-> GRQ -> netpoller -> Work Stealing 偷其他 P 一半。触发切换时机：go 创建、Channel/锁阻塞、网络 IO 交 netpoller、同步 syscall（M 阻塞则 handoff 释放 P）以及 sysmon 10ms 信号抢占。",
          "工程对比 Go vs Java：从并发模型（2KB 协程 vs 传统 1MB 线程/JDK21 虚拟线程）、编译与部署（静态原生二进制 vs JVM 字节码+JIT）、GC 目标（Go 低延迟非分代三色标记 vs JVM 分代/G1/ZGC 高吞吐+低延迟）和生态适用场景展开。"
        ],
        example: "MiniMax（#16）与美团（#24）高频联动：假如一个 M 绑着 P 执行了一个耗时的同步文件 syscall 卡住了内核线程，Go 调度器会把 P 与这个阻塞的 M 解绑（handoff），交给空闲或新创建的 M2 继续消费该 P 队列里剩下的几百个 G，绝不会因为一个阻塞调用浪费掉一颗 CPU 核。"
      },
      knowledgePoints: {
        summary: "GMP 用 P 隔离局部队列避免全局锁争用，靠 netpoller + handoff + Work Stealing + 信号抢占榨干多核；Go 偏云原生与 Infra，Java 偏大型复杂业务。",
        keyPoints: [
          "为什么早期 GM 模型要引入 P：早期没有 P 时所有 M 竞争同一把全局队列大锁，且每个 M 都要挂独立内存缓存造成严重浪费与系统调用局部性破坏；引入 P 后实现无锁本地调度与 `mcache` 按核复用。",
          "防饥饿与 Work Stealing：M 每调度 61 次就优先从全局队列 GRQ 取 1 个 G，防止本地队列不断自产自消饿死全局队列；本地和全局都空时随机遍历其他 P 偷取一半 G 保持多核负载均衡。",
          "协作式到异步抢占（Go 1.14+）：早期 Go 只能在函数调用栈增长检查点抢占，遇到死循环 `for {}` 会把整个 P 卡死；Go 1.14 引入基于 `SIGURG` 信号的异步抢占，由 `sysmon` 监控线程检测运行超 10ms 的 G 强制打断调度。",
          "Go vs Java 选型视角：Agent Infra、网关、容器编排（K8s/Docker）、高并发 IO 代理首选 Go（内存省几倍、冷启动极快、无 JVM 调优负担）；大型电商/金融交易、复杂领域建模和需丰富中间件生态的系统首选 Java（Spring 生态完备、JIT 预热后长稳 CPU 计算强）。"
        ],
        followUps: [
          "Go 的网络 IO 阻塞和普通阻塞系统调用在 GMP 里处理有什么不同？答：网络 IO（epoll/kqueue）由 `netpoller` 异步托管，G 被挂起放进网络轮询器，M 直接切去跑同 P 的下一个 G，**不需要解绑 P 或新建 M**；而磁盘文件等同步阻塞 syscall 会真正卡住 OS 线程 M，必须由 `sysmon` 或调度器将 P `handoff` 给另一个 M。",
          "Go 的 GC 和 Java 的 GC 核心差异是什么？答：Go 采用**非分代、非移动、并发三色标记-清除 + 混合写屏障**，核心目标是将 STW 控制在亚毫秒级，牺牲部分吞吐且不支持对象移动整理（依赖 TCMalloc 思想的 mspan 分级缓解碎片）；Java 采用分代复制/整理（G1/ZGC），吞吐与内存整理能力更强但调优参数更复杂。"
        ],
        pitfalls: [
          "误以为 `GOMAXPROCS` 限制的是 OS 线程 M 的最大数量——错！它限制的是逻辑处理器 P 的数量（默认 CPU 核数），若大量 G 发生阻塞 syscall，M 的数量可以远超 P（默认上限 10000）。",
          "对比 Go 和 Java 时只停留在“Go 语法简单、Java 面向对象”，没有切入编译产物、内存占用、并发调度、GC 取舍和业务生态这些工程维度（#24 美团转语言面试核心考察点）。"
        ],
        codeOrDiagram: [
          "Go GMP 调度架构：",
          "              [ 全局队列 GRQ ] <---- (每 61 次检查防饥饿)",
          "                /          \\",
          "  +--- [ P0 (LRQ 256) ]   [ P1 (LRQ 256) ] <--- Work Stealing (偷一半)",
          "  |        |                   |",
          "  |      [ M0 ] (OS Thread)  [ M1 ] (OS Thread)",
          "  +--> 若 M0 同步 syscall 阻塞 -> P0 handoff 给空闲 M2",
          "       若 G 走网络 IO        -> 交 netpoller，M0 立刻切下一个 G"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-17",
      topicId: "languages-frontend",
      subtopic: "Java vs Python 垃圾回收机制深度对比",
      question: "Java（JVM）与 Python（CPython）的垃圾回收机制有哪些本质差异？各自如何解决循环引用与控制 STW 停顿？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-11", "xhs-20"],
      answer: {
        directAnswer: "JVM 完全基于可达性分析（Tracing GC），从 GC Roots 出发分代复制/整理，天然无视循环引用并通过 G1/ZGC 把大堆 STW 压至毫秒或亚毫秒级；CPython 以引用计数为主（即时释放、停顿分散），辅以三代标记-清除 GC 专门打破容器循环引用，但因 C 扩展持裸指针不可移动对象，只清除不压缩。",
        steps: [
          "对比存活判定算法：Java 走可达性分析（GC Roots 枚举 + 三色标记），循环引用只要与 Roots 断开就会被整体回收；Python 走引用计数为主，计数归零立刻销毁，另配循环 GC 专门打破容器环。",
          "对比内存整理与分代：Java 新生代用复制算法（Eden/Survivor）、老年代用标记-整理（或 G1 Region 局部复制），消除内存碎片；Python 对象物理地址不可搬移，只做标记-清除，靠 pymalloc 池化控碎片。",
          "对比并发与停顿控制：Java 借助多核并行/并发标记与读/写屏障（SATB、染色指针）支持几十 GB 大堆低延迟；Python 循环 GC 触发时会短暂 STW 且受 GIL 限制，大内存高并发服务常需调优阈值或禁用自动 GC 手动低峰清理。"
        ],
        example: "腾讯 WXG 三面原题（#11）：如果两个对象 `a.ref = b; b.ref = a` 之后再 `del a, b`，在 Java 中下一次 GC 从 Roots 遍历不到它俩会直接清理；在 Python 中它俩的 `ob_refcnt` 仍为 1 不会被引用计数释放，必须等 0 代容器分配净增量超过阈值（默认 700）触发分代循环 GC，通过减去容器内部互相引用计数发现有效计数归零才打破循环回收。"
      },
      knowledgePoints: {
        summary: "Java 是“可达性分析 + 分代整理 + 多核并发低停顿”，Python 是“即时引用计数 + 辅以三代循环检测 + 不移动对象”。",
        keyPoints: [
          "Java GC 演进主线：Serial/Parallel（高吞吐 STW 长）-> CMS（老年代并发标记清除，有碎片与浮动垃圾）-> G1（JDK 9+ 默认，Region 化分代、Remembered Set 记跨代引用、SATB 写屏障、按停顿目标优先回收价值最高 Region）-> ZGC/Shenandoah（染色指针+读屏障，并发转移对象，停顿亚毫秒级与堆大小无关）。",
          "Python 循环垃圾检测原理：仅跟踪可能形成环的容器对象（list/dict/set/tuple/类实例），维护 `gc_refs` 副本，遍历容器内所有引用把目标的 `gc_refs` 减 1；若一轮遍历后 `gc_refs > 0` 说明有外部真引用则标记存活并递归保活，剩余 `gc_refs == 0` 的就是孤立循环垃圾，统一拆环释放。",
          "Python 分代阈值（默认 `700, 10, 10`）：0 代分配数减去释放数超过 700 触发 0 代 GC；0 代跑 10 次触发 1 代 GC；1 代跑 10 次触发 2 代全量 GC。`gc.freeze()` 可把启动期加载的常驻对象移出扫描集合，显著降低多进程 Fork 后的写时复制（CoW）内存暴涨。",
          "三色标记漏标与屏障（Java 高频追问）：并发标记时若“黑色对象新指向白色对象，且灰色对象断开了到该白色对象的路径”就会漏标误删；G1 用 SATB（原始快照）记录删除的旧引用，CMS 用增量更新记录新插入的引用，ZGC 用读屏障在访问时自愈指针。"
        ],
        followUps: [
          "为什么 Python 不像 Java 那样彻底放弃引用计数，只用可达性分析 GC？答：引用计数带来极强的确定性（文件句柄、锁、大 GPU Tensor 一旦离开作用域立即释放，内存峰值更低），且海量 C 扩展深度绑定了 `Py_INCREF`/`Py_DECREF` 语义和不可移动的裸指针，彻底改写会摧毁整个 Python 生态。",
          "Instagram 在 Python 多进程服务里为什么曾直接调用 `gc.disable()`？答：Linux `fork()` 子进程靠写时复制（CoW）共享父进程内存页；Python 每次运行循环 GC 都会修改对象头部的 `gc_refs` 字段，导致大量只读共享页触发 CoW 拷贝、内存翻倍！关闭自动 GC 或配合 `gc.freeze()` 可省下巨额内存。"
        ],
        pitfalls: [
          "把 Python GC 简化成“Python 只有引用计数”，漏掉分代循环检测机制；或者误以为 Python 像 Java 一样会在 GC 时压缩整理内存。",
          "讲 Java GC 只背“新生代老年代”，说不清 G1 的 Region/SATB 或三色标记漏标原因。"
        ],
        codeOrDiagram: [
          "维度         | Java (JVM: G1 / ZGC)          | Python (CPython)",
          "-------------+-------------------------------+----------------------------------",
          "核心算法     | 可达性分析 (GC Roots)         | 引用计数(主) + 三代循环检测(辅)",
          "循环引用     | 天然可回收                    | 计数无法处理，靠容器标记清除拆环",
          "即时性       | 延迟批量回收                  | 引用归零立即释放，资源释放及时",
          "内存压缩     | 支持复制/整理，消除碎片       | 不移动对象(C裸指针)，靠 pymalloc",
          "并发与停顿   | 多核并发标记转移 (ms/亚ms)    | 循环 GC 触发短暂 STW"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-18",
      topicId: "languages-frontend",
      subtopic: "编译原理全流程与词法分析 Lexer 实现",
      question: "编译器从源码到可执行代码的完整流程是什么？词法分析（Lexer / 分词）底层具体是如何实现的？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-14"],
      answer: {
        directAnswer: "编译分六阶段：前端做词法分析出 Token、语法分析构 AST、语义检查并生成统一 IR，后端做优化和目标机器码生成。词法分析器本质是确定有限自动机（DFA）：自动生成派把正则经 Thompson 转 NFA、子集构造转最小化 DFA 转移表，工业编译器也常手写状态机，均按“最长匹配 + 关键字优先”规则 O(n) 切分字符流。",
        steps: [
          "先总览编译六阶段（前后端解耦）：前端解决“看懂源码语义”产出统一 IR（如 LLVM IR），后端解决“面向特定 CPU 生成高效机器码”，由此实现 M 种语言 × N 种架构只需 M+N 而非 M×N 个编译器。",
          "深入词法分析（Lexer）两种落地实现：① 表驱动自动机派（Lex/Flex）：正则 -> Thompson 构造 NFA -> 子集构造法转 DFA -> Hopcroft 最小化生成二维状态转移表，逐字符查表跳转；② 手写状态机派（GCC/Clang/Go/Rust）：基于 `switch(ch)` + 前瞻指针（peek/双缓冲）手写 DFA，性能更高且错误提示更精准。",
          "必答两条分词消歧规则：① 最长匹配原则（Maximal Munch），遇到 `>=` 贪心吃满两个字符而非拆成 `>` 和 `=`，`return1` 识别为标识符而非关键字+数字；② 优先级规则，同等长度匹配多个模式时按定义顺序（通常关键字优先于普通标识符）。"
        ],
        example: "小红书一面真实凉经挂点（#14）：面试官问“编译器分词具体怎么实现”，候选人只答出“词法分析、语法分析”名词就卡壳。如果现场举例扫描 `ifx >= 10`：从初态读 `i`->`f`->`x` 停在空格（最长匹配成 IDENT `ifx` 而非 KEYWORD `if`），跳过空白，读 `>` 后前瞻 `=` 进入 `GE` 终态输出 `>=`，再读 `1`->`0` 输出 INT `10`，再引出 NFA->DFA 确定化，瞬间变加分题。"
      },
      knowledgePoints: {
        summary: "编译前端产出 IR、后端做优化和目标码生成；词法分析本质是遵循“最长匹配 + 优先级”的 DFA 状态机（正则->NFA->DFA 或手写）。",
        keyPoints: [
          "前后端解耦价值：以 LLVM 为例，Clang(C++)、rustc(Rust)、Swift 共用前端生成标准 LLVM IR，再复用同一套中端优化 Pass（常量折叠、死代码消除、循环不变量外提）和 x86/ARM 后端代码生成。",
          "正则 -> NFA -> DFA 转换链：① Thompson 构造法将正则（连接/并/闭包）拼成带 ε-转移的 NFA；② 子集构造法把 NFA 状态集合映射为 DFA 单个状态消除不确定性；③ Hopcroft 划分算法合并等价状态得到最小 DFA，扫描输入时无需回溯，时间复杂度严格 O(n)。",
          "双缓冲（Double Buffering）与哨兵（Sentinel）：为减少逐字符系统调用与边界判断，经典 Lexer 把源码分块读入两块交替缓冲区，每块末尾放 EOF 哨兵字符，扫描循环内只需判断一次哨兵即可处理跨块读取。",
          "词法分析 vs 语法分析分工：词法分析用正则文法（Chomsky 3 型）识别扁平 Token 序列并过滤空白/注释；语法分析用上下文无关文法（Chomsky 2 型，如递归下降 LL / 移进归约 LR）处理嵌套括号与表达式优先级，构造 AST。"
        ],
        followUps: [
          "既然正则能做分词，为什么语法分析不能也用正则，而必须用上下文无关文法？答：有限自动机（DFA）只有有限个状态、没有栈记忆能力，无法识别任意深度嵌套的结构（如配对括号 `((()))` 或嵌套 `if-else`），这是泵引理证明的理论边界，必须由带栈的下推自动机/语法分析器完成。",
          "主流工业级编译器（Clang、Go、Rust）为什么大多选择手写 Lexer/Parser 而不用 Flex/Bison 自动生成？答：手写递归下降与状态机在词法/语法出错时更容易恢复并给出精准友好的报错信息，且更容易处理上下文相关特例（如 C++ 的 `>>` 模板右尖括号与右移运算符歧义），同时方便集成到 IDE 增量解析（LSP）。"
        ],
        pitfalls: [
          "只背出编译阶段名称，答不出 NFA->DFA 转换、状态转移表或最长匹配原则（#14 凉经直接扣分点）。",
          "把编译器分词（Lexer，按 DFA 规则精确切分 Token）和大模型分词（Tokenizer，如 BPE/WordPiece 按统计子词频次合并）混为一谈——面试中顺带点明两者区别反而显得视野很宽。"
        ],
        codeOrDiagram: [
          "编译全流程：",
          "源码 -> [词法分析 Lexer] -> Token流 -> [语法分析 Parser] -> AST",
          "     -> [语义分析/类型检查] -> [IR 中间代码] -> [优化 Pass] -> [目标汇编/机器码]",
          "",
          "词法分析自动机推导与示例 (匹配 >= 和 >)：",
          "  Regex --(Thompson)--> NFA --(子集构造)--> DFA --(最小化)--> 转移表",
          "  [S0] --'>'--> [S1(接受 >)] --'='--> [S2(接受 >=)]  (最长匹配优先输出 >=)"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-19",
      topicId: "os-linux",
      subtopic: "容器底层原理、网络模型与存储卷",
      question: "容器的底层实现原理是什么（Namespace / Cgroups / UnionFS）？容器与虚拟机有何核心区别？容器网络模型与存储卷挂载是如何实现的？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-3"],
      answer: {
        directAnswer: "容器本质是受限的宿主机进程，由三大 Linux 内核能力构成：Namespace 隔离资源视图、Cgroups 限额 CPU/内存/IO、OverlayFS 靠写时复制实现镜像分层。容器与 VM 最大区别是共享宿主机内核，轻快但隔离弱于 VM。网络靠 veth pair + 网桥/CNI 打通，存储卷靠 bind mount 绕过联合文件系统实现持久化。",
        steps: [
          "拆解容器三大底层支柱：① Namespace（PID/NET/MNT/UTS/IPC/USER/CGROUP 7 类隔离，让进程以为独占机器）；② Cgroups（v1/v2，用层级文件树限制 CPU quota、内存上限防 OOM 殃及宿主机）；③ OverlayFS（只读 lowerdir + 可写 upperdir 合并为 merged 视图，写时复制 CoW）。",
          "对比容器与虚拟机（VM）：VM 通过 Hypervisor 虚拟化硬件运行独立 Guest OS 内核，强隔离但资源重、启动慢；容器无独立内核、轻快密集，但存在内核漏洞逃逸风险（因此 AI Agent 执行不可信代码时常选 Firecracker MicroVM 或 gVisor 折中）。",
          "讲清网络与存储机制：单机网络用 `veth pair` 一端放容器 NET NS、一端插宿主机 `docker0` 网桥配 NAT，跨主机用 CNI（Flannel VXLAN 封包或 Calico BGP 路由）；存储卷通过 Linux `bind mount` 直接挂载宿主机目录或远端存储，绕过 OverlayFS 实现数据持久化与原生读写性能。"
        ],
        example: "阿里云 Agent Infra 二面（#3）落地结合：若直接用普通 Docker 容器给 Agent 跑用户提交的 Python 代码，由于共享宿主机内核，容器内一旦利用 Linux 内核提权漏洞就可能逃逸到宿主机；因此工程上会叠加 seccomp 禁危险 syscall、只读根文件系统、Cgroups 严控内存与 PID 数（防 fork 炸弹），或在多租户高危场景改用 Kata/Firecracker MicroVM。"
      },
      knowledgePoints: {
        summary: "容器 = Namespace（看不见）+ Cgroups（用不超）+ OverlayFS（镜像分层）；比 VM 轻在共享内核，网络靠 veth+CNI，存储靠 bind mount。",
        keyPoints: [
          "Namespace 与 `clone()` 系统调用：创建容器时通过 `clone(CLONE_NEWPID | CLONE_NEWNET | CLONE_NEWNS ...)` 让新进程进入独立命名空间，容器内 PID 1 进程在宿主机上只是一个普通高编号进程。",
          "Cgroups CPU 与内存限制细节：CPU 限流靠 CFS 的 `cpu.cfs_quota_us / cpu.cfs_period_us`（如 50000/100000 限 0.5 核）；内存超限时触发容器内 OOM Killer 杀进程（Exit Code 137）。注意容器内老版 `top/free` 默认读宿主机 `/proc`，需靠 lxcfs 或感知 cgroup 文件读取真实配额。",
          "OverlayFS 写时复制（CoW）：镜像每一层都是只读的 `lowerdir`，多容器共用同一份只读层极大省磁盘；容器修改文件时才把文件从 lowerdir 复制到本容器独占的 `upperdir` 再改，删文件则在 upperdir 写一个 whiteout 遮蔽标记。",
          "容器网络跨主机两大路线：① Overlay 覆盖网络（如 Flannel VXLAN），把容器数据包二次封装进宿主机 UDP 报文，对底层网络零要求但有封包拆包 CPU 开销；② Underlay 路由模式（如 Calico BGP），直接把 Pod 网段路由写入宿主机路由表，无封包损耗性能接近物理网卡。"
        ],
        followUps: [
          "为什么容器内的数据库或高 IO 日志不建议直接写在容器根文件系统，而必须挂载 Volume？答：根文件系统走 OverlayFS，修改大文件触发 CoW 整文件拷贝开销极大，且容器销毁时 upperdir 随之一同删除丢失数据；挂载 Volume 使用 `bind mount` 绕过 UnionFS 直接落宿主机或分布式块存储，既持久又无 CoW 损耗。",
          "Docker 容器里为什么通常建议把进程作为前台 PID 1 运行，且注意处理 SIGTERM？答：容器生命周期绑定 PID 1，后台守护化会导致 PID 1 退出容器立刻停止；另外 Linux 对 PID 1 默认忽略未注册处理器的新号（包括 SIGTERM），导致 `docker stop` 必须苦等 10 秒才被 SIGKILL 强杀，需用 `tini` 或应用显式捕获信号并回收僵尸进程。"
        ],
        pitfalls: [
          "把容器说成“精简版虚拟机”——暴露对 Linux 内核共享本质理解不到位。",
          "只记得 Namespace 和 Cgroups 两个名词，说不清 OverlayFS 写时复制、veth pair 网络通路以及 Volume 为什么能持久化。"
        ],
        codeOrDiagram: [
          "宿主机 Linux Kernel (共享)",
          "  +----------------------------------------------------------+",
          "  | 容器 A (PID 1, 实为宿主机 PID 2345)                       |",
          "  |  - Namespace: 独立 PID/NET/MNT/UTS/IPC/USER 视图         |",
          "  |  - Cgroups  : CPU <= 2核, Mem <= 4GB, PIDs <= 256        |",
          "  |  - OverlayFS: merged = lowerdir(只读镜像) + upperdir(可写)|",
          "  |  - Net/Vol  : veth0 <-> docker0/CNI ; Volume bind mount  |",
          "  +----------------------------------------------------------+"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-20",
      topicId: "os-linux",
      subtopic: "K8s 核心架构、Pod/Service/HPA 与 CRD",
      question: "K8s 的 Master 与 Node 核心组件有哪些？Pod 生命周期、Service 与 kube-proxy 负载均衡、HPA 自动扩缩容以及 CRD 扩展机制是如何工作的？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-3"],
      answer: {
        directAnswer: "K8s Master 由 apiserver、etcd、scheduler 和 controller-manager 组成，Node 由 kubelet、kube-proxy 和容器运行时组成，靠 List-Watch 调谐收敛状态。Pod 借三大探针与 PreStop 管理生命周期；Service 靠 kube-proxy（iptables/IPVS）负载均衡；HPA 按指标自动扩缩，CRD + Operator 扩展声明式运维。",
        steps: [
          "理清 Master/Node 组件协作：一切状态变更必须经 apiserver 校验落盘 etcd，其余组件均通过 List-Watch 监听事件，异步驱动“当前状态 -> 期望状态”收敛（Reconcile）。",
          "串讲 Pod 生命周期与优雅退出：Pending -> InitContainer 串行准备 -> 主容器启动 + Startup/Readiness/Liveness 探针 -> Running -> 删除时并行“摘除 Endpoints 流量 + 发 SIGTERM 执行 PreStop” -> 超时 SIGKILL。",
          "讲清 Service 网络、HPA 与 CRD：Service 通过 Label Selector 关联 EndpointSlice，kube-proxy 用 iptables（O(n) 链式）或 IPVS（O(1) 哈希表）实现 ClusterIP 转发；HPA 周期拉取 Metrics Server 指标按比例扩缩；CRD 注册新 API Schema 并由自定义 Controller（Operator）监听调谐。"
        ],
        example: "阿里云 Agent Infra 二面（#3）结合案例：在 AI 平台里管理 Sandbox 池或大语言模型推理实例，常定义 `SandboxPool` CRD，声明期望预热副本数和镜像模板；自定义 Operator 监听该 CRD 变更，自动维护热池 Pod、回收超时沙箱并结合自定义队列积压指标通过 HPA 动态弹性扩容。"
      },
      knowledgePoints: {
        summary: "K8s 的灵魂是“声明式 API + etcd 单源状态 + List-Watch 调谐循环”，Service 解决动态服务发现，HPA 解决弹性，CRD/Operator 实现架构可扩展。",
        keyPoints: [
          "三大核心探针分工：① StartupProbe（保护慢启动应用，通过前不启用另外两个探针）；② ReadinessProbe（就绪探针，失败时把 Pod 从 Service Endpoints 摘除不接流量，不重启容器）；③ LivenessProbe（存活探针，失败则重启容器自愈，如进程死锁）。",
          "Service 与 kube-proxy 模式演进：Service 提供稳定 ClusterIP 和 CoreDNS 域名；`iptables` 模式随 Service 增多规则呈 O(n) 线性膨胀且更新全量重载；`IPVS` 模式基于内核哈希表 O(1) 查找并支持 rr/lc/sh 等负载均衡算法；现代云原生更进一步采用 eBPF（Cilium）在内核套接字层直连转发，彻底绕过 kube-proxy。",
          "HPA 扩缩容机制：HPA Controller 默认每 15s 拉取资源指标（CPU/Mem）或自定义业务指标（如推理请求队列长度），按 `期望副本 = ceil(当前副本 * 当前指标 / 目标指标)` 调整目标副本，并内置缩容冷却窗口（默认 5 分钟 stabilizationWindow）防止抖动。",
          "CRD + Operator（Controller Pattern）：CRD 仅负责向 apiserver 注册新的声明式数据结构（类似数据库建表）；真正干活的是 Operator 里的 Controller，利用 Informer（本地缓存 + List-Watch）感知变化，在幂等的 `Reconcile()` 循环中把集群推向目标状态。"
        ],
        followUps: [
          "删除一个正在提供 HTTP 服务的 Pod 时，为什么客户端偶尔还是会收到 502/Connection Reset？答：因为删除 Pod 时，“kube-proxy/Ingress 异步同步摘除 Endpoints”与“kubelet 给容器发 SIGTERM”是并行进行的！如果容器瞬间关闭监听端口，但转发规则还没删完，在途新请求就会打到已关端口报 502。标准解法是在 `PreStop` 钩子里 `sleep 5~10s` 等摘流完成，再优雅关停应用。",
          "Scheduler 调度一个 Pod 具体经过哪两步？答：先 **Filter（预选）** 过滤掉资源不足、端口冲突、不满足节点亲和性或污点容忍（Taints/Tolerations）的节点；再 **Score（优选）** 对剩余候选节点按负载均衡、镜像局部性、反亲和性等插件打分，选最高分绑定。"
        ],
        pitfalls: [
          "混淆 Readiness 和 Liveness 探针，把依赖外部 DB 抖动的检查塞进 LivenessProbe——导致 DB 闪断时 K8s 疯狂重启全部应用 Pod 引发级联雪崩。",
          "只知道 CRD 是“自定义资源”，说不出它必须搭配自定义 Controller（Informer + Reconcile 循环）才能真正生效。"
        ],
        codeOrDiagram: [
          "K8s 控制循环与流量路径：",
          "  kubectl / Operator ---> [ kube-apiserver ] <---> [ etcd ]",
          "                              ^   ^   ^",
          "              (List-Watch) ---+   |   +--- (List-Watch)",
          "          [ scheduler ]    [ controller-mgr / HPA / Custom Operator ]",
          "                                  |",
          "  Node: [ kubelet ] 管 Pod生命周期 ; [ kube-proxy (IPVS/iptables) ] 转发 Service -> Pod"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-21",
      topicId: "os-linux",
      subtopic: "K8s StatefulSet 主从流量路由与零停机发布",
      question: "K8s 有状态部署（StatefulSet）时，如何确保读写流量被准确转发到对应的主从节点？如何实现零停机蓝绿部署与金丝雀发布？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-15"],
      answer: {
        directAnswer: "StatefulSet 只保证稳定标识与存储，无法感知主从切主。主从路由常用两种方案：由 Operator/Sidecar 探测角色动态打 `role=master/replica` 标签配双 Service 读写分离，或前置 ProxySQL/Envoy 代理层感知拓扑。蓝绿部署并存两套环境，就绪后原子切换 Service/Ingress 指向，配 Readiness 与 PreStop 实现零停机与秒级回滚。",
        steps: [
          "点明 StatefulSet 原生局限：稳定域名 `pod-0.headless` 不等于永远是主节点，一旦发生 Failover 切主，`pod-1` 升主后若仍按序号路由写请求就会写到只读从库报错。",
          "给出主从路由三大工程方案：① 动态 Label + 双 Service（Operator/探针 Sidecar 维护 `role=master/replica` 标签，写 Service 只选 master，读 Service 只选 replica）；② 专用代理层（ProxySQL / Redis Sentinel / Envoy 动态发现拓扑）；③ 客户端直连 Headless Service DNS 列表并自行维护主从连接池。",
          "拆解蓝绿与金丝雀零停机发布：蓝绿同时跑 v1(blue) 与 v2(green) 两套 Deployment，v2 经探针全绿与内部冒烟后，原子修改 Service selector 或 Ingress 路由切 100% 流量（回滚只需切回标签）；金丝雀通过 Ingress/Gateway API/Istio 按 1%->10%->50%->100% 渐进切流，辅以 PreStop 延迟摘流保证零停机。"
        ],
        example: "MiniMax 稳定性组一面（#15）落地场景：部署主从推理缓存或数据库 StatefulSet 时，若切主期间动态标签刷新有 1~2 秒延迟，可同时在主库侧配置 `super_read_only=ON`（降级从库立刻拒写），并让应用/代理遇到只读错误自动重试新主，避免脑裂双写。"
      },
      knowledgePoints: {
        summary: "StatefulSet 管身份和存储，主从流量路由必须靠“动态角色标签+读写 Service”或“拓扑感知代理层”；蓝绿以双倍资源换秒级切换与回滚。",
        keyPoints: [
          "StatefulSet 三大特性：① 稳定唯一的网络标识（搭配 Headless Service `clusterIP: None` 生成确定 DNS）；② 稳定持久化存储（每个副本绑定专属 PVC，重建挂回原卷）；③ 有序部署、有序扩缩与有序优雅删除。",
          "动态角色标签（Role Label）模式细节：如 MySQL/Redis Operator 或每 Pod 内的 Sidecar 定期检查数据库复制角色，发现 `db-1` 升主后调用 apiserver Patch 标签：`db-1 -> role=master`、`db-0 -> role=replica`；前端建 `svc-write(selector: role=master)` 与 `svc-read(selector: role=replica)` 自动收敛 EndpointSlice。",
          "蓝绿部署 vs 滚动更新 vs 金丝雀：滚动更新省资源但新旧版本会长时间混跑；蓝绿部署无版本混跑、切换与回滚都是秒级，但需双倍算力成本（GPU 推理集群常采用按比例金丝雀以节省昂贵显卡资源）；金丝雀可按权重或特定 Header（内部测试用户）精准放量。",
          "零停机三保险：① 配置合理的 `ReadinessProbe`（新 Pod 未预热/未加载模型前绝不进 Endpoints）；② 配置 `PreStop: sleep 10` + 优雅停机超时（排空存量长连接，防 502）；③ 配置 `PodDisruptionBudget (PDB)` 防止节点维护驱逐导致可用副本跌破底线。"
        ],
        followUps: [
          "大模型 GPU 推理服务显存极贵，直接搞双倍资源的蓝绿部署成本太高怎么办？答：采用**金丝雀渐进发布（如 Argo Rollouts + Istio/Gateway API）**或**弹性借用临时节点**：先起 10% 新版副本切 10% 流量，观察 TTFT、TPOT 和报错率达标后，按 25% -> 50% -> 100% 边扩新版边缩旧版，峰值额外开销仅 10%~20%。",
          "蓝绿切换如果涉及数据库 Schema 变更，怎么防止切回旧版本失败？答：严格遵守向后兼容（Expand-and-Contract），新版本发布前只做兼容旧版本的增量 DDL，绝不删改旧列，确保随时切回蓝环境代码仍能正常读写数据库。"
        ],
        pitfalls: [
          "以为把 `db-0` 写死成主库域名就能解决主从路由（#15 稳定性组核心考题）——一旦主节点故障切换，`db-0` 变成从库，写流量全挂。",
          "讲蓝绿部署只说“改一下 Service selector”，忽略了数据库兼容性、长连接断开与 `PreStop` 摘流竞态导致的切流瞬间报错。"
        ],
        codeOrDiagram: [
          "StatefulSet 主从流量动态路由 (Operator/Sidecar 打标模式)：",
          "  写流量 -> [ svc-write (selector: role=master)  ] ---> db-1 (role=master)",
          "  读流量 -> [ svc-read  (selector: role=replica) ] ---> db-0, db-2 (role=replica)",
          "  * 发生 Failover 切主时，Operator 自动更新 Pod Label，EndpointSlice 自动切换 *",
          "",
          "蓝绿部署切换：Ingress/Service selector: version=blue  ===(原子切换)===>  version=green"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-22",
      topicId: "os-linux",
      subtopic: "进程/线程、堆栈内存与死锁治理",
      question: "进程与线程有什么本质区别？操作系统中栈和堆的内存分配有何差异？死锁的四个必要条件是什么，工程上如何预防、避免与排查？",
      difficulty: "medium",
      tracks: ["backend", "agent"],
      postIds: ["xhs-8", "xhs-14"],
      answer: {
        directAnswer: "进程是资源分配基本单位（独立地址空间与页表），线程是 CPU 调度基本单位（共享进程堆与 FD、私有栈，切换无需刷页表开销小）。栈由系统自动按 LIFO 管理、快但小；堆由程序或 GC 动态分配、大但有碎片风险。死锁四必要条件为互斥、占有且等待、不可剥夺、循环等待，工程上最常用全局按序加锁和带超时 tryLock 预防。",
        steps: [
          "对比进程与线程：从资源隔离（独立虚拟内存/页表 vs 共享堆/代码段/FD）、切换成本（进程切页表导致 TLB 缓存失效 vs 线程仅切上下文寄存器与栈指针）和健壮性（进程崩溃互不影响 vs 单线程非法访问可能拖垮整个进程）切入。",
          "对比栈与堆：分清管理方式（编译器/OS 自动 vs 程序员/malloc/GC）、空间大小（默认几 MB 易栈溢出 vs 可达 GB 级）、生长方向（栈向低地址、堆向高地址）和分配速度（移动栈指针指令级 vs 空闲链表/内存池查找+锁竞争）。",
          "讲透死锁四条件与工程手段：背熟四必要条件（互斥、占有且等待、不可剥夺、循环等待）；工程落地核心破“循环等待”（全局锁排序）和“占有且等待”（`tryLock` 超时退避），数据库用等待图检测主动回滚小事务。"
        ],
        example: "经典转账死锁与破局：线程 1 锁账户 A 再锁账户 B，线程 2 锁账户 B 再锁账户 A，并发即刻形成循环等待死锁。工程一行破局：无论谁转给谁，统一按 `min(account_id)` 先锁小 ID、再锁大 ID，从数学上彻底消灭环路。"
      },
      knowledgePoints: {
        summary: "进程隔资源、线程跑调度；栈快小自动、堆大灵活有碎片；治死锁最稳工程招是“全局锁排序”破循环等待与“超时退避”。",
        keyPoints: [
          "上下文切换隐性成本：进程切换除保存寄存器外，核心慢在切换 CR3 页表寄存器导致 CPU 的 TLB（快表）清空及 L1/L2 Cache 大量冷失效；同进程线程切换共享页表无需刷 TLB，但高频争抢仍会带来 Cache Line 失效。",
          "操作系统栈/堆 vs 数据结构栈/堆：注意区分！OS 内存里的栈确实是 LIFO 压栈出栈；但 OS 内存里的堆（Heap）并不是二叉堆数据结构，而是一大片由分配器（ptmalloc/tcmalloc/jemalloc）通过 `brk`/`mmap` 管理、用空闲链表或分级缓存分配的动态内存区。",
          "死锁四大治理流派：① 预防（破坏四条件之一，如按固定顺序加锁破循环等待、一次性申请全量资源）；② 避免（银行家算法，理论经典但线上动态资源难以预知上限，少用于通用业务）；③ 检测与解除（MySQL InnoDB 的 Wait-for Graph 死锁检测，发现环路立刻回滚 Undo 量最小的事务）；④ 鸵鸟策略/超时兜底（设锁超时强制释放重试）。",
          "线上死锁快速排查工具：Java 用 `jstack <pid>` 直接在文末标出 `Found one Java-level deadlock`；Linux C/C++ 用 `pstack`/`gdb thread apply all bt`；MySQL 用 `SHOW ENGINE INNODB STATUS` 查看 `LATEST DETECTED DEADLOCK`。"
        ],
        followUps: [
          "多线程程序里，为什么一个线程栈上的局部变量通常不需要加锁，但把它的指针传给另一个线程就非常危险？答：每个线程拥有独立调用栈，正常情况下仅本线程访问无竞争；一旦把栈变量地址暴露给其他线程，不仅有并发读写竞争，更致命的是原线程函数返回后栈帧立刻被销毁复用，其他线程持有的就是悬垂指针（Dangling Pointer），直接导致内存踩踏崩溃。",
          "协程（Goroutine/Python asyncio）相比线程又有什么区别？答：线程由 OS 内核态调度（切换陷内核、栈常占 1~8MB），单机通常几千个即达瓶颈；协程在用户态调度（无需切内核态、初始栈仅几 KB 或无独立栈），单机轻松承载数十万并发 IO 任务。"
        ],
        pitfalls: [
          "漏背死锁四个必要条件中的某一个，或者只会背教科书里的“银行家算法”，答不出工程中最实用的“全局按序加锁 + 超时 `tryLock` + `jstack`/等待图排查”。",
          "把内存分布里的“堆（Heap）”错误解释成“数据结构里的最大/最小二叉堆”。"
        ],
        codeOrDiagram: [
          "进程虚拟地址空间布局 (由高到低)：",
          "  +-----------------------+ 高地址",
          "  | 栈 (Stack)     ↓      | 自动管理, 线程私有, 存函数帧/局部变量 (MB级, 极快)",
          "  |   ... 空闲映射区 ...  |",
          "  | 堆 (Heap)      ↑      | 动态 malloc/GC, 线程共享 (GB级, 需防泄漏与碎片)",
          "  | BSS / Data / Text     | 全局静态变量与只读代码段 (线程共享)",
          "  +-----------------------+ 低地址",
          "",
          "死锁四条件: 互斥 + 占有且等待 + 不可剥夺 + 循环等待 (破环最简单: 统一按资源ID升序加锁)"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-23",
      topicId: "network",
      subtopic: "输入 URL 全链路与 TCP 滑动窗口/UDP 对比",
      question: "在浏览器输入 URL 敲回车到看到页面渲染出来中间发生了什么？TCP 请求头里的滑动窗口字段有什么用？TCP 与 UDP 的核心区别是什么？",
      difficulty: "high",
      tracks: ["backend", "frontend", "agent"],
      postIds: ["xhs-8", "xhs-24"],
      answer: {
        directAnswer: "输入 URL 回车依次经历：URL 解析与缓存检查 -> DNS 解析 -> TCP 三次握手（+TLS） -> HTTP 请求响应 -> 浏览器构建 DOM/CSSOM、合成渲染树、布局绘制上屏。TCP 头部滑动窗口（rwnd）用于端到端流量控制，接收方借此通告剩余缓冲防止打爆自己（实际窗口取 `min(rwnd, cwnd)`）。TCP 面向连接可靠有序，UDP 无连接低开销保留报文边界。",
        steps: [
          "按五阶段串起浏览器全链路：① 解析 URL 与强缓存校验；② DNS 解析（浏览器->OS->本地 DNS 递归查根/TLD/权威服务器）；③ 传输层建连（TCP 3 次握手 + TLS 握手）；④ HTTP 请求响应（CDN/LB/后端处理）；⑤ 浏览器关键渲染路径（HTML->DOM、CSS->CSSOM -> Render Tree -> Layout -> Paint -> Composite）。",
          "精准解释 TCP 滑动窗口：头部 16 位 Window 字段承载接收窗口 `rwnd`（配合 Window Scale 选项可扩展超 64KB），接收方随 ACK 动态通告当前可接收字节数，发送方限制未确认在途数据 `<= min(rwnd, cwnd)`，同时清晰区分“流量控制（护接收端）”与“拥塞控制（护中间网络）”。",
          "对比 TCP 与 UDP：从连接性、可靠性（序号/ACK/重传/排序）、报文边界（字节流有粘包拆包 vs 独立数据报）、头部开销（20B+ vs 8B）及典型场景（HTTP/DB/RPC vs DNS/音视频/游戏/HTTP3 QUIC）收尾。"
        ],
        example: "美团一面原题（#24）追问滑动窗口场景：若接收端业务线程卡顿来不及 `read()` 消费内核接收缓冲区，TCP 回包里的 Window 会一路降到 0（Zero Window），发送方收到后立刻暂停发送并启动持续计时器定期发 1 字节窗口探测（Zero Window Probe），直到接收端腾出空间通告新窗口才恢复传输，防止把接收端撑爆丢包。"
      },
      knowledgePoints: {
        summary: "URL 全链路考“DNS -> 建连 -> HTTP -> 渲染”闭环；TCP 滑动窗口实现接收方驱动的流量控制，实际发送窗口受 `min(rwnd, cwnd)` 双重约束。",
        keyPoints: [
          "DNS 缓存与解析路径：浏览器缓存 -> OS 缓存/hosts -> 路由器 -> 本地 ISP 递归 DNS ->（未命中则迭代查）根域名服务器 -> 顶级域（.com）-> 权威域名服务器；生产上常用 DNS 预解析（`dns-prefetch`）与 CDN 就近调度降低首跳延迟。",
          "浏览器关键渲染路径优化：HTML 解析遇同步 `<script>` 会阻塞 DOM 构建，需用 `defer`/`async`；CSSOM 阻塞渲染但不阻塞 HTML 解析；尽量避免频繁触发布局回流（Reflow/Layout），动画优先走 GPU 合成层属性（`transform`/`opacity`）。",
          "流量控制（rwnd）vs 拥塞控制（cwnd）：滑动窗口（rwnd）解决**点对点接收速率不匹配**，体现在 TCP 头部字段；拥塞控制（cwnd，含慢启动、拥塞避免、快重传、快恢复）解决**中间路由器网络拥塞**，由发送端根据丢包/RTT 内部估算，两者共同决定发送上限 `min(rwnd, cwnd)`。",
          "为什么 HTTP/3 放弃 TCP 改用基于 UDP 的 QUIC：TCP 的队头阻塞（HOL Blocking）导致单包丢失会卡住同一连接上所有 HTTP/2 多路复用流，且内核态握手延迟高；QUIC 在 UDP 之上于用户态实现独立流级可靠传输、0-RTT/1-RTT 合并 TLS 握手和连接迁移（切 WiFi/5G 不断连）。"
        ],
        followUps: [
          "TCP 头部 Window 字段只有 16 位（最大 65535 字节），在如今千兆/万兆高带宽长延迟网络下岂不是跑不满带宽？答：是的！因此 RFC 7323 引入了 **Window Scale（窗口缩放因子）**选项，在三次握手 SYN 包中协商左移位数（最多 14 位），把实际窗口上限扩大到约 1GB，充分跑满高 BDP（带宽时延积）链路。",
          "既然 TCP 是面向字节流没有报文边界，应用层 RPC/自定义协议怎么解决粘包和拆包？答：四种通用封装方式——① 固定消息长度；② 特殊分隔符（如 HTTP 头部 `\r\n\r\n`、Redis RESP）；③ **长度前缀帧（Length-Field）**，头部先写 4 字节 Body 长度再跟内容（Netty/gRPC/Dubbo 主流方案）；④ 短连接发送完直接关闭。"
        ],
        pitfalls: [
          "把 TCP 头部滑动窗口（流量控制 `rwnd`）和拥塞窗口（拥塞控制 `cwnd`）混为一谈，误以为 `cwnd` 也写在 TCP 请求头里。",
          "答“浏览器输入 URL 到渲染”只讲到 TCP 三次握手和返回 HTML 就停了，漏掉 DNS 递归/迭代差异以及浏览器的 DOM/CSSOM/RenderTree/Layout/Paint 渲染阶段。"
        ],
        codeOrDiagram: [
          "输入 URL 全链路：",
          "URL解析/缓存 -> DNS解析 -> TCP 3次握手(+TLS) -> HTTP请求/响应",
          "            -> DOM + CSSOM -> RenderTree -> Layout -> Paint -> Composite",
          "",
          "TCP 发送方滑动窗口视图 (上限 = min(对端通告 rwnd, 本地估算 cwnd))：",
          "[ 已发且已确认 ] | [ 已发未确认 (In-Flight) | 可立即发送 ] | [ 不可发送 ]",
          "                 |<----------- 可用窗口 ----------->|"
        ].join("\n")
      }
    },
    {
      id: "xhs-be-24",
      topicId: "network",
      subtopic: "HTTP/HTTPS、WebSocket 与基于 HTTP 的双向通信",
      question: "HTTP 与 HTTPS 的核心区别及 TLS 握手原理是什么？WebSocket 的协议升级与帧机制和 HTTP 有何不同？如何只基于 HTTP 实现类似 WebSocket 的双向通信？",
      difficulty: "high",
      tracks: ["agent", "backend", "frontend"],
      postIds: ["xhs-10", "xhs-11"],
      answer: {
        directAnswer: "HTTP 明文易被窃听篡改冒充，HTTPS 借 TLS 实现“CA 证书鉴权 + 非对称 ECDHE 协商会话密钥 + 对称 AES-GCM 加密数据”。WebSocket 经 HTTP Upgrade 升为 101 极简帧全双工长连。仅用 HTTP 实现双向通信，主流是“SSE 流式下推 + 独立 HTTP POST 上行”（AI Agent 对话首选），此外还有长轮询和 HTTP/2 双向流（gRPC）。",
        steps: [
          "对比 HTTP/HTTPS 与 TLS 握手：说明明文三大风险，讲清混合加密设计（非对称只用于握手交换密钥，对称用于后续大数据量传输），以及 TLS 1.3 如何把握手压到 1-RTT 甚至 0-RTT 且强制前向安全。",
          "讲清 WebSocket 原理与区别：客户端发 HTTP GET 带 `Upgrade: websocket` 和 `Sec-WebSocket-Key`，服务端校验返回 `101 Switching Protocols` 后切换为全双工二进制/文本帧协议，头部仅 2~14B，无需每次带庞大 HTTP Header，服务端可随时主动推。",
          "给出基于 HTTP 模拟双向通信的三大方案与选型：① **SSE + POST**（单向流式下发+独立上行，原生走 HTTP 穿透代理/LB 极好，LLM Token 流式输出与 MCP Streamable HTTP 标准选型）；② **Long Polling 长轮询**（兼容性最广但有连接重建开销）；③ **HTTP/2 或 HTTP/3 Bidirectional Stream**（如 gRPC，单连接多路复用真正全双工）。"
        ],
        example: "腾讯 WXG 三面（#11）结合 AI Agent 实战：大模型对话与 MCP 协议为什么越来越多放弃 WebSocket 而改用 **SSE + HTTP POST**？因为 Agent 交互天然是“用户发一条短请求（POST），模型流式吐几百个 Token/工具进度（SSE）”，SSE 复用标准 HTTP 生态（天然支持 Nginx/API Gateway 路由、鉴权、压缩与断线自动携带 `Last-Event-ID` 重连），比维护有状态 WebSocket 网关简单得多。"
      },
      knowledgePoints: {
        summary: "HTTPS 靠混合加密 + CA 证书防窃听篡改冒充；WebSocket 借 HTTP Upgrade 升为全双工帧长连；纯 HTTP 双向通信首选 SSE+POST 或 HTTP/2 双向流。",
        keyPoints: [
          "TLS 1.2 vs TLS 1.3 握手演进：TLS 1.2 常规需 2-RTT（ClientHello -> ServerHello+Cert+KeyExchange -> ClientKeyExchange+ChangeCipherSpec -> Finished）；TLS 1.3 在 ClientHello 就直接携带支持的 ECDHE 公钥参数，砍掉不安全旧算法，**1-RTT 完成握手**，并支持会话复用 0-RTT（需防重放攻击）。",
          "CA 证书链防中间人攻击：服务端证书由权威 CA 用私钥签发数字签名，浏览器/OS 内置可信根 CA 公钥，逐级验证证书签名、域名匹配和有效期（及 OCSP/CRL 吊销状态），确保拿到的服务端公钥未经伪造。",
          "WebSocket 工程运维要点：长连接是有状态的，服务端重启或扩缩容时需配合心跳（Ping/Pong）、客户端指数退避重连、以及网关层（如 Nginx `proxy_set_header Upgrade`）与分布式会话路由表（Redis 记录 `user -> gateway_node`）才能跨机推送。",
          "纯 HTTP 双向方案横向对比：短轮询（浪费带宽、延迟高，淘汰）-> 长轮询（服务端 hold 住请求直到有事件或超时，Apollo/Nacos 配置中心常用）-> SSE + POST（基于 HTTP/1.1 Chunked 编码 `Content-Type: text/event-stream`，适合下行密集型流式推送）-> HTTP/2 双向流（真正全双工帧多路复用，gRPC 底层）。"
        ],
        followUps: [
          "为什么 HTTPS 不全程使用非对称加密，而要搞混合加密？答：非对称加密（RSA/ECC）涉及大数模幂或椭圆曲线点乘，计算开销比对称加密（AES-GCM 有 CPU AES-NI 硬件指令加速）慢上百到上千倍，全程非对称会直接把高并发服务端 CPU 打满。",
          "什么是前向安全性（Forward Secrecy / PFS），为什么 TLS 1.3 废弃了纯 RSA 密钥交换？答：若用服务端静态 RSA 私钥直接加密 Pre-Master Secret，一旦未来某天私钥泄漏，攻击者之前抓包存下来的所有历史密文都会被全部解密；而 ECDHE 每次握手生成临时随机密钥对并在结束后销毁，即使长期私钥日后泄露，历史流量依然无法被破解。"
        ],
        pitfalls: [
          "回答“HTTPS 就是把数据用非对称加密传”，完全搞错对称加密与非对称加密的分工角色。",
          "被问到“如何用 HTTP 实现双向通信”（#11 腾讯 WXG 三面原题）时只答出“轮询”，漏掉了最主流的 **SSE + POST** 和 **HTTP/2 双向流**。"
        ],
        codeOrDiagram: [
          "通信方式          | 协议层          | 方向特性 | 头部开销 | 典型工程场景",
          "------------------+-----------------+----------+----------+---------------------------",
          "HTTP 短轮询/长轮询| HTTP/1.1        | 半双工   | 较大     | 配置中心变更通知(Nacos)",
          "SSE + HTTP POST   | HTTP/1.1 / H2   | 组合双向 | 低(流式) | LLM 流式对话、MCP 协议",
          "WebSocket         | Upgrade->WS帧   | 全双工   | 极低(2B) | IM 聊天室、协同编辑、行情",
          "HTTP/2 Stream     | H2 二进制帧     | 全双工   | 极低(HPACK)| gRPC 微服务双向流式 RPC"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
