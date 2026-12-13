(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "sys-01",
      topicId: "system-design",
      subtopic: "身份认证与安全架构",
      question: "如何设计一套高安全的登录与第三方登录（QQ / 微信）系统？建立连接并校验 Token 后，后续通信如何保证安全（TLS、防重放、CSRF 与中间人）？",
      difficulty: "high",
      tracks: ["backend", "frontend"],
      postIds: ["hl-4"],
      answer: {
        directAnswer: "登录与通信安全必须分层设防：第三方登录走 OAuth 2.0 授权码模式，前端带 state 拿 code，后端持 AppSecret 换 unionid 签双 Token；后续通信传输层靠 TLS 1.3 或 AES-GCM 防窃听篡改，业务层靠 Nonce+Timestamp 或递增 seq 防重放。注意 CSRF Token 只防跨站伪造，防不住中间人攻击。",
        steps: [
          "落地第三方 OAuth 2.0 授权码与自有会话：业务端生成随机 state 跳转微信/QQ 授权，回传 code 后后端先核对 state 防登录 CSRF，再直连开放平台拿 openid/unionid（跨应用打通绑 unionid），绝不让客户端直传 openid；签发短效 AccessToken（5-15 分钟）加存 Redis 可吊销的 RefreshToken，自有口令用 Argon2id/bcrypt 加随机盐存储。",
          "加固建连后的加密与防重放链路：Web 走 HTTPS/TLS 1.3，游戏 TCP 长连接在握手阶段通过 ECDHE 协商对称密钥用 AES-GCM 认证加密；防重放短连接用 `timestamp + nonce` 配合 Redis 窗口去重，长连接校验严格递增包序号 `seq > lastSeq`。",
          "厘清 CSRF 与 MITM 威胁边界：Cookie 会话设 `HttpOnly + Secure + SameSite` 并加 CSRF Token 防跨站请求伪造；而防中间人（MITM）必须靠严格校验 TLS 证书链、HSTS 以及移动端证书锁定（Certificate Pinning），因为一旦链路被劫持，中间人可直接拿到所有 Token 完整仿冒。"
        ],
        example: "在一个多端登录系统改造中，旧版移动端直接把第三方 `openid` 传给后端登录存在顶号风险；我们重构为标准 Auth Code 后端换取 `unionid`，配合 10 分钟 JWT + Redis RefreshToken 版本号，踢人或改密时版本号自增即可秒级失效全端会话。"
      },
      knowledgePoints: {
        summary: "登录安全分层设防：传输层靠 TLS 1.3（证书校验+前向安全）防窃听与篡改；第三方登录采用 OAuth 2.0 授权码模式（Auth Code + state + 后端换 token）；建连后靠会话密钥/短效 AccessToken + 递增序号/Nonce+Timestamp 防重放；明确 CSRF Token 只防跨站伪造不防已突破 TLS 的 MITM。",
        keyPoints: [
          "第三方登录（QQ/微信）后台架构（OAuth 2.0 Authorization Code）：① 业务端生成随机防伪参数 `state` 并跳转至微信/QQ 授权页；② 用户确认后授权服务器重定向回业务前端并携带一次性短期 `code` 和 `state`；③ 业务后端校验 `state` 防登录 CSRF，再由后端带 `AppID + AppSecret + code` 直连微信/QQ 接口换取 `access_token` 与 `openid/unionid`（密钥永不暴露给客户端）；④ 业务系统按 `unionid` 查/建本地账号并签发自有会话 Token（短效 AccessToken + 长效可吊销 RefreshToken）。",
          "密码与凭据存储：口令用 Argon2id / bcrypt 加独立随机盐慢哈希存储，配合登录失败次数限流、风控验证码与异地设备告警。",
          "建连并校验 Token 后的通信安全：① 传输层强制 HTTPS/TLS（或游戏 TCP 长连接在握手期用 ECDHE 协商会话对称密钥 + AES-GCM 认证加密）；② 防重放攻击：请求携带 `timestamp + nonce`（短连接 Redis 记录窗口内 nonce）或单调递增包序号 `seq`（游戏长连接直接校验 `seq > lastSeq`）+ HMAC 签名；③ Cookie 会话场景配置 `HttpOnly + Secure + SameSite=Lax/Strict` 并结合 CSRF Token。",
          "关键面试追问（CSRF Token 能否防中间人 MITM）：不能！CSRF Token 的防线建立在浏览器同源策略（SOP）之上，防止第三方恶意网页借用受害者浏览器 Cookie 发请求；如果链路已经被中间人劫持（如伪造证书或明文传输），中间人能直接窃取 Cookie、Token 和 CSRF Token 并完整模拟客户端。防 MITM 必须靠 TLS 证书链校验、HSTS 与移动端证书锁定（Certificate Pinning）。"
        ],
        followUps: [
          "JWT 无状态 Token 被盗了怎么强制踢下线或吊销：采用“短效 AccessToken（5~15 分钟）+ 存 Redis 的 RefreshToken 黑/白名单”双 Token 机制，或给用户维护 `tokenVersion` 缓存版本号，改密/踢人时版本号 +1。",
          "微信登录里的 `openid` 和 `unionid` 有什么区别：`openid` 在单个应用内唯一，`unionid` 在同一微信开放平台主体下的多个应用/小程序间全局唯一，多端账号打通必须绑定 `unionid`。"
        ],
        pitfalls: [
          "把第三方 OAuth 的 `AppSecret` 放在客户端或让客户端直接传 `openid` 给后端登录（攻击者可直接伪造任意 `openid` 顶号）。",
          "混淆 CSRF 与 MITM 的威胁模型，误答“加了 CSRF Token 就能防中间人模仿客户端”。"
        ],
        codeOrDiagram: `【QQ/微信 OAuth 2.0 授权码模式 + 安全通信架构】
Client(App/Web)         Biz Backend (业务服)          WeChat/QQ Auth Server
     │                          │                              │
     │ 1. 请求登录 -> 获取 state │                              │
     │ 2. 跳转授权页 (state) ─────────────────────────────────>│
     │<───────────────────────── 3. 重定向回传一次性 code+state ─┤
     │ 4. 提交 code + state ───>│                              │
     │                          │ 5. 校验 state，后端带 Secret  │
     │                          │    + code 换 token/unionid ─>│
     │                          │<───── 返回 openid/unionid ───┤
     │<── 6. 签发自有 Token ─────┤ (查/建本地账号，写会话)        │
     │                                                         │
     │ 7. 后续通信: TLS1.3 / AES-GCM + (Timestamp/Seq + Nonce + HMAC) 防重放`
      }
    },
    {
      id: "sys-02",
      topicId: "system-design",
      subtopic: "分布式基础设施",
      question: "多节点游戏服务器中，如何设计不依赖中心发号器、可本地计算且全局唯一的物品 UUID？（Snowflake 雪花算法与时钟回拨应对）",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-4"],
      answer: {
        directAnswer: "我会采用 64 位 Snowflake 雪花算法本地发号：1 位符号 + 41 位毫秒时间戳 + 10 位节点 ID + 12 位自增序列，零网络延迟、趋势递增对 B+ 树友好，单机每毫秒产 4096 个 ID。工程关键靠 Etcd/Redis 租约自动分配 WorkerID 防写重，并按回拨幅度用自旋、切槽或单调时钟防时钟回拨。",
        steps: [
          "选型对比与位段规划：8 字节整型比 128 位 UUID v4 带宽和索引占用减半，且时间高位递增避免 InnoDB 随机插入页分裂；41 位时间戳可用约 69 年，10 位节点 ID 只要区服编码全局唯一，未来游戏合服也能天然零冲突。",
          "确保 WorkerID 防冲突与同毫秒溢出安全：节点启动时向 ZooKeeper/Etcd 临时节点或 Redis 槽位申请并续期 WorkerID，彻底杜绝手工配置撞号；同毫秒 4096 用完时自旋阻塞到下一毫秒，严禁直接归零回绕。",
          "分级兜底时钟回拨与前端精度坑：轻微回拨（≤10ms）自旋追平，中等回拨切换备用 WorkerID 或自增 2-3 位 `clockSeq` 扩展位继续发号，最稳妥做法是启动取基准时间后用单调时钟（`CLOCK_MONOTONIC`）推进彻底免疫 NTP 跳变；返给 JS 前端时必转 String 防超 2^53 丢精度。"
        ],
        example: "在多节点物品服设计中，我们把 10 位节点位拆成 `6 bit 区服 ID + 4 bit 进程号`，再留 `2 bit` 做 `clockSeq` 回拨版本号（序列号 10 bit、单毫秒 1024 个完全够用），启动用 Etcd 抢占租约，既免疫合服撞号又能无感扛住 NTP 毫秒级回拨。"
      },
      knowledgePoints: {
        summary: "采用 Snowflake（雪花算法）64-bit 整型结构：`1位符号 + 41位毫秒时间戳 + 10位节点ID + 12位毫秒内自增序列`，本地内存原子递增零网络 RTT，单节点单毫秒可产 4096 个有序唯一 ID，工程重点在于节点 ID 分配与时钟回拨防护。",
        keyPoints: [
          "64-bit 经典位划分（可按游戏业务微调）：1 bit 固定 0（保证正数）+ 41 bit 相对纪元毫秒时间戳（可用 2^41 ms ≈ 69 年）+ 10 bit 节点标识（如 5 bit 区服/机房 + 5 bit 进程 ID，支持 1024 节点）+ 12 bit 毫秒内序列号（每毫秒每节点最多 4096 个，即单机 409.6 万/秒）。",
          "为什么比 UUID v4（128 位随机字符串）更适合做数据库主键与游戏物品 ID：① 仅 8 字节整型，网络带宽与内存省一半以上；② 趋势递增，插入 InnoDB B+ 树聚集索引时顺序追加，避免随机写入引发严重页分裂；③ 本地计算无中心单点瓶颈与网络延迟。",
          "节点 ID（WorkerID）防冲突分配：启动时通过 ZooKeeper/Etcd 临时顺序节点、Redis 自增槽位或数据库租约表注册并续期，避免人工配置写重导致跨节点撞号。",
          "时钟回拨处理策略：① 轻微回拨（如 ≤5~10ms）：自旋等待时钟追平 `lastTimestamp`；② 中等回拨：从预留的“备用 WorkerID”或 2~3 bit 的 `clockSeq`（时钟回拨版本号）自增切槽继续发号；③ 严重回拨：拒绝发号并触发告警，或使用进程启动基准时间 + 单调时钟（`System.nanoTime()` / `CLOCK_MONOTONIC`）推进时间，彻底免疫 NTP 跳变。"
        ],
        followUps: [
          "前端 JS 解析 64 位雪花 ID 为什么会丢精度：JS `Number` 为 IEEE 754 双精度浮点，安全整数上限仅 2^53 - 1（16 位十进制），而 64 位整数可达 19 位；接口返回给前端时必须序列化为 String，或将雪花算法压缩到 53 位。",
          "游戏合服（两个大区合并）时怎么防止物品 ID 冲突：只要位划分里的 `ZoneID/ServerID` 在全局唯一且合服后不复用旧区服编号，两服历史生成的物品 UUID 天然全局无冲突。"
        ],
        pitfalls: [
          "只背“时间戳 + 机器 ID + 序列号”，被追问“服务器 NTP 校时导致时间倒退 200ms 怎么办”和“1024 个节点怎么不靠手工配重复”时卡壳。",
          "忽略单毫秒内 4096 用完的处理（需阻塞自旋等待到下一毫秒 `waitNextMillis`，不可直接回绕归零否则同毫秒重复）。"
        ],
        codeOrDiagram: `64-bit Snowflake 结构（8 字节 Long，趋势递增）:
┌───┬─────────────────────────────────────────┬────────────┬────────────┐
│ 0 │         41-bit 毫秒时间戳差值            │ 10-bit 节点 │ 12-bit 序列│
│1b │        (可用 ~69 年，趋势递增)           │ (1024节点) │ (4096/ms)  │
└───┴─────────────────────────────────────────┴────────────┴────────────┘

本地发号伪逻辑：
now = monotonicNowMs()
if now < lastTs -> handleClockBackward() // 小回拨等待 / clockSeq+1
if now == lastTs:
    seq = (seq + 1) & 0xFFF
    if seq == 0 -> now = waitNextMillis(lastTs)
else:
    seq = 0
id = ((now - EPOCH) << 22) | (workerId << 12) | seq`
      }
    },
    {
      id: "sys-03",
      topicId: "system-design",
      subtopic: "调度与负载均衡",
      question: "有 A、B、C 三个任务（或节点），如何按 5:3:2 的固定权重进行公平调度，且保证严格比例、避免饥饿和突发聚集？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-9"],
      answer: {
        directAnswer: "首选 Nginx 同款平滑加权轮询（SWRR）：每轮给所有节点累加静态权重，选当前分值最大者执行并减去总权重 10，每 10 轮精确归零，既严格满足 5:3:2、绝不饥饿，又把 A 均匀打散避免连续扎堆。若节点多或单次耗时不同，再升级为 O(log N) 步长调度或 CFS 虚拟时间模型。",
        steps: [
          "排除朴素轮询与纯随机方案：朴素 `AAAAABBBCC` 会让单节点突发过载、低权任务 C 尾部延迟极高；纯随机按概率抽样在短窗口内波动大，无法确定性防饥饿。",
          "拆解平滑加权轮询（SWRR）执行逻辑：设权重 `{A:5, B:3, C:2}`、总权重 `S=10`、动态分值 `cw={0,0,0}`；每次调度先全员 `cw[i]+=W[i]`，选最大者执行并让其 `cw[k]-=10`，10 轮输出 `A, B, C, A, A, B, A, C, B, A` 并完美回到全 0。",
          "按规模和耗时维度扩展算法：若任务数上千，SWRR 每轮 O(N) 扫描偏慢，改用最小堆步长调度（`stride = BIG/weight`，每次选 `pass` 最小者）降到 O(log N)；若各任务单次耗时不同要按 CPU 时间 5:3:2，改用 CFS 按 `delta/weight` 累加 `vruntime`，动态加新任务时切记将其初始化为当前 `min_vruntime` 而非 0，防止饿死旧任务。"
        ],
        example: "在自研网关上游分流（3 台机器配比 5:3:2）时，用 20 行代码实现 SWRR 替换原来的随机加权后，高峰期 C 节点最大等待间隔从偶发 20+ 请求降为稳定不超过 4 次，主节点 A 的瞬时 CPU 毛刺也明显抹平。"
      },
      knowledgePoints: {
        summary: "首选 Nginx 同款“平滑加权轮询（Smooth Weighted Round-Robin）”或操作系统“步长调度（Stride Scheduling）/ CFS 虚拟时间”：每轮按权重累加当前分值并选中最大者减去总权重，既严格满足 5:3:2 比例、绝不饥饿，又把 A 均匀打散避免连续 5 次扎堆。",
        keyPoints: [
          "为什么不能用朴素加权轮询（AAAAABBBCC）：虽然长期比例是 5:3:2，但会出现 A 连续霸占 5 个周期导致 C 等待过久（尾部延迟高、突发流量集中打爆单节点）；也不能用纯随机按概率抽（短周期内统计波动大，极端情况下低权重任务会短暂饥饿）。",
          "平滑加权轮询（SWRR，Nginx upstream 算法）：设静态权重 W = {A:5, B:3, C:2}，总权重 S = 10，维护动态分值 cw = {0, 0, 0}。每次调度：① 所有节点 cw[i] += W[i]；② 选出 cw 最大的节点 k 执行；③ 将被选节点 cw[k] -= S。每 10 次恰好回到 cw={0,0,0}，输出序列为 `A, B, A, C, A, B, A, A, B, C`（均匀打散且严格 5:3:2！）。",
          "步长调度（Stride Scheduling，OS 确定性比例调度）：给每个任务设定步长 stride = BIG_CONST / weight（如取 30，则步长 A=6, B=10, C=15），维护已走行程 pass（初始 0）。每次从最小堆选 pass 最小者执行，并将其 pass += stride。任务数多时复杂度 O(log N) 优于 SWRR 的 O(N)。",
          "Linux CFS（完全公平调度器）类比：维护红黑树按 `vruntime`（虚拟运行时间 = 实际运行时间 × 基准权重 / 任务权重）排序，每次选 `vruntime` 最小的任务，天然避免饥饿且支持动态加入/退出任务。"
        ],
        followUps: [
          "如果运行中途动态新增一个权重为 4 的任务 D 怎么办：SWRR 动态更新总权重 S += 4 并将新任务 cw 置 0；Stride/CFS 必须把新任务的 pass/vruntime 初始化为当前全局最小值 `min_vruntime`（不能置 0，否则新任务会独占 CPU 直到追上历史累计值，造成旧任务饥饿！）。",
          "如果三个任务执行耗时不同（A 耗时 100ms、C 耗时 10ms），要按“CPU 时间 5:3:2”而不是“调用次数 5:3:2”怎么改：改为 CFS 虚拟时间模型，每次调度后按实际消耗时间 `delta / weight` 累加 vruntime，而不是固定加步长。"
        ],
        pitfalls: [
          "给出纯随机 `Math.random() < 0.5 / 0.8 / 1.0` 方案，面试官追问“如何确定性防饥饿、避免连续 10 次都没抽到 C”时答不上来。",
          "动态加任务时把新任务的 pass/vruntime 设成 0，导致老任务被严重饿死。"
        ],
        codeOrDiagram: `【平滑加权轮询 SWRR 推演：W = {A:5, B:3, C:2}, total = 10】
轮次 | 加权后 cw (A, B, C) | 选中 | 扣减 total=10 后 cw
-----+---------------------+------+---------------------
  1  |  ( 5,  3,  2)       |  A   |  (-5,  3,  2)
  2  |  ( 0,  6,  4)       |  B   |  ( 0, -4,  4)
  3  |  ( 5, -1,  6)       |  C   |  ( 5, -1, -4)
  4  |  (10,  2, -2)       |  A   |  ( 0,  2, -2)
  5  |  ( 5,  5,  0)       |  A   |  (-5,  5,  0)
  6  |  ( 0,  8,  2)       |  B   |  ( 0, -2,  2)
  7  |  ( 5,  1,  4)       |  A   |  (-5,  1,  4)
  8  |  ( 0,  4,  6)       |  C   |  ( 0,  4, -4)
  9  |  ( 5,  7, -2)       |  B   |  ( 5, -3, -2)
 10  |  (10,  0,  0)       |  A   |  ( 0,  0,  0)  <-- 完美归零循环！
结果序列：A, B, C, A, A, B, A, C, B, A  (严格 5:3:2，均匀打散无饥饿)`
      }
    },
    {
      id: "sys-04",
      topicId: "system-design",
      subtopic: "高并发业务架构",
      question: "轻论坛（或游戏）排行榜如何设计？当两个用户分数完全相同时，如何按“先达到该分数的时间排在前面”排序？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-2"],
      answer: {
        directAnswer: "排行榜首选 Redis ZSet，支持 O(log N) 更新与 Top-K/排名查询。同分按“先达者靠前”的核心是把分数与反转时间戳编码进 64 位 double score（如高 21 位分数 + 低 32 位反转时间），严控总宽不超 53 位防浮点丢精度，并用 Lua 脚本原子完成拆旧分、累加和重算写回。",
        steps: [
          "设计无损精度的组合 Score 编码：因为 IEEE 754 double 安全整数上限只有 53 bit（约 9×10^15），绝不能把 13 位毫秒时间戳直接拼在小数位；推荐按位拼装如 `(realScore << 32) | (EPOCH_END - nowSec)`，先达到的 `nowSec` 更小则反转值更大，降序 `ZREVRANGE` 天然排在前面。",
          "用 Lua 脚本保证并发更新原子性：组合 score 嵌入了时间戳后不能直接 `ZINCRBY`，也不能在应用层分步 `ZSCORE` 再 `ZADD` 造成并发丢分，必须在 Redis 端用一段 Lua 脚本原子拆解旧分、加增量、拼新时间戳写回。",
          "应对超大分数、持久化和热点读取：若分数加毫秒时间超 53 bit，可把时间戳改成距活动开始的相对秒数省位宽，或 ZSet 粗排后对同分段回查 Hash 二级排序；底账异步落 MySQL 流水表灾备重建，Top-100 热点加 1-3 秒本地缓存抗读洪峰。"
        ],
        example: "假设活动期 7 天（约 6×10^5 秒仅占 20 bit），高 33 bit 可支持到 85 亿分数完全不超 53 bit 上限。用户 A 在 10:00 拿到 100 分、用户 B 在 10:05 拿到 100 分，A 的反转时间差更大，Lua 原子写入后 `ZREVRANGE` 直接把 A 排在第 1、B 排在第 2。"
      },
      knowledgePoints: {
        summary: "采用 Redis ZSet（底层跳表 + 哈希表）实现 O(log N) 更新与排名查询；同分按时间排序的核心是把“分数 + 反转时间戳”编码进 ZSet 的 64 位双精度浮点 `score`（高精度需防超过 53 位尾数丢失精度）。",
        keyPoints: [
          "Redis ZSet 天然契合：`ZADD / ZINCRBY` 更新分数 O(log N)，`ZREVRANGE` 拉 Top-K，`ZREVRANK` 查个人名次，`ZSCORE` 查个人分数，避免 MySQL 高频 `ORDER BY` 全表排序。",
          "同分按“先达者靠前”的 score 编码方案（两种主流写法）：① 小数位拼接法：`finalScore = realScore + (MAX_TS - reachTs) / 10^10`（如 MAX_TS 取 2^32 或固定未来秒级时间戳，先达到的 reachTs 更小，小数部分更大，降序排列时排前面）；② 整数位拼接法（严控 53 bit 内）：例如高 21 bit 存分数（最大 ~200 万）+ 低 32 bit 存 `(MAX_TS - reachTs)` 秒级时间戳差值，总位宽 ≤ 53 bit 保证 IEEE 754 double 零精度损失。",
          "为什么不能无脑用 `ZINCRBY` 直接加分数：组合 score 中低位嵌了时间戳，直接 `ZINCRBY` 会破坏低位时间；正确做法是用 Lua 脚本原子执行 `取出原 score → 解析真实分数并累加 → 用当前时间重新合成新 score → ZADD 写回`。",
          "工程持久化与一致性：排行榜变更异步落 MySQL 流水表做底账与灾备重建；Redis 侧开启 RDB/AOF，热点榜单前 100 名可加本地短缓存（如 1~3 秒）抗极端突发读流量。"
        ],
        followUps: [
          "如果分数范围很大（如 10^9）且时间要精确到毫秒（13 位），加起来超过 53 位 double 精度放不下怎么办：① 同分不多时先用 ZSet 按纯分数取 Top-(K+buffer)，同分段再回查 Hash 里的到达时间戳在应用层二级排序；② 把 `reachTs` 改成“距活动开始时间的相对秒数/百毫秒数”（如 7 天活动仅 6×10^5 秒 ≈ 20 bit），大幅节省位宽；③ 若同分按字典序，可利用 ZSet 同分按 member 字典序排列特性。",
          "如果有千万级用户且要支持“查看我前后 5 名”及“全服百分比排名”：单 ZSet 千万 member 内存约 1GB 仍可扛，但写入热点高；更大规模可用“分段桶统计（按分数段统计人数求近似排名）+ 仅 Top-10000 进精准 ZSet”分层架构。"
        ],
        pitfalls: [
          "把 13 位毫秒时间戳直接拼在分数后面当小数（如 `100000 + 0.9999999999999`），超出 IEEE 754 double 15~17 位有效十进制数字，低位时间被静默舍入，导致同分排序失效！",
          "用非原子“先 ZSCORE 再算再 ZADD”造成并发加分丢失，必须用 Redis Lua 脚本保证原子性。"
        ],
        codeOrDiagram: `【IEEE 754 double 安全整数上限 = 53 bit (~9×10^15)】
方案：高 21 bit 存业务分数 + 低 32 bit 存反转相对时间戳 (总计 53 bit 零丢精度)
┌───────────────────────────┬──────────────────────────────────────────┐
│   score (21 bit, <=209万)  │  (EPOCH_END - nowSec) (32 bit, 越大越早) │
└───────────────────────────┴──────────────────────────────────────────┘

示例（降序 ZREVRANGE，先达到 100 分者排前）：
- UserA 10:00 达 100 分 -> (100 << 32) | (END - 10:00)  <-- 值更大，排第 1
- UserB 10:05 达 100 分 -> (100 << 32) | (END - 10:05)  <-- 值更小，排第 2

更新原子性：Client -> Redis Lua (ZSCORE 拆旧分 + delta -> 重算新时间戳 -> ZADD)`
      }
    },
    {
      id: "sys-05",
      topicId: "system-design",
      subtopic: "权限与数据合规",
      question: "设计一个用户隐私设置功能（控制资料、动态、在线状态等可见性）：当用户从未主动配置过时，如何决定默认公开还是默认私密？",
      difficulty: "basic",
      tracks: ["backend", "frontend", "qa"],
      postIds: ["hl-18"],
      answer: {
        directAnswer: "未配置用户不能一刀切全公开或全私密，应按隐私默认原则结合敏感度分级：手机号、位置、订单和未成年人账号必须默认私密，头像昵称等弱隐私项视产品定位设默认。存储用“默认策略模板 + 用户稀疏覆盖表”免注册写冗余行，且所有读取入口在后端统一做字段裁剪。",
        steps: [
          "按敏感度、产品形态与合规要求定默认矩阵：强隐私/PII 类（手机号、真实姓名、消费、定位）以及 GDPR/未成年人账号强制默认仅自己可见；弱隐私项按产品冷启动诉求（内容社区偏公开、熟人 IM 偏好友）设默认值并在注册引导页显式告知。",
          "用稀疏覆盖表替代注册全量写默认行：配置中心按字段、地区和年龄段下发默认模板，DB 仅存用户主动改过的稀疏差异（或 bitmask/JSONB），查询时执行 `userOverride ?? defaultPolicy(ctx)`，后续新增隐私开关无需给亿级老用户刷表。",
          "守住后端统一裁剪与旁路防泄露红线：所有隐私判定都在服务端决策引擎完成并直接剔除敏感字段，严禁把全量数据吐给前端靠 UI 隐藏；同时把主页、搜索 ES、推荐流、评论列表和导出接口全部接入同一套策略，配置变更立即失效缓存。"
        ],
        example: "例如上线“禁止通过手机号搜索我”和“动态可见范围”两个新开关：前者属高敏默认关闭且变更强一致立刻清缓存；后者在社区产品默认公开，但未成年人或欧盟区用户由策略引擎按 `ageGroup/region` 自动兜底收紧为仅好友可见，无需任何历史表回填。"
      },
      knowledgePoints: {
        summary: "遵循“隐私默认原则（Privacy by Default）与最小权限原则”叠加“数据敏感度分级”：高敏/个人身份数据（手机号、定位、消费记录）默认严格私密，基础社交互动项（昵称、头像、公开帖子）按产品形态设定合理默认值，且服务端不落冗余默认行、查询时动态兜底。",
        keyPoints: [
          "默认策略的分级决策矩阵（核心得分点）：① 强隐私/法规红线类（真实姓名、手机号、位置、订单、好友列表、未成年人账号）：必须“默认私密 / 仅自己可见”（符合《个人信息保护法》PIPL 与 GDPR 最小必要原则）；② 弱隐私/核心社交体验类（头像、昵称、发帖评论、关注列表）：视产品定位决定（内容社区偏公开以促活，熟人 IM 偏仅好友可见），并在首次引导/注册时显式告知可一键修改。",
          "数据模型设计（位图 / 稀疏配置表）：不要在用户注册时为每个字段插 20 行默认记录；采用“默认策略配置中心（按场景/地区/年龄段下发默认模板）+ 用户覆盖表（仅存用户主动改过的项，或用 bitmask / JSONB 存稀疏差异）”，读取时 `effective = userOverride ?? policyDefault(region, ageGroup)`。",
          "鉴权执行边界：所有隐私校验必须在后端数据聚合/网关层统一拦截并做字段级脱敏（Field-level Filtering），绝不能把全量 JSON 返回前端仅靠 UI 隐藏；同时覆盖搜索索引（ES）、推荐流、消息推送、个人主页、导出接口等全部读取入口防旁路泄露。",
          "缓存与一致性：隐私配置变更后立即失效用户配置缓存，对高敏开关（如“关闭手机号搜索”）要求强一致即时生效。"
        ],
        followUps: [
          "如果业务新增了一个隐私开关（如“允许陌生人看我的点赞”），如何平滑上线给老用户：由于采用稀疏覆盖 + 默认模板架构，只需在配置中心新增字段及默认值，无需对亿级用户表执行大面积 DDL 回填，且支持按灰度逐步放量。",
          "针对未成年人或欧盟地区（GDPR）用户有什么特殊处理：默认策略引擎将 `region` 与 `ageGroup` 作为输入维度，未成年人强制收紧为最高私密级别并关闭个性化推荐与陌生人私信。"
        ],
        pitfalls: [
          "一刀切回答“全部默认公开（为了增长）”或“全部默认私密（忽略社区冷启动）”，没有区分数据敏感等级、产品属性与法规合规要求。",
          "只考虑个人主页接口拦截，漏掉站内搜索、Feed 推荐缓存、评论列表等旁路渠道导致隐私越权泄露。"
        ],
        codeOrDiagram: `请求查看 TargetUser 资料
          │
          ▼
  ┌───────────────────┐
  │ 隐私决策引擎 (PDP)  │<── 1. 关系判定 (本人 / 好友 / 关注 / 陌生人 / 拉黑)
  │                   │<── 2. 用户覆盖配置 (Redis/DB 稀疏表)
  │                   │<── 3. 默认策略模板 (按 字段敏感级 + 地区 + 未成年人)
  └─────────┬─────────┘
            │  effective = userOverride[field] ?? defaultPolicy(field, ctx)
            ▼
  后端字段裁剪/脱敏 (主页 / 搜索ES / 推荐流 统一接入，杜绝前端隐藏)`
      }
    },
    {
      id: "sys-06",
      topicId: "system-design",
      subtopic: "云原生与安全风控",
      question: "Serverless / FaaS 在什么场景下才能真正发挥独有优势？边缘节点回源慢如何优化？网页嵌入评论组件后，如何对抗能渲染 CSR 页面的爬虫？",
      difficulty: "high",
      tracks: ["backend", "frontend"],
      postIds: ["hl-8"],
      answer: {
        directAnswer: "Serverless 的真正优势在强潮汐突发、闲时归零和事件驱动短任务，靠按毫秒计费省闲置成本，而非替代平稳高负载核心服。边缘回源慢靠多级 SWR 缓存、边缘 KV 只读副本和 HTTP/3 连接复用优化；防 Headless/CSR 爬虫需组合动态子集字体混淆、分片签名/PoW 与浏览器指纹风控。",
        steps: [
          "辨析 Serverless 优势与硬伤边界：最适合秒杀活动、定时报表、图片转码 Webhook 和 Edge Functions；对于持续平稳高 QPS 或低延迟长连接核心链路，冷启动延迟和高单价反而不如常驻容器/ECS，冷启动可通过轻量运行时（V8 Isolate/Go）加预留并发缓解。",
          "三层打通边缘节点回源慢瓶颈：读请求优先在边缘命中 CDN 缓存并开启 `stale-while-revalidate` 后台刷新；进一步将热点读数据下沉到边缘 KV 或全球只读副本实现读本地、写回源；必须回源时启用 HTTP/3、长连接池复用和 Request Coalescing 合并并发回源。",
          "构建纵深防线对抗 Playwright/Puppeteer 爬虫：单靠 CSR 异步渲染防不住无头浏览器，需要在内容层用动态随机映射 WOFF2 字体做文本混淆（仅对可疑会话开启以兼顾 SEO 与无障碍），接口层做滚动分片加载加短效签名或轻量 PoW，风控层识别 WebDriver、Canvas/WebGL、TLS JA3 指纹与异常翻页速率并返蜜罐或人机校验。"
        ],
        example: "给静态文档站做 Cloudflare Workers 嵌入式评论组件时：读评论靠 Edge Cache + SWR 多数 20ms 内返回不回源，写评论经复用长连接落中心库并主动刷缓存；针对高频抓评论的 Playwright 爬虫，命中 JA3 与无滚动翻页风控后动态下发随机映射字体，大幅抬高采集和 OCR 成本。"
      },
      knowledgePoints: {
        summary: "Serverless 真正优势在“突发波峰、潮汐闲置、事件驱动的短时无状态计算”（按毫秒计费 + 秒级弹性）；边缘回源慢靠多级缓存、边缘 KV/读写分离与长连接复用优化；对抗 Headless/CSR 爬虫需组合“动态字体混淆 + 请求签名/PoW + 浏览器指纹与行为限流 + 接口按需分片”。",
        keyPoints: [
          "Serverless / FaaS 独有优势场景（反衬：平稳高 QPS 长连接/低延迟核心链路反而不适合，因有冷启动与单价高问题）：① 潮汐/突发极强流量（秒杀活动页、定时报表、夜间 0 流量省下 100% 闲置成本）；② 事件驱动型异步任务（对象存储图片裁剪、音视频转码、Webhook、CI 钩子）；③ 全球分布轻量边缘计算（Cloudflare Workers / Edge Functions 做鉴权、A/B 路由、SSR 拼装）。",
          "边缘节点回源中心服务器慢的优化手段：① 边缘静态与动态缓存（Cache-Control + `stale-while-revalidate` 后台异步刷新，读请求就近命中不回源）；② 数据下沉边缘（边缘 KV / 全球只读副本 Read Replica，如 Turso/DynamoDB Global Tables，读本地、写合并回源）；③ 回源链路优化（HTTP/3 QUIC、回源连接池复用、Smart Routing 智能选路、请求合并 Request Coalescing 防缓存击穿同时回源）。",
          "网页嵌入评论防 CSR 渲染爬虫（Puppeteer/Playwright 可执行 JS 拿到 DOM，纯靠客户端渲染防不住）：① 内容层混淆：动态子集字体映射（类似大众点评/猫眼，每次下发随机码点映射的 WOFF2 字体，源码里是乱码、视觉上正常，可进一步做 SVG/Canvas 渲染增加 OCR 成本）；② 传输与接口层：分段懒加载（滚动才拉取，不一次吐全量）+ 短时效动态签名/加密载荷 + 轻量工作量证明（PoW）；③ 风控检测层：识别 Headless 特征（WebDriver 标记、Canvas/WebGL 指纹、TLS JA3 指纹、无鼠标轨迹高频翻页），命中后返回蜜罐/假数据或弹人机校验。"
        ],
        followUps: [
          "Serverless 冷启动怎么缓解：选用轻量运行时（V8 Isolate / Go / Rust 优于 JVM）、精简依赖包体积、配置最小预留并发（Provisioned Concurrency）和定时预热。",
          "动态字体混淆对无障碍（屏幕阅读器）和 SEO 有负面影响，工程上如何权衡：仅对需要版权保护的敏感片段（评论正文/价格）或仅对命中风控评分的可疑会话动态开启字体混淆，正常搜索爬虫（验证反向 DNS 的 Googlebot/Baiduspider）与低风险用户直出正常文本。"
        ],
        pitfalls: [
          "盲目吹捧 Serverless“全面取代传统服务器”，没指出冷启动延迟、状态难保持、持续高负载下成本反而高于常驻容器/ECS 的硬伤。",
          "防爬只答“用 CSR 异步加载”或“校验 User-Agent / Referer”，在 Playwright/Headless Chrome 面前几乎零防御力。"
        ],
        codeOrDiagram: `【边缘 Serverless 回源优化 + 纵深反爬架构】
User / Crawler
      │
      ▼
┌──────────────────────────────────────────────────────────┐
│ Edge PoP (边缘节点 / FaaS)                                │
│  1. 风控识别: TLS JA3 + 频率 + 浏览器指纹 + PoW/动态签名    │
│  2. 读加速: 边缘缓存 (SWR) + 边缘只读 KV 副本 (多数不回源)  │
│  3. 反爬混淆: 高风险流量触发动态随机字体映射 / 分片懒加载    │
└──────────────────────────┬───────────────────────────────┘
                           │ 仅写操作 / Cache Miss (长连接复用 + 请求合并)
                           ▼
                   中心源站 DB / API`
      }
    },
    {
      id: "sys-07",
      topicId: "system-design",
      subtopic: "空间索引与路径规划",
      question: "地图最优路径计算系统如何设计？底层路网用什么数据结构存储，最短路径算法如何从 Dijkstra / A* 演进到工业级毫秒导航？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-27"],
      answer: {
        directAnswer: "全国路网是极度稀疏的带权有向图，底层用连续内存 CSR 邻接表或边图表达禁左转与动态通行耗时，起终点靠 R-Tree/S2 空间索引吸附到路段。算路从 Dijkstra、双向 A* 演进到离线分层预处理的 CH 收缩层次或 MLD/CRP 多层分区，兼顾全国毫秒级响应和每分钟实时拥堵调权。",
        steps: [
          "抽象带权有向稀疏图与空间吸附：每个路口仅连 2-6 条边，CSR 数组能最大化 CPU Cache 命中；边权不是固定距离而是动态通行耗时，禁左转、限行通过“边图（Edge-based Graph）”自然表达；用户 GPS 坐标先经 R-Tree/GeoHash/S2 投影吸附到最近有向路段。",
          "演进算路算法至工业级毫秒响应：普通 Dijkstra 全向扩散跨省需数秒；双向 A* 配合球面距离/最高限速启发函数砍掉大半搜索空间；全国千万节点毫秒导航必须依赖分层预处理——CH 离线预建快捷边在线双向跳搜，进一步升级为 MLD/CRP 将静态拓扑分区与动态权重解耦，拥堵变化时只需秒级重算受影响分区边界。",
          "支撑多策略推荐与备选路线：不同策略（最快、少收费、躲拥堵）映射不同权重函数；同一策略产出多条差异化备选路线可用“惩罚法（调高已选主干道权重再算）”或双向搜索汇合点 Plateau 筛选。"
        ],
        example: "高德/百度导航跨省算路时，系统每周离线跑一次全国拓扑多层分区，每分钟把实时 GPS 轨迹聚合出的路段车速刷进受影响单元格的边界权重里，在线请求走高层捷径通道 20ms 内就能吐出“推荐、高速优先、少收费”三条差异化路线。"
      },
      knowledgePoints: {
        summary: "地图路网抽象为“带权有向稀疏图”，用紧凑邻接表（CSR 压缩稀疏行）存储路口与路段权重；单次算路从 Dijkstra → 双向 A* 演进，面对全国千万级路口毫秒级响应则需离线预处理分层索引（CH 收缩层次结构 / MLD 多层 Dijkstra）叠加实时路况动态调权。",
        keyPoints: [
          "底层图数据结构建模：路口为顶点（存经纬度、转弯限制），单向道路为有向边（权重不是固定距离，而是多目标综合代价：`通行时间 = 长度 / 实时车速 + 红绿灯惩罚 + 收费/高速偏好权重`）。由于每个路口通常仅连 2~6 条边（极度稀疏），绝不能用 O(V²) 邻接矩阵，工程上用邻接表或连续内存的 CSR（Compressed Sparse Row）数组以最大化 CPU Cache 命中。",
          "定位起终点（路网吸附 Map Matching）：用户坐标需通过空间索引（R-Tree / GeoHash / S2 / H3）快速找到最近的可行驶路段，将坐标投影到有向边上。",
          "算路算法演进：① Dijkstra（优先队列 O((V+E) log V)）：全向扩展，跨省算路耗时数秒不可接受；② 双向 A*（Bidirectional A*）：起终点同时相向搜索，启发函数用球面大圆距离 / 最高限速（可采纳），搜索空间缩小约一半以上；③ 工业级毫秒方案：CH（Contraction Hierarchies 收缩层次，离线按节点重要性预建快捷边 Shortcut，在线双向沿高层图搜索仅毫秒级）或 MLD / CRP（多层分区，将路网划成多层单元格，实时路况变化时只需秒级重算受影响单元格的边界权重，比 CH 更适合高频实时拥堵更新！）。",
          "约束建模细节：禁止左转、立交桥分层、限行规则不能只靠点对点有向边表示，工程上常采用“边图（Edge-based Graph）”——以路段为节点、以合法转向为边，天然支持转弯耗时与禁行约束。"
        ],
        followUps: [
          "高德/百度地图怎么同时返回“推荐、最快、少收费、躲避拥堵”多条备选路线：不同策略对应不同边权重函数；同一策略找多条差异化备选路用“惩罚法（把已选主干道权重临时调高再算）”或 Plateau（双向搜索汇合点筛选）。",
          "实时交通拥堵每分钟都在变，预计算好的 CH 快捷边失效了怎么办：这正是工程界从静态 CH 升级到 CRP（Customizable Route Planning）/ MLD 的原因——将预处理拆为“拓扑分区（慢变，按周算）”和“权重定制（快变，秒级更新实时路况）”。"
        ],
        pitfalls: [
          "用无向图建模路网（忽略单行道、高速上下匝道和双向不同拥堵）或只拿“物理距离最短”当最优路径。",
          "只讲教科书 Dijkstra，没提到全国路网千万节点下必须靠空间索引吸附 + 分层预处理（CH/MLD）才能达到毫秒级。"
        ],
        codeOrDiagram: `【工业级地图导航算路流水线】
经纬度 (起/终点)
      │
      ▼  [1. 空间索引 (R-Tree / S2) 路网吸附 -> 映射到有向路段]
┌──────────────────────────────────────────────────────────┐
│ 离线拓扑层: 全国千万路口 CSR 邻接表 + MLD 多层分区/快捷边   │
│ 实时路况层: GPS 轨迹聚合 -> 每分钟刷新路段通行时间权重      │
└──────────────────────────┬───────────────────────────────┘
                           ▼
      [2. 在线算路: 双向 A* / CH / MLD 高速通道跃迁 (毫秒级)]
                           │
                           ▼
      [3. 路径展开 + 转向/限行校验 + 多策略候选路线去重输出]`
      }
    },
    {
      id: "sys-08",
      topicId: "system-design",
      subtopic: "身份认证与安全架构",
      question: "Passkey / WebAuthn 无密码登录的工作原理是什么？它与“浏览器记住密码”有何本质区别？后端核心职责与跨端兼容性难点有哪些？",
      difficulty: "medium",
      tracks: ["backend", "frontend", "qa"],
      postIds: ["hl-9", "hl-25", "hl-30"],
      answer: {
        directAnswer: "Passkey 基于 WebAuthn 非对称加密，私钥永留本地安全芯片且由浏览器绑定真实域名签名，彻底防拖库、撞库和钓鱼，与传明文口令的“记住密码”有本质区别。后端核心负责签发并核销一次性 Challenge、验签、校验 origin/rpId 与 signCount，难点在跨生态同步和老 WebView 降级兜底。",
        steps: [
          "讲透注册与登录的挑战-应答流程：注册时后端下发随机 `challenge + rpId`，浏览器调 `credentials.create()` 唤醒 FaceID/Windows Hello 生成密钥对并回传公钥入库；登录时后端发新 `challenge`，前端调 `credentials.get()` 本地签名，后端用公钥验签放行。",
          "明确后端不可遗漏的安全校验职责：生成高熵随机 `challenge` 存短效 Redis 并在验证后立即核销防重放；严格校验 `origin`、`rpIdHash` 和 UP/UV 标志位防跨站伪造；监控单调递增 `signCount`，一旦回退即告警疑似密钥被克隆。",
          "应对跨端兼容、账号恢复与自动化测试：跨 Apple/Google/Windows 生态依赖蓝牙近场扫码（caBLE/Hybrid Transport）；微信等内嵌 WebView 不支持 WebAuthn 必须保留短信/邮箱降级登录和全设备丢失的多因素恢复流；自动化测试可通过 CDP 的 `WebAuthn.addVirtualAuthenticator` 稳定模拟虚拟认证器。"
        ],
        example: "在接入 Passkey 登录时，有同事只验了公钥签名却忘了核销 Redis 里的 `challenge`，导致抓包可以无限重放登录；我们补上 `GETDEL` 一次性消费、`origin` 严格白名单和微信内置浏览器自动降级回短信验证码，同时用 Playwright 挂 CDP 虚拟认证器把注册/登录/取消全流程接入了 CI。"
      },
      knowledgePoints: {
        summary: "Passkey 基于 FIDO2 / WebAuthn 非对称加密（私钥永不离开用户设备安全芯片，服务端只存公钥），靠浏览器强制绑定域名（RP ID）彻底防钓鱼与防撞库；后端核心职责是生成一次性 Challenge、验签并防重放，难点在跨生态同步与老设备兜底。",
        keyPoints: [
          "与“浏览器记住密码”的本质区别：① 凭据形态：记住密码仍存共享明文口令并明文提交给服务端，服务端一旦拖库或用户误点钓鱼站即沦陷；Passkey 是非对称密钥对，私钥留在设备 TEE/Secure Enclave（或云端端到端加密同步钥匙串），网络只传签名，服务端只存公钥（拖库无价值）；② 防钓鱼：浏览器把真实当前域名哈希（RP ID）写进签名原文 `clientDataJSON`，在假冒域名下签名校验必然失败。",
          "注册与登录两阶段流程：① 注册：后端发随机 `challenge` + `rpId` + `userId` → 前端调 `navigator.credentials.create()` 唤醒生物识别（FaceID/TouchID/Windows Hello）生成密钥对 → 回传 `credentialId + publicKey + attestation` → 后端验 challenge 与 origin 后存公钥；② 登录：后端发新 `challenge` → 前端调 `navigator.credentials.get()` 用私钥对 `challenge + origin` 签名 → 后端查对应公钥验签通过即登录。",
          "后端核心安全职责：① 生成高熵随机 `challenge` 并存短效 Redis，验证后立即销毁（防重放）；② 严格校验 `origin`、`rpIdHash`、`UP/UV` 标志位（用户确认/生物验证）；③ 校验签名算法（ES256/RS256）及单调递增计数器 `signCount`（若回退则告警疑似克隆密钥）。",
          "工程落地与兼容性难点：① 跨平台同步壁垒（Apple iCloud Keychain、Google Password Manager、Windows Hello 早期割裂，跨生态需靠二维码 + 蓝牙近场 Hybrid Transport / caBLE 扫码登录）；② 老旧浏览器/内嵌 WebView（如微信/App 内置浏览器）不支持 WebAuthn API，必须保留降级登录方式（短信/邮箱验证码/口令）及账号恢复流程。"
        ],
        followUps: [
          "用户换了新手机或全设备丢失，Passkey 丢了怎么办：现代同步型 Passkey 随 Apple/Google 账号端到端加密云同步；若完全无法访问云账号，必须提供安全降级恢复路径（多因素校验如邮箱+手机/恢复码，解绑旧凭据并重新注册）。",
          "测试 Passkey 功能时没有真机生物识别怎么自动化测试：利用 Chrome DevTools Protocol（CDP）的 `WebAuthn.addVirtualAuthenticator` 注入虚拟认证器，在 Playwright/Selenium 中稳定模拟注册、登录、取消与验签失败场景。"
        ],
        pitfalls: [
          "误认为 Passkey 是把用户的指纹/人脸照片传到后端做比对——生物识别全程只在本地解锁私钥，服务端永远拿不到生物特征数据。",
          "后端只验了签名却忘记校验 `challenge` 一次性消费或漏校 `origin / rpIdHash`，导致重放或跨站伪造漏洞。"
        ],
        codeOrDiagram: `【WebAuthn / Passkey 登录挑战-应答流程】
Authenticator(TEE安全芯片)    Browser/Client             Relying Party (后端)
          │                         │                              │
          │                         │ 1. 请求登录 ────────────────>│
          │                         │<── 2. 返回一次性 challenge ──┤ (Redis 存短效)
          │  3. 调 credentials.get()│                              │
          │<─── (challenge+origin) ─┤                              │
          │  4. 本地 FaceID 解锁私钥 │                              │
          │     对 clientData 签名  │                              │
          │─── 5. 返回 assertion ──>│ 6. 提交 credentialId+签名 ──>│
          │                         │                              │ 7. 核销 challenge
          │                         │                              │    校验 origin/rpId
          │                         │                              │    用库中公钥验签
          │                         │<─── 8. 签发 Session/Token ───┤`
      }
    },
    {
      id: "sys-09",
      topicId: "system-design",
      subtopic: "游戏服务端架构",
      question: "游戏后端与传统 Web 后端在核心架构设计上有哪些本质差异？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-4"],
      answer: {
        directAnswer: "本质差异在于“无状态短连接加同步落库”与“强有状态长连接加内存主循环异步落盘”。Web 后端状态外置 Redis/DB 易水平扩容；游戏服务端靠 TCP/KCP 全双工长连接高频广播，玩家和场景常驻内存经单线程 Tick/Actor 串行计算防锁竞争，日常异步脏盘，仅充值交易走强一致事务。",
        steps: [
          "对比通信与状态模型：Web 偏无状态短连接与客户端拉取，任意节点都能接管下一请求；游戏是紧凑二进制（Protobuf）全双工长连接与服务端主动推送，逻辑服强有状态，玩家登录即载入内存，战斗移动全部在内存对象上高速演算。",
          "对比持久化策略与一致性权衡：Web 电商金融每次写请求同步走 ACID 事务；游戏每秒几十次坐标和血量变更绝不能直接打 MySQL，而是“内存实时改 + 脏标记每 30 秒或下线异步落盘”，但充值、拍卖行交易、抽卡仍须强一致落库和流水日志。",
          "对比架构分层与运维演进：Web 是 Nginx 挂无状态微服务集群弹性扩缩；游戏典型分为 Gate 网关服（抗百万长连接）、Scene/Logic 场景逻辑服（按地图分线/房间分片）、Center 匹配社交服与 DBProxy 落盘服，常引入 Lua 热更新和热备优雅停服（SIGTERM 先 flush 脏数据）来控制宕机回档风险。"
        ],
        example: "MMO 游戏里一个角色每秒可能移动 20 次并触发十几次伤害结算，全部在 Scene 节点内存的 20Hz Tick 主循环内完成并每 30 秒异步批量写入 DBProxy；一旦该角色在拍卖行成交一把稀有武器，则立刻走同步事务写交易流水并强落盘，兼顾极致低延迟与经济系统零丢账。"
      },
      knowledgePoints: {
        summary: "Web 后端以“无状态、短连接、请求-响应、强依赖 DB 事务”为核心（易水平扩缩容）；游戏服务端以“有状态、全双工长连接、内存主循环（Tick/Actor）驱动、异步定时落盘”为核心（极致低延迟与高频广播）。",
        keyPoints: [
          "通信模型差异：Web 主要是 HTTP/RPC 短连接、客户端拉取为主；游戏服务端是 TCP/UDP(KCP/QUIC) 全双工长连接，采用紧凑二进制自定义协议（Protobuf/FlatBuffers），服务端需高频主动推送（广播位置、战斗、聊天）。",
          "状态管理与计算模型：Web 服务尽量无状态（状态外置到 Redis/MySQL），任意节点可接管下一请求，天然支持弹性扩容；游戏逻辑服（Scene/Room/Player Actor）是强有状态内存模型，玩家数据登录即加载进内存，所有战斗/移动直接在内存对象上串行计算（单线程主循环 Tick Loop 或 Actor 邮箱模型），彻底避免多线程锁竞争与每次操作查库。",
          "持久化与一致性权衡：Web 业务（电商/金融）每次请求同步落库走 ACID 强事务；游戏高频变更（血量、坐标、经验）绝不能每次写 MySQL，通常采用“内存实时改 + 脏标记异步定时批量落地（如每 30s/下线落盘）”——仅充值、交易、抽卡等关键资产走强一致事务与流水日志。",
          "扩展与架构分层：Web 靠网关+无状态微服务集群水平扩展；游戏典型分“Gate 网关服（抗百万长连接与加解密）+ Logic/Scene 场景逻辑服（按地图分线/分房间/按区服分片）+ Center/Match 匹配社交服 + DBProxy 异步落盘服”，扩缩容需做有状态迁服与合服治理。"
        ],
        followUps: [
          "游戏逻辑服既然数据常驻内存且定时落盘，进程突然宕机（Crash）丢了最近 30 秒数据怎么办：核心资产（充值/稀有掉落/交易）实时同步写库或写 WAL/MQ 流水；普通进度容忍极短回档，同时可通过热备/进程守护优雅停服（SIGTERM 拦截后先 flush 所有脏数据再退出）。",
          "为什么很多游戏服务端喜欢引入 Lua / Skynet / Go Actor：业务活动迭代极快，Lua 支持不停服热更新（Hotfix）且与 C++/Go 底座分离，Actor 模型把每个玩家/房间隔离为独立消息队列，消除共享内存竞态。"
        ],
        pitfalls: [
          "只答“一个用 HTTP 一个用 TCP”，没有展开“有状态内存模型 vs 无状态 CRUD”、“定时异步落盘 vs 同步强事务”这两大根本架构分水岭。",
          "误以为游戏后端完全不需要强事务——充值、拍卖行交易等核心经济系统必须严格防刷与强一致。"
        ],
        codeOrDiagram: `对比维度   | 传统 Web 后端                   | 游戏服务端 (MMO / 房间制)
-----------+---------------------------------+--------------------------------------
连接协议   | HTTP/REST 短连接 (客户端拉)      | TCP / KCP / QUIC 长连接 (双向高频推)
节点状态   | 无状态 (可任意负载均衡扩容)      | 强有状态 (玩家/场景驻留指定节点内存)
驱动方式   | 请求-响应事件驱动                | 固定帧 Tick Loop (20~60Hz) + Actor 消息
数据落盘   | 每次请求同步写 DB (强 ACID)      | 内存读写 + 脏标记异步定时/下线落盘
典型分层   | Nginx -> Stateless App -> DB    | Gate(长连) -> Scene/Logic -> DBProxy`
      }
    },
    {
      id: "sys-10",
      topicId: "system-design",
      subtopic: "游戏服务端架构",
      question: "设计一套多节点游戏服务器充值增值系统：接收远端 MQ 支付成功回调并处理游戏资产，如何兼顾落库落盘性能、多节点状态同步，以及玩家在线 vs 不在线的数据一致性？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-4"],
      answer: {
        directAnswer: "核心铁律是“账本先幂等落库 + 单一写者（Single-Writer）路由发货”，绝不能绕过逻辑服直接 UPDATE 余额表防定时刷盘覆盖吞钱。回调先按唯一 `order_id` 落待发态，在线则路由到玩家所在逻辑服 Actor 串行核销加钻，离线留待领表登录时统一核销，并配定时扫表补偿防瞬态掉单。",
        steps: [
          "守住账本幂等与单一写者红线：MQ 天然可能重复投递，RechargeService 先以渠道 `order_id` 做唯一键落库 `recharge_order`（已 `DELIVERED` 直接 ACK）；所有玩家内存资产只允许其当前所在唯一逻辑节点修改，杜绝双写覆盖。",
          "分流在线与不在线双路径并锁死瞬态竞态：查 Redis 路由表 `playerId -> nodeId`，在线则 RPC 推给目标逻辑服，在单库本地事务内原子执行订单状态改 `DELIVERED` 加资产入账并同步刷新内存与推送客户端；不在线或投递返回刚下线则留待领表，由登录流程经分布式锁/Session Epoch 串行化“下线存盘→上线核销”，彻底零覆盖。",
          "保障高并发落盘性能与资金零漏账：大促高峰对订单表按玩家/时间分表顺序追加写、发货走小事务组提交（Group Commit）而不阻塞普通游戏脏盘；额外配分钟级扫表补偿任务重试超 30 秒仍为 `PAID_PENDING` 的订单，外加渠道 T+1 自动对账。"
        ],
        example: "边界场景演练：假设充值服务查到玩家在线 Node-3，但 RPC 发出瞬间玩家断线登出，Node-3 返回 `PLAYER_NOT_FOUND`。此时订单安全保持 `PAID_PENDING` 不丢单，玩家 5 秒后重登 Node-5 时，登录流程在加载角色内存的同一 Actor 串行步骤里扫描未核销订单并原子入账，弹窗提示钻石到账，全程既不双发也不吞钱。"
      },
      knowledgePoints: {
        summary: "核心架构是“独立持久化订单账本 + 幂等状态机 + 路由投递给玩家所在逻辑服”：订单必先落库记账保不丢钱，再按玩家在线路由实时推送入内存、不在线则入离线邮箱/待领表由登录阶段统一拉取核销，彻底消除双写覆盖与并发脏写。",
        keyPoints: [
          "第一道防线（账本幂等与防重）：MQ 回调天然可能重复投递或乱序。RechargeService 收到回调后，先以支付渠道 `order_id` 为唯一键落库 `recharge_order`（状态：`PAID_PENDING`），若唯一键冲突且已 `DELIVERED` 直接 ACK 返回，确保一笔钱绝不重复发货。",
          "核心铁律（单一写者 Single-Writer，解决在线/离线同步冲突）：有状态游戏服中，**同一玩家的内存资产只能由其当前所在的唯一逻辑节点（Player Actor）修改**，充值服务绝不直接绕过逻辑服去 `UPDATE player_table SET diamond = diamond + 100`——否则在线玩家稍后定时刷盘时，会把内存里的旧余额直接覆盖回 DB，导致玩家充的钱凭空蒸发！",
          "在线 vs 不在线双路径一致性：① 查询全局路由表（Redis `online:playerId -> nodeId`）；② 若**玩家在线**：RPC/定向 MQ 投递发货指令到目标 `nodeId`，逻辑服在玩家 Actor 串行线程内先幂等检查订单号、内存中加钻石并触发关键资产立即落盘（或写发货流水将订单置 `DELIVERED`）、推送客户端到账弹窗；③ 若**玩家不在线**：订单保留 `PAID_PENDING`（或写入 `player_offline_mail / pending_rewards` 表），等玩家下次登录加载数据时，由登录流程在同一 Actor 线程内原子拉取所有未核销订单一并入账并将状态置 `DELIVERED`。",
          "边界竞态（查在线瞬间玩家刚好下线 / 跨服切线）：① 发给目标节点的 RPC 返回 `PLAYER_NOT_FOUND` 或超时时，不报错丢单，安全回退走离线待领表，并配合定时对账扫表任务（兜底补偿所有超 30s 仍为 `PAID_PENDING` 的订单重试投递）；② 玩家登出保存数据与切服迁移期间，通过会话版本号（Session Epoch）与登录分布式锁串行化“下线存盘 → 释放路由 → 上线拉取待领订单”。",
          "落库与落盘性能优化：高并发大促时，充值订单流水表按时间/玩家分表 + 顺序追加写（高吞吐）；游戏内非核心资产继续异步脏盘，仅充值发货采用“订单状态更新 + 资产增量流水”小事务或批量组提交（Group Commit）。"
        ],
        followUps: [
          "如果逻辑服内存加完钻石并推送给客户端了，但在回写订单状态 `DELIVERED` 前崩溃了怎么办：重启恢复或补偿任务再次投递时，逻辑服在单库本地事务内同时执行 `UPDATE recharge_order SET status='DELIVERED' WHERE order_id=? AND status='PAID_PENDING'` 和 `UPDATE player_asset SET diamond=diamond+?`，两步绑定在同一数据库事务内，天然幂等不丢不重。",
          "如何应对掉单投诉与资金核对：每日定时与支付渠道账单做 T+1 对账，加上分钟级巡检 `PAID_PENDING` 超时订单告警与人工补单后台。"
        ],
        pitfalls: [
          "充值服务直接 `UPDATE` 玩家数据库表，忽略了游戏服内存定时覆盖落盘的机制，导致“在线充值成功却在 30 秒后被定时存盘覆盖吞钱”的致命事故！",
          "忽略“查询时在线、投递时刚好下线/切线”的瞬态竞态，没有设计超时补偿扫表机制导致掉单。"
        ],
        codeOrDiagram: `远端支付回调 MQ (可能重复)
        │
        ▼
┌─────────────────────────────────────────┐
│ Recharge Service (充值中心)              │
│ 1. UNIQUE(order_id) 幂等落账本 PAID_PENDING │
│ 2. 查 Redis 路由: playerId -> nodeId?    │
└───────────┬──────────────────┬──────────┘
            │ 在线 (命中 node)  │ 不在线 / 投递失败(刚下线)
            ▼                  ▼
  ┌───────────────────┐  ┌─────────────────────────┐
  │ 目标 Logic Node    │  │ 保留 PAID_PENDING /     │
  │ (Player Actor串行) │  │ 写离线待领表             │
  │ 1. DB事务原子核销   │  └────────────┬────────────┘
  │    订单+增量入账    │               │ 玩家下次登录加载
  │ 2. 内存同步加资产   │               ▼
  │ 3. 实时推送客户端   │     登录流程同 Actor 串行拉取
  └───────────────────┘     并原子核销入账 (零双写覆盖)
            ▲
            └── 定时兜底补偿任务 (扫 >30s PAID_PENDING 防掉单)`
      }
    },
    {
      id: "sys-11",
      topicId: "system-design",
      subtopic: "游戏服务端架构",
      question: "类似 Minecraft 的体素世界有海量方块，服务端如何大幅降低方块数据的内存占用，并实现高效的网络序列化与传输？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-4"],
      answer: {
        directAnswer: "体素世界绝不能把每个方块存成 OOP 对象，内存压缩核心是“16×16×16 分层 Section + 均一空块特判 + 局部调色板位打包 + 享元共享”，既压 8-100 倍又保 O(1) 挖放读写。网络传输则靠视野按需裁剪、直传调色板位数组、LZ4/Zstd 流式压缩以及单点修改只推 Delta 增量包。",
        steps: [
          "用 Section 切分与局部调色板压内存：把 Chunk 纵向切为 4096 格的 Section，纯空气/纯石头只存 1 个 blockId；普通区块里通常仅含 4-16 种方块，建小 Palette 映射表后每格只需 2-4 bit 紧拼进扁平 `long[]`（仅 1-2KB），方块静态属性全靠享元模式共享，种类增加时按需动态扩容位宽。",
          "区分热区在线态与冷区归档结构：RLE 游程编码和稀疏八叉树（SVO）虽然对大面积同质体素压缩率极高，但玩家高频随机单点挖/放方块时搬移或拆树成本大，因此在线热区首选 Palette 位打包，冷区块落盘归档再叠加 RLE 或压缩。",
          "打造低带宽低延迟的网络序列化流水线：首次进视野仅发可见非空 Section，用 VarInt + Palette 位数组直接编码配合 LZ4/Zstd 快速压缩（比 Zlib 省大量 CPU），客户端本地缓存带版本号跳过未改区块；玩家挖放单个方块时绝不重发整块，只推极小的 Delta 增量包。"
        ],
        example: "以一个含空气、石头、泥土、草方块共 4 种方块的 16×16×16 Section 为例：存 Java 对象数组要约 131KB、存 uint16 要 8KB；换成 4 项局部 Palette 后每格只需 2 bit，整个 Section 仅占 `long[128]` 即 1KB，压缩百倍且读写任意坐标仍是几条位运算 O(1) 完成。"
      },
      knowledgePoints: {
        summary: "内存压缩靠“分层分块（Chunk/Section）+ 局部调色板位打包（Paletted Bit-Packing）+ 同质块特判/稀疏八叉树”；网络序列化靠“按需可视裁剪 + 增量差分（Delta）+ VarInt/RLE + 流式高速压缩（Zstd/LZ4）”。",
        keyPoints: [
          "空间分块与空块省略（Chunk → Section）：世界按 16×16×384 切 Chunk，纵向再切为多个 16×16×16（4096 格）的 Sub-Chunk/Section。纯空气或纯石头的均一 Section（Single-Value）只需存 1 个 blockId（几字节），直接省去 4096 个格子！",
          "局部调色板 + 位打包（Paletted Container，Minecraft 真实核心方案）：全局方块种类虽有数千种（需 16-bit），但单个 16×16×16 区块内通常只出现 4~16 种方块。为该 Section 建一张小 Palette 表（如仅 8 种方块），每个方块索引只需 `ceil(log2(8)) = 3 bit`（实际常按 4 bit 起步或跨 long 紧凑拼接），4096 个方块从 8KB~16KB 骤降到 1.5KB~2KB，且保持 O(1) 随机读写！",
          "辅助压缩结构：静态只读或大面积同质体素可用 **RLE（游程编码）**（连续相同方块记 `(blockId, count)`，极其适合大块空气/海洋/地下岩层）或 **稀疏八叉树（SVO）**（均质子树直接折叠为一个叶节点），但随机修改成本高于调色板，常用于冷区块归档或落盘。",
          "高效网络序列化与传输：① 视野按需下发 + 遮挡剔除（仅发玩家视野半径内区块，地下不可见区块可延迟或省略）；② 紧凑二进制编码（VarInt 变长整数 + Palette 直接下发，客户端无需解压为完整数组即可按调色板渲染）；③ 流式高速压缩（Zstd/LZ4 替代高 CPU 耗时的 Zlib，在低延迟与压缩率间取最优）；④ 增量更新（玩家挖/放 1 个方块只发单块坐标+新 ID 的 Delta 包，绝不重发整块 Chunk）；⑤ 区块版本校验与客户端本地缓存（未改动区块跳过重传）。"
        ],
        followUps: [
          "调色板方案下，玩家往一个原本只有 16 种（4-bit）方块的 Section 里放了第 17 种方块怎么办：动态触发 Palette 扩容，将位宽从 4-bit 重打包升级为 5-bit（超过阈值如 8-bit 时退化为直接使用全局 BlockID 映射）。",
          "如果把成千上万个方块都做成 OOP 对象（`new Block()`）存内存会怎样：灾难性 OOM！Java 每个对象仅对象头就占 16 字节+引用，4096 格就超 100KB；游戏体素引擎必须采用 **享元模式（Flyweight）** + 扁平原始整数位数组（`long[]`），方块静态属性全共享，每个格子只存几 bit 索引。"
        ],
        pitfalls: [
          "把所有方块都存成 `Block[][][]` 对象数组或直接存 JSON，完全忽视对象头开销和空间局部性。",
          "只答 RLE 或八叉树而忽略“高频随机单点挖/放方块”的游戏核心诉求——RLE 随机改一个中间方块要 O(N) 拆段搬移，工程上在线运行态首选 **Section + Palette 位打包**，冷数据/网络传输再叠加 RLE/LZ4。"
        ],
        codeOrDiagram: `【Minecraft 风格 Section (16×16×16 = 4096 方块) 调色板位打包】
原始对象数组: 4096 × ~32B  ≈ 131 KB (灾难)
全局 uint16:  4096 × 2B    =   8 KB
局部 Palette: 假设本 Section 仅含 4 种方块 -> 每格仅需 2 bit！
  Palette = [0:Air, 1:Stone, 2:Dirt, 3:Grass]   (~16 Bytes)
  BitData = long[128] (4096 × 2 bit)           = 1,024 Bytes (压缩 8x~100x 且 O(1) 读写!)

【网络传输流水线】
Chunk 变更 -> [是否首次进视野?]
   ├─ 是: 跳过全空 Section -> Palette + BitData -> LZ4/Zstd 压缩下发
   └─ 否: 仅发送增量 Delta 包 (chunkPos + localXYZ + newBlockId)`
      }
    },
    {
      id: "sys-12",
      topicId: "system-design",
      subtopic: "游戏服务端架构",
      question: "游戏服务端如何高效管理海量 Buff 状态（如中毒、加速、无敌）的叠加、属性计算与剩余时间定时过期？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-3"],
      answer: {
        directAnswer: "海量 Buff 过期绝不能每帧全量遍历递减剩余时间，我会存绝对时间戳 `expireAt`，用分层时间轮（均摊 O(1)）或最小堆（O(log N)）驱动到期；驱散和刷新靠实例版本号加惰性删除避免暴力删节点；属性计算保留基值，按配置表策略配合脏标记重算防浮点漂移。",
        steps: [
          "选好定时结构并用绝对时间戳存到期点：固定 Tick 驱动且海量短时 Buff 首选分层时间轮（秒/分/时级联，均摊 O(1)），跨度极大或实现求简可选按 `expireAt` 排序的最小堆（每帧仅 peek 堆顶）；30 天 VIP 类超长 Buff 不常驻定时器，在访问或登录时按绝对时间懒校验。",
          "用版本号懒删优雅处理驱散、刷新与周期 DoT：Buff 提前被驱散或刷新时长时，只需更新玩家 Buff 表里的 `version` 或标记失效，时间轮/堆里旧节点到期弹出时发现版本号不匹配直接丢弃；中毒类周期 DoT 拆出 `nextTickAt` 与 `endAt`，每跳触发后再重新入轮。",
          "规范叠加策略与防属性漂移重算：把覆盖、刷新、叠层、共存抽象为配置表驱动的 `StackPolicy` 与生命周期钩子消除满屏 if-else；属性采用 `(base + flatAdd) * (1 + pctAdd)` 并在 Buff 变更时置 `dirty=true`、下次读属性时全量重算，绝不做 `atk *= 1.2` 到期再 `/= 1.2`。"
        ],
        example: "例如玩家挂了 10 秒加速 Buff（version=1）入时间轮 10s 槽位，第 4 秒又吃到刷新加速，服务端直接把 `buff.expireAt` 推后并将 `version` 改为 2 后投递新事件到新槽位；第 10 秒旧事件弹出时比对 `1 != 2` 直接丢弃，既 O(1) 又零误删。"
      },
      knowledgePoints: {
        summary: "定时过期绝不能每帧全量遍历所有玩家的所有 Buff：工程上采用“分层时间轮（Timing Wheel，O(1) 插入/删除）或最小堆优先队列（O(log N)）”驱动到期事件，并配合懒更新/惰性校验、版本号防误删与属性脏标记重算。",
        keyPoints: [
          "为什么不能每帧全表轮询：单服上万玩家 × 每人 10+ Buff = 十万级对象，60Hz/20Hz 主循环每帧全扫会造成严重的无效 CPU 消耗与缓存抖动。",
          "定时调度数据结构选型：① **时间轮（Timing Wheel / 分层时间轮）**：按 Tick 槽位哈希挂载到期任务，插入、取消、推进均摊 **O(1)**，非常适合游戏固定 Tick 驱动且海量定时器的场景（如 Netty HashedWheelTimer、Skynet/Kafka 定时器）；② **最小堆（PriorityQueue）**：按 `expireAt` 绝对时间戳排序，每帧只需 `peek()` 堆顶检查是否 ≤ now，循环弹出到期 Buff，插入/删除 O(log N)，实现简单且支持任意长定时。",
          "精准删除与刷新（版本号 / 惰性删除技巧）：Buff 经常被驱散、提前覆盖或刷新时长，直接从堆中间删节点较麻烦。常用“全局唯一 `buffInstanceId / version` + 懒删除”：刷新/移除时直接更新玩家 Buff 表里的版本号或标记失效，定时队列里旧事件到期弹出时比对 version 不一致直接丢弃。",
          "周期性 Buff（DoT 持续掉血，如每秒扣血持续 10 秒）与属性重算：周期 Buff 拆成下一次触发点 `nextTickAt` 与总结束点 `endAt`，每次触发后重新入轮；属性加成采用“基值 + 脏标记（Dirty Flag）+ 分层累加公式 `(base + flatAdd) * (1 + pctAdd)`”，仅在 Buff 增删/叠层时置脏并在下次读取属性时重算，避免浮点反复加减产生精度误差。"
        ],
        followUps: [
          "如果某个 Buff 持续 30 天（如 VIP 增益），单层时间轮槽位太大怎么处理：使用“多级分层时间轮（秒轮 → 分轮 → 时轮 → 天轮，类似手表指针降级）”，或超长持久化 Buff 不常驻内存定时器，改由记录绝对时间戳 `expireAt` 在玩家访问/登录时懒判定。",
          "Buff 叠加规则复杂（独立共存、刷新时长、叠层数、互斥顶替）如何建模避免满屏 if-else：采用配置表驱动的策略模式（StackPolicy：`REPLACE / REFRESH / STACK_COUNT / COEXIST`）+ 生命周期钩子（`onAdd / onTick / onRefresh / onRemove`）。"
        ],
        pitfalls: [
          "每帧把每个 Buff 的 `remainingTime -= dt` 全量递减——不仅耗 CPU，而且玩家离线/跨服序列化时极难同步，正确做法是存绝对到期时间戳 `expireAt = now + duration`。",
          "加 Buff 时直接 `atk *= 1.2`、结束时 `atk /= 1.2`，遇到多 Buff 叠加、数值下限截断或浮点舍入会导致玩家基础属性永久漂移；必须保留基础属性并按生效 Buff 列表重算。"
        ],
        codeOrDiagram: `【分层时间轮 + 版本号懒删驱动 Buff 过期】
        Slot 0   Slot 1   Slot 2  ...  Slot 59 (每格 100ms)
      ┌───────┬───────┬───────┬─────┬───────┐
      │       │[BuffA]│       │     │[BuffC]│  <-- 插入/推进均摊 O(1)
      │       │[BuffB]│       │     │       │
      └───────┴───▲───┴───────┴─────┴───────┘
                  │ 当前指针按 Tick 推进
                  ▼
      弹出到期事件 (playerId, buffId, version)
        ├─ 校验 player.buffs[buffId].version == version ?
        │    ├─ 否: 已被驱散/刷新 -> 直接忽略 (惰性删除)
        │    └─ 是: 触发 onRemove() -> 置属性 dirty=true -> 广播状态变化`
      }
    },
    {
      id: "sys-13",
      topicId: "system-design",
      subtopic: "游戏服务端架构",
      question: "游戏服务端中状态同步与帧同步的完整流程和区别是什么？AOI（Area of Interest，视野同步）有哪些经典算法及如何选型？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-3"],
      answer: {
        directAnswer: "帧同步只转发操作输入、各端靠定点数确定性演算，省带宽适合 MOBA/RTS，但弱反外挂且断线追帧慢；状态同步由服务端权威结算并按 AOI 下发增量快照，安全防外挂适合 MMO/FPS，算力带宽开销大。AOI 固定视野选 O(1) 九宫格、动态变视野选十字链表、超大稀疏或 3D 世界选四叉/八叉树。",
        steps: [
          "对比两种同步流与核心工程难题：帧同步必须用定点数和统一伪随机种子解决跨 ARM/x86 浮点不同步（Desync）；状态同步则靠客户端插值平滑、本地预测回滚和 FPS 服务端延迟补偿（按 RTT 回溯历史位置判命中）掩盖 50-100ms 网络延迟。",
          "讲透九宫格 AOI 的差集优化细节：地图按固定网格切分，视野为自身格加周围 8 格；玩家跨格移动时只对 `New - Old` 差集发 Enter、对 `Old - New` 发 Leave、交集 6 格只发位置增量，避免全量广播造成闪烁和带宽爆炸。",
          "给出 AOI 选型与千人同屏抗压策略：常规 MMO/吃鸡用九宫格实现最稳、Cache 友好；塔防/侦察/SLG 等每个实体视野半径不同时用 X/Y 双轴排序的十字链表；非均匀超大地图或 3D 空战用四叉/八叉树；攻城战单格挤进 500 人时叠加优先级裁剪，仅高频同步最近或交战 Top-50，远端降频或隐藏。"
        ],
        example: "做 MMO 主城地图时我们采用九宫格 AOI（单格 30×30 米）：玩家从 G5 横移到 G6 时，只需通知离开的左侧 3 格卸载模型、新进入的右侧 3 格加载外观；遇到世界 Boss 单格聚集 300 人，触发 AOI 优先级队列只给客户端全帧同步同队与最近 40 名玩家，把下行带宽峰值压低了 75%。"
      },
      knowledgePoints: {
        summary: "帧同步只转发各端操作输入、客户端靠确定性逻辑各自演算（省流量、适合 MOBA/RTS，但反外挂弱、断线追帧慢）；状态同步由服务端权威计算世界状态并按 AOI 裁剪下发（安全防外挂、适合 MMO/FPS，带宽与服务端算力要求高）；AOI 通过九宫格、十字链表或四叉树把 O(N²) 全服广播降维到局部视野。",
        keyPoints: [
          "帧同步（Lockstep）流程：服务端每逻辑帧（如 50~66ms）收集所有客户端上传的轻量操作指令（移动方向、释放技能 ID）→ 打包打上帧号广播给全房间 → 各客户端在完全相同的初始状态与定点数物理/伪随机种子下各自演算画面。优点：带宽极小、天然录像回放、打击手感一致；缺点：逻辑全在客户端易出透视挂、严格要求跨平台浮点确定性（需定点数）、断线重连需从第 0 帧（或最近快照）快进追帧。",
          "状态同步（State Synchronization）流程：客户端上报操作意图 → 服务端在权威场景内跑移动、碰撞与技能结算 → 服务端通过 AOI 筛选出可见实体变化并下发状态快照/增量差分（位置、血量、动画）→ 客户端做插值平滑（Interpolation）与本地预测回滚（Client-Side Prediction + Reconciliation）掩盖网络延迟。优点：反外挂强、支持百人/千人同屏、断线重连直接拉当前状态快照秒进；缺点：服务端 CPU 与下行带宽开销大。",
          "AOI 算法 ① **九宫格（Grid）**：地图划分为固定大小方格，实体的视野即自身所在格 + 周围 8 格。移动时仅在跨格才计算新旧九宫格的差集（发 Enter/Leave 通知）。优点：实现极简、内存局部性好、查询 O(1)；缺点：视野半径固定、人群扎堆单格时广播量仍高（需配分线或同屏人数上限裁剪）。",
          "AOI 算法 ② **十字链表（Orthogonal Linked List / 灯塔排序链表）**：维护按 X 轴和 Y 轴排序的两条双向链表，实体的观察者/被观察者边界作为哨兵节点挂在链表上，移动时只需沿相邻节点局部交换即可触发精准的 Enter/Leave。优点：支持每个实体自定义不同视野半径，适合视野动态变化场景；缺点：实体极密集且高频移动时链表指针维护与 Cache Miss 成本上升。",
          "AOI 算法 ③ **四叉树 / 八叉树（Quadtree / Octree）**：按实体密度递归四分空间，空旷区大格、密集区细分子格。适合超大稀疏开放世界与非均匀分布（如 3D 空间选八叉树），但高频移动引发树节点分裂/合并开销高于九宫格。"
        ],
        followUps: [
          "FPS / 动作游戏做状态同步，客户端延迟 80ms 开枪怎么保证“指哪打哪”的体验：引入服务端**延迟补偿（Lag Compensation）**——服务端保留最近 ~200ms 历史位置快照，收到玩家开枪包时按其 RTT 回溯到开枪时刻的世界位置做命中判定，兼顾手感与服务端权威防外挂。",
          "千人攻城战里九宫格的单个格子挤了 500 人，广播 O(500²) 打爆带宽怎么办：实施 AOI 优先级裁剪（Priority Queue）：同屏仅全量同步距离最近/同队/正在交战的 Top-K（如 50 人）高频状态，远距离低优实体降频同步（如 2Hz）或直接隐藏模型。"
        ],
        pitfalls: [
          "把帧同步的确定性问题忽略掉，直接用原生 `float/double` 跨 ARM/x86 跑物理计算，导致几分钟后各端画面完全不同步（Desync）。",
          "九宫格跨格移动时粗暴地对新九宫格所有人全发 Enter、旧九宫格全发 Leave，没有做集合差集（`New - Old` 发 Enter、`Old - New` 发 Leave、`New ∩ Old` 仅同步移动），导致玩家画面闪烁和带宽暴增。"
        ],
        codeOrDiagram: `【状态同步 vs 帧同步】
帧同步:   Client输入 ──> Server打包帧号转发 ──> 各Client确定性演算 (MOBA/RTS)
状态同步: Client意图 ──> Server权威结算 + AOI裁剪 ──> 下发增量状态快照 (MMO/FPS)

【九宫格 AOI 跨格差集示意 (玩家从 G5 向右移入 G6)】
  G1  G2  G3  G4       旧九宫格: {G1,G2,G3, G5,G6,G7, G9,G10,G11}
  G5 [P]→ G6  G7       新九宫格: {G2,G3,G4, G6,G7,G8, G10,G11,G12}
  G9  G10 G11 G12      ─────────────────────────────────────────
                       Leave (离开视野): {G1, G5, G9}
                       Enter (进入视野): {G4, G8, G12}
                       Move  (保持可见): 交集 6 格仅发位置增量

【AOI 选型速查】
- 固定视野 + 高频移动 + 常规 MMO/吃鸡  ==> 九宫格 (O(1)，工程最稳)
- 动态不同视野半径 (侦察/塔防/SLG)     ==> 十字链表
- 超大稀疏开放世界 / 3D 空间           ==> 四叉树 / 八叉树`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
