(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "java-01",
      topicId: "java",
      subtopic: "Java 基础与集合",
      question: "Java 基本数据类型有哪些？int 与 Integer 有何区别，两者可以直接用 == 比较吗？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-32", "hl-34"],
      answer: {
        directAnswer: "Java 有 8 种基本类型，分别是 byte、short、int、long、float、double、char 和 boolean。int 是直接存值的原始类型、默认 0 且不能为 null；Integer 是堆上包装对象、支持泛型与 null。int 和 Integer 可以直接用 == 比较，因为会触发自动拆箱按值比较；但两个 Integer 用 == 比的是对象地址，业务里值比较必须用 equals 或 Objects.equals。",
        steps: [
          "内存与语义差异：int 局部直接存于栈帧、占 4 字节、无对象头；Integer 落在堆上包含对象头和 value 字段，能放进集合泛型，但也带来额外的 GC 和内存开销。",
          "装箱缓存与比较规则：自动装箱底层走 Integer.valueOf()，默认缓存 [-128, 127]，所以 127 用 == 碰巧为 true 而 128 为 false；int 与 Integer 比较时先调用 intValue() 拆箱再比值。",
          "工程避坑要点：Integer 为 null 时与 int 用 == 或混用三目运算符会触发隐式拆箱抛 NPE；热循环中也要避免包装类频繁 += 导致反复拆装箱产生大量短命垃圾。"
        ],
        example: "在校验订单 ID 或用户状态时，统一用 Objects.equals(order.getStatus(), 1) 替代 ==，同时可通过 -XX:AutoBoxCacheMax=1000 扩展常用整型缓存上限。"
      },
      knowledgePoints: {
        summary: "Java 有 8 种基本类型（值存储、无 null），Integer 是其堆对象包装类；int 与 Integer 用 == 比较会触发自动拆箱按值比较，而两个 Integer 用 == 比较的是引用地址（受 [-128, 127] 缓存池影响）。",
        keyPoints: [
          "8 种基本类型：整型 byte(1B)/short(2B)/int(4B)/long(8B)、浮点 float(4B)/double(8B)、字符 char(2B, UTF-16)、布尔 boolean（JVM 规范未硬性规定大小，数组按 1B、单变量通常按 int 槽位处理）。",
          "int vs Integer 核心差异：int 存值（局部变量在栈帧、成员随对象内联）、默认值为 0、不能为 null、不能作泛型实参；Integer 是堆上对象（含 12/16B 对象头 + 4B value）、默认 null、支持泛型与反射。",
          "自动装箱与拆箱：编译期语法糖，装箱调用 Integer.valueOf(int)，拆箱调用 intValue()；IntegerCache 默认缓存 [-128, 127]（上限可通过 -XX:AutoBoxCacheMax 调大）。",
          "直接比较规则：int == Integer 时 Integer 自动拆箱为 int 按值比较；Integer == Integer 比较对象引用（缓存范围内为 true，超出如 128 为 false），业务值比较一律使用 equals() 或 Objects.equals()。"
        ],
        followUps: [
          "追问：Integer a = null; int b = 1; 执行 a == b 会发生什么？答：触发 a.intValue() 自动拆箱，抛出 NullPointerException；三目运算符混用 Integer 与 int 也有同样隐式拆箱 NPE 风险。",
          "追问：频繁在循环里使用包装类累加有什么性能问题？答：每次 += 都会拆箱计算后再装箱新建对象（超出缓存区间），产生大量短命垃圾并拖慢热循环。"
        ],
        pitfalls: [
          "误以为 new Integer(1) == Integer.valueOf(1) 为 true：new 强制在堆上创建新对象，不走缓存池（JDK9 起构造方法已标记废弃）。",
          "忽略三目运算符类型提升：flag ? integerNull : 0 会因另一分支是基本类型而触发 integerNull 自动拆箱导致 NPE。"
        ],
        codeOrDiagram: `Integer a = 127, b = 127;       // Integer.valueOf 命中缓存 -> a == b 为 true
Integer c = 128, d = 128;       // 超出缓存新建对象      -> c == d 为 false
int e = 128;
System.out.println(c == e);     // 自动拆箱按值比较      -> true
System.out.println(c.equals(d));// 值比较（推荐）        -> true`
      }
    },
    {
      id: "java-02",
      topicId: "java",
      subtopic: "Java 基础与集合",
      question: "面向对象三大特性如何理解？Java 如何实现动态多态、有没有虚函数？接口与抽象类有何区别？",
      difficulty: "basic",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-20", "hl-22", "hl-32", "hl-34"],
      answer: {
        directAnswer: "面向对象的三大特性是封装、继承和多态，核心目的是隐藏内部变化、复用公共结构、用统一接口隔离不同实现。Java 其实天然支持虚函数，除 private、static、final 和构造器外，所有普通实例方法默认都是虚函数，运行期靠 JVM 查虚方法表完成动态多态。至于抽象类和接口，抽象类用于单继承的模板复用（is-a），接口用于多实现的能力契约（can-do）。",
        steps: [
          "三大特性与设计取向：封装收口状态变更、继承建立类型层级、多态让调用方只面向父类型或接口编程；工程上通常组合优于深继承，避免类层次僵化。",
          "动态多态的 JVM 机制：编译期只按静态类型检查方法签名（重载属于静态分派），运行期执行 invokevirtual 或 invokeinterface 指令，通过对象实际类型的 vtable/itable 分派到具体子类重写方法。",
          "接口与抽象类选型：抽象类可有构造器和非静态实例字段，适合沉淀模板方法；接口只能定义常量和行为契约，虽从 JDK8 起支持 default/static 方法，但仍不能持有实例状态。"
        ],
        example: "支付网关中定义 PaymentChannel 接口解耦各渠道能力，用 AbstractPaymentChannel 抽象类沉淀签名校验、日志与重试模板，新增渠道只需继承模板并实现核心扣款方法。"
      },
      knowledgePoints: {
        summary: "OOP 通过封装隐藏状态、继承复用结构、多态解耦调用与实现；Java 实例方法默认就是虚函数，靠 JVM 虚方法表（vtable）实现运行期动态分派，接口强调能力契约（can-do），抽象类强调模板复用（is-a）。",
        keyPoints: [
          "三大特性：封装（访问控制符隔离内部状态，仅暴露稳定契约）、继承（复用父类型代码与建立类型层级，但需防深继承耦合，优先组合）、多态（同一父类/接口引用在运行期绑定不同子类实现，如 Payment 接口统一调用 Alipay/WechatPay）。",
          "Java 虚函数与动态多态：Java 没有 virtual 关键字，因为除 private、static、final 和构造方法外，所有普通实例方法默认都是虚函数；编译期按静态类型校验签名，运行期 JVM 通过 invokevirtual/invokeinterface 查对象的 vtable/itable 分派到实际子类方法。",
          "静态分派 vs 动态分派：方法重载（Overload）在编译期依据参数静态类型决定；方法重写（Override）在运行期依据接收者实际类型决定；注意字段（成员变量）不具备多态性。",
          "接口 vs 抽象类：类只能单继承抽象类但可多实现接口；抽象类可有构造方法和任意修饰符的状态字段，接口字段默认 public static final；JDK8+ 接口支持 default/static 方法、JDK9+ 支持 private 方法，但仍无实例状态。"
        ],
        followUps: [
          "追问：为什么构造方法里不应该调用可被重写的虚方法？答：父类构造执行时子类字段尚未初始化，动态分派到子类重写方法会读到未初始化的零值或 null。",
          "追问：Java 和 JavaScript 的面向对象有什么本质区别？答：Java 基于类（Class-based）的静态类型继承体系，JS 基于原型链（Prototype-based）的动态对象委托，ES6 class 只是语法糖。"
        ],
        pitfalls: [
          "认为 Java 没有虚函数：实际上 Java 是默认虚函数，并用 final 显式关闭动态分派。",
          "把静态方法隐藏当成多态重写：子类定义同名 static 方法属于隐藏（Hiding），调用哪一个仅由引用变量的编译期类型决定。"
        ],
        codeOrDiagram: `// 动态多态 + 虚方法分派示例
interface Notifier { void send(String msg); }
class SmsNotifier implements Notifier {
    @Override public void send(String msg) { /* 短信通道 */ }
}
Notifier n = new SmsNotifier(); // 静态类型 Notifier，实际类型 SmsNotifier
n.send("code=1234");            // invokeinterface -> 查实际类型方法表

// 接口 vs 抽象类速记
// 维度       | 抽象类 (abstract class)   | 接口 (interface)
// 继承关系   | 单继承 (is-a 模板复用)     | 多实现 (can-do 能力契约)
// 状态字段   | 允许任意成员变量与构造器   | 仅 public static final 常量
// 方法能力   | 抽象 + 具体方法            | 抽象 + default/static/private(JDK9+)`
      }
    },
    {
      id: "java-03",
      topicId: "java",
      subtopic: "Java 基础与集合",
      question: "Java 常用集合与线程安全集合有哪些？ArrayList vs LinkedList、HashMap 与 ConcurrentHashMap 底层原理如何？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-5", "hl-28", "hl-32", "hl-34"],
      answer: {
        directAnswer: "日常最常用的是 ArrayList、HashMap、HashSet 和 LinkedHashMap，并发场景优先选用 JUC 下的 ConcurrentHashMap、CopyOnWriteArrayList 和各类 BlockingQueue，淘汰全局锁的 Vector 和 Hashtable。ArrayList 靠连续数组随机访问快且缓存友好，绝大多数场景都优于 LinkedList；HashMap 用数组加链表加红黑树实现均摊 O(1) 存取；ConcurrentHashMap 在 JDK8 通过 CAS 加桶级 synchronized 实现了高并发无锁读和细粒度写。",
        steps: [
          "ArrayList 与 LinkedList 对比：ArrayList 底层动态 Object[] 按 1.5 倍扩容，O(1) 随机访问且 CPU 缓存局部性好；LinkedList 是双向链表，按索引查找 O(n) 且节点指针开销大，队列场景也更推荐 ArrayDeque。",
          "HashMap（JDK8）核心机制：容量恒为 2 的幂并用高 16 位异或扰动降低碰撞，负载因子 0.75，单桶链表长度达到 8 且表长 >= 64 时转红黑树防退化，<= 6 退回链表，尾插法消除 JDK7 并发扩容环形链表。",
          "ConcurrentHashMap 并发演进：JDK8 抛弃分段锁 Segment，空桶用 CAS 无锁写入，冲突桶只锁头节点，扩容靠 ForwardingNode 支持多线程协同迁移，计数用 baseCount 加 CounterCell 消除热点竞争，且禁止 null 防止并发二义性。"
        ],
        example: "初始化已知大约 1000 条数据的 HashMap 时，可按 expectedSize / 0.75 + 1 指定初始容量（如 new HashMap<>(1400) 或 HashMap.newHashMap(1000)）避免多次扩容重哈希。"
      },
      knowledgePoints: {
        summary: "集合选型取决于访问模式与并发度：ArrayList 连续数组随机访问快且缓存友好，HashMap 用数组+链表+红黑树实现均摊 O(1) 存取，高并发场景使用基于 CAS + 桶级 synchronized 的 ConcurrentHashMap。",
        keyPoints: [
          "常用与线程安全集合：List(ArrayList/LinkedList)、Set(HashSet/TreeSet)、Map(HashMap/LinkedHashMap/TreeMap)；并发安全集合优先 java.util.concurrent（ConcurrentHashMap、CopyOnWriteArrayList、ConcurrentLinkedQueue、ArrayBlockingQueue），避免粗粒度全局锁的 Vector/Hashtable。",
          "ArrayList vs LinkedList：ArrayList 底层动态 Object[] 数组，默认初容 10、1.5 倍扩容（Arrays.copyOf），随机访问 O(1)、尾插均摊 O(1)、CPU 缓存行局部性好；LinkedList 底层双向链表，按索引访问 O(n)、每节点多 24B+ 指针开销，仅在已知节点引用的头尾增删或双端队列场景适用（队列也优先 ArrayDeque）。",
          "HashMap（JDK8）核心原理：数组 + 链表 + 红黑树；扰动函数 (h = key.hashCode()) ^ (h >>> 16) 混合高低位减少碰撞；容量恒为 2 的幂以便用 (n-1)&hash 定位桶；默认负载因子 0.75，扩容 2 倍后节点仅留在原位或原位+oldCap；单桶链表长度 >= 8 且数组长度 >= 64 时树化，<= 6 时退化为链表；插入均摊 O(1)，树化后单桶最坏 O(log n)，触发扩容为 O(n)。",
          "ConcurrentHashMap 演进：JDK7 采用 Segment 分段锁（继承 ReentrantLock，默认 16 段）；JDK8 改为 Node 数组 + CAS（空桶无锁插入与 sizeCtl 状态控制）+ synchronized 锁单个桶头节点，大幅降低锁粒度；扩容支持多线程协同迁移（ForwardingNode 标记），计数采用 baseCount + CounterCell 分散竞争，且不允许 null key/value 防二义性。"
        ],
        followUps: [
          "追问：为什么 HashMap 树化阈值选 8？答：在理想随机哈希下桶内元素服从泊松分布（λ=0.5），链表长度达到 8 的概率不足千万分之一，仅在哈希冲突极端严重或遭受哈希碰撞攻击时才付出红黑树维护成本。",
          "追问：JDK7 HashMap 并发扩容为什么会死循环？JDK8 还会吗？答：JDK7 扩容采用头插法，并发转移会形成环形链表导致 get 死循环；JDK8 改为尾插法消除了死循环，但并发 put 仍存在数据覆盖与 size 不准，必须用 ConcurrentHashMap。"
        ],
        pitfalls: [
          "回答 LinkedList 插入一定比 ArrayList 快：若需按索引定位插入点，LinkedList 查找需 O(n)，且节点内存不连续导致 Cache Miss，实测往往不如 ArrayList 的 System.arraycopy。",
          "误以为 ConcurrentHashMap 允许 null 值：若 get(k) 返回 null，并发下无法区分 key 不存在还是 value 为 null，因此禁止 null。"
        ],
        codeOrDiagram: `HashMap / ConcurrentHashMap (JDK8) 桶结构:
table[0] -> null  (CHM: CAS 无锁写入首节点)
table[1] -> [Node A] -> [Node B] -> null  (CHM: synchronized 锁住 Node A)
table[2] -> [TreeBin] -> 红黑树 (链表 len >= 8 && table.length >= 64)
table[3] -> [ForwardingNode] (扩容中，引导其他线程协助迁移)`
      }
    },
    {
      id: "java-04",
      topicId: "java",
      subtopic: "Java 基础与集合",
      question: "Java 异常体系如何分类？反射机制与自定义注解的底层原理及执行顺序是什么？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-23", "hl-24", "hl-31"],
      answer: {
        directAnswer: "Java 异常根类是 Throwable，分为不可恢复的 JVM 级 Error，以及编译期强制处理的受检异常和运行时逻辑缺陷导致的非受检 RuntimeException。反射是在运行期通过方法区/堆上的 Class 元数据动态解析并调用成员；自定义注解本质只是附着在字节码上的被动元数据，必须依靠编译期 APT 或运行期反射与 AOP 切面才会生效。",
        steps: [
          "异常体系与处理原则：Error 如 OOM 不应吞掉；Checked Exception 如 IOException 需显式捕获或转译；Unchecked Exception 应靠前置校验与全局异常处理器兜底，严禁在 finally 中写 return 覆盖返回值或吞异常。",
          "反射底层与性能优化：类加载后生成唯一 Class 对象持有字段与方法元数据，支持 Spring IOC/ORM 动态装配；反射比直接调用慢，JDK 会在调用超过 15 次后动态生成字节码访问器，框架层也会缓存 Method 元数据。",
          "注解生命周期与执行顺序：运行期反射读取必须标 @Retention(RetentionPolicy.RUNTIME)；注解本身无先后顺序，在 Spring AOP 中多个切面按 @Order 从小到大呈洋葱模型包裹目标方法依次执行。"
        ],
        example: "定义操作审计注解 @AuditLog 时，必须同时标 @Target(ElementType.METHOD) 和 @Retention(RetentionPolicy.RUNTIME)，并通过 @Aspect 加 @Order(1) 切面在方法执行前后统一采集参数与结果。"
      },
      knowledgePoints: {
        summary: "Java 异常根类为 Throwable，分为不可恢复的 Error 与受检/非受检 Exception；反射在运行期通过 Class 元数据动态解析并调用成员，注解本身只是元数据标记，须由编译期 APT 或运行期反射/AOP 赋予执行语义。",
        keyPoints: [
          "异常三类划分：Error（JVM 级严重错误如 OutOfMemoryError、StackOverflowError，不应捕获）；Checked Exception（编译期强制 try-catch 或 throws，如 IOException、SQLException）；Unchecked Exception（RuntimeException 及其子类如 NPE、IllegalArgumentException，多由代码逻辑缺陷引起）。",
          "反射机制原理与用途：类加载后在方法区/堆生成唯一 Class 对象，保存构造器、字段、方法元数据；通过 Class.forName / getDeclaredMethod / setAccessible(true) 动态创建对象和调用方法；核心用于 Spring IOC/AOP、ORM 字段映射、JSON 序列化与 JUnit 测试框架。",
          "自定义注解本质：@interface 编译后继承 java.lang.annotation.Annotation，通过元注解 @Target（作用目标）、@Retention（SOURCE/CLASS/RUNTIME）、@Inherited 控制生命周期；只有 RetentionPolicy.RUNTIME 的注解才能在运行期通过反射读取。",
          "自定义注解执行顺序：注解自身无执行顺序，取决于处理框架；在 Spring AOP 中，多个切面按 @Order 或 Ordered 接口值从小到大构成洋葱模型（外层 @Around 前 -> @Before -> 内层 -> 目标方法 -> 内层 @AfterReturning/@AfterThrowing -> @After -> 外层结束）。"
        ],
        followUps: [
          "追问：反射为什么比直接调用慢，框架如何优化？答：涉及安全检查、无法被 JIT 常规内联、装箱拆箱；JDK 会在同一方法反射调用超过阈值（inflationThreshold=15）后动态生成字节码访问器，框架层也会缓存 Method/Field 元数据或改用 MethodHandle/字节码增强。",
          "追问：try-catch-finally 中如果 try 和 finally 都有 return，返回哪一个？答：finally 的 return 会覆盖 try/catch 的返回值甚至吞掉异常，严禁在 finally 中写 return。"
        ],
        pitfalls: [
          "自定义注解忘加 @Retention(RetentionPolicy.RUNTIME)，导致运行期反射 getAnnotation() 始终返回 null。",
          "把注解当成会自动执行的代码：注解仅是被动标签，真正起作用的是注解处理器（APT）或运行期拦截器/切面。"
        ],
        codeOrDiagram: `@Target(ElementType.METHOD)
@Retention(RetentionPolicy.RUNTIME)
public @interface AuditLog { String action(); }

// Spring AOP 多切面洋葱执行顺序 (Order=1 包裹 Order=2):
// Aspect1 @Before -> Aspect2 @Before -> Target()
// -> Aspect2 @AfterReturning -> Aspect2 @After -> Aspect1 @After`
      }
    },
    {
      id: "java-05",
      topicId: "java",
      subtopic: "Java 基础与集合",
      question: "什么是 Java NIO？常见设计模式中，单例模式如何保证线程安全且防破坏，有哪些典型场景？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-15", "hl-18", "hl-27"],
      answer: {
        directAnswer: "Java NIO 是面向缓冲区、支持非阻塞多路复用的 IO 模型，核心靠 Channel、Buffer 和 Selector 让少量线程监听数万并发连接，解决传统 BIO 一连接一线程的资源瓶颈。单例模式保证线程安全主要有静态内部类、DCL 双重检查锁加 volatile，以及最彻底的枚举单例——它天然免疫多线程并发、反射和反序列化破坏。",
        steps: [
          "NIO 核心机制与零拷贝：Channel 双向传输，Buffer 支持堆外 DirectByteBuffer 减少内核到用户态拷贝，Selector 在 Linux 底层走 epoll 监听就绪事件，FileChannel.transferTo 可借助 sendfile 实现零拷贝。",
          "单例模式线程安全实现：DCL 必须给静态实例加 volatile 禁止对象构造与引用赋值重排，防止拿到半初始化对象；静态内部类靠类加载互斥实现无锁懒加载；枚举单例由 JVM 保障全局唯一且防反射和反序列化攻击。",
          "工程落地与典型场景：高并发网关或 RPC 通常基于封装了 NIO 主从 Reactor 与内存池的 Netty 开发；单例常用于全局配置中心、连接池、线程池管理以及 Spring 默认单例 Bean。"
        ],
        example: "写配置管理器时，若不需要懒加载破坏测试隔离可直接用 enum ConfigManager { INSTANCE; }，若需懒加载且无反射风险则优先静态内部类 Holder，手写 DCL 时务必保留 volatile。"
      },
      knowledgePoints: {
        summary: "Java NIO 以 Channel、Buffer、Selector 为核心支持非阻塞多路复用与零拷贝，解决传统 BIO 一连接一线程的扩展瓶颈；单例模式通过类加载机制、DCL+volatile 或枚举确保全局唯一实例并防并发与反射破坏。",
        keyPoints: [
          "Java NIO 核心三件套：Channel（双向通道，支持读写与非阻塞模式）、Buffer（面向缓冲区操作，支持堆外 DirectByteBuffer 减少一次拷贝）、Selector（单线程监听多路 Channel 就绪事件，Linux 下基于 epoll 实现）；FileChannel.transferTo 可利用 OS sendfile 实现零拷贝。",
          "BIO vs NIO：BIO 面向流且读写阻塞，高并发需大量线程导致栈内存与上下文切换飙升；NIO 面向缓冲区且非阻塞，少量线程即可支撑数万并发连接，生产中常基于封装了 NIO 的 Netty 开发高性能 RPC/游戏网关。",
          "单例模式安全实现：饿汉式（类加载即初始化，天然线程安全但不能懒加载）；DCL 双重检查锁（静态变量必须加 volatile 禁止对象创建指令重排）；静态内部类（利用类初始化锁实现无锁懒加载）；枚举单例（JVM 保证唯一性，天然防反射和反序列化破坏）。",
          "常见设计模式与单例场景：高频设计模式包括工厂（解耦创建）、策略（消除大段 if-else）、代理（Spring AOP）、模板方法、责任链（拦截器）、观察者（事件总线）；单例适用于全局配置中心、线程池、数据库连接池、日志器及 Spring 默认 Bean。"
        ],
        followUps: [
          "追问：DCL 单例中不加 volatile 会出什么问题？答：instance = new Singleton() 分三步（分配内存、初始化对象、引用赋值），若发生重排使 3 先于 2，另一线程在第一次判空看到非 null 就会拿到未初始化完的半成品对象。",
          "追问：为什么说 NIO 编程复杂，实际开发多用 Netty？答：原生 NIO API 繁琐、需手写粘包/半包拆帧与断线重连，且早期 JDK 存在 Selector 空轮询导致 CPU 100% 的 Bug，Netty 封装了主从 Reactor 线程模型、零拷贝 CompositeByteBuf 与内存池。"
        ],
        pitfalls: [
          "写 DCL 单例漏掉 volatile 或只做一次判空导致高并发重复实例化。",
          "认为 NIO 在所有场景都比 BIO 快：在连接数少、每次交互数据量大且逻辑简单的场景，BIO 代码简单且无 Selector 调度开销，性能并不逊色。"
        ],
        codeOrDiagram: `// 1. DCL 懒汉单例（必须 volatile 防指令重排）
public class ConfigManager {
    private static volatile ConfigManager INSTANCE;
    private ConfigManager() {}
    public static ConfigManager getInstance() {
        if (INSTANCE == null) {
            synchronized (ConfigManager.class) {
                if (INSTANCE == null) INSTANCE = new ConfigManager();
            }
        }
        return INSTANCE;
    }
}
// 2. 枚举单例（Effective Java 推荐，天然防反射与反序列化破坏）
public enum GlobalRegistry { INSTANCE; }`
      }
    },
    {
      id: "java-06",
      topicId: "java",
      subtopic: "并发与多线程",
      question: "Java 创建线程有哪些方式？线程生命周期的 6 种状态如何流转？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-23", "hl-34"],
      answer: {
        directAnswer: "Java 创建与执行线程常见有继承 Thread、实现 Runnable、实现 Callable 配 FutureTask，以及生产最推荐的通过线程池复用执行（JDK21 还新增了虚拟线程）。线程生命周期在 Thread.State 中严格定义为 6 种状态：NEW、RUNNABLE、BLOCKED、WAITING、TIMED_WAITING 和 TERMINATED，其中最容易混淆的是竞争 synchronized 进 BLOCKED，而等待条件或 AQS 锁进入 WAITING。",
        steps: [
          "线程创建与任务解耦：直接继承 Thread 受单继承限制且任务与线程强耦合，工程上优先实现 Runnable/Callable 提交给 ThreadPoolExecutor，需要返回值和捕获异常时选 Callable 配合 Future。",
          "6 种状态流转路径：构造后为 NEW，调用 start() 进入 RUNNABLE（合入操作系统就绪与运行态）；抢 synchronized 失败进 BLOCKED；调 wait()/join()/park() 进 WAITING，带超时参数或 sleep(ms) 进 TIMED_WAITING；run 结束变 TERMINATED。",
          "高频易错细节：sleep() 不会释放已持有的锁，而 wait() 会释放监视器锁；ReentrantLock.lock() 底层走 LockSupport.park() 所以阻塞态是 WAITING 而非 BLOCKED；阻塞网络 IO 在 JVM 线程快照里仍常显示为 RUNNABLE。"
        ],
        example: "排查线上卡顿看 jstack 日志时，看到大量线程处于 BLOCKED 说明存在 synchronized 锁热点竞争，而处于 WAITING (parking) 往往是在等 ReentrantLock、线程池队列或异步 Future 结果。"
      },
      knowledgePoints: {
        summary: "Java 推荐通过 Runnable/Callable 配合线程池提交任务来复用线程；线程生命周期在 Thread.State 中严格定义为 6 种状态，核心区别在于等待监视器锁进入 BLOCKED，主动等待条件进入 WAITING/TIMED_WAITING。",
        keyPoints: [
          "创建/执行方式：①继承 Thread 重写 run()（受单继承限制、任务与线程耦合）；②实现 Runnable 传入 Thread；③实现 Callable + FutureTask（支持返回值与抛出受检异常）；④通过 ThreadPoolExecutor 线程池复用执行（生产推荐）；⑤JDK21 引入 Virtual Thread（虚拟线程）。",
          "6 种状态（Thread.State）：NEW（已构造未 start）、RUNNABLE（包含 OS 就绪 Ready 与运行中 Running）、BLOCKED（阻塞等待进入 synchronized 监视器锁）、WAITING（无超时等待唤醒）、TIMED_WAITING（带超时等待）、TERMINATED（run 执行结束或异常退出）。",
          "关键状态转换：start() 使 NEW -> RUNNABLE；竞争 synchronized 失败进入 BLOCKED，抢到锁回 RUNNABLE；调用 Object.wait() / Thread.join() / LockSupport.park() 进入 WAITING，由 notify()/unpark() 唤醒；调用 sleep(ms) / wait(ms) / join(ms) 进入 TIMED_WAITING。",
          "阻塞 IO 注意点：Java 线程在发起阻塞式网络/文件 IO 时，JVM 层面的 Thread.State 往往仍显示为 RUNNABLE，因为它在等待 OS 系统调用返回而非 JVM 锁。"
        ],
        followUps: [
          "追问：调用 ReentrantLock.lock() 没抢到锁时，线程处于 BLOCKED 还是 WAITING？答：处于 WAITING（或 TIMED_WAITING），因为 AQS 底层调用的是 LockSupport.park()，只有 synchronized 竞争失败才会进入 BLOCKED。",
          "追问：start() 和直接调 run() 有何区别？重复调用 start() 会怎样？答：直接调 run() 只是在当前线程同步执行普通方法；重复调用 start() 会抛出 IllegalThreadStateException。"
        ],
        pitfalls: [
          "把 sleep() 和 wait() 混为一谈：Thread.sleep() 不释放已持有的锁，而 Object.wait() 会释放监视器锁并进入 WaitSet。",
          "按操作系统教材回答线程只有 5 种状态而忽略 Java Thread.State 中 Ready/Running 合并为 RUNNABLE、且区分 BLOCKED 与 WAITING。"
        ],
        codeOrDiagram: `NEW --start()--> RUNNABLE (Ready / Running) --执行完毕--> TERMINATED
                   |    ^
    竞争synchronized|    | 获取锁
                   v    |
                  BLOCKED

  RUNNABLE <--notify/unpark/超时--> WAITING / TIMED_WAITING
  (触发: wait/join/park/ReentrantLock.lock vs sleep(t)/wait(t))`
      }
    },
    {
      id: "java-07",
      topicId: "java",
      subtopic: "并发与多线程",
      question: "什么是线程安全？synchronized 可以用在哪些地方、底层如何生效？Java 如何保证并发安全与并发事务准确性？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-20", "hl-23", "hl-33"],
      answer: {
        directAnswer: "线程安全是指多线程并发读写共享数据时，程序依然满足原子性、可见性和有序性，不会出现脏读、覆盖或状态撕裂。synchronized 可修饰实例方法、静态方法和同步代码块，底层靠字节码 monitorenter/monitorexit 或 ACC_SYNCHRONIZED 标志关联对象头和 ObjectMonitor 实现互斥与内存可见性。在分布式业务里，单靠 JVM 锁不够，必须组合 JUC 并发工具与数据库事务、乐观/悲观锁和幂等键端到端兜底。",
        steps: [
          "synchronized 作用范围与锁对象：修饰实例方法锁当前对象 this，修饰静态方法锁类对象 Xxx.class，修饰代码块锁括号内指定对象；同一类的实例锁与静态类锁互不互斥，工程上优先缩小代码块锁范围。",
          "Monitor 底层生效机制：字节码编译器会自动补齐异常出口 monitorexit 防止抛异常死锁；底层 ObjectMonitor 维护 owner、重入计数 recursions、竞争队列 EntryList 和等待队列 WaitSet，同时遵循 Happens-Before 规则保障解锁前修改对后续加锁线程可见。",
          "从单机并发到事务准确的分层保障：单机内依次考虑不可变对象、ThreadLocal 隔离、volatile、Atomic/CAS、synchronized/ReentrantLock 与并发集合；跨节点并发写库必须依赖 DB 事务隔离级别、乐观锁版本号更新、行锁 SELECT FOR UPDATE、Redis 分布式锁与唯一索引幂等。"
        ],
        example: "库存扣减接口切忌只给 Service 方法加 synchronized（集群多实例依然超卖），应改为数据库条件更新 UPDATE stock SET count = count - 1 WHERE sku_id = ? AND count > 0 并配订单号唯一索引防重。"
      },
      knowledgePoints: {
        summary: "线程安全指多线程交错访问共享数据时仍满足原子性、可见性与有序性；synchronized 通过对象头锁标记与 Monitor 机制实现互斥与内存语义，工程上需结合 JUC 并发工具与数据库事务/幂等机制端到端保障并发准确。",
        keyPoints: [
          "线程安全三要素（JMM 视角）：原子性（操作不可分割）、可见性（一线程修改立即刷新主存并使其他线程工作内存失效）、有序性（禁止破坏语义的指令重排）；JMM 通过 Happens-Before 规则界定跨线程可见性。",
          "synchronized 三种用法与锁对象：①修饰实例方法 -> 锁当前实例 this；②修饰静态方法 -> 锁当前类的 Class 对象（全局类锁）；③修饰代码块 -> 锁括号内显式指定的对象（推荐最小化锁范围）。",
          "synchronized 底层生效机制：同步代码块编译为 monitorenter / monitorexit 字节码（含异常出口防死锁），同步方法在方法表置 ACC_SYNCHRONIZED 标志；底层关联对象头 Mark Word 与 ObjectMonitor（记录 owner、重入计数 recursions、阻塞队列 EntryList 与等待队列 WaitSet），同时具备原子、可见、有序与可重入性。",
          "Java 并发安全与并发事务保障：单机层用不可变对象、ThreadLocal 线程隔离、volatile、Atomic/CAS、synchronized/ReentrantLock 与并发集合；跨服务/数据库并发事务层结合 DB 事务隔离级别（RC/RR）、乐观锁（version CAS 更新）、悲观锁（SELECT FOR UPDATE）、Redis 分布式锁与业务幂等唯一键。"
        ],
        followUps: [
          "追问：volatile 能保证线程安全吗？答：仅保证可见性与禁止指令重排，不保证复合操作（如 count++）的原子性；适合状态标志位和 DCL 单例，计数需用 AtomicInteger 或 LongAdder。",
          "追问：同一类里两个线程分别调用 synchronized 实例方法和 synchronized 静态方法会互斥吗？答：不会，前者锁 this 实例，后者锁 Class 对象，锁对象不同互不阻塞。"
        ],
        pitfalls: [
          "用 String 字面量或装箱整数（如 Integer.valueOf(userId)）作为 synchronized 锁对象，可能因常量池复用导致无关业务意外互斥，或超出缓存池导致锁不住同一 ID。",
          "仅靠 Java 内存锁保护数据库扣减操作：在多实例集群部署下 JVM 本地锁只能锁住单机，并发写库仍会超卖，必须配合数据库行锁/乐观锁或分布式锁。"
        ],
        codeOrDiagram: `synchronized 修饰位置   | 锁定对象          | 字节码实现
------------------------|-------------------|-------------------------------
实例方法                | 当前实例 (this)   | 方法标志 ACC_SYNCHRONIZED
静态方法                | 类对象 (Xxx.class)| 方法标志 ACC_SYNCHRONIZED
同步代码块 sync(lockObj)| 显式指定的 lockObj | monitorenter / monitorexit`
      }
    },
    {
      id: "java-08",
      topicId: "java",
      subtopic: "并发与多线程",
      question: "Java 多线程锁优化有哪些手段？轻量级锁为什么能降低开销，除了轻量级锁还能如何减少锁竞争？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-15"],
      answer: {
        directAnswer: "HotSpot JVM 的锁优化覆盖从无锁到轻量级锁、重量级锁的渐进膨胀，再配合自适应自旋和 JIT 的锁消除、锁粗化。轻量级锁能显著降低开销，是因为它在多线程交替进入临界区、无激烈冲突时，全程在用户态通过 CAS 替换对象头 Mark Word 完成加解锁，避免了陷入内核态申请互斥锁和线程挂起切换的高昂成本。业务侧想治本，则应优先消除共享、缩小锁粒度、读写分离和无锁化。",
        steps: [
          "轻量级锁降耗本质：线程在栈帧开辟 Lock Record，用一条用户态 CAS 把对象头替换为栈帧指针；只要没有真实并发冲突，就不必升级为依赖 OS pthread_mutex 的 ObjectMonitor，省去了内核切换开销（注：偏向锁因撤销成本高已在 JDK15 默认禁用）。",
          "JVM 自动优化手段：轻度竞争时自适应自旋短时间等待避免立刻挂起；JIT 通过逃逸分析对局部不逃逸对象做锁消除，把循环内高频反复加解锁合并做锁粗化。",
          "业务层减锁竞争优先级：最高效的是消除共享（ThreadLocal、不可变对象、Actor 单线程队列），其次无锁 CAS/LongAdder 分段累加，再其次读写分离（ReadWriteLock/StampedLock）和按分片/桶缩小锁粒度与缩减临界区。"
        ],
        example: "高并发接口统计 QPS 指标时，把 synchronized 计数或 AtomicLong 替换为 LongAdder，通过内部 Cell 数组分散缓存行伪共享冲突，在多线程写压测下吞吐可提升数倍。"
      },
      knowledgePoints: {
        summary: "轻量级锁通过在用户态用 CAS 替换对象头 Mark Word，避免低竞争场景陷入内核态互斥锁和线程阻塞切换；减少锁开销的治本之道是消除共享、缩小锁粒度、读写分离与无锁 CAS 化。",
        keyPoints: [
          "HotSpot 锁升级路径：无锁 -> 偏向锁（单线程重入仅校验线程 ID，JDK15 起因维护撤销成本高已默认禁用） -> 轻量级锁 -> 重量级锁；锁状态记录在对象头 Mark Word 的最后 2~3 bit。",
          "轻量级锁降开销原理：线程在自己栈帧创建 Lock Record，用单条用户态 CAS 指令将对象头 Mark Word 替换为指向 Lock Record 的指针；当多线程交替进入临界区、无真实并发冲突时，全程在用户态完成加解锁，省去了重量级锁（ObjectMonitor -> pthread_mutex）的系统调用陷入内核与线程挂起/唤醒上下文切换开销。",
          "自适应自旋与 JIT 锁优化：轻度冲突时线程短时间自旋等待（自适应自旋根据上次自旋成功率动态调整次数），避免立刻挂起；JIT 通过逃逸分析自动做锁消除（局部对象不可能被其他线程访问）和锁粗化（把循环内反复加锁合并到循环外）。",
          "业务层减少锁开销的五大策略：①缩小临界区范围（耗时 IO/计算移出锁外）；②减小锁粒度（分段锁、桶级锁、按用户/房间 ID 分片加锁）；③读写分离（ReentrantReadWriteLock / StampedLock 乐观读）；④无锁并发（CAS + Atomic / LongAdder 热点分段累加）；⑤消除共享（ThreadLocal、不可变对象、Actor 单线程队列模型）。"
        ],
        followUps: [
          "追问：什么情况下轻量级锁会膨胀为重量级锁？答：多线程同时竞争同一把锁、CAS 失败且自旋超过阈值，或者调用了 Object.wait()（需要 Monitor WaitSet），就会膨胀为重量级锁且通常在安全点前不可降级。",
          "追问：为什么高并发计数 LongAdder 比 AtomicLong 更快？答：AtomicLong 所有线程 CAS 争抢同一变量导致缓存行伪共享与大量自旋失败；LongAdder 内部维护 Cell 数组分散热点，sum() 时汇总，以空间换时间。"
        ],
        pitfalls: [
          "认为自旋锁总是比阻塞锁快：当临界区执行时间长或竞争线程数远超 CPU 核数时，自旋会白白烧满 CPU，反而拖垮吞吐量。",
          "忽视 JDK 版本变化：面试提到偏向锁时补充 JDK15（JEP 374）已将其默认废弃、JDK18+ 移除，能体现对现代 JVM 的掌握。"
        ],
        codeOrDiagram: `Mark Word 锁膨胀路径:
[无锁 01] --(线程交替进入)--> [轻量级锁 00: 用户态 CAS 栈帧 LockRecord]
                                     |
                         (并发竞争/自旋失败/wait)
                                     v
                              [重量级锁 10: 内核态 ObjectMonitor 阻塞队列]

高并发减锁优先级: 消除共享(ThreadLocal/不可变) > 无锁(CAS/LongAdder) > 读写分离 > 缩粒度`
      }
    },
    {
      id: "java-09",
      topicId: "java",
      subtopic: "并发与多线程",
      question: "生产者-消费者模式中 Java 如何防止忙等及底层原理？游戏服务端双锁（玩家锁+对局锁）如何防死锁，tryLock 失败与锁超时释放有何风险？",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-17", "hl-20"],
      answer: {
        directAnswer: "生产者-消费者防忙等的核心是事件驱动的阻塞唤醒，Java 提供 wait/notifyAll、ReentrantLock 加双 Condition，以及最常用的 BlockingQueue，底层靠 Monitor WaitSet 或 AQS 调 LockSupport.park 交出 CPU。游戏服务端同时操作玩家锁和对局锁时，最稳的防死锁方案是全系统固定加锁顺序或改为单线程房间 Actor；用 tryLock 则必须释放已持锁并带随机退避重试，且切忌强行超时剥夺正在执行临界区的本地锁。",
        steps: [
          "防忙等机制与虚假唤醒：生产首选 ArrayBlockingQueue/LinkedBlockingQueue（底层即 ReentrantLock 配 notFull/notEmpty 精准唤醒）；若手写 wait/notify 必须把条件判断放在 while 循环里防止虚假唤醒，并用 notifyAll 避免唤醒同类假死。",
          "双锁防死锁工程方案：死锁根源是循环等待，最直接的解法是全局约定锁层级——例如永远先锁 Match 再锁 Player，多玩家按 playerId 升序加锁；更彻底的架构解法是按对局 ID 路由到单线程 Actor 队列串行结算，从根上消除锁竞争。",
          "tryLock 失败与超时释放风险：tryLock(timeout) 获取第二把锁失败后必须立刻 unlock 第一把锁，再配合带随机抖动的指数退避重试防活锁；本地锁不能强行超时释放否则会破坏内存不变量，分布式锁超时提前释放则需看门狗续期加 Fencing Token 防旧写入覆盖。"
        ],
        example: "双人匹配结算时统一先锁 match.lock()，再比较 p1.id < p2.id 按升序加玩家锁，彻底破坏循环等待且零活锁；若线上排查疑似死锁可直接用 jstack <pid> 检查 Found one Java-level deadlock 报告。"
      },
      knowledgePoints: {
        summary: "防忙等靠事件阻塞唤醒（Object.wait/notify、Condition、BlockingQueue，底层通过 Monitor WaitSet 或 AQS + LockSupport.park 挂起线程）；业务双锁防死锁首选固定全局加锁顺序或单线程 Actor 化，tryLock 需回退+退避重试，且切忌强行超时释放正在执行临界区的本地锁。",
        keyPoints: [
          "生产者-消费者防忙等三种机制：①synchronized + Object.wait()/notifyAll()（释放锁并挂入 Monitor WaitSet，必须配合 while 条件检查防止虚假唤醒）；②ReentrantLock + Condition（支持 notFull/notEmpty 双条件队列精准唤醒，避免唤醒同类线程）；③BlockingQueue（如 ArrayBlockingQueue/LinkedBlockingQueue，内部即 ReentrantLock + 双 Condition，阻塞层靠 Unsafe/LockSupport.park 交出 CPU）。",
          "游戏双锁死锁成因与预防：线程 A 持玩家锁请求对局锁、线程 B 持对局锁请求玩家锁即满足死锁四条件（互斥、占有且等待、不可剥夺、循环等待）；工程上最稳妥的解法是破坏循环等待——规定全系统统一加锁顺序（如永远先锁对局再锁玩家，同级多玩家按 playerId 升序加锁），或架构上改用单线程房间 Actor / 消息队列串行处理。",
          "tryLock(timeout) 失败后的处理策略：必须先释放已持有的第一把锁（防死锁与活锁）；随后可采用带随机抖动的指数退避重试（限制最大次数），超限后快速失败返回客户端重试/降级，同时打点指标与日志告警定位锁争用热点。",
          "锁超时自动释放可行性与风险：Java 本地 ReentrantLock 不支持在持有线程未退出时强制剥夺释放（强制中断业务线程会留下半更新的内存脏状态）；分布式锁（Redis TTL）虽有超时自动释放防宕机死锁，但若业务 GC 卡顿超过 TTL 导致锁提前释放，第二节点拿到锁并发写入会引发数据撕裂，必须配合看门狗续期 + Fencing Token 递增版本号校验。"
        ],
        followUps: [
          "追问：为什么 wait() 必须写在 while 循环里而不能用 if？答：一是操作系统/JVM 可能发生虚假唤醒（Spurious Wakeup），二是 notifyAll 唤醒多个消费者时，先抢到锁的线程可能已把队列消费空，后进线程必须重新校验条件。",
          "追问：线上真的发生死锁了如何检测？答：用 jstack <pid> 或 JMX ThreadMXBean.findDeadlockedThreads() 可直接打印循环等待链及双方持有/等待的锁对象。"
        ],
        pitfalls: [
          "使用 synchronized + notify() 只唤醒随机一个线程，在多生产多消费场景可能连续唤醒同类导致全体假死（应使用 notifyAll 或 Condition 分离队列）。",
          "把 tryLock 失败后的立刻死循环重试当成解法：无随机退避会让两个线程同步反复加锁失败演变为活锁（Livelock）。"
        ],
        codeOrDiagram: `// 双锁防死锁模式 1：严格按锁层级/ID 排序（推荐，零活锁）
// 约定：永远先锁 Match 再锁 Player；多玩家按 playerId 升序加锁
synchronized (match.lock()) {
    Player first = p1.id < p2.id ? p1 : p2;
    Player second = p1.id < p2.id ? p2 : p1;
    synchronized (first.lock()) {
        synchronized (second.lock()) { /* 安全结算 */ }
    }
}

// 双锁防死锁模式 2：tryLock + 失败释放 + 随机退避
if (lockA.tryLock(50, TimeUnit.MILLISECONDS)) {
    try {
        if (lockB.tryLock(50, TimeUnit.MILLISECONDS)) {
            try { /* 业务逻辑 */ return true; }
            finally { lockB.unlock(); }
        }
    } finally { lockA.unlock(); } // 必须释放已持锁再退避重试
}`
      }
    },
    {
      id: "java-10",
      topicId: "java",
      subtopic: "并发与多线程",
      question: "Java 线程池的核心原理、7 大参数与常见类型是什么？协程与线程池相比有哪些优缺点？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-34", "hl-37"],
      answer: {
        directAnswer: "Java 线程池通过复用固定工作线程、阻塞队列缓冲与拒绝策略，把线程创建销毁开销和系统并发上限控制在安全范围内。ThreadPoolExecutor 有 7 个核心参数，任务提交严格按核心线程、阻塞队列、最大线程、拒绝策略四步流转。相比依赖 OS 内核线程的线程池，协程在用户态 M:N 调度、栈仅几 KB 且切换纳秒级，极适合十万级高并发 IO，但在纯 CPU 密集计算和同步阻塞下仍受物理核数和载体线程制约。",
        steps: [
          "7 大参数与任务提交流程：corePoolSize、maximumPoolSize、keepAliveTime、unit、workQueue、threadFactory 和 RejectedExecutionHandler；提交任务先占满 core，再入 workQueue，队列满才扩到 max，再满则执行 Abort/CallerRuns 等拒绝策略。",
          "内置线程池隐患与规范：Executors 创建的 Fixed/Single 使用无界队列易积压 OOM，Cached 最大线程为 Integer.MAX_VALUE 突增易打爆线程数；生产必须手动构造 ThreadPoolExecutor，配自定义线程名、有界队列与监控告警。",
          "协程与线程池权衡：内核线程栈约 1MB、切换陷入内核，单机通常承载数千线程；协程（如 Go goroutine、Java 21 虚拟线程）轻量挂起、同步写法拿异步吞吐，但需防 CPU 死循环或 Java synchronized pinning 霸占载体线程，仍要靠信号量保护下游资源。"
        ],
        example: "IO 密集型 RPC 聚合服务可先按 2*CPU 设 core、有界 ArrayBlockingQueue(500) 防 OOM、配 CallerRunsPolicy 或降级拒绝策略，并隔离父子任务线程池防止互相等待造成线程饥饿死锁。"
      },
      knowledgePoints: {
        summary: "线程池通过复用工作线程、队列缓冲与拒绝策略控制并发资源上限；协程（如 Go goroutine / Java 虚拟线程）在用户态调度、内存与切换开销低两个数量级，极适合高并发 IO 密集任务，但 CPU 密集计算仍受限于物理核数。",
        keyPoints: [
          "ThreadPoolExecutor 7 大参数：corePoolSize（核心线程数）、maximumPoolSize（最大线程数）、keepAliveTime + unit（非核心线程空闲存活时间）、workQueue（任务阻塞队列）、threadFactory（建议自定义命名便于排障）、handler（4 种内置拒绝策略：AbortPolicy 抛异常、CallerRunsPolicy 调用者执行、DiscardPolicy、DiscardOldestPolicy）。",
          "任务提交流程：当前线程数 < core 直接新建核心线程 -> 满则入 workQueue -> 队列满且线程数 < max 新建非核心线程 -> 达 max 触发拒绝策略；线程池底层用 AtomicInteger ctl 高 3 位存状态、低 29 位存工作线程数。",
          "常见内置线程池与隐患：FixedThreadPool / SingleThreadExecutor 默认用无界 LinkedBlockingQueue（任务积压导致 OOM）；CachedThreadPool 最大线程数 Integer.MAX_VALUE（突增请求创建海量线程 OOM）；ScheduledThreadPool 定时调度；生产必须手动构造 ThreadPoolExecutor 并设置合理有界队列与监控。",
          "协程 vs 线程池：线程池依赖 OS 内核线程，单线程栈约 1MB、切换需内核态耗时微秒级，并发数通常受限于数千级；协程由语言运行时在用户态 M:N 调度，初始栈仅几 KB、切换纳秒级，轻松支撑十万级并发 IO；缺点是协程遇到同步 CPU 死循环、CGO/JNI 阻塞或 Java synchronized pinning（JDK21-23）会拖住载体 OS 线程，且调试调用栈和压测限流仍需配合信号量/池化控制下游压力。"
        ],
        followUps: [
          "追问：核心线程数如何估算？答：经验起点为 CPU 密集型 N+1、IO 密集型 2N 或 N*(1 + WT/ST)，但生产必须以压测（监控 CPU、RT、队列堆积、下游连接池）为准，并通过动态线程池（如 DynamicTp）热调参。",
          "追问：Tomcat 的线程池提交流程和 JDK 默认 ThreadPoolExecutor 有什么区别？答：JDK 优先入队再扩容非核心线程，Tomcat 为降低 Web 请求延迟改为队列满前优先扩容到 maxThreads，再入队列缓冲。"
        ],
        pitfalls: [
          "误以为任务进入线程池时会先创建到 maximumPoolSize 再放进队列：标准 JDK 顺序是 core -> queue -> max -> reject。",
          "只关注线程池队列满了的异常，忽略父子任务共用同一线程池引发的线程饥饿死锁（父任务占满全部线程等待子任务，子任务卡在队列里永无执行机会）。"
        ],
        codeOrDiagram: `ThreadPoolExecutor 任务提交决策链:
提交任务 -> [运行线程 < core?] --Yes--> 创建核心线程执行
                  | No
            [workQueue 未满?] --Yes--> 进入阻塞队列等待
                  | No
            [运行线程 < max?]  --Yes--> 创建非核心线程执行
                  | No
            执行 RejectedExecutionHandler (Abort/CallerRuns/Discard)`
      }
    },
    {
      id: "java-11",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "JVM 运行时内存区域如何划分？堆栈分配原理是什么？StackOverflowError 何时发生、如何排查？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-23", "hl-29", "hl-34", "hl-37"],
      answer: {
        directAnswer: "JVM 运行时数据区按线程隔离分为线程私有的程序计数器、虚拟机栈、本地方法栈，以及线程共享的 Java 堆和元空间 Metaspace。基本类型局部变量和对象引用存于栈帧，对象默认在堆上优先通过线程私有 TLAB 无锁分配，经 JIT 逃逸分析还可标量替换到栈上。StackOverflowError 本质是单线程调用栈帧深度超出 -Xss 上限，排查核心是直接看报错堆栈里的循环调用链路。",
        steps: [
          "五大内存区域职责：PC 记录当前字节码行号且不会 OOM；虚拟机栈存每次方法调用的栈帧；堆是对象与 JDK7+ 字符串常量池所在地，也是 GC 主战场；JDK8 起方法区落地在本地内存 Metaspace，需设 MaxMetaspaceSize 兜底。",
          "对象堆栈分配路径：新对象先在 Eden 区的线程私有 TLAB 用指针碰撞无锁分配，避免全局锁；若 JIT 逃逸分析证明对象未逃逸出方法，直接拆散为栈上局部变量或寄存器（标量替换），根本不占堆内存。",
          "StackOverflowError 触发与排查：常见诱因是缺少终止条件的递归、实体类双向引用导致 toString/hashCode/JSON 序列化环路，或 -Xss 设得过小；排查直接抓取异常栈里反复出现的循环方法帧，修剪递归终止条件、打断对象引用环或改写为显式迭代栈，而非盲目调大 -Xss。"
        ],
        example: "JPA/MyBatis 双向关联实体在 Lombok @Data 生成的 toString() 中极易触发 StackOverflowError，可用 @ToString(exclude = ...) 或 Jackson @JsonIgnore 断开循环引用；生产堆参数建议将 -Xms 与 -Xmx 设成等值减少扩缩抖动。"
      },
      knowledgePoints: {
        summary: "JVM 内存分为线程私有的程序计数器/虚拟机栈/本地方法栈与线程共享的堆/元空间；对象默认在堆（优先 TLAB 无锁）分配，经 JIT 逃逸分析可标量替换优化到栈上；StackOverflowError 由栈帧深度超过 -Xss 上限引发，排查核心是看异常栈循环调用帧。",
        keyPoints: [
          "线程私有区域：程序计数器（唯一不会 OOM，记录当前字节码行号）、Java 虚拟机栈（每次方法调用压入栈帧，含局部变量表、操作数栈、动态链接、方法出口）、本地方法栈（服务 native 方法）。",
          "线程共享区域：Java 堆（存放几乎所有对象实例与数组、JDK7+ 字符串常量池，是 GC 主战场）；方法区（JDK8 起由本地内存 Metaspace 元空间实现，存类元数据、运行时常量池、JIT 编译产物，避免永久代 OOM 但仍需设 -XX:MaxMetaspaceSize 防止吃光宿主机内存）。",
          "堆栈分配原理：基本类型局部变量与对象引用直接存于栈帧随方法出栈自动回收；堆对象分配优先在每个线程私有的 Eden TLAB（Thread Local Allocation Buffer）上用指针碰撞无锁分配，再退化到 CAS 指针碰撞或空闲列表；若 JIT 逃逸分析确认对象未逃逸出方法，会做标量替换拆散为栈帧局部变量/寄存器，根本不进堆。",
          "StackOverflowError 触发与排查：常见于无限递归/缺少终止条件、实体类双向关联导致 toString()/hashCode()/JSON 序列化循环调用、或单方法局部变量过多/配置 -Xss 过小；排查时直接查看报错堆栈中高频重复的方法调用循环（或用 jstack 抓取），定位业务递归边界与对象引用环，必要时改递归为迭代栈，而非盲目调大 -Xss。"
        ],
        followUps: [
          "追问：JVM 堆内存参数 -Xms 和 -Xmx 为什么建议线上设成一样？答：避免堆动态扩缩容触发额外 Full GC 和操作系统内存页重分配抖动。",
          "追问：StackOverflowError 和栈相关的 OutOfMemoryError 有何区别？答：单线程请求的栈深度超过允许上限抛 StackOverflowError；多线程场景不断创建新线程耗尽系统可用内存导致无法再分配新线程栈时抛 OutOfMemoryError: unable to create native thread。"
        ],
        pitfalls: [
          "混淆 JVM 运行时数据区与 JMM（Java 内存模型）：前者是物理/逻辑内存分区（堆/栈/元空间），后者是多线程主内存与工作内存的并发可见性规范。",
          "把 JDK8 的字符串常量池仍说成在方法区/元空间里：JDK7 起 StringTable 已移至堆中，便于 GC 回收不再使用的字符串。"
        ],
        codeOrDiagram: `JVM 运行时数据区:
┌────────────────── 线程私有 ──────────────────┐
│ 程序计数器(PC) | 虚拟机栈(栈帧) | 本地方法栈 │
└──────────────────────────────────────────────┘
┌────────────────── 线程共享 ──────────────────┐
│ Java 堆 (Eden/S0/S1/Old + StringTable)       │
│ 元空间 Metaspace (本地内存: 类元信息/常量池) │
└──────────────────────────────────────────────┘`
      }
    },
    {
      id: "java-12",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "Java 垃圾回收如何判断对象存活？GC Roots、四种引用类型、分代收集（Minor/Major GC）、STW 与吞吐量如何理解？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-3", "hl-16", "hl-29", "hl-34", "hl-37"],
      answer: {
        directAnswer: "JVM 通过可达性分析判断对象存活：从栈帧局部变量、静态变量、JNI 引用等 GC Roots 出发遍历引用图，不可达对象即为可回收，避免引用计数的循环引用死结。按弱分代假说，堆分为新生代（复制算法）和老年代（标记-清除/整理）；STW 是为了在安全点冻结引用图避免并发错标，而 GC 调优的核心正是在高吞吐量与低停顿时间之间做业务权衡。",
        steps: [
          "GC Roots 与四种引用语义：强引用宁 OOM 不回收；软引用内存不足前回收，适合本地软缓存；弱引用下次 GC 必回收（如 ThreadLocalMap 的 Key）；虚引用仅绑定 ReferenceQueue 接收回收通知，用于释放 DirectByteBuffer 堆外内存。",
          "分代收集与跨代引用：新生代按 Eden:S0:S1=8:1:1 用复制算法零碎片高效清理短命对象（Minor GC），熬过年龄阈值或大对象进入老年代（Major/Full GC）；老年代指向新生代的跨代引用靠卡表和写屏障标记脏卡，免去全老年代扫描。",
          "STW 与吞吐量权衡：STW 暂停所有用户线程保障根枚举和转移一致；吞吐量等于用户执行时间占总时间比例，离线批处理追求高吞吐，在线低延迟接口则优先压缩单次 STW 停顿并极力规避 Full GC。"
        ],
        example: "线程池中使用 ThreadLocal 存用户上下文时，虽然 Entry 的 key 是弱引用会被回收，但 value 仍被线程强引用，必须在拦截器或业务 finally 中显式调用 threadLocal.remove() 防止内存泄漏。"
      },
      knowledgePoints: {
        summary: "JVM 基于可达性分析从 GC Roots 出发标记存活对象，按弱分代假说划分新生代（Eden/S0/S1 复制）与老年代（标记-清除/整理）；STW 为保证引用图快照一致性暂停用户线程，吞吐量与低延迟是 GC 调优的核心权衡。",
        keyPoints: [
          "存活判定与 GC Roots：JVM 不用引用计数（无法解决循环引用），而是从 GC Roots 出发做可达性分析；GC Roots 包括：虚拟机栈栈帧局部变量表引用、方法区静态变量与常量引用、本地方法栈 JNI 引用、活跃线程与被 synchronized 持有的锁对象。",
          "四种引用类型：①强引用（普通 new，宁 OOM 不回收）；②软引用 SoftReference（内存不足将 OOM 前回收，适合内存敏感缓存）；③弱引用 WeakReference（下次 GC 必回收，如 ThreadLocalMap 的 Entry key 防线程长期存活时的 Key 泄漏）；④虚引用 PhantomReference（无法 get 获取对象，必须绑定 ReferenceQueue，用于跟踪对象被回收事件以释放堆外内存如 DirectByteBuffer）。",
          "分代收集与新生代分区：基于绝大多数对象朝生夕灭，堆分新生代（Eden : S0 : S1 默认 8:1:1，采用复制算法零碎片，仅浪费 10% 空间）与老年代（存活率高，采用标记-清除或标记-整理）；对象每熬过一次 Minor GC 年龄+1，默认到 15（或触发动态年龄判定/大对象直接进老年代）晋升老年代。",
          "GC 类型、STW 与吞吐量：Minor GC 清理新生代（频繁、耗时短）；Major GC 清理老年代；Full GC 清理整堆+元空间（停顿长，需重点规避）；STW（Stop-The-World）指在安全点（SafePoint）暂停所有应用线程以防止并发修改引用图，发生在根枚举、最终标记及对象转移阶段；吞吐量 = 用户代码运行时间 / (用户代码时间 + GC 总时间)，与单次最大停顿时间互斥，需按批处理或在线低延迟业务权衡选型。"
        ],
        followUps: [
          "追问：ThreadLocal 为什么用弱引用做 key 还是可能内存泄漏？答：弱引用只解决了 key 的回收，但 Entry 的 value 仍被当前线程的 ThreadLocalMap 强引用；在线程池线程复用场景，使用完必须 try-finally 调用 threadLocal.remove()。",
          "追问：什么是跨代引用，Minor GC 需要扫描整个老年代吗？答：不需要，JVM 通过卡表（Card Table）+ 写屏障记录老年代指向新生代的脏卡（Dirty Card），Minor GC 只需将脏卡加入 GC Roots 扫描范围。"
        ],
        pitfalls: [
          "把 Major GC 和 Full GC 完全画等号：不同文献常混用，面试应明确指出 Major GC 狭义仅回收老年代，Full GC 回收整个堆与元空间（常见诱因：老年代满、空间分配担保失败、元空间不足、System.gc()）。",
          "误认为对象不可达就立刻被回收：若重写了 finalize() 且尚未执行过，对象会在 F-Queue 中有一次自救机会（但 finalize 已被 JDK9+ 废弃，生产严禁依赖）。"
        ],
        codeOrDiagram: `引用类型 | 回收时机               | 典型用途
---------|------------------------|----------------------------------
强引用   | 永不回收（宁抛 OOM）   | 常规业务对象
软引用   | 内存不足 OOM 前回收    | 图片/本地软缓存
弱引用   | 下次 GC 立即回收       | WeakHashMap / ThreadLocalMap Key
虚引用   | 随时回收，仅入通知队列 | DirectByteBuffer 堆外内存清理`
      }
    },
    {
      id: "java-13",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "G1 垃圾回收器的完整回收流程是什么？ZGC / Shenandoah 等现代低延迟 GC 如何突破 STW 瓶颈？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-3", "hl-5", "hl-36"],
      answer: {
        directAnswer: "G1 打破了传统连续物理分代，把堆切成约 2048 个等大 Region，借助 RSet 追踪跨区引用，通过初始标记、并发标记、最终标记和筛选回收四个阶段，在设定的停顿时间预算内优先回收垃圾比例最高的 Region。不过 G1 在对象复制转移阶段仍会 STW，而 ZGC 和 Shenandoah 借助染色指针或转发指针加读屏障，把最耗时的对象转移也改造成并发执行，从而将停顿压到亚毫秒级。",
        steps: [
          "G1 布局与数据结构：Region 动态充当 Eden、Survivor、Old 或 Humongous 大对象区；每个 Region 靠 RSet 记录跨区入向引用，避免局部回收扫描整堆，停顿预测模型按 -XX:MaxGCPauseMillis 动态挑选高收益回收集 CSet。",
          "G1 Mixed GC 四阶段：初始标记借道 Young GC 做短暂 STW；并发标记与用户线程并行遍历，用 SATB 原始快照写屏障消除并发漏标；最终标记短暂 STW 清理残留 SATB 缓冲；筛选回收 STW 并行把存活对象复制到空 Region 完成整理。",
          "ZGC / Shenandoah 亚毫秒突破：ZGC 把标记与重定位状态编入 64 位指针高位（染色指针），配合读屏障在业务线程读取已移动对象时自愈转发，实现全流程并发标记、并发转移和并发重定位，STW 基本与堆容量脱钩。"
        ],
        example: "JDK17/21 常规业务默认开启 G1，若出现 Humongous 分配失败退化 Full GC，可调大 -XX:G1HeapRegionSize 并适度降低 IHOP 提前触发并发标记；对几十 GB 大堆且 P99 严苛的服务可直接切换 -XX:+UseZGC -XX:+ZGenerational。"
      },
      knowledgePoints: {
        summary: "G1 打破连续物理分代，把堆划分为等大 Region，通过 RSet 记录跨区引用并在停顿预算内优先回收垃圾最多的 Region；ZGC/Shenandoah 进一步借助染色指针或转发指针加读屏障，把最耗时的对象转移也变成并发执行，实现亚毫秒级 STW。",
        keyPoints: [
          "G1 内存布局与核心数据结构：堆切分为 2048 个左右的等大 Region（1MB~32MB），逻辑上动态扮演 Eden/Survivor/Old/Humongous（>50% Region 大小的大对象区）；每个 Region 维护 Remembered Set（RSet）记录谁引用了我，配合卡表避免局部回收时全堆扫描；可设 -XX:MaxGCPauseMillis（默认 200ms），通过停顿预测模型优先挑选收益最高的 Region 组成回收集（CSet）。",
          "G1 并发标记与混合回收（Mixed GC）四阶段：①初始标记 Initial Mark（STW，仅标记 GC Roots 直接可达对象，借道 Young GC 几乎无额外开销）；②并发标记 Concurrent Marking（与应用线程并行遍历引用图，用 SATB 原始快照写屏障解决并发漏标）；③最终标记 Final Mark（STW，处理并发阶段遗留的少量 SATB 缓冲日志）；④筛选回收 Evacuation（STW，按停顿时间预算筛选价值最高的 Region，多线程并行复制存活对象到空 Region 完成整理）。",
          "并发标记漏标问题与 SATB：当并发阶段同时发生「黑色对象新增指向白色对象的引用」且「灰色对象断开到该白色对象的原有引用」时会漏标；G1 采用 SATB（Snapshot-At-The-Beginning）写前屏障，在引用被覆盖删除时记录旧引用，确保标记开始时存活的对象都不会被误删（代价是少量浮动垃圾留待下次回收）。",
          "ZGC 与 Shenandoah 突破点：G1 的对象转移阶段仍需 STW，堆越大停顿风险越高；ZGC（JDK15 生产可用、JDK21 支持分代 ZGC）利用 64 位指针高位做染色指针（Colored Pointers）+ 读屏障（Load Barrier），在用户线程读取被移动对象时自愈更新指针，实现并发标记、并发转移与并发重定位，STW 仅在根节点扫描且稳定在亚毫秒级（不随堆大小线性增长）；Shenandoah 则通过对象头 Brooks 转发指针 + 读屏障实现类似并发压缩。"
        ],
        followUps: [
          "追问：G1 什么情况下会退化为串行 Full GC？答：分配速率超过并发标记/回收速率（Evacuation Failure / To-Space Exhausted）、巨型对象 Humongous 连续空间不足导致碎片，需通过合理调大堆、降低 IHOP 阈值（提早触发并发标记）或调大 Region 尺寸规避。",
          "追问：JDK8 到 JDK21 默认 GC 如何演进？答：JDK8 默认 Parallel GC（吞吐优先），JDK9~21 默认 G1（平衡吞吐与延迟），超大堆/严苛 P99 延迟服务逐步迁移至分代 ZGC（-XX:+UseZGC -XX:+ZGenerational）。"
        ],
        pitfalls: [
          "误以为 G1 的筛选回收阶段是完全并发无 STW 的：G1 只有并发标记阶段与应用线程并发，真正复制转移存活对象（Evacuation）仍会触发 STW。",
          "盲目把 -XX:MaxGCPauseMillis 设得过小（如 10ms）：会导致每次能回收的 Region 太少，垃圾积累速度超过回收速度，最终反过来触发漫长的 Full GC。"
        ],
        codeOrDiagram: `G1 Mixed GC 核心四阶段:
[1.初始标记 STW] -> [2.并发标记 (SATB写屏障)] -> [3.最终标记 STW] -> [4.筛选回收 STW]
   (借道 YoungGC)     (与应用并行,无停顿)         (处理SATB缓冲)     (按预算并行复制CSet)

低延迟 GC 演进对比:
G1         : 并发标记 + STW 复制转移    -> 停顿 10~200ms 级别
ZGC (分代) : 染色指针 + 读屏障并发转移  -> 停顿 < 1ms（与堆大小基本无关）`
      }
    },
    {
      id: "java-14",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "JVM 类加载过程与双亲委派模型是什么？解释执行、JIT 与 AOT 有何区别，为什么机器码比字节码快，JVM 如何实现跨平台？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-17", "hl-32", "hl-37"],
      answer: {
        directAnswer: "类加载依次经历加载、链接（验证、准备、解析）和初始化，双亲委派要求子加载器先向上委派给父加载器，保证核心类库不被篡改且全局唯一。JVM 通过源码编译成平台无关字节码、各操作系统由对应 JVM 解释或 JIT 编译成原生指令实现跨平台；机器码比字节码快不只是省了解释器分发开销，更关键在于 JIT 能结合运行期 Profile 做方法内联、去虚拟化和逃逸分析等激进优化。",
        steps: [
          "类加载与双亲委派边界：链接的准备阶段只给普通 static 变量赋零值，真正赋值和静态块执行在初始化 <clinit>()；双亲委派在 SPI（如 JDBC 通过线程上下文类加载器逆向加载驱动）和 Tomcat 多应用隔离等场景会被按需打破。",
          "解释执行、JIT 与 AOT 对比：解释器逐条解码启动快但慢；HotSpot 分层编译用 C1/C2 将热点代码编为原生机器码，需预热但长跑峰值吞吐最高；AOT（如 GraalVM Native Image）构建期直接编原生镜像，启动毫秒级、省内存，但受限于封闭世界分析且缺失运行时 PGO。",
          "机器码快的核心本质：除消除字节码取指解码循环外，JIT 依据线上真实分支频率和类型分布执行方法内联、锁消除、栈上标量替换和向量化，这些运行时优化甚至能让热点 Java 代码在稳态吞吐上追平静态编译语言。"
        ],
        example: "Java 微服务刚发布上线或压测初期 RT 偏高，往往是因为热点链路仍在解释执行尚未触发 C2 编译，工程上需配置灰度预热（Warm-up）流量，待 JIT 编译稳定后再切入全量。"
      },
      knowledgePoints: {
        summary: "类加载经加载、链接（验证/准备/解析）、初始化，双亲委派保障核心类唯一与安全；JVM 以平台无关字节码实现跨平台，运行期用解释器保证快启动、JIT 结合运行时 Profile 把热点代码编译为高度优化的原生机器码，消除翻译开销并获得超越静态编译的优化质量。",
        keyPoints: [
          "类加载与链接流程：加载（读取 .class 二进制流生成 Class 对象）-> 链接（①验证字节码安全；②准备：为 static 变量在方法区分配内存并赋零值，static final 基本类型常量直接赋真值；③解析：将常量池符号引用转为直接引用）-> 初始化（执行 <clinit>() 静态代码块与赋值）。",
          "双亲委派模型：类加载器收到请求先委派给父类加载器（Application -> Platform/Ext -> Bootstrap），只有父类无法加载时才自己尝试加载；优点是防止核心 API（如 java.lang.String）被篡改且避免类重复加载；典型打破场景：SPI 机制（JDBC 驱动通过 ThreadContextClassLoader 逆向加载）、Tomcat 为隔离不同 Web 应用优先自行加载 WebApp 类。",
          "解释执行 vs JIT vs AOT：字节码是 JVM 抽象栈指令；解释器逐条解码分发执行，启动快但每条指令都有分发翻译开销；HotSpot 分层编译（Tiered Compilation）通过方法调用/回边计数器识别热点代码，由 C1（快编译轻优化）和 C2（激进优化）将其编译为原生机器码存入 CodeCache；AOT（如 GraalVM Native Image）构建期直接编成机器码，启动与内存极优，但缺少运行时 Profile 且动态反射/代理受限。",
          "机器码为何更快 + 跨平台原理：原生机器码不仅省去了解释器的取指-解码-分派循环，更重要的是 JIT 基于运行时收集的分支频率和类型 Profile 能做方法内联、去虚拟化、逃逸分析（栈上分配/锁消除）、公共子表达式消除和向量化，这些优化质量远超单纯省下翻译耗时；JVM 跨平台的本质是「源码 -> 统一字节码规范」一次编译，不同 OS/CPU 架构上由各自版本的 JVM 后端翻译/JIT 编译为对应指令集。"
        ],
        followUps: [
          "追问：为什么刚启动的 Java 服务压测 RT 很高，跑一会儿就降下来了？答：冷启动阶段方法还在解释执行且类与缓存未预热，跑一段时间触发 JIT C2 编译并完成内联优化后性能才达到稳态，因此线上发布和压测都需要预热（Warm-up）。",
          "追问：两个不同 ClassLoader 加载的同一份 .class 文件，instanceof 判断相等吗？答：不相等，JVM 中类的唯一性由「类加载器实例 + 全限定类名」共同决定。"
        ],
        pitfalls: [
          "只答机器码比字节码快是因为少了翻译步骤，漏掉 JIT 运行期 Profile 驱动的激进代码优化（如方法内联、去虚拟化、逃逸分析）才是拉大性能差距的关键。",
          "混淆链接的准备阶段与初始化阶段：准备阶段只给普通 static int x = 123 赋零值 0，真正赋值为 123 发生在初始化阶段的 <clinit>()。"
        ],
        codeOrDiagram: `类加载生命周期:
Loading -> Linking(Verification -> Preparation -> Resolution) -> Initialization

执行引擎对比:
模式   | 启动速度 | 峰值吞吐 | 核心优化能力
-------|----------|----------|-----------------------------------------
解释器 | 最快     | 较低     | 无，逐条解码执行字节码
JIT    | 中等(需预热)| 最高  | 运行时 PGO: 方法内联/去虚拟化/逃逸分析
AOT    | 极快(ms) | 较高     | 静态封闭世界分析，无运行期动态去虚拟化`
      }
    },
    {
      id: "java-15",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "为什么 Java 调用 C 库要专门写 JNI 而不像 Go 那样直接调用？Java 程序在 x86 能跑而在 ARM 不能跑的原因及 Maven 打包加载 .so 的方案？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-35", "hl-37"],
      answer: {
        directAnswer: "Java 跑在 JVM 托管沙箱里，不仅屏蔽了底层内存布局，GC 还会随时移动堆上对象，所以 C 代码不能直接拿对象指针或按 C ABI 互调，必须通过 JNI 规范的命名与 JNIEnv 句柄桥接；而 Go 直接编译成原生机器码且对象不移动，所以能通过 CGO 直接嵌入 C 头文件。Java 程序在 x86 正常但在 ARM 报错，最常见原因是项目或依赖内嵌的 JNI .so 只编了 x86_64 架构。",
        steps: [
          "JNI 桥接原因与新演进：JNI 通过 Local/Global Ref 间接句柄、拷贝和异常映射隔离 JVM GC 与原生 C 内存（JDK22 已引入更安全的 FFM API 逐步替代 JNI）；注意 C 侧申请的字符串和全局引用必须成对释放，否则引发堆外原生内存泄漏。",
          "x86 与 ARM 跨架构排错清单：首查 UnsatisfiedLinkError（如 Netty epoll、RocksDB、Snappy、自研 .so 缺失 aarch64 版本），其次核对基础镜像 JDK 架构、glibc 与 Alpine musl 兼容性以及平台专属 JVM 参数。",
          "Maven 多架构 .so 打包与加载：将交叉编译后的动态库按 linux-x86_64/linux-aarch64 放入 resources 或用 os-maven-plugin 按 classifier 发布；运行期在 static 块读取 os.name 与 os.arch，将对应 .so 流式解压到临时文件再调用 System.load(绝对路径) 并设 deleteOnExit。"
        ],
        example: "操作系统 dlopen 无法直接加载 JAR 压缩包里的 .so，必须先通过 getResourceAsStream 复制到 Files.createTempFile 临时目录再用 System.load() 加载，容器迁移到 ARM Graviton 时也需同步升级支持 linux-aarch_64 的 Netty/Snappy 依赖。"
      },
      knowledgePoints: {
        summary: "Java 处于 JVM 托管沙箱且 GC 会移动对象，C 代码必须通过 JNIEnv 句柄与标准签名桥接，无法像原生编译的 Go CGO 直接嵌入 C 头文件调用；跨平台 Java 程序在 ARM 失败最常见根因是内置 JNI 本地库架构不匹配，Maven 需按 os/arch classifier 分架构打包并动态解压加载。",
        keyPoints: [
          "为什么 Java 必须写 JNI 而非直接调 C：JVM 屏蔽了底层内存布局且 GC（如 G1/ZGC）会在堆中移动对象，C 代码无法直接拿到稳定的 Java 对象指针或按 C ABI 调用字节码；JNI 充当安全边界，通过固定命名规则（Java_pkg_Class_method）和 JNIEnv* 函数表提供间接引用（Local/Global Ref）、字符串拷贝与异常传递（注：JDK22 已推出 FFM API 替代繁琐 JNI）。",
          "对比 Go CGO：Go 直接编译为原生机器码且无对象移动式 GC，通过 import \"C\" 可在源码注释直接引入 C 头文件并由 cgo 工具自动生成胶水代码；但 CGO 调用仍需切换至系统栈并独占 OS 线程 M，开销远高于普通 Go 调用。",
          "Java 程序 x86 能跑、ARM 报错的四大原因：①项目或第三方依赖（如 Netty epoll、RocksDB、OpenCV、Snappy）内嵌的 JNI .so 仅编译了 x86_64 版本，ARM 下抛出 UnsatisfiedLinkError；②部署环境 JDK/JRE 本身或底层 libc（glibc vs musl/Alpine）架构不兼容；③使用了平台特定 JVM 参数、x86 内建指令或 Unsafe 非对齐内存访问；④容器镜像基础层架构拉取错误。",
          "Maven 打包与加载多架构 .so 实践：将交叉编译好的 libfoo.so 按目录放入 src/main/resources/natives/linux-x86_64/ 与 linux-aarch64/（或借助 os-maven-plugin 生成 os.detected.classifier 发布架构专属依赖）；运行期在 static 块检测 System.getProperty(\"os.name\") 与 \"os.arch\"，将对应 .so 流式释放到临时文件后调用 System.load(tempFile.getAbsolutePath())，并注册 deleteOnExit()。"
        ],
        followUps: [
          "追问：System.loadLibrary(\"foo\") 和 System.load(\"/abs/path/libfoo.so\") 有什么区别？答：loadLibrary 依赖 java.library.path 搜索并按系统规则自动补全 lib 前缀与 .so/.dylib/.dll 后缀；load 接收绝对路径，适合从 JAR 解压到临时目录后精确加载。",
          "追问：JNI 调用如何避免原生内存泄漏？答：C 侧通过 GetStringUTFChars / NewGlobalRef 申请的资源必须成对调用 ReleaseStringUTFChars / DeleteGlobalRef，否则脱离 JVM GC 管控会导致进程 RSS 持续上涨直至被 OS OOM Killer 杀掉。"
        ],
        pitfalls: [
          "以为纯 Java 跨平台就绝对不会遇到 x86/ARM 差异：生产中大量高性能基础组件（压缩、加解密、网络 epoll、数据库驱动）都暗藏 JNI 本地库。",
          "把 .so 直接打进 JAR 后试图用 System.load(\"jar:file:...!/lib.so\") 加载：操作系统 dlopen 无法直接打开压缩包内条目，必须先解压到文件系统临时路径。"
        ],
        codeOrDiagram: `// Maven 多架构 .so 资源布局 + 运行期加载模板
// src/main/resources/natives/
//   ├── linux-x86_64/libdemo.so
//   └── linux-aarch64/libdemo.so

static {
    String arch = System.getProperty("os.arch").contains("aarch64") ? "linux-aarch64" : "linux-x86_64";
    Path tmp = Files.createTempFile("libdemo-", ".so");
    tmp.toFile().deleteOnExit();
    try (InputStream in = NativeLib.class.getResourceAsStream("/natives/" + arch + "/libdemo.so")) {
        Files.copy(in, tmp, StandardCopyOption.REPLACE_EXISTING);
    }
    System.load(tmp.toAbsolutePath().toString());
}`
      }
    },
    {
      id: "java-16",
      topicId: "java",
      subtopic: "JVM 内存、GC 与执行引擎",
      question: "线上 Java 应用 CPU 和内存占用飙高如何用 JVM 工具排查？常见性能分析工具（JProfiler / Async-Profiler / Arthas）的底层原理是什么？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-31", "hl-37"],
      answer: {
        directAnswer: "线上 CPU 飙高按四步收敛：top -Hp 找最耗 CPU 的线程，转十六进制 nid，用 jstack 抓调用栈定位死循环或锁自旋，同时用 jstat 核对是不是频繁 Full GC 占满 CPU。内存飙高先区分堆内还是堆外，再按 jstat 看趋势、jmap -histo 看对象排行、摘流 dump 堆快照交 MAT 查 GC Roots 泄漏链。线上诊断优先低开销采样工具如 Async-Profiler 和动态挂载的 Arthas。",
        steps: [
          "CPU 飙高定位闭环：top -Hp <pid> 锁定线程 TID -> printf \"%x\\n\" 转 nid -> jstack <pid> 查对应栈帧代码行；若高耗线程是 GC Thread，立刻 jstat -gcutil 确认老年代是否爆满引发连续 Full GC。",
          "内存飙高定位闭环：对比进程 RSS 与 -Xmx 区分堆内和堆外（Metaspace/DirectByteBuffer/JNI 用 NMT 加 jcmd VM.native_memory 排查）；堆内泄漏先摘除线上流量再执行 jmap -dump 避免长时间 STW 拖垮集群，用 MAT 支配树追根溯源。",
          "剖析工具底层原理对比：JProfiler 等插桩式（Instrumentation）靠 JVMTI/字节码插探针，精度高但开销大且干扰 JIT；Async-Profiler 等采样式靠 AsyncGetCallTrace + perf_events 绕过安全点偏差，开销低于 2% 可直连生产；Arthas 基于 Attach API 动态织入字节码做实时 trace/watch。"
        ],
        example: "线上怀疑某接口偶发慢或内存分配暴涨时，不直接对 32GB 大堆 jmap -dump，而是启动 Arthas 执行 profiler start --event alloc 生成 60 秒内存分配火焰图，几分钟即可无损定位热点分配栈。"
      },
      knowledgePoints: {
        summary: "CPU 飙高按「top -Hp 找线程 -> 十六进制转 nid -> jstack 定位栈帧 + jstat 排除频繁 GC」四步收敛；内存飙高按「jstat 看各代趋势 -> jmap dump 堆快照 -> MAT 查支配树与 GC Roots 泄漏链」闭环定位。",
        keyPoints: [
          "CPU 飙高标准排查链路：①top 确认高耗 Java PID；②top -Hp <pid> 找到最耗 CPU 的线程 TID；③printf \"%x\\n\" <tid> 转为十六进制 nid；④jstack <pid> | grep -A 30 0x<nid> 定位具体代码行（死循环、正则回溯、自旋锁竞争）；若高耗线程是 GC Thread，立刻用 jstat -gcutil <pid> 1000 查是否陷入频繁 Full GC。",
          "内存飙高与 OOM 排查链路：①先区分堆内还是堆外（top 看 RSS vs jstat 看堆使用，Metaspace/DirectByteBuffer/JNI 泄漏需用 -XX:NativeMemoryTracking=summary + jcmd VM.native_memory 定位）；②堆内持续上涨且 FGC 后不回落，先用 jmap -histo:live <pid> | head -n 30 快速看大对象分布；③必要时摘流后 jmap -dump:live,format=b,file=heap.hprof <pid>（或预先配置 -XX:+HeapDumpOnOutOfMemoryError），导入 Eclipse MAT 分析 Dominator Tree 与 Path to GC Roots。",
          "线上无侵入排障利器 Arthas：基于 Java Instrumentation + Attach API 动态挂载，常用 thread -n 3（一键找最忙线程）、trace（定位慢方法内耗时子调用）、watch（观测出入参与异常）、profiler start（生成 CPU/Alloc 火焰图）。",
          "性能分析工具底层原理对比：①插桩式（Instrumentation，如 JProfiler 部分模式、JaCoCo 覆盖率）：通过 JVMTI/字节码改写在方法出入口插入计时/探针字节码，精度高但开销大且影响 JIT 内联；②采样式（Sampling，如 Async-Profiler / JFR）：定时信号中断线程读取调用栈，Async-Profiler 利用 HotSpot AsyncGetCallTrace + perf_events 绕过安全点偏差（Safepoint Bias），开销 < 2% 可直接用于生产。"
        ],
        followUps: [
          "追问：线上大堆（如 32GB）直接执行 jmap -dump 会有什么风险？答：jmap -dump 会触发长时间 STW 导致服务假死与请求超时，生产必须先将节点从注册中心摘除流量后再 dump，或改用低开销的 Async-Profiler 分配火焰图定位内存热点。",
          "追问：什么是 Safepoint Bias（安全点偏差）？答：传统基于 JVMTI GetStackTrace 的采样器只能等到线程进入安全点才抓栈，热点循环若没有安全点就会被漏采，导致火焰图失真。"
        ],
        pitfalls: [
          "看到进程内存 RSS 远超 -Xmx 就误判 JVM 参数失效：-Xmx 只限制 Java 堆，RSS 还包括 Metaspace、线程栈、CodeCache、DirectByteBuffer 和 JNI 分配的原生内存。",
          "只背命令不先保现场：线上排查前应先保留告警时间窗监控、日志和快照，避免直接重启导致故障根因彻底丢失。"
        ],
        codeOrDiagram: `# CPU 飙高四步定位
top -Hp <pid>                        # 1. 找到高 CPU 线程 TID
printf "%x\n" <tid>                  # 2. 转为十六进制 nid
jstack <pid> | grep -A 30 0x<nid>    # 3. 定位阻塞/死循环代码行
jstat -gcutil <pid> 1000 5           # 4. 核对是否由频繁 GC 导致

# 内存泄漏快速定位
jmap -histo:live <pid> | head -n 25  # 轻量查看存活对象排行
jcmd <pid> VM.native_memory summary  # 排查堆外/元空间/线程栈泄漏`
      }
    },
    {
      id: "java-17",
      topicId: "java",
      subtopic: "Spring 生态与构建工具",
      question: "Spring Boot 常用注解及自动装配原理、Spring Boot 与 Spring Cloud 的区别、MyBatis 动态 SQL 用法，以及 Maven 与 Gradle 有何区别？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-18", "hl-23", "hl-29", "hl-37"],
      answer: {
        directAnswer: "Spring Boot 的核心是约定优于配置，通过 @SpringBootApplication 里的 @EnableAutoConfiguration 扫描自动配置清单，再按 @Conditional 条件按需装配 Bean，大幅简化单个服务开发；Spring Cloud 则在其之上提供注册发现、网关、熔断与配置中心等微服务治理套件。MyBatis 靠 XML 动态标签加 #{} 预编译安全拼接 SQL；构建工具上 Maven 规范稳重，Gradle 靠 DAG 增量构建与缓存更适合大型多模块提速。",
        steps: [
          "Spring Boot 自动装配与高频注解：启动类组合配置、组件扫描与自动装配（读取 AutoConfiguration.imports 按类路径和缺失 Bean 条件生效）；业务常用 @Service/@RestController、@Autowired/@Resource、@ConfigurationProperties 及 @Transactional（注意自调用或非 public 会导致代理失效）。",
          "Spring Boot 与 Spring Cloud 定位与取舍：Boot 解决单个应用快速启动与 Starter 集成，Cloud 解决分布式多服务协同治理；团队规模小或业务边界未清晰时优先模块化 Spring Boot 单体，避免过早引入微服务网络延迟与运维复杂度。",
          "MyBatis 动态 SQL 与构建工具对比：常用 <where>/<if>/<set>/<choose>/<foreach> 动态拼接查询并自动裁剪多余关键字，传参一律用 #{} 预编译防 SQL 注入，排序字段等动态标识符必须经白名单校验才可用 ${}；Maven 以 XML 和固定生命周期见长，Gradle 以 Kotlin/Groovy DSL 和 DAG 增量缓存胜出。"
        ],
        example: "模糊查询与动态排序中，LIKE 写法用 CONCAT('%', #{keyword}, '%')，ORDER BY 列名通过后端 Map 白名单映射后再拼 ${sortCol}，既保安全又满足动态 SQL 需求。"
      },
      knowledgePoints: {
        summary: "Spring Boot 用约定优于配置和自动装配简化单体服务开发，Spring Cloud 在其之上提供微服务治理全家桶；MyBatis 借动态 SQL 标签与 #{} 预编译安全拼接条件；Maven 胜在规范稳定，Gradle 胜在 DAG 增量构建速度与 DSL 灵活性。",
        keyPoints: [
          "Spring Boot 核心注解：启动类 @SpringBootApplication（组合 @SpringBootConfiguration + @EnableAutoConfiguration + @ComponentScan，通过 AutoConfiguration.imports 按 @ConditionalOnClass/@ConditionalOnMissingBean 条件装配）；Bean 与注入（@Component/@Service/@Repository/@RestController/@Configuration/@Bean/@Autowired/@Resource）；Web（@RequestMapping/@PathVariable/@RequestParam/@RequestBody）；事务与配置（@Transactional/@Value/@ConfigurationProperties）。",
          "Spring Boot vs Spring Cloud：Spring Boot 聚焦单个微服务的快速开发与运行（内嵌 Tomcat、Starter、Actuator）；Spring Cloud 是基于 Spring Boot 的分布式微服务治理套件（注册发现 Nacos/Eureka、网关 Gateway、声明式调用 OpenFeign、限流熔断 Sentinel、配置中心）；选型依据是团队规模与服务拆分复杂度，中小项目直接单体/模块化 Spring Boot 即可，避免盲目上微服务引入分布式事务与运维成本。",
          "MyBatis 动态 SQL：通过 OGNL 表达式与 XML 标签（<if>、<where> 自动去除多余 AND/OR、<set> 去多余逗号、<choose>/<when>/<otherwise>、<foreach> 批量 IN/INSERT、<trim>、<sql>/<include> 复用片段）动态组装语句；核心安全底线是参数占位一律用 #{}（PreparedStatement 预编译防 SQL 注入），${} 仅在表名/排序字段白名单校验后使用。",
          "Maven vs Gradle：Maven 基于声明式 XML（pom.xml）与固定生命周期（clean/compile/test/package/install），约定统一、学习成本低、老牌后端生态稳固；Gradle 基于 Groovy/Kotlin DSL 与有向无环图（DAG）任务模型，支持增量构建、构建缓存与常驻守护进程（Daemon），大型多模块项目与 Android 构建速度显著领先。"
        ],
        followUps: [
          "追问：@Transactional 注解在哪些常见场景会失效？答：非 public 方法、类内部 this.xxx() 自调用绕过 Spring 代理、异常被 try-catch 吞掉未抛出、抛出受检异常但未配 rollbackFor = Exception.class、或数据库引擎不支持事务。",
          "追问：@Autowired 和 @Resource 的区别？答：@Autowired 是 Spring 注解默认按类型 byType 注入（可配 @Qualifier 指定名称）；@Resource 是 JSR-250 标准注解默认按名称 byName 匹配，找不到再回退 byType。"
        ],
        pitfalls: [
          "在 MyBatis 的 LIKE 或 ORDER BY 中直接拼接 ${keyword} 导致 SQL 注入漏洞：LIKE 应写 CONCAT('%', #{keyword}, '%')，排序字段必须走后端枚举白名单映射。",
          "以为引入 Spring Cloud 就能自动提高系统性能：微服务会增加网络序列化与链路延迟，其核心价值是组织解耦、独立扩容与容错治理。"
        ],
        codeOrDiagram: `<!-- MyBatis 动态 SQL 示例（where 自动处理首个 AND，#{} 防注入） -->
<select id="findUsers" resultType="User">
  SELECT id, name, status FROM users
  <where>
    <if test="status != null">AND status = #{status}</if>
    <if test="ids != null and ids.size() > 0">
      AND id IN
      <foreach collection="ids" item="id" open="(" separator="," close=")">
        #{id}
      </foreach>
    </if>
  </where>
</select>`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
