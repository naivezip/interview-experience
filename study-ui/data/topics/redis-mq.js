(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "cache-01",
      topicId: "redis-mq",
      subtopic: "Redis 数据结构与底层实现",
      question: "Redis 常用业务场景、常用命令与核心数据类型有哪些？ZSet 的底层数据结构是如何实现的？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-6", "hl-24", "hl-31"],
      answer: {
        directAnswer: "Redis 最常用的五种核心结构是 String、Hash、List、Set 和 ZSet，分别覆盖缓存与分布式锁、对象存储、轻量队列、去重交集和排行榜场景。至于 ZSet 的底层实现，它并不是单一跳表，而是按数据量动态切换：数据小时用紧凑的 listpack 省内存，数据变大后切到哈希表加跳表双结构，既能 O(1) 查分又能 O(log N) 做范围排序。",
        steps: [
          "核心类型与常用命令：String 做热点缓存、INCR 计数和 SET NX PX 分布式锁；Hash 存用户或购物车对象；List 做最新列表与阻塞队列；Set 靠 SINTER 做共同好友；ZSet 用 ZADD/ZRANGE/ZREVRANK 做排行榜与延迟队列。",
          "ZSet 编码切换机制：默认元素数不超过 128 且单元素不超过 64 字节时采用 listpack（Redis 7.0 取代 ziplist 消除连锁更新）；超出阈值转为 dict 加 zskiplist，并通过指针共享成员字符串。",
          "为何用跳表加哈希表：dict 保证 ZSCORE 按成员查分为 O(1)，跳表让区间查询直接沿底层链表顺序扫描，比红黑树更适合范围遍历且实现与内存开销更可控。"
        ],
        example: "在实时积分排行榜中，若需要“同分按先达成者排前面”，可把 ZSet 的 score 编码为高位分数加低位 (MAX_TS - timestamp)，并注意 IEEE 754 双精度 53 位有效整数上限以防精度丢失。"
      },
      knowledgePoints: {
        summary: "Redis 提供 String/Hash/List/Set/ZSet 等内存数据结构覆盖缓存、计数器、排行榜等场景；ZSet 在小数据量用紧凑 listpack，大数据量用哈希表 + 跳表同时保证 O(1) 查分与 O(log N) 范围排序。",
        keyPoints: [
          "核心类型与场景：String（缓存、分布式锁 SET NX PX、计数器 INCR）、Hash（对象/购物车 HSET/HGET）、List（轻量队列 LPUSH/BRPOP、最新列表）、Set（去重、共同好友 SINTER）、ZSet（排行榜、延迟队列 ZADD/ZRANGE/ZREVRANK），外加 Bitmap（签到）、HyperLogLog（UV 估算）、Geo、Stream。",
          "ZSet 小数据编码：元素数 <= 128 且单元素 <= 64 字节（默认阈值）时采用 listpack（Redis 7.0 取代 ziplist 解决连锁更新），内存紧凑、CPU 缓存友好。",
          "ZSet 大数据编码：转为 dict（哈希表）+ zskiplist（跳表）双结构，两者通过指针共享成员与分值，不额外复制字符串内容。",
          "双结构协同原因：dict 让 ZSCORE 按成员查分达到 O(1)；跳表让 ZRANGE/ZRANGEBYSCORE/ZRANK 范围与排名查询达到平均 O(log N) + M。",
          "为什么跳表而非红黑树/B+ 树：跳表范围遍历只需顺着最底层链表向后走（红黑树需中序回溯），实现更简单且内存占用灵活（平均每节点约 1.33 个指针）。"
        ],
        followUps: [
          "ZSet 分数相同时如何排序：默认按 member 字典序升序；若要“同分按达成时间先到先得”，可将 score 设计为高位存分数、低位存 (MAX_TS - timestamp) 组合值（注意 double 53 位精度限制）。",
          "Redis 7.0 为什么用 listpack 替代 ziplist：ziplist 每个节点记录前一个节点长度（prevlen），插入或修改可能引发后续节点连锁扩容更新（最坏 O(N^2)），listpack 改为记录自身长度彻底消除该问题。"
        ],
        pitfalls: [
          "只答“ZSet 底层是跳表”，漏掉并存的哈希表（否则解释不了 ZSCORE 的 O(1)）以及小对象紧凑编码 listpack/ziplist。",
          "忽略 ZSet 的 score 是 IEEE 754 双精度浮点数，超过 2^53 的大整数会出现精度丢失。"
        ],
        codeOrDiagram: [
          "ZSet (大数据量 encoding=skiplist):",
          "  dict (Hash): member -> score            [ZSCORE: O(1)]",
          "  skiplist:                               [ZRANGE / ZRANK: O(log N)]",
          "    L2: head -----------------------------> (u3, 95) -> NULL",
          "    L1: head ----------> (u2, 80) --------> (u3, 95) -> NULL",
          "    L0: head -> (u1,60) -> (u2,80) -> (u4,88) -> (u3,95) -> NULL",
          "  * dict 与 skiplist 共享 sds 指针, 节省内存"
        ].join("\n")
      }
    },
    {
      id: "cache-02",
      topicId: "redis-mq",
      subtopic: "Redis 线程模型与高性能",
      question: "Redis 是单线程还是多线程？为什么它能高效支撑 10 万级高并发请求？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-18"],
      answer: {
        directAnswer: "更准确地说，Redis 的核心命令执行一直是单线程，但从 4.0 起就引入了后台线程处理大 Key 异步删除和刷盘，6.0 以后又增加了多线程网络 I/O 来并发读写 Socket。它能轻松抗住 10 万级 QPS，靠的是纯内存访问、高度优化的数据结构、epoll I/O 多路复用，以及单线程执行带来的无锁与零上下文切换。",
        steps: [
          "厘清线程边界：网络请求收包、协议解析和响应写回在 Redis 6.0+ 可由 I/O 线程池并行完成，但所有键值读写命令依然由主线程按序串行执行，所以天然无并发写冲突。",
          "拆解高并发四根支柱：纯内存纳秒级读写、SDS/listpack/跳表等紧凑结构、单线程 epoll 事件循环监控数万连接，以及省去加锁竞争和频繁线程切换的 CPU 损耗。",
          "明确性能瓶颈与禁忌：Redis 瓶颈通常在内存带宽和网络 I/O 而非 CPU，线上必须避开 KEYS *、大集合全量遍历、同步 DEL BigKey 和长时间 fork，防止阻塞主线程。"
        ],
        example: "高并发网关限流或热点查询场景，当瓶颈出现在网络包收发时，可在 redis.conf 开启 io-threads 4 与 io-threads-do-reads yes，并始终用 UNLINK 和 SCAN 替代 DEL 与 KEYS。"
      },
      knowledgePoints: {
        summary: "Redis 的命令执行核心始终是单线程（无锁无切换），后台异步清理与 Redis 6.0+ 的网络 I/O 读写引入了多线程；其高并发依赖纯内存、高效数据结构与 I/O 多路复用。",
        keyPoints: [
          "单线程与多线程的准确边界：键值对读写与命令执行始终由主线程单线程完成，天然避免线程安全与锁开销；但 Redis 4.0 起已有后台线程处理大 Key 异步删除（UNLINK）、文件关闭与 AOF 刷盘；Redis 6.0+ 新增多线程 I/O，用于并发读取/解析网络请求和写回响应。",
          "高并发四大原因：① 全内存操作（纳秒级访问）；② 底层高度优化的数据结构（SDS、渐进式 Rehash 字典、listpack、跳表）；③ 基于 epoll/kqueue 的 I/O 多路复用单线程事件循环，单线程即可监控数万连接；④ 无锁与零线程上下文切换开销。",
          "为什么执行层不做多线程：Redis 瓶颈通常在内存带宽和网络 I/O 而非 CPU 计算，多线程执行会引入复杂细粒度锁、破坏原子性语义并增加维护复杂度。"
        ],
        followUps: [
          "开启 Redis 6.0 多线程 I/O 后还会有线程安全问题吗：不会，I/O 线程只负责 socket 读包解析和写回缓冲区，所有命令仍按序交由主线程串行执行。",
          "既然单线程这么快，什么操作会导致 Redis 卡顿阻塞：BigKey 同步删除/序列化、O(N) 慢命令（KEYS *、HGETALL 大哈希）、持久化 fork 耗时、AOF always 刷盘或内存 swap。"
        ],
        pitfalls: [
          "笼统回答“Redis 是纯单线程”，忽略 4.0 后台异步线程与 6.0 多线程网络 I/O。",
          "误以为 Redis 6.0 多线程是“多线程并发执行命令”，实际上执行阶段仍是单线程。"
        ],
        codeOrDiagram: [
          "Clients (万级并发 Socket)",
          "   |",
          "   v  [epoll I/O 多路复用]",
          "Main Thread 分配读事件 ---> I/O 线程池并行 read + 协议解析 (Redis 6.0+)",
          "                                 |",
          "                                 v",
          "                     [主线程单线程串行执行所有内存命令]",
          "                                 |",
          "                                 v",
          "                      I/O 线程池并行 write 回包给 Client"
        ].join("\n")
      }
    },
    {
      id: "cache-03",
      topicId: "redis-mq",
      subtopic: "Redis 持久化机制",
      question: "Redis 有哪些持久化方案？RDB、AOF 与混合持久化各自的原理、优缺点和选型建议是什么？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-10"],
      answer: {
        directAnswer: "Redis 提供 RDB 快照、AOF 追加日志以及 4.0 推出的混合持久化三种方案。RDB 恢复快、体积小但可能丢几分钟数据；AOF 默认每秒刷盘最多丢 1 秒但文件大、回放慢；所以生产环境最推荐开启混合持久化，在 AOF 重写时头部存 RDB 二进制快照、尾部追加增量命令，兼顾少丢数据与快速重启。",
        steps: [
          "RDB 快照机制：线上只用 BGSAVE，通过主线程 fork 子进程配合操作系统写时复制（COW）落盘；体积紧凑、适合冷备和主从全量同步，但大实例 fork 复制页表会短暂阻塞主线程。",
          "AOF 日志与重写：先执行命令再追加写日志，通过 appendfsync 在 always、everysec 和 no 间权衡安全与性能，文件膨胀后触发 BGREWRITEAOF 合并历史冗余指令。",
          "混合持久化与落地建议：开启 aof-use-rdb-preamble yes 后，重启先秒级加载 RDB 全量头再重放少量增量日志；纯缓存可关闭持久化，有可靠性要求则混合持久化配 everysec 并控制单实例内存不超过 10GB。"
        ],
        example: "典型生产配置为 appendonly yes、appendfsync everysec、aof-use-rdb-preamble yes，同时预留足够物理内存余量，防止 BGSAVE 或重写期间高并发写入触发 COW 内存翻倍导致 OOM。"
      },
      knowledgePoints: {
        summary: "RDB 存紧凑二进制快照恢复快但易丢最近数据，AOF 记录写命令日志丢失少但文件大恢复慢，生产最推荐使用 Redis 4.0+ 混合持久化兼顾两者优势。",
        keyPoints: [
          "RDB（快照）：通过 SAVE（阻塞主线程，生产禁用）或 BGSAVE（fork 子进程利用操作系统写时复制 COW 后台落盘）生成某时间点全量二进制镜像；优点是体积小、重启恢复极快、适合容灾备份；缺点是会丢失上次快照后的写入，且大内存实例 fork 瞬间可能阻塞主线程。",
          "AOF（追加日志）：以 RESP 协议记录每条写命令，通过 appendfsync 控制刷盘策略（always 几乎不丢但慢、everysec 默认最多丢 1 秒、no 交由 OS）；文件膨胀时触发 BGREWRITEAOF 后台重写压缩冗余命令。",
          "混合持久化（Redis 4.0+，aof-use-rdb-preamble yes）：在 AOF 重写时，将当前内存数据以 RDB 二进制格式写入 AOF 头部，重写期间及之后的增量写命令继续以 AOF 文本追加在尾部，重启时先加载 RDB 再重放少量增量日志。",
          "生产建议：纯缓存可关闭持久化；需要较高可靠性的场景优先开启混合持久化 + appendfsync everysec，并合理控制单实例内存（如 <= 10GB）降低 fork 延迟。"
        ],
        followUps: [
          "BGSAVE 期间主线程修改了数据，RDB 会写坏吗：不会，OS 写时复制（COW）会复制被修改的 4KB 内存页给主线程，子进程看到的仍是 fork 瞬间的一致性快照（代价是写放大时内存占用上升）。",
          "AOF 为什么先执行命令再写日志（与 MySQL WAL 相反）：避免把语法错误或失败的命令写入日志，同时不阻塞当前命令执行；代价是刚执行完就宕机可能丢该条命令。"
        ],
        pitfalls: [
          "把 RDB 的 fork 过程说成“完全无阻塞”——虽然落盘在子进程，但 fork 复制页表本身在主线程执行，内存越大阻塞越长。",
          "只说 RDB 和 AOF，漏掉面试官最看重的 4.0+ 混合持久化与 appendfsync 三档策略。"
        ],
        codeOrDiagram: [
          "方案       | 实现原理              | 数据丢失风险    | 恢复速度 | 体积",
          "-----------+-----------------------+-----------------+----------+------",
          "RDB        | fork+COW 二进制快照   | 丢分钟级(间隔内)| 极快     | 小",
          "AOF        | 追加写命令+后台重写   | 最多丢1s(默认)  | 较慢     | 大",
          "混合持久化 | [RDB全量头]+[AOF增量] | 最多丢1s        | 快       | 适中"
        ].join("\n")
      }
    },
    {
      id: "cache-04",
      topicId: "redis-mq",
      subtopic: "缓存异常与高可用",
      question: "什么是缓存穿透、缓存击穿和缓存雪崩？三者的核心区别与对应工程解决方案是什么？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-13", "hl-24", "hl-30", "hl-31"],
      answer: {
        directAnswer: "这三个问题的本质触发面完全不同：穿透是查询缓存和数据库里都不存在的 Key，击穿是单个超高并发热点 Key 突然过期，雪崩则是大面积 Key 同时失效或 Redis 整体宕机。工程上必须对症下药，分别用布隆过滤器加空值缓存、互斥锁或逻辑过期、以及随机 TTL 加多级缓存和限流降级来兜底。",
        steps: [
          "缓存穿透治理：先在网关和业务层校验非法 ID，再用布隆过滤器挡住绝大部分不存在的 Key，少量误判回源后再缓存短 TTL 的空对象防止反复打库。",
          "缓存击穿治理：针对单个爆款热点 Key，强一致诉求用分布式互斥锁或 Singleflight 保证仅一个请求回源重建；追求极致低延迟则用逻辑过期，旧值先兜底返回同时异步单线程刷新。",
          "缓存雪崩治理：批量写入时给 TTL 加上随机抖动打散过期点；架构上部署主从哨兵或 Cluster 高可用，叠加本地 Caffeine 多级缓存，并在服务入口配限流、熔断与兜底降级保护 DB。"
        ],
        example: "电商大促详情页中，可对商品 ID 建布隆过滤器防恶意刷不存在 ID，核心爆品用 Caffeine 本地缓存加 Redis 逻辑过期防击穿，普通商品统一设置 30 分钟加 0~5 分钟随机 TTL 防雪崩。"
      },
      knowledgePoints: {
        summary: "穿透是查“根本不存在的 Key”，击穿是“单个热点 Key 过期”，雪崩是“大面积 Key 同时失效或 Redis 宕机”；需按原因分别用布隆过滤器/空值、互斥锁/逻辑过期、随机 TTL/多级缓存与降级应对。",
        keyPoints: [
          "缓存穿透（Key 在缓存和 DB 都不存在）：恶意或异常请求反复打透到 DB。解法：① 入口参数合法性校验（如 ID 格式/范围）；② 缓存空对象（Null + 短 TTL，防随机恶意 Key 占满内存）；③ 布隆过滤器前置拦截不存在的 Key。",
          "缓存击穿（单个超高并发热点 Key 过期）：瞬间海量请求同时未命中并涌向 DB 重建。解法：① 互斥锁/Singleflight（仅一个线程查 DB 回填，其余等待重试）；② 逻辑过期（物理不设 TTL，value 带 expire_time，过期后由单线程异步刷新，旧值先兜底）；③ 核心热点永不过期+后台定时更新。",
          "缓存雪崩（大量 Key 同刻过期，或 Redis 节点整体宕机）：解法：① 过期时间加随机抖动（baseTTL + random）；② Redis 高可用集群（主从 + 哨兵 / Cluster）；③ 本地缓存（Caffeine）+ Redis 多级缓存；④ 网关与服务层限流、熔断、降级兜底保护 DB。"
        ],
        followUps: [
          "缓存空对象和布隆过滤器各有什么缺点，如何组合：空对象会浪费内存且短期有数据不一致（需在写入 DB 时清理空缓存）；布隆过滤器有假阳性且不支持删除。高安全场景常“布隆过滤器挡 99% 非法请求 + 少量误判走短 TTL 空缓存”。",
          "互斥锁和逻辑过期解决击穿怎么选：强一致性选互斥锁（牺牲部分并发等待时间）；极致吞吐与低延迟选逻辑过期（允许短暂读到旧数据）。"
        ],
        pitfalls: [
          "混淆击穿（单个热点 Key）和雪崩（大批 Key 或整机宕机），回答方案张冠李戴。",
          "讲雪崩只提“随机过期时间”，漏掉 Redis 宕机场景下的集群高可用、多级缓存与限流降级。"
        ],
        codeOrDiagram: [
          "故障类型 | 触发本质                | 核心解法",
          "---------+-------------------------+----------------------------------------------",
          "缓存穿透 | 查询 DB 也不存在的 Key  | 参数校验 + 布隆过滤器 + 缓存空值(短TTL)",
          "缓存击穿 | 单个热点 Key 过期瞬间   | 互斥锁(Singleflight) / 逻辑过期异步重建",
          "缓存雪崩 | 大量 Key 同时过期或宕机 | TTL加随机值 + 多级缓存 + 集群HA + 限流熔断降级"
        ].join("\n")
      }
    },
    {
      id: "cache-05",
      topicId: "redis-mq",
      subtopic: "布隆过滤器原理",
      question: "布隆过滤器（Bloom Filter）的底层原理是什么？为什么它只能保证“一定不存在”而不能保证“一定存在”？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-30"],
      answer: {
        directAnswer: "布隆过滤器底层就是一个长度为 m 的二进制位数组配合 k 个独立哈希函数，用极小的内存空间做存在性前置过滤。之所以结论不对称，是因为不同元素的哈希位置可能重叠碰撞：只要查出的 k 个位里有一个是 0，说明该元素绝没写过；但全为 1 可能是其他元素凑巧把这些位都置 1 了，所以只能说可能存在。",
        steps: [
          "写入与查询流程：写入元素时算 k 次哈希并对 m 取模，把对应 k 个 bit 全部置 1；查询时按相同函数检查这 k 位，任一位为 0 则 100% 不存在，全为 1 则放行到下一层校验。",
          "误判率与参数权衡：位数组越长误判率越低但更耗内存，哈希函数 k 过多反而会让位数组迅速饱和推高误判，工程上需按预期数据量 n 和容忍误判率 p 算出最优 m 与 k。",
          "删除限制与工程变体：标准布隆过滤器把某位置 0 会误伤其他共享位的元素，因此不支持删除；若业务有删改，可选计数布隆过滤器、布谷鸟过滤器，或低峰期定时全量重建并原子切换。"
        ],
        example: "Redis 中可直接加载 RedisBloom 模块使用 BF.RESERVE key 0.01 10000000 预分配约 12MB 内存过滤千万级商品 ID，配合短 TTL 空值缓存兜底 1% 的假阳性回源请求。"
      },
      knowledgePoints: {
        summary: "布隆过滤器用超省内存的位数组加 k 个哈希函数标记元素；由于不同元素的哈希位可能重叠碰撞，全 1 仅代表“可能存在”，而只要有一位为 0 就绝对不存在。",
        keyPoints: [
          "数据结构：一个长度为 m 的二进制位数组（初始全 0）+ k 个相互独立的哈希函数。",
          "写入流程：对元素 x 计算 k 次哈希并取模 m，将对应的 k 个位全部置为 1。",
          "查询与非对称结论：对 y 计算同样的 k 个下标——只要有任意一位是 0，说明 y 绝对从未写入过（假阴性率 0%）；若 k 位全为 1，可能是其他多个元素写入时恰好把这 k 位都置成了 1，因此存在假阳性（误判率 p）。",
          "删除限制：标准布隆过滤器不支持删除，因为把某位置 0 可能误伤共享该位的其他元素；若需删除，需用计数布隆过滤器（Counting Bloom Filter，每位扩为计数器）或布谷鸟过滤器（Cuckoo Filter），或定期全量重建。",
          "工程落地：Redis 可通过 RedisBloom 模块（BF.ADD / BF.EXISTS）或基于 Bitmap 实现，也可在单机用 Guava BloomFilter；设计时需根据预估元素量 n 与可接受误判率 p 提前算出最优 m 与 k。"
        ],
        followUps: [
          "位数组长度 m 和哈希函数个数 k 越多越好吗：m 越大误判率越低但耗内存；k 并非越多越好，k 过大反而会把位数组迅速填满 1 导致误判率飙升（最优 k ≈ (m/n) * ln2）。",
          "业务删除了一个商品，布隆过滤器里删不掉怎么办：接受极少量误判放行到下一层空值缓存兜底，或每日低峰期定时全量重建新的布隆过滤器并原子切换。"
        ],
        pitfalls: [
          "把结论说反，说成“能判断一定存在，不能判断不存在”。",
          "忽略布隆过滤器不支持直接删除和容量写死后误判率会随数据增长急剧恶化的问题。"
        ],
        codeOrDiagram: [
          "初始位数组: [0, 0, 0, 0, 0, 0, 0, 0]",
          "写入 'A' -> h1=1, h2=4 -> [0, 1, 0, 0, 1, 0, 0, 0]",
          "写入 'B' -> h1=4, h2=6 -> [0, 1, 0, 0, 1, 0, 1, 0]",
          "",
          "查 'C' -> h1=1, h2=6 -> 两位皆为1 -> 误判为'可能存在' (假阳性)",
          "查 'D' -> h1=2, h2=6 -> bit[2]=0 -> 100% 确定 '一定不存在'"
        ].join("\n")
      }
    },
    {
      id: "cache-06",
      topicId: "redis-mq",
      subtopic: "缓存一致性策略",
      question: "数据库与 Redis 缓存如何保持一致性？为什么通常采用“先更新 DB 再删缓存”？延迟双删的原理与局限是什么？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-16"],
      answer: {
        directAnswer: "高并发业务里追求绝对强一致成本极高，主流做法是 Cache-Aside 的先更新 DB 再删缓存，配合重试与 TTL 达成最终一致性。相比先删缓存，先更 DB 把并发读回填旧值的窗口缩到极低；延迟双删虽然能二次清理脏缓存，但休眠时间难估且拖慢接口，生产更推荐用 MQ 重试或 Canal 订阅 Binlog 异步删缓存。",
        steps: [
          "为何删缓存而非更缓存：直接更新缓存会在并发写乱序时把旧值盖成新值，且对无人读取的冷写白耗算力；删除缓存走懒加载更安全省资源。",
          "为何先更 DB 再删缓存：若先删缓存，在写 DB 完成前任意并发读都会把旧值写回缓存；先更 DB 仅在“缓存刚失效且旧读耗时超过整个写库加删缓存”的极小概率下才出现脏数据。",
          "延迟双删与生产最优解：延迟双删是在删缓存、更 DB 后异步延迟 T 再删一次，但 T 难精准评估且受主从延迟干扰；线上更稳的是通过 Canal 监听 MySQL Binlog 投递 MQ 幂等删缓存，并给所有 Key 设 TTL 兜底。"
        ],
        example: "订单或商品配置变更链路中，业务只负责事务提交 MySQL，由 Canal 解析 Binlog 发送到 RocketMQ，消费者幂等执行 DEL 并自动重试，同时所有缓存强制带 15~30 分钟 TTL 兜底。"
      },
      knowledgePoints: {
        summary: "主流采用 Cache-Aside（先更新 DB 再删缓存）加兜底重试实现最终一致性；延迟双删通过二次删除降低并发脏写回填概率，但生产更可靠的是基于 MQ 重试或 Canal 订阅 Binlog 异步删缓存。",
        keyPoints: [
          "为什么删缓存而不是更新缓存：① 懒加载避免大量无人读取的冷写浪费算力；② 两个并发写线程（写 DB 与写缓存交叉）更容易把旧值覆盖到缓存中。",
          "为什么先更新 DB 再删缓存：若先删缓存再更新 DB，在 DB 更新完成前任何读请求都会立刻把旧数据回填回缓存；而“先更 DB 再删缓存”仅在“缓存刚好失效 + 读旧值耗时比整个写 DB+删缓存还长”的极端低概率窗口才可能出现脏数据。",
          "延迟双删流程：先删缓存 → 更新 DB → 休眠 T（略大于一次读请求耗时）→ 再次删缓存，用于清理并发读在窗口内回填的旧缓存；局限是 T 难以精确估算、会拖慢主链路接口响应（通常需异步化），且主从延迟下仍可能不稳。",
          "生产高可靠方案：先更新 DB → 删缓存，若删缓存失败则通过消息队列异步重试；或直接接入 Canal 订阅 MySQL Binlog 异步删除缓存，彻底解耦业务代码并保证最终一致，同时所有缓存必须设置 TTL 作为最后防线。"
        ],
        followUps: [
          "如果业务要求读写的绝对强一致性怎么办：牺牲性能——读写同一 Key 走分布式锁串行化，或直接查主库不走缓存。",
          "主从读写分离架构下，先更新主库再删缓存为何仍可能读到旧值：删缓存后立刻来的读请求查了尚未同步完成的从库，把旧值写回了缓存；可强制短时读主库，或延迟清理/订阅从库 Binlog 删缓存。"
        ],
        pitfalls: [
          "把延迟双删当成“100% 强一致银弹”，未指出 sleep 时间难定、同步休眠拖慢 RT 和二次删除本身也可能失败。",
          "忘记提给缓存设置 TTL 兜底——任何异步一致性机制都要靠 TTL 控制极端异常下的最大不一致窗口。"
        ],
        codeOrDiagram: [
          "延迟双删时序:",
          "  Write 线程:  1.DEL cache -> 2.UPDATE DB -> 3.异步 sleep(T) -> 4.DEL cache",
          "  Read  线程:         (若在步骤2前读到旧值并回填 cache) --被步骤4清除-->",
          "",
          "生产推荐 (Binlog 异步解耦):",
          "  App -> UPDATE MySQL -> Binlog -> Canal -> MQ -> Consumer 幂等 DEL Redis (失败重试)"
        ].join("\n")
      }
    },
    {
      id: "cache-07",
      topicId: "redis-mq",
      subtopic: "缓存淘汰算法",
      question: "Redis 内存写满时有哪些淘汰策略？LRU、LFU 与 FIFO 缓存淘汰算法有何区别，Redis 底层如何近似实现 LRU 与 LFU？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-3"],
      answer: {
        directAnswer: "当内存达到 maxmemory 时，Redis 默认执行 noeviction 拒绝写入，并按作用范围（全库 allkeys 或仅带过期时间 volatile）与算法（LRU、LFU、random、TTL）提供共 8 种淘汰策略。相比 FIFO 按先进先出、LRU 按最久未访问，LFU 按访问频次加时间衰减更抗冷数据扫描；Redis 为省内存不维护全局链表，而是用对象头 24 位字段加随机采样近似实现。",
        steps: [
          "三大淘汰算法取舍：FIFO 简单但容易踢掉常驻热点；LRU 符合时间局部性但一次偶发批扫描会把真热点挤出缓存；LFU 统计访问频次并随时间衰减，抗扫描污染能力最强。",
          "Redis 近似 LRU 实现：每个 redisObject 仅用 24 bit 记录最近访问时钟，淘汰时随机抽样 maxmemory-samples（默认 5）个 Key 放入淘汰池，逐出池中最久未访问的 Key，省去了全局双向链表的巨大指针开销。",
          "Redis 近似 LFU 实现：复用这 24 bit，高 16 位存上次衰减分钟戳 ldt，低 8 位存对数增长计数器 logc，按 lfu-decay-time 逐步衰减，既保护高频热点又防止历史老热点永久占坑。"
        ],
        example: "纯缓存集群通常配置 maxmemory-policy allkeys-lfu（或 allkeys-lru），将 maxmemory-samples 调至 10 即可让近似效果贴近精确算法，注意这与“惰性+定期”过期键删除策略是两套独立机制。"
      },
      knowledgePoints: {
        summary: "LRU 按最近访问时间淘汰但怕偶发全量扫描污染，LFU 按访问频次+时间衰减淘汰更抗抖动；Redis 为省内存不维护全局双向链表，而是用随机采样 + 24 位对象头字段近似实现。",
        keyPoints: [
          "Redis 8 种淘汰策略：默认 noeviction（写满直接报错）；按范围分 allkeys-*（全部键）与 volatile-*（仅设了过期时间的键）；按算法分 lru、lfu、random 及 volatile-ttl（最快过期优先）。",
          "三大经典算法对比：FIFO 按进入顺序淘汰（实现简单但可能踢掉高频热点）；LRU（Least Recently Used）淘汰最久未访问（对时间局部性友好，但一次冷数据批扫描会把热数据全顶出）；LFU（Least Frequently Used，Redis 4.0+）淘汰访问频次最低者，更能保护真热点。",
          "Redis 近似 LRU：不在全库维护耗内存的双向链表，而是在每个 redisObject 记录 24 位最近访问时间戳，触发淘汰时随机抽样 maxmemory-samples（默认 5）个 Key 放进淘汰池，逐出其中最久未访问者，效果已非常接近精确 LRU。",
          "Redis 近似 LFU：复用同一个 24 位 lru 字段，高 16 位存上次衰减分钟时间（ldt），低 8 位存对数概率增长的访问频次计数器（logc，上限 255）；随时间流逝按 lfu-decay-time 衰减，防止历史老热点永远霸占内存。"
        ],
        followUps: [
          "Redis 过期 Key 的删除策略与内存淘汰有什么区别：过期删除是针对已到 TTL 的键（惰性删除：访问时才删 + 定期随机抽查删除）；内存淘汰是当已用内存触达 maxmemory 时，连未过期的键也要按策略强行腾空间。",
          "如何解决标准 LRU 被偶发冷扫描污染的问题：改用 LFU，或像 MySQL InnoDB Buffer Pool 那样用改进型分段 LRU（分 young/old 区，新页先进 midpoint 且存活超阈值才晋升热区）。"
        ],
        pitfalls: [
          "误以为 Redis 底层用 LeetCode 146 那种“HashMap + 全局双向链表”实现精确 LRU——那样每条 Key 多出两个 8 字节指针且全库加锁维护成本过高。",
          "把过期删除策略（惰性+定期）和内存淘汰策略（LRU/LFU）混为一谈。"
        ],
        codeOrDiagram: [
          "redisObject.lru (24 bit 复用布局):",
          "  LRU 模式: [          24 bit: 最近访问时间戳 (秒级时钟)          ]",
          "  LFU 模式: [ 16 bit: ldt (上次衰减分钟戳) | 8 bit: logc (对数频次) ]",
          "",
          "算法对比: FIFO(按写入顺序) | LRU(按最近访问,怕扫表) | LFU(按频次+衰减,抗扫表)"
        ].join("\n")
      }
    },
    {
      id: "cache-08",
      topicId: "redis-mq",
      subtopic: "Redis 分布式锁",
      question: "如何用 Redis 实现可靠的分布式锁？SETNX + EXPIRE 如何避免死锁与自动续期（Watchdog）？为什么解锁不能直接 DEL，而必须校验唯一 ID + Lua 脚本？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-17"],
      answer: {
        directAnswer: "可靠的 Redis 分布式锁必须守住三道关：加锁用单条原子命令 SET key ownerId NX PX ttl 防止中途崩溃死锁；耗时不确定的业务配看门狗后台自动续期，避免业务没跑完锁先过期；解锁绝不能直接 DEL，必须用 Lua 脚本原子比对 value 确属当前线程后再删，防止误删别人新加的锁。",
        steps: [
          "原子加锁与唯一标识：摒弃分开的 SETNX 加 EXPIRE，直接用 SET NX PX 一步完成，并把 value 设为节点 UUID 加线程 ID，确保每把锁都能溯源到唯一持有者。",
          "看门狗自动续期原理：像 Redisson 默认租约 30 秒，后台定时任务每隔 10 秒检查当前线程仍持锁就续回 30 秒；若客户端宕机，定时线程随之销毁，锁到期自动释放不会造成死锁。",
          "Lua 原子解锁与高可用边界：直接 DEL 会在 GC 卡顿锁过期后误删其他线程的锁，分开 GET 再 DEL 也不是原子的，必须放进 Lua 脚本单线程执行；若需防主从异步切换丢锁，应在存储层配合 Fencing Token 版本号校验或改用 etcd/ZK。"
        ],
        example: "Java 工程中优先使用 Redisson 的 RLock.lock()（不手传 leaseTime 以启用看门狗），若需同线程可重入，底层用 Hash 记录 ownerId 与重入计数并全程以 Lua 脚本保证原子性。"
      },
      knowledgePoints: {
        summary: "加锁必须用单条原子命令 SET key ownerId NX PX ttl，长任务配看门狗自动续期，解锁必须用 Lua 脚本原子完成“比对 ownerId 一致再 DEL”，防止误删他人锁。",
        keyPoints: [
          "原子加锁防死锁：不能先 SETNX 再单独 EXPIRE（中间进程崩溃会造成永久死锁），必须用单条原子指令 SET lock_key unique_id NX PX 30000；unique_id 通常由节点 UUID + 线程 ID 组成。",
          "锁续期（看门狗 Watchdog）：若业务执行耗时超过锁 TTL，锁会提前过期导致并发破坏互斥；类似 Redisson 的做法是在未显式指定租约时间时启动后台定时任务，每隔 leaseTime / 3（默认每 10 秒）检查当前客户端仍持锁则续期回 30 秒，若进程宕机心跳停止，锁到期自动释放不死锁。",
          "安全解锁不能直接 DEL：假设客户端 A 因 GC 卡顿导致锁超时释放，客户端 B 随后抢到锁；此时 A 恢复执行若直接 DEL lock_key，就会把 B 的锁误删，引发连锁并发事故。",
          "Lua 脚本原子解锁：解锁需“先 GET 校验 value == 自己的 unique_id，匹配才 DEL”；由于 GET 和 DEL 分开执行不是原子的（中间可能恰好过期被他人加锁），必须合并进一段 Lua 脚本交由 Redis 单线程原子执行。"
        ],
        followUps: [
          "主从异步复制架构下 Redis 分布式锁可能失效怎么办：主节点加锁成功尚未同步给从节点就宕机，从节点升主后锁丢失导致双写；可选 Redlock（向多数独立主节点加锁，但仍受时钟漂移争议），对强一致（CP）要求极高的场景应改用 ZooKeeper/etcd 租约锁，或在存储层加 fencing token（递增版本号）防旧锁写入。",
          "需要支持同一线程可重入锁怎么设计：把 String 换成 Hash 结构，key 为锁名、field 为 unique_id、value 为重入次数，加锁 HINCRBY +1，解锁 -1 归零时 DEL，全程用 Lua 保证原子性。"
        ],
        pitfalls: [
          "写出先 SETNX 再 EXPIRE 的非原子伪代码，或在解锁时只说“判断相等再 DEL”却没用 Lua 脚本。",
          "开启看门狗却忘了说明“客户端进程崩溃后定时线程随之销毁，锁会在 TTL 后自动释放，因此不会死锁”。"
        ],
        codeOrDiagram: [
          "# 1) 原子加锁 (带唯一持有者 ID 与过期时间)",
          "SET lock:order:1001 <uuid:threadId> NX PX 30000",
          "",
          "# 2) 安全解锁 Lua 脚本 (EVAL 原子执行)",
          "if redis.call('GET', KEYS[1]) == ARGV[1] then",
          "  return redis.call('DEL', KEYS[1])",
          "else",
          "  return 0",
          "end"
        ].join("\n")
      }
    },
    {
      id: "cache-09",
      topicId: "redis-mq",
      subtopic: "消息队列与可靠性设计",
      question: "项目中常用哪些消息队列？什么场景使用消息队列更可靠？如何端到端保证消息不丢失、不重复消费以及处理积压？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-6"],
      answer: {
        directAnswer: "项目里常用 Kafka 做高吞吐日志与事件流、RocketMQ 做电商金融业务与事务延迟消息、RabbitMQ 做灵活路由低延迟任务。在跨服务异步解耦、突发流量削峰和最终一致性场景下，MQ 能通过持久化缓冲和失败重试隔离开下游故障，比脆弱的同步 RPC 更可靠；端到端落地必须把三端防丢、消费幂等和积压扩容做成闭环。",
        steps: [
          "三端防消息丢失：生产端开启同步确认或本地消息表/事务消息兜底；Broker 开启磁盘持久化与多副本同步（如 Kafka acks=all）；消费端关闭自动提交，等业务逻辑与落库彻底成功后再手动 ACK。",
          "消费端幂等防重：分布式 MQ 必然存在超时重投（At-Least-Once），消费方必须靠业务唯一键约束、Redis SETNX 去重或状态机条件更新（WHERE status=PENDING）保证重复消费结果一致。",
          "积压与异常处理：配置退避重试次数上限，失败超限转死信队列告警不阻塞主队列；遇到海量积压先修慢 SQL 或 Bug，再扩容消费者与分区，紧急时可先转存临时高分区 Topic 并发消化。"
        ],
        example: "电商下单后异步发积分与通知链路中，订单库同事务写入本地消息表，投递至 RocketMQ 并设置最大重试 16 次转 DLQ，下游积分服务以 order_id 建唯一索引实现幂等防重。"
      },
      knowledgePoints: {
        summary: "MQ 适用于异步解耦、削峰填谷与跨服务最终一致性；高可靠落地需形成“生产端确认+本地消息表、Broker 落盘多副本、消费端手动 ACK + 幂等去重”的全链路闭环。",
        keyPoints: [
          "典型选型：Kafka（超高吞吐日志/事件流）、RocketMQ（金融/电商业务、支持事务消息与延迟消息）、RabbitMQ（路由灵活、微秒级低延迟）。",
          "使用 MQ 更可靠的典型场景：① 异步解耦（下单成功异步发券/积分/通知，下游抖动不拖垮主链路）；② 削峰填谷（秒杀/大促将突发脉冲平滑为 DB 可承受的匀速消费）；③ 跨服务最终一致性（通过重试与死信队列保证下游必达，比同步 RPC 脆弱调用更抗故障）。",
          "全链路防丢失：① Producer 开启发送确认回调，强一致业务配“本地消息表 + 定时补发”或 RocketMQ 事务消息；② Broker 开启磁盘持久化与多副本同步（如 Kafka acks=all + min.insync.replicas >= 2）；③ Consumer 关闭自动提交，等业务逻辑与落库成功后再手动提交 Offset/ACK。",
          "防重复消费（幂等性）：分布式 MQ 追求至少一次（At-Least-Once），消费端必须做幂等——如 DB 唯一约束键、Redis SETNX(msg_id) 去重表或状态机条件更新（WHERE status = PENDING）。",
          "应对消息积压：先修复消费端 Bug/慢查询，再横向扩容消费者实例（Kafka 需同步检查 Partition 数量是否足够），极端积压可先批量转存临时 Topic 扩容多线程并发消化。"
        ],
        followUps: [
          "什么时候不应该引入 MQ：强实时同步返回结果（如用户登录校验、余额查询）、或极简单单体流程强加 MQ 只会凭空引入运维复杂度与最终一致延迟。",
          "消费失败一直重试会卡死队列怎么办：配置退避重试次数上限，超过阈值转入死信队列（DLQ）告警并人工/补偿任务介入。"
        ],
        pitfalls: [
          "只说“MQ 可以削峰解耦”，没把“为什么比同步调用更可靠”（失败可持久化重试与缓冲隔离）以及三端防丢失讲全。",
          "以为开启了 MQ 幂等配置就不用在消费端写业务幂等——网络超时重投仍会导致重复消费，业务幂等不可或缺。"
        ],
        codeOrDiagram: [
          "[Producer] --同步ACK/本地消息表--> [Broker: 持久化+多副本] --手动ACK/Commit--> [Consumer: 幂等落库]",
          "                                         |",
          "                                  多次重试失败 -> [DLQ 死信队列 + 监控告警]"
        ].join("\n")
      }
    },
    {
      id: "cache-10",
      topicId: "redis-mq",
      subtopic: "Kafka 架构与保序",
      question: "Kafka 主要用于什么场景，为什么吞吐量极高？如何保证 Kafka 消息的顺序消费（局部有序与全局有序）？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-16"],
      answer: {
        directAnswer: "Kafka 本质是高吞吐分布式提交日志，广泛用于日志采集、指标流、微服务事件总线和实时数仓，其高吞吐靠顺序磁盘写加 Page Cache、零拷贝 sendfile、批量压缩和 Partition 并行分片。在保序上，Kafka 只天然保证单 Partition 内 FIFO 有序，所以业务一般通过“同业务 Key 路由到同一分区 + 生产端防重试乱序 + 消费端串行处理”实现局部有序。",
        steps: [
          "局部有序与全局有序取舍：发送时指定业务键（如 order_id），默认哈希分区器会把同一订单的创建、支付、取消送入同一 Partition；全局有序只能单分区单消费者，会彻底牺牲水平扩展能力，生产极少用。",
          "堵住生产端重试乱序：多批次并发在途时，Batch 1 失败重发可能落到 Batch 2 后面，必须开启 enable.idempotence=true（Broker 按 ProducerId 和 Sequence Number 严格保序，in-flight <= 5）或把 in-flight 设为 1。",
          "堵住消费端并发乱序：消费单分区时若直接扔进普通多线程池会立刻打乱顺序；需要提速应在内存按 order_id 哈希路由到 N 个子队列，每个子队列由固定单线程串行消费。"
        ],
        example: "订单状态流转 Topic 提前规划好固定分区数（避免后续扩分区改变 hash(order_id)%P 导致在途消息跨分区乱序），生产端开 acks=all 与 enable.idempotence=true，消费端按订单号取模分发内存单线程队列。"
      },
      knowledgePoints: {
        summary: "Kafka 本质是高吞吐分布式提交日志；其仅保证单 Partition 内严格有序，因此工程上通过“同业务 Key 路由到同一分区 + 生产端防重试乱序 + 消费端单线程/按 Key 哈希串行”实现业务局部保序。",
        keyPoints: [
          "核心定位与高吞吐原理：广泛用于海量日志采集、指标流、事件驱动微服务与实时数仓（Flink 数据源）；高吞吐源于磁盘顺序追加写（Page Cache）、零拷贝（sendfile）、批量压缩发送与 Partition 水平分片并行。",
          "保序核心机制：Kafka 在单个 Partition 内是严格 FIFO 有序的，跨 Partition 无序。若需局部保序（如同一订单的创建→支付→取消），发送时指定相同的业务 Key（如 order_id），默认哈希分区器会把同一 Key 路由至同一 Partition。",
          "全局有序代价：只能将 Topic 设为单 Partition + 单消费者，彻底丧失并行扩展能力，吞吐骤降，生产极少采用。",
          "生产端重试乱序陷阱：若允许批量在途请求且开启重试，Batch 1 失败重发可能晚于 Batch 2 落盘；需开启 enable.idempotence=true（Broker 按 ProducerId + Sequence Number 严格保序，允许 max.in.flight.requests.per.connection <= 5）或设为 1。",
          "消费端并发乱序陷阱：单消费者拉取同一 Partition 后若直接丢进普通多线程池处理，会立刻打破顺序；若要提速，应在内存建 N 个子队列，按 order_id 哈希投入固定队列，每个子队列由单一工作线程串行消费。"
        ],
        followUps: [
          "如果扩容增加了 Topic 的 Partition 数量，会破坏已有 Key 的保序吗：会！原有 hash(key) % oldN 映射到新分区后，新旧消息可能同时存在于两个分区并被并发消费；因此需保序的 Topic 应提前规划好足够分区，或扩容前排空在途变更。",
          "Kafka 的 Consumer Group 中，消费者数量多于 Partition 数量会怎样：多余的消费者会处于空闲状态，因为同一 Partition 同一时刻最多只能被组内一个消费者消费。"
        ],
        pitfalls: [
          "只回答“按 Key 路由到同一 Partition”，漏掉生产端重试乱序（in-flight + idempotence）与消费端线程池破坏顺序两大高频追问点。",
          "误以为 Kafka 天然保证整个 Topic 的全局消息有序。"
        ],
        codeOrDiagram: [
          "订单事件 (key=order_101): [创建] -> [支付] -> [发货]",
          "   |  hash(order_101) % P  (Producer: enable.idempotence=true)",
          "   v",
          "Topic Partition #2:  [创建 | 支付 | 发货]  (单分区严格 FIFO)",
          "   |",
          "   v  (若消费端多线程提速)",
          "Consumer 拉取 -> hash(order_101) % M -> 内存队列 #k -> 单工作线程串行执行"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
