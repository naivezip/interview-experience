(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "os-01",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "进程、线程与协程的核心区别是什么？各自适合哪些业务场景？",
      difficulty: "basic",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-10", "hl-17", "hl-37"],
      answer: {
        directAnswer: "我会从资源隔离、调度主体和切换成本三个维度区分：进程是资源分配单位，地址空间独立、容错最强但切换要换页表开销最大；线程是内核调度单位，共享进程内存但仍需陷入内核态切换；协程是用户态轻量执行流，仅切换少量寄存器、栈可动态扩缩，最适合高并发网络 I/O 场景。",
        steps: [
          "明确三者定位与开销：进程独立拥有虚拟内存与 FD，切换涉及内核态与 TLB 刷新；线程共享堆和全局变量，切内核态不换页表；协程完全在用户态调度，单机轻松支撑十万级并发。",
          "对比并发与同步成本：进程间通信靠 IPC 但天然故障隔离；线程共享内存通信快却必须处理锁竞争与竞态；协程配合事件循环或 M:N 调度器，遇到 I/O 阻塞主动让出执行权。",
          "给出业务选型结论：强隔离或多核绕过 GIL 选多进程，CPU 密集计算选接近核数的线程池，网关、RPC、爬虫等高并发 I/O 密集型服务选协程加 I/O 多路复用。"
        ],
        example: "比如 Nginx 用多进程保证单个 Worker 异常不影响整体服务，同时单 Worker 内用 epoll 扛高并发；Go 微服务则用 GMP 将数十万 Goroutine 映射到少量 OS 线程上，兼顾多核并行与低内存开销。"
      },
      knowledgePoints: {
        summary: "进程是资源分配单位、隔离性强但切换最重；线程是内核调度单位、共享进程内存；协程是用户态轻量执行流，无内核切换开销，极适合高并发 I/O 场景。",
        keyPoints: [
          "进程：操作系统资源分配的最小单位，拥有独立虚拟地址空间、文件描述符表与信号处理；进程切换需切换页表（刷新 TLB）、保存内核态上下文，开销最大，但故障隔离性最好（一个进程崩溃通常不拖垮其他进程）。",
          "线程：CPU 调度的最小单位，隶属于进程，共享进程的堆、全局变量与打开的文件，仅独享线程栈、寄存器与程序计数器；切换不换页表但仍需陷入内核态（微秒级），并发读写共享数据需加锁同步。",
          "协程（如 Go Goroutine、Python asyncio）：运行在用户态的轻量级微线程，调度与上下文切换完全由用户态运行时完成（仅保存少量寄存器，纳秒级），初始栈极小（如 Go 仅 2KB 并按需动态扩缩），单机可轻松支撑数十万并发。",
          "选型原则：强隔离/容错或多核绕过 GIL（如 Nginx Worker、Chrome 多标签页、Python 多进程）选进程；CPU 密集型并行计算选线程池（线程数接近 CPU 核数）；高并发网络 I/O 密集型服务（网关、RPC、爬虫）选协程 + I/O 多路复用。"
        ],
        followUps: [
          "有栈协程（如 Go）和无栈协程（如 JS async/await、Rust Future）有什么区别？：有栈协程每个协程拥有独立调用栈，可在任意深层嵌套函数中挂起恢复；无栈协程本质是编译器生成的状态机，内存占用更小但存在函数染色（async 传染性）。",
          "为什么高并发下线程数不能无限制开大？：每条线程默认消耗数 MB 栈内存（Linux 常为 8MB），且线程过多会导致内核调度器频繁上下文切换，CPU 有效计算时间被严重挤压。"
        ],
        pitfalls: [
          "误以为“协程一定能利用多核并行”（单线程事件循环上的协程如 Python asyncio 仅是并发而非并行，Go 是靠 GMP M:N 调度到多 OS 线程才实现多核并行）。",
          "忽略线程虽然共享堆和全局区，但各自栈区和寄存器（含 ThreadLocal）是私有的。"
        ],
        codeOrDiagram: [
          "维度       进程                  线程                  协程",
          "--------------------------------------------------------------------",
          "本质       资源分配最小单位      CPU 调度最小单位      用户态轻量执行流",
          "内存隔离   独立虚拟地址空间      共享进程堆/全局区     共享所属线程/进程内存",
          "切换开销   高(内核态+切页表TLB)  中(内核态切换)        极低(用户态切寄存器)",
          "并发量级   百~千级               千级                  十万~百万级"
        ].join("\n")
      }
    },
    {
      id: "os-02",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "Linux 进程间通信（IPC）有哪些常见方式？各自优缺点是什么？零拷贝 sendfile 是如何提速的？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-10"],
      answer: {
        directAnswer: "Linux 常见 IPC 包括管道、消息队列、共享内存和 mmap、信号、信号量以及 Socket。性能最快的是共享内存，因为物理页直接映射到多进程虚拟空间免去内核拷贝，但它不带同步必须配锁或信号量；sendfile 零拷贝则是跳过用户态缓冲区，让内核 PageCache 经 DMA 直传网卡，省掉两次 CPU 拷贝与两次上下文切换。",
        steps: [
          "按数据传输形态分类 IPC：匿名管道和 FIFO 面向字节流、实现简单但吞吐有限；消息队列保留消息边界但每次收发都要进出内核拷贝；Unix Domain Socket 走本机内核免协议栈，兼顾通用性与高性能。",
          "讲清共享内存与同步机制配合：共享内存和 mmap 零拷贝最快，但并发读写容易踩脏数据，必须配合信号量或互斥锁做互斥同步；信号只适合异步事件通知，例如 SIGTERM 触发优雅停机。",
          "拆解 sendfile 零拷贝提速路径：传统 read 加 write 要 4 次切换和 4 次拷贝（2 次 DMA 加 2 次 CPU），sendfile 配合 SG-DMA 降为 2 次切换和 2 次 DMA 拷贝，彻底消除 CPU 搬运数据开销。"
        ],
        example: "工程中 Kafka 给消费者推磁盘日志直接调用 FileChannel.transferTo（底层即 sendfile），GB 级日志不进 JVM 堆避免触发频繁 GC；Docker 和本机 MySQL 默认通过 Unix Domain Socket 通信来绕开 TCP/IP 协议栈。"
      },
      knowledgePoints: {
        summary: "IPC 按速度与耦合度涵盖管道、消息队列、共享内存/mmap、信号量、信号和 Socket；共享内存免拷贝最快但需自行同步，sendfile 跳过用户态实现内核直传。",
        keyPoints: [
          "管道与 FIFO：匿名管道（pipe）半双工、基于内核环形缓冲区、仅限父子等亲缘进程（如 shell 管道 |）；命名管道（FIFO）在文件系统有路径节点，支持无亲缘进程通信。",
          "消息队列（POSIX/System V）：内核维护的链表结构，天然保留消息边界并支持按类型读取，克服管道字节流限制，但每次收发均涉及用户态与内核态数据拷贝，不适合大块高频数据。",
          "共享内存与 mmap（最快 IPC）：将同一块物理内存映射到多个进程的虚拟地址空间，读写完全无需内核拷贝；缺点是不提供并发保护，必须配合信号量（Semaphore）或互斥锁防竞态。mmap 还可把磁盘文件直接映射到内存，减少一次拷贝。",
          "信号、信号量与 Socket：信号（Signal，如 SIGTERM/SIGKILL）用于异步事件通知而非传数据；信号量本质是用于进程同步/互斥的计数器（PV 操作）；Socket 既支持跨主机网络通信，也支持本机高性能 Unix Domain Socket（跳过网络协议栈，如 Docker/MySQL 本机连接）。",
          "sendfile 零拷贝：传统 read+write 传输文件需 4 次上下文切换 + 4 次数据拷贝（2 DMA + 2 CPU）；sendfile（配合支持 Scatter-Gather DMA 的网卡）降为 2 次切换 + 2 次 DMA 拷贝，数据从磁盘进内核 PageCache 后直接 DMA 到网卡，全程不经用户态。"
        ],
        followUps: [
          "为什么 Redis、Kafka 等中间件大量使用 mmap 或 sendfile？：Kafka 发送磁盘日志给消费者直接调用 sendfile（Java FileChannel.transferTo），避免把 GB 级日志反复拷贝进 JVM 堆触发 GC，吞吐可轻松打满网卡。",
          "kill -9（SIGKILL）和 kill -15（SIGTERM）有什么区别？：SIGTERM 可被进程捕获用于优雅停机（刷盘、关闭连接）；SIGKILL 由内核强制立即终止，不能被捕获或忽略，可能导致数据不一致。"
        ],
        pitfalls: [
          "只说“共享内存最快”，漏掉“共享内存不自带同步机制，必须配合信号量/锁使用”这一必考补全点。",
          "把零拷贝误解为“一次拷贝都没有”（零拷贝指的是 0 次 CPU 参与的拷贝，DMA 拷贝仍然存在）。"
        ],
        codeOrDiagram: [
          "传统 read+write: 磁盘 --(DMA)--> 内核Buf --(CPU)--> 用户Buf --(CPU)--> SocketBuf --(DMA)--> 网卡 (4切换4拷贝)",
          "sendfile+SG-DMA: 磁盘 --(DMA)--> 内核PageCache --(传描述符,0 CPU拷贝)--> SocketBuf --(DMA)--> 网卡 (2切换2DMA)"
        ].join("\n")
      }
    },
    {
      id: "os-03",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "在 Linux 中启动一个可执行程序时，底层操作系统依次发生了什么？（fork/exec、ELF 加载、动态链接、入口跳转）",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-35"],
      answer: {
        directAnswer: "Shell 敲命令后系统分四步启动程序：先 fork 借助写时复制派生子进程，再由 execve 清空旧空间并校验 ELF 头，接着映射各段并初始化栈（物理页靠缺页中断按需加载），最后由动态链接器完成 .so 重定位并经 _start 进入 main。",
        steps: [
          "fork 与 execve 分工协作：fork 用 COW 极快派生子进程，中间可顺手做管道和重定向，随后 execve 陷入内核校验权限和 ELF 魔数（若以 #! 开头则改加载解释器）。",
          "ELF 映射与按需调页：内核解析 Program Header 将 .text、.rodata、.data、.bss 映射成 VMA 并压入 argc、argv、envp 和 auxv，并不立刻把整文件读盘，而是首次访问触发缺页中断再载入物理页。",
          "动态链接与入口跳转：若含 PT_INTERP，内核先把 PC 指向 ld-linux.so 递归加载依赖动态库，通过 PLT/GOT 实现外部函数延迟绑定，再由 _start 执行 crt0 初始化并最终调用 main。"
        ],
        example: "线上排查某 C++ 服务启动报库缺失或符号冲突时，可以直接用 readelf -l 查看 PT_INTERP 指定的动态链接器路径，配合 ldd 和 LD_DEBUG=libs 追踪 ld-linux.so 实际加载了哪个版本的 .so。"
      },
      knowledgePoints: {
        summary: "Shell 先 fork 出写时复制的子进程，再通过 execve 校验并映射 ELF 各段到虚拟内存，由动态链接器完成 .so 加载与重定位，最后经 _start 进入 main。",
        keyPoints: [
          "1. fork 创建子进程：Shell 调用 fork()（底层 clone），内核复制父进程 task_struct 与页表，采用写时复制（COW，Copy-On-Write）共享物理页，极快返回子进程 PID。",
          "2. execve 替换地址空间：子进程调用 execve(path, argv, envp) 陷入内核；内核销毁旧虚拟内存映射，读取文件头魔数（\\x7fELF）识别 ELF 格式并检查执行权限（若是 #! 脚本则转而加载对应解释器）。",
          "3. ELF 段映射与按需调页：内核解析 ELF Program Header，将 PT_LOAD 段（.text 代码段只读可执行、.rodata 只读数据、.data 已初始化数据、.bss 匿名零页）建立 VMA 虚拟内存映射，但物理页并不立刻全量读盘，而是运行访问时触发缺页中断按需加载（Demand Paging）；同时建立用户栈（压入 argc、argv、envp、辅助向量 auxv）和堆起点。",
          "4. 动态链接与入口跳转：若 ELF 包含 PT_INTERP 段，内核先将动态链接器（如 /lib64/ld-linux-x86-64.so.2）映射到内存并把 PC 设为链接器入口；链接器递归加载所有依赖 .so、完成符号解析与重定位（配合 PLT/GOT 实现外部函数延迟绑定），最终跳转到程序入口 _start（glibc crt0 初始化堆栈与 libc）并调用 main()。"
        ],
        followUps: [
          "为什么 Linux 要拆成 fork + exec 两个系统调用而不是一个 spawn？：fork 之后、exec 之前子进程可以在独立上下文中灵活完成 I/O 重定向（dup2）、管道连接、修改环境变量和工作目录，再执行新程序。",
          "什么是 PLT/GOT 延迟绑定（Lazy Binding）？：程序启动时不一次性解析成千上万个动态库函数地址，而是在首次调用某外部函数时经 PLT 跳入动态链接器解析真实地址并回填 GOT 表，后续调用直接经 GOT 跳转，大幅加快启动速度。"
        ],
        pitfalls: [
          "误以为程序启动后 CPU 第一条指令直接跳到 main()（实际入口是 ELF Header 指定的 _start，由 C 运行时初始化后再调用 main）。",
          "以为 execve 会把整个几百 MB 的可执行文件一次性读进物理内存（实际靠 mmap + 缺页中断按需调页）。"
        ],
        codeOrDiagram: [
          "Shell --fork(COW)--> 子进程 --execve()--> 内核校验ELF头",
          "  --> 映射 .text/.data/.bss (VMA, 按需调页) + 初始化栈(argv/envp)",
          "  --> 加载 ld-linux.so (加载依赖.so, PLT/GOT重定位)",
          "  --> 跳转 _start (crt0) --> main() --> exit_group()"
        ].join("\n")
      }
    },
    {
      id: "os-04",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "虚拟内存与多级页表是如何工作的？以 rCore 的 SV39 三级页表（9+9+9+12）为例说明地址翻译，并简述常见换页算法。",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-8", "hl-28"],
      answer: {
        directAnswer: "虚拟内存让每个进程拥有独立连续的地址视图，而采用多级页表是为了按需分配下级页表、避免单级页表预占 GB 级连续内存。以 RISC-V SV39 为例，39 位虚拟地址拆成 9+9+9 三级页号加 12 位页内偏移，MMU 从 satp 出发三级查表并靠 TLB 加速；当物理帧耗尽时，OS 借助 LRU 或 Clock 近似算法换出冷页。",
        steps: [
          "拆解 SV39 三级地址翻译：12 位偏移对应 4KB 页大小，每级 9 位正好索引 512 个 8 字节 PTE（总计 4KB 占满一页）；MMU 依次用 VPN[2]、VPN[1]、VPN[0] 查表并校验 V/R/W/X 权限位，拼上 Offset 得到物理地址。",
          "说明加速与异常处理机制：三级查表需多次访存，硬件靠 TLB 缓存热门映射，大内存场景还可启 2MB/1GB 巨页减少层级；若 PTE 无效则触发缺页中断，合法地址分配物理页补载，非法地址直接发 SIGSEGV。",
          "对比常见页面置换算法：OPT 是理论上限，FIFO 简单但存在 Belady 异常，LRU 利用时间局部性最贴合真实负载但硬件代价高，工程上常用 Clock 二次机会或 Linux Active/Inactive 双链表做近似 LRU。"
        ],
        example: "在做 rCore 操作系统实验时，每个进程创建新地址空间只分配一个 4KB 根页表帧，仅在 map 具体虚拟段时才逐级申请中间页表；写完映射后必须执行 sfence.vma 刷新 TLB，否则 CPU 仍会读到旧页表缓存导致访存错乱。"
      },
      knowledgePoints: {
        summary: "多级页表按需分配空间节省内存，SV39 将 39 位虚拟地址拆为 9+9+9 三级索引与 12 位页内偏移并靠 TLB 加速；物理内存不足时通过 LRU/Clock 等换页算法淘汰页面。",
        keyPoints: [
          "SV39 三级页表划分（RISC-V 64 位）：使用低 39 位有效虚拟地址（高 25 位须与第 38 位符号扩展一致），拆分为 VPN[2](9位) + VPN[1](9位) + VPN[0](9位) + Offset(12位)。12 位偏移对应 4KB 页大小；每级 9 位正好索引 2^9=512 个 8 字节页表项（PTE），单个页表节点恰好占满 512×8B=4KB（一页物理帧）。",
          "地址翻译与 TLB：MMU 从 satp 寄存器取根页表物理页号，依次用 VPN[2]→VPN[1]→VPN[0] 三次访存查 PTE 校验有效位（V）与读写执行权限（R/W/X/U），得到最终物理页号 PPN 后拼接 12 位 Offset 组成 56 位物理地址。因三次访存开销大，硬件引入 TLB 快表缓存热门 VPN→PPN 映射。",
          "为何必须用多级页表而非单级页表：若用单级页表覆盖 SV39 的 2^27 个页，每个进程无论用多少内存都要预占 2^27×8B = 1GB 连续页表内存；多级页表仅在访问到的虚拟区间才按需分配下级页表，极大节省内存。",
          "经典换页（页面置换）算法：① OPT（理想最优，淘汰最远才会被访问的页，仅作理论上限）；② FIFO（先入先出，实现简单但存在 Belady 异常——分给更多物理页帧反而缺页率上升）；③ LRU（淘汰最久未使用的页，利用时间局部性效果好，但精确维护代价高）；④ Clock / 二次机会算法（用硬件访问位 A 近似 LRU，Linux 内核采用 Active/Inactive 双链表变体维护近似 LRU）。"
        ],
        followUps: [
          "发生缺页中断（Page Fault）时操作系统会做什么？：陷入内核检查触发地址是否合法（在进程 VMA 内且权限匹配）：合法则分配物理页帧（内存满则触发换页淘汰），从磁盘/Swap 载入数据或清零匿名页，更新 PTE 并重新执行原指令；非法则向进程发 SIGSEGV（段错误）。",
          "大页（HugePage，如 SV39 支持 2MB/1GB 巨页）有什么作用？：在二级或一级页表直接设为叶子 PTE，减少页表层级与条目数，大幅提高 TLB 命中率，常用于数据库和 JVM 性能调优。"
        ],
        pitfalls: [
          "算错 SV39 每级页表大小（9 位 = 512 项 × 8 字节 = 4KB，正好一页，这是 9+9+9+12 设计的精妙所在）。",
          "混淆 Belady 异常只出现在 FIFO 等非栈式算法中，LRU 不会出现 Belady 异常。"
        ],
        codeOrDiagram: [
          "SV39 39位虚拟地址划分:",
          "+-----------+-----------+-----------+------------------+",
          "| VPN[2] 9b | VPN[1] 9b | VPN[0] 9b | Page Offset 12b  |",
          "+-----------+-----------+-----------+------------------+",
          "      |           |           |               |",
          "  satp->一级PTE -> 二级PTE -> 三级PTE(PPN) + Offset => 物理地址"
        ].join("\n")
      }
    },
    {
      id: "os-05",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "死锁产生的四个必要条件是什么？银行家算法如何避免死锁？实际工程中如何检测与预防死锁？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-8", "hl-16", "hl-17"],
      answer: {
        directAnswer: "死锁必须同时满足互斥、请求与保持、不可剥夺和循环等待四个条件，破坏任意一条即可预防。银行家算法在分配前先试探修改可用和需求矩阵，能找出覆盖全员的安全序列才放行；但因为业务无法预知最大需求且检测开销大，实际工程主要靠固定加锁顺序、超时 tryLock 退避和等待图死锁检测来防和治。",
        steps: [
          "明确死锁成因与银行家原理：四个条件缺一不可；银行家算法维护 Available、Max、Allocation、Need 四张表，每次申请先试探分配再跑安全性检查，只要存在至少一条安全序列就允许，否则回滚阻塞。",
          "点出银行家算法的工程局限：动态业务很难提前申报最大资源需求，且每次加锁都做 O(m·n^2) 安全性判定代价太高，因此通用后端和数据库很少直接照搬。",
          "给出工程防死锁与检测组合拳：首要按全局唯一主键升序加锁彻底打破循环等待；其次用 tryLock(timeout) 拿不到锁主动释放已持锁并随机退避；最后依靠系统检测兜底，例如 InnoDB 等待图主动回滚小事务、Java 用 jstack -l 抓死锁栈。"
        ],
        example: "在游戏双人交易或电商账户转账里，如果要同时锁用户 A 和用户 B，代码里统一按 `min(uidA, uidB)` 先加锁再锁较大 ID，就能以零额外架构成本彻底消灭双向转账互等死锁。"
      },
      knowledgePoints: {
        summary: "死锁需同时满足互斥、请求保持、不可剥夺和循环等待；银行家算法通过试探分配寻找安全序列避免死锁，工程中则以固定加锁顺序、超时锁和等待图检测为主。",
        keyPoints: [
          "死锁四个必要条件（缺一不可）：① 互斥（资源独占）；② 请求与保持（持有旧锁的同时阻塞申请新锁）；③ 不可剥夺（未主动释放前不能强行抢占）；④ 循环等待（进程间形成首尾相连的锁等待环）。",
          "银行家算法（死锁避免）：系统维护四张表——可用资源 Available、最大需求 Max、已分配 Allocation、尚需 Need（Max - Allocation）。当进程请求资源时，先做合法性检查，再试探性修改矩阵并执行「安全性算法」：循环寻找 Need <= Work 的进程模拟执行完并回收其 Allocation；若能找出覆盖所有进程的安全序列则允许分配，否则回滚试探并阻塞该进程。",
          "为何通用系统很少直接跑银行家算法：需要提前精确知晓每个进程全生命周期的最大资源需求（现实动态业务几乎不可能），且每次资源申请都要运行 O(m·n^2) 安全检查，运行时开销过高。",
          "工程落地防死锁与检测：① **按全局固定顺序加锁**（如按玩家 ID / 房间 ID 升序加锁，彻底破坏循环等待，成本最低最有效）；② **超时尝试锁**（tryLock(timeout) 拿不到立即释放已持有的锁并退避重试，破坏请求保持）；③ **死锁检测与恢复**（定期构造资源等待图 Wait-For Graph 判环，如 MySQL InnoDB 检测到死锁会主动回滚 undo 量最小的事务，Java 线上可用 jstack -l 快速抓取死锁线程栈）。"
        ],
        followUps: [
          "多锁业务中给锁加上自动超时释放（如 Redis 锁 TTL 过期），能根治死锁吗？有什么风险？：能避免永久卡死，但风险极大——若临界区业务尚未执行完锁就提前过期，其他线程会并发闯入破坏数据一致性，需要看门狗续期或乐观锁版本号校验兜底。",
          "处于不安全状态就一定会发生死锁吗？：不一定！安全状态一定不会死锁，而不安全状态只是“可能进入死锁”，取决于后续进程是否真的同时申请剩余最大需求。"
        ],
        pitfalls: [
          "混淆“安全序列唯一性”（安全序列可以不唯一，只要存在至少一条即可认为处于安全状态）。",
          "只背死锁四个条件，不结合具体代码/工程场景说出“固定加锁顺序 + tryLock 退避 + 监控检测”的落地组合。"
        ],
        codeOrDiagram: [
          "银行家算法安全性检查:",
          "Request_i <= Need_i 且 Request_i <= Available",
          "  -> 试探分配 (Available -= Req, Alloc += Req, Need -= Req)",
          "  -> 寻找安全序列: 反复挑 Need_k <= Work -> Work += Alloc_k",
          "  -> 全员完成? [是: 正式分配] / [否: 回滚并阻塞]"
        ].join("\n")
      }
    },
    {
      id: "os-06",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "详解 Linux IO 多路复用：select、poll、epoll 的底层实现原理、核心区别以及 LT 与 ET 触发模式。",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-19"],
      answer: {
        directAnswer: "select 和 poll 每次调用都要全量拷贝 fd 并 O(n) 轮询，区别仅是 poll 突破了默认 1024 上限；epoll 则用红黑树增量管 fd、靠网卡回调挂入就绪链表，O(1) 只取活跃事件，海量低活跃连接优势巨大。LT 有数据就持续通知，ET 仅变化通知一次且须配非阻塞循环读写。",
        steps: [
          "对比三者核心瓶颈：select 受 FD_SETSIZE=1024 限制且返回会覆写位图；poll 解除数量限制但仍需全量拷贝和 O(n) 扫描；epoll 拆分 epoll_ctl 和 epoll_wait，避免重复拷贝全集。",
          "讲透 epoll 内部机制与常见误区：eventpoll 内部靠红黑树存全量监听 fd，靠 ep_poll_callback 回调将就绪 fd 链入 rdllist；注意 epoll_wait 是通过 copy_to_user 拷贝就绪数组，并没有用 mmap 共享内存。",
          "权衡 LT/ET 与适用边界：LT 编程安全不易漏数据，ET 减少系统调用但必须把 socket 设为 O_NONBLOCK 并循环读到 EAGAIN；如果连接数很少且几乎全量持续活跃，select/poll 反而可能因少一次树维护更轻。"
        ],
        example: "像 Nginx 和 Redis 的事件循环在大规模长连接下都基于 epoll 构建：Nginx 在高吞吐场景常用 ET 模式配非阻塞 socket 循环读尽缓冲区，避免同一事件被反复唤醒浪费 CPU。"
      },
      knowledgePoints: {
        summary: "select/poll 依赖全量拷贝与 O(n) 轮询，连接数大时性能骤降；epoll 用红黑树增量管理 fd 并靠回调机制写入就绪链表，实现 O(1) 获取活跃事件，是高并发网络库基石。",
        keyPoints: [
          "select：使用固定长度 fd_set 位图（默认上限 FD_SETSIZE=1024），每次调用都需将全量监听集合从用户态拷贝到内核态，内核 O(n) 轮询检测就绪状态，返回后用户态还要再 O(n) 遍历找出就绪 fd，且返回会覆盖原位图需每次重置。",
          "poll：将位图改为用户传入的 pollfd 结构体数组，突破了 1024 个文件描述符的数量上限，且分离了 events（关注事件）与 revents（返回事件）；但本质仍是全量用户/内核拷贝 + O(n) 线性扫描。",
          "epoll 三大原语与数据结构：epoll_create 在内核创建 eventpoll 对象，内部维护一棵**红黑树**（epoll_ctl O(log n) 增删改监听 fd，无需每次重复拷贝）和一个**就绪双向链表**（rdllist）；网卡收到数据触发软中断回调，内核主动把就绪 fd 挂入 rdllist，epoll_wait 只需 O(1) 检查链表非空并仅拷贝就绪事件回用户态。",
          "LT（水平触发）vs ET（边缘触发）：LT（默认，select/poll 均属此类）只要缓冲区还有未读数据，下次 epoll_wait 就会持续通知，编程安全；ET 仅在缓冲区从无到有或新数据到达时通知一次，减少系统调用次数，但必须配合**非阻塞 socket** 循环 read/write 直到返回 EAGAIN/EWOULDBLOCK，否则会丢失剩余数据导致饥饿。"
        ],
        followUps: [
          "是不是任何场景下 epoll 都比 select/poll 快？：不是！当连接总数很少且绝大多数连接持续活跃（如几十个满负载长连接）时，select/poll 线性扫描很短，反而省去了 epoll 红黑树维护与回调注册开销；epoll 的优势在于「海量连接 + 低活跃度」（C10K/C100K）。",
          "epoll 底层真的用了 mmap 零拷贝在用户态和内核态之间共享事件数组吗？：这是一个常见网络谣言！Linux 内核 epoll_wait 实际是通过 __put_user / copy_to_user 将就绪事件从内核拷贝到用户传入的 events 数组，并没有使用 mmap。"
        ],
        pitfalls: [
          "人云亦云说出“epoll 使用了 mmap 共享内存避免拷贝”（源码证实为误传，纠正这一点在面试中极具加分效果）。",
          "使用 ET 模式时忘记将 socket 设为非阻塞（O_NONBLOCK），导致循环 read 到无数据时永久阻塞整个事件循环线程。"
        ],
        codeOrDiagram: [
          "epoll 内核结构 (eventpoll):",
          "  epoll_ctl(ADD/DEL) --> [红黑树 rbr: 存全量监听 fd, O(logN)]",
          "                              |",
          "  网卡中断回调(ep_poll_callback) 将就绪 fd 挂入:",
          "                         [就绪双向链表 rdllist] --> epoll_wait() O(1) 仅取活跃fd"
        ].join("\n")
      }
    },
    {
      id: "os-07",
      topicId: "os-linux",
      subtopic: "操作系统与底层原理",
      question: "x86 与 ARM 指令集架构有哪些核心差异？一个可执行程序在 x86 上能跑而在 ARM 上不能跑，可能有哪些原因？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-37"],
      answer: {
        directAnswer: "x86 是复杂指令集且采用强内存序，ARM 是精简指令集、定长高能效但属弱内存序。程序在 x86 正常到 ARM 跑不通，通常查四层：原生机器码不兼容、JNI/CGO 本地 .so 或容器镜像缺 ARM 版、用了 SSE/AVX 专属指令，以及弱内存序或默认 char 符号位引发的隐蔽 Bug。",
        steps: [
          "先讲指令集与内存模型本质差异：x86-64（CISC）允许指令直接操作内存且遵循 TSO 强内存序；ARM64（RISC）采用 Load/Store 架构与 32 位定长指令，读写重排更激进，无锁并发必须显式加内存屏障。",
          "按表层到深层定位跨架构失败原因：第一层是 ELF 机器码不兼容直接报 Exec format error；第二层是 Java/Python/Docker 看似跨平台，但内部打包了仅支持 amd64 的原生 .so 或镜像层。",
          "补充编译细节与解决路径：排查 SSE/AVX 专属指令未替换 NEON、C/C++ 中 char 在 ARM 默认 unsigned 以及无锁代码的内存序问题；临时验证可用 Rosetta 2/QEMU，生产必须用交叉编译或 docker buildx 构建原生多架构产物。"
        ],
        example: "之前在 Apple Silicon Mac 或 ARM 云主机拉取旧 Docker 镜像运行 Java 服务时，应用启动报 UnsatisfiedLinkError，用 `file` 和 `readelf -h` 一查发现 Jar 包里打的 Netty epoll 或 RocksDB `.so` 只有 x86_64 版本，重新引入 aarch64 classifier 并用 `docker buildx` 构建多架构镜像后解决。"
      },
      knowledgePoints: {
        summary: "x86（CISC）指令复杂且强内存序，ARM（RISC）指令定长、能效比高但弱内存序；跨架构跑不通通常由机器码不兼容、本地依赖库缺失、硬件指令差异或内存序 Bug 引起。",
        keyPoints: [
          "架构核心差异：x86-64 属于 CISC（复杂指令集），变长指令编码（1~15B）、允许指令直接运算内存操作数，采用强内存模型（TSO，仅允许 Store-Load 重排）；ARM64（AArch64）属于 RISC（精简指令集），固定 32 位指令长度、Load/Store 架构、通用寄存器更多（31 个），功耗和能效比突出，但采用弱内存模型（允许更多读写重排，需显式内存屏障）。",
          "原因一（机器码直接不兼容）：C/C++/Go/Rust 等原生编译产物包含特定架构的机器指令（ELF Machine 为 x86_64），ARM CPU 指令译码器完全无法识别，直接报 Exec format error。",
          "原因二（跨平台语言的本地依赖库缺失）：Java/Python 虽然字节码跨平台，但项目通过 JNI/CGO/C 扩展调用了仅编译为 amd64 版本的 .so 动态链接库，或容器镜像未构建 linux/arm64 多架构版本（docker buildx）。",
          "原因三（底层指令、内存序与 ABI 差异）：代码中内联了 x86 专属 SIMD 指令（SSE/AVX 而未适配 ARM NEON）；高并发无锁代码未正确加内存屏障，在 x86 强内存序下侥幸正常，到 ARM 弱内存序下暴露可见性/乱序 Bug；以及 C/C++ 中 char 在 x86 默认 signed 而 ARM 默认 unsigned 等细节差异。"
        ],
        followUps: [
          "在 ARM 机器（如 Apple Silicon Mac 或华为鲲鹏）上如何临时运行 x86 程序或容器？：可通过二进制翻译/仿真层，例如 macOS 的 Rosetta 2 或 Linux 的 QEMU user-mode（binfmt_misc），但会带来性能损耗；生产环境应通过交叉编译或 CI 多架构构建原生 ARM 产物。",
          "为什么现在云厂商（AWS Graviton、阿里倚天）大力推广 ARM 服务器？：在相同机柜功耗和成本下，ARM 处理器能提供更多物理核心与更高每瓦性能，特别适合高并发无状态 Web/微服务集群。"
        ],
        pitfalls: [
          "回答跨架构问题时只说“指令集不一样”，对于 Java/Python/Docker 等常见业务没有想到 JNI `.so` 动态库与多架构镜像问题。",
          "忽略 ARM 弱内存模型导致并发无锁程序出现隐蔽 Bug 这一深层原因。"
        ],
        codeOrDiagram: [
          "x86 正常 -> ARM 失败排查清单:",
          "  1. file binary / readelf -h  -> 检查 ELF 架构是否为 aarch64",
          "  2. ldd binary / jar内.so     -> 检查 JNI/CGO 依赖库架构匹配",
          "  3. 代码/编译选项             -> 排查 SSE/AVX 专属指令、signed char、原子内存屏障"
        ].join("\n")
      }
    },
    {
      id: "os-08",
      topicId: "os-linux",
      subtopic: "Linux 实战命令与运维",
      question: "Linux 线上文件与日志排查高频命令：如何按名找文件、按内容搜文件、按时间段提取关键字日志、统计行数与实时看日志？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-16", "hl-23", "hl-33", "hl-35"],
      answer: {
        directAnswer: "这五个线上排障场景靠 find、grep、awk、wc 和 tail -F 就能搞定：按名找文件用 `find -name`，搜内容行号用 `grep -rn`，按时间段截日志首选 awk 区间比较防 sed 精准时间戳缺失漏截，行数用 `wc -l`，实时看轮转日志用 `tail -F`。",
        steps: [
          "定位文件与关键字上下文：找文件用 `find . -iname \"*abc*\"`，搜内容用 `grep -rn -C 5 \"ERROR\" .` 同时带上前后 5 行堆栈；只看命中文件名加 `-l`。",
          "稳健提取时间段日志：相比 `sed -n '/t1/,/t2/p'` 在缺少精确起止时间行时会输出空或截到末尾，用 `awk '$0 >= \"t1\" && $0 <= \"t2\" && /keyword/' app.log` 更安全可靠。",
          "统计与大日志安全查看：行数统计用 `wc -l` 或管道配 `sort | uniq -c | sort -nr` 聚合 TopN；实时看日志遇到按天切割必须用 `tail -F` 按文件名重试；几十 GB 大文件用 `less` 禁止 `cat`/`vim` 防爆内存。"
        ],
        example: "线上排查 10 点到 11 点的支付超时报错，我会直接跑 `awk '$0 >= \"2024-08-26 10:00:00\" && $0 <= \"2024-08-26 11:00:00\" && /PayTimeout/' app.log | wc -l` 先看爆发量级，再用 `tail -F app.log | grep --line-buffered \"ERROR\"` 持续观察恢复情况。"
      },
      knowledgePoints: {
        summary: "熟练组合 find、grep、sed/awk、wc 和 tail -F 即可覆盖 90% 线上日志定位需求，按时间段截日志时优先注意起止时间戳精确匹配失败的边界坑。",
        keyPoints: [
          "按文件名递归查找：`find . -name \"ABC\"`（不区分大小写用 `-iname`，限定普通文件加 `-type f`，配合 `-mtime +7` 找 7 天前旧日志）。",
          "按文本内容递归查找文件：`grep -rn \"ABC\" .`（`-r` 递归，`-n` 显示行号；仅输出匹配的文件路径用 `-rl`，查报错上下 5 行上下文用 `grep -n -C 5 \"ERROR\" app.log`）。",
          "按时间段提取含特定 keyword 的日志：`sed -n '/2024-08-26 10:00/,/2024-08-26 11:00/p' app.log | grep \"keyword\"`。工程更稳健的写法是用 awk 字符串比较：`awk '$0 >= \"2024-08-26 10:00:00\" && $0 <= \"2024-08-26 11:00:00\" && /keyword/' app.log`，即使日志中恰好没有 10:00 这一秒的记录也不会漏截。",
          "行数统计与实时追踪：统计行数用 `wc -l app.log`（结合管道统计某报错次数 `grep -c \"ERROR\" app.log`）；实时看日志用 `tail -f app.log`（日志会按天 rotate 切割时改用 `tail -F`，按文件名自动重新打开新文件）；大文件检索优先用 `less` 而不是 `cat`/`vim` 防爆内存。"
        ],
        followUps: [
          "tail -f 和 tail -F 有什么区别？：-f 追踪的是文件描述符（inode），日志滚动重命名后新日志写进新 inode 就看不到了；-F 等价于 --follow=name --retry，日志轮转切割或文件重建后仍能持续跟踪。",
          "如何快速统计 Nginx 访问日志中请求次数 Top 10 的来源 IP？：`awk '{print $1}' access.log | sort | uniq -c | sort -nr | head -n 10`。"
        ],
        pitfalls: [
          "使用 `sed -n '/t1/,/t2/p'` 时未意识到：如果日志里根本不存在完全匹配 t1 的行，sed 会输出空；若没有 t2 则会一直输出到文件末尾。",
          "在线上对几十 GB 的日志文件直接运行 `vim` 或 `cat`，导致机器内存飙升或终端刷屏卡死。"
        ],
        codeOrDiagram: [
          "find . -type f -name \"ABC\"                           # 递归按名找文件",
          "grep -rn --color=auto \"ABC\" .                        # 递归搜文本及行号",
          "sed -n '/10:00/,/11:00/p' app.log | grep \"ERR\"       # sed 按时间段过滤",
          "awk '$0>=\"10:00\" && $0<=\"11:00\" && /ERR/' app.log    # awk 稳健区间过滤",
          "wc -l app.log  |  tail -F app.log                    # 统计行数 / 轮转追踪"
        ].join("\n")
      }
    },
    {
      id: "os-09",
      topicId: "os-linux",
      subtopic: "Linux 实战命令与运维",
      question: "Linux 端口占用排查（含 netstat 权限问题）、CPU/内存/磁盘资源监控，以及 tcpdump 抓包与路由查看如何实操？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-15", "hl-24", "hl-25", "hl-26", "hl-37"],
      answer: {
        directAnswer: "查端口首选 `sudo ss -tulnp` 或 `lsof -i :port`，必须 sudo 是因普通用户无权读他进程 `/proc` 会导致 `netstat -p` 进程列显示横杠。资源监控依次看 top、free 的 available 列、df -h/-i 与 iostat；抓包用带过滤条件和 `-nn -w` 的 tcpdump，路由看 `ip route`。",
        steps: [
          "端口与进程快速绑定：`ss -tulnp | grep 8080` 走 Netlink 比 netstat 更快，遇到 `PID/Program name` 显示 `-` 时立即用 `sudo` 提权解决 `/proc` 权限限制。",
          "分层诊断 CPU、内存与磁盘瓶颈：CPU 用 `top` 按 `1` 看多核、用 `top -Hp <pid>` 揪出高耗线程；内存看 `free -h` 的 `available` 而非被 PageCache 占用的 `free`；磁盘同时查 `df -h` 容量、`df -i` inode 和 `iostat -xz 1` 的 %util/await。",
          "精准网络抓包与路由校验：抓包必须限定网卡、主机和端口，例如 `tcpdump -i any host 1.2.3.4 and port 443 -nn -w cap.pcap`，`-nn` 禁反解析防终端卡死；查路由表用 `ip route show` 或 `route -n`。"
        ],
        example: "曾遇到磁盘 `df -h` 报 100% 但 `du -sh /*` 只占一半的线上告警，立刻用 `lsof | grep deleted` 找到某服务仍握着已被 `rm` 的 40GB 日志句柄，优雅重启释放 FD 后磁盘瞬间恢复正常。"
      },
      knowledgePoints: {
        summary: "查端口用 ss/lsof/netstat（看他进程 PID 需 root 权限），查负载用 top/free/df/iostat，查网络包与路由用 tcpdump 和 ip route。",
        keyPoints: [
          "端口占用排查：`ss -tulnp | grep 8080`（推荐，直接经 Netlink 读内核套接字表，万级连接下比 netstat 快得多）、`lsof -i :8080`、`netstat -tulnp`。**netstat 权限坑**：普通用户运行 `netstat -p` 时无权读取其他用户进程的 `/proc/<pid>/fd`，导致 `PID/Program name` 列显示 `-`，需用 `sudo` 提权。",
          "CPU、内存与磁盘监控：① CPU/进程：`top`（按 `P` 依 CPU 排序、`M` 依内存排序、`1` 展开多核、`H` 查单进程高 CPU 线程）、`ps aux`、`vmstat 1`；② 内存：`free -h`（判断可用内存看 `available` 而非 `free`，因为 `buff/cache` 随时可回收）；③ 磁盘：`df -h` 查分区容量（配合 `df -i` 排查 inode 耗尽导致“有空间却写不进”）、`du -sh *` 定位大目录、`iostat -xz 1` 看磁盘 %util 与 await 延迟。",
          "网络抓包与路由：`tcpdump -i eth0 port 80 -nn -w out.pcap`（`-nn` 禁用域名与服务名反解析防刷屏卡顿，`-w` 保存原包供 Wireshark 图形化分析，可组合 `host` / `and` / `tcp[tcpflags]` 精准过滤）；查路由表用 `ip route show` 或 `route -n`。"
        ],
        followUps: [
          "服务器磁盘 `df -h` 显示 100%，但用 `du -sh /*` 统计总大小却远小于磁盘容量，怎么回事？：典型场景是某进程正打开着一个已被 `rm` 删除的大日志文件，磁盘块直到进程关闭 FD 才真正释放；用 `lsof | grep deleted` 找出对应 PID，清空或优雅重启进程即可释放。",
          "top 中 Load Average 三个数字代表什么，多少算异常？：分别代表过去 1 分钟、5 分钟、15 分钟处于可运行（R）及不可中断睡眠（D，通常等磁盘 I/O）状态的平均任务数；持续高于 CPU 逻辑核心数即说明系统开始排队过载。"
        ],
        pitfalls: [
          "看到 `free -h` 中 `free` 列只剩几十 MB 就惊慌内存泄漏（Linux 会把空闲内存拿去做 PageCache，真正余量看 `available`）。",
          "在线上直接跑无过滤条件的 `tcpdump`，海量流量瞬间打满 SSH 终端甚至加重网卡丢包。"
        ],
        codeOrDiagram: [
          "sudo ss -tulnp | grep :8080          # 查端口与进程 (netstat -p 需sudo)",
          "top -Hp <pid>                        # 定位进程内最耗 CPU 的线程 TID",
          "free -h  /  df -h  /  df -i          # 查 available 内存 / 磁盘 / inode",
          "iostat -xz 1                         # 查磁盘 I/O 繁忙度与延迟",
          "tcpdump -i any host 1.2.3.4 and port 443 -nn -w cap.pcap",
          "ip route show  (或 route -n)          # 查看内核路由表"
        ].join("\n")
      }
    },
    {
      id: "os-10",
      topicId: "os-linux",
      subtopic: "Linux 实战命令与运维",
      question: "Linux 运维基础（软链接、权限 chmod、环境变量、用户组、时间、Shell、Vim、文件传输）与 Email 正则如何写？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-15", "hl-18", "hl-23", "hl-33", "hl-37"],
      answer: {
        directAnswer: "软链接 `ln -s` 有独立 inode 存路径，删源文件变死链；`chmod 755` 按 r4/w2/x1 控权；`export` 仅当前及子进程生效，持久化写 `~/.bashrc` 再 `source`；传文件常用 `scp`/`rsync`。Email 正则写 `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$`。",
        steps: [
          "文件系统与用户权限管理：区分软链接与共享 inode 的硬链接，用 `groupadd`/`useradd`/`usermod -aG` 做用户组隔离，配合 `chmod` 控权；集群时间统一走 chrony/NTP，临时查改用 `date` 和 `timedatectl`。",
          "环境作用域、脚本与高效传输：执行脚本时 `./run.sh` 启子 Shell 不影响当前环境变量，而 `source run.sh` 在当前 Shell 生效；Vim 普通模式熟用 `yy/p/dd/u`，跨机拷贝小文件用 `scp`，大目录增量同步用 `rsync -avz`。",
          "写出安全严谨的 Email 正则：用 `^...$` 锁住整串匹配、转义域名中的 `\\.` 防止匹配任意字符，同时避免嵌套量词（如 `([a-z]+)+`）以防恶意超长字符串触发 ReDoS 回溯打满 CPU。"
        ],
        example: "发版切版本时常把 `/opt/app` 做成指向 `/opt/app-v2.1` 的软链接实现原子切流；同步静态资源到测试机用 `rsync -avz --progress dist/ deploy@host:/srv/web/` 支持断点续传，比全量 `scp` 快很多。"
      },
      knowledgePoints: {
        summary: "掌握软硬链接 inode 区别、八进制权限、环境变量作用域、常用运维命令（useradd/date/scp/vim）及严谨的 Email 正则表达式写法。",
        keyPoints: [
          "软链接原理与权限：软链接 `ln -s target link` 创建独立 inode，数据块仅存目标路径字符串，支持跨文件系统与目录，删源文件则变死链；硬链接与原文件共享同一 inode。权限 `chmod 755 file` 按 r=4/w=2/x=1 分别控制所有者（u）、所属组（g）、其他人（o）。",
          "环境变量：`export PATH=$PATH:/opt/bin` 仅对当前 Shell 及后续派生的子进程生效；持久化需写入 `~/.bashrc`（当前用户）或 `/etc/profile`（全局）并执行 `source` 生效。",
          "用户组、时间与 Shell 脚本：用户/组用于权限隔离，通过 `groupadd dev`、`useradd -m -g dev alice`、`usermod -aG sudo alice` 管理；查看与修改时间用 `date`、`timedatectl set-time`（生产集群统一开 chrony/NTP 对时）；Shell 脚本首行写 `#!/usr/bin/env bash`，赋予 `chmod +x run.sh` 后通过 `./run.sh` 执行。",
          "Vim 与跨机传输：Vim 普通模式下 `yy` 复制当前行（`nyy` 复制 n 行）、`p` 粘贴、`dd` 删除行、`u` 撤销；跨机传输用 `scp -r local user@host:/dir`、`rsync -avz --progress`（支持增量与断点续传）或交互式 `sftp`。",
          "Email 正则匹配：通用实用写法 `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$`，依次校验锚点开头、本地用户名部分、`@` 分隔符、多级域名、点号与至少 2 位顶级域名及结尾锚点。"
        ],
        followUps: [
          "用 `source script.sh` 和 `./script.sh` 运行脚本有什么区别？：`./script.sh` 会 fork 子 Shell 执行，脚本里 `export` 或 `cd` 不影响当前终端；`source`（或 `.`）直接在当前 Shell 进程中执行，变量和目录变更会留存。",
          "Email 正则写得过于宽松（如 `.+@.+`）或盲目用复杂回溯正则会有什么问题？：过宽会放行非法格式（含空格、双 `@`）；嵌套量词（如 `([a-zA-Z0-9]+)+`）遇到恶意超长输入会触发正则回溯爆炸（ReDoS）打满 CPU。"
        ],
        pitfalls: [
          "给已删除源文件的软链接赋予“还能读到原数据”的错误认识（能读到原数据的是硬链接，因为 inode 引用计数未归零）。",
          "写 Email 正则忘记转义域名中的点号 `\\.`（未转义的 `.` 会匹配任意字符）或漏写首尾锚点 `^...$` 导致部分子串误匹配。"
        ],
        codeOrDiagram: [
          "ln -s /data/app /opt/app        # 软链接 (独立inode, 存路径)",
          "chmod 755 deploy.sh             # rwx r-x r-x",
          "export JAVA_HOME=/usr/lib/jvm   # 当前及子进程生效",
          "scp -P 22 a.tar.gz root@ip:/tmp # 跨机安全拷贝",
          "Email 正则: ^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\\.[a-zA-Z]{2,}$"
        ].join("\n")
      }
    },
    {
      id: "os-11",
      topicId: "os-linux",
      subtopic: "Git 与云原生",
      question: "Git 进阶实战：如何把另一分支的单个 commit 拉到当前分支？git pull 与 git rebase 有何区别？git submodule 怎么用？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-16", "hl-35"],
      answer: {
        directAnswer: "跨分支挑单提交用 `git cherry-pick <hash>`。`git pull` 默认 fetch 加 merge 保留分叉历史；`git rebase` 改写基点形成直线历史，但会变 hash，严禁对公共分支使用。`git submodule` 通过在主仓锁定子仓固定 commit SHA 来嵌套管理子仓库。",
        steps: [
          "单提交移植与冲突处理：执行 `git cherry-pick <hash>` 在当前分支重放对应 diff 并生成新 hash，遇冲突解完后 `git add` 接 `git cherry-pick --continue`，想放弃则 `--abort`。",
          "理清 pull、merge 与 rebase 边界：个人特性分支同步主干推荐 `git pull --rebase` 保持提交线整洁；公共共享分支严禁 rebase 和 force push，线上回滚已推提交优先用 `git revert` 生成反向提交而非 `reset --hard`。",
          "掌握 submodule 完整生命周期：添加用 `git submodule add <url> <path>`，克隆带子模块仓库加 `--recurse-submodules`，如果普通克隆完发现子目录为空，补跑 `git submodule update --init --recursive` 即可拉齐。"
        ],
        example: "线上 release 分支发现支付 NPE，在 main 修完合入后直接 `git checkout release && git cherry-pick <fix-sha>` 精准同步该修复而不带入其他未测试特性；万一本地误操作 rebase 丢提交，通过 `git reflog` 找回旧 HEAD 即可恢复。"
      },
      knowledgePoints: {
        summary: "跨分支挑单个提交用 git cherry-pick；pull 默认 fetch+merge 保留分叉，rebase 改写基点成线性历史（禁止对公共分支使用）；submodule 通过记录固定 commit SHA 嵌套管理子仓库。",
        keyPoints: [
          "单提交移植（git cherry-pick）：`git cherry-pick <commit-hash>` 会提取指定提交的 diff 并在当前分支顶端生成一个内容相同但 hash 全新的 commit，常用于将 hotfix 同步到多版本分支；遇冲突解决后 `git add` 再 `git cherry-pick --continue`（放弃用 `--abort`）。",
          "git pull vs git rebase：`git pull` 默认等价于 `git fetch + git merge`，把远程分支合并进来并产生一条分叉 Merge Commit，完整保留时间线；`git rebase <branch>` 把当前分支的新提交逐个“摘下”并重新应用到目标分支最新节点之后，提交历史呈一条整洁直线（`git pull --rebase` 可避免无意义的本地合并节点）。",
          "rebase 黄金法则：绝不对已经 push 到公共共享分支（如 main/develop）且被他人拉取过的提交执行 rebase，因为 rebase 会改写 commit hash，强制覆盖远端会搞乱全员历史。",
          "git submodule 用法：在一个主仓库中嵌入其他独立 Git 仓库，主仓库只记录子仓库的远程 URL（`.gitmodules`）与锁定的 commit hash。核心命令：添加 `git submodule add <url> <path>`；首次克隆含子模块项目 `git clone --recurse-submodules <url>`；拉取或初始化已有项目的子模块 `git submodule update --init --recursive`。"
        ],
        followUps: [
          "git revert 和 git reset --hard 回滚代码有何区别？：reset 会移动分支指针直接抹去后续提交历史，适合仅在本地未推送的回退；revert 会生成一个“反向抵消改动”的新 commit，不改写历史，适合已推送公共分支的安全回滚。",
          "不小心执行了错误的 reset 或 rebase 丢了提交怎么救回来？：用 `git reflog` 查找 HEAD 历史操作记录对应的旧 commit hash，再 `git reset --hard <hash>` 或 `git checkout -b rescue <hash>` 即可找回。"
        ],
        pitfalls: [
          "误以为 `git pull` 只拉取不合并（只拉取不改工作区的是 `git fetch`）。",
          "克隆带 submodule 的项目后发现子目录为空，忘记执行 `git submodule update --init --recursive`。"
        ],
        codeOrDiagram: [
          "cherry-pick:  git cherry-pick <hash>          # 挑单个提交到当前分支",
          "pull (merge): A--B--C (remote)  \\             # 保留分叉, 生成 Merge Commit",
          "                  \\--D (local)  --M",
          "rebase:       A--B--C--D'                     # 变基重放, 线性历史(hash变化)",
          "submodule:    git submodule update --init --recursive"
        ].join("\n")
      }
    },
    {
      id: "os-12",
      topicId: "os-linux",
      subtopic: "Git 与云原生",
      question: "Docker 与 Kubernetes 是什么关系？简述容器隔离底层原理及 K8s 线上故障的排查诊断思路。",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-20", "hl-23", "hl-29", "hl-36"],
      answer: {
        directAnswer: "Docker 负责单机打包隔离，底层靠 Namespace、Cgroups 和 OverlayFS；K8s 负责多节点调度编排、服务发现与自愈，两者是上下游协作而非替代。K8s 线上排障按 `get → describe → logs --previous → exec` 四步定位 Pending、CrashLoop 或 OOMKilled。",
        steps: [
          "讲清容器底层与两者分工：容器本质是受限的宿主机进程，由 Namespace 隔离 PID/网络/文件系统、Cgroups 管控 CPU/内存；Docker 管单机构建交付，K8s 管跨节点 Deployment、Service、HPA 与探针自愈。",
          "按四步法快速定位 K8s Pod 异常：先 `kubectl get pods -o wide` 识别 Pending、ImagePullBackOff、CrashLoopBackOff 或 OOMKilled；再 `kubectl describe pod` 看底部 Events 查清调度、挂载或探针失败原因。",
          "还原崩溃现场与探针/OOM 细节：反复重启时必须用 `kubectl logs <pod> --previous` 看上次退出前的堆栈，必要时 `kubectl exec` 进容器排查；区分 Readiness 失败仅摘流量、Liveness 失败才会重启，Exit Code 137 多为触达 limits.memory 触发 OOMKilled。"
        ],
        example: "线上遇到 Java Pod 隔几小时就 CrashLoopBackOff，先 `kubectl describe pod` 看到 Last State 是 OOMKilled（Exit Code 137），结合 `kubectl logs --previous` 确认 JVM 未配 `-XX:MaxRAMPercentage` 按宿主机内存申请堆导致踩爆 Cgroups 限额，调小堆占比并加 HeapDump 钩子后彻底稳定。"
      },
      knowledgePoints: {
        summary: "Docker 负责单机应用标准化打包与隔离运行，Kubernetes 负责多节点集群的容器编排、自愈与弹性伸缩；K8s 排障遵循 get→describe→logs→exec 四步闭环。",
        keyPoints: [
          "Docker 底层原理与定位：容器本质是受隔离的特殊宿主机进程，依赖 Linux **Namespace**（隔离 PID/网络/挂载点/主机名视图）、**Cgroups**（限制 CPU/内存配额）和 **UnionFS/OverlayFS**（分层只读镜像 + 顶层可写层），解决单机环境一致性与轻量虚拟化问题。",
          "Docker 与 K8s 关系：Docker 管单机容器构建与运行，K8s 是集群级容器编排系统，负责把海量容器以 Pod 为单位调度到多台物理机上，提供滚动发布（Deployment）、服务发现与负载均衡（Service/Ingress）、健康自愈与自动扩缩容（HPA）。注意 K8s 1.24+ 已移除 dockershim，通过标准 CRI 接口直接对接 containerd，但仍完全兼容 Docker 构建的 OCI 镜像。",
          "K8s 线上故障排查四板斧：① `kubectl get pods -A -o wide` 观察异常状态（Pending 调度阻塞、ImagePullBackOff 镜像拉取失败、CrashLoopBackOff 启动即崩溃、OOMKilled 内存超限被杀）；② `kubectl describe pod <pod>` 重点看底部 Events（节点资源不足、健康探针 Liveness/Readiness 失败、挂载卷失败）；③ `kubectl logs <pod> --previous` 查看崩溃重启前最后一次标准输出；④ `kubectl exec -it <pod> -- sh` 进容器排查网络/进程，配合宿主机 `dmesg` 确认 exit code 137（OOM）。"
        ],
        followUps: [
          "K8s 中 LivenessProbe（存活探针）和 ReadinessProbe（就绪探针）有什么区别？：Readiness 失败会把 Pod 从 Service 后端 Endpoints 摘除（停止导流但不重启，适合预热或依赖抖动）；Liveness 失败则会触发 kubelet 杀掉并重启容器（用于拉起死锁僵死进程）。",
          "容器里发生 OOMKilled（Exit Code 137）怎么定位和修复？：通常是容器内存使用触及 Deployment 中 `resources.limits.memory` 被 Cgroups OOM Killer 强杀；对于 Java 应用要确认 JVM `-XX:MaxRAMPercentage` 感知容器配额，并用堆转储分析是否存在内存泄漏。"
        ],
        pitfalls: [
          "把 Docker 和 K8s 当成替代竞争关系（实为上下游协作：OCI 镜像构建运行 vs 分布式集群编排）。",
          "Pod 不断重启时直接 `kubectl logs` 只看到刚启动的空日志，忘记加 `--previous` 查看上一次崩溃现场。"
        ],
        codeOrDiagram: [
          "K8s 线上排障标准流:",
          "  kubectl get pods -o wide            # 看状态 (Pending/CrashLoop/OOMKilled)",
          "  kubectl describe pod <name>         # 查 Events (调度/探针/镜像/挂载错误)",
          "  kubectl logs <name> --previous      # 看上次崩溃退出的完整堆栈日志",
          "  kubectl exec -it <name> -- sh       # 进入容器验证连通性/进程/文件"
        ].join("\n")
      }
    },
    {
      id: "os-13",
      topicId: "os-linux",
      subtopic: "Git 与云原生",
      question: "CI/CD 流水线如何实现自动修正代码风格以及测试环境的自动化刷数据？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-16"],
      answer: {
        directAnswer: "代码风格治理我主张“本地提交前增量自动修 + CI 门禁强校验”，本地用 Husky 加 lint-staged 只格式化变更文件，CI 默认只读校验阻断合入，若需自动修则由 Bot 回推 MR 分支重走评审和单测；测试环境刷数据则在 CD 部署后置阶段或定时流水线中跑幂等造数脚本，同时用凭据隔离和目标库白名单守住绝不误刷生产库的红线。",
        steps: [
          "设计双层代码风格自动修复流：本地 `pre-commit` 对暂存区增量跑 ESLint/Prettier/gofmt/Spotless，避免全仓刷格式污染 `git blame`；CI 侧做最终门禁，绝不在合入主干时静默改写未经评审的代码。",
          "落地测试环境自动化刷数机制：把数据清理、脱敏同步和基线造数脚本版本化放进仓库，在部署完测试环境后的 Post-Deploy Stage 或每日定时 Pipeline 自动触发，确保可重复执行且幂等。",
          "守好数据隔离与可观测底线：CI Runner 仅注入测试库凭证、脚本启动先强校验 DB Host 与库名白名单，造数方式上把“直接 SQL 批量造历史态”和“调业务接口造主链路态”结合使用并输出执行报告告警。"
        ],
        example: "在测开实习搭建 GitLab CI 回归流水线时，我们在 Deploy-Test 之后加了 `seed-test-data` Job：先校验 `ENV == staging` 白名单，再调幂等 Python 脚本重置固定测试账号和订单基线，随后自动触发 pytest 接口回归，把每次回归前手动造数 20 分钟压到 30 秒。"
      },
      knowledgePoints: {
        summary: "代码风格治理应“本地提交前自动修 + CI 阶段强校验阻断”；测试环境刷数据通过 CI/CD 流水线钩子执行幂等造数脚本，并与生产凭据严格物理隔离。",
        keyPoints: [
          "CI/CD 标准流水线阶段：Git Push / Merge Request 触发 Webhook → 代码拉取 → 静态检查与风格校验 → 编译构建与单元测试 → 产物镜像打包 → 部署测试环境并跑接口/E2E 自动化测试 → 审批后灰度发布生产。",
          "自动修正代码风格实践：采用「本地预修 + CI 门禁」双层机制——① 本地通过 Git `pre-commit`（如 Husky + lint-staged）对暂存区增量运行 `Prettier`/`ESLint --fix`/`gofmt`/`Spotless`；② CI 流水线默认运行只读 Check（不通过直接阻断合入），若团队需要自动修复，则配置专用 Bot Job 对 MR 分支执行格式化并回推一条新 commit，避免静默改写主分支导致代码评审基线错乱。",
          "测试环境自动化刷数据（数据准备与清洗）：在 CI/CD 中配置定时任务（Scheduled Pipeline）或部署后置阶段（Post-Deploy Job），执行版本化、可重入（幂等）的造数脚本（如 Python/Go 调用业务 API 或 Flyway/Liquibase 执行测试 SQL），完成脏数据清理、敏感字段脱敏同步以及固定测试基线账号/场景数据的重建。",
          "工程安全底线：刷数流水线必须通过环境隔离变量（禁止挂载生产 DB 凭据与公网写权限）、执行前校验目标库名白名单，并输出造数报告与失败告警，防止测试脚本误刷线上库。"
        ],
        followUps: [
          "为什么 CI 里通常建议“检查失败报错”而不是“在合并时静默自动修改代码”？：静默修改会导致开发者本地分支与远端分叉，还可能意外改动格式敏感代码而未经 Code Review；由 Bot 提交回源分支并重新触发单测才是最安全的自动修复流。",
          "自动化测试刷数据时，直接插数据库 SQL 和调用业务接口造数各有什么优缺点？：直接插 SQL 速度快、适合批量构造历史/异常状态，但强耦合表结构，表一改脚本就碎；调业务接口贴近真实链路并触发完整校验与缓存更新，更易维护但速度较慢，常结合使用。"
        ],
        pitfalls: [
          "只讲工具名（Jenkins/GitLab CI）不讲流水线幂等性、回推分支评审机制以及防误操作生产库的隔离红线。",
          "对存量老仓库一次性全量跑自动格式化，导致 `git blame` 历史被污染（正确做法是只对 MR 变更文件增量格式化）。"
        ],
        codeOrDiagram: [
          "MR 提交 -> [Stage 1: Lint & Format Check (增量校验 / Bot自动修MR)]",
          "        -> [Stage 2: Build + Unit Test]",
          "        -> [Stage 3: Deploy Test Env]",
          "        -> [Stage 4: Seed Data Job (校验测试库白名单 -> 幂等清/造基线数据)]",
          "        -> [Stage 5: API / E2E 自动化回归测试]"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
