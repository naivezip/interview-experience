(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "lang-01",
      topicId: "languages-frontend",
      subtopic: "Go 语言专项",
      question: "Go 语言的 GC 原理（三色标记 + 混合写屏障）、GMP 调度模型与 Channel 底层原理分别是什么？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-2"],
      answer: {
        directAnswer: "Go 运行时的三大基石可以这样串起来：GC 采用非分代、非移动的并发三色标记清除，靠 Go 1.8 混合写屏障省去栈二次重扫，把 STW 压在亚毫秒级；调度层靠 GMP 模型在用户态把海量 Goroutine M:N 映射到内核线程，借助本地队列和工作窃取降低锁竞争；并发通信则通过 Channel，底层是带互斥锁、环形缓冲和收发等待队列的 hchan 结构体。",
        steps: [
          "三色标记与混合写屏障：对象分白灰黑三色并发标记，混合写屏障在 GC 期间将新建栈对象直接标黑、堆指针变动时保护旧引用与新目标，既满足三色不变式防漏标，又免去标记终止时对全部栈的 STW 重扫描。",
          "GMP 调度协同机制：G 是初始 2KB 可扩容栈的协程，M 是内核线程，P 是绑定本地队列 LRQ 和 mcache 的逻辑处理器；M 拿不到本地 G 时依次查全局队列、netpoller 或偷取其他 P 一半任务，遇到阻塞系统调用则解绑 P 避免浪费核，Go 1.14+ 支持基于信号的异步抢占。",
          "Channel 底层 hchan 行为：结构体含互斥锁、环形数组 buf、读写下标与 sendq/recvq 双向 sudog 队列；无缓冲直拷接收方栈，有缓冲满/空时 gopark 挂起；关闭后仍可把缓冲区读空再返回零值与 ok=false，而写已关闭或重复 close 会直接 panic。"
        ],
        example: "容器化部署 Go 服务时，配合 Go 1.19+ 的 GOMEMLIMIT 软内存上限（如设为容器 Limit 的 85%）和 context.Context 取消信号，既能防止 GC 滞后触发 OOM Killer，又能避免孤儿 Goroutine 泄漏。"
      },
      knowledgePoints: {
        summary: "Go 采用非分代、非移动的并发三色标记清除 GC，靠混合写屏障将 STW 压缩到亚毫秒级；GMP 通过本地队列与工作窃取在用户态 M:N 调度海量 Goroutine；Channel 底层是带互斥锁、环形缓冲和收发等待队列的 hchan 结构体。",
        keyPoints: [
          "Go GC（三色标记 + 混合写屏障）：对象分白（未访问）、灰（已访问待扫子引用）、黑（已扫描完毕）；并发标记为防漏标需满足强/弱三色不变式；Go 1.8+ 混合写屏障（Hybrid Write Barrier）结合了插入与删除写屏障，在 GC 开启期间新创建栈对象直接标黑、堆指针变更记录被覆写旧引用和目标新引用，彻底免去栈空间的二次 STW 重扫描，仅在标记准备与标记终止有极短 STW（微秒~亚毫秒级），触发由 GOGC 比例与 GOMEMLIMIT 软上限共同控制。",
          "GMP 调度模型：G（Goroutine，初始 2KB 可动态扩缩栈与上下文）、M（OS 内核线程）、P（逻辑处理器，默认等于 CPU 核数 GOMAXPROCS，持有 256 长度的本地队列 LRQ 与内存缓存 mcache）；M 必须绑定 P 才能执行 G，LRQ 为空时依次从全局队列 GRQ、netpoller 或偷取其他 P 一半任务（Work Stealing）；当 G 触发阻塞系统调用时 P 与 M 解绑（Hand Off）去服务其他 M，Go 1.14+ 引入基于 OS 信号的异步抢占避免长计算饿死其他 G。",
          "Channel 底层原理（runtime.hchan）：核心字段包括 buf（环形队列数组）、qcount/dataqsiz、sendx/recvx（读写索引）、sendq/recvq（阻塞等待的 sudog 双向链表）以及 lock（互斥锁）；无缓冲 Channel 同步阻塞且发送方可将数据直接拷贝至接收方栈内存；有缓冲 Channel 在队列未满/非空时走环形缓冲，满/空则封装 sudog 挂入等待队列并调用 gopark 挂起当前 G。",
          "Channel 边界行为：向 nil channel 收发会永久阻塞；向已关闭 channel 发送或重复 close 会 panic；从已关闭 channel 接收会先读完剩余缓冲数据，之后立即返回元素零值与 ok=false。"
        ],
        followUps: [
          "追问：为什么 Go GC 不像 Java 那样做分代收集和压缩整理？答：Go 编译器逃逸分析积极，大量短命小对象直接分配在栈上不进堆，弱分代假说收益降低；同时 Go 采用类似 TCMalloc 的 mspan 分级内存分配器本身已大幅缓解碎片，无需移动对象与维护复杂的转发指针。",
          "追问：如何避免 Goroutine 泄漏？答：绝不启动没有明确退出路径的 goroutine，使用 context.Context 控制取消/超时、确保无缓冲 channel 有消费者或使用带缓冲 channel，并通过 runtime.NumGoroutine() 与 pprof 监控基线。"
        ],
        pitfalls: [
          "以为关闭一个有缓冲的 channel 会丢弃里面未读完的数据：接收方仍可继续读取完缓冲区里的所有剩余元素，直到读空后才返回零值和 false。",
          "混淆 P 的数量与最大并发 Goroutine 数：P 默认等于 CPU 核数控制并行度，而存活的 G 数量可达数十万级。"
        ],
        codeOrDiagram: `GMP 调度关系:
  [全局队列 GRQ]  <-- 批量拉取 / 溢满回流
        |
   ┌────┴────┐               ┌────┴────┐
   │  P0     │ <--窃取一半-- │  P1     │
   │ [LRQ:G] │               │ [LRQ:G] │
   └────┬────┘               └────┬────┘
      [M0] (OS Thread)          [M1] (OS Thread)

hchan 核心结构: { lock, buf[ring], sendx, recvx, sendq(sudog), recvq(sudog), closed }`
      }
    },
    {
      id: "lang-02",
      topicId: "languages-frontend",
      subtopic: "Go 语言专项",
      question: "Go 与 Java 有哪些核心差异？Go 作为编译型语言为什么有运行时 GC？Go 协程与 Java 线程的区别，Go 是有栈协程还是无栈协程？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-17", "hl-33"],
      answer: {
        directAnswer: "Go 和 Java 的核心分歧在于执行模型与设计哲学：Go 静态编译为原生机器码、启动快、内存轻且主张组合和显式 error；Java 跑在 JVM 上，靠 JIT 运行期优化拿长跑峰值吞吐和庞大企业生态。编译型只是直接产机器码，不等于不能带运行时，Go 把轻量 Runtime 静态编进二进制提供 GC 与 GMP 调度来换取工程安全和高并发。Go 的 Goroutine 明确是有栈协程，拥有独立可伸缩栈，可在任意调用深度挂起且无 async 函数染色问题。",
        steps: [
          "为何编译型语言也带 GC：这是工程权衡而非编译方式限制；相比 C/C++ 手动管理内存和 Rust 编译期严格借用检查，Go 选择内嵌亚毫秒并发 GC 与 netpoller，在开发效率、内存安全和接近原生性能之间找到平衡点。",
          "Go 协程与 Java 线程对比：传统 Java Thread 1:1 映射内核线程，栈约 1MB、切换陷入内核耗时微秒级；Go Goroutine 初始栈仅 2KB 按需连续 2 倍扩容，用户态切换仅几十纳秒，单机轻松承载数十万连接（Java 21 虚拟线程已补齐此类能力）。",
          "有栈协程 vs 无栈协程：Go 有栈协程允许任意普通嵌套函数直接阻塞挂起，同步写法即异步性能；Rust/JS 的 async/await 属于编译器改写状态机的无栈协程，内存更省但存在 async 沿调用链传染的染色问题。"
        ],
        example: "在云原生网关、代理或高并发 IM 接入层往往优先选 Go（低内存冷启动快），而在规则复杂、依赖丰富中间件治理的电商/金融核心业务中，Java 与 Spring 生态依然是首选。"
      },
      knowledgePoints: {
        summary: "Go 静态编译为原生机器码并内嵌轻量 Runtime（负责内存分配、GMP 调度与并发 GC），换取极快启动、低内存与高并发；Go Goroutine 属于有栈协程，每个协程拥有独立可伸缩栈，可在任意调用深度挂起且无 async 函数染色问题。",
        keyPoints: [
          "Go vs Java 核心差异：执行模型上 Go 直接 AOT 编译为平台原生二进制（秒级冷启动、内存占用小），Java 编译为字节码跑在 JVM 上（靠 JIT 运行期优化在长跑计算型服务中具备极高吞吐）；语法设计上 Go 倡导结构体组合 + 隐式接口 + 显式 error 返回值，Java 强调类继承 OOP + 注解反射生态 + 异常体系。",
          "编译型语言为何有运行时与 GC：编译型仅表示代码直接翻译成机器码而非字节码，是否带 Runtime/GC 是语言设计取舍；Go 将 runtime 静态链接进可执行文件，提供并发 GC、GMP 调度器、netpoller 异步 IO 与反射支持，在开发效率、内存安全与较高原生性能之间取得工程平衡（对比 C/C++ 手动管理、Rust 编译期借用检查零 GC）。",
          "Go 协程 vs Java 线程：传统 Java Thread 是 1:1 映射内核线程，默认栈 1MB、创建销毁与切换陷入内核耗时微秒级；Go Goroutine 由用户态 GMP M:N 调度，初始栈仅 2KB 并按需 2 倍连续扩容，上下文切换只需保存少量寄存器耗时几十纳秒，单机可轻松承载数十万并发连接（注：Java 21 虚拟线程已补齐轻量级协程能力）。",
          "有栈协程 vs 无栈协程：Go 是典型的有栈协程（Stackful Coroutine），每个 Goroutine 拥有独立调用栈，因此可以在深层嵌套的任意普通函数内部直接阻塞挂起并在恢复后还原完整调用帧，编码风格完全同步无传染性；Rust/JS/Python 的 async/await 属于无栈协程（Stackless），由编译器改写为堆上状态机，单协程内存极小（几十字节）且无需栈扩容，但存在函数染色（async 必须沿调用链向上传播）。"
        ],
        followUps: [
          "追问：Go 栈扩容时如果栈上有变量指针指向自身，迁移后指针会悬空吗？答：Go 1.4+ 采用连续栈（Contiguous Stack），扩容分配 2 倍新栈后拷贝原栈帧并扫描调整栈内指向旧栈的指针；且 Go 规定逃逸到外部或被其他协程引用的变量在编译期即逃逸到堆上，绝不跨协程指向他人的栈。",
          "追问：既然 Go 启动快内存省，为什么大厂核心业务系统依然大量用 Java？答：Java 在复杂业务领域拥有极其成熟的 Spring/中间件生态、完善的监控调优工具链、泛型与类型系统表达力以及庞大的人才供给。"
        ],
        pitfalls: [
          "误以为只有解释型或虚拟机语言才有 GC：GC 与是否编译成机器码无关，Go、OCaml、Swift（ARC）都是编译型带自动内存管理的语言。",
          "把 Go 协程误答成无栈协程：Go 明确是有栈协程（独立可伸缩栈），无栈协程的代表是 JS/Rust/C++20 的 async/await 状态机。"
        ],
        codeOrDiagram: `维度       | 有栈协程 (Go Goroutine)      | 无栈协程 (Rust/JS async-await)
-----------|------------------------------|-------------------------------
底层形态   | 独立可伸缩调用栈 (初始 2KB)  | 编译器生成的堆状态机 (几十 B)
挂起位置   | 任意深层嵌套函数内均可挂起   | 仅限 async 函数体的 await 点
函数染色   | 无染色，同步写法即异步性能   | 有染色，async 需沿调用链传播
内存开销   | 极低 (2KB 起，按需扩容)      | 极致 (仅存跨 await 存活变量)`
      }
    },
    {
      id: "lang-03",
      topicId: "languages-frontend",
      subtopic: "Go 语言专项",
      question: "Go 如何控制最大并发数？Go 如何通过 CGO 调用本地 C 函数，有哪些性能与工程注意事项？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-33", "hl-35"],
      answer: {
        directAnswer: "Go 控制最大并发数最常用的有三种方式：带缓冲 Channel 做信号量令牌桶、固定数量的 Worker Pool，以及官方扩展库 errgroup.SetLimit(N)。调用本地 C 函数可以通过 CGO，在 import \"C\" 上方注释中引入 C 头文件和链接参数，但工程上必须克制使用，因为跨界调用有栈切换开销、会阻塞内核线程 M，且需要手动管理 C 堆内存。",
        steps: [
          "最大并发控制与避坑：生产优先用 errgroup.WithContext 配 g.SetLimit(N)，既限流又支持首错取消和错误汇聚；若自写带缓冲 Channel 信号量，必须在 go func() 启动前写入令牌，否则百万任务会瞬间创建百万个阻塞 Goroutine 撑爆内存。",
          "CGO 桥接机制：紧贴 import \"C\" 上方写 #include 和 #cgo CFLAGS/LDFLAGS，Go 中用 C.func() 调用并用 C.CString/C.GoString 做转换，go build 会调起 gcc/clang 联合编译链接。",
          "CGO 性能与内存红线：每次 Go 调 C 都要切到系统栈 g0，忌在热循环频繁细粒度调用；阻塞的 C 函数会独占 OS 线程 M；C.CString 分配在 C 堆上必须显式 defer C.free，且不能让 C 侧持久持有指向 Go 堆的指针，同时会削弱纯 Go 静态交叉编译能力。"
        ],
        example: "批量调用下游接口拉取 10 万条数据时，用 errgroup.SetLimit(32) 限流并发并在每个任务里尊重 ctx.Done()；若必须通过 CGO 调 C 库做音视频或加密处理，应按大块 Batch 一次传入减少跨界次数。"
      },
      knowledgePoints: {
        summary: "Go 控制最大并发数常用带缓冲 Channel 信号量、固定数量 Worker Pool 或官方扩展库 errgroup.SetLimit；CGO 通过 import \"C\" 桥接 C 头文件与库，但会带来跨栈调用开销、阻塞 OS 线程 M 与手动内存管理风险。",
        keyPoints: [
          "控制最大并发数三种主流方案：①带缓冲 Channel 令牌桶（sem := make(chan struct{}, N)，启动前发送占位、defer 读出释放，配合 sync.WaitGroup 等待汇总）；②固定 Worker Pool（提前启动 N 个常驻 worker goroutine 消费任务 channel，避免海量任务瞬间创建大量 goroutine 对象）；③golang.org/x/sync/errgroup（g.SetLimit(N) 自动限流并支持首错取消 Context 与错误收集）或 x/sync/semaphore.Weighted（支持按权重并发限制）。",
          "CGO 调用本地 C 函数流程：在紧邻 import \"C\" 的上方注释块中写 #include 或 #cgo LDFLAGS/CFLAGS 链接参数及 C 代码；Go 代码中直接以 C.funcName() 调用，借助 C.CString / C.GoString 完成类型转换；构建时 go build 调起 cgo 预处理生成桥接代码并调用宿主机 gcc/clang 链接。",
          "CGO 核心开销与陷阱：①每次 Go -> C 调用需从 goroutine 栈切到线程系统栈 g0 并保存调度上下文，开销远高于普通 Go 函数（约数十倍），忌在热循环高频细粒度跨界调用；②C 函数不受 Go 调度器抢占，阻塞时会独占一个 OS 线程 M，并发量高将导致线程数暴涨；③C.CString 分配在 C 堆上不受 GC 回收，必须显式 defer C.free(unsafe.Pointer(cs))；④开启 CGO 会破坏纯 Go 静态交叉编译能力（需配交叉工具链）。"
        ],
        followUps: [
          "追问：用带缓冲 Channel 限流时，应该在 go func() 外面还是里面向 sem 发送令牌？答：必须在 go func() 启动之前写入 sem <- struct{}{}！如果写在协程内部，面对 100 万任务会瞬间创建 100 万个阻塞等待的 goroutine 导致内存暴涨。",
          "追问：CGO 传递指针有什么硬性规则？答：Go 代码不能向 C 传递「内部包含指向其他 Go 内存的指针」的结构体指针，且 C 代码不能在调用返回后持久保留 Go 指针，否则会干扰 Go GC 的存活判定与栈移动。"
        ],
        pitfalls: [
          "在 goroutine 内部才抢占信号量，只限制了「同时执行的并发数」却没限制「已创建的 goroutine 总数」，峰值下极易 OOM。",
          "使用 C.CString 后忘记调用 C.free，造成隐蔽的原生堆内存持续泄漏。"
        ],
        codeOrDiagram: `// 1. errgroup 优雅限制最大并发数 (推荐)
g, ctx := errgroup.WithContext(parentCtx)
g.SetLimit(16) // 最多 16 个并发任务，且超限时 g.Go 阻塞控制协程创建量
for _, task := range tasks {
    task := task
    g.Go(func() error { return process(ctx, task) })
}
if err := g.Wait(); err != nil { /* 处理首个错误 */ }

// 2. CGO 调用示例（注意手动释放 C 堆内存）
/*
#include <stdlib.h>
int add(int a, int b) { return a + b; }
*/
// import "C"
// res := C.add(C.int(1), C.int(2))`
      }
    },
    {
      id: "lang-04",
      topicId: "languages-frontend",
      subtopic: "Python 与脚本开发",
      question: "Python GIL（全局解释器锁）是什么？它对多线程与多进程选型以及并发性能优化有何影响？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-10"],
      answer: {
        directAnswer: "GIL 是 CPython 解释器里的一把进程级全局互斥锁，用来保护对象引用计数等内部结构，因此同一进程内任意时刻只能有一个线程在执行 Python 字节码。它让 Python 多线程在 CPU 密集计算下无法利用多核，但在网络、文件 IO 和 NumPy 等 C 扩展调用前解释器会主动释放 GIL，所以 IO 密集型场景用多线程或 asyncio 依然非常高效。",
        steps: [
          "GIL 成因与切换机制：CPython 以引用计数为主做内存管理，用单把全局锁换取单线程极致性能与简化 C 扩展开发，Python 3.2+ 按默认 5ms 时间片轮转调度字节码线程。",
          "CPU 密集 vs IO 密集选型：纯计算任务用多线程反而因争抢 GIL 和缓存抖动变慢，必须选 multiprocessing 多进程或把热点下沉到释放 GIL 的 C/C++/Rust（PyO3）扩展；爬虫、接口并发测试和网关聚合等 IO 密集任务用 ThreadPoolExecutor 或单线程 asyncio 就能跑出高吞吐。",
          "并发误区与前沿演进：有 GIL 并不等于线程安全，像 count += 1 包含多条字节码仍会被打断，共享状态依旧要加 threading.Lock；另外 GIL 仅属 CPython 实现，Python 3.13（PEP 703）已开始提供实验性无 GIL（Free-threaded）模式。"
        ],
        example: "测开自动化批量压测接口或并发拉取日志属于典型 IO 密集型，直接用 asyncio + httpx 或 ThreadPoolExecutor 即可；若涉及大文件加解密或图片处理，则改用 ProcessPoolExecutor 按 CPU 核数多进程并行。"
      },
      knowledgePoints: {
        summary: "GIL 是 CPython 解释器保护对象引用计数与内存结构的进程级互斥锁，导致同进程同一时刻仅一个线程执行 Python 字节码；因此 CPU 密集型任务应选多进程或 C 扩展，而 IO 密集型任务因阻塞前会释放 GIL，多线程与 asyncio 依然高效。",
        keyPoints: [
          "GIL 的由来与机制：CPython 使用引用计数（ob_refcnt）作为主内存管理机制，为避免给每个对象加细粒度锁导致单线程性能暴跌与死锁，设计了一把全局解释器锁；Python 3.2+ 改为按固定时间片（默认 sys.getswitchinterval() = 5ms）强制请求切换线程。",
          "对 CPU 密集型任务的影响：多线程无法并行利用多核 CPU，甚至因多核上反复争抢 GIL 导致缓存抖动与上下文切换开销，实测可能比单线程还慢。",
          "对 IO 密集型任务的影响：线程在执行网络 Socket 读写、文件 IO、time.sleep 等阻塞系统调用以及 NumPy/OpenCV 等底层 C 计算扩展时，会主动释放 GIL；因此爬虫、接口并发测试、微服务聚合等 IO 场景下，threading / ThreadPoolExecutor 或单线程 asyncio 协程可获得很高并发吞吐。",
          "突破 GIL 的工程方案：①使用 multiprocessing / ProcessPoolExecutor 多进程（每个进程独立解释器与 GIL，注意进程间 IPC 序列化开销）；②把热点计算下沉到释放 GIL 的 C/C++/Rust（PyO3）扩展；③关注前沿演进：Python 3.13（PEP 703）已提供实验性 Free-threaded（无 GIL）构建模式。"
        ],
        followUps: [
          "追问：既然有 GIL，Python 多线程代码是不是就天然线程安全，不需要加锁了？答：不是！GIL 只保证单条字节码原子性，而像 count += 1 包含 LOAD、ADD、STORE 多条字节码，线程随时可能在时间片到期被切走，仍需 threading.Lock 保护共享状态。",
          "追问：多进程下共享大只读数据如何避免内存翻倍？答：Linux 下可在 fork 前加载利用写时复制（COW），或使用 multiprocessing.shared_memory 共享内存块。"
        ],
        pitfalls: [
          "把 GIL 说成是 Python 语言规范本身的特性：GIL 只是 CPython 实现的产物，Jython、IronPython 没有 GIL，Python 3.13+ 也已开始支持实验性无 GIL 模式。",
          "误认为「有 GIL 所以 Python 多线程完全没用」：在网络 IO 密集的测开脚本与后端服务中，多线程释放 GIL 带来的并发收益非常明显。"
        ],
        codeOrDiagram: `Python 并发方案选型决策表:
任务类型          | 受 GIL 制约 | 推荐方案
------------------|-------------|------------------------------------------
CPU 密集 (加密/算力)| 严重制约    | multiprocessing / C 扩展(NumPy)/Rust PyO3
IO 密集 (高并发连接)| 释放 GIL    | asyncio (万级连接) / ThreadPoolExecutor
混合型 (计算+网络) | 局部制约    | 多进程 + 每进程内 asyncio / 线程池`
      }
    },
    {
      id: "lang-05",
      topicId: "languages-frontend",
      subtopic: "Python 与脚本开发",
      question: "Python 爬虫如何去重避免 A -> B -> A 环状死循环？List、Set、Dict 与布隆过滤器的查询复杂度与内存选型如何对比？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-25"],
      answer: {
        directAnswer: "防止 A -> B -> A 环状死循环，本质是把抓取看作有向图遍历：在 URL 入队前先做规范化，再查已访问集合 visited，已存在直接跳过并配最大深度兜底。在去重容器选型上，List 是 O(n) 线性扫描绝对不能用；十万到百万级单机优先用平均 O(1) 的 Set 存 URL 哈希摘要省内存；千万到亿级或分布式多机爬虫则换用空间极省的布隆过滤器或 Redis 分片集合。",
        steps: [
          "URL 规范化与防环时机：先去掉 #anchor 锚点、统一大小写、按 key 排序 query 参数并剔除 utm 等追踪参数，且必须在「链接加入待爬队列之前」就写入 visited，防止并发或重复入队导致同页多次抓取。",
          "内存容器复杂度对比：list 查找为 O(n)，总抓取退化为 O(N^2)；set 与 dict 底层均为开放定址哈希表，平均查询 O(1)，纯去重用 set 省去 dict 的 value 指针空间，存 16 字节 MD5 或 8 字节 xxHash 比存原始长 URL 省数倍内存。",
          "大规模分布式布隆过滤器：位数组加 k 个哈希查询复杂度 O(k) 近似 O(1)，1000 万 URL 在 1% 误判率下仅占约 12MB；判断“未访问”100% 准确，假阳性最多跳过极少量未抓页，但绝不会陷入环路死循环。"
        ],
        example: "中小规模单机爬虫用 set 存 hashlib.md5(norm_url.encode()).digest()；分布式 Scrapy-Redis 集群对接 RedisBloom 过滤器做亿级去重，并在正文解析层辅以 SimHash 处理不同 URL 指向重复内容的问题。"
      },
      knowledgePoints: {
        summary: "防爬虫环状死循环的本质是图遍历维护已访问集合并做 URL 规范化；内存容器选型上 List 查找为 O(n) 不可用，百万级单机选 O(1) 的 Set（存 URL 哈希摘要省内存），亿级分布式爬虫选空间极省的布隆过滤器或 Redis BitMap。",
        keyPoints: [
          "防 A -> B -> A 死循环机制：将网页链接视作有向图，BFS/DFS 抓取前先对 URL 规范化（去除 #fragment 锚点、统一 scheme/host 大小写、对 query 参数按 key 排序、去掉无意义追踪参数如 utm_*），再查 visited 集合，已存在则跳过并设置最大抓取深度 max_depth 兜底。",
          "容器时间复杂度对比：list 的 x in list 是线性遍历 O(n)，10 万 URL 就会明显卡顿；set 与 dict 底层均为开放定址哈希表，平均查询与插入 O(1)（最坏哈希碰撞 O(n)），相比 dict，纯去重场景用 set 省去 value 指针空间。",
          "不同规模的工程去重方案：①中小规模（< 100 万 URL）：Python set 存 URL 的 16 字节 MD5 或 8 字节 SimHash/xxHash 摘要，比存原始长字符串节省数倍内存；②亿级/分布式多机爬虫：单机 set 内存会爆，改用 Bloom Filter（RedisBloom / pybloom）或按 URL 哈希分片写入 Redis Set / RocksDB。",
          "布隆过滤器特性权衡：由位数组 + k 个独立哈希函数组成，查询复杂度 O(k)≈O(1)，存储 1 亿 URL（1% 误判率）仅需约 114MB；特点是判断「不在」100% 准确、判断「在」存在可控假阳性，在爬虫中意味着极少数未抓页面可能被跳过，但绝不会陷入重复死循环，且不支持常规删除。"
        ],
        followUps: [
          "追问：为什么两个 URL 字符串不同，却可能指向同一个重复页面？答：常见如参数顺序不同（?a=1&b=2 vs ?b=2&a=1）、带分页/追踪参数、尾部斜杠差异或 HTTP 301/302 重定向到同一目标页，除了 URL 规范化外，内容级去重还可对正文计算 SimHash 汉明距离。",
          "追问：Python set 和 dict 的哈希冲突怎么解决？答：CPython 采用开放定址法（Open Addressing）配合伪随机探测序列，而非 Java HashMap 的链地址法，因此缓存局部性更好，且会在负载率超过 2/3 时扩容。"
        ],
        pitfalls: [
          "只在页面解析完成后才把 URL 加入 visited，导致并发爬虫或队列里同一链接被重复入队抓取多次（应在「入队前」即校验并标记 seen）。",
          "把 list 去重写成 if url not in visited_list 导致总抓取复杂度退化为 O(N^2)。"
        ],
        codeOrDiagram: `容器 / 结构    | 查询时间复杂度 | 空间开销(1000万 URL) | 适用规模
---------------|----------------|----------------------|-----------------------
list           | O(n)           | 高                   | 仅极小数据(不推荐去重)
set (原串)     | 平均 O(1)      | ~1~2 GB              | 十万~百万级单机
set (MD5摘要)  | 平均 O(1)      | ~400~600 MB          | 百万级单机
Bloom Filter   | O(k) ≈ O(1)    | ~12 MB (1% 误判率)   | 千万~亿级/分布式爬虫`
      }
    },
    {
      id: "lang-06",
      topicId: "languages-frontend",
      subtopic: "Python 与脚本开发",
      question: "Selenium 与自己写解析爬虫相比有哪些优缺点？跨浏览器自动化如何做？Python 2.7 vs 3.x 差异及 Socket / Scapy 网络库如何应用？",
      difficulty: "medium",
      tracks: ["qa", "backend"],
      postIds: ["hl-25", "hl-26"],
      answer: {
        directAnswer: "Selenium 驱动真实浏览器，最大优势是天然支持 SPA 动态渲染、点击登录等真实交互，缺点是吃内存、并发低且易被 DOM 变动和反爬指纹影响；自写 HTTP 解析爬虫速度高出几个数量级，但遇到重度 JS 加密和人机交互逆向成本高。跨浏览器自动化靠 Selenium Grid 或现代的 Playwright 多内核并行；Python 3 相比 2.7 彻底理顺了 Unicode/bytes 编码与异步生态；底层网络测试则分别用标准库 socket 做应用通信、Scapy 做自定义原始报文构造与抓包。",
        steps: [
          "Selenium 与自写爬虫取舍：有现成接口或纯静态 HTML 一律用 requests/httpx + lxml 高并发直采；涉及端到端 UI 回归、复杂前端渲染和真实用户交互时再上浏览器自动化，并坚持显式等待 WebDriverWait 与 data-testid 定位防用例抖动。",
          "跨浏览器矩阵与 Py2/Py3 差异：跨浏览器可在 CI 中通过 Selenium Grid 或 Playwright 覆盖 Chromium、Firefox、WebKit 三大内核；Py3 核心升级是默认 UTF-8 并严格区分 str 与 bytes、真除法 /、惰性 range/视图以及原生 asyncio 和类型注解。",
          "Socket 与 Scapy 测开实战：socket 配合 selectors 适合搭建模拟服务端/客户端做长连接和粘包压测；Scapy 可逐层拼装 ARP/IP/TCP/ICMP 报文，用 sr1()/sniff() 做端口半连接探测、异常分片包注入与防火墙策略自动化校验。"
        ],
        example: "在测试网关防 SYN Flood 或端口策略时，在具备 CAP_NET_RAW 权限的测试机上用 Scapy 执行 sr1(IP(dst=ip)/TCP(dport=443, flags='S')) 直接校验是否返回 SYN+ACK（0x12），比单纯 curl 更贴近协议底层。"
      },
      knowledgePoints: {
        summary: "Selenium 驱动真实浏览器天然支持 JS 渲染与交互验证但重且慢，自写 HTTP 解析爬虫轻量高并发但难啃前端动态渲染；Python 3 彻底理顺了编码与异步体系，Socket 与 Scapy 分别支撑应用层通信与底层协议发包抓包测试。",
        keyPoints: [
          "Selenium vs 自写解析爬虫（requests/httpx + lxml/BeautifulSoup）：Selenium 基于 WebDriver 操控真实浏览器，优势是能执行复杂 JS/SPA 渲染、处理 Passkey/点击/滚动等真实 UI 交互、自动维护 Cookie/Session；劣势是内存与 CPU 占用大、并发低、易受前端 DOM 变动与 webdriver 指纹检测影响。自写爬虫直连接口/HTML，速度快几个数量级、易于并发调度，但在面对 CSR 重度加密或强交互验证时逆向维护成本高。",
          "跨浏览器自动化实践：基于 W3C WebDriver 标准（Selenium Grid 集群挂接 Chrome/Firefox/Edge 节点）或现代替代方案 Playwright（内置 Chromium/Firefox/WebKit 三大内核、自动等待防 flaky、支持 trace 录屏回放），结合 CI 矩阵并行跑多浏览器兼容性回归。",
          "Python 2.7 vs 3.x 核心差异：①编码体系：Py3 默认源码 UTF-8，严格区分文本 str（Unicode）与二进制 bytes，彻底终结 Py2 臭名昭著的 UnicodeEncodeError；②语法与语义：print() 成为函数、/ 真除法返回 float（// 整除）、range()/dict.keys() 返回惰性视图/迭代器省内存；③生态演进：Py3 引入原生 asyncio、f-string、类型注解（typing）与数据类，Py2 已于 2020 年停止维护。",
          "Socket 与 Scapy 网络应用：标准库 socket 提供跨平台 TCP/UDP 套接字编程（配合 selectors 实现多路复用），常用于测开模拟服务端/客户端压测与协议校验；Scapy 是强大的底层网络数据包构造与嗅探库，支持从链路层到应用层逐字段拼装任意报文（如构造 ARP 欺骗包、TCP SYN 半连接探测、ICMP/自定义分片包），用 sr1()/sniff() 完成发包收包与防火墙/网关功能自动化测试。"
        ],
        followUps: [
          "追问：用 Selenium 做 UI 自动化如何提高稳定性、减少偶发失败（Flaky）？答：严禁用硬编码 time.sleep()，改用显式等待 WebDriverWait + ExpectedConditions；定位元素优先 data-testid 属性而非脆弱的绝对 XPath；隔离测试账号与数据。",
          "追问：Scapy 构造并发送原始数据包（Raw Socket）需要什么权限？答：在 Linux 下通常需要 root 权限或赋予进程 CAP_NET_RAW 能力，否则会被内核拒绝。"
        ],
        pitfalls: [
          "用 Selenium 大规模抓取纯静态或已有 JSON API 的站点：直接抓包调接口或用 requests/httpx 效率高出数十倍，UI 自动化应聚焦端到端渲染与交互验证。",
          "在 Python 3 中直接把 str 传给 socket.send()：必须先 .encode('utf-8') 转为 bytes，接收后 .decode() 还原。"
        ],
        codeOrDiagram: `# Scapy 构造并发送自定义 TCP SYN 包验证端口开放（需 root/CAP_NET_RAW）
from scapy.all import IP, TCP, sr1
pkt = IP(dst="10.0.0.1") / TCP(dport=443, flags="S")
resp = sr1(pkt, timeout=2, verbose=0)
if resp and resp.haslayer(TCP) and resp[TCP].flags == 0x12:  # SYN+ACK
    print("Port 443 open")`
      }
    },
    {
      id: "lang-07",
      topicId: "languages-frontend",
      subtopic: "前端与 JavaScript",
      question: "JavaScript 的基本类型与引用类型有哪些？typeof 的局限与 typeof null 的结果是什么？数组常用方法及如何模拟栈和队列？",
      difficulty: "basic",
      tracks: ["frontend", "qa"],
      postIds: ["hl-22"],
      answer: {
        directAnswer: "JavaScript 有 7 种按值存储的不可变基本类型：string、number、boolean、undefined、null、symbol 和 bigint，其余对象、数组、函数等统属引用类型 Object。typeof 的局限是除了 function 之外，对数组、Date、RegExp 和 null 都会返回 \"object\"，其中 typeof null === \"object\" 是 JS 初版类型标签把全零空指针误判为对象标签的历史遗留。数组用 push/pop 可 O(1) 模拟栈，但用 shift 模拟队列是 O(n)，大队列需用头指针或循环队列优化。",
        steps: [
          "精准判型三板斧：判数组用 Array.isArray(x)；通用精准识别用 Object.prototype.toString.call(x) 返回 [object Null] 或 [object Date]；判继承关系用 instanceof（注意跨 iframe 会失效）。",
          "数组方法分类与常见坑：明确区分变更原数组的 push/pop/shift/unshift/splice/sort/reverse，与不改原数组的 map/filter/reduce/slice/flat；尤其注意 sort() 默认按字符串字典序排序，排数字必须传 (a, b) => a - b。",
          "栈与高性能队列模拟：栈直接用尾部 push/pop 均摊 O(1)；队列若高频出队切忌直接 shift()（每次挪动全数组，BFS 会退化为 O(n^2)），可维护只增不减的 head 下标，空洞过半时再 slice 回收，实现均摊 O(1) 出队。"
        ],
        example: "业务代码除 x == null 同时判空外一律用 === 或 Object.is()；写前端异步任务调度队列或算法题 BFS 时，用 FastQueue（数组 + head 指针定期压缩）替代 shift()，几万条元素入出队可保持毫秒级。"
      },
      knowledgePoints: {
        summary: "JS 有 7 种不可变基本类型与 Object 引用类型；typeof 无法细分引用类型且因历史类型标签 Bug 导致 typeof null 返回 \"object\"；数组原生 push/pop 可 O(1) 模拟栈，push/shift 模拟队列但出队为 O(n)。",
        keyPoints: [
          "7 种基本类型（按值存储、不可变）：string、number、boolean、undefined、null、symbol（ES6 唯一键）、bigint（ES2020 任意精度整数）；引用类型统属 Object（普通对象、Array、Function、Date、RegExp、Map、Set），变量保存堆内存引用地址。",
          "typeof 局限与 typeof null 成因：typeof 对除 null 以外的基本类型和 function 能准确识别（typeof fn === \"function\"），但对 Array/Date/RegExp/null 统统返回 \"object\"；typeof null === \"object\" 源于 JS 初版 32 位值表示法中对象类型标签低 3 位为 000，而 null 是全 0 空指针，历史兼容性原因一直保留至今。",
          "精准类型判断：数组用 Array.isArray(x)；通用精准判型用 Object.prototype.toString.call(x)（返回 \"[object Null]\" / \"[object Array]\" 等）；原型链判断用 instanceof（但跨 iframe 多全局上下文会失效）。",
          "数组常用方法与模拟栈/队列：会改变原数组的方法（push/pop/shift/unshift/splice/sort/reverse）vs 返回新数组/值的高阶方法（map/filter/reduce/slice/concat/flat/find/some/every）；模拟栈用 push() + pop()（尾部操作均摊 O(1)）；模拟队列用 push() + shift()，注意 shift() 需前移后续所有元素为 O(n)，高频大队列应维护队头指针 head 定期压缩或改用循环队列/链表达到均摊 O(1)。"
        ],
        followUps: [
          "追问：== 和 === 在 JS 里有什么坑？答：== 会触发隐式类型转换（如 [] == ![] 为 true、null == undefined 为 true），业务代码除 x == null 同时判 null/undefined 外一律使用 === 或 Object.is()（后者还能区分 NaN === NaN 与 +0/-0）。",
          "追问：JS 数组 sort() 不传比较函数有什么坑？答：默认把所有元素转为字符串按 UTF-16 码元字典序排序，导致 [10, 2, 1].sort() 结果为 [1, 10, 2]，数字排序必须传 (a, b) => a - b。"
        ],
        pitfalls: [
          "用 typeof arr === 'array' 判断数组：结果永远为 false，因为 typeof [] === 'object'。",
          "在算法题或高吞吐队列里无脑用 Array.prototype.shift() 实现 BFS 队列，导致时间复杂度退化为 O(n^2)。"
        ],
        codeOrDiagram: `// 精准类型判断
typeof null;                             // "object" (历史标签 000 遗留)
Object.prototype.toString.call(null);    // "[object Null]"
Array.isArray([1, 2]);                   // true

// 栈 (LIFO, O(1)) 与 高效队列 (双指针均摊 O(1))
const stack = [];
stack.push(1); stack.pop();

class FastQueue {
  #buf = []; #head = 0;
  enqueue(v) { this.#buf.push(v); }
  dequeue() {
    if (this.#head >= this.#buf.length) return undefined;
    const v = this.#buf[this.#head++];
    if (this.#head * 2 >= this.#buf.length) { // 定期回收头部空洞
      this.#buf = this.#buf.slice(this.#head);
      this.#head = 0;
    }
    return v;
  }
}`
      }
    },
    {
      id: "lang-08",
      topicId: "languages-frontend",
      subtopic: "前端与 JavaScript",
      question: "JavaScript 原型与原型链如何工作？请写出为 People 函数/类指定原型、定义私有变量/方法、实例化及原型链继承的完整实现。",
      difficulty: "high",
      tracks: ["frontend"],
      postIds: ["hl-22"],
      answer: {
        directAnswer: "JavaScript 是基于原型委托的面向对象体系：每个构造函数有 prototype 存放共享方法，每个实例内部都有 [[Prototype]] 指针指向它。访问对象属性时，引擎先查实例自身，找不到就顺着原型链逐级向上查，直到 Object.prototype 尽头的 null。现在写 People 的私有成员和继承，首选 ES2022 的 class extends 加 # 私有字段/方法，底层依然是寄生组合式原型链继承。",
        steps: [
          "原型链与 new 实例化原理：new Fn() 会先建空对象并将其 [[Prototype]] 链接到 Fn.prototype，再把 this 绑到新对象执行构造函数，若无显式返回对象则返回该实例；注意普通对象没有 prototype，只有函数才有。",
          "私有变量与私有方法实现：现代语法直接在 class 内用 #age、#formatAge() 声明语言级私有成员，外部和反射都不可见；ES5 时代则通过在构造函数内用局部闭包变量或模块级 WeakMap 隐藏私有状态。",
          "原型链继承规范写法：ES6 用 class Student extends People 并先调 super() 初始化父类实例再访问 this；手写 ES5 必须采用寄生组合继承——子类构造里 Parent.call(this) 拿实例属性，原型用 Object.create(Parent.prototype) 隔离父类并修回 constructor。"
        ],
        example: "排查原型链继承时，记住 s -> Student.prototype -> People.prototype -> Object.prototype -> null 这条链，遍历对象自身属性时优先用 Object.keys() 或 Object.hasOwn() 避免扫出原型链成员。"
      },
      knowledgePoints: {
        summary: "JS 每个对象都有内部 [[Prototype]] 指针指向构造函数的 prototype，属性查找沿原型链逐级向上直至 null；现代 JS 用 #private + class extends 实现私有封装与继承，其本质仍是寄生组合式原型链继承。",
        keyPoints: [
          "原型与原型链核心关系：每个普通函数都拥有 prototype 属性（存放实例共享方法），每个实例对象都拥有隐式原型 [[Prototype]]（标准访问方式 Object.getPrototypeOf(obj)，非标但常见 __proto__）指向构造函数的 prototype；原型对象的 constructor 指回构造函数；读取属性时若实例自身不存在，引擎沿原型链向上查找，直到 Object.prototype.__proto__ === null 返回 undefined。",
          "new 实例化四步过程：①创建空对象并把其 [[Prototype]] 链接到 Fn.prototype；②以新对象为 this 执行构造函数 Fn；③若构造函数显式返回非 null 对象/函数则返回该值，否则返回新创建对象。",
          "定义私有变量与私有方法：ES2022 原生支持以 # 前缀声明私有字段与私有方法（#secret、#validate()），外部访问或反射均报错且子类不可直接读取，真正语言级封装；ES5 时代则通过在构造函数内用局部闭包变量或模块级 WeakMap 映射实例私有状态来模拟。",
          "原型链继承最佳实践：避免仅用 Child.prototype = new Parent()（会导致所有子类实例共享父类引用属性且无法向父类传参），标准 ES5 写法是寄生组合继承（构造函数内 Parent.call(this, ...args) 继承实例属性 + Child.prototype = Object.create(Parent.prototype) 继承原型方法 + 修正 Child.prototype.constructor = Child）；ES6 class extends + super() 在此基础上还额外建立了静态方法原型链（Child.__proto__ === Parent）。"
        ],
        followUps: [
          "追问：ES6 class 继承和 ES5 寄生组合继承在 this 创建顺序上有什么不同？答：ES5 是先创建子类实例 this 再调用 Parent.call(this) 增强它；ES6 是先通过 super() 调用父类构造创建实例，再由子类修饰，因此子类构造函数在调用 super() 前访问 this 会抛 ReferenceError。",
          "追问：如何只遍历对象自身的可枚举属性而不带上原型链属性？答：使用 Object.keys(obj) / Object.entries(obj)，或配合 for...in 时加 Object.hasOwn(obj, key) 过滤。"
        ],
        pitfalls: [
          "混淆 prototype 和 __proto__：普通对象没有 prototype 属性（只有函数有），所有对象（含函数本身）都有 [[Prototype]] / __proto__。",
          "写 ES5 原型继承时直接写 Child.prototype = Parent.prototype：会导致修改子类原型时污染父类原型，必须用 Object.create(Parent.prototype) 隔离一层。"
        ],
        codeOrDiagram: `// 写法一：ES2022 Class（原生 # 私有变量/方法 + 原型链继承）
class People {
  #age; // 私有变量
  constructor(name, age) {
    this.name = name;
    this.#age = age;
  }
  #formatAge() { return \`\${this.#age}岁\`; } // 私有方法
  introduce() { return \`\${this.name}（\${this.#formatAge()}）\`; } // 挂在 People.prototype
}
class Student extends People {
  constructor(name, age, school) {
    super(name, age);
    this.school = school;
  }
  study() { return \`\${this.introduce()} @ \${this.school}\`; }
}
const s = new Student("Hikari", 22, "CS");
// 原型链: s -> Student.prototype -> People.prototype -> Object.prototype -> null

// 写法二：ES5 构造函数 + 闭包私有 + 寄生组合原型继承
function PeopleES5(name, secret) {
  this.name = name;
  var _secret = secret;                 // 闭包私有变量
  function _mask() { return "***"; }    // 闭包私有方法
  this.reveal = function () { return _secret ? _mask() : ""; };
}
PeopleES5.prototype.sayHi = function () { return "Hi, " + this.name; };
function DevES5(name, secret, lang) {
  PeopleES5.call(this, name, secret);   // 继承实例属性
  this.lang = lang;
}
DevES5.prototype = Object.create(PeopleES5.prototype);
DevES5.prototype.constructor = DevES5;`
      }
    },
    {
      id: "lang-09",
      topicId: "languages-frontend",
      subtopic: "前端与 JavaScript",
      question: "CSR 与 SSR 有何区别与适用场景？Vue 状态管理（Vuex vs Pinia）如何选型？前端轮询、异常处理与复杂图表如何落地？",
      difficulty: "medium",
      tracks: ["frontend", "qa", "backend"],
      postIds: ["hl-8", "hl-21", "hl-22", "hl-25", "hl-27", "hl-29"],
      answer: {
        directAnswer: "CSR 把页面渲染全交给浏览器，切换流畅且服务端压力小，但首屏白屏久、SEO 弱，适合后台系统和重交互应用；SSR 在服务端拼好完整 HTML 直出再在客户端注水绑定事件，首屏快、SEO 好但吃服务端算力，适合内容站与电商落地页。Vue 3 生态应直接选 Pinia 替代 Vuex，去掉冗余 Mutations 且原生 TypeScript 推导完善。前端轮询则必须用递归 setTimeout 配合 AbortController 和页面可见性控制，杜绝 setInterval 请求堆积。",
        steps: [
          "CSR、SSR 与混合渲染选型：根据首屏 FCP、SEO 诉求和交互密度权衡，静态内容页可进一步采用 SSG/ISR；写 SSR 代码严禁在服务端顶层直接访问 window/document 或跨请求共享全局单例状态。",
          "Vuex 与 Pinia 选型差异：Vue 3 基于 Proxy 响应和 Composition API，Pinia 扁平化多 Store、去掉繁琐的 Mutation 同步约束、支持热更新与自动代码分割，新项目全面推荐 Pinia，老 Vue 2 项目可继续维护 Vuex。",
          "轮询、异常治理与复杂图表落地：轮询在上次请求 finally 后再 setTimeout 触发下一次，切后台监听 visibilitychange 降频，失败做指数退避，卸载用 AbortController 取消在途请求；Axios 拦截器统一分流 401 刷新登录与 5xx 降级；海量点位图表用 ECharts Canvas/WebGL 大数据模式加 LTTB 降采样，并叠加 scatter 与线性回归 line 双 series 渲染。"
        ],
        example: "实时任务状态监控页中，封装 startPolling 工具按 3 秒基准间隔递归拉取，网络异常自动指数退避至上限 30 秒，组件 unmount 时调用返回的 stop 函数同时 clearTimeout 和 abort 未完成请求。"
      },
      knowledgePoints: {
        summary: "CSR 交互流畅且服务端轻，SSR 首屏快且利于 SEO，现代工程常结合 SSG/ISR 混合渲染；Vue3 生态首选轻量、原生 TS 友好的 Pinia 替代 Vuex；前端轮询须用递归 setTimeout + AbortController + 页面可见性控制防止请求堆积与竞态。",
        keyPoints: [
          "CSR vs SSR 对比：CSR（客户端渲染）服务端返回空壳 HTML 与 JS Bundle，浏览器执行 JS 拉 API 后构建 DOM，优点是前后端彻底解耦、页面切换无刷新、服务器压力小，缺点是首屏白屏时间长、对不执行 JS 的爬虫 SEO 不友好；SSR（服务端渲染，如 Next.js/Nuxt）在服务端拉数拼装完整 HTML 直出，客户端再做 Hydration（注水绑定事件），优点是首屏 FCP 快、SEO 极佳，缺点是服务端 CPU 渲染压力大、需兼顾同构状态防注水不一致；内容型静态站点可用 SSG/ISR 折中。",
          "Vue 2 vs Vue 3 与状态管理：Vue 2 用 Object.defineProperty（无法直接监听对象新增属性与数组下标），Vue 3 改用 ES6 Proxy + Composition API 逻辑复用更强；状态管理上 Vuex 强约束 State/Getters/Mutations（同步）/Actions（异步）导致模板代码冗余且 TypeScript 推导差，Vue 3 官方推荐 Pinia——去掉 Mutations、扁平化多 Store、原生完整 TS 类型推导、体积小且支持自动代码分割。",
          "前端轮询与异常处理最佳实践：切忌直接用 setInterval（网络慢时前一次请求未返、后一次已发出导致堆积与返回乱序），应在上次请求 finally 后用 setTimeout 调度下一次；结合 AbortController 在组件卸载或新请求发出时取消过期请求；监听 document.visibilitychange 在标签页切到后台时暂停或拉长间隔；网络抖动/5xx 错误引入指数退避与最大失败熔断提示，统一在 Axios/Fetch 拦截器区分 401（跳登录/刷新 Token）、4xx 业务提示与 5xx 降级重试。",
          "复杂图表与数据可视化工程（如散点图与回归线）：海量点位用 Canvas/WebGL（如 ECharts large 模式）替代 SVG 避免 DOM 爆炸；前端或后端先计算最小二乘线性回归得到拟合方程 y=kx+b，通过 ECharts scatter + line 双 series 叠加渲染，并配合数据降采样（LTTB）与防抖 resize 保证流畅交互。"
        ],
        followUps: [
          "追问：为什么 SSR 页面在浏览器刚渲染出来的一瞬间点按钮可能没反应？答：因为 HTML 虽已先展示，但客户端 JS Bundle 尚未下载并完成 Hydration 事件绑定，此时页面处于「可见但不可交互」窗口（TTI > FCP）。",
          "追问：长轮询（Long Polling）、短轮询、SSE 和 WebSocket 如何选型？答：低频弱实时选短轮询；AI 流式输出/单向服务端推送优先轻量基于 HTTP 的 SSE；高频双向低延迟交互（游戏/聊天室/协同编辑）选 WebSocket。"
        ],
        pitfalls: [
          "用 setInterval 做接口轮询且不在组件 unmount 时清理定时器，造成页面切换后幽灵请求持续打爆后端并触发内存泄漏。",
          "在 SSR 场景下直接在模块顶层访问 window/document 或共用全局单例 Store，导致服务端报错或不同用户请求间状态串扰。"
        ],
        codeOrDiagram: `// 生产级前端安全轮询（递归 setTimeout + AbortController + 指数退避）
function startPolling(url, onData, baseMs = 3000) {
  let timer = null, ctrl = null, stopped = false, delay = baseMs;
  async function tick() {
    if (stopped) return;
    if (document.hidden) { timer = setTimeout(tick, baseMs * 2); return; }
    ctrl = new AbortController();
    try {
      const res = await fetch(url, { signal: ctrl.signal });
      if (!res.ok) throw new Error("HTTP " + res.status);
      onData(await res.json());
      delay = baseMs; // 成功重置间隔
    } catch (e) {
      if (e.name !== "AbortError") delay = Math.min(delay * 2, 30000); // 退避
    }
    if (!stopped) timer = setTimeout(tick, delay);
  }
  tick();
  return () => { stopped = true; clearTimeout(timer); ctrl?.abort(); };
}`
      }
    },
    {
      id: "lang-10",
      topicId: "languages-frontend",
      subtopic: "多语言与底层对比",
      question: "Java / Go / Rust / TypeScript / Python / Lua 有哪些典型差异？各语言常量特点是什么，编译型语言常量存在内存哪个段（.rodata vs .data）？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-4", "hl-9", "hl-17"],
      answer: {
        directAnswer: "这几门语言本质是在开发效率、类型安全、内存管理和并发模型间做取舍：Go/Rust 原生 AOT 编译（Go 带亚毫秒 GC 和 GMP，Rust 靠所有权零 GC），Java/TS(V8) 偏字节码加 JIT，Python/Lua 偏动态解释。谈到常量，很多语言里的 const/final 对象只是引用不可重绑定而非深度不可变；在编译型语言的 ELF 内存布局里，字符串字面量和只读 const 常量通常放在只读的 .rodata 段，小整型常量甚至直接内联成 .text 机器指令立即数，而可变已初始化全局数据才放 .data 段。",
        steps: [
          "语言生态与核心定位：高并发基础设施与网关常用 Go，复杂企业业务常用 Java，底层性能敏感与系统工具用 Rust，前端/全栈用 TS，脚本与 AI/测开用 Python，嵌入式热更与中间件脚本用 Lua。",
          "跨语言常量语义陷阱：Rust const 编译期求值内联、static 有固定地址；Go const 仅限基本类型；Java static final 基本类型会常量折叠，而 Java final 集合与 JS/TS const 对象仅约束引用不变，彻底不可变需不可变集合或 Object.freeze / as const。",
          "ELF 内存段与权限隔离：.text（R-X）放机器指令与内联小常量；.rodata（R--）放只读常量与字符串字面量，强行写会触发硬件 SIGSEGV 且多进程可共享物理页；.data（RW-）放非零初始值的可变全局变量；.bss（RW-）放未初始化或零值全局变量且不占二进制体积。"
        ],
        example: "C 语言中 char *s = \"abc\"; s[0] = 'x' 会段错误，就是因为指针指向了只读 .rodata 段；而 char s[] = \"abc\" 是在栈上拷贝了一份可写数组，所以可以安全修改。"
      },
      knowledgePoints: {
        summary: "多语言选型本质是在开发效率、类型安全、内存模型（GC vs 所有权）与并发模型间权衡；编译型语言的只读常量通常存入 ELF 的 .rodata 只读段（小型整型常量常直接作为立即数内联进 .text），可变全局初始数据存于 .data。",
        keyPoints: [
          "多语言核心维度对比：类型系统上 Java/Go/Rust/TS（编译期擦除）偏静态强类型，Python/Lua 偏动态类型；内存管理上 Java/Go/Python/Lua/JS 依赖 GC，Rust 靠编译期所有权与生命周期实现无 GC 内存安全；执行模型上 Go/Rust 原生 AOT 编译，Java/JS(V8) 为字节码 + JIT，Python/Lua 以解释器为主（LuaJIT 除外）；并发上 Go GMP、Java 线程/虚拟线程、Rust async 无栈协程、JS 单线程事件循环。",
          "各语言「常量」语义差异：Rust const 编译期求值并内联到使用处（无固定地址）、static 拥有固定内存地址；Go const 为编译期无类型/有类型常量且仅限基本类型（切片/Map 不能 const）；Java static final 基本类型/字符串字面量在编译期常量折叠内联，对象引用 final 仅保证引用地址不变而对象内部可变；JS/TS 的 const 同样仅约束绑定不可重赋值，彻底不可变需 Object.freeze 或 TS as const 编译期只读校验。",
          "编译型语言 ELF 内存段划分：.text（可执行机器指令，权限 R-X）；.rodata（Read-Only Data，存放字符串字面量、const 全局/静态常量与跳转表，页表映射为只读 R--，运行期强行强转指针写入会触发硬件缺页异常 SIGSEGV，且多进程可共享只读物理页并做字符串去重合并）；.data（已初始化为非零值的可变全局/静态变量，RW-）；.bss（未初始化或初始化为 0 的全局/静态变量，不占磁盘二进制体积，OS 加载时按零页映射）。",
          "编译器优化补充：C/C++/Go/Rust 中的小型编译期整型常量若从未被取地址，编译器通常会直接常量折叠并编码为机器指令的立即数（Immediate）嵌入 .text，完全不占用 .rodata 空间。"
        ],
        followUps: [
          "追问：为什么 C 语言中修改 char *s = \"abc\"; s[0] = 'x' 会段错误，而 char s[] = \"abc\"; s[0] = 'x' 正常？答：前者 s 指向位于 .rodata 只读段的字符串字面量，写操作触发 SIGSEGV；后者是在当前函数栈帧上分配可写数组并从 .rodata 拷贝了一份副本。",
          "追问：你在多个项目里学过这么多语言，面试官问为什么不用单一语言怎么答？答：强调以问题域选工具（高并发网关/基础设施用 Go、复杂业务后端用 Java、系统内核/零开销工具用 Rust、测开脚本用 Python、前端/全栈用 TS、游戏热更脚本用 Lua），并说明底层共性（OS/网络/内存/并发）跨语言完全相通。"
        ],
        pitfalls: [
          "把所有常量都笼统说成存在 .data 段：未区分只读常量（.rodata）与可变已初始化全局数据（.data）的页表读写权限差异。",
          "误以为 JS 的 const obj = {} 或 Java 的 final List 就能阻止修改内部元素：它们只是引用绑定不可变，并非深度不可变。"
        ],
        codeOrDiagram: `ELF 内存段布局与常量归属:
段名     | 权限 | 存放内容                                 | 典型示例
---------|------|------------------------------------------|------------------------
.text    | R-X  | 机器指令（小整型编译期常量常作立即数内联）| 函数代码 / mov eax, 42
.rodata  | R--  | 字符串字面量、const 全局/静态只读常量    | "hello", const int N=10
.data    | RW-  | 已初始化（非零）的可变全局/静态变量      | static int cnt = 1;
.bss     | RW-  | 未初始化或初值为 0 的全局/静态变量       | static char buf[4096];`
      }
    },
    {
      id: "lang-11",
      topicId: "languages-frontend",
      subtopic: "多语言与底层对比",
      question: "Markdown 解析成 AST（抽象语法树）的编译原理流程是什么？Lua 的语言特点及其在游戏开发与后端中的典型应用有哪些？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-3", "hl-17"],
      answer: {
        directAnswer: "Markdown 解析为 AST 不能靠简单正则替换，标准工程（如 CommonMark 和 remark）采用“预处理词法扫描 -> 块级结构解析 -> 行内嵌套解析 -> AST 转换与渲染”的两阶段编译管线，既能正确处理列表套引用、屏蔽代码块内符号，又能保留精确源码行列偏移。Lua 则是百 KB 级轻量嵌入式脚本语言，以万能 table 和元表为核心、与 C 互操作极简，广泛用于游戏逻辑热更新以及 Redis/OpenResty 高性能原子扩展。",
        steps: [
          "Markdown 两阶段 AST 管线：先逐行运行块级状态机识别标题、列表、引用、围栏代码块等容器与叶子节点搭出宏观树骨架，再对各块文本运行行内解析处理加粗、链接和行内代码的优先级配对，最后通过 Visitor 插件改写或渲染成 HTML。",
          "Lua 核心语言设计：基于寄存器的轻量字节码 VM（LuaJIT 性能逼近 C）；唯一复合结构是数组加哈希混合的 table（习惯从 1 索引），借助 metatable 的 __index/__newindex 可灵活模拟继承、代理与运算符重载，还原生支持协作式协程与虚拟栈 C API。",
          "游戏与后端落地场景：游戏领域由 C++/Go/Java 扛底层引擎和网络，把活动玩法、技能公式、任务脚本放 Lua 实现线上不停服热更新；后端领域由 Redis 内嵌 Lua（EVALSHA）把多步读写判断变成单线程原子操作，OpenResty 借 LuaJIT 实现高性能网关鉴权和限流。"
        ],
        example: "在基于 AST 的在线文档划词评论系统中，可在块级 AST 节点存段落指纹和上下文锚点，文档编辑后先做新旧 AST 段落 Diff 再重算局部偏移；写 Lua 脚本时则切记局部变量必须加 local 防污染全局 _G 表。"
      },
      knowledgePoints: {
        summary: "Markdown 转 AST 遵循「词法扫描 -> 块级结构解析 -> 行内嵌套解析 -> AST 转换/渲染」两阶段解析管线；Lua 凭借百 KB 级轻量嵌入式虚拟机、万能 Table/元表与极简 C 互操作，广泛用于游戏逻辑热更新与 Redis 原子脚本。",
        keyPoints: [
          "Markdown -> AST 编译原理流程（以 CommonMark / unified-remark 为例）：①预处理与词法扫描（规范换行符、识别缩进、#、>、-、``` 等标记与原始行列偏移 Position）；②块级解析（Block Parsing）：逐行按状态机识别容器块（引用/列表）与叶子块（标题/段落/围栏代码块），先搭出宏观块级树骨架；③行内解析（Inline Parsing）：对每个块级节点的文本内容处理 *强调*、[链接]()、`行内代码`、转义符的优先级与配对规则，构建细粒度行内节点；④AST 转换与代码生成：通过 Visitor 遍历树节点做插件改写、提取段落指纹/源偏移映射（如划词评论锚点定位），最终输出 HTML 或目标格式。",
          "为何 Markdown 要分「块级 + 行内」两阶段解析而非纯正则？因为 Markdown 存在多层递归嵌套（如列表里套引用、引用里套代码块和粗体链接），正则无法优雅处理上下文无关文法，且代码块内的语法符号必须屏蔽行内解析；两阶段解析既符合 CommonMark 规范又保留精确源码位置信息。",
          "Lua 核心语言特性：解释器体积极小（~300KB）、基于寄存器的字节码 VM（LuaJIT 性能接近原生 C）；唯一复合数据结构是 table（内部数组部分 + 哈希部分混合，从 1 起始索引），通过 metatable（元表，如 __index / __newindex / __add）灵活模拟面向对象继承、代理与运算符重载；原生支持轻量级协作式协程（coroutine）与极其简洁的基于虚拟栈的 C API 双向绑定。",
          "Lua 在游戏开发与后端的经典应用：①游戏客户端/服务端热更新层：C++/Go/Java 编写底层引擎、网络与渲染框架，将活动玩法、任务剧情、技能公式、UI 与 AI 行为树放在 Lua 层，线上直接下发脚本热更无需整包发版或重启服；②高性能中间件扩展：Redis 内嵌 Lua 脚本（EVAL/EVALSHA）将多次读取判断写入合并为单线程原子操作（分布式锁安全解锁、令牌桶限流），OpenResty/Nginx 借 LuaJIT 实现高性能网关鉴权与路由。"
        ],
        followUps: [
          "追问：文档发生编辑后，基于 AST 的划词评论系统如何修正原有评论的位置偏移？答：在 AST 段落级别记录语义锚点（段落路径、前后文上下文指纹 + 相对偏移），文档更新后先对新旧 AST 段落做 Diff 匹配，再在命中段落内通过局部文本 Diff / 模糊匹配重定位精确起止偏移。",
          "追问：Lua 的 table 如果同时当数组和字典混用或者出现空洞（nil）会有什么问题？答：#t 取长度运算符在存在 nil 空洞时行为不确定（内部基于二分查找边界），遍历数组应使用 ipairs（遇 nil 即停）或显式维护长度字段，遍历全部键值用 pairs。"
        ],
        pitfalls: [
          "把 Markdown 解析简单等同于若干条正则表达式替换：正则无法正确处理嵌套引用、多级列表和围栏代码块内误匹配，也无法产出可编程变换的 AST。",
          "忘记 Lua 数组习惯从索引 1 开始以及全局变量默认不加 local 会污染全局表 _G（高频 Bug 来源，生产需开启 strict 检查）。"
        ],
        codeOrDiagram: `Markdown -> AST 两阶段编译管线:
源码文本 -> [1.Block Parser 块级树] -> [2.Inline Parser 行内树] -> [3.AST (mdast)] -> [4.Plugin/Renderer -> HTML]
            (heading/list/code/p)     (strong/link/inlineCode)     (保留行号与偏移)

-- Lua 元表模拟类继承核心写法:
local Base = {}; Base.__index = Base
function Base:new(o) return setmetatable(o or {}, self) end
local Child = setmetatable({}, { __index = Base }); Child.__index = Child`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
