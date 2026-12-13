(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "net-01",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "OSI 七层模型与 TCP/IP 四层/五层模型各层职责及典型协议是什么？TCP 和 OSPF 分别在哪一层？",
      difficulty: "basic",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-10", "hl-19", "hl-24", "hl-26", "hl-28", "hl-33"],
      answer: {
        directAnswer: "网络分层为了解耦复杂度。OSI 七层自底向上为物理、数据链路、网络、传输、会话、表示、应用层；TCP/IP 五层合并顶三层为应用层，四层再合并底两层为网络接口层。其中 TCP 在传输层（L4），而 OSPF 直接封在 IP 报文中（协议号 89），属于网络层（L3）。",
        steps: [
          "逐层报出职责与典型协议：物理层传比特流（光纤/网卡）；数据链路层封帧做 MAC 寻址（Ethernet/ARP/交换机）；网络层管路由选路（IP/ICMP/OSPF/路由器）；传输层管端到端进程通信（TCP/UDP）；应用层面向业务（HTTP/DNS/SSH）。",
          "点出数据封装与解封装方向：发送时从应用数据依次加 TCP/UDP 头成段、加 IP 头成包、加帧头帧尾成帧，最后转比特流；接收端反向逐层剥离头部。",
          "精准回应 OSPF/BGP/ARP 挖坑点：OSPF 直接跑在 IP 之上（协议号 89）属于网络层；对比而言 RIP 基于 UDP 520、BGP 基于 TCP 179，封装在应用层但功能服务于网络层路由；ARP 封在以太网帧中介于 L2 和 L3 之间。"
        ],
        example: "面试官追问“交换机、路由器、LVS、Nginx 分别工作在哪一层”时，可以顺口对应：二层交换机在 L2 看 MAC，路由器在 L3 看 IP，LVS 在 L4 看 IP+端口，Nginx 反向代理在 L7 解析 HTTP 报文。"
      },
      knowledgePoints: {
        summary: "分层通过解耦降低网络复杂度，每层只依赖下层服务并向上层提供接口；TCP 在传输层（L4），OSPF 直接封装在 IP 报文中属于网络层（L3）。",
        keyPoints: [
          "OSI 七层自底向上：物理层（比特流/网卡/光缆）→ 数据链路层（帧/MAC/以太网/ARP）→ 网络层（分组/IP/ICMP/OSPF）→ 传输层（段/TCP/UDP）→ 会话层（建立/管理会话）→ 表示层（编解码/加密/压缩）→ 应用层（HTTP/DNS/SMTP/FTP）。",
          "TCP/IP 五层模型将 OSI 顶部三层合并为应用层；TCP/IP 四层模型进一步把物理层和数据链路层合并为网络接口层。",
          "TCP 属于传输层（L4），负责端到端可靠字节流传输；OSPF 直接封装在 IP 报文中（IP 协议号 89），不依赖 TCP/UDP，属于网络层（L3）内部网关路由协议。",
          "数据封装顺序：应用数据 → +TCP/UDP 头（段）→ +IP 头（包）→ +帧头/帧尾（帧）→ 比特流；接收端按相反顺序逐层解封装。"
        ],
        followUps: [
          "BGP、RIP 和 OSPF 分别在哪一层？：OSPF 直接跑在 IP 上属网络层；RIP 基于 UDP 520、BGP 基于 TCP 179，从封装看在应用层，但功能服务于网络层路由。",
          "ARP 属于数据链路层还是网络层？：传统归类介于 L2 与 L3 之间，它直接封装在以太网帧中（EtherType 0x0806），无 IP 首部，用于为网络层 IP 解析链路层 MAC。"
        ],
        pitfalls: [
          "把 OSPF 误记成传输层或应用层协议（面试高频挖坑点，务必答出 IP 协议号 89）。",
          "只背层名不举典型协议，或混淆交换机（L2）与路由器（L3）的工作层级。"
        ],
        codeOrDiagram: [
          "OSI 七层         TCP/IP 五层      典型协议与设备",
          "--------------------------------------------------------------",
          "应用/表示/会话   应用层 (L7)      HTTP, HTTPS, DNS, SSH, BGP",
          "传输层           传输层 (L4)      TCP, UDP (四层负载均衡 LVS)",
          "网络层           网络层 (L3)      IP, ICMP, OSPF(协议号89) (路由器)",
          "数据链路层       数据链路层 (L2)  Ethernet, ARP, VLAN (二层交换机)",
          "物理层           物理层 (L1)      双绞线, 光纤, 中继器, 集线器"
        ].join("\n")
      }
    },
    {
      id: "net-02",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "ARP 协议的工作原理是什么？广播与组播有何区别？简述 DHCP 动态分配 IP 的过程。",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-26"],
      answer: {
        directAnswer: "ARP 靠同网段二层广播问 IP、目标单播回 MAC 并写缓存；广播泛洪全广播域且默认不过路由，组播用 D 类地址仅投递订阅组且可跨网段；DHCP 基于 UDP 68/67，通过 Discover、Offer、Request、ACK 四步自动分配 IP 与网关。",
        steps: [
          "讲清 ARP 交互与跨网段细节：本机查 ARP 表未命中 → 广播 ARP Request（目标 MAC 全 F）→ 目标机单播 ARP Reply → 双方缓存并设老化时间；注意跨网段访问时 ARP 解析的是默认网关的 MAC，不是远端服务器的 MAC。",
          "对比广播与组播：广播（FF:FF:FF:FF:FF:FF / 255.255.255.255）所有设备都得收包解包，易引发广播风暴；组播（224.0.0.0~239.255.255.255）靠 IGMP 加入组播组，仅组内成员接收，适合直播分发与集群心跳。",
          "按 DORA 讲透 DHCP 与续租：Client 广播 Discover 找服务器 → Server 回 Offer 提供可用 IP → Client 广播 Request 确认选定某台服务器（广播的目的是通知其他落选服务器收回预留 IP）→ Server 回 ACK 确认租约；租期到 50% 单播续租，87.5% 失败再广播重绑。"
        ],
        example: "高可用架构里常见的「免费 ARP（Gratuitous ARP）」是很好的加分例子：Keepalived 发生 VIP 主备漂移时，新主节点会发源 IP 和目的 IP 都是 VIP 的 ARP 广播，强制刷新交换机和周边机器的 MAC 映射表。"
      },
      knowledgePoints: {
        summary: "ARP 通过同网段二层广播将 IP 解析为 MAC 并单播应答；广播泛洪给域内全部主机而组播仅投递给订阅组；DHCP 通过 DORA 四步报文自动分配 IP 与网关。",
        keyPoints: [
          "ARP 流程：主机先查本地 ARP 缓存表，未命中则在局域网广播 ARP Request（目标 MAC 为 FF:FF:FF:FF:FF:FF），询问目标 IP 对应的 MAC；匹配主机单播回复 ARP Reply，双方更新带老化时间的 ARP 缓存表。",
          "广播 vs 组播：广播（L2 FF:FF:FF:FF:FF:FF / L3 255.255.255.255）会送达同广播域内每台主机并消耗协议栈 CPU，且路由器默认隔离广播；组播使用 D 类地址（224.0.0.0~239.255.255.255，对应 MAC 前缀 01:00:5E），通过 IGMP 加入组播组，仅组内成员接收，支持跨网段转发。",
          "DHCP 基于 UDP（客户端 68 端口，服务端 67 端口），采用 DORA 四步交互：Discover（客户端广播寻找 DHCP 服务器）→ Offer（服务器提供可用 IP 租约）→ Request（客户端广播确认选定的服务器与 IP，通知其他服务器释放预留）→ ACK（服务器确认租约、子网掩码、默认网关和 DNS）。",
          "DHCP 续租机制：租期到达 50%（T1）时单播向原服务器续租；到达 87.5%（T2）仍无响应则广播重新绑定（Rebinding）。"
        ],
        followUps: [
          "跨网段访问时 ARP 解析的是谁的 MAC？：解析的是默认网关（路由器接口）的 MAC，目的 IP 保持远端服务器 IP 不变。",
          "什么是免费 ARP（Gratuitous ARP）？：主机发送源 IP 与目标 IP 均为自身 IP 的 ARP 请求，用于 IP 冲突检测以及高可用漂移（如 Keepalived VIP 切换）时刷新交换机与邻机 ARP 缓存。"
        ],
        pitfalls: [
          "误认为 ARP 请求和应答都是广播（请求是广播，应答是单播）。",
          "答 DHCP 时遗漏 Request 阶段也用广播的原因（让未被选中的其他 DHCP 服务器收回已 Offer 的 IP）。"
        ],
        codeOrDiagram: [
          "DHCP DORA 流程 (UDP 68 <-> 67):",
          "Client --[1. Discover (广播)]--> All DHCP Servers",
          "Client <--[2. Offer (提供IP)]--- DHCP Server",
          "Client --[3. Request  (广播)]--> All DHCP Servers (确认选中)",
          "Client <--[4. ACK (确认租期)]--- DHCP Server"
        ].join("\n")
      }
    },
    {
      id: "net-03",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "DNS 域名解析的完整流程是什么？它基于 UDP 还是 TCP？默认网关在网络通信中起什么作用？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-23", "hl-28"],
      answer: {
        directAnswer: "DNS 依次查浏览器缓存、系统缓存/hosts、LocalDNS（递归），再由 LocalDNS 向根/顶级/权威服务器迭代查询。常规查询走 UDP 53 追求低延迟，响应超 512B 截断或主从区域传送走 TCP 53。默认网关则是跨网段通信的三层转发出口。",
        steps: [
          "走完 DNS 递归与迭代链路：先查本地多层缓存和 hosts，未命中向 LocalDNS 发一次递归请求；LocalDNS 依次迭代问根服务器、顶级域（如 .com）、权威域名服务器拿到 A/AAAA/CNAME 记录，按 TTL 缓存并返回。",
          "准确解释 UDP 与 TCP 分工：不要死背“DNS 只用 UDP”——普通解析包小、追求零握手延迟走 UDP 53；但当记录过多响应超 512B（EDNS0 可协商扩大）服务端置 TC 截断位，客户端会切 TCP 53 重试，且主从同步（AXFR/IXFR）靠 TCP 保可靠。",
          "讲明默认网关的判定逻辑：主机把目的 IP 和本机 IP 分别与子网掩码按位与，结果相等就直接同网段 ARP 通信；不等就把二层目的 MAC 填成默认网关的 MAC（三层目的 IP 不变），交给网关查路由表出网。"
        ],
        example: "实战里排查域名劫持或就近调度常涉及两点：App 端可用 HTTPDNS/DoH 绕过运营商 LocalDNS 劫持，CDN 则靠权威 DNS 结合用户 IP（或 ECS 扩展）动态返回最近的边缘节点 IP。"
      },
      knowledgePoints: {
        summary: "DNS 将域名分层映射为 IP，常规查询走 UDP 53 追求低延迟，大响应截断或主从区域传送走 TCP 53；默认网关是主机跨网段通信的三层出口路由器。",
        keyPoints: [
          "DNS 解析顺序：浏览器 DNS 缓存 → 操作系统缓存与 hosts 文件 → 本地 DNS 服务器（客户端到本地 DNS 为递归查询）→ 根域名服务器 → 顶级域名服务器（.com/.cn）→ 权威域名服务器（本地 DNS 向上游为迭代查询），最终缓存并返回 IP。",
          "为何同时用 UDP 和 TCP：普通查询报文极小，用 UDP 53 免去三次握手，延迟低、服务器无状态可抗高并发；当返回报文超过 512 字节（传统上限，EDNS0 可协商更大）时服务端置 TC（Truncated）标志，客户端改用 TCP 53 重试；此外主从 DNS 服务器区域传送（AXFR/IXFR）同步全量记录时也用 TCP 保证可靠传输。",
          "网关（Default Gateway）作用：主机通过「目标 IP & 子网掩码 == 本机 IP & 子网掩码」判断目标是否同网段；若不同网段，主机将报文二层目的 MAC 设为默认网关 MAC（三层目的 IP 仍为远端 IP），交由网关查路由表转发到外部网络。",
          "常见 DNS 记录类型：A（IPv4）、AAAA（IPv6）、CNAME（别名，常用于接入 CDN）、MX（邮件服务器）、NS（权威名称服务器）。"
        ],
        followUps: [
          "什么是 DNS 劫持与 DNS 污染？如何防范？：劫持是运营商或局域网篡改解析结果，可用 DoH（DNS over HTTPS）或 DoT（DNS over TLS）加密查询，并配合 HTTPDNS 绕过 LocalDNS。",
          "CDN 是如何借助 DNS 实现就近调度的？：权威 DNS（GSLB）根据 LocalDNS 或 EDNS Client Subnet（ECS）传递的用户 IP 归属地与健康状态，动态返回最近的边缘节点 IP。"
        ],
        pitfalls: [
          "死记“DNS 只用 UDP”，漏掉 TC 截断重传和主从区域同步使用 TCP 的核心场景。",
          "混淆递归查询（客户端→LocalDNS，只发一次等结果）与迭代查询（LocalDNS→根/顶级/权威，逐级问下一跳）。"
        ],
        codeOrDiagram: [
          "主机 --(递归查询)--> LocalDNS --(迭代1)--> 根域名服务器 (.)",
          "                       |-------(迭代2)--> 顶级域名服务器 (.com)",
          "                       |-------(迭代3)--> 权威域名服务器 (baidu.com)",
          "主机 <--(返回A记录)-- LocalDNS (按 TTL 缓存)"
        ].join("\n")
      }
    },
    {
      id: "net-04",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "NAT、SNAT、DNAT 的概念、转换机制和典型应用场景分别是什么？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-26"],
      answer: {
        directAnswer: "NAT 在边界改写 IP 和端口，用于省公网 IP 和隐藏内网。SNAT 在出向（POSTROUTING）改源地址，供内网共享公网 IP 上网；DNAT 在入向（PREROUTING）改目的地址，把外部或虚拟服务流量导入内网主机；回包靠 conntrack 表自动反向还原。",
        steps: [
          "拆清 SNAT 机制与场景：出网时网关把内网私有源 IP 和端口映射成公网 IP 和新端口，并在 conntrack 表记下五元组映射；典型应用是家用路由器上网和云上私有子网通过 NAT 网关访问公网。",
          "拆清 DNAT 机制与场景：入网时网关把公网目的 IP 和端口改写成内网某台机器的 IP 和端口；典型应用是端口映射、LVS-NAT 四层负载均衡，以及 Kubernetes kube-proxy 把 Service ClusterIP 转给后端 Pod。",
          "补齐工程痛点与进阶形态：仅做 DNAT 在跨网段 LB 场景下可能导致回包绕过 LB（非对称路由），因此云厂商常用 Full-NAT 同时改源和目的 IP，并借助 TOA 模块、Proxy Protocol 或 X-Forwarded-For 透传客户端真实 IP。"
        ],
        example: "一条具体流转：内网 10.0.0.5:51234 访问 8.8.8.8:443，经 SNAT 变成公网 1.2.3.4:40001 -> 8.8.8.8:443；8.8.8.8 回包发给 1.2.3.4:40001 后，网关查 conntrack 表自动还原回 10.0.0.5:51234 并重算校验和。"
      },
      knowledgePoints: {
        summary: "NAT 在网络边界改写 IP/端口并靠连接追踪表还原回包；SNAT 改源地址供内网出外网，DNAT 改目的地址把外网流量导入内网服务。",
        keyPoints: [
          "NAT（网络地址转换）核心作用：缓解 IPv4 公网地址枯竭并隐藏内网拓扑。家用和企业最常见的是 NAPT（端口级 NAT），同时改写 IP 和传输层端口号，使多台内网主机共享同一个公网 IP。",
          "SNAT（Source NAT，源地址转换）：在数据包发出时（Linux Netfilter 的 POSTROUTING 链）修改源 IP/源端口。典型场景：局域网主机或私有子网云服务器通过 NAT 网关共享公网 EIP 访问互联网。",
          "DNAT（Destination NAT，目的地址转换）：在数据包进入时（PREROUTING / OUTPUT 链）修改目的 IP/目的端口。典型场景：路由器端口映射、四层负载均衡（LVS-NAT）及 Kubernetes kube-proxy 将 Service ClusterIP 转发到后端 Pod IP。",
          "回包还原机制：网关维护 conntrack 连接追踪表（记录原始五元组与转换后五元组映射），回程数据包命中表项后自动执行反向地址转换并重新计算 IP/TCP 校验和。"
        ],
        followUps: [
          "为什么需要 Full-NAT（同时改源 IP 和目的 IP）？：在四层负载均衡跨网段部署时，仅做 DNAT 会导致后端 RealServer 回包绕过 LB（非对称路由被客户端丢弃），Full-NAT 将源 IP 改为 LB 内网 IP，强制回包原路经过 LB。",
          "NAT 环境下如何实现 P2P 直连（NAT 穿透）？：依据 NAT 类型（全锥型、受限锥型、端口受限锥型、对称型），通过 STUN 探测映射地址打洞，对称型 NAT 失败时回退 TURN 中继。"
        ],
        pitfalls: [
          "混淆 SNAT 与 DNAT 的生效时机（出向改源 = SNAT 在 POSTROUTING，入向改目的 = DNAT 在 PREROUTING）。",
          "忽略 DNAT 场景下后端服务器拿不到真实客户端源 IP 的问题（需借助 TOA 内核模块、Proxy Protocol 或七层 X-Forwarded-For）。"
        ],
        codeOrDiagram: [
          "SNAT (内网访问外网): [内网 10.0.0.5:51234 -> 8.8.8.8:443]",
          "        --POSTROUTING--> [公网 1.2.3.4:40001 -> 8.8.8.8:443]",
          "",
          "DNAT (外网访问内网): [用户 9.9.9.9:55000 -> 公网 1.2.3.4:80]",
          "        --PREROUTING---> [用户 9.9.9.9:55000 -> 内网 10.0.0.8:8080]"
        ].join("\n")
      }
    },
    {
      id: "net-05",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "IPv4 与 IPv6 的核心区别是什么？如何理解 CIDR、最长前缀匹配（LPM）以及 OSPF 路由算法？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-25", "hl-26", "hl-28"],
      answer: {
        directAnswer: "IPv6 用 128 位地址、定长 40B 首部、去校验和与中间分片，并用 NDP 替代 ARP。CIDR 用「IP/前缀」灵活划网与聚合路由；转发遵循最长前缀匹配（LPM）挑最精确条目；OSPF 靠泛洪 LSA 同步拓扑并独立跑 Dijkstra，实现无环快收敛。",
        steps: [
          "IPv4 与 IPv6 核心演进：除了地址空间（32 位 vs 128 位），重点讲转发性能——IPv6 固定 40B 基础头、无校验和重算、禁止中间路由器分片（超 MTU 直接丢弃并回 ICMPv6 通知源端做 PMTUD），大幅减轻骨干路由器负担。",
          "CIDR 与最长前缀匹配（LPM）：CIDR 允许任意划分与超网聚合以压缩路由表；转发匹配不是像防火墙 ACL 那样从上到下首次命中，而是找出所有匹配路由里前缀位数最长的条目（硬件常靠 TCAM、软件用 Radix Tree），0.0.0.0/0 作为兜底最低优先级。",
          "OSPF 原理与 RIP 对比：OSPF 用 Hello 建邻居、增量泛洪 LSA 构成一致的 LSDB，各自跑 Dijkstra 按带宽算 Cost，支持分 Area 0 骨干区扩展；相比距离向量协议 RIP（按跳数上限 15、定时全表广播易成环），OSPF 无环且收敛快得多。"
        ],
        example: "路由表同时存在 0.0.0.0/0、10.0.0.0/8 和 10.0.1.0/24 时，目标 IP 10.0.1.5 三条都匹配，按最长前缀匹配 24 > 8 > 0，最终精准命中 10.0.1.0/24 对应的出口网卡。"
      },
      knowledgePoints: {
        summary: "IPv6 以 128 位地址和定长 40B 首部取代 IPv4；CIDR 用可变前缀聚合路由，转发按最长前缀匹配选最精确路由，OSPF 基于链路状态与 Dijkstra 算法实现无环快收敛。",
        keyPoints: [
          "IPv4 vs IPv6：地址长度 32 位（点分十进制）vs 128 位（冒号十六进制）；首部 20~60B 变长含校验和 vs 固定 40B 基础首部（去校验和、扩展首部链式后置，提升路由器转发效率）；IPv6 取消中间路由器分片，要求源端执行 PMTU 发现，并用邻居发现协议（NDP）替代 ARP、原生支持 SLAAC 无状态地址自动配置。",
          "CIDR（无类别域间路由）：摒弃 A/B/C 类固定边界，使用「IP/前缀长度」（如 10.1.0.0/16）灵活划分子网，并支持路由聚合（超网）把连续网段合并为单条路由，大幅压缩骨干网路由表。",
          "最长前缀匹配（LPM）：当路由表有多条表项匹配目标 IP 时，选择子网掩码最长（前缀位数最多、范围最精确）的条目；0.0.0.0/0 作为兜底默认路由优先级最低。路由器硬件常用 TCAM 或软件基数树（Radix Tree）实现高速查找。",
          "OSPF（开放最短路径优先）：链路状态型内部网关协议（IGP），通过 Hello 维护邻居关系，泛洪 LSA 同步全网一致的链路状态数据库（LSDB），每个路由器独立运行 Dijkstra SPF 算法计算以自己为根的最短路径树，按带宽计算 Cost，支持划分骨干区（Area 0）以扩展规模。"
        ],
        followUps: [
          "OSPF 与 RIP 路由协议有何核心差异？：RIP 是距离向量协议，按跳数（最大 15 跳）选路，定时整表广播，易出现慢收敛和路由环路；OSPF 是链路状态协议，触发式增量泛洪 LSA，收敛快、无环路、按链路带宽算开销。",
          "一条路由表中同时有 10.0.0.0/8 和 10.0.1.0/24，目的 IP 10.0.1.5 走哪条？：按最长前缀匹配，24 > 8，命中 10.0.1.0/24。"
        ],
        pitfalls: [
          "误以为 IPv6 仍由中间路由器负责分片（IPv6 中间路由器发现超 MTU 直接丢弃并回 ICMPv6 Packet Too Big）。",
          "把路由表匹配说成“按表项顺序从上到下首次命中”（防火墙规则 ACL 是顺序匹配，而路由表是 LPM 最长前缀匹配）。"
        ],
        codeOrDiagram: [
          "目标 IP: 10.0.1.5",
          "路由表匹配候选:",
          "  0.0.0.0/0      -> eth0 (前缀 0, 默认兜底)",
          "  10.0.0.0/8     -> eth1 (前缀 8, 匹配)",
          "  10.0.1.0/24    -> eth2 (前缀 24, 命中 LPM 最长前缀!)"
        ].join("\n")
      }
    },
    {
      id: "net-06",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "TTL 和 BPS/PPS 分别是什么？2000 字节的 UDP 大包在 MTU=1500 时 IP 层如何分片，抓包如何判断是否分片？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-18", "hl-26"],
      answer: {
        directAnswer: "TTL 限制 IP 最大跳数防环路；BPS 测带宽吞吐，PPS 测每秒包处理数（小包先卡 PPS）。2000B UDP 数据加 8B 头共 2008B，在 MTU=1500 下按 8B 对齐分成 1480B（MF=1, Offset=0）和 528B（MF=0, Offset=185）两片，抓包看 MF 和 Offset 判片。",
        steps: [
          "区分 TTL、BPS 与 PPS：TTL 在 IPv4 占 8 位（IPv6 叫 Hop Limit），也是 traceroute 的原理基础；压测与云网关选型时，大文件下载看 BPS，而 64B 游戏状态同步包或 SYN Flood 攻击必须盯 PPS。",
          "精确算出 2000B UDP 的分片结果：MTU=1500 扣除 20B IP 头剩 1480B（刚好被 8 整除）。若 2000B 是纯应用数据则总载荷 2008B：第 1 片含 20B IP 头 + 8B UDP 头 + 1472B 数据（MF=1, Offset=0）；第 2 片含 20B IP 头 + 剩余 528B 数据（MF=0, Offset=1480/8=185）；若 2000B 已含 UDP 头则第 2 片载荷 520B。",
          "抓包判片规则与工程避坑：MF=0 且 Offset=0 未分片，MF=1 且 Offset=0 为首片，MF=1 且 Offset>0 为中间片，MF=0 且 Offset>0 为尾片；IP 分片只在终点重组，丢一片全包作废且后续片无端口号易被防火墙拦，所以工程上 UDP 单包常控制在 1472B（公网更保守到 1200B）以内。"
        ],
        example: "最容易答错的两个细节：一是漏加 8 字节 UDP 头部，二是把第 2 片的 Fragment Offset 直接写成 1480——实际上片偏移字段以 8 字节为单位，抓包里看到的准确值是 1480 / 8 = 185。"
      },
      knowledgePoints: {
        summary: "TTL 防止三层路由环路；BPS 衡量带宽而 PPS 衡量小包转发极限；2000B UDP 超出 MTU=1500 时 IP 层按 8 字节对齐切分为两片，通过 MF 标志与片偏移判断分片状态。",
        keyPoints: [
          "TTL（Time To Live）：IPv4 头部 8 位字段（IPv6 称 Hop Limit），表示最大可经路由器跳数；每经一跳减 1，减至 0 时丢弃并回发 ICMP Time Exceeded，既防止路由环路死循环，也被 traceroute 用来逐跳探测路径。",
          "BPS vs PPS：BPS（Bits Per Second）衡量比特吞吐带宽，PPS（Packets Per Second）衡量每秒处理数据包个数。小包业务（如 64B 游戏同步包、SYN Flood）往往远未打满 BPS 就先打满网卡/CPU 的 PPS 上限。",
          "2000B UDP 在 MTU=1500 下的 IP 分片：以太网 MTU=1500B，扣除 20B IP 头后每片最大载荷 1480B（需为 8 字节整数倍）。若 2000B 为 UDP 载荷，加上 8B UDP 头共 2008B：第 1 片含 20B IP 头 + 1480B 载荷（含 8B UDP 头 + 1472B 数据），MF=1，Offset=0；第 2 片含 20B IP 头 + 528B 剩余数据（若 2000B 已含 UDP 头则为 520B），MF=0，Offset=1480/8=185。",
          "判断是否分片：看 IP 头标志位 MF（More Fragments）与 13 位片偏移（Fragment Offset，单位 8 字节）：MF=0 且 Offset=0 未分片；MF=1 且 Offset=0 首片；MF=1 且 Offset>0 中间片；MF=0 且 Offset>0 尾片。若 DF=1 且超 MTU 则丢包返回 ICMP Fragmentation Needed。"
        ],
        followUps: [
          "IP 分片在哪个节点重组？为什么工程中尽量避免 IP 分片？：仅在最终目的主机的 IP 层重组；任一分片丢失都会导致整个 UDP 报文重传或作废，且后续分片不含传输层端口号，易被防火墙/NAT 丢弃，因此 UDP 业务常把单包控制在 1472B（或公网安全值 512~1200B）以内。",
          "为什么 TCP 很少发生 IP 分片？：TCP 在三次握手阶段协商 MSS（通常 1460B），发送端直接按 MSS 切分报文段，且默认设置 IP DF=1 开启路径 MTU 发现（PMTUD）。"
        ],
        pitfalls: [
          "忘记加上 8 字节 UDP 头部，或忘记片偏移（Fragment Offset）的单位是 8 字节（1480 / 8 = 185，而非直接写 1480）。",
          "把带宽压测瓶颈只盯 BPS，忽略小包场景下 PPS 才是云网关和内核协议栈的真正瓶颈。"
        ],
        codeOrDiagram: [
          "原 UDP 报文 (8B UDP头 + 2000B 数据 = 2008B), MTU = 1500B:",
          "+-----------+---------------------------------------+",
          "| IP头(20B) | UDP头(8B) + 数据[0..1471] (1480B)     | ID=x, MF=1, Offset=0",
          "+-----------+---------------------------------------+",
          "+-----------+-----------------------+",
          "| IP头(20B) | 数据[1472..1999](528B)| ID=x, MF=0, Offset=185 (1480/8)",
          "+-----------+-----------------------+"
        ].join("\n")
      }
    },
    {
      id: "net-07",
      topicId: "network",
      subtopic: "网络分层与基础协议",
      question: "一台虚拟机访问百度（https://www.baidu.com）的完整网络数据包流转路径是什么？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-26"],
      answer: {
        directAnswer: "这题关键要把虚拟机网卡模式串进全链路：虚拟机先 DNS 解析，再经 NAT（宿主机网桥首层 SNAT）或桥接出宿主机，由物理路由器做公网 SNAT 后经骨干网逐跳减 TTL、换 MAC 到达百度接入层，完成 TCP/TLS/HTTP 交互后按 conntrack 逐级回包。",
        steps: [
          "第一步 DNS 与虚拟网卡出宿主机：虚拟机查本地缓存/hosts 未果后发 UDP 53 解析出百度节点 IP；若是 NAT 模式，虚拟机判为跨网段后先 ARP 拿到虚拟网关 MAC 发帧，宿主机 NAT 模块执行首次 SNAT 转成宿主机局域网 IP；若是桥接模式，虚拟机直接持局域网独立 IP 出网。",
          "第二步局域网到公网多跳路由：宿主机 ARP 找到物理路由器 MAC 发出，路由器执行公网 SNAT 把内网 IP 映射成公网 IP；报文在 ISP 路由器间逐跳按最长前缀匹配转发，每跳 TTL 减 1 且重写二层源/目的 MAC，三层公网 IP 在骨干路由中不变。",
          "第三步建连交互与反向回包：到达百度接入层（CDN/LVS/Nginx）依次完成 TCP 三次握手、TLS 握手和加密 HTTP GET 请求，响应报文沿物理路由器和宿主机 NAT 的 conntrack 映射表逐层反向 DNAT 送回虚拟机渲染。"
        ],
        example: "面试官很爱追问“经过三台路由器时报文里什么变、什么不变”：常规公网转发中每跳必变的是二层源/目的 MAC 和 IP 首部 TTL（及校验和），而三层源/目的 IP 只在经过宿主机 NAT 和物理路由器 NAT 时才被改写。"
      },
      knowledgePoints: {
        summary: "数据包从虚拟机经虚拟网卡与 NAT/桥接模式出宿主机，依次完成 DNS 解析、跨网段路由与公网 SNAT、TCP/TLS 握手和 HTTP 交互，回包再按连接追踪表逐层反向还原。",
        keyPoints: [
          "1. 域名解析（DNS）：虚拟机浏览器查本地缓存与 hosts，未命中则构造 UDP 53 DNS 请求发往配置的 DNS 服务器，拿到百度就近接入节点 IP。",
          "2. 虚拟化网络出口：若虚拟机为 NAT 模式，Guest 查路由表发现目标不在同网段，先 ARP 获取虚拟网关 MAC 并封帧发出，宿主机虚拟网桥/NAT 模块执行一次 SNAT 把源 IP 转为宿主机局域网 IP；若为桥接模式，虚拟机直接持有局域网独立 IP 与物理网关通信。",
          "3. 局域网到公网路由：宿主机查路由表后 ARP 获取物理路由器 MAC，路由器再次做公网 SNAT（内网 IP → 运营商公网 IP），数据包经运营商多跳骨干路由器转发（每跳查 LPM 路由表、TTL 减 1、替换二层源/目的 MAC，三层源/目的 IP 在公网路由中不变）。",
          "4. 建连与业务交互：到达百度边缘接入层（CDN/LVS/Nginx）后完成 TCP 三次握手与 TLS 握手，浏览器发送加密 HTTP GET 请求，服务端返回 HTML 与静态资源；回程报文依物理路由器和宿主机 NAT 映射表逐层反向 DNAT 回到虚拟机，渲染页面后复用连接或四次挥手关闭。"
        ],
        followUps: [
          "虚拟机 NAT 模式、桥接（Bridged）模式和 Host-Only 模式有什么区别？：NAT 共享宿主机 IP 上网、外部默认不能直连虚拟机；桥接直接接入物理局域网获独立 IP；Host-Only 仅限宿主机与虚拟机内网互通。",
          "数据包跨越多跳路由器时，哪些字段在变、哪些字段不变？：正常公网路由中二层源/目的 MAC 每跳重写，IP 首部 TTL 每跳减 1（校验和重算），三层源/目的 IP 仅在经过 NAT 网关时才会改写。"
        ],
        pitfalls: [
          "直接套背“浏览器输入 URL 到页面展示”八股文，漏掉了题目强调的「虚拟机虚拟网卡 + 宿主机 NAT/桥接转换」这一关键环节。",
          "忘记说明 ARP 只在每一跳的同网段链路内发生，而不是直接去 ARP 百度的 MAC。"
        ],
        codeOrDiagram: [
          "VM(192.168.122.x) --[虚拟网卡/ARP虚拟网关]--> 宿主机 NAT(SNAT)",
          "  --> 宿主机网卡 --[ARP物理网关]--> 物理路由器(公网SNAT)",
          "  --> ISP多跳路由(LPM查表, TTL-1, 换MAC) --> 百度接入层(LVS/Nginx)",
          "  <--[回包按 conntrack 逐级反向转换]--"
        ].join("\n")
      }
    },
    {
      id: "net-08",
      topicId: "network",
      subtopic: "TCP 与 UDP 深度考察",
      question: "TCP 与 UDP 的核心区别是什么？UDP 通常用于哪些典型业务场景？",
      difficulty: "basic",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-10", "hl-19", "hl-25", "hl-26", "hl-28"],
      answer: {
        directAnswer: "TCP 面向连接、一对一、可靠无边界字节流，首部 20~60B 但有重传与队头阻塞开销；UDP 无连接、固定 8B 头、保留报文边界且支持广播/组播。UDP 广泛用于 DNS/DHCP 短请求、WebRTC 实时音视频、游戏同步（配 KCP）以及 HTTP/3 QUIC。",
        steps: [
          "从四个硬维度对比：连接与拓扑（一对一面向连接 vs 无连接支持广播/组播）、可靠性（完整确认重传与拥塞控制 vs 仅校验和）、数据边界（无边界字节流需防粘包 vs 面向报文保留边界）、首部开销（20~60B vs 固定 8B）。",
          "按四类业务讲透 UDP 选型：短小低延迟交互选 DNS/DHCP；宁可轻微花屏也不愿卡顿重传的音视频选 WebRTC/RTP；追求极低尾延迟的对战游戏用 UDP + KCP 选择性重传；现代 Web 为消除 TCP 队头阻塞把 HTTP/3 建在 UDP/QUIC 之上。",
          "点出“UDP 也能做可靠传输”的工程认知：把序号、ACK/SACK、重传和拥塞控制挪到用户态应用层，既能避免内核 TCP 僵化的丢包降速，又能快速迭代协议。"
        ],
        example: "比如实时对战游戏里用 TCP 一旦丢一个包，不仅触发拥塞窗口减半，后续已到达的新坐标也会被按序交付卡住（队头阻塞）；改用基于 UDP 的 KCP 后，多花 10%~20% 带宽做快重传就能显著压低延迟尖刺。"
      },
      knowledgePoints: {
        summary: "TCP 提供面向连接的可靠字节流服务，开销较大；UDP 是无连接的轻量数据报协议，保留报文边界且无队头阻塞，适合低延迟、广播/组播及应用层自研可靠传输的场景。",
        keyPoints: [
          "连接与拓扑：TCP 面向连接（三次握手/四次挥手），仅支持点对点一对一通信；UDP 无连接，发包即走，天然支持一对一、一对多（组播/广播）和多对多通信。",
          "可靠性与控制：TCP 通过序列号、ACK 确认、超时/快速重传、校验和、滑动窗口流量控制与拥塞控制保证不丢不重有序；UDP 仅做基本校验和，尽最大努力交付，无重传和拥塞控制开销。",
          "传输形态与首部：TCP 是无边界字节流（存在粘包/拆包问题），首部 20~60 字节；UDP 面向报文，保留应用层边界（但超 MTU 会在 IP 层分片），首部固定仅 8 字节。",
          "UDP 典型应用场景：① 短报文低延迟请求：DNS、DHCP、SNMP；② 实时音视频与直播（WebRTC/RTP），容忍少量丢帧但不能容忍重传卡顿；③ 实时对战/FPS 游戏状态同步（可结合 KCP 在应用层做选择性重传）；④ HTTP/3（QUIC），基于 UDP 在用户态实现多路无队头阻塞可靠传输。"
        ],
        followUps: [
          "如何基于 UDP 在应用层实现可靠传输？：借鉴 TCP/KCP/QUIC 思想，在应用层增加包序号、确认号、选择性重传（SACK/ARQ）、超时重传定时器以及前向纠错（FEC）或自定义拥塞控制。",
          "为什么游戏服务端常用 KCP（基于 UDP）而不是直接用 TCP？：TCP 丢包时强制降速（拥塞窗口减半）且按序交付导致队头阻塞，延迟尖刺明显；KCP 以约 10%~20% 的带宽冗余换取快重传、非退让流控和更低的平均/尾延迟。"
        ],
        pitfalls: [
          "回答“UDP 不可靠所以不能用于重要业务”（反例：HTTP/3 QUIC、金融低延迟行情推送、游戏同步都在用 UDP + 应用层可靠机制）。",
          "漏掉“面向字节流 vs 面向报文”和“一对一 vs 支持广播/组播”这两条高频加分维度。"
        ],
        codeOrDiagram: [
          "维度         TCP                         UDP",
          "---------------------------------------------------------------",
          "连接性       面向连接 (3次握手/4次挥手)  无连接",
          "通信模式     一对一                      一对一 / 组播 / 广播",
          "数据边界     面向字节流 (需防粘包)       面向报文 (保留边界)",
          "头部开销     20~60 字节                  固定 8 字节",
          "典型场景     HTTP/1~2, RPC, 文件传输     DNS, WebRTC, QUIC, 游戏"
        ].join("\n")
      }
    },
    {
      id: "net-09",
      topicId: "network",
      subtopic: "TCP 与 UDP 深度考察",
      question: "详解 TCP 三次握手：半/全连接队列、三个包的 SEQ/ACK 变化、握手后 SEQ 如何递增，以及哪些包不消耗 SEQ？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-16", "hl-24", "hl-25", "hl-26", "hl-28", "hl-33"],
      answer: {
        directAnswer: "三次握手同步初始序列号并确认双方收发能力：包 1 SYN(seq=x) 进半连接队列，包 2 回 SYN+ACK(seq=y, ack=x+1)，包 3 回纯 ACK(seq=x+1, ack=y+1) 迁入全连接队列。核心考点是纯 ACK、RST 不耗 SEQ，所以握手后首包数据 seq 仍是 x+1。",
        steps: [
          "精准写出三包 SEQ/ACK 与状态：包 1 SYN(seq=x) 耗 1；包 2 SYN+ACK(seq=y, ack=x+1) 耗 1；包 3 纯 ACK(seq=x+1, ack=y+1) 不带数据耗 0。客户端发出包 3 即 ESTABLISHED，服务端收到包 3 才 ESTABLISHED。",
          "握手后首包 SEQ 递增规律：若包 3 是纯 ACK，紧接着发的 L 字节应用数据 seq 仍是 x+1，服务端回 ack=x+1+L；只有当包 3 捎带了 L 字节数据时，下一包才从 x+1+L 开始。纯 ACK、RST、KeepAlive 探针均不消耗 SEQ。",
          "半连接与全连接队列行为：半连接队列存收到 SYN 处于 SYN_RCVD 的连接（受 tcp_max_syn_backlog 限制）；全连接队列存已完成握手待 accept() 取走的连接（大小为 min(backlog, somaxconn)），全连接队满时内核默认丢弃第 3 次 ACK 并重发 SYN+ACK（tcp_abort_on_overflow=1 则直接回 RST）。"
        ],
        example: "用具体数字验算：假设客户端 ISN x=100、服务端 y=500，包 1 seq=100；包 2 seq=500, ack=101；包 3 纯 ACK seq=101, ack=501；握手后客户端发 200 字节 HTTP 请求时，seq 依然是 101 而不是 102，服务端确认回 ack=301。"
      },
      knowledgePoints: {
        summary: "三次握手同步双方初始序列号并确认收发能力，服务端经由半连接队列与全连接队列进入 ESTABLISHED；仅携带数据或 SYN/FIN 标志的包消耗 SEQ，纯 ACK 不消耗 SEQ。",
        keyPoints: [
          "三包序列号变化：第 1 次 Client(→SYN_SENT) 发 SYN=1, seq=x（消耗 1）；第 2 次 Server(→SYN_RCVD) 发 SYN=1, ACK=1, seq=y, ack=x+1（消耗 1）；第 3 次 Client(→ESTABLISHED) 发 ACK=1, seq=x+1, ack=y+1（纯 ACK 不带数据，消耗 0）；Server 收到第 3 包进入 ESTABLISHED。",
          "握手后首包 SEQ 规律：因为第 3 次纯 ACK 不消耗序列号，客户端紧接着发送第一批长度为 L 的应用数据时，其 seq 仍为 x+1，服务端确认号回 ack=x+1+L；若第 3 次握手直接捎带了 L 字节数据，则下次发包 seq=x+1+L。",
          "不消耗 SEQ 的包：不携带应用数据的纯 ACK 包、纯 RST 包、TCP KeepAlive 探针（通常发 seq=una-1 触发对端回 ACK）及零窗口探测响应。消耗 SEQ 的只有：数据字节数（len 字节）、SYN（1）、FIN（1）。",
          "半连接与全连接队列：Server 收到第 1 次 SYN 后创建连接放入半连接队列（SYN Queue，大小受 tcp_max_syn_backlog 等限制）；收到第 3 次 ACK 后移入全连接队列（Accept Queue，大小为 min(backlog, somaxconn)），等待应用调用 accept() 取出。"
        ],
        followUps: [
          "全连接队列满了会发生什么？：内核默认（tcp_abort_on_overflow=0）丢弃第 3 次 ACK，服务端重发 SYN+ACK，但客户端已认为 ESTABLISHED，发数据时收不到正常确认触发重传；若设为 1 则直接回 RST 通知客户端建连失败。",
          "为什么不能是两次握手？：无法防止网络中滞留的旧 SYN 报文突然到达服务端导致服务端单方面分配资源空等，也无法确认客户端的接收能力与序列号同步。"
        ],
        pitfalls: [
          "把第 3 次握手后的第一个数据包 seq 误写成 x+2（核心考点：纯 ACK 不消耗 SEQ，所以仍为 x+1）。",
          "混淆客户端与服务端进入 ESTABLISHED 的时机（客户端发出第 3 次 ACK 即进入，服务端收到第 3 次 ACK 才进入）。"
        ],
        codeOrDiagram: [
          "Client                                      Server (LISTEN)",
          "  | --- 1. SYN=1, seq=x -------------------> | 进 SYN Queue (SYN_RCVD)",
          "(SYN_SENT)                                   |",
          "  | <-- 2. SYN=1, ACK=1, seq=y, ack=x+1 ---- |",
          "  | --- 3. ACK=1, seq=x+1, ack=y+1 --------> | 移入 Accept Queue",
          "(ESTABLISHED)                                (ESTABLISHED, 等 accept)",
          "  | --- 4. DATA(len=L), seq=x+1 -----------> | (纯ACK不耗SEQ!)",
          "  | <-- 5. ACK=1, ack=x+1+L ---------------- |"
        ].join("\n")
      }
    },
    {
      id: "net-10",
      topicId: "network",
      subtopic: "TCP 与 UDP 深度考察",
      question: "详解 TCP 四次挥手流程：为什么通常是四次而不是三次？TIME_WAIT 和 CLOSE_WAIT 分别何时出现、有何意义？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-3", "hl-24", "hl-26", "hl-28"],
      answer: {
        directAnswer: "TCP 全双工决定收发两向需独立关闭，被动方收 FIN 先回 ACK，发完剩余数据调 close() 再发 FIN，故常为四次。TIME_WAIT 在主动关闭方持续 2MSL，保末包重传并清旧包；CLOSE_WAIT 在被动方，堆积通常意味着代码漏了 close()。",
        steps: [
          "理顺四次挥手状态机：主动方发 FIN(seq=u) 进 FIN_WAIT_1 → 被动方回 ACK(ack=u+1) 进 CLOSE_WAIT，主动方进 FIN_WAIT_2 → 被动方调 close() 发 FIN(seq=w) 进 LAST_ACK → 主动方回 ACK(ack=w+1) 进 TIME_WAIT 等 2MSL 后 CLOSED，被动方收 ACK 即 CLOSED。",
          "讲清 TIME_WAIT（2MSL，Linux 常为 60s）的两大作用：一是万一最后的 ACK 丢了，被动方会重传 FIN，主动方必须在 2MSL 内存活着补发 ACK；二是确保双向网络中残存的旧包在 2MSL 内自然消亡，防止新连接复用四元组串数据。",
          "区分线上大量 TIME_WAIT 与 CLOSE_WAIT 的治理方式：谁先发 FIN 谁进 TIME_WAIT，过多可用长连接/连接池、由客户端主动断开或开 tcp_tw_reuse=1（禁开已废弃的 tcp_tw_recycle）；大量 CLOSE_WAIT 别急着调内核参数，立刻排查代码里 HTTP/DB 连接未关闭或线程卡死。"
        ],
        example: "线上排障经典案例：一台 Java 服务出现上万条 CLOSE_WAIT，根因几乎都是 HttpClient 响应体 InputStream 没在 finally 里关闭，导致被动端迟迟不发第三次 FIN；而压测机出现上万 TIME_WAIT，则通常是短连接高频主动断开把本地端口打满了。"
      },
      knowledgePoints: {
        summary: "TCP 全双工决定了两个方向需独立关闭，故常为四次挥手；TIME_WAIT 在主动关闭方保障末包可靠与旧报文消逝，CLOSE_WAIT 堆积通常意味着被动方代码未正确关闭连接。",
        keyPoints: [
          "四次挥手状态流转：① 主动方发 FIN(seq=u) 进 FIN_WAIT_1；② 被动方回 ACK(ack=u+1) 进 CLOSE_WAIT，主动方收到进 FIN_WAIT_2；③ 被动方发完剩余数据并调用 close() 后发 FIN(seq=w, ack=u+1) 进 LAST_ACK；④ 主动方回 ACK(ack=w+1) 进 TIME_WAIT（持续 2MSL 后 CLOSED），被动方收到 ACK 进 CLOSED。",
          "为什么是四次而不是三次：TCP 是全双工协议，被动方收到 FIN 只表示对方不再发数据，但本端可能还有未发送完的响应数据，内核先立刻回 ACK，待应用层调用 close() 再发 FIN。若被动方无数据要发且开启 TCP 延迟确认，第 2、3 次可合并为三次挥手。",
          "TIME_WAIT（主动关闭方，持续 2MSL，Linux 通常 60s）两大意义：① 确保最后的 ACK 到达对端（若丢失，被动方重传 FIN，主动方能在 2MSL 内重发 ACK）；② 让本次连接滞留在网络中的旧报文在 2MSL 内全部自然过期，避免迅速复用相同四元组时污染新连接。",
          "CLOSE_WAIT（被动关闭方）含义：表示已收到对端关闭请求，但本端进程尚未调用 close()。线上出现大量 CLOSE_WAIT 几乎一定是应用层资源泄漏（如未关闭 HTTP Client/数据库连接、异常分支漏写 finally close 或业务线程阻塞）。"
        ],
        followUps: [
          "服务端出现大量 TIME_WAIT 会导致什么问题，如何优化？：占用内存及本地端口资源（作为客户端发起外部请求时可能耗尽可用端口）。优化：使用长连接/连接池复用、由客户端主动关闭、合理开启 net.ipv4.tcp_tw_reuse=1（配合 tcp_timestamps，切勿随意开启已废弃的 tcp_tw_recycle 避免 NAT 环境下丢包）。",
          "为什么 TIME_WAIT 是 2MSL 而不是 1MSL？：去向最后一个 ACK 最长存活 1MSL，若丢失则对端重传的 FIN 最长再存活 1MSL，一来一回需要 2MSL 才能覆盖完整重传窗口并清空双向旧包。"
        ],
        pitfalls: [
          "把大量 CLOSE_WAIT 当成需要调 Linux 内核参数解决的问题（根因在应用代码没调 close，应立刻查代码和线程栈）。",
          "说成“只有客户端会进入 TIME_WAIT”（错误，谁主动发起第一次 FIN 谁就进入 TIME_WAIT，服务端主动踢连接同样会进 TIME_WAIT）。"
        ],
        codeOrDiagram: [
          "主动关闭方                                   被动关闭方",
          "  | --- 1. FIN, seq=u ---------------------> |",
          "(FIN_WAIT_1)                                (CLOSE_WAIT: 等应用close)",
          "  | <-- 2. ACK, ack=u+1 -------------------- |",
          "(FIN_WAIT_2)                                 |",
          "  | <-- 3. FIN, seq=w, ack=u+1 ------------- | (LAST_ACK)",
          "  | --- 4. ACK, ack=w+1 -------------------> | (CLOSED)",
          "(TIME_WAIT, 等待 2MSL -> CLOSED)"
        ].join("\n")
      }
    },
    {
      id: "net-11",
      topicId: "network",
      subtopic: "TCP 与 UDP 深度考察",
      question: "TCP 报文头部有多大？源/目的 IP 在 TCP 报文里吗？抓包能看到滑动窗口和最大窗口（窗口缩放）以及 MSS 吗？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-25", "hl-26"],
      answer: {
        directAnswer: "TCP 首部 20~60 字节（20B 固定 + 0~40B 选项），不含 IP 地址（仅校验和用 12B 伪首部拼入 IP）。抓包能直接看每包 16 位 Window，并在握手 SYN 选项里看 MSS（常 1460B）与 Window Scale 缩放因子，真实最大窗口可达约 1GB。",
        steps: [
          "首部结构与 IP 归属：固定 20B 含源/目的端口、Seq、Ack、Data Offset、Flags、16 位 Window、校验和与紧急指针；IP 地址属 IP 层，仅在计算 TCP 校验和时借 12B 伪首部参与运算防错投。",
          "滑动窗口与 Window Scale 缩放：16 位 Window 字段原始上限仅 65535B（64KB），根本跑不满现代千兆/万兆长肥管道；所以双方在 SYN 选项里协商移位因子 Scale（0~14），真实接收窗口 = Window << Scale，理论上限 65535 × 2^14 ≈ 1GB。",
          "MSS 与抓包排障细节：MSS 是单段最大 TCP 载荷，通常为 MTU(1500) - IP(20) - TCP(20) = 1460B（带 12B Timestamps 时 1448B），在 SYN 包中通告；如果抓包漏抓了三次握手，Wireshark 看不到 Window Scale 就可能误判真实窗口大小。"
        ],
        example: "如果抓包里看到某端通告 Window=0（ZeroWindow），说明对端接收缓冲区满了，发送方会停发并启动持续计时器定期发 1 字节零窗口探测包（ZWP），避免后续窗口恢复的 ACK 丢包导致连接永久死锁。"
      },
      knowledgePoints: {
        summary: "TCP 首部 20~60 字节，不含 IP 地址；抓包可直接看到 16 位通告窗口与 SYN 选项中的 Window Scale（最大可扩至约 1GB）及 MSS（以太网常为 1460B）。",
        keyPoints: [
          "TCP 首部大小：固定部分 20 字节（源/目的端口各 2B、序列号 4B、确认号 4B、首部长度与标志位 2B、窗口大小 2B、校验和 2B、紧急指针 2B）+ 可选 Options 0~40 字节 = 20~60 字节（由 4 位 Data Offset × 4 字节决定，最大 15×4=60B）。",
          "源/目的 IP 不在 TCP 首部中：IP 地址属于网络层 IP 首部，TCP 首部只存源/目的端口号；但在计算 TCP 校验和时，协议栈会在内存中拼入包含源/目的 IP、协议号和 TCP 长度的 12 字节伪首部一起校验。",
          "滑动窗口与窗口缩放因子：TCP 首部 Window 字段占 16 位，原始上限仅 65535 字节（64KB）；抓包可以看到每包的 Window 值，为支持高带宽长肥管道（LFN），双方在三次握手 SYN 包的 Options 中协商 Window Scale（移位因子 0~14），实际窗口 = Window × 2^Scale，理论最大可达 65535 × 2^14 ≈ 1GB。",
          "MSS（Maximum Segment Size）：单个 TCP 报文段能携带的最大应用层载荷字节数，默认 MSS = MTU(1500) - IP头(20) - TCP头(20) = 1460 字节（启用 12B Timestamps 选项时为 1448B），在握手 SYN 包 Options 中各自通告并取较小值。"
        ],
        followUps: [
          "为什么抓包中途（没抓到三次握手）Wireshark 显示的窗口大小可能不准？：因为 Window Scale 缩放因子只在三次握手的 SYN 包中通告，后续数据包只带原始 16 位 Window 值，缺失握手包就无法得知真实倍率。",
          "滑动窗口是如何解决流量控制问题的？若接收窗口变为 0 怎么办？：接收方通过 ACK 中的 Window 字段实时通告剩余接收缓冲区（rwnd），发送方受限于 swnd=min(rwnd, cwnd)；当 rwnd=0 时发送方暂停发送并启动持续计时器（Persist Timer），定期发零窗口探测包（ZWP）防止后续窗口更新 ACK 丢失导致死锁。"
        ],
        pitfalls: [
          "把 65535 字节当成 TCP 滑动窗口的绝对最大值，漏掉 Window Scale 选项（最大约 1GB）。",
          "混淆 MTU（1500B，含 IP+TCP 头）与 MSS（1460B，纯 TCP 载荷）。"
        ],
        codeOrDiagram: [
          " 0                   15 16                  31",
          "+----------------------+----------------------+",
          "|     源端口 (16b)     |    目的端口 (16b)    |  <- 不含源/目的 IP",
          "+----------------------+----------------------+",
          "|                序列号 Seq (32b)             |",
          "+---------------------------------------------+",
          "|                确认号 Ack (32b)             |",
          "+------+-------+-------+----------------------+",
          "|Offset| 保留  | Flags |   窗口大小 Win (16b) |  <- 实际窗口 = Win << Scale",
          "+------+-------+-------+----------------------+",
          "|    校验和 (16b)      |    紧急指针 (16b)    |",
          "+----------------------+----------------------+",
          "|     Options (0~40B: MSS, Window Scale, SACK, Timestamps)    |"
        ].join("\n")
      }
    },
    {
      id: "net-12",
      topicId: "network",
      subtopic: "TCP 与 UDP 深度考察",
      question: "TCP 遇到网络拥塞如何通过拥塞控制算法调节？什么是 TCP 粘包/拆包，工程上如何解决？",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-26"],
      answer: {
        directAnswer: "TCP 拥塞控制通过慢启动、拥塞避免、快重传与快恢复动态调 cwnd（发窗取 min(cwnd, rwnd)），现代多用 CUBIC/BBR。粘包/拆包源于字节流无消息边界，工程上必须在应用层显式拆帧，最常用长度前缀法，其次分隔符或定长法。",
        steps: [
          "讲清拥塞控制四阶段与现代演进：慢启动每 RTT cwnd 翻倍直到 ssthresh；拥塞避免每 RTT 线性 +1；收到 3 个冗余 ACK 触发快重传与快恢复（ssthresh=cwnd/2, cwnd=ssthresh 不打回 1）；若 RTO 超时则视为重度拥塞，ssthresh=cwnd/2 且 cwnd 归 1 重来。现代 Linux 默认 CUBIC，高延迟链路常用 Google BBR 按实测瓶颈带宽和最小 RTT 控速而非被动等丢包。",
          "解释粘包/拆包成因与误区：Nagle 小包合并、内核收发缓冲区节奏不一致、MSS 分片都会让多条业务消息合并或一条消息被切开；注意关闭 Nagle（TCP_NODELAY）只能降延迟，无法根治粘包拆包。",
          "给出应用层三种拆帧方案：① 长度前缀（Header 写 Body 长度 + Body，最推荐，如 Netty LengthFieldBasedFrameDecoder、gRPC）；② 特殊分隔符（如 HTTP 头部的 \\r\\n\\r\\n、Redis RESP 的 \\r\\n）；③ 定长补齐（浪费带宽，极少用）。"
        ],
        example: "面试常把流量控制和拥塞控制混问：一句话切开——流量控制看对端通告的 rwnd 防打爆接收端缓冲区，拥塞控制看本端探测的 cwnd 防打爆中间路由器链路；自定义 RPC 协议拆帧直接用「4 字节魔数 + 4 字节长度 + Protobuf 载荷」最稳妥。"
      },
      knowledgePoints: {
        summary: "TCP 用慢启动、拥塞避免、快重传与快恢复动态调节拥塞窗口 cwnd；粘包/拆包源于字节流无消息边界，工程上需在应用层通过定长、分隔符或长度前缀显式拆帧。",
        keyPoints: [
          "拥塞控制核心状态：发送端维护拥塞窗口 cwnd 和慢启动阈值 ssthresh，实际发送窗口 swnd = min(cwnd, rwnd)。",
          "四大阶段（经典 Reno 模型）：① 慢启动：每收 1 个 ACK，cwnd+1（每 RTT 翻倍，指数增长）直到达到 ssthresh；② 拥塞避免：每 RTT 线性增长 +1；③ 快重传：收到连续 3 个重复 ACK 立即重传丢包，不等 RTO 超时；④ 快恢复：快重传触发时 ssthresh=cwnd/2、cwnd=ssthresh 进入拥塞避免；若发生 RTO 超时则视为严重拥塞，ssthresh=cwnd/2、cwnd 重置为 1 重新慢启动。",
          "粘包与拆包本质：TCP 是无边界字节流，发送端 Nagle 算法合并小包、发送/接收缓冲区读写节奏不匹配、MSS 分片都会使多个应用消息粘在一次 recv 中，或一条消息被拆到多次 recv 返回。",
          "应用层拆帧方案：① 长度前缀法（Header 存 Body 长度 + Body，最通用，如 Netty LengthFieldBasedFrameDecoder、gRPC/Protobuf 帧头）；② 特殊分隔符法（如 HTTP 头部的 \\r\\n\\r\\n、Redis RESP 协议的 \\r\\n）；③ 固定长度法（不足补齐，浪费带宽，少用）。"
        ],
        followUps: [
          "现代 Linux 为什么用 CUBIC 或 Google BBR 替代 Reno？：高带宽高延迟链路下 Reno 遇随机丢包直接窗口减半导致带宽利用率低；CUBIC 用三次函数加速恢复，BBR 不以丢包作为拥塞信号，而是持续测量瓶颈带宽（BtlBw）和最小 RTT（RTprop）主动控速，大幅降低缓冲膨胀（Bufferbloat）。",
          "关闭 Nagle 算法（TCP_NODELAY）能彻底解决粘包问题吗？：不能！TCP_NODELAY 只是禁止小包合并以降低延迟，但内核接收缓冲区积压和 MSS 切分依然会导致粘包与拆包，必须在应用层定义消息边界。"
        ],
        pitfalls: [
          "把流量控制（防止打爆接收端，靠 rwnd）与拥塞控制（防止打爆中间网络链路，靠 cwnd）混为一谈。",
          "以为“粘包是 TCP 的 Bug”或“开 TCP_NODELAY 就能解决粘包”。"
        ],
        codeOrDiagram: [
          "cwnd",
          "  |        /\\  <- 3次冗余ACK: 快重传+快恢复 (cwnd减半)",
          "  |       /  \\___/\\  <- 线性拥塞避免",
          "  |      /         \\ <- RTO超时: ssthresh=cwnd/2, cwnd=1",
          "  |    /             \\",
          "  |  / (慢启动指数增)  \\___",
          "  +-------------------------> RTT"
        ].join("\n")
      }
    },
    {
      id: "net-13",
      topicId: "network",
      subtopic: "HTTP / HTTPS / RPC 与 Web 通信",
      question: "HTTP 常见状态码有哪些？GET 与 POST 的本质区别是什么？CORS 的 OPTIONS 预检请求何时触发及如何放行？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-10", "hl-21", "hl-22"],
      answer: {
        directAnswer: "HTTP 状态码按 2xx~5xx 区分归责。GET 与 POST 底层同为 TCP，核心差在语义、幂等与缓存（GET 安全幂等可缓存，POST 非幂等交 Body）。跨域非简单请求（如 JSON Body 或自定义 Header）会触发 OPTIONS 预检，需服务端返回匹配 CORS 头放行。",
        steps: [
          "精准区分易混状态码：200/201/204/206；301 永久 vs 302 临时重定向、304 协商缓存；401 未认证（没登录）vs 403 已认证但无权限、429 限流；502 上游返回无效响应/进程挂了 vs 504 网关等上游超时。",
          "理清 GET 与 POST 本质：不盲从“GET 发 1 个 TCP 包、POST 发 2 个包”（那是早期部分浏览器实现而非协议规范），重点讲语义安全/幂等、浏览器缓存历史记录、URL 长度限制与 Body 承载大体积二进制。",
          "OPTIONS 预检触发与放行配置：使用 PUT/DELETE/PATCH、携带自定义头（如 X-Token、Authorization）、或 Content-Type 为 application/json 时触发预检；服务端需回 200/204 并配齐 Access-Control-Allow-Origin（带 Cookie 时严禁写 *，必须精确回显源并加 Allow-Credentials: true）、Allow-Methods、Allow-Headers，同时设 Access-Control-Max-Age 缓存预检减少额外 RTT。"
        ],
        example: "前端 axios 发跨域 POST application/json 并开启 withCredentials: true 时，如果后端偷懒配了 Access-Control-Allow-Origin: *，浏览器会在预检阶段直接报 CORS 拦截错误；必须动态回显合法 Origin 白名单并加 Allow-Credentials: true。"
      },
      knowledgePoints: {
        summary: "状态码按 2xx~5xx 区分语义归责；GET 与 POST 核心区别在语义、幂等性与缓存而非底层协议；跨域非简单请求自动触发 OPTIONS 预检，需服务端返回匹配的 CORS 响应头放行。",
        keyPoints: [
          "高频状态码：2xx（200 OK、201 Created、204 No Content、206 断点续传）；3xx（301 永久重定向、302 临时重定向、304 协商缓存命中、307/308 保持原方法重定向）；4xx（400 参数错、401 未认证、403 无权限、404 资源不存在、405 方法不允许、429 触发限流）；5xx（500 服务端异常、502 Bad Gateway 上游异常、503 服务过载维护、504 Gateway Timeout 上游超时）。",
          "HTTP 请求方法与 GET vs POST：常用方法含 GET、POST、PUT（幂等全量更新）、PATCH（局部更新）、DELETE、HEAD、OPTIONS。GET 语义为获取资源（安全、幂等、可缓存可收藏，参数放 URL Query 受浏览器与代理长度限制）；POST 用于提交/创建资源（非幂等、默认不缓存，参数放 Body 支持大体积与二进制）。底层同为 TCP，协议规范并未禁止 GET 带 Body，但主流网关和浏览器普遍忽略。",
          "OPTIONS 预检触发条件：浏览器发起跨域请求且不满足「简单请求」时自动先发 OPTIONS。非简单特征包括：使用 PUT/DELETE/PATCH 等方法；携带自定义请求头（如 Authorization、X-Token）；或 Content-Type 为 application/json 等非 form-urlencoded / multipart / text/plain 类型。",
          "OPTIONS 放行条件：服务端响应 200/204 并携带 Access-Control-Allow-Origin（携带 Cookie/凭证时不能写通配符 *，需精确回显源且配 Access-Control-Allow-Credentials: true）、Access-Control-Allow-Methods、Access-Control-Allow-Headers，可加 Access-Control-Max-Age 缓存预检结果减少额外 RTT。"
        ],
        followUps: [
          "401 和 403、502 和 504 分别怎么区分？：401 是身份未认证（未登录/Token 失效），403 是已认证但无权限；502 是网关收到上游无效响应（如上游进程挂掉），504 是网关等待上游响应超时。",
          "网传“GET 发一个 TCP 包、POST 发两个 TCP 包”准确吗？：不完全准确！这是早期部分浏览器（如 Chrome/Firefox 某些场景）的实现差异而非 HTTP 协议规范，且受包大小与代理影响，面试要明确指出这是客户端实现行为而非协议定义。"
        ],
        pitfalls: [
          "配置跨域允许携带 Cookie（withCredentials=true）时把 Access-Control-Allow-Origin 设为 *，会被浏览器直接拦截。",
          "把 301/302 混记，或把 401（Unauthorized，实为 Unauthenticated）和 403（Forbidden）说反。"
        ],
        codeOrDiagram: [
          "浏览器跨域 POST application/json + Authorization:",
          "1. Preflight: OPTIONS /api/order (Origin, Access-Control-Request-Method/Headers)",
          "2. Server:    204 No Content + Allow-Origin + Allow-Methods + Allow-Headers + Max-Age",
          "3. Actual:    POST /api/order (携带真实 JSON Body) -> 200 OK"
        ].join("\n")
      }
    },
    {
      id: "net-14",
      topicId: "network",
      subtopic: "HTTP / HTTPS / RPC 与 Web 通信",
      question: "HTTP/1.0、1.1、2、3 各自的核心演进与适用场景是什么？强缓存与协商缓存分别由哪些响应/请求头控制？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-22"],
      answer: {
        directAnswer: "HTTP 演进主线是持续消除连接与队头阻塞：1.0 短连接 → 1.1 长连接但有应用层串行阻塞 → 2.0 二进制分帧多路复用但仍有 TCP 丢包阻塞 → 3.0 走 UDP/QUIC 彻底消阻塞并支持 1-RTT 与连接迁移。缓存先走强缓存（本地 200），过期再走协商缓存（304）。",
        steps: [
          "按代际讲清 HTTP 演进痛点：1.0→1.1 带来 Keep-Alive 长连接、Host 虚拟主机、Chunked 和 Range，但同连接响应必须排队；HTTP/2 引入二进制分帧、多路复用和 HPACK 头部压缩，干掉应用层 HOL 但留存传输层 TCP HOL；HTTP/3（QUIC）在 UDP 上给每个 Stream 独立控序并内置 TLS 1.3，靠 Connection ID 支持 Wi-Fi 切 5G 不断连，特别适合弱网和移动端。",
          "强缓存控制头与优先级：Cache-Control（HTTP/1.1，如 max-age=3600、no-cache 跳强缓存走协商、no-store 彻底禁缓存）优先级高于 Expires（HTTP/1.0 绝对时间，易受本机时钟偏差影响）。",
          "协商缓存控制头与优先级：ETag / If-None-Match（内容指纹，精确且优先级高）配合 Last-Modified / If-Modified-Since（秒级时间）；资源未变更时服务端回 304 Not Modified，浏览器直接复用本地缓存体。"
        ],
        example: "现代前端发布最佳实践就是两级缓存组合：带内容哈希的 JS/CSS（如 app.a1b2c3.js）配 Cache-Control: public, max-age=31536000, immutable 走长期强缓存，而入口 index.html 配 Cache-Control: no-cache 走 ETag 协商缓存，发版后立刻拉新清单。"
      },
      knowledgePoints: {
        summary: "HTTP 从短连接演进到多路复用，最终借 QUIC 消除 TCP 队头阻塞；浏览器缓存先走强缓存（200 本地），过期后走协商缓存（304 省流量）。",
        keyPoints: [
          "HTTP/1.0 → 1.1：1.0 默认短连接（每次请求重连 TCP）；1.1 默认开启 Keep-Alive 长连接、新增 Host 头（支持同 IP 多虚拟主机）、Chunked 分块传输与 Range 断点续传，但同一连接必须串行响应，存在应用层队头阻塞（HOL）。",
          "HTTP/2：引入二进制分帧层与 Stream 概念，单 TCP 连接实现多路复用彻底解决应用层队头阻塞；采用 HPACK 压缩头部并支持 Server Push。局限在于底层仍为单 TCP，任一 TCP 分片丢包会阻塞整条连接上所有并发流（传输层队头阻塞）。",
          "HTTP/3（基于 UDP 的 QUIC）：每个流独立有序交付，彻底消除传输层队头阻塞；内置 TLS 1.3 将传输与加密握手合并为 1-RTT（复连 0-RTT）；引入 Connection ID 替代四元组标识连接，支持手机 Wi-Fi 切 5G 无缝不断连，尤其适合弱网和移动端场景。",
          "HTTP 缓存两级机制：① 强缓存（命中不发请求，直接 200 from memory/disk cache）：Cache-Control（HTTP/1.1，如 max-age=3600、no-cache 表示跳过强缓存走协商、no-store 彻底禁缓存，优先级高于 Expires）与 Expires（HTTP/1.0 绝对时间，受本地时钟影响）；② 协商缓存（返回 304 复用本地体）：ETag / If-None-Match（内容哈希指纹，精确且优先级高）与 Last-Modified / If-Modified-Since（秒级修改时间）。"
        ],
        followUps: [
          "为什么现代前端打包的 JS/CSS 用强缓存（如 max-age=1年）而 index.html 用 no-cache？：静态资源文件名带内容 Hash（如 app.a1b2c3.js），内容变则 URL 变，可大胆长期强缓存；入口 HTML 文件名固定，必须走协商缓存确保用户及时拿到最新资源清单。",
          "ETag 和 Last-Modified 同时存在时以哪个为准？为何需要 ETag？：优先校验 ETag；因为 Last-Modified 精度仅到秒级，1 秒内多次修改或文件重写但内容未变时会出现误判。"
        ],
        pitfalls: [
          "把 Cache-Control: no-cache 误解为“不缓存”（它意思是必须向源站做协商缓存校验，完全不缓存是 no-store）。",
          "以为 HTTP/2 解决了所有队头阻塞（它只解决了应用层 HOL，底层 TCP 丢包重传造成的传输层 HOL 到 HTTP/3 QUIC 才解决）。"
        ],
        codeOrDiagram: [
          "请求发起 -> 命中强缓存(Cache-Control/Expires未过期)?",
          "             |-- 是 --> 直接返回 200 (from cache, 0 网络开销)",
          "             |-- 否 --> 带 If-None-Match(ETag) / If-Modified-Since 请求服务端",
          "                          |-- 未变 --> 返回 304 Not Modified (复用缓存体)",
          "                          |-- 已变 --> 返回 200 + 新资源 + 新缓存头"
        ].join("\n")
      }
    },
    {
      id: "net-15",
      topicId: "network",
      subtopic: "HTTP / HTTPS / RPC 与 Web 通信",
      question: "Cookie 与 Session 的区别及登录态实现？RPC 和 HTTP 如何选型？应用程序限流应该放在 OSI 哪一层？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-2", "hl-21", "hl-32", "hl-33"],
      answer: {
        directAnswer: "Cookie 存浏览器、Session 存服务端（集群常用 Redis），靠 SessionID Cookie 维护登录态。RPC 强契约高性能适合内网微服务，HTTP 通用易调试适合对外接口。应用限流要分层：L3/L4 按 IP/连接数抗洪，L7 按用户/路由做精细业务限流。",
        steps: [
          "登录态方案取舍：Cookie+Redis Session 便于随时强制踢人、改权限立即生效，但每次鉴权要查 Redis；JWT 无状态免查库，但签发后到期前难以主动吊销（加黑名单又退回有状态），且 Payload 过大会增带宽。",
          "RPC 与 HTTP 选型依据：不要把两者绝对对立（例如 gRPC 本身跑在 HTTP/2 上），RPC 的核心价值是 IDL 契约 + 高效二进制编解码 + 服务发现/熔断治理，适合内部高频低延迟调用；HTTP JSON 则赢在跨语言、跨浏览器与极低接入成本。",
          "限流的 OSI 分层协同：L3/L4（防火墙/LVS/eBPF）在包进入应用进程前按源 IP、PPS、新建连接数直接丢弃大流量攻击；L7（Nginx/API 网关/Sentinel）解开 HTTP/RPC 报文后，按路由、租户、用户 ID 或热点参数做令牌桶/滑动窗口限流。"
        ],
        example: "典型电商大促架构就是这样配的：对外 App/Web 走 HTTPS+JSON 接入网关，网关层（L7）按 userId 和秒杀接口做 Redis+Lua 限流，LVS/高防（L3/L4）挡住恶意 IP 洪峰，内部订单和库存微服务之间走 gRPC+Protobuf。"
      },
      knowledgePoints: {
        summary: "Cookie 存客户端、Session 存服务端配合 SessionID 维护登录态；RPC 强契约高性能适合内网微服务，HTTP 通用性好适合对外接口；限流依粒度分别布设在 L3/L4（防洪）与 L7（业务精准控流）。",
        keyPoints: [
          "Cookie vs Session：Cookie 保存在浏览器（单条约 4KB，每次同域请求自动随头携带，需配 HttpOnly 防 XSS 窃取、Secure 限 HTTPS、SameSite 防 CSRF）；Session 保存在服务端（内存或共享 Redis），登录成功后下发仅含随机 SessionID 的 Cookie，分布式部署下需用 Redis 集中存储实现多实例共享，或改用无状态 JWT Token。",
          "RPC vs HTTP：RPC（如 gRPC、Dubbo）通过 IDL（Protobuf/Thrift）自动生成桩代码，常用二进制序列化 + TCP 长连接/HTTP2 + 注册中心服务发现，传输体积小、延迟低、强类型约束，适合内网微服务高频调用；HTTP/REST 采用 JSON 文本，跨语言与浏览器原生兼容、生态调试工具完善，适合对外 OpenAPI 与前后端通信。",
          "应用限流放在 OSI 哪一层：需分场景按层布防！绝大多数业务级限流放在**应用层（L7，如 API 网关/Nginx/应用内中间件）**，因为只有解析出 HTTP/RPC 报文后才能按用户 ID、接口 URI、租户或参数做精细化令牌桶/滑动窗口限流；而抵御恶意泛洪的 IP 速率/连接数粗粒度限流应前置到**网络/传输层（L3/L4，防火墙/LVS/DPDK/eBPF）**，在消耗应用层 CPU 前提前丢弃。"
        ],
        followUps: [
          "JWT 无状态登录相比 Redis Session 有什么缺点？：JWT 一旦签发在过期前难以主动踢下线/吊销（往往还得引入 Redis 黑名单，退化成有状态），且 Payload 过大时每次请求都会增加带宽开销。",
          "gRPC 底层其实是基于 HTTP/2 的，那它为什么还叫 RPC？：HTTP 只是承载传输层协议，RPC 强调的是“接口契约 + 序列化 + 负载均衡/熔断/服务发现”的整套远程过程调用治理框架。"
        ],
        pitfalls: [
          "在“限流放哪一层”只孤立回答“应用层”，没有区分 L3/L4 抗流量攻击与 L7 按业务维度精准限流的分层协同思维。",
          "把 RPC 和 HTTP 完全对立（例如忽略 gRPC 就是跑在 HTTP/2 之上的 RPC 框架）。"
        ],
        codeOrDiagram: [
          "分层限流防线:",
          "  L3/L4 (防火墙 / LVS / eBPF) : 按源 IP、PPS、新建连接数粗粒度抗洪",
          "  L7 网关 (Nginx / Envoy)     : 按路由、AppKey、用户级令牌桶全局限流",
          "  应用层 (Sentinel / 单机)    : 按热点参数、下游依赖做熔断降级兜底"
        ].join("\n")
      }
    },
    {
      id: "net-16",
      topicId: "network",
      subtopic: "网络安全与排障",
      question: "TLS 握手流程是怎样的？什么是中间人攻击（MITM）及如何防范？CSRF Token 原理是什么，能防住中间人模仿操作吗？",
      difficulty: "high",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-4", "hl-18"],
      answer: {
        directAnswer: "TLS 握手借 CA 证书鉴权与 ECDHE 协商出对称会话密钥（1.2 为 2-RTT，1.3 缩至 1-RTT）。防 MITM 靠全站 HTTPS、证书链校验、HSTS 或证书固定。CSRF Token 靠同源策略防跨站伪造，但**防不住中间人**，链路被劫持后 Cookie 和 Token 会一同泄露。",
        steps: [
          "讲准 TLS 握手核心逻辑：ClientHello（随机数1+套件）→ ServerHello（随机数2+选定套件+CA 证书+Server ECDHE 公钥）→ 客户端验证 CA 信任链、域名和有效期后发 Client ECDHE 公钥，双方独立算出相同对称会话密钥，互发 Finished 校验握手完整性即进入 AES-GCM 加密通信。",
          "中间人攻击与防线：证书的真正作用不是加密业务数据，而是由权威 CA 签名证明公钥属于目标域名、防止公钥被调包；再加上 HSTS 防 HTTPS 降级为 HTTP、移动端做 Certificate Pinning 防伪造根证书抓包。",
          "划清 CSRF 与 MITM 边界：CSRF 攻击者「看不见」目标站点的响应内容，只是诱导浏览器自动带 Cookie 发请求，所以随机 CSRF Token 配合 SameSite Cookie 能挡住；而 MITM 已经站在链路上截获流量，只要没做好 TLS 加密认证，CSRF Token 会连同 Cookie 一起泄露。"
        ],
        example: "最容易混淆的场景：用户在公共 Wi-Fi 下访问没开 HTTPS 的网站，哪怕网站表单加了 CSRF Token，路由器上的中间人也能直接抓包读出 Cookie 和 Token 并篡改转账金额，所以防 MITM 靠传输层 TLS，防 CSRF 靠应用层 Token+SameSite。"
      },
      knowledgePoints: {
        summary: "TLS 通过 CA 证书鉴权与密钥交换协商出对称会话密钥防窃听篡改；CSRF Token 靠同源策略防跨站诱导，但无法防住已经劫持链路的中间人攻击。",
        keyPoints: [
          "TLS 1.2 握手（2-RTT）：① ClientHello（版本、ClientRandom、密码套件）→ ② ServerHello（选定套件、ServerRandom）+ 数字证书 + ServerKeyExchange（ECDHE 公钥与签名）+ Done → ③ 客户端校验 CA 信任链/域名/有效期后发送 ClientKeyExchange（客户端 ECDHE 公钥），双方用两个随机数与 ECDHE 共享密钥推导出对称会话密钥，发 ChangeCipherSpec + Finished → ④ 服务端验证并回 ChangeCipherSpec + Finished，转入对称加密通信。TLS 1.3 在首包即带 key_share 缩减至 1-RTT（复用 0-RTT）并强制前向保密。",
          "中间人攻击（MITM）：攻击者通过 ARP 欺骗、伪造热点或 DNS 劫持插入通信双方之间，分别冒充两端窃听或篡改明文。防范措施：全站强制 HTTPS + 严格校验 CA 证书链、开启 HSTS 防 SSL 剥离降级、移动端关键接口使用证书固定（Certificate Pinning）或双向 mTLS 认证。",
          "CSRF Token 原理：服务端为当前会话生成高熵不可预测随机 Token，前端提交写操作时放入自定义 Header 或表单隐藏域，服务端比对请求 Token 与会话存根一致才放行；因为浏览器同源策略阻止恶意第三方站点读取目标站点的 DOM 与 Token，故跨站伪造请求无法凑出合法 Token。",
          "CSRF Token 能否防住中间人模仿客户端操作？**不能！** 若链路存在 MITM（如未启用 HTTPS 或客户端信任了攻击者伪造的根证书），中间人可直接解密抓到明文 Cookie 与 CSRF Token，直接构造或篡改合法请求，完全绕过 CSRF 防护。防 MITM 必须依赖 TLS 通道加密与证书校验。"
        ],
        followUps: [
          "为什么 HTTPS 握手用非对称加密/ECDHE，传输数据却用对称加密？：非对称加密计算开销比对称加密（AES-GCM/ChaCha20）高出数百倍，故仅在握手阶段用于身份认证与密钥协商，正式数据通信使用对称密钥兼顾安全与高吞吐。",
          "除了 CSRF Token，还有哪些防御 CSRF 的手段？：设置 Cookie SameSite=Lax/Strict、校验请求头 Origin / Referer 来源、高危操作增加二次验证（短信/密码）。"
        ],
        pitfalls: [
          "混淆 CSRF（跨站诱导浏览器自动带 Cookie 发请求）与 MITM（直接劫持通信链路），错误认为 CSRF Token 能防中间人。",
          "把数字证书的作用说成“用来加密数据”（证书核心是 CA 签名背书，证明服务器公钥归属真实域名，防止公钥被中间人调包）。"
        ],
        codeOrDiagram: [
          "TLS 1.2 (ECDHE) 核心握手:",
          "Client --[ClientHello + Random1]-------------------------> Server",
          "Client <--[ServerHello + Random2 + Cert + ServerECDHPub]-- Server",
          "  (校验CA证书链, 计算对称会话密钥)",
          "Client --[ClientECDHPub + ChangeCipherSpec + Finished]---> Server",
          "Client <--[ChangeCipherSpec + Finished]------------------- Server",
          "Client <============ 对称加密应用数据 (AES-GCM) ==========> Server"
        ].join("\n")
      }
    },
    {
      id: "net-17",
      topicId: "network",
      subtopic: "网络安全与排障",
      question: "DDoS 攻击与 PING 泛洪（PING Flood）的原理是什么？服务端与基础设施应如何分层防范？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-26", "hl-33"],
      answer: {
        directAnswer: "DDoS 从带宽容量、协议栈连接和业务慢接口三方面耗尽资源，PING Flood 用海量 ICMP 打满带宽与 CPU。带宽被打满时单机防火墙无效，必须按「上游高防清洗 → 边界禁/限 ICMP → 内核 SYN Cookies → 七层 WAF 限流」纵深联防。",
        steps: [
          "先分清 DDoS 三大类型：容量耗尽型（UDP/ICMP Flood、DNS 反射放大，拼带宽和 PPS）、协议栈耗尽型（SYN Flood 塞满半连接队列）、应用层 CC 攻击（高频刷搜索/登录等重接口打垮 CPU 和数据库）。",
          "PING Flood 专项处置：在云安全组或边界路由器直接丢弃或严格限速公网入向 ICMP；主机层可设 sysctl net.ipv4.icmp_echo_ignore_all=1 静默忽略 Ping，或用 iptables limit 模块控速。",
          "体系化四层防护链路：① 外层接入高防 CDN / Anycast BGP 清洗中心稀释大带宽流量（极端保核心时切黑洞）；② 边界用 eBPF/XDP 高速丢包；③ 内核开启 tcp_syncookies=1（满队列时无状态哈希算 Cookie）并调大 syn_backlog 抗 SYN Flood；④ 应用层 WAF 拦截异常 IP/UA、上人机验证、静态资源走 CDN 并对核心接口降级限流。"
        ],
        example: "面试官很爱问“出口 1Gbps 带宽被打来 50Gbps UDP/PING 流量，在源站配 iptables 限速管用吗”：直接果断回答没用，链路已经在运营商侧堵死了，必须靠上游高防 IP/清洗中心把脏流量在进机房前洗掉。"
      },
      knowledgePoints: {
        summary: "DDoS 通过海量僵尸流量耗尽带宽、协议栈或业务资源，PING Flood 是典型的 ICMP 容量/CPU 耗尽攻击；防御需靠上游高防清洗、网络层禁/限 ICMP、协议栈加固与七层 WAF 联防。",
        keyPoints: [
          "DDoS 三大分类：① 容量耗尽型（UDP Flood、ICMP/PING Flood、DNS/NTP 反射放大），核心打满出口带宽或网卡 PPS；② 协议栈耗尽型（SYN Flood 塞满半连接队列、ACK/RST Flood）；③ 应用层耗尽型（HTTP CC 攻击，高频请求慢查询/登录接口打满 CPU 与 DB）。",
          "PING Flood 原理：攻击者利用控制端向目标发送海量高频率（甚至超大包或伪造源 IP 的）ICMP Echo Request 报文，迫使目标耗尽带宽与 CPU 去回复 Echo Reply。",
          "PING Flood 专项防护：在边界路由器/云安全组 ACL 直接限制或丢弃公网入向 ICMP；在 Linux 主机层通过 sysctl 设置 net.ipv4.icmp_echo_ignore_all=1 静默忽略 Ping，或用 iptables -p icmp -m limit 严格限速。",
          "体系化 DDoS 防护：① 流量稀释与高防清洗（接入高防 CDN / Anycast BGP 清洗中心，在大流量进机房前牵引清洗，极端情况黑洞路由保核心业务）；② 协议栈加固（开启 tcp_syncookies=1 抵御 SYN Flood、调大 syn_backlog、缩短 SYN_RECV 重试次数）；③ 应用层 WAF 拦截异常 UA/IP、接入滑块人机校验、静态页走 CDN 缓存并隔离核心接口限流降级。"
        ],
        followUps: [
          "开启 tcp_syncookies 是如何防御 SYN Flood 的？：半连接队列满时，内核不再为新 SYN 分配连接内存，而是把四元组与时间戳哈希计算成初始序列号（Cookie）随 SYN+ACK 返回；仅当收到合法第 3 次 ACK 并校验 Cookie 通过后才正式分配连接结构。",
          "如果攻击流量已经打满了机房出口物理带宽，在源站服务器上配置 iptables 还有用吗？：没用！带宽在上游链路已被塞满，必须靠上游运营商/云厂商高防 IP 或 CDN 清洗中心在更外层牵引过滤。"
        ],
        pitfalls: [
          "面对大带宽 DDoS 只回答“加防火墙/Nginx 限流”，忽略带宽打满时本地过滤完全失效，必须引入上游高防清洗与 CDN。",
          "把 SYN Flood 和 HTTP CC 攻击的防御手段混为一谈。"
        ],
        codeOrDiagram: [
          "DDoS 纵深防御链路:",
          "攻击流量 -> [高防CDN/BGP清洗中心(抗大带宽/UDP/ICMP)]",
          "         -> [边界ACL/安全组(禁或限ICMP, eBPF/XDP高速丢包)]",
          "         -> [内核协议栈(SYN Cookies, 调优backlog)]",
          "         -> [WAF / 网关限流 / 验证码(抗七层CC攻击)] -> 源站"
        ].join("\n")
      }
    },
    {
      id: "net-18",
      topicId: "network",
      subtopic: "网络安全与排障",
      question: "排障实战：上网很慢时如何自底向上分层排查？Web 页面渲染失败显示空白时如何系统定位根因？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-26", "hl-32"],
      answer: {
        directAnswer: "排障核心是结构化二分加工具取证。网慢按本机网卡/进程 → ping 网关 → ping 公网 IP → mtr 找跳点 → dig/curl -w/tcpdump 逐层隔离；Web 白屏开 DevTools 按 Network（资源 404/CORS）→ Console（JS 崩溃）→ Elements（挂载与 CSS）→ 无痕排缓存依次定位。",
        steps: [
          "上网很慢四层二分：① 本机与链路层用 ethtool/ip -s link 看错包、iftop/nethogs 查谁跑满带宽；② 局域网与公网二分，ping 网关快而 ping 223.5.5.5 慢说明问题在出口外，用 mtr/traceroute 锁死哪一跳丢包；③ DNS 与建连用 dig 测解析、curl -w 量化 DNS/TCP/TLS/TTFB 耗时；④ 传输层用 tcpdump/Wireshark 看大量 TCP 重传、ZeroWindow 或 MTU 黑洞。",
          "Web 白屏 DevTools 排查：Network 看主 HTML、入口 JS/CSS 是否 404/超时、MIME 错误或混合内容拦截；Console 查未捕获异常（老浏览器不兼容语法、空指针 TypeError 导致 React/Vue 挂载失败）；Elements 看 #app 是否为空或被 display:none/高度 0 隐藏。",
          "环境与发版缓存复核：切无痕模式排除浏览器扩展和脏缓存，特别关注 SPA 发版后老用户强缓存了旧 index.html 却去请求已删除的旧哈希 JS chunk 导致的白屏。"
        ],
        example: "直接给面试官一条可落地的定位命令：`curl -o /dev/null -s -w 'dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}\\n' https://example.com`，一眼就能切出慢在 DNS、网络建连还是后端首字节处理。"
      },
      knowledgePoints: {
        summary: "网速慢按“本机链路→网关→公网路由→DNS/TCP→应用耗时”二分定位；Web 白屏从 DevTools Network/Console/Elements 入手，先查资源加载与 JS 崩溃再查样式与环境。",
        keyPoints: [
          "上网很慢分层排查：① 物理与链路层：检查网卡协商速率、丢包/错包计数（ip -s link / ethtool）与 Wi-Fi 干扰；② 局域网与公网二分：先 ping 默认网关（快则局域网正常），再 ping 公网 IP（如 223.5.5.5，判断出口带宽/丢包），并用 mtr / traceroute 定位具体哪一跳高延迟或丢包；③ DNS 与传输层：dig 检查 DNS 解析耗时，tcpdump/Wireshark 抓包看是否有大量 TCP 重传、乱序、ZeroWindow 或 MTU 黑洞；④ 本机与应用层：top/iftop/nethogs 查是否有后台进程打满带宽，curl -w 拆分 DNS、TCP、TLS 与首字节（TTFB）耗时。",
          "Web 页面白屏定位（Network 面板）：打开 DevTools 检查主 HTML、入口 JS/CSS Bundle 是否出现 404/500/超时、CORS 拦截、MIME 类型错误或混合内容（HTTPS 页加载 HTTP 脚本）被浏览器阻止，这是 SPA 白屏最常见原因。",
          "Web 页面白屏定位（Console 与 Elements）：查看 Console 是否有未捕获的 JS 异常（语法不兼容如老浏览器不支持可选链、接口返回 null 引发 TypeError 导致 React/Vue 挂载崩溃）；查看 Elements 确认挂载节点 #app 是否为空，或节点已渲染但被 CSS（display:none、opacity:0、父容器高度为 0）遮挡。",
          "环境与缓存复核：切无痕模式排除浏览器插件拦截与强缓存旧版 chunk 哈希失效（发版后老 HTML 引用了被删的旧 JS）；对比不同网络/设备排除客户端本地代理或 CDN 边缘节点同步异常。"
        ],
        followUps: [
          "如何用一条 curl 命令量化定位网站慢在 DNS、建连还是服务端处理？：使用 curl -o /dev/null -s -w 'dns:%{time_namelookup} conn:%{time_connect} tls:%{time_appconnect} ttfb:%{time_starttransfer} total:%{time_total}\\n' https://example.com。",
          "单页应用（SPA）发布新版本后，部分老用户刷新出现白屏常见原因是什么？：旧版 index.html 被强缓存，引用的旧哈希 JS chunk 已被服务器删除返回 404；应给 index.html 配 Cache-Control: no-cache，并保留历史静态资源版本一段时间。"
        ],
        pitfalls: [
          "排障回答没有结构化层次，东扯一句重启路由器、西扯一句看代码，面试官重点考察的是“二分隔离与工具证据链”。",
          "定位白屏只想到后端挂了，忽略前端 JS 运行时报错、浏览器语法兼容性及静态资源 404/缓存错配。"
        ],
        codeOrDiagram: [
          "上网慢排查漏斗: 本机网卡/进程(iftop) -> ping网关 -> ping公网IP -> mtr定位跳点 -> dig查DNS -> curl -w拆阶段耗时 -> tcpdump抓重传",
          "页面白屏排查漏斗: Network(HTML/JS状态码与CORS) -> Console(JS报错/兼容) -> Elements(DOM挂载与CSS) -> 无痕模式/CDN缓存比对"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
