(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "xhs-sahr-01",
      topicId: "system-design",
      subtopic: "业务 Agent 端到端设计",
      question: "端到端设计一个「点外卖 Agent」或「差旅预订 Agent」：为什么仅靠原生 Function Call 不够？Tool 契约、用户画像注入、支付审批与短信通知如何接入？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-17", "xhs-24"],
      answer: {
        directAnswer: "原生 Function Call 只解决单轮意图到参数的结构化映射，而点外卖和差旅预订是跨多接口、有强状态依赖、涉及资金扣款的长链路事务，必须引入状态机编排、用户画像注入、幂等锁单、人工支付审批（HITL）以及异步事件通知才能真正上线。",
        steps: [
          "步骤一：拆解原生 Function Call 的四大局限——无法稳定编排多步依赖与回滚、缺业务风控与二次确认门禁、商家/航班候选过多会撑爆上下文且易产生价格/库存幻觉、长耗时支付与履约回调无法在同步回合里等待。",
          "步骤二：按领域边界划分 5~6 个原子 Tool 并固定 JSON Schema 契约——如 `get_user_profile`（地址/忌口/预算/常旅客偏好）、`search_candidates`（带分页排序和服务端 Top-N 裁剪）、`check_inventory_and_price`（实时锁价验库存）、`create_draft_order`（带幂等键生成待支付单）、`request_user_approval`（挂起流程拉起收银台）和 `send_notification`。",
          "步骤三：把用户画像拆成静态约束与历史偏好，在进入 Agent Loop 前由系统确定性拉取并注入 System Context（而非赌模型记得去查），并在候选项过滤阶段由代码硬过滤过敏源、预算上限或红眼航班。",
          "步骤四：把下单拆成「读查询自动执行 + 资金写操作强制挂起」两阶段，生成草稿订单后返回结构化确认卡片给用户点确认/支付，支付网关回调成功后由事件总线触发短信/Push 服务异步通知，避免让 LLM 直接调用发短信接口导致重复轰炸。"
        ],
        example: "在美团点外卖场景中，用户说「帮我点份昨晚常吃的那家轻食，少放酱」。编排层先注入默认收货地址与历史偏好，调用 `search_merchant` 与 `get_menu` 拿到实时价格和满减，代码层校验起送价与配送范围后生成草稿单（携带 `idempotency_key`），暂停 Agent Loop 弹出含总价/地址/备注的确认卡，用户点击支付后再由订单状态机监听支付成功 MQ 触发短信与骑手派单。"
      },
      knowledgePoints: {
        summary: "交易型 Agent 的核心是「模型负责意图理解与方案推荐，确定性代码负责硬约束过滤、锁价幂等、人工支付审批（HITL）和异步回调通知」。",
        keyPoints: [
          "为什么仅靠原生 Function Call 不够：① 缺乏跨步事务与补偿机制（订完机票发现酒店无房如何回退）；② 资金/隐私写操作不能交给概率模型裸奔；③ 实时价格/库存变化快，模型容易拿上一轮缓存结果幻觉下单；④ 外部短信/支付/出票都是异步状态机。",
          "Tool 划分原则与契约设计：坚持高内聚、读写分离、服务端裁剪输出。每个 Tool 必须明确入参（含 `user_id` 由鉴权上下文透传而非模型填写防越权）、出参（精简字段 + 明确 `error_code` 与 `retryable` 标记）以及幂等键 `request_id`。",
          "用户画像注入策略：区分硬约束（收货地址、过敏/忌口、公司差标上限）与软偏好（偏好靠窗、常点品牌、星级倾向）。硬约束放确定性过滤器和 Prompt 显式规则中，软偏好作为排序特征或推荐理由，做到“可解释自动决策”。",
          "自动完成条件与人工确认边界：差旅场景若题目要求满足差标且用户预先授权免密/企付，可在代码层校验「价格 <= 差标 && 时间不冲突 && 可退改」后自动锁单；否则必须在资金扣款前走中断点（Interrupt / Checkpoint）等待用户确认。",
          "短信通知接入方式：不应只靠模型决定发不发，而应由订单/出票域的状态变更事件（如 `ORDER_PAID`、`TICKET_ISSUED`）驱动消息网关异步发送，并用 `order_id + event_type` 做发送去重与失败重试。"
        ],
        followUps: [
          "追问：如果搜索返回 50 家餐厅或 80 趟航班，怎么避免上下文爆炸？答：在 Tool 服务端先按距离、评分、差标和用户画像做确定性初筛与排序，只返回 Top 5~8 条摘要字段（含唯一 ID 和核心对比维度），模型只基于摘要决策并按 ID 查询详情。",
          "追问：模型重复调用了两次 `create_order` 怎么防重复下单？答：每次会话意图生成唯一 `client_order_token` 幂等键，后端按 `(user_id, client_order_token)` 建唯一索引或 Redis 分布式锁，二次调用直接返回已有草稿单。"
        ],
        pitfalls: [
          "美团一面凉经 `#24` 高频挂点：把整个方案讲成“写好几个 Function Call 给大模型自己调”，完全没提权限隔离、防幻觉验价、资金二次确认和订单异步状态机。",
          "把 `user_id`、价格金额 `amount` 等敏感字段交给模型作为 Tool 参数传入，存在提示词注入篡改价格或越权替他人下单的安全漏洞。"
        ],
        codeOrDiagram: `【交易型 Agent（点外卖 / 差旅预订）端到端架构】
User Input ("帮我订明天去上海最便宜的早班机和近地铁酒店")
   │
   ▼
┌──────────────────────────────────────────────────────────┐
│ 1. Context Assembler (确定性前置层，非模型猜测)            │
│    - 鉴权透传 user_id (永不由模型填写)                     │
│    - 注入 Profile: 默认地址/差标上限/忌口/历史偏好         │
└──────────────────────────┬───────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────┐
│ 2. Agent Orchestrator (状态机 + ReAct Loop)               │
│   [Read Tools - 自动执行]                                 │
│    - search_candidates(filter) -> 服务端裁剪 Top 8 摘要   │
│    - verify_price_inventory(ids) -> 实时验价锁库存         │
│   [Write Tool - 强校验 + 幂等]                            │
│    - create_draft_order(idempotency_key) -> 草稿单        │
└──────────────────────────┬───────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────┐
│ 3. HITL Gate (人工确认 / 差标自动审批门禁)                 │
│    - 挂起 Checkpoint -> 前端展示确认卡片 -> 用户支付       │
└──────────────────────────┬───────────────────────────────┘
                           ▼
┌──────────────────────────────────────────────────────────┐
│ 4. Async Fulfillment & Notification (订单事件驱动)        │
│    - 支付/出票 MQ 回调 -> 幂等去重 -> 短信 / Push 通知     │
└──────────────────────────────────────────────────────────┘`
      }
    },
    {
      id: "xhs-sahr-02",
      topicId: "system-design",
      subtopic: "AIOps 与多租户日志告警",
      question: "如何用 AI Agent 实现系统智能运维（AIOps），并设计一个支持多业务方接入的日志分析与异常告警系统？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-3", "xhs-10"],
      answer: {
        directAnswer: "AIOps 和多业务方日志告警系统必须采用「确定性流式降噪 + Agent 智能根因定位 + 业务方插件化 Skill」的分层架构：先用规则与统计聚合扛住海量日志洪峰，只把收敛后的异常事件交给 Agent 结合指标、变更、代码库与 MCP 工具做排障，止损动作按风险分级审批。",
        steps: [
          "步骤一：多业务方采集与降噪底座——日志经 Agent/Filebeat 写入 Kafka，按 `biz_id + service + env` 路由，先通过 Flink/规则引擎做模板聚类（Drain）、滑动窗口同比/环比突变检测与告警收敛，避免把百万条原始日志直接喂给大模型导致延迟爆炸与成本失控。",
          "步骤二：业务差异化扩展机制——平台沉淀通用运维工具（查日志、查 Prometheus 指标、查近期发布/配置变更的 MCP Server），而不同业务线的错误码语义与排查 SOP 由各业务方以声明式 `Skill`（含触发条件、专属查询参数、诊断步骤）注册到平台，按服务名动态装载。",
          "步骤三：多源上下文与代码检索——将服务代码按 AST 函数/类粒度切分并结合调用链关系建立索引，异常发生时 Agent 根据堆栈帧定位可疑代码段，通过只读 MCP 工具核对 Apollo/K8s 配置、依赖下游状态与近期 Commit。",
          "步骤四：分级处置与经验沉淀——输出包含证据链、根因置信度和建议动作的诊断报告；读操作自动完成，回滚/扩缩容/限流等写操作走飞书/企微卡片人工审批，故障闭环后经评审沉淀进长期故障知识库。"
        ],
        example: "某核心交易接口 5xx 突增：规则层 30 秒内将 1.2 万条报错收敛为 1 条异常事件并带上 Trace 样本；编排层按服务名加载交易域 Skill，Agent 依次通过 MCP 查近期发布单、核对配置中心阈值并检索堆栈对应代码，3 分钟内定位为新上线缓存超时配置过小，生成回滚提案卡片待值班同学一键确认。"
      },
      knowledgePoints: {
        summary: "智能运维不能用大模型硬抗全量日志，而是「规则引擎做高频检测与收敛，Agent + MCP + 代码索引做低频深排查，业务方通过 Skill 注入领域知识」。",
        keyPoints: [
          "多业务方接入的解耦设计：日志格式千差万别，采集端统一封装标准信封（`biz_id`, `service`, `trace_id`, `level`, `timestamp`, `payload`）；告警策略配置化（阈值、静默窗口、升级链、值班人），各业务线自助接入零改平台代码。",
          "Skill 归属权划分（腾讯一面高频追问）：平台方维护通用能力 Skill 与基础 MCP（K8s/日志/监控/发布系统），业务方维护各自领域的异常语义与排查 Skill（如“支付掉单排查 SOP”），平台提供 Skill 模板、沙箱校验与版本灰发布。",
          "代码向量库与精确检索结合：单纯语义向量检索很难精准命中报错函数，应先从 Exception Stack Trace 提取文件名与行号精确拉取源码及 Git Blame，再辅以 AST 切分的向量/BM25 检索查找关联上下游逻辑。",
          "AIOps 安全边界与防雪崩：Agent 诊断工具全部默认只读并配置严格查询限流（防止排障期间把 ES/数据库查挂）；任何线上变更（切流、重启 Pod、改配置）必须先过策略校验与人工审批，并保留完整审计 Trace。"
        ],
        followUps: [
          "追问：10~20 个业务方接入后，怎么避免某个业务方日志暴涨拖垮整个告警平台？答：按业务方划分 Kafka 分区/独立 Topic 与 Flink 消费配额，对单业务方做日志采样限流和告警风暴熔断，确保租户资源隔离。",
          "追问：Agent 诊断错误（幻觉误报）怎么办？答：强制要求诊断结论附带原始日志片段、监控曲线和配置 Diff 作为可核验引用（Citation），并建立历史故障回归评测集持续评估 Root-Cause Top-1 准确率。"
        ],
        pitfalls: [
          "试图把每条实时日志都丢给 LLM 判断是否异常，忽略了成本、吞吐量和 P99 延迟，实际生产必须先走确定性流计算聚合。",
          "让 Agent 拥有免审批的生产集群写权限（如直接删 Pod 或改线上配置），一旦误判会造成二次重大事故。"
        ],
        codeOrDiagram: `【多业务方日志告警 + AIOps Agent 分层架构】
Biz A/B/C Logs ─▶ Kafka (按 biz_id 隔离配额)
                    │
                    ▼
          [确定性流处理 & 告警收敛层]
          Drain 日志聚类 + 滑动窗口异常检测 + 风暴抑制
                    │ (仅触发收敛后的 Incident 事件)
                    ▼
          [AIOps Agent 诊断编排层]
          ├── 动态加载：平台通用 Skill + 业务方注册领域 Skill
          ├── MCP Tools (只读限流): 日志查询 / Prometheus / 配置中心 / 发布记录
          ├── 代码检索：堆栈精确定位 + AST 切分向量库
          └── 长期记忆：历史根因与已验证 SOP 知识库
                    │
                    ▼
          [诊断报告 + 分级处置] ──▶ 低风险自动通知 / 高风险审批后执行回滚`
      }
    },
    {
      id: "xhs-sahr-03",
      topicId: "system-design",
      subtopic: "Agent 高并发多租户与容灾",
      question: "单机 Agent 系统如何演进为多租户高并发架构？如何把系统 QPS 从 500 提升到 800？云端节点宕机后如何保证任务续跑与状态一致？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-11"],
      answer: {
        directAnswer: "单机转多租户的核心是「编排层无状态化 + 租户隔离与配额 + 外部化状态存储」；QPS 从 500 提到 800 要先按链路拆解瓶颈（LLM 推理、Tool I/O、网关调度）再针对性做异步队列、语义/前缀缓存、模型路由与批处理；云端宕机续跑则依靠每步 Checkpoint 持久化、分布式租约抢占与幂等工具执行。",
        steps: [
          "步骤一：单机演进多租户——将内存里的会话、工具状态和本地文件剥离到 Redis/DB/对象存储，使 Agent Orchestrator 变为可水平扩展的无状态服务；引入 Tenant ID 贯穿鉴权、限流配额（Token/TPM + 并发槽位）、向量库命名空间和独立沙箱实例，防大租户打满资源导致邻居饥饿。",
          "步骤二：QPS 500 -> 800 的定量提速（+60% 吞吐）——先压测定位瓶颈所在：若是 LLM 侧受限，做分级模型路由（简单意图走小模型）、Prompt 静态前缀对齐提高 KV Prefix Cache 命中率、热点问答加语义缓存，以及推理引擎开启 Continuous Batching 与多机副本扩容；若是工具/编排侧受限，改为异步非阻塞 I/O、独立 Tool 并发扇出执行、长任务转 MQ 异步化并开启连接池与沙箱预热池。",
          "步骤三：云端宕机任务续跑与状态一致——将 Agent Loop 抽象为确定性步骤流（Step 1..N），每次 LLM 决策和 Tool 返回后以乐观锁版本号（`task_id + step_seq`）原子落库 Checkpoint；节点持有 Redis/Etcd 租约心跳，宕机超时后由其他健康节点接管任务，从最近已提交 Checkpoint 恢复执行。",
          "步骤四：防副作用重复（状态一致性的真正难点）——对已发出但未确认结果的工具调用（如写入数据库、发邮件、扣费），所有写 Tool 必须接受 `idempotency_key = hash(task_id, step_seq, tool_call_id)`，重放时下游保证至多执行一次。"
        ],
        example: "假设原系统 500 QPS 平均每请求 3 步、单步耗时 600ms，GPU 推理打满且 40% 请求为重复咨询或简单分类：通过小模型路由分流 35% 请求 + 固定 System/Tools 前缀把 Prefill 耗时降 45% + 独立 Tool 并行执行把单请求平均耗时压低 40%，同等算力即可将稳态 QPS 从 500 推到 850+，同时保留 20% 弹性水位应对突发。"
      },
      knowledgePoints: {
        summary: "高并发 Agent 提 QPS 靠「无状态水平扩展 + 前缀/语义缓存 + 模型路由 + 工具并行」，云端容灾续跑靠「Step Checkpoint + 租约接管 + 工具幂等键」。",
        keyPoints: [
          "多租户隔离的四个维度：① 计算隔离（并发队列/沙箱池按租户配额隔离）；② 数据隔离（DB/向量库/对象存储强制携带 `tenant_id` 过滤，杜绝跨租户记忆泄漏）；③ 密钥与权限隔离（独立凭据与 Tool 白名单）；④ 计费与限流（RPM/TPM 双令牌桶 + 优先级队列）。",
          "提升并发与 QPS 的常见误区：不要只答“加机器”——在 Agent 场景中，LLM 调用通常是 I/O 等待（SSE 流式长连接），如果用同步阻塞线程模型（如 Python 同步框架或线程池过小），CPU 没满线程先耗尽；改为 asyncio/Go 协程 + 流式反压能立刻释放大量并发连接数。",
          "宕机恢复的状态一致性模型：类似 Temporal / Durable Execution 思想，把长程 Agent 任务建模为事件日志（Event Sourcing）+ Step Checkpoint；恢复时只重放未完成的 Step，对已完成 Step 直接复用持久化结果，避免重复烧 Token。",
          "防脑裂（Split-Brain）：旧节点只是网络分区假死而非真宕机，恢复后可能继续写状态；必须采用 Fencing Token（单调递增租约代次 `epoch`），每次写 Checkpoint 与调用下游工具校验 `epoch` 防止旧节点脏写。"
        ],
        followUps: [
          "追问：如果某个 Tool 执行了外部不可逆操作（如发了短信）刚好在落库 Checkpoint 前节点崩了，怎么处理？答：把写操作封装为“本地事务表/Outbox + 下游幂等键”，先记录 `PENDING` 意图与唯一 `idempotency_key` 再调外部接口，恢复时先查外部单据状态再决定补发还是跳过。",
          "追问：租户 A 突然发起 1 万个长程任务把队列堵死了怎么办？答：不要所有租户共用单一 FIFO 队列，采用按租户分桶的公平调度（Weighted Fair Queuing / 租户级并发上限），保障中小租户的低延迟 SLA。"
        ],
        pitfalls: [
          "腾讯 WXG 三面凉经 `#11` 挂点：面对“QPS 500 怎么提到 800”直接泛泛而谈加缓存、加机器，没有先做瓶颈拆解（吞吐 = 并发 / 耗时，LLM 推理、网络 I/O、工具沙箱哪个先到瓶颈）。",
          "云端续跑只答“把上下文存 Redis 即可”，忽略了 Redis 持久化丢数据、写工具重放产生重复副作用以及多节点并发抢占脑裂问题。"
        ],
        codeOrDiagram: `【多租户高并发 & 可续跑 Agent 架构】
Client(Tenant A/B) ─▶ API Gateway (租户鉴权 + RPM/TPM 限流 + 公平队列)
                           │
                           ▼
             [无状态 Agent Orchestrator 集群] ◄── 租约心跳 (Etcd/Redis + Epoch)
               ├── 提速路径：语义缓存 / 小模型路由 / KV Prefix 对齐 / 并行 Tool
               ├── 执行隔离：多租户 Sandbox 预热池
               └── 容灾持久化：每步 Step 写入 Checkpoint (task_id, step_seq, epoch)
                           │
                           ▼
             [Durable State Store (PG/Redis)] + [Tool 幂等键防重放]`
      }
    },
    {
      id: "xhs-sahr-04",
      topicId: "system-design",
      subtopic: "高并发秒杀与防超卖",
      question: "秒杀场景库存 100 件、并发 1000 请求：如果读放 Redis 仅判断库存 > 0，再由 MySQL 扣减后同步 Redis，为什么必然超卖？正确的防超卖扣减架构怎么设计？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-21"],
      answer: {
        directAnswer: "这种方案必然全部放行并造成严重流量击穿甚至超卖，因为“读 Redis 判断 > 0”与“MySQL 扣减后再写回 Redis”不是原子操作，存在明显时间窗口；正确架构是用 Redis + Lua 脚本原子预扣库存与一人一单校验，再用 MQ 异步削峰落 MySQL 并配合条件更新兜底与定时对账补偿。",
        steps: [
          "步骤一：精准复盘竞态漏洞——1000 个请求同时到达 Redis 时，库存仍是 100，在第一个请求完成 MySQL 扣减并回调更新 Redis 之前的几毫秒内，全部 1000 个请求读到的都是 `stock = 100 > 0`，于是全部通过前置校验并瞬间打穿 MySQL。",
          "步骤二：区分“MySQL 是否会真的超卖”——如果 MySQL 只是先 `SELECT stock` 再 `UPDATE stock = stock - 1`，并发下必然超卖成负数；哪怕 MySQL 用了乐观条件更新 `UPDATE ... SET stock = stock - 1 WHERE id = ? AND stock > 0` 守住底线不超卖，1000 个并发写锁争抢同一行也会直接打垮数据库，Redis 根本没起到削峰拦截作用。",
          "步骤三：明确引入 Redis 的真实目的——Redis 既承担**高性能抗并发削峰**（把 90% 无效流量挡在内存层），又承担**原子预扣资格**（避免无效请求进入交易链路）；而 MySQL 负责最终持久化和账务兜底。",
          "步骤四：落地正确架构——活动开始前预热库存到 Redis；请求到达后执行单条 **Lua 脚本** 原子完成「校验库存 >= 1 + 校验用户是否已抢过（Set/Bitmap）+ `DECR` 扣库存 + 写入已购集合」；预扣成功后发 Kafka/RocketMQ 异步创建订单并执行 MySQL `WHERE stock >= 1` 扣减；最后通过超时未支付回滚库存 + 定时对账任务修复异常偏差。"
        ],
        example: "100 件商品涌入 10000 QPS：Lua 脚本在单线程 Redis 中按微秒级串行执行，前 100 个合规请求扣减成功并拿到下单资格进入 MQ，其余 9900 个请求直接在内存返回「已售罄」，MySQL 实际只承受 100 次平滑写入，既零超卖又不压垮数据库。"
      },
      knowledgePoints: {
        summary: "「先查 Redis > 0 再去 MySQL 扣减」因 Check-Then-Act 非原子性必然穿透；正统秒杀靠「Redis Lua 原子预扣 + MQ 异步落库 + MySQL 条件更新兜底 + 补偿对账」。",
        keyPoints: [
          "漏洞本质（TOCTOU 竞态）：查询 Redis、网络传输、MySQL 事务加行锁、同步回写 Redis 跨越多个网络 RTT，高并发下 Redis 读到的永远是过期库存，相当于“门卫放进所有人再让收银台挨个挤”。",
          "库存初始化与生命周期：活动开始前由运营后台异步预热库存到 Redis（带活动过期 TTL 冗余），避免冷启动并发查库；库存扣到 0 后可在网关/本地内存打上 `soldOut` 标记，后续请求连 Redis 都不用打。",
          "Redis 扣减后发 MQ 失败或服务宕机（少卖问题）：若 Lua 扣完 Redis 库存但发 MQ 前机器崩了，会产生“库存泄露（少卖）”。解决方式：① 预扣时在 Redis 记录带时间戳的预占流水，后台定时扫描超过 N 秒无对应订单的流水归还库存；② 或引入 RocketMQ 事务消息/本地消息表。",
          "超高热单品单 Key 瓶颈优化：如果单商品每秒数十万请求打爆单个 Redis 分片，可将库存拆分为 N 个子 Key（库存分桶，如 `stock:{sku}:0..9`），请求按 `userId % N` 路由扣减，桶空后顺延探测其他桶。"
        ],
        followUps: [
          "追问：Redis 主从切换时，Master 扣完库存还没同步给 Slave 就挂了，新 Master 切上来库存变回去了导致超卖怎么办？答：这就是最终兜底的意义——MySQL 落库依然保留 `WHERE stock >= 1` 强一致扣减，即便 Redis 极端主从丢数据多放进少量请求，MySQL 层面也能绝对拦住不超卖，同时配合唯一订单号防重复下单。",
          "追问：用户抢到资格下单但 15 分钟未支付怎么还库存？答：订单进入延时队列（RocketMQ 延时消息或时间轮），到期检查订单未支付则 CAS 关单（`WHERE status = UNPAID`），关单成功后同步归还 MySQL 与 Redis 库存。"
        ],
        pitfalls: [
          "小红书一面凉经 `#21` 经典挂点：答“Redis 只是缓存读，MySQL 加锁扣减就行”或误以为“Redis 判断 > 0 就能防超卖”，没看穿并发窗口内 1000 个请求同时读到 100 的竞态漏洞。",
          "在应用层分两步调用 `redis.get(stock)` 和 `redis.decr(stock)`，同样不是原子的，必须合并进 Lua 脚本或直接用 `DECR` 后判断返回值 `>= 0`。"
        ],
        codeOrDiagram: `-- Redis Lua 原子预扣 + 一人一单防重脚本
-- KEYS[1]: stockKey, KEYS[2]: boughtUsersKey
-- ARGV[1]: userId, ARGV[2]: buyCount
local stock = tonumber(redis.call('GET', KEYS[1]) or '-1')
if stock < tonumber(ARGV[2]) then
  return -1 -- 库存不足
end
if redis.call('SISMEMBER', KEYS[2], ARGV[1]) == 1 then
  return -2 -- 重复下单
end
redis.call('DECRBY', KEYS[1], ARGV[2])
redis.call('SADD', KEYS[2], ARGV[1])
return 1 -- 预扣成功 -> 投递 MQ 异步落库 MySQL (带 WHERE stock >= count 兜底)`
      }
    },
    {
      id: "xhs-sahr-05",
      topicId: "system-design",
      subtopic: "千万级 Feed 排序与热点治理",
      question: "【音乐 Feed 场景设计】千万级音乐、每首最多关联 1,000 条笔记，按排序规则分页展示并防范热点音乐缓存击穿：如何设计接口、游标分页、Redis ZSET 选型、防击穿与监控日志？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["xhs-21"],
      answer: {
        directAnswer: "接口用规范化 `music_id` 加游标 `(last_score, last_note_id)` 替代页码分页；存储以 MySQL 兜底、Redis ZSET 缓存每首音乐 Top 1000 有序 `note_id`；热点防击穿用多级本地缓存与逻辑过期/Singleflight，监控盯紧 P99、命中率、空结果率与回源 QPS。",
        steps: [
          "步骤一：接口契约设计——`GET /v1/music/{music_id}/notes?cursor={opaque_token}&limit=20&sort=hot`，入参必须用稳定的 `music_id`（不能用易变/过长/带签名的音乐 URL），出参返回 `items[]`（笔记卡片摘要）、`next_cursor` 和 `has_more`。",
          "步骤二：游标分页（Cursor）取代页码（Offset）——由于笔记热度实时变化且不断有新笔记发布，传统 `page/offset` 会导致翻页重复或漏数据；使用编码后的 `(last_score, last_note_id)` 游标，在 Redis ZSET 中按 `score` 降序切分（同分按 `note_id` 稳定打破平局），无需每次翻页全量重排。",
          "步骤三：存储与数据结构选型——底层 MySQL 建 `(music_id, score DESC, note_id DESC)` 联合索引做持久化兜底；Redis 按 `music:notes:{music_id}` 存 **ZSET**（member 为 `note_id`，score 为热度分/时间戳），只存 ID 不存整条笔记大对象（笔记详情另走批量 MGET 缓存）。单首上限 1000 条，写入时用 `ZREMRANGEBYRANK` 截断淘汰尾部，控内存上限。",
          "步骤四：热点音乐缓存击穿防护——对千万级音乐中的头部爆款（如顶流新歌），采用「逻辑过期 + 异步重建」或「单机 Singleflight + 分布式互斥锁（防惊群）」+ 热 Key 探测自动下发应用本地缓存（Caffeine/L1），并加随机 TTL 抖动防集体雪崩。",
          "步骤五：稳定性、链路日志与监控——全链路透传 `trace_id`，入口与下游日志记录 `music_id`、`cursor`、缓存命中层级（L1/L2/DB）、回源耗时和返回条数；监控除成功率/失败率/空结果率外，重点盯 P50/P95/P99 RT、缓存命中率、回源 DB QPS、热 Key 分布、Redis 慢查询与下游依赖错误率。"
        ],
        example: "每首音乐 ZSET 最多 1000 条 8 字节 `note_id` + 8 字节 score，单 Key 约 30~50KB；千万级音乐并不全量常驻内存，按 LRU 仅缓存活跃 5%~10% 音乐（约 50~100 万首），总内存控制在数十 GB 级，集群分片即可轻松支撑。"
      },
      knowledgePoints: {
        summary: "音乐 Feed 核心是「`music_id` + 游标分页 + ZSET 仅存有序 ID 截断 1000 条 + 逻辑过期/互斥锁/本地缓存防击穿 + 多维链路监控」。",
        keyPoints: [
          "为什么选 ZSET 而不用 List 或 Hash：① **List** 只能按插入头尾顺序排列，无法按动态热度分排序，也无法 O(log N) 去重或按分值范围翻页；② **Hash** 本质是无序字段映射，拿出来每次都要在内存里全量排序，CPU 开销大；③ **ZSET** 底层跳表 + 哈希表，天然支持按 `score` 有序维护、`ZADD` 更新分数、`ZREVRANGEBYSCORE` 游标分页以及 `ZREMRANGEBYRANK` O(log N) 截断保底 1000 条。",
          "同分值游标防漏数据技巧：如果多条笔记 `score` 相同，单纯用 `ZREVRANGEBYSCORE key (last_score -inf` 会跳过同分值笔记；常见解法是把 `score` 设计为复合浮点数（高位热度 + 低位时间/ID 扰动），或者用 `ZREVRANK key last_note_id` 定位后取 `[rank+1, rank+limit]`（若 `last_note_id` 已被删则回退按 `last_score` 查询）。",
          "缓存击穿（Hotspot Invalid）定义与双解法：某个高并发热点 Key 突然过期，瞬间数万请求同时穿透到 DB 把数据库打挂。解法 A：互斥锁（Mutex + Singleflight），只放 1 个线程回源重构，其余短暂等待重试；解法 B：逻辑过期（永不物理过期，Value 内带 `expire_at`，过期时先返回旧数据并异步触发单线程刷新，极致保证 P99 不抖动）。",
          "监控指标全景：业务指标（接口成功率、错误码分布、空结果率、翻页深度）+ 性能指标（P95/P99/Max RT、QPS）+ 缓存健康度（L1/L2 命中率、回源 DB QPS、Redis 内存碎片与热 Key）+ 资源水位（CPU、GC、连接池活跃数）。"
        ],
        followUps: [
          "追问：为什么缓存里只存 `note_id`，不直接把笔记标题、封面、点赞数全序列化塞进 ZSET？答：① 数据冗余严重，单首 1000 条笔记会变成几 MB 大 Key 引发网络阻塞；② 笔记信息变更（改标题/删除/点赞）时难以批量更新所有关联音乐的 ZSET；ID 与详情解耦后可用 `MGET` 批量拼装并独立更新。",
          "追问：如果出现“某首冷门音乐根本没笔记”被恶意刷接口（缓存穿透）怎么办？答：对空结果缓存短 TTL 哨兵占位（如 60 秒）并在前置网关配合布隆过滤器拦截非法 `music_id`。"
        ],
        pitfalls: [
          "小红书一面凉经 `#21` 实踩坑：接口参数错用 `music_url`（URL 含 CDN 域名和鉴权参数不稳定），或用传统 `page/size` 翻页导致动态排序下数据重复/丢失。",
          "误答 Hash 可以保持有序列表，或者说每次翻页把 1000 条全拉到应用层重排，暴露对 Redis 数据结构和复杂度理解不足。"
        ],
        codeOrDiagram: `【音乐关联笔记 Feed 查询全链路】
GET /v1/music/{music_id}/notes?cursor=eyJzY29yZSI6OTUwLCJpZCI6MTIzfQ&limit=20
   │
   ▼
[L1 本地缓存 (仅限热 Key, TTL 5~10s)] ──命中──▶ 直接返回
   │ 未命中
   ▼
[L2 Redis ZSET: music:notes:{music_id}] (最多保留 Top 1000 note_id)
   ├── 命中 & 逻辑未过期 ──▶ ZREVRANGEBYSCORE / ZREVRANK 取 20 个 note_id
   ├── 命中 & 逻辑已过期 ──▶ 先返旧数据 + 异步抢锁回源重建 (防击穿)
   └── 未命中 ──▶ Singleflight + 分布式互斥锁 ──▶ 查 MySQL Top 1000 写回 ZSET
                                                       │
                                                       ▼
[批量拼装笔记卡片] ──▶ MGET note:detail:{ids} (过滤已删除/不可见笔记) ──▶ 返回 items + next_cursor`
      }
    },
    {
      id: "xhs-sahr-06",
      topicId: "system-design",
      subtopic: "海量数据单机外存分治",
      question: "每次用户请求按 `user_id` 记一条日志，现有一台 64GB 内存单机，如何从远超内存的海量日志中找出请求最多的 Top 100 活跃用户？（含朴素方案与分片归并）",
      difficulty: "medium",
      tracks: ["backend", "agent"],
      postIds: ["xhs-22"],
      answer: {
        directAnswer: "内存装得下时用「HashMap 统计频次 + 大小为 100 的小根堆」O(N log 100) 搞定；海量日志装不下时采用经典「Hash 取模分片落盘 + 分片内 HashMap 统计 + 小根堆全局归并」，把全量统计拆成每个都能装进 64GB 内存的独立小问题。",
        steps: [
          "步骤一：给出朴素方案并指明瓶颈——流式逐行读日志，在内存中用 `HashMap<userId, count>` 聚合频次，遍历结束后维护一个大小为 100 的**小根堆（Min-Heap）**筛选 Top 100。若独立用户数（基数）极大导致 HashMap 超过 64GB（如 10 亿独立 UID 占 >80GB），就会直接 OOM。",
          "步骤二：Hash 取模分片切分（Map 阶段）——顺序流式读取原始海量日志，对每条记录的 `user_id` 计算稳定哈希 `bucket = hash(user_id) % K`（例如按数据量估算取 K = 64 或 128，确保单片去重后远小于可用内存，如 < 8GB），通过带写缓冲区的流追加写入 `shard_0.log .. shard_{K-1}.log`。核心不变式：相同 `user_id` 必然落入同一个分片文件。",
          "步骤三：逐片统计与局部 Top 100（Reduce 阶段）——依次把每个 `shard_i.log` 读入内存，用 HashMap 精准统计该分片内每个用户的总请求数，统计完后将 `(count, user_id)` 推入全局大小为 100 的**小根堆**（堆满时仅当 `count > heap.peek()` 才替换并下沉），处理完立刻释放当前 HashMap 内存。",
          "步骤四：处理倾斜与磁盘优化——若因哈希冲突或某些爬虫/热点账号导致个别分片仍过大，对该分片换一个哈希种子做二级再分片；工程上可对大文件按块多线程并行处理多个分片，并用缓冲 I/O 减少随机刷盘。"
        ],
        example: "假设原始日志 1TB、包含 20 亿独立 `user_id`（单条 HashMap Entry 在 JVM/C++ 下约占 32~64B，全量需 64~128GB+ 超出单机物理内存）：选择 K = 64 分片，单分片约 16GB 日志、3100 万独立 UID，HashMap 仅占约 1.5~2GB，64GB 机器甚至可开 8~16 线程并行统计再合并进全局 100 节点小根堆。"
      },
      knowledgePoints: {
        summary: "单机海量 Top K 的本质是「用磁盘顺序 I/O 换内存空间」：先靠 `hash(key) % K` 保证同 Key 聚合到同文件，再逐片内存计数 + K 大小的小根堆归并。",
        keyPoints: [
          "为什么是「小根堆」而不是「大根堆」：维护 Top 100 时，堆顶保存的是当前第 100 名的门槛值；新元素只有严格大于堆顶才有资格入堆并淘汰旧堆顶，单次维护仅 O(log 100) ≈ 7 次比较且堆空间恒定 O(100)。若用大根堆则需把全部 M 个独立用户都塞进堆，空间 O(M) 直接 OOM。",
          "分片规则为什么不能按行号/时间轮询切分：按时间或行号切分会导致同一个 `user_id` 分散在所有分片里，各分片局部统计后无法直接求全局 Top 100（某个总排第一的用户可能在每个分片都排第 200）。只有按 `hash(user_id) % K` 才能保证同 Key 全局归并完整。",
          "分片数 K 的估算方法：先预留操作系统与缓存内存（64GB 机器留 16GB，可用约 48GB），按单线程处理或并行度估算单分片内存上限（如 <= 4GB），`K >= 预估独立 Key 总内存 / 单分片预算`；同时注意打开文件描述符上限 `ulimit -n`（K 一般取 64~512，写缓冲区每片 4MB 也仅占 256MB~2GB）。",
          "如果允许近似结果（追问拓展）：面试官若追问“连磁盘都不想写、要求一遍流式过完且允许极小误差”，可给出 **Count-Min Sketch**（定长二维计数数组估算频次）+ 大小为 100 的小根堆，内存仅需几 MB 即可在 O(N) 一遍扫描出近似热点 Top 100。"
        ],
        followUps: [
          "追问：如果只需要按 `user_id` 精确统计，但某一个分片因为某个爬虫刷了 5 亿条日志（单分片文件 200GB）怎么办？答：文件大不代表独立 `user_id` 多！只要分片内独立 Key 数不多，流式读该分片写入 HashMap 只需几 MB 内存，完全不会 OOM；真正会导致 OOM 的是单分片独立 Key 基数过大，此时换哈希盐值二次切分即可。",
          "追问：若不限制单机，扩展到分布式集群怎么做？答：天然对应 MapReduce / Spark 的 `map(uid -> 1) -> reduceByKey(+) -> top(100)`，加 Combiner 本地预聚合减少 Shuffle 网络流量。"
        ],
        pitfalls: [
          "腾讯一面凉经 `#22` 常见误区：按日志时间或文件大小均分切块，算完每块 Top 100 再合并，忽略了“分散在多块的中高频用户累加后才是全局 Top 100”的反例。",
          "把小根堆说成大根堆，或忽略 HashMap 内存开销远大于原始 `user_id` 字节数（需要考虑哈希桶数组、指针与负载因子）。"
        ],
        codeOrDiagram: `【64GB 单机海量日志 Top 100 外存分治流水线】
1TB Raw Logs (user_id 流)
   │  顺序流式读取 + hash(user_id) % 64 (带写缓冲)
   ▼
┌──────────┬──────────┬─────┬──────────┐
│ shard_0  │ shard_1  │ ... │ shard_63 │  ◀── 不变式: 同 user_id 必入同分片
└────┬─────┴────┬─────┴─────┴────┬─────┘
     │ 逐片读入内存 (单片 HashMap < 2GB，处理完即释放)
     ▼
[HashMap<user_id, count> 精确聚合]
     │ 遍历每个 (uid, cnt)
     ▼
[全局 Min-Heap (容量固定 100)]
  if heap.size < 100: push(cnt, uid)
  elif cnt > heap.top.cnt: replaceTop(cnt, uid) + siftDown()
     │
     ▼
最终堆内 100 个元素排序输出 -> 精确 Top 100 活跃用户`
      }
    },
    {
      id: "xhs-sahr-07",
      topicId: "system-design",
      subtopic: "业务扩展、版本兼容与权限建模",
      question: "系统如何从单一优惠券平滑扩展到优惠包等多业务形态？APP 1.0/2.0 共用一套后台如何做好多版本兼容？如何设计支持多登录体系的完整 RBAC 权限模型？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-10"],
      answer: {
        directAnswer: "这三道系统演进题的共同核心都是「抽象稳定主干 + 边界隔离变化」：业务扩展靠领域模型抽象（权益项+组合包+策略插件），多版本兼容靠网关版本路由与向前兼容协议，多体系认证与权限靠统一身份网关归一化主体 + RBAC3 角色与数据范围模型。",
        steps: [
          "步骤一：优惠券平滑扩展到优惠包/满减/积分——不要在原 `coupon` 表硬塞字段，将底层抽象为「营销权益项 `BenefitItem`（满减券/折扣券/运费券/兑换码）」与「权益包 `BenefitBundle`（组合模式，包含 N 个子权益项与统一售卖/发放规则）」；发放与核销流程用策略模式+责任链（资格校验 -> 互斥计算 -> 原子扣减/发券 -> 审计流水），新增形态只需注册新策略实现与扩展配置 JSON。",
          "步骤二：APP 1.0 / 2.0 共用一套后台的版本兼容——在 API 网关通过 Header（`X-App-Version`）或路径 `/v1`、`/v2` 识别版本；协议层严格遵守“只增字段不删改语义、新字段提供安全默认值、枚举留 `UNKNOWN` 兜底”；代码层保持核心领域服务（Domain Service）唯一，仅在最外层 BFF/Adapter 层做 DTO 转换与开关灰度，配合客户端强制升级最低版本线淘汰过老协议。",
          "步骤三：多登录体系接入——在网关层建设统一的身份认证网关（Auth Gateway），支持手机号、OAuth2、企业 SSO、API Key/JWT 等多种认证器（Authenticator），校验通过后统一归一成标准内部上下文 `Principal(tenant_id, user_id, subject_type, scopes)` 透传给下游，业务服务零感知具体登录方式。",
          "步骤四：完整 RBAC 权限模型（普通用户 / 商家 / 超级管理员）——采用「RBAC + 数据范围（Data Scope）+ 多租户隔离」：主体（User）关联角色（Role），角色绑定权限点（Permission = `resource:action`），再叠加组织/店铺维度的 `data_scope`（仅本人、本店铺、全平台）与租户隔离，区分普通用户、商家（含店主/店员子角色）与超管（带高危操作二次鉴权与审计日志）。"
        ],
        example: "以生活服务平台为例：1.0 仅支持单张满减券，2.0 新增「9.9 元购 5 张组合优惠包」；后台领域层统一按 `BenefitBundle` 发放并拆解为 5 张子券资产，给 1.0 APP 的接口适配器自动将其展平为普通券列表展示，老客户端无需发版也不会崩溃。"
      },
      knowledgePoints: {
        summary: "高可扩展后台设计三板斧：「组合+策略模式应对业务扩张」、「内核唯一+边界适配应对多版本」、「认证归一+RBAC+数据域应对多角色权限」。",
        keyPoints: [
          "营销业务扩展关键点：把「定义态（模板/包规则）」和「实例态（用户已领取的资产凭证）」分离；优惠包购买后可选择“拆包立即发放子券”或“延迟按周期发放”，用状态机管理未激活/可用/锁定/已核销/已过期。",
          "多版本兼容的四个红线：① 数据库变更采用 Expand-and-Contract（先加新列双写 -> 迁历史数据 -> 切读 -> 最后删旧列），绝不在双版本共存期直接改列名或删字段；② 接口字段类型不可变更；③ 业务逻辑分叉收口在适配层与 Feature Flag，禁止在核心代码里到处散落 `if (version >= 2.0)`。",
          "不同服务权限粒度不一致如何统一：采用「粗粒度网关鉴权（接口/菜单级 RBAC）+ 细粒度业务内鉴权（ABAC/资源归属校验，如 `order.merchant_id == current_merchant_id`）」，防水平越权（IDOR）。",
          "RBAC0 -> RBAC3 演进：RBAC0（用户-角色-权限基础多对多）、RBAC1（角色继承，如店长继承店员权限）、RBAC2（职责分离约束，如审批人与申请人角色互斥）、RBAC3（综合模型）+ 数据权限 scope。"
        ],
        followUps: [
          "追问：优惠包核销部分子券后用户申请整包退款怎么处理？答：在订单与权益资产间维护父子关联，退款时按规则校验子券状态——未核销子券原子作废并按剩余比例/实付差额计算可退金额，已核销不可逆部分扣减或走人工售后。",
          "追问：修改某个角色的权限后，如何让在线用户立刻生效？答：JWT AccessToken 保持短有效期（5~15 分钟）+ 权限变更时更新 Redis 中的 `perm_version:{role_id}`，网关或鉴权中间件校验版本号变化后刷新权限缓存。"
        ],
        pitfalls: [
          "为了支持 APP 2.0 直接复制一份后端代码部署两套独立服务，导致公共 Bug 要修两次、数据库并发写冲突难以维护。",
          "权限设计只做“功能级 RBAC（能不能调 `/merchant/order`）”，漏掉“数据级归属校验”，导致商家 A 改个 `shop_id` 参数就能看商家 B 的订单（经典水平越权漏洞）。"
        ],
        codeOrDiagram: `【多版本兼容 + 多认证 + RBAC 统一架构】
App 1.0 / App 2.0 / 商家端 / 超管后台
   │ (OAuth2 / 手机号 / SSO / API Key)
   ▼
┌────────────────────────────────────────────────────────┐
│ API Gateway & Auth Gateway                             │
│ - 多认证器归一化 -> Principal(uid, tenant, roles, scope)│
│ - 版本路由 & BFF 适配层 (1.0/2.0 DTO 转换，内核唯一)    │
└──────────────────────────┬─────────────────────────────┘
                           ▼
┌────────────────────────────────────────────────────────┐
│ 核心业务层 (Domain Service)                             │
│ - 鉴权：RBAC 功能权限 + Data Scope 资源归属校验         │
│ - 营销模型：BenefitBundle(1) ──▶ BenefitItem(N)         │
│ - 执行引擎：Strategy + 责任链 (校验 -> 核销 -> 流水)    │
└────────────────────────────────────────────────────────┘`
      }
    },
    {
      id: "xhs-sahr-08",
      topicId: "system-design",
      subtopic: "广告引擎与高性能索引缓存",
      question: "广告引擎的召回、过滤、排序完整链路是怎样的？为什么要把黑白名单逻辑抽离到离线缓存层？倒排表 + BitSet 的 CPU/内存收益及全量/增量更新策略如何设计？",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-3"],
      answer: {
        directAnswer: "广告引擎是典型的低延迟漏斗链路（召回 -> 过滤 -> 粗排 -> 精排 -> 竞价重排），单次请求预算常在几十毫秒内；把黑白名单抽离到独立离线缓存层可消除在线计算与 GC 抖动；倒排表结合 BitSet 通过位运算批量求交/差集大幅降低 CPU 分支与内存占用；数据更新采用「全量双缓冲原子切换 + 增量实时流追加」兼顾一致性与低延迟。",
        steps: [
          "步骤一：广告引擎漏斗链路——请求携带用户画像与广告位上下文进入引擎：① **召回**：按定向条件（地域、年龄、兴趣、关键词）经倒排索引从百万广告候选召回数千条；② **过滤**：剔除预算耗尽、频控超限、黑名单与合规受限广告；③ **粗排/精排**：模型预估 CTR/CVR 计算 eCPM（`bid * pCTR * pCVR`）；④ **重排与竞价**：结合多样性、频次打散与 GSP/VCG 机制产出最终胜出广告并计费曝光。",
          "步骤二：黑白名单抽离到独立离线缓存层的原因——黑白名单往往体量大、规则复杂且变动频率远低于实时请求；若放在在线服务内实时查库/算规则，会引入外部 RTT、放大尾延迟和 GC 压力；抽离为离线预计算 + 独立缓存层（或推送到本地内存快照）后，在线只需 O(1) 位图/布隆查询，彻底解耦计算与存储。",
          "步骤三：倒排表 + BitSet 的 CPU 与内存收益——将百万广告 ID 映射为连续稠密整型 `doc_id (0..N-1)`，每个定向标签维护一个 BitSet（或稀疏场景用 RoaringBitmap）。内存上：100 万广告仅需 `100万 / 8 ≈ 125KB`，比存 64-bit ID 数组/HashSet（8MB~32MB）省几十倍且大幅提升 CPU L1/L2 Cache 命中率；CPU 上：多条件联合召回与黑名单过滤转化为 `AND / OR / ANDNOT` 64 位字级甚至 AVX2/SIMD 批量位运算，单条指令并行处理 64~256 个广告，消除海量哈希计算和分支预测失败。",
          "步骤四：全量 + 增量更新策略——后台定时构建完整快照写入双缓冲（Double Buffer）的备用内存区，校验无误后通过原子指针交换（Atomic Pointer Swap）无锁切流，旧版本等在途请求结束后延迟回收（类似 RCU）；两次全量之间，预算变更、上下线与新黑名单经 Binlog/Kafka 增量推送，修改当前版本状态位图（如 `active_bitmap` / `blacklist_bitmap`），实现秒级生效与最终纠偏。"
        ],
        example: "在 100 万在线广告池中，定向「一线城市 AND 女性 AND 非黑名单」：用 HashSet 逐个查表需数十万次随机访存，耗时毫秒级；改用压缩位图（RoaringBitmap）做连续内存按位 `AND` + `ANDNOT`，耗时可压到几十微秒级且零临时对象分配（Zero GC）。"
      },
      knowledgePoints: {
        summary: "广告引擎追求极致低延迟高吞吐：靠「离线预计算抽离热路径」、「稠密 ID + RoaringBitSet 把集合运算变 SIMD 位运算」与「全量双缓冲 + 增量位图」扛住高并发。",
        keyPoints: [
          "为什么 BitSet 能同时优化 CPU 与内存：① 内存紧凑（1 bit/广告），整个倒排位图容易常驻 CPU L2/L3 缓存，大幅减少 Cache Miss；② 无对象头与指针跳转，避免 JVM/Go GC 扫描压力；③ 一次 64-bit CPU 位运算或 256-bit AVX2 指令即可同时评估 64~256 个候选广告。",
          "稀疏定向条件的痛点与 RoaringBitmap 解法：如果某个冷门标签只命中 5 个广告，普通 BitSet 依然要占 125KB 非常浪费；工程上采用 **RoaringBitmap**（按高 16 位分桶，桶内少于 4096 元素用有序 `uint16[]` 数组，多于 4096 转 8KB 位图，连续区间用 Run Container），兼顾稠密与稀疏场景。",
          "全量双缓冲（Double Buffer）无锁切换细节：在线读线程无需加读写锁即可读 `current_snapshot` 指针；后台线程写 `standby_snapshot`，加载完后原子替换指针，并配合版本号/引用计数或宽限期（Grace Period）释放旧快照，杜绝读写锁竞争导致的 P99 毛刺。",
          "全量与增量边界防乱序：全量快照生成有耗时（如 T0 开始、T1 完成），增量消费必须从早于 T0 的位点（Offset/Version）回放覆盖，所有增量消息带单调版本号 `update_ts/seq`，保证旧消息不会覆盖新状态。"
        ],
        followUps: [
          "追问：广告被删除后，连续 `doc_id` 出现空洞怎么处理？答：增量阶段直接在 `valid_bitmap` 里把该 `doc_id` 置 0（软删除，检索结果与 `valid_bitmap` 做一次 `AND` 过滤），等下一次全量构建时重新紧缩重排 `doc_id`。",
          "追问：离线缓存层挂了或者增量延迟了，广告预算超扣怎么办？答：引入二级熔断与本地兜底快照，同时对超预算敏感广告在扣费侧保留实时轻量校验，宁可短暂少投也不可无上限超投。"
        ],
        pitfalls: [
          "阿里云二面 `#3` 深挖要点：只泛泛说“用了 BitSet 省内存”，答不出“为什么对 CPU 也有收益（连续内存 Cache 友好 + 64-bit/SIMD 批量位运算 + 减少分支预测失败与 GC）”，也没提稀疏场景改用 RoaringBitmap。",
          "全量切增量时直接从当前最新 Kafka Offset 消费，导致全量快照生成期间的变更全部丢失。"
        ],
        codeOrDiagram: `【广告引擎召回/过滤 + 全量双缓冲/增量更新架构】
Ad Request (画像+广告位)
   │
   ▼
[倒排索引 + RoaringBitSet 召回过滤] (微秒级位运算)
  result = bitmap[城市] & bitmap[年龄] & active_bitmap & ~blacklist_bitmap
   │ (千级候选)
   ▼
[粗排/精排 (pCTR/pCVR) -> eCPM 竞价重排] ──▶ 返回胜出广告

【索引更新双通道】
定时全量构建 (T0快照) ──▶ 写入 Standby Buffer ──▶ 回放 [T0..Now] 增量 ──▶ 原子指针切换 (无锁)
实时 Binlog/Kafka 增量 ──▶ 带版本号更新 active/blacklist BitMap (秒级生效)`
      }
    },
    {
      id: "xhs-sahr-09",
      topicId: "system-design",
      subtopic: "数据防丢失权衡与动态配置一致性",
      question: "大规模场景下如何保障观测/业务数据不丢失（从可靠性、性能、复杂度三维权衡）？Apollo 动态配置热更新的完整流程与数据面一致性如何保证？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-15", "xhs-16"],
      answer: {
        directAnswer: "大规模数据防丢没有银弹，必须在「可靠性、性能、复杂度」间按业务等级分层取舍，工程最优解通常是「本地内存缓冲 + 磁盘 WAL 兜底 + 异步批量上报 + Kafka 多副本削峰 + 消费端幂等去重」；Apollo 热更新依靠「HTTP 长轮询实时推送 + 定时拉取兜底 + 本地文件快照」，数据面一致性靠原子版本快照替换与双校验避免半更新态。",
        steps: [
          "步骤一：数据防丢的三维权衡——① 同步直写 DB/同步 `acks=all` 发 MQ：可靠性最高但性能差、易拖垮主链路；② 纯内存异步批量发：性能最好但进程崩溃或 OOM 必丢数据；③ **折中最优解（分层防丢）**：主链路仅写无锁环形队列或顺序追加本地磁盘 WAL（微秒~亚毫秒级），后台采集进程（Sidecar/Agent）批量压缩上报至 Kafka（`acks=all`、`min.insync.replicas=2`、关闭自动提交），下游消费端按 `event_id` 幂等落库后再手动 Commit Offset。",
          "步骤二：极端边界兜底——当 Kafka 故障或网络抖动导致背压时，本地 WAL 设磁盘配额上限与背压策略：核心账务/审计数据触发降级落盘或拒绝服务（保不丢），非核心 Trace/埋点允许按优先级丢弃低等级日志（保主业务不雪崩）。",
          "步骤三：Apollo 动态配置热更新全链路——管理员在 Portal 发布配置（写 Release 表并触发通知）-> Config Service 监听变更，立刻唤醒挂起的客户端 **HTTP Long Polling（长轮询，默认 60s）** 连接返回最新 `notificationId` -> 客户端拉取对应 Namespace 的全量配置 -> 更新内存缓存并落盘本地快照文件（防 Config Service 宕机无法启动）-> 触发应用内监听器回调；同时后台每 5 分钟定时全量拉取兜底防丢通知。",
          "步骤四：数据面配置一致性保障——多配置项（如“开关 + 阈值 + 路由表”）严禁逐条独立更新造成业务线程读到“新开关 + 旧阈值”的撕裂状态；必须将同一版本的关联配置封装为**不可变快照对象（Immutable Snapshot）**，加载校验完后通过 `AtomicReference` / Copy-on-Write 一次性原子切换，全链路单次请求绑定同一个快照版本号。"
        ],
        example: "在大模型推理/Agent 平台稳定性场景中，把路由权重与熔断阈值打包进同一个 Apollo Namespace Snapshot：发布时先灰度 5% 节点验证无异常再全量推送，每个请求入口获取当前 `configSnapshot` 引用，保证单次请求全程看到一致的路由策略。"
      },
      knowledgePoints: {
        summary: "大规模防丢核心是「本地 WAL + 异步批量 + 服务端多副本 + 端到端幂等」，动态配置一致性核心是「长轮询+定时兜底+不可变快照原子切换」。",
        keyPoints: [
          "面试官问“有没有更优方案”的答题心法（MiniMax `#16` 考察点）：不要试图给出一个“又快又零丢失又极简”的假方案，而是主动亮出 **可靠性 / 性能 / 复杂度** 三角权衡矩阵，按数据等级（计费账务 vs Agent Trace vs 调试日志）给出分级落盘与降级策略。",
          "端到端不丢的四个环节缺一不可：① 生产端（WAL/重试/幂等键防重）；② 传输与 Broker 端（Kafka `acks=all` + `replication.factor >= 3` + `min.insync.replicas >= 2` + `unclean.leader.election=false`）；③ 消费端（先落库成功再手动提交 Offset，保证 At-Least-Once）；④ 业务层（幂等去重实现逻辑上的 Exactly-Once）。",
          "Apollo 架构组件与高可用：Portal（管理后台）、Meta Server（服务发现）、Config Service（提供读取与长轮询推送，无状态多节点）、Admin Service（管理写操作）。即便 Apollo 服务端全挂，客户端依然可从本地备份文件启动服务。",
          "数据面一致性三大细节：① 单机原子性（不可变配置对象一次性替换，防多字段撕裂）；② 集群最终一致性（灰度分批发布 + 配置版本号上报监控，发现滞后节点及时告警）；③ 合法性校验与一键回滚（客户端先 Schema 校验再切换，非法配置直接拒收保留旧快照）。"
        ],
        followUps: [
          "追问：本地磁盘 WAL 如果碰到整台物理机/容器磁盘永久损坏怎么办？答：对金融/计费级“零丢失”数据不能只靠本地盘，必须同步写入跨可用区的多副本存储（如同步 Raft/Paxos 或同步发多副本 Kafka 后才返回成功），以牺牲几毫秒延迟换取机房级持久性。",
          "追问：Apollo 长轮询为什么不用 WebSocket，或者怎么防止万级客户端同时拉取打爆 Config Service？答：HTTP 长轮询天然兼容各类代理/防火墙且无状态易水平扩展；防惊群可通过 Config Service 服务端内存缓存配置、客户端拉取加随机抖动延迟（Jitter）以及分级灰发布平滑流量。"
        ],
        pitfalls: [
          "MiniMax 社招一面 `#15` & `#16` 高频挂点：只背“发 Kafka 设 `acks=all` 就不丢”，漏掉生产端进程崩溃前的内存队列丢失和消费端自动提交 Offset 导致的消费丢失。",
          "热更新时用 `@Value` 或逐个 `map.put(k, v)` 修改多个强关联配置，导致高并发请求读到新旧混杂的中间态引发线上事故。"
        ],
        codeOrDiagram: `【数据防丢三维权衡与分层链路】
方案          | 可靠性 | 主链路性能 | 复杂度 | 适用场景
--------------+--------+------------+--------+-----------------------
同步写DB/MQ   | 极高   | 低(高RT)   | 低     | 扣费/订单等核心账务
纯内存异步    | 低     | 极高       | 低     | 非关键调试埋点
本地WAL+批量  | 高     | 高         | 中     | 大规模 Agent Trace/监控

【Apollo 热更新 + 数据面原子快照】
Portal 发布 ─▶ Config Service (Long Polling 实时通知 + 5min 定时兜底)
                    │
                    ▼
Client 拉取新配置 ─▶ Schema 校验 ─▶ 写本地快照文件 ─▶ 构造新 ImmutableConfig
                                                            │
                                                            ▼
                                       AtomicReference.set(newConfig) (单请求绑定同一快照版本)`
      }
    },
    {
      id: "xhs-sahr-10",
      topicId: "system-design",
      subtopic: "Agent 评测体系与 Benchmark 构建",
      question: "如何从 0 到 1 构建一个面向真实工程的「代码缺陷修复（Bug-Fix）Benchmark」？样本、沙箱环境、防污染与指标体系如何设计？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-8"],
      answer: {
        directAnswer: "从 0 到 1 构建 Bug-Fix Benchmark 的核心是「真实可复现样本 + 隔离确定性验收沙箱 + 防数据污染机制 + 多维成本质量指标」，不能只看大模型口头说修好了，必须让生成的 Patch 在真实容器环境中跑通 Fail-to-Pass 修复测试与 Pass-to-Pass 回归测试。",
        steps: [
          "步骤一：定义任务边界与真实数据采集——明确覆盖语言、仓库规模与缺陷类型（逻辑 Bug、并发竞态、配置/边界缺陷等）；数据来源优先抓取真实 GitHub Issue+PR（或企业内部脱敏故障单），筛选条件包括：有明确问题描述、改动范围合理且自带新增单元测试（Test Patch），避免人工编造脱离实际的玩具题。",
          "步骤二：构造确定性执行沙箱——为每个任务锁定基础 Commit、依赖版本与 Docker 镜像，执行前置验证：打上官方 Test Patch 后旧代码必须稳定复现失败（Fail），再打上 Gold Patch 后全部测试必须稳定通过（Pass），剔除依赖外网、时间敏感或 Flaky 的不稳定样本。",
          "步骤三：防数据污染与划分难度梯度——按 PR 合并时间设置截止线（Temporal Split，只收模型训练截止日期之后的样本）或构建内部私有仓库评测集；按修改文件数、代码行数和排查深度划分为 Easy/Medium/Hard 分层，避免榜单虚高。",
          "步骤四：设计可量化多维指标——核心看 **Resolved Rate**（同时通过 Fail-to-Pass 缺陷复现测试与 Pass-to-Pass 存量回归测试的比例）和 **Pass@k**；工程辅助指标看 Patch 应用成功率、修改最小化/无越界改动率、平均轮次/Token 成本、单任务耗时以及越权/破坏环境安全率。"
        ],
        example: "参考 SWE-bench Verified 的构建标准：先经自动化脚本过滤出可复现容器的 PR，再由人类工程师抽检剔除「问题描述模糊、测试过严（过度绑定未声明的内部实现）」的坏样本，最终沉淀 500 道高信噪比评测集，并每季度滚动更新私有样本防刷榜。"
      },
      knowledgePoints: {
        summary: "高质量 Bug-Fix Benchmark 的生命线是「Fail-to-Pass + Pass-to-Pass 确定性沙箱验证」、「人工清洗坏题」与「滚动防污染」。",
        keyPoints: [
          "双测试校验原则（核心中的核心）：① **Fail-to-Pass（F2P）**：证明 Bug 确实被修好了；② **Pass-to-Pass（P2P）**：证明补丁没有引入回归破坏原有功能（防模型走捷径直接注释掉报错逻辑）。",
          "样本信噪比清洗（SWE-bench 踩过的坑）：很多真实 PR 的 Issue 描述缺少关键约束，而 PR 里的单元测试却断言了具体函数名或文案，导致即使合理修复也会判错；必须建立人工复核标准剔除“欠定义（Underspecified）”和“测试过度耦合”样本。",
          "通用 Agent Benchmark 全景对比（字节一面 `#8` 面试官专门建议补充）：除代码修复类（SWE-bench / SWE-bench Verified / LiveCodeBench）外，还应熟悉工具调用类（BFCL / ToolBench / τ-bench）、长程综合类（GAIA / OSWorld / WebArena）与记忆评测（LongMemEval），清楚各自测什么维度。",
          "沙箱安全与防作弊：评测时网络默认断开（防 Agent 搜原仓库 PR 答案），隐藏 `.git` 未来历史提交（防 `git log` 偷看 Gold Patch），并限制容器 CPU/内存/执行超时防死循环。"
        ],
        followUps: [
          "追问：如果某些业务 Bug 很难写自动化单元测试（例如 UI 渲染或复杂分布式时序问题），怎么评测？答：结合确定性状态断言（检查 DB/API 终态）+ 多模型 LLM-as-a-Judge 细粒度 Rubric 评分，并对 Judge 本身用人工标注集校验一致性（Cohen's Kappa）。",
          "追问：Agent 运行存在随机性，单次跑分波动怎么评估？答：对同一评测集设低温采样并跑多次（如 k=3 或 k=5），同时汇报 `Pass@1`（平均一次成功率）与 `Pass^k`（连续 k 次全成功的稳定性指标，参考 τ-bench）。"
        ],
        pitfalls: [
          "字节一面凉经 `#8` 明确挂因：只听说过 SWE-bench 名字，讲不清它的双测试验证口径、常见坏样本问题，也不知道 GAIA / τ-bench / OSWorld 等通用 Agent Benchmark。",
          "评测容器没清理 `.git` 未来提交记录或没断网，导致 Coding Agent 直接 `git log` 或联网查到原始修复提交作弊刷出高分。"
        ],
        codeOrDiagram: `【Bug-Fix Benchmark 构建与评测流水线】
真实 Issue + PR ──▶ 过滤清洗 (有复现测试 + 人工剔除欠定义题 + 断网/去未来 git 历史)
                         │
                         ▼
                 [确定性 Docker 镜像]
                 验证基准：Base + TestPatch => FAIL | Base + GoldPatch + TestPatch => PASS
                         │
                         ▼
                 [待测 Coding Agent 生成 model.patch]
                         │
                         ▼
                 [沙箱应用补丁并运行测试]
                 ├── Fail-to-Pass 全部通过 (修好 Bug)
                 ├── Pass-to-Pass 全部通过 (无回归破坏)
                 └── 汇总指标：Resolved Rate / Pass@k / Avg Tokens / Avg Steps / Latency`
      }
    },
    {
      id: "xhs-sahr-11",
      topicId: "algorithms",
      subtopic: "二分查找变种",
      question: "手撕二分查找双高频题：① 寻找峰值（LeetCode 162，要求 O(log n)）；② 升序数组中查找 target 的起始与结束位置（LeetCode 34）。",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-3", "xhs-24"],
      answer: {
        directAnswer: "这两题都靠维护「循环不变式」实现 O(log n) 二分：寻找峰值利用「往高处走必遇到峰值」的爬坡不变式每次丢弃一半；查找首尾位置只需写好一个统一的 `lowerBound`（找第一个 `>= target` 的下标），起始位置是 `lowerBound(target)`，结束位置是 `lowerBound(target + 1) - 1`。",
        steps: [
          "步骤一：寻找峰值（LC 162）核心洞察——题目保证 `nums[-1] = nums[n] = -∞` 且相邻元素不等。比较 `nums[mid]` 与 `nums[mid + 1]`：若 `nums[mid] < nums[mid + 1]`，说明正在上坡，右侧 `[mid + 1, right]` 必然存在峰值（因为最右端会跌回 `-∞`），令 `left = mid + 1`；否则 `nums[mid] > nums[mid + 1]`，当前 `mid` 或其左侧 `[left, mid]` 必有峰值，令 `right = mid`。",
          "步骤二：LC 162 收敛与防越界——循环条件写成 `while (left < right)`，因 `mid = left + ((right - left) >> 1)` 严格小于 `right`，所以 `mid + 1` 绝不会越界；退出时 `left === right` 即为任意一个合法峰值下标。",
          "步骤三：升序数组首尾位置（LC 34）——不要手写两套容易写晕的左右边界特判逻辑！复用同一个左闭右开（或左闭右闭）的 `lowerBound(nums, target)` 返回第一个 `>= target` 的下标。",
          "步骤四：LC 34 边界核验——先算 `start = lowerBound(nums, target)`，若 `start === nums.length || nums[start] !== target` 说明目标不存在，直接返回 `[-1, -1]`；否则 `end = lowerBound(nums, target + 1) - 1`，返回 `[start, end]`。"
        ],
        example: "LC 162 对 `[1,2,1,3,5,6,4]`：`mid=3` 得 `nums[3]=3 < nums[4]=5`，直接砍掉左半进入 `[4,6]`，两步锁定下标 5（值为 6）。LC 34 对 `[5,7,7,8,8,10], target=8`：`lowerBound(8)=3`，`lowerBound(9)-1=4`，直接返回 `[3, 4]`。"
      },
      knowledgePoints: {
        summary: "非单调序列也能二分，只要满足「二段性/单调趋势不变式」；范围查找用复用 `lowerBound` 彻底消灭两套边界的 off-by-one Bug。",
        keyPoints: [
          "为什么非严格单调数组可以二分（面试官高频追问）：二分的本质不是“数组全局有序”，而是“每一步都能以 O(1) 判断丢弃绝对不含答案（或保留必含答案）的一半区间”。LC 162 依靠边界 `-∞` 保证沿上升方向必然存在极大值。",
          "防整数溢出与防死循环模板：在 Java/C++ 中必须写 `mid = left + ((right - left) >> 1)` 防止 `left + right` 溢出；当收缩分支为 `right = mid` 和 `left = mid + 1` 时，`mid` 向下取整绝不会死循环。",
          "LC 34 的 `target + 1` 溢出细节（C++/Java 面试加分项）：如果 `target === INT_MAX`，`target + 1` 会整型溢出；写通用 `upperBound(nums, target)`（判断条件从 `>=` 改为 `>`）即可完全避免溢出风险。",
          "时间复杂度均为 O(log n)，额外空间复杂度均为 O(1)。"
        ],
        followUps: [
          "追问：如果 LC 162 允许相邻元素相等，还能 O(log n) 吗？答：不能！极端如全 0 数组中藏着一个 1（`[0,0,...,1,...,0]`），比较 `nums[mid]` 和 `nums[mid+1]` 相等时无法判断峰值在左还是右，最坏退化为 O(n)。",
          "追问：寻找二维矩阵中的峰值（LeetCode 1901）怎么做？答：对行（或列）做二分，每次找出 `mid` 行的全局最大值所在列 `maxCol`，再与上下相邻行比较决定往哪半边收缩，复杂度 O(m log n)。"
        ],
        pitfalls: [
          "LC 162 把 `while (left < right)` 错写成 `while (left <= right)`，导致 `mid === n - 1` 时访问 `nums[mid + 1]` 越界或死循环。",
          "LC 34 找到 `start` 后忘了校验 `start < n && nums[start] === target`，当数组全比 `target` 小或 `target` 不存在时返回错误下标。"
        ],
        codeOrDiagram: `// 1. LeetCode 162: 寻找峰值 O(log n)
function findPeakElement(nums) {
  let left = 0, right = nums.length - 1;
  while (left < right) {
    const mid = left + ((right - left) >> 1);
    if (nums[mid] < nums[mid + 1]) {
      left = mid + 1; // 右侧必有峰值
    } else {
      right = mid;    // mid 或左侧必有峰值
    }
  }
  return left;
}

// 2. LeetCode 34: 升序数组首尾位置 O(log n)
function searchRange(nums, target) {
  const lowerBound = (x) => {
    let l = 0, r = nums.length; // 左闭右开 [l, r)
    while (l < r) {
      const mid = l + ((r - l) >> 1);
      if (nums[mid] >= x) r = mid;
      else l = mid + 1;
    }
    return l;
  };
  const upperBound = (x) => {
    let l = 0, r = nums.length;
    while (l < r) {
      const mid = l + ((r - l) >> 1);
      if (nums[mid] > x) r = mid;
      else l = mid + 1;
    }
    return l;
  };
  const start = lowerBound(target);
  if (start === nums.length || nums[start] !== target) return [-1, -1];
  return [start, upperBound(target) - 1];
}`
      }
    },
    {
      id: "xhs-sahr-12",
      topicId: "algorithms",
      subtopic: "动态规划与线性扫描",
      question: "手撕两道线性扫描高频题：① 最大连续子数组和（LeetCode 53 Kadane 算法）；② 两数组找连续差值同号的最长区间。",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-4", "xhs-6", "xhs-22"],
      answer: {
        directAnswer: "两道题都只需 O(n) 时间与 O(1) 空间的线性状态递推：最大子数组和用 Kadane 算法维护以当前位置结尾的最大和 `cur = max(x, cur + x)`；两数组连续差值同号最长区间则先将每位置差值映射为符号 `sign(a[i] - b[i]) ∈ {-1, 0, +1}`，顺序扫描维护当前连续同号长度并在符号变化或遇 0 时重置。",
        steps: [
          "步骤一：最大连续子数组和（LC 53）——定义 `cur` 为「必须以 `nums[i]` 结尾的连续子数组最大和」。面对 `nums[i]`，若前面的累计和 `cur < 0`，带上它只会拖后腿，不如从 `nums[i]` 另起炉灶，即 `cur = Math.max(nums[i], cur + nums[i])`，同时更新全局 `ans = Math.max(ans, cur)`。",
          "步骤二：LC 53 初始化与扩展——`cur` 和 `ans` 都初始化为 `nums[0]`（切忌初始化为 0，否则全负数数组会误返回 0）；若追问返回具体起止下标，只需在 `cur + nums[i] < nums[i]` 时记录临时起点 `tmpStart = i`，更新 `ans` 时同步记录 `(bestStart, bestEnd)`。",
          "步骤三：两数组连续差值同号最长区间（阿里智能引擎真题）——先向面试官确认边界口径：差值为 0（即 `a[i] === b[i]`）算不算“同号”？标准严格同号定义下 `0` 既非正也非负，应打断连续段（若面试官允许 0 视为同号再按约定调整）。",
          "步骤四：单次遍历实现——遍历 `i = 0..n-1`，计算 `s = Math.sign(a[i] - b[i])`（避免两数相乘溢出！）；若 `s === 0`，重置 `curLen = 0, prevSign = 0`；若 `s === prevSign`，`curLen++`，否则 `curLen = 1, prevSign = s`；每步更新最优长度与起止区间。"
        ],
        example: "对 `a = [5, 8, 9, 4, 2, 1]`、`b = [1, 3, 2, 4, 5, 6]`：差值序列为 `[+4, +5, +7, 0, -3, -5]`，符号为 `[+, +, +, 0, -, -]`，索引 `[0, 2]` 连续 3 个正号为最长区间（长度 3），索引 3 差值为 0 断开后 `[4, 5]` 连续 2 个负号。"
      },
      knowledgePoints: {
        summary: "Kadane 本质是「负前缀即舍弃」的 O(1) 空间 DP；两数组差值同号扫描切记用 `sign(a[i] - b[i])` 防溢出并先跟面试官对齐 `0` 的口径。",
        keyPoints: [
          "LC 53 的三种视角（面试加分）：① Kadane 贪心/DP O(n) 时间 O(1) 空间；② 前缀和视角：`max(preSum[i] - minPreSumBefore[i])`，天然适配环形数组或限制长度子数组变体；③ 分治线段树视角（维护区间和、最大前缀、最大后缀、最大子段和），支持动态单点修改后的区间查询。",
          "为什么差值同号判断不要写 `(a[i] - b[i]) * (a[i-1] - b[i-1]) > 0`：在 32 位/64 位整型语言里，两个差值相乘极易发生整型溢出导致符号翻转！应直接比较 `a[i] > b[i]` / `a[i] < b[i]` 映射为 `+1 / -1 / 0`。",
          "边界清晰度体现工程素养：在写第二题前主动确认「两数组长度是否一定相等、差值为 0 是否打断、长度相同返回哪个区间、空数组返回什么」，能立刻拉高面试官印象分。",
          "两题均为 O(n) 时间复杂度与 O(1) 额外空间复杂度。"
        ],
        followUps: [
          "追问：如果最大子数组和变成环形数组（LeetCode 918）怎么求？答：最大和要么在数组中间（常规 Kadane `maxSum`），要么跨首尾（总和 `total - minSum`）；特判全负数时（`maxSum < 0`）直接返回 `maxSum` 避免空子数组。",
          "追问：如果差值同号允许最多包含 K 个 0（或最多容忍 K 次异号）怎么办？答：升级为滑动窗口，分别针对“正号区间（允许 <= K 个非正）”和“负号区间（允许 <= K 个非负）”各滑一遍取最大值，仍是 O(n)。"
        ],
        pitfalls: [
          "LC 53 把 `ans` 初始化为 `0`，遇到全负数输入 `[-3, -2, -5]` 返回了 `0` 而不是 `-2`。",
          "用 `diff1 * diff2 > 0` 判断同号，在大整数输入下溢出且忽略 `0` 的边界处理。"
        ],
        codeOrDiagram: `// 1. LeetCode 53: 最大连续子数组和 (含区间返回) O(n) / O(1)
function maxSubArray(nums) {
  let cur = nums[0], best = nums[0];
  let tmpStart = 0, bestL = 0, bestR = 0;
  for (let i = 1; i < nums.length; i++) {
    if (cur < 0) {
      cur = nums[i];
      tmpStart = i;
    } else {
      cur += nums[i];
    }
    if (cur > best) {
      best = cur;
      bestL = tmpStart;
      bestR = i;
    }
  }
  return { maxSum: best, range: [bestL, bestR] };
}

// 2. 两数组连续差值同号最长区间 (严格同号, 0 打断) O(n) / O(1)
function longestSameSignDiff(a, b) {
  const n = Math.min(a.length, b.length);
  let prevSign = 0, curLen = 0, curStart = 0;
  let bestLen = 0, bestRange = [-1, -1];
  for (let i = 0; i < n; i++) {
    const sign = a[i] > b[i] ? 1 : (a[i] < b[i] ? -1 : 0);
    if (sign === 0) {
      prevSign = 0; curLen = 0;
      continue;
    }
    if (sign === prevSign) {
      curLen++;
    } else {
      prevSign = sign; curLen = 1; curStart = i;
    }
    if (curLen > bestLen) {
      bestLen = curLen;
      bestRange = [curStart, i];
    }
  }
  return { maxLen: bestLen, range: bestRange };
}`
      }
    },
    {
      id: "xhs-sahr-13",
      topicId: "algorithms",
      subtopic: "经典动态规划与字符串",
      question: "手撕两道大厂一面必考题：① 打家劫舍 / 送快递最大报酬（LeetCode 198，含 O(1) 空间优化）；② 最长回文子串（LeetCode 5，对比中心扩展 vs DP）。",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-8", "xhs-20"],
      answer: {
        directAnswer: "打家劫舍是线性 DP 入门模板，状态转移为 `dp[i] = max(dp[i-1], dp[i-2] + nums[i])`，只需两个滚动变量即可压到 O(1) 空间；最长回文子串面试首选「中心扩展法」，以每个字符与每对相邻缝隙为中心向外扩张，O(n²) 时间且仅需 O(1) 空间，比区间 DP 更省内存也更不容易写错下标。",
        steps: [
          "步骤一：打家劫舍（LC 198 / 字节送快递报酬）——定义 `dp[i]` 为前 `i` 间房能获得的最大报酬。对第 `i` 间房有两种决策：不送/不偷则继承 `dp[i-1]`，送/偷则不能选前一间、收益为 `dp[i-2] + nums[i]`，取较大值。",
          "步骤二：LC 198 滚动变量优化——由于 `dp[i]` 只依赖前两项，用 `prev2 = 0, prev1 = 0` 滚动迭代：`cur = Math.max(prev1, prev2 + x); prev2 = prev1; prev1 = cur;`，天然兼容空数组与单元素数组，无需冗长特判。",
          "步骤三：最长回文子串（LC 5）中心扩展法——回文串按长度分奇数（中心为单个字符 `(i, i)`）和偶数（中心为相邻两字符 `(i, i+1)`），总共 `2n - 1` 个中心。封装 `expand(l, r)` 向两侧扩展直到字符不等或越界，循环退出时合法回文区间是 `[l + 1, r - 1]`，长度 `r - l - 1`。",
          "步骤四：对比中心扩展 vs 区间 DP——两者最坏时间复杂度同为 O(n²)，但中心扩展空间 O(1) 且实际遇到不匹配立刻 `break` 常数极小；区间 DP 需 O(n²) 布尔表且必须注意外层按子串长度或倒序 `i` 遍历，面试手写推荐直接上中心扩展并口述 DP 转移方程与 Manacher O(n) 进阶思路。"
        ],
        example: "在字节一面 `#20` 中，题面把打家劫舍包装成“一排房子送快递，相邻房子不能同一天送，求最大报酬”；先识别出无后效性 DP 模型，3 分钟写出 O(1) 空间代码，再主动补充环形街道（LC 213：拆成 `[0..n-2]` 和 `[1..n-1]` 跑两次）即可拿满分。"
      },
      knowledgePoints: {
        summary: "LC 198 用 `prev2/prev1` 滚动变量 O(n)/O(1) 优雅收口；LC 5 面试首选中心扩展法，同时覆盖奇偶中心 `(i, i)` 与 `(i, i+1)`。",
        keyPoints: [
          "打家劫舍系列三连变体：① 直线街道（LC 198）：`prev1/prev2`；② 环形街道（LC 213）：首尾不能同选，分别求 `[0..n-2]` 和 `[1..n-1]` 取最大值（特判 `n === 1`）；③ 二叉树街道（LC 337）：树形 DP，后序返回 `[不偷当前最大, 偷当前最大]`。",
          "中心扩展法的下标不变量：`while (l >= 0 && r < s.length && s[l] === s[r]) { l--; r++; }`，跳出循环时 `l` 和 `r` 都多走了一步，因此有效起点是 `l + 1`，有效长度是 `(r - 1) - (l + 1) + 1 = r - l - 1`。",
          "LC 5 区间 DP 状态转移：`dp[i][j] = (s[i] === s[j]) && (j - i <= 2 || dp[i+1][j-1])`，因为 `dp[i][j]` 依赖左下角 `dp[i+1][j-1]`，所以 `i` 必须从大到小、`j` 从小到大遍历。",
          "Manacher 算法（加分口述）：插入 `#` 统一奇偶长度，维护当前最右回文边界 `maxRight` 及其中心 `center`，利用镜像对称点初始化半径，做到严格 O(n) 时间复杂度。"
        ],
        followUps: [
          "追问：如果送快递问题要求输出具体选择了哪些房子（路径还原）怎么办？答：此时不能压到 O(1) 空间，保留 `dp[]` 数组或 `chosen[]` 标记，从末尾倒推：若 `dp[i] === dp[i-1]` 则未选 `i` 跳到 `i-1`，否则选了 `i` 并跳到 `i-2`。",
          "追问：如果把“最长回文子串”改成“最长回文子序列（允许删除字符，LC 516）”怎么做？答：不能再中心扩展，改用区间 DP：`s[i]===s[j]` 时 `dp[i][j] = dp[i+1][j-1] + 2`，否则 `max(dp[i+1][j], dp[i][j-1])`。"
        ],
        pitfalls: [
          "LC 5 中心扩展时只枚举了 `(i, i)` 忘了偶数回文 `(i, i + 1)`，导致输入 `cbbd` 漏掉 `bb`。",
          "LC 5 区间 DP 遍历顺序写错（按常规 `i` 从 0 到 n-1），导致计算 `dp[i][j]` 时 `dp[i+1][j-1]` 还没算出来。"
        ],
        codeOrDiagram: `// 1. LeetCode 198: 打家劫舍 / 送快递最大报酬 O(n) / O(1)
function rob(nums) {
  let prev2 = 0, prev1 = 0;
  for (const x of nums) {
    const cur = Math.max(prev1, prev2 + x);
    prev2 = prev1;
    prev1 = cur;
  }
  return prev1;
}

// 2. LeetCode 5: 最长回文子串 (中心扩展) O(n^2) / O(1)
function longestPalindrome(s) {
  if (s.length < 2) return s;
  let bestStart = 0, bestLen = 1;
  const expand = (l, r) => {
    while (l >= 0 && r < s.length && s[l] === s[r]) {
      l--; r++;
    }
    const len = r - l - 1;
    if (len > bestLen) {
      bestLen = len;
      bestStart = l + 1;
    }
  };
  for (let i = 0; i < s.length; i++) {
    expand(i, i);     // 奇数长度回文
    expand(i, i + 1); // 偶数长度回文
  }
  return s.slice(bestStart, bestStart + bestLen);
}`
      }
    },
    {
      id: "xhs-sahr-14",
      topicId: "algorithms",
      subtopic: "树遍历与字典序搜索",
      question: "手撕两道高频树/搜索题：① 二叉树右视图（LeetCode 199，BFS vs DFS）；② 按字典序返回 [1, n] 内所有整数（LeetCode 386，DFS 与 O(1) 空间迭代）。",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-15"],
      answer: {
        directAnswer: "二叉树右视图可由 BFS 层序遍历记录每层最后一个节点，或用「根→右→左」顺序的 DFS 在每层首次到达时（`depth === res.length`）记录结果；按字典序输出 `[1, n]` 本质是 10 叉树（根节点 1~9、每个节点 0~9 子节点）的先序遍历，DFS 简洁直观，而迭代游标法更可做到严格 O(n) 时间与 O(1) 额外空间。",
        steps: [
          "步骤一：二叉树右视图 BFS 解法——空树直接返回 `[]`；用队列按层遍历，每层先锁定当前层节点数 `size = queue.length`，依次出队并把左右子节点入队，当 `i === size - 1` 时该节点即为本层最右可见节点，加入结果。",
          "步骤二：二叉树右视图 DFS 解法——按「根 -> 右子树 -> 左子树」递归，维护当前深度 `depth`。因为右子树永远先于左子树被访问，所以每一层第一个到达的节点必定是最右节点，只需判断 `if (depth === res.length) res.push(node.val)` 即可。",
          "步骤三：字典序排数（LC 386）的 10 叉树模型——`1` 下面挂 `10..19`，`10` 下面挂 `100..109`，以此类推。DFS 版从 `1..9` 启动，递归 `cur * 10 + d (d = 0..9)`，遇到 `> n` 立刻剪枝返回。",
          "步骤四：LC 386 的 O(1) 空间迭代版（大厂加分项）——从 `cur = 1` 开始循环 `n` 次：每次先将 `cur` 写入答案；若 `cur * 10 <= n`，向下钻取 `cur *= 10`；否则说明已到达当前分支末尾，只要 `cur % 10 === 9 || cur + 1 > n` 就持续回溯 `cur = Math.floor(cur / 10)`，最后平移到下一个兄弟节点 `cur++`。"
        ],
        example: "以 `n = 13` 演示迭代版 LC 386：`1 -> 10`（`10*10>13` 且未到 9/n -> `11 -> 12 -> 13`）；在 `13` 处满足 `cur + 1 > 13`，回溯 `cur = 1` 再 `cur++` 得 `2`，接着 `3 -> 4 -> ... -> 9`，全程零递归栈、严格 O(1) 空间。"
      },
      knowledgePoints: {
        summary: "右视图牢记「BFS 取层尾」或「DFS 根右左首次到达」；字典序排数本质是「10 叉树先序遍历」，迭代法通过 `×10 深入 / ÷10 回溯 +1 横移` 实现 O(1) 额外空间。",
        keyPoints: [
          "右视图 BFS vs DFS 空间对比：满二叉树最底层有 `n/2` 个节点，BFS 队列空间 O(n) 而 DFS 递归栈仅 O(log n)；单链退化树恰好相反，DFS 栈 O(n) 而 BFS 队列仅 O(1)。面试主动说明这一点很加分。",
          "右视图常见误解：并不是“一路只往 `node.right` 走”！当左子树比右子树更深时，底层的左子树节点同样会从右侧露出来，因此必须遍历整棵树。",
          "为什么 LC 386 不能把 `1..n` 转字符串再排序：转字符串排序时间复杂度是 O(n log n · log10 n) 且空间大，达不到题目 O(n) 时间与 O(1) 空间的要求。",
          "LC 386 迭代版时间复杂度证明：每个整数 `1..n` 只被写入一次，且每次 `cur /= 10` 向上回溯的次数均摊不超过深入 `cur *= 10` 的总次数，因此总时间严格 O(n)。"
        ],
        followUps: [
          "追问：如果 LC 386 改成“求 `[1, n]` 按字典序排列的第 `k` 小数字（LeetCode 440，n 可达 10^9）”怎么做？答：不能 O(n) 逐个遍历，改用 10 叉树子树节点数统计 `countSteps(prefix, n)`，如果当前前缀子树大小 `<= k` 则直接横向跳到 `prefix + 1` 并 `k -= steps`，否则纵向深入 `prefix *= 10` 并 `k--`，复杂度降至 O((log n)²)。",
          "追问：二叉树右视图在 JS/Python 中如果用数组 `shift()` 做队列有什么隐患？答：`Array.shift()` 是 O(n) 会导致整体退化为 O(n²)，应使用下标头指针 `head++` 或双端队列 `deque`。"
        ],
        pitfalls: [
          "写二叉树右视图时只顺着 `root.right` 往下走，左子树更深时直接漏掉下面几层。",
          "LC 386 迭代版在回溯判断时只写了 `if (cur % 10 === 9)` 而没写 `while`，导致像 `199 -> 2` 需要连续多级退栈时只退了一层出错。"
        ],
        codeOrDiagram: `// 1. LeetCode 199: 二叉树右视图 (DFS 根->右->左) O(n)
function rightSideView(root) {
  const res = [];
  const dfs = (node, depth) => {
    if (!node) return;
    if (depth === res.length) res.push(node.val);
    dfs(node.right, depth + 1);
    dfs(node.left, depth + 1);
  };
  dfs(root, 0);
  return res;
}

// 2. LeetCode 386: 字典序排数 (O(n) 时间, O(1) 额外空间)
function lexicalOrder(n) {
  const res = [];
  let cur = 1;
  for (let i = 0; i < n; i++) {
    res.push(cur);
    if (cur * 10 <= n) {
      cur *= 10; // 纵向深入
    } else {
      while (cur % 10 === 9 || cur + 1 > n) {
        cur = Math.floor(cur / 10); // 连续回溯
      }
      cur++; // 横向移到下一兄弟
    }
  }
  return res;
}`
      }
    },
    {
      id: "xhs-sahr-15",
      topicId: "algorithms",
      subtopic: "矩阵模拟与无 IDE 编码防错",
      question: "手撕螺旋矩阵（LeetCode 54）：如何用四边界模拟一次写对且不越界？在腾讯 WXG 等「无 IDE 纯在线文档」手撕环境下如何避免语句放错位置的低级失误？",
      difficulty: "medium",
      tracks: ["backend", "agent"],
      postIds: ["xhs-23"],
      answer: {
        directAnswer: "螺旋矩阵最稳是「四边界收缩法（`top/bottom/left/right`）」：每走完一条边立刻收缩并校验交叉 `break`，杜绝单行/单列重复遍历；无 IDE 在线文档编码靠先搭四段骨架、核对缩进位置，并用 `1×3`、`3×1`、`2×3` 极简样例人肉 Dry-Run 防错。",
        steps: [
          "步骤一：初始化四条闭区间边界——特判空矩阵后，设定 `top = 0, bottom = m - 1, left = 0, right = n - 1`，结果数组 `res`。",
          "步骤二：按顺时针四步循环，每步结束紧跟「收缩 + 越界退出」——① 从左到右遍历 `top` 行（`c: left..right`），随后 `if (++top > bottom) break`；② 从上到下遍历 `right` 列（`r: top..bottom`），随后 `if (--right < left) break`；③ 从右到左遍历 `bottom` 行（`c: right..left`），随后 `if (--bottom < top) break`；④ 从下到上遍历 `left` 列（`r: bottom..top`），随后 `if (++left > right) break`。",
          "步骤三：为什么必须在每步后面立刻 `break`——以 `1×3` 单行矩阵为例，走完第①步 `top` 变成 1 已大于 `bottom=0`，若不立刻跳出，第③步会反向把同一行再抄一遍！这种对称的 `if (++top > bottom) break` 写法比在循环外拼复杂条件更清晰、绝不会写反。",
          "步骤四：无 IDE 在线文档实战防错四步法（针对 `#23` 腾讯 WXG 凉经复盘）——① 先写注释骨架再填循环体，避免紧张时把 `top++` 放进内层 `for` 循环里；② 写完别急着说“好了”，主动出声用 `1×3`（单行）、`3×1`（单列）、`2×2`（方阵）三组极小用例逐行口头 Dry-Run；③ 重点核对边界更新语句的缩进层级和 `<=` / `>=` 方向；④ 发现笔误时冷静直接说明原因并现场修正。"
        ],
        example: "对 `2×3` 矩阵 `[[1,2,3],[4,5,6]]` 走人肉 Dry-Run：① `top=0` 扫 `1,2,3`，`++top=1 <= 1` 继续；② `right=2` 扫 `6`，`--right=1 >= 0` 继续；③ `bottom=1` 扫 `5,4`，`--bottom=0 < top(1)` 立刻 `break`，精准产出 `[1,2,3,6,5,4]`，零多余元素。"
      },
      knowledgePoints: {
        summary: "螺旋矩阵用「四边界闭区间 + 每边结束立刻收缩并判断交叉 `break`」对称最简；无 IDE 手写靠「先写骨架 + 检查缩进位置 + 单行单列 Dry-Run」防紧张出错。",
        keyPoints: [
          "四边界法 vs 方向数组模拟法对比：方向数组 `dirs = [[0,1],[1,0],[0,-1],[-1,0]]` 需要额外 O(mn) `visited` 数组或原地改值污染输入；四边界法仅 O(1) 额外空间且不修改原矩阵，面试最受好评。",
          "时间复杂度 O(m × n)（每个元素恰好访问一次），除返回值外空间复杂度 O(1)。",
          "无 IDE 在线文档（腾讯文档/飞书文档/CoderPad 无补全）三大高频翻车点：① 边界收缩 `top++` 不小心写进了 `for` 循环内部；② 逆向循环写成 `c++` 而不是 `c--` 导致死循环；③ 单行/单列矩阵在第三/四步重复收集。",
          "心态管理技巧：面试官在在线文档看你写代码，看重的不仅是零笔误，更是「结构清晰度 + 自我测试纠错能力」——自己 Dry-Run 揪出 Bug 比等面试官指出来强十倍。"
        ],
        followUps: [
          "追问：螺旋矩阵 II（LeetCode 59，给定 `n` 生成 `1..n²` 的螺旋方阵）怎么改？答：完全复用四边界框架，把 `res.push(matrix[r][c])` 替换成 `matrix[r][c] = num++`，循环条件写成 `while (num <= n * n)` 即可。",
          "追问：如果矩阵极大且只要求返回第 `k` 个螺旋访问的元素（不能 O(mn) 全遍历）怎么做？答：按“剥洋葱”逐层计算外圈周长 `2*(rows + cols) - 4`，O(min(m, n)) 跳过完整外圈定位到所在层，再 O(1) 算具体坐标。"
        ],
        pitfalls: [
          "腾讯 WXG 一面凉经 `#23` 真实踩坑：在线文档紧张写螺旋矩阵时把一句代码放错位置（如缩进放进循环里或边界更新顺序错位），直到讨论阶段才发现。",
          "只在外层 `while (top <= bottom && left <= right)` 判断一次，忘了在第 3、4 条边前二次检查，导致 `m != n` 的非方阵多输出重复元素。"
        ],
        codeOrDiagram: `// LeetCode 54: 螺旋矩阵 (四边界对称防错模板) O(m*n) / O(1)
function spiralOrder(matrix) {
  if (!matrix.length || !matrix[0].length) return [];
  let top = 0, bottom = matrix.length - 1;
  let left = 0, right = matrix[0].length - 1;
  const res = [];

  while (true) {
    for (let c = left; c <= right; c++) res.push(matrix[top][c]);
    if (++top > bottom) break;

    for (let r = top; r <= bottom; r++) res.push(matrix[r][right]);
    if (--right < left) break;

    for (let c = right; c >= left; c--) res.push(matrix[bottom][c]);
    if (--bottom < top) break;

    for (let r = bottom; r >= top; r--) res.push(matrix[r][left]);
    if (++left > right) break;
  }
  return res;
}`
      }
    },
    {
      id: "xhs-sahr-16",
      topicId: "algorithms",
      subtopic: "堆数据结构与复杂度严格证明",
      question: "手撕实现大根堆（MaxHeap），并严格推导「逐个插入建堆 O(n log n)」与「自底向上 Floyd 建堆 O(n)」的时间复杂度差异。",
      difficulty: "high",
      tracks: ["backend", "agent"],
      postIds: ["xhs-23"],
      answer: {
        directAnswer: "大根堆用 0-indexed 数组存完全二叉树，核心是 `siftUp` 与 `siftDown`。逐个插入建堆为 O(n log n)，因为一半底层叶子都要经历最长上浮；自底向上 Floyd 建堆为严格 O(n)，因为一半叶子无需下沉，上层节点虽下沉深但数量呈指数锐减。",
        steps: [
          "步骤一：大根堆核心操作——① `push(val)`：追加到数组末尾并执行 `siftUp`（与父节点比较，更大则交换上浮）；② `pop()`：取出堆顶 `heap[0]`，把末尾元素挪到堆顶再执行 `siftDown`（与左右孩子中较大者比较，更小则交换下沉）；单次操作复杂度均为 O(log n)。",
          "步骤二：自底向上 Floyd 建堆实现——直接把原数组看作完全二叉树，所有叶子节点（下标 `>= floor(n/2)`）天然满足堆性质，只需从最后一个非叶子节点 `i = Math.floor(n / 2) - 1` 倒序到 `0` 依次调用 `siftDown(i)`。",
          "步骤三：严格推导自底向上建堆 O(n)——设完全二叉树高度 `H = floor(log2 n)`，从底向上数第 `h` 层（叶子 `h = 0`，根 `h = H`）最多有 `n / 2^(h+1)` 个节点，每个节点最多下沉 `h` 步。总下沉次数 `T(n) <= Σ_{h=1}^{H} (n / 2^(h+1)) * h = (n / 2) * Σ_{h=1}^{H} (h / 2^h)`。",
          "步骤四：错位相减收尾——令 `S = 1/2 + 2/4 + 3/8 + 4/16 + ...`，则 `2S = 1 + 2/2 + 3/4 + 4/8 + ...`，两式相减得 `S = 1 + 1/2 + 1/4 + 1/8 + ... = 2`。因此 `T(n) <= (n / 2) * 2 = n`，即严格 **O(n)**！而逐个插入建堆中，底层 `n/2` 个节点每个最坏上浮 `log2 n` 层，下界已是 `(n/2) * log2 n = Ω(n log n)`。"
        ],
        example: "直观速记防紧张（针对 `#23` WXG 凉经挂点）：50% 的节点是叶子（下沉 0 步），25% 节点最多下沉 1 步，12.5% 最多下沉 2 步，平均每个节点操作次数 `< 1` 次，所以自底向上建堆必是 O(n)；相反，逐个插入让那 50% 的叶子都可能一路上浮到根节点，所以是 O(n log n)。"
      },
      knowledgePoints: {
        summary: "大根堆核心是 `siftUp/siftDown`；自底向上建堆因「节点多处步数少、步数多处节点少」收敛为 `O(n)`，逐个插入因「节点多处步数也多」为 `O(n log n)`。",
        keyPoints: [
          "0-indexed 下标公式务必肌肉记忆：父节点 `(i - 1) >> 1`（或 `Math.floor((i - 1) / 2)`，注意 JS 里 `-1 >> 1` 是 `-1`，需保证 `i > 0`），左孩子 `2 * i + 1`，右孩子 `2 * i + 2`，最后一个非叶子节点 `(n >> 1) - 1`。",
          "`siftDown` 编码关键点：先假设 `largest = i`，若 `left < size && heap[left] > heap[largest]` 更新 `largest = left`，再若 `right < size && heap[right] > heap[largest]` 更新 `largest = right`；若 `largest === i` 立刻 `break`，否则交换并 `i = largest` 继续。",
          "两种建堆方式的工程适用场景：已知完整静态数组时用自底向上 `heapify` O(n) 原地建堆（如堆排序阶段一、Python `heapq.heapify`）；流式数据逐条到达时只能动态 `push`（逐个插入 O(log n) 单次）。",
          "堆排序完整复杂度：自底向上建堆 O(n) + 连续 `n-1` 次弹出堆顶并 `siftDown` O(n log n) = 整体 O(n log n)，空间 O(1) 原地排序，不稳定。"
        ],
        followUps: [
          "追问：堆排序和快速排序都是 O(n log n)，为什么工业界库排序（如 C++ `std::sort`）主算法选快排而不是堆排序？答：堆排序的 `siftDown` 是在数组下标 `i -> 2i+1` 间大跨度跳跃访存，CPU Cache 局部性极差，且交换次数多；快排顺序扫描缓存友好，实际常数快 2~3 倍（仅在递归过深时切堆排序防 O(n²) 退化，即 Introsort）。",
          "追问：如何把大根堆改造成支持 O(log n) 任意删除指定元素（如延迟删除 vs 索引堆）？答：① 懒删除（Lazy Deletion）：用哈希表记录待删元素计数，仅在 `peek/pop` 堆顶碰到待删项时真正弹出；② 索引堆：维护 `pos[key] -> heapIdx` 映射，交换元素时同步更新位置表。"
        ],
        pitfalls: [
          "腾讯 WXG 一面凉经 `#23` 真实挂点：写完大根堆后大脑过热，把自底向上建堆误判为 O(n log n)（错按“n/2 个节点每个乘 log n”粗算而忘了每层高度不等）。",
          "`pop()` 忘记处理“堆里只剩 1 个元素”的边界：若先 `last = heap.pop()` 再无条件 `heap[0] = last`，最后一个元素会被写回导致堆永远删不空！"
        ],
        codeOrDiagram: `class MaxHeap {
  constructor(arr = []) {
    this.h = arr.slice();
    // 自底向上 Floyd 建堆: O(n)
    for (let i = (this.h.length >> 1) - 1; i >= 0; i--) {
      this._siftDown(i);
    }
  }
  size() { return this.h.length; }
  peek() { return this.h[0]; }
  push(val) {
    this.h.push(val);
    this._siftUp(this.h.length - 1);
  }
  pop() {
    if (!this.h.length) return undefined;
    const top = this.h[0];
    const last = this.h.pop();
    if (this.h.length > 0) {
      this.h[0] = last;
      this._siftDown(0);
    }
    return top;
  }
  _siftUp(i) {
    while (i > 0) {
      const p = (i - 1) >> 1;
      if (this.h[p] >= this.h[i]) break;
      [this.h[p], this.h[i]] = [this.h[i], this.h[p]];
      i = p;
    }
  }
  _siftDown(i) {
    const n = this.h.length;
    while (true) {
      let largest = i;
      const l = 2 * i + 1, r = 2 * i + 2;
      if (l < n && this.h[l] > this.h[largest]) largest = l;
      if (r < n && this.h[r] > this.h[largest]) largest = r;
      if (largest === i) break;
      [this.h[i], this.h[largest]] = [this.h[largest], this.h[i]];
      i = largest;
    }
  }
}
// 证明速记: T(n) <= (n/2) * Σ(h / 2^h) = (n/2) * 2 = n => O(n)`
      }
    },
    {
      id: "xhs-sahr-17",
      topicId: "algorithms",
      subtopic: "高频缓存数据结构与并发追问",
      question: "【字节/MiniMax 连续三考】手撕 LRU Cache 全维度通关：结构选型与 O(1) 原理、容量为 0 与覆盖边界、以及高并发分段锁与淘汰策略演进。",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-16"],
      answer: {
        directAnswer: "LRU 用「HashMap + 虚拟头尾哨兵双向链表」实现 `get/put` 严格 O(1)：HashMap 快速定位，双向链表 O(1) 摘除头插，节点冗余存 `key` 供淘汰时回删 Map；并发下因 `get` 会改链表不能加读锁，工程常用分段锁或近似淘汰。",
        steps: [
          "步骤一：向面试官讲清双结构必要性——仅用 HashMap 无法维护访问顺序，淘汰最久未用需 O(n) 扫描；仅用双向链表查 `key` 需 O(n)；若用单链表，命中节点后无法 O(1) 获取前驱节点完成摘除；因此必须「HashMap<key, Node> + 双向链表」。",
          "步骤二：虚拟哨兵与关键细节——预先建 `dummyHead`（最新端）和 `dummyTail`（最旧端）并互连，彻底消除空链表与单节点操作时的空指针分支；节点 `Node` 必须同时存 `key` 和 `val`，否则淘汰 `dummyTail.prev` 时不知道该从 HashMap 删哪个 `key`。",
          "步骤三：严密覆盖四大边界——① `capacity <= 0`：`put` 直接返回、`get` 返回 `-1`；② `put` 已有 `key`：只更新 `node.val` 并移到表头，**绝不能触发容量淘汰**；③ `get` 命中：移到表头再返回值；④ 满容插入新 `key`：先删 `dummyTail.prev` 并同步删 Map，再插入新节点到表头。",
          "步骤四：提前准备高并发与淘汰演进追问——① 线程安全不能用 `RWLock` 让 `get` 加读锁，因为 `get` 会修改链表指针属于写操作！工程上按 `hash(key) % shards` 拆为多把分段锁降低争用，或像 Caffeine 用 RingBuffer 异步合并更新访问序；② 应对全表扫描造成的缓存污染，可演进为 **LRU-K**（如 InnoDB 分 Young/Old 两区）或 **W-TinyLFU**。"
        ],
        example: "在字节 Agent Infra 一面 `#1`/`#2` 和 MiniMax 一面 `#16` 中，写完代码只是 60 分，主动把「为什么节点存 `key`、容量为 0、覆盖已有 `key`、以及并发下 `get` 不能加读锁」四点一口气讲透，能直接拉满算法与工程双维度评价。"
      },
      knowledgePoints: {
        summary: "LRU 四大考点：HashMap+双向链表 O(1) 原理、节点必存 `key`、容量 0 与重复 `put` 边界、以及并发下 `get` 修改指针不能直接加读锁。",
        keyPoints: [
          "原子辅助函数拆分技巧：封装 `_remove(node)`、`_addFirst(node)`、`_moveToHead(node)`、`_popTail()` 四个 3 行小函数，业务 `get/put` 变成读起来像自然语言的清晰逻辑，杜绝指针覆盖次序出错。",
          "各语言内置快捷写法与面试禁忌：Python `OrderedDict.move_to_end`、Java `LinkedHashMap(cap, 0.75f, true)`、JS `Map` 插入有序虽然几行能写完，但字节/MiniMax 手撕一般要求**手写双向链表**以考察底层指针操作，面试前先确认是否允许用内置容器，默认直接手写双向链表。",
          "并发分段锁（Sharded LRU）利弊：将缓存拆成 16/64 个独立小 LRU 分片，吞吐近似线性提升，代价是全局容量被拆成局部近似 LRU（某个热点分片可能略早淘汰）。",
          "生产级缓存演进：Redis 用「随机采样 N 个 Key 淘汰最久未用」的近似 LRU 节省双链表指针内存（每节点省 16 字节）；Caffeine 用「W-TinyLFU + 异步读写缓冲队列」把命中率与并发吞吐同时拉满。"
        ],
        followUps: [
          "追问：如果在 LRU 中给每个 Key 增加 TTL 过期时间怎么实现？答：节点增加 `expireAt` 字段；`get` 时惰性检查过期则移除并返回 `-1`；同时配合定期随机抽样清理或最小堆/时间轮主动回收，避免过期冷数据长期占内存。",
          "追问：手撕 LFU Cache（LeetCode 460）和 LRU 核心区别是什么？答：LFU 按访问频次淘汰（同频次按 LRU），需要双哈希表：`keyMap<key, Node>` + `freqMap<freq, DoublyLinkedList>` 并维护全局 `minFreq`，同样做到 O(1)。"
        ],
        pitfalls: [
          "并发追问时脱口而出“给 `get` 加读锁、给 `put` 加写锁”，忘了 `get` 命中后要把节点移到链表头部，多线程并发读直接把双向链表指针改烂成环。",
          "更新已有 `key` 时没移动节点到表头，或先插新节点后未考虑 `capacity === 0` 导致把哨兵节点误删。"
        ],
        codeOrDiagram: `class DNode {
  constructor(key = 0, val = 0) {
    this.key = key; this.val = val;
    this.prev = null; this.next = null;
  }
}

class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
    this.head = new DNode(); // 哨兵头(最新)
    this.tail = new DNode(); // 哨兵尾(最旧)
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }
  _remove(node) {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }
  _addFirst(node) {
    node.next = this.head.next;
    node.prev = this.head;
    this.head.next.prev = node;
    this.head.next = node;
  }
  _moveToHead(node) {
    this._remove(node);
    this._addFirst(node);
  }
  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this._moveToHead(node);
    return node.val;
  }
  put(key, value) {
    if (this.cap <= 0) return;
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.val = value;
      this._moveToHead(node);
      return;
    }
    if (this.map.size === this.cap) {
      const oldest = this.tail.prev;
      this._remove(oldest);
      this.map.delete(oldest.key);
    }
    const node = new DNode(key, value);
    this._addFirst(node);
    this.map.set(key, node);
  }
}`
      }
    },
    {
      id: "xhs-sahr-18",
      topicId: "behavioral",
      subtopic: "项目端到端链路与数字核验",
      question: "项目深挖万能拆解：如何讲清端到端执行链路（如耗时从 1 小时压到 3 分钟的瓶颈分析），并抗住面试官对「代码怎么跑、提升数字怎么算出来」的连续拷打？",
      difficulty: "high",
      tracks: ["agent", "backend", "qa"],
      postIds: ["xhs-5", "xhs-7", "xhs-13", "xhs-16", "xhs-22", "xhs-24"],
      answer: {
        directAnswer: "高分项目讲述遵循「一图五步法」：用 30 秒交代业务痛点与规模，再用一条具体真实单据串起「输入 -> 编排/处理 -> 存储/依赖 -> 输出验收」端到端链路，接着拆解耗时与准确率瓶颈，最后用可核验的基线口径讲清提升数字，绝不空喊百分比。",
        steps: [
          "步骤一：准备一条「真实 Case 走查链路」——像美团 `#13` 和 MiniMax `#16` 那样，面试官一定会要求“挑一个真实问题单，从输入到产出走一遍”。提前把每个环节的输入数据结构、调用的接口/模型、状态落盘表和人工确认点画成脑图，做到随时能落到具体代码模块。",
          "步骤二：拆解耗时优化（以 1h -> 3min 为例）——绝不能只说“上了 Agent 就快了 20 倍”！必须拆分原 1 小时耗在哪（如 30min 人工翻历史问题单与需求文档、20min 写边界用例、10min 对齐格式），改造成本与新 3 分钟里哪些环节快（检索/模板填充/并发生成）、哪些环节慢（长上下文 LLM 首字/多步推理与人工复核），瓶颈从“人力信息收集”转移到“LLM 串行推理 + 校验”。",
          "步骤三：过关「数字核验三连问」（腾讯 `#22` 凉经核心挂点）——简历上每一个量化数字（如 `+8.96%`、`P99 降 40%`、`1h -> 3min`）都必须提前备好三要素：① **基线是什么**（改造前方法/历史均值）；② **样本集与计算公式**（测了多少条真实单、分子分母怎么定义）；③ **归因拆分**（其中哪部分是工程优化贡献、哪部分是换更强模型贡献）。",
          "步骤四：主动亮出边界与未解决缺口——说明哪些环节仍需人工确认（如新功能缺乏历史问题单时如何结合需求文档和等价类模板补全）、失败结果如何回流闭环，展现出真实做过生产落地的工程判断力。"
        ],
        example: "反面案例：「我们做了混合检索，效果提升了 8.96%。」追问“8.96% 怎么算的、基线是什么”就卡壳。正面改写：「我们在 200 条真实历史问题单的回归集上，以纯向量 Top-5 Recall（71.5%）为基线，引入 BM25+向量加权 RRF 和 Rerank 后 Top-5 Recall 提到 80.5%（绝对提升 9 个百分点），同时单次检索耗时仅增加 35ms。」"
      },
      knowledgePoints: {
        summary: "项目深挖防挂铁律：用一条真实 Case 讲透「代码实际怎么跑」，用「基线 + 样本量 + 计算口径」讲透「提升数字怎么算出来」。",
        keyPoints: [
          "腾讯凉经 `#22` 复盘的三大共性死穴：① 卡在“代码实际怎么跑”（停留在 PPT 概念，说不清函数调用与数据流）；② 卡在“提升数字怎么算出来”（写了个精确到小数点后两位的数却说不清评测集和分子分母）；③ 卡在“为什么选 A 不选 B”（技术选型没有量化对比依据）。",
          "端到端链路表达黄金顺序：触发入口 -> 鉴权与参数校验 -> 核心状态流转/Agent Loop -> 存储与外部工具交互 -> 异常处理/兜底 -> 结果产出与监控指标。",
          "面对“两个相同查询结果是否一致”类追问（美团 `#13`）：老实承认 LLM 采样与外部状态变化会带来非确定性，随即给出工程收敛手段——低温 `temperature=0` + 结构化输出 Schema + 固定检索快照版本 + Workflow 固化确定性步骤。",
          "新需求无历史问题单怎么办（业务边界追问）：结合 PRD 需求文档、接口契约/代码 Diff 与通用测试设计 Skill（等价类/边界值/状态机），把历史单仅作为补充参考而非唯一输入。"
        ],
        followUps: [
          "追问：如果你简历写了两个 Agent 项目，面试官问“项目 2 对比项目 1 在设计上有什么演进差异”怎么答？答：从「形态（Workflow 编排 vs 自主 Loop）」、「记忆与上下文治理（无状态 vs 分层记忆+压缩）」和「评测与可靠性（肉眼看 vs 自动化回归集+熔断）」三个维度对比，体现你的成长曲线。",
          "追问：面试官说“我觉得你这个像普通 Workflow，Agent 有什么用”怎么接？答：大方认同确定性主干用 Workflow 更稳、成本更低，再精准指出哪里确实需要 Agent（如非结构化意图拆解、异常分支动态选工具、多轮自我纠错），展现“不为了 Agent 而 Agent”的务实工程观。"
        ],
        pitfalls: [
          "为了显得高级在简历里编造精确数字（如“准确率提升 17.34%”）或夸大 QPS，被面试官一问评测方法和流量构成当场露馅。",
          "讲项目时像背说明书，堆满框架名词却答不出“用户在页面点下按钮后，数据库到底写了哪几张表”。"
        ],
        codeOrDiagram: `【项目深挖自检清单（每个简历项目赛前必过）】
1. 真实 Case 走查：能否 2 分钟从 Input -> 代码模块 -> DB/Redis/LLM -> Output 讲通？
2. 瓶颈与取舍：最慢/最难的 1 个点是什么？为什么选方案 A 而不是 B？（量化对比）
3. 数字三要素：基线是多少？样本量与公式是什么？归因（工程 vs 换模型）是什么？
4. 失败与闭环：工具超时、模型幻觉、数据不一致时怎么兜底与人工确认？`
      }
    },
    {
      id: "xhs-sahr-19",
      topicId: "behavioral",
      subtopic: "开源二开与个人贡献界定",
      question: "面试官直问「这是开源二开还是练手项目？」「哪些代码是你独立写的、哪些是 AI 辅助写的？」如何坦诚且高分地界定个人核心贡献？",
      difficulty: "medium",
      tracks: ["agent", "backend", "qa", "frontend"],
      postIds: ["xhs-12", "xhs-17", "xhs-19", "xhs-21", "xhs-22"],
      answer: {
        directAnswer: "绝对不要隐瞒或包装，2026 年面试官完全接受合理使用开源底座和 AI 辅助，他们真正在意的是「你是否拥有系统控制权」——清晰切分出「业务建模、架构边界、核心状态机、线上排障与评测验证由我主导设计」与「样板代码、脚手架、单测初稿由 AI/开源底座提效」，并用一个亲手踩过的硬核坑证明真实掌控力。",
        steps: [
          "步骤一：坦诚项目性质与来源（实习 / 课题组 / 开源二开 / 个人实战）——若是开源二开（如基于 OpenHands、黑马点评等），开篇直接说明“底座复用了原项目的哪些基础设施”，紧接着聚焦讲“我针对什么真实痛点改了哪 3 个核心模块”，绝不把开源框架原功能说成自己手写的。",
          "步骤二：清晰切分“人做决策 vs AI 写样板”——明确说明：需求拆解、接口契约、数据库表设计、并发/一致性边界、Agent Harness 容错策略以及最终 Code Review 和压测验证全部由我主导；AI 主要用于按我的接口定义生成 DTO/CRUD 样板、补充单测用例和辅助排查报错。",
          "步骤三：抛出 1~2 个“AI 写错而被我揪出并修复”的真实工程案例——例如 AI 生成了“先查 Redis 再扣 MySQL”的竞态代码、或未做幂等导致重试重复下单、或上下文拼接破坏了 KV Prefix Cache，讲清你是如何发现、定位并重构的，这是证明你高于工具的最硬证据。",
          "步骤四：针对个人练手项目避免被轻视——如果确实没有线上大规模流量，不编造假 QPS，而是展示你用压测工具（JMeter/wrk）、故障注入（杀 Redis/限流）或公开数据集（如 SWE-bench 子集）做过的**可复现本地实验与量化对比**。"
        ],
        example: "示范话术：「这个秒杀模块确实是在开源社区项目基础上二开的。原项目只做了单机基础流程，我重点重构了三块：把非原子的库存判断改成了 Redis Lua 预扣+防重、加了 MQ 异步落库与超时关单还库存、并用 JMeter 压了 2000 并发验证零超卖。开发时我让 AI 帮我生成了部分 Entity 和单测脚手架，但 Lua 原子边界和压测排查锁竞争都是我自己设计和调出来的。」"
      },
      knowledgePoints: {
        summary: "面试官不反感用开源或 AI，反感「把别人/AI 写的东西当成自己的却讲不出为什么」；用「清晰贡献边界 + 亲手修过的 AI/原项目硬核 Bug」建立信任。",
        keyPoints: [
          "开源二开的加分叙事公式：`原项目局限（痛点） -> 我的改造设计（增量价值） -> 改造前后实测对比（证据）`。能指出原项目的架构缺陷，说明你真正读懂了源码。",
          "AI 辅助代码的“控制权红线”：你可以让 AI 生成代码，但提交进自己仓库的每一行核心逻辑，你都必须能解释为什么这么写、并发/边界有没有坑、出问题怎么排查——“AI 是副驾驶，你是签字负责的机长”。",
          "个人项目 vs 实习项目的诚实定位（阿里 `#12` / 腾讯 `#22` 追问）：不要把个人练手项目吹成“服务百万日活”，面试官一问日志排查和监控指标就会穿帮；坦诚是个人工程实践，但按生产标准设计容灾、单测和压测，同样能拿高评价。",
          "遇到不会的场景题被问“是没思路还是写不出代码”（小红书 `#21`）：诚实区分，若只是语法不熟但架构思路清晰，大胆把数据结构与权衡讲出来，面试官更看重底层思路而非背 API。"
        ],
        followUps: [
          "追问：既然 AI 能帮你写这么多代码，团队为什么还要招你？答：AI 擅长在明确约束下生成局部代码，但定义正确的问题边界、权衡可靠性/性能/成本、排查跨模块隐蔽并发与状态一致性 Bug，以及对线上稳定性负最终责任，都需要工程师的系统判断力。",
          "追问：你怎么审查 AI 生成的代码防止线上出事故？答：先小步按模块生成控制 Diff 体积，再重点人工核查四类高危点——并发竞态/锁粒度、边界与空指针、权限校验/SQL 注入与异常处理吞错，最后必须跑过自动化测试和静态检查。"
        ],
        pitfalls: [
          "面对“这是不是黑马点评/苍穹外卖/开源项目二开”含糊其辞甚至强行否认，面试官非常熟悉这些常见底座，一旦认定不诚信直接一票否决。",
          "说“核心业务代码大部分都是 Cursor/Claude 帮我生成的，我主要负责调 Prompt”，直接暴露自己缺乏独立编码与架构把控能力。"
        ],
        codeOrDiagram: `【开源二开 & AI 协作的个人贡献切分矩阵】
维度             | 必须由候选人主导（核心竞争力）         | 可借力开源 / AI 提效
-----------------+----------------------------------------+----------------------------
架构与契约       | 表结构、接口协议、状态机、隔离边界     | 脚手架目录、常规配置模板
关键并发/一致性  | 锁粒度、Lua 原子性、幂等、容错重试     | 常规 CRUD、DTO 映射代码
质量与验证       | 压测设计、故障注入、Diff 审查、根因排障| 单测初稿、Mock 数据构造
指标与结论       | 评测集口径、基线对比、线上/本地实测    | 日志清洗脚本、画图辅助`
      }
    },
    {
      id: "xhs-sahr-20",
      topicId: "behavioral",
      subtopic: "Agent 形态与后端架构权衡",
      question: "项目架构高频二选一追问：① 为什么做 CLI Agent 而不是 Web 或 IDE 插件，核心层次怎么划分？② 为什么采用 Java + Python 双服务架构，以及 MySQL 为什么不拆表？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-19", "xhs-20"],
      answer: {
        directAnswer: "架构选型核心是讲清场景约束下的 ROI：选 CLI Agent 为贴近终端工作流、直接复用本地文件与 Shell 且易进 CI；选 Java+Python 双服务为兼顾高并发治理与 AI 生态迭代；MySQL 不拆表则是单表未达千万瓶颈前避免过早引入跨片 Join 与分布式事务复杂度。",
        steps: [
          "步骤一：为什么选 CLI 而不是 Web 或 IDE 插件（`#19` 真题）——① **贴近真实研发环境**：开发者本就在终端跑 Git、单测、构建和 Docker，CLI 可直接读写本地工作区、复用现有 CLI 工具链且通过管道组合；② **解耦编辑器与前端**：不用维护多套 VSCode/JetBrains 插件兼容或重型 Web 权限/文件同步，研发重心聚焦在 Agent Loop 与工具质量；③ **天然可自动化**：CLI 既支持交互式对话，又能直接放进 CI/CD 无头模式运行。",
          "步骤二：CLI Agent 五层清晰分层——① 接入层（CLI TUI / 参数解析 / 流式渲染）；② 编排核心（Agent Loop、退出判定、死循环与 Token 预算控制）；③ 能力层（Prompt 模板、Tool Registry 与沙箱/权限审批）；④ 模型适配层（统一封装不同模型 Provider 的流式与 Tool Call 协议，换模型只改这一层）；⑤ 存储层（本地 SQLite/JSONL 会话持久化与压缩快照）。",
          "步骤三：为什么采用 Java + Python 双服务架构（`#20` 字节真题）——Java 生态拥有成熟的微服务治理、高并发网关、分布式事务、监控与团队存量业务底座；Python 则是 LLM SDK、LangGraph、向量检索与数据处理的第一梯队生态，迭代实验极快。用 HTTP/gRPC 或 MQ 把「交易/业务控制面（Java）」与「AI 推理编排面（Python）」解耦，各自发挥强项且独立扩缩容。",
          "步骤四：MySQL 为什么不拆表（权衡思维）——先给数据规模基线：当单表数据量在几百万行以内、热数据能装进 InnoDB Buffer Pool 且有合理联合索引时，B+ 树仅 3 层高，查询仍是毫秒级。过早分库分表会引入跨分片 Join 失效、分布式事务、分页排序困难和运维成本暴增；应坚持「先索引与归档冷数据 -> 再读写分离与缓存 -> 真正突破千万/亿级再按业务键水平拆分」的演进路径。"
        ],
        example: "在回答“如果明天要换模型你的 CLI Agent 要改多少”时，因为已把模型协议抽离到独立的 `ModelAdapter` 层，更换模型只需新增/切换 Adapter 配置并微调少量 System Prompt 约束，上层 Agent Loop、Tool Registry 与会话存储零改动。"
      },
      knowledgePoints: {
        summary: "好架构是“演进出来而非过度设计出来的”：CLI 赢在贴近工作流与可组合，双语言赢在生态解耦，不拆表赢在避免过早引入分布式复杂度。",
        keyPoints: [
          "CLI vs Web vs IDE 插件三维对比：CLI 最适合开发者本地代码/运维任务与 CI 无头自动化；IDE 插件最适合行内补全、Diff 视觉交互与 LSP 语法树深度联动；Web 最适合非技术用户、零安装多租户 SaaS 与统一云端沙箱管控。",
          "Java + Python 双服务的工程配套挑战（主动补充显深度）：跨语言通信需统一协议与超时熔断（如 gRPC/Protobuf 或异步队列）、透传 `trace_id` 做全链路追踪、解决 Python GIL 与流式长连接并发问题（采用 `asyncio` + FastAPI/Uvicorn 多 Worker），并明确边界避免两边重复写业务逻辑。",
          "MySQL 拆表决策矩阵：① 垂直拆表（冷热字段分离，把大 TEXT/JSON 拆出副表减小主表行宽、提升 Buffer Pool 缓存行数）收益高代价低，可较早做；② 水平分表（Sharding）代价极高，仅在单表行数 > 1000万~2000万、磁盘/写入吞吐见顶且历史冷归档无效时才引入。",
          "回答选型题的万能句式：`当前约束是什么 -> 我对比了哪两个方案 -> 核心权衡点是什么 -> 未来规模涨到什么阈值我会怎么演进`。"
        ],
        followUps: [
          "追问：如果未来公司非技术运营同学也要用你的 CLI Agent 怎么办？答：因为底层编排层与 CLI TUI 已解耦，只需将 Agent Runtime 封装成无头 HTTP/SSE 服务（加云端 Sandbox），前端套一层轻量 Web UI 即可平滑升级，核心逻辑零重写。",
          "追问：Java 现在也有 Spring AI / LangChain4j，为什么还要单独起 Python 服务增加运维成本？答：如果团队纯做轻量 Tool Calling/RAG 接入且强依赖既有 Java 体系，单栈 Java 确实维护更省心；只有当需要深度用最新开源 Agent 框架、重度数据/文档解析（PDF/OCR）或算法团队共建评测脚本时，双服务的生态红利才大于跨服务运维成本。"
        ],
        pitfalls: [
          "被问“为什么不拆表”时慌张以为自己设计错了，盲目顺着面试官说“应该分 16 张表”，结果被反问“分表后多条件分页查询和跨表事务怎么搞”直接问死。",
          "回答 CLI 选型只说“因为我不会写前端”，暴露出技术决策缺乏产品与工程视角。"
        ],
        codeOrDiagram: `【CLI Agent 五层解耦架构 & 演进路径】
┌────────────────────────────────────────────────────────┐
│ UI / 交互层: CLI TUI (未来可平滑扩展 Web / IDE Client)   │
├────────────────────────────────────────────────────────┤
│ 编排层: Agent Loop (步数/预算控制 + 死循环检测 + 审批)  │
├────────────────────────────────────────────────────────┤
│ 能力层: Prompt / Skills + Tool Registry + 安全执行器    │
├────────────────────────────────────────────────────────┤
│ 模型适配层: Model Adapter (统一流式/ToolCall, 换模型零侵)│
├────────────────────────────────────────────────────────┤
│ 状态存储层: Session Store (JSONL/SQLite + 上下文压缩)   │
└────────────────────────────────────────────────────────┘`
      }
    },
    {
      id: "xhs-sahr-21",
      topicId: "behavioral",
      subtopic: "AI-Native 工作流与学习方法",
      question: "AI-Native 必考题：你平时怎么驾驭 AI？如果要给学弟学妹分享 AI 编程经验，哪三个技巧最核心？如何用 AI 辅助学习且避免「只会用工具不懂底层」？",
      difficulty: "medium",
      tracks: ["agent", "backend", "qa", "frontend"],
      postIds: ["xhs-5", "xhs-13", "xhs-17", "xhs-20"],
      answer: {
        directAnswer: "驾驭 AI 的本质是把 AI 当成「执行极快但需要清晰上下文与严格验收的高级结对工程师」，而非黑盒许愿机；我的三个 AI 编程核心技巧是「先定契约与最小上下文、小步闭环+测试驱动验证、人控架构与高危 Diff 审查」，学习新技术时则把 AI 当苏格拉底式导师，靠追问底层原理 + 手写最小复现 + 源码交叉验证杜绝伪掌握。",
        steps: [
          "步骤一：技巧一——先定 Spec 契约再写代码，精准喂上下文。在动代码前先和 AI 对齐数据结构、接口边界、异常策略和禁止修改的范围（拆成短计划），只提供相关文件与规范，避免一口气丢全仓库或口语化模糊需求导致幻觉改烂代码。",
          "步骤二：技巧二——小步快跑 + 自动化反馈闭环（Verification Loop）。每次只让 AI 完成一个可独立验证的小任务，强制绑定单测、类型检查或 Linter 跑通作为验收标准；把报错堆栈和复现测试直接喂给 AI 自修复，而不是一次生成 1000 行最后人工大海捞针。",
          "步骤三：技巧三——守住人机边界与 Diff 审计。架构拆分、状态一致性、并发锁与安全权限永远由人拍板；提交前逐行看 Diff，重点查隐藏的竞态、越权、吞异常和过度抽象，并把反复踩过的坑沉淀进 `AGENTS.md` / Skill 规则避免再犯。",
          "步骤四：用 AI 辅助学习并避免“空心化”——采用「先读一手源码/官方文档 -> 让 AI 讲清设计动机与对比方案 -> 关掉补全手写最小 Demo 或画状态图 -> 让 AI 扮演严苛面试官反向拷打自己」四步闭环，用输出和实测倒逼真懂底层。"
        ],
        example: "举真实实践案例：平时跟踪技术通过一手渠道（arXiv 经典论文、Anthropic/OpenAI 工程博客、开源项目源码如 LangGraph/vLLM Release Notes），遇到难懂的并发或推理机制（如 Prefix Caching）先让 AI 用 50 行可运行脚本构造直观实验，跑出对比数据后再回看论文核对细节。"
      },
      knowledgePoints: {
        summary: "AI-Native 工程师不是“更会粘贴报错的人”，而是“能设计清晰契约、搭建自动化验证闭环、并保持底层判断力”的杠杆放大者。",
        keyPoints: [
          "阿里二面 `#5` 作者核心复盘：“你平时怎么驾驭 AI”本质是 **AI-native 人岗匹配度测试**——面试官想确认你是真正用 AI 深度思考、重构工作流干过实际业务的人，而不是停留在“问问 ChatGPT 写写周报”的浅层用户。",
          "三个核心技巧的结构美感（对应 Kimi `#17` 真题）：① **输入侧**（Spec 契约 + 精准上下文管理）；② **过程侧**（小步提交 + 测试/编译器自动化闭环）；③ **验收侧**（人控高危 Diff + 经验沉淀为规则/Skill）。按“输入-过程-验收”讲，极有条理且听完就能用。",
          "高质量技术跟进渠道（美团 `#13` / 字节 `#20`）：避免只刷碎片化二手自媒体营销号，强调「一手英文工程博客 + 头部开源仓库 PR/Issue + 经典文档/源码 + 动手做最小原型验证」的组合。",
          "防止“只会用工具不懂底层”的自我校验标准：凡是用 AI 写出的核心组件，问自己三个问题——“去掉 AI 我能不能画出它的核心流程图？线上 P99 突增我能不能定位瓶颈？出并发 Bug 我能不能不用 AI 讲清根因？”"
        ],
        followUps: [
          "追问：AI 编程最容易在哪类任务上翻车？你怎么规避？答：最容易在「跨多模块隐式状态依赖」、「高并发竞态与分布式一致性」以及「过时第三方库 API 幻觉」三类任务翻车；规避手段是把核心不变量写进文档/测试，让 AI 查当前本地依赖源码而非凭记忆编 API。",
          "追问：团队多人都在用 AI 写代码，怎么防止代码库迅速腐化（AI Slop）？答：建立仓库级代码规范与 `AGENTS.md`、强化自动化 Lint/类型/集成测试门禁、限制单次 PR 体积，以及在 Code Review 中强制要求作者对设计意图负责。"
        ],
        pitfalls: [
          "只答“我会把需求写详细一点、多用几个模型对比、让 AI 帮我写注释”，流于表面，缺乏工程闭环思维。",
          "过度神话 AI 说“以后不用学底层八股了”，在大厂注重工程可靠性的面试官眼里会显得极度浮躁。"
        ],
        codeOrDiagram: `【AI-Native 编程三板斧闭环】
  [1. 输入契约] Spec / 数据结构 / 边界约束 / 精准上下文
         │
         ▼
  [2. 小步生成] 拆分可验证原子子任务 -> 生成增量 Diff
         │
         ▼
  [3. 自动验收] 单测 + 类型检查 + Lint + 压测 ──失败──▶ 堆栈回流修复
         │ 通过
         ▼
  [4. 人工终审] 查并发/安全/架构漂移 -> 沉淀高频坑点进 Rules/Skill`
      }
    },
    {
      id: "xhs-sahr-22",
      topicId: "behavioral",
      subtopic: "2026 AI 行业认知（OPC / FDE）",
      question: "2026 AI 初创高频概念题：什么是 OPC（One Person Company）和 FDE（Forward Deployed Engineer）？Agent 研发岗未来会分化出哪两条路线？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-19"],
      answer: {
        directAnswer: "OPC（一人公司）指个人借 AI 与自动化杠杆跑通小团队闭环，核心壁垒在需求判断与可复用系统而非多开工具；FDE（前线部署工程师）指深入客户现场打通模型、数据、权限与评测完成稳定落地，标志着 Agent 岗正分化为「平台底座」与「FDE 端到端交付」双路线。",
        steps: [
          "步骤一：精准解释 OPC（一人公司）——在 2026 AI 创业语境下，AI 把写代码、设计、客服和内容生产的边际成本大幅压缩，让一个人也能跑通产品构建与商业化；但 AI 替代不了创始人最难的部分：找准真痛点、获客转化、把一次性操作沉淀为稳定可重复的自动化工作流，以及承担交付质量与商业风险。",
          "步骤二：精准解释 FDE（前线部署工程师）——源自 Palantir 并被 OpenAI/Anthropic 等 AI 公司广泛采用的岗位形态：工程师直接驻场或深度对接客户，面对非标准数据、遗留系统、严苛权限合规与模糊需求，快速完成原型验证、Agent 编排、评测对齐与生产上线，再把共性能力反哺回核心产品平台。",
          "步骤三：剖析 Agent 落地的核心矛盾——AI 做个惊艳的 Demo 只要半天，但企业级生产落地 80% 的难点不在调 Prompt，而在「业务理解、脏数据接入、权限隔离、安全防注入、离线/在线 Evals 评测和长稳运维」，这正是 FDE 爆发的根本原因。",
          "步骤四：落回自身岗位认知与优势——未来 Agent 研发清晰分化为两条路线：① **Agent 平台 / Runtime / Infra 路线**（深挖 Harness、沙箱池化、记忆、推理优化与高并发底座）；② **FDE / 垂直业务 Agent 端到端交付路线**（深挖领域建模、快速原型、客户落地与评测闭环）。扎实的后端工程能力（Go/Java/Python、分布式存储、高并发、可观测性）是两条路线的共同硬通货。"
        ],
        example: "如果面试的是垂直业务型 AI 初创，表达时强调“既能写稳底层 Tool/状态机与 Evals，又愿意贴近真实业务场景听懂客户痛点快速迭代交付”；如果面试的是大厂 Infra 组，则强调“把前线交付验证过的共性模式抽象成高可用 Runtime、Sandbox 与评测底座”。"
      },
      knowledgePoints: {
        summary: "OPC 考验「用 AI 建立可重复商业系统的能力」，FDE 解决「Demo 到企业生产落地最后一公里」，Agent 岗位正分化为「平台底座」与「前线交付」双轨。",
        keyPoints: [
          "OPC 的两个常见误解纠正：① 不是“同时开十个 AI 窗口狂生成代码”就是 OPC，真正跑通的 OPC 是把获客、交付、客服、计费做成低人工干预的稳定系统；② 不是所有赛道都适合 OPC，强重资产、强定制大 B 端交付仍需组织协作。",
          "FDE 为什么在 2026 年成为 AI 公司抢手岗：大模型能力跃升后，瓶颈从“模型能不能做到”转向“企业现有 ERP/CRM/数据仓库怎么安全接进来、效果怎么量化验收”，既懂工程又懂业务还能直接和客户对话的 FDE 极度稀缺。",
          "从 FDE 到平台的飞轮（Palantir 经典打法）：FDE 在前线 3 个标杆客户现场解决具体落地问题 -> 识别出 70% 的共性痛点（如权限网关、记忆冲突、审批流）-> 反馈给平台团队沉淀成通用组件 -> 后续交付周期从 3 个月缩到 2 周。",
          "结合个人定位表达：面试官问这种开放概念题，既考察你对 AI 行业前沿的敏感度，更在探测你的职业倾向与团队业务模式是否匹配。"
        ],
        followUps: [
          "追问：如果你加入我们公司，更偏向做 Agent 平台底座还是偏 FDE 深入业务交付？答：先结合反问了解团队当前阶段，再诚实表达自身优势与开放度——例如“我后端工程底座扎实，核心兴趣在把 Agent 做稳做快（Runtime/稳定性/评测），同时前期非常愿意贴近真实业务和客户 Case 跑通闭环，因为脱离真实场景做出的底座容易闭门造车”。",
          "追问：FDE 和传统的驻场外包/实施工程师有什么本质区别？答：传统实施偏按手册部署既定软件，而 FDE 是高密度的产品+架构工程师，需要直接写核心代码、设计 Agent 工作流与 Evals，并推动底层的通用平台演进。"
        ],
        pitfalls: [
          "把 OPC 错听成工业自动化协议 OPC UA，或者完全没听过却硬编胡扯；遇到真不熟悉的新缩略词，礼貌确认全称后再结合原理分析比瞎猜强得多。",
          "把 FDE 贬低为“低技术含量的售后驻场”，忽略了其在 AI 时代攻克生产落地最后一公里与反哺平台架构的核心战略价值。"
        ],
        codeOrDiagram: `【2026 Agent 工程岗位双轨演进】
                     ┌──────────────────────────────────────┐
                     │     共同底座：扎实后端与系统工程     │
                     │  (高并发/存储/安全隔离/可观测/评测)   │
                     └──────────┬───────────────┬───────────┘
                                ▼               ▼
        ┌─────────────────────────────┐   ┌─────────────────────────────┐
        │   路线 A: Agent 平台/Infra  │   │  路线 B: FDE 前线端到端交付 │
        │ • Runtime / Harness / 沙箱  │◄──┤ • 深入业务理解模糊需求      │
        │ • 推理加速 / KV Cache / 路由│共 │ • 脏数据/旧系统/权限合规接入│
        │ • 通用记忆与自动化 Evals    │性 │ • 快速原型、量化验收与上线  │
        └─────────────────────────────┘反 └─────────────────────────────┘
                                       哺`
      }
    },
    {
      id: "xhs-sahr-23",
      topicId: "behavioral",
      subtopic: "自我介绍与面试表达策略",
      question: "如何打磨 90 秒黄金自我介绍？如何避免「表达卡壳、专有名词堆砌」和首面紧张，以及遇到岗位实际考纯后端/技术栈错位时如何临场稳住？",
      difficulty: "basic",
      tracks: ["agent", "backend", "qa", "frontend"],
      postIds: ["xhs-5", "xhs-6", "xhs-15", "xhs-16", "xhs-23", "xhs-24"],
      answer: {
        directAnswer: "高分自我介绍控制在 60~90 秒，采用「背景定位（15s）+ 与岗位最匹配的 1~2 段硬核经历与量化结果（55s）+ 技术栈与求职动机（20s）」三段式；全程用“人话”先讲解决什么业务痛点再提技术方案，切忌堆砌专有名词，首面紧张或遇技术栈错位时用「先复述问题确认口径 + 归结到通用底层原理」快速稳住节奏。",
        steps: [
          "步骤一：90 秒三段式黄金结构——① **身份锚点（15s）**：姓名、学校/年级/专业、可实习时长或求职方向；② **核心亮点（55s）**：只挑 1~2 段与当前岗位最贴合的实习/项目，每段用「做了什么系统 + 攻克的核心难点 + 真实量化产出」三句话讲完，主动给面试官递出你想被深挖的“钩子”；③ **栈与收尾（20s）**：主技术栈（如 Go/Java/Python + MySQL/Redis/Agent 工程）以及为什么看好该团队方向。",
          "步骤二：根治「专业名词堆砌」（小红书 `#6` 面试官明确负反馈）——不要说“我基于 Multi-Agent Harness 结合 Hybrid RAG 和 RRF 与 MCP 实现了全链路智能编排”；改成说人话：“我做了一个帮研发排查报错的助手，把日志和代码库接进去后，因为纯语义搜索总漏掉精确报错码，所以我加了关键词检索和重排，把定位准确率从 X 提到了 Y。”先讲问题和因果，名词自然落地。",
          "步骤三：首面防紧张卡壳（针对 `#23` WXG 凉经）——面试前对着手机录音脱稿练 5 遍自我介绍，把前两句练到肌肉记忆（开场稳了后面就不慌）；遇到卡壳不要沉默尴尬或硬憋，停顿 2 秒深呼吸说“我稍微整理一下思路，分两点回答”，面试官反而会觉得你沉稳有条理。",
          "步骤四：遇到岗位错位/技术栈差异（如 `#21` 投 Agent 实际考纯后端、`#23` Go 栈面 C++ 团队）——不慌张也不贬低自己，主动架桥：“我虽然主语言是 Go/Python，但在内存模型、并发控制、网络 I/O 和数据库存储原理上是相通的；我的 Agent 项目底层同样处理了高并发缓存、状态持久化和故障恢复，语言切换上我有信心快速上手。”"
        ],
        example: "自我介绍“留钩子”技巧：末尾顺带提一句“这段经历里我踩得最深的一个坑是 Redis 和 MySQL 并发扣减超卖（或 Agent 长程任务上下文超限与前缀缓存失效），如果面试官感兴趣我可以详细展开”，80% 的面试官会顺着你的钩子追问，把主场拉回你最熟的领域。"
      },
      knowledgePoints: {
        summary: "自我介绍的目标不是背简历，而是用 90 秒「说人话 + 给钩子」建立专业第一印象，并引导面试官进入你准备最充分的深挖区。",
        keyPoints: [
          "“说人话”三步自检：删掉形容词（“深度赋能、高度解耦”）-> 换成动作与对象（“把黑白名单从在线服务抽到离线缓存”）-> 补上可观测结果（“P99 从 120ms 降到 35ms”）。",
          "表达结构化防卡壳（总-分-总）：回答每个技术题都先给 1 句话核心结论（Direct Answer），再说“具体拆成三点：第一…第二…第三…”，就算说到第二点临时忘了细节，前面已经拿到了 70% 的核心分。",
          "投递 Agent 岗却被考纯后端的现实应对（2026 大厂普遍现象）：大厂绝大多数 Agent 开发岗本质是「后端工程 + AI 能力」，赛前复习必须 60% 押在 MySQL/Redis/OS/计网/手撕算法 + 40% 押在 Agent/RAG/Eval，避免出现 `#21` 准备严重错位。",
          "离职原因/转方向的高情商表达（MiniMax `#15` / 阿里云 `#3`）：绝不吐槽前东家或前导师，统一落在「正向成长诉求」（如希望从偏外围脚本转向核心高并发基础设施 / 希望在真实大规模业务场景中深入 Agent 工程化）。"
        ],
        followUps: [
          "追问：面试官问到一个完全没听过的底层概念怎么回答最体面？答：诚实承认没实战过 + 给出基于相近原理的合理推演 + 表达求知欲，例如“这个框架的具体实现我没深入看过源码，不过按它解决的隔离问题推测，大概率会涉及 Namespace/Cgroups 或轻量虚拟化，不知道您这边实际是怎么选型的？”",
          "追问：如果只有 1 分钟时间做自我介绍怎么压缩？答：直接砍掉无关课程/获奖，保留「学校背景 10s + 最强 1 段经历（问题+解法+结果）40s + 技术栈与意向 10s」。"
        ],
        pitfalls: [
          "小红书 `#6` 真实负反馈：堆砌大量前沿名词（Harness/MCP/RRF/Agentic）却说不清每个名词在自己项目里到底解决了什么具体问题。",
          "自我介绍照着简历从大一竞赛念到研二课程超过 4 分钟，还没讲到核心项目面试官已经失去耐心。"
        ],
        codeOrDiagram: `【90 秒黄金自我介绍模板】
[00-15s 定位] 面试官好，我是 XXX，XX 大学计算机研一/大三，主攻后端与 AI Agent 工程，每周可实习 X 天、持续 X 个月。
[15-70s 亮点] 我最相关的一段经历是在 XX（或 XX 项目）负责 XX 系统。当时核心痛点是 [具体业务/性能问题]，我主导设计了 [1-2 个核心工程方案]，最终把 [核心指标] 从 A 提升到 B。过程中踩过最深的坑是 [留给面试官的钩子]。
[70-90s 收尾] 我平时主力栈是 Go/Java + Python，熟悉 MySQL/Redis 及 Agent 工具编排与评测，非常看好贵团队在 XX 方向的落地，希望能有机会加入贡献力量。`
      }
    },
    {
      id: "xhs-sahr-24",
      topicId: "behavioral",
      subtopic: "高情商反问清单与 HRG 面试",
      question: "2026 大厂与 AI 初创面试「反问环节」问什么最能加分？HRG 追问「未来规划、手头 Offer、团队协作冲突、决策方式与到岗时间」如何高情商应答？",
      difficulty: "basic",
      tracks: ["agent", "backend", "qa", "frontend"],
      postIds: ["xhs-3", "xhs-5", "xhs-6", "xhs-13", "xhs-16", "xhs-17", "xhs-19", "xhs-20", "xhs-21", "xhs-23", "xhs-24"],
      answer: {
        directAnswer: "反问环节是展示工程视野和双向匹配的绝佳窗口，核心是问「具体业务形态、Agent 评测/工程落地难点、AI 编程团队规范与新人成长预期」，绝不要说“没问题”或在一面就问薪资作息；HRG 面则紧扣「稳定意向、复盘自驱、协作共赢与客观坦诚」，每个软素质问题都用具体小事支撑而非空喊口号。",
        steps: [
          "步骤一：技术一面/二面高分反问（每次精选 2 个即可，贴合团队类型）——① 业务与定位类：“团队当前更偏向通用 Agent 平台底座，还是垂直业务场景的端到端交付？新人入职前三个月核心负责哪块？”② 工程与评测类（AI 团队极加分）：“团队目前如何评测 Agent 的线上效果，有没有固定的 Evals 回归集？项目中 MCP、Skills 和传统接口大概怎么分工？”③ 研发效率类：“团队日常开发使用哪些 AI 编程工具，AI 生成的代码怎么走评审和质量门禁进入生产？”",
          "步骤二：察觉一面表现一般时的「补救/收获型反问」（参考 `#6`/`#21`）——礼貌询问：“今天聊下来感觉自己在 XX（如分布式存储/系统设计）上还有提升空间，如果从贵团队实际业务出发，您建议我在哪些真实场景和底层能力上重点补强？”既显谦逊复盘力，也能拿到真实的下一轮备考情报。",
          "步骤三：HRG 高频四连问应答策略（参考阿里云 `#3` / 阿里 `#5` / 美团 `#13`/`#24`）——① **未来规划与大厂意向**：短期 1 年打牢后端与 Agent 工程底座成为独立交付骨干，中期 2~3 年深耕高可用系统架构或 AI Infra；强调认可贵司真实大规模场景带来的成长不可替代；② **团队协作与冲突**：用 STAR 讲一件“意见分歧 -> 用数据/压测实验对齐 -> 共同落地”的真实案例，体现就事论事；③ **性格与决策方式**：说清“大事做多方案对比与风险兜底，小事快速试错拿反馈”；④ **其他 Offer 与到岗时间**：如实同步进展但不盲目吹嘘，明确表达对当前团队的高优先级与稳定的可实习时长（如每周 4~5 天、持续 3~6 个月）。",
          "步骤四：反问禁区避坑——不要问官网就能查到的基础信息；不要一面问技术面试官薪资、加班严不严重、多久转正（留到 HR 面）；不要问完一个问题完全不接话，简短回应并关联自己的兴趣点。"
        ],
        example: "高情商反问示范（面 AI 初创/大厂 Agent 组）：「刚才聊了很多记忆和工具编排，想请教咱们团队在把 Agent 推到生产环境时，目前觉得最卡脖子的工程问题是推理成本延迟、工具调用稳定性，还是线下 Evals 评测对齐？」这个问题瞬间把对话拉到一线工程师同行交流的维度。"
      },
      knowledgePoints: {
        summary: "技术面反问看「工程品味与业务洞察」（业务定位 / Evals 体系 / AI 研发流），HRG 面看「长期稳定性、自驱复盘与协作真诚度」。",
        keyPoints: [
          "2026 年 AI 团队最爱听的 4 个反问角度（汇总自 `#16`/`#17`/`#19`/`#21`/`#23`）：① 业务是通用平台还是垂直 FDE 交付；② 团队 Evals 与回归评测怎么做；③ Skills / MCP / 自研工具的分工边界；④ 团队内部 AI Coding 工具使用与 Code Review 进入生产的规范。",
          "不同轮次的反问侧重点区分：① **一面（一线工程师）**：问具体技术栈、日常研发流程、线上痛点与新人上手任务；② **二/三面（Tech Lead / 架构师）**：问业务未来半年演进方向、技术架构最大挑战、岗位成长天花板；③ **HRG 面**：问团队文化氛围、新人培养/导师制、转正考核标准、流程节点与 Base 安排。",
          "关于手头其他 Offer 的诚实博弈：没有其他 Offer 时不硬编，说“目前处于集中面试阶段，已有几家在推进，但贵团队的业务方向最契合我的规划”；有其他 Offer 时客观说明进度与考虑维度（看重业务核心度与技术成长而非单纯比价）。",
          "实习时长与 Base 回答技巧：大厂实习非常看重稳定性（至少 3 个月、最好 4~6 个月，每周 4~5 天），提前确认好导师放行与课程安排再给出明确承诺。"
        ],
        followUps: [
          "追问：HRG 问“你觉得自己最大的缺点是什么”怎么答不踩雷？答：给一个真实但非岗位致命的成长型短板，且已经有了具体改进闭环——例如“以前做技术方案容易先钻进底层细节忽略先对齐业务边界，现在我养成动代码前先写一页纸 Spec 和核心指标的习惯，效率和返工率改善很明显”。",
          "追问：技术面结束面试官说“今天面得挺好的”，之后怎么进一步验证真实结果？答：保持平常心，可在反问时顺便确认后续面试轮次和大概反馈周期，面后 24 小时内立刻把本场卡壳的问题复盘整理进自己的错题本。"
        ],
        pitfalls: [
          "反问环节直接说“我没什么想问的”，让面试官觉得你对团队业务毫无兴趣或缺乏思考。",
          "HRG 问离职/退组原因或本科队友合作时疯狂吐槽前同事/队友“太菜不干活”，直接触发团队协作红灯。"
        ],
        codeOrDiagram: `【分轮次高情商反问速查卡】
• 一面 (一线研发):
  1. 团队目前 Agent 的 Evals 回归集和线上稳定性监控是怎么做的？
  2. 日常团队用哪些 AI 编程工具，生成代码怎么评审进生产？
  3. 实习生/新人入职前两个月主要承担哪类业务或基础设施任务？
• 二/三面 (负责人/架构师):
  1. 团队当前更偏通用 Agent 平台底座，还是偏垂直业务/FDE 式端到端交付？
  2. 未来半年业务演进中，您认为最大的技术瓶颈在哪个环节？
• HRG 面:
  1. 团队的导师带教机制、转正评估节奏和 Base 分布是怎样的？`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
