(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "rag-eval-01",
      topicId: "rag-eval",
      subtopic: "RAG 全链路架构与调优",
      question: "请完整讲一遍企业级 RAG 系统的工程链路，以及你在项目里是如何系统性做效果调优的？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-4", "xhs-7"],
      answer: {
        directAnswer: "企业级 RAG 分为离线索引和在线检索生成两条链路：离线做解析、清洗、分块、元数据增强与多路建索引；在线做 Query 改写与路由、BM25 加向量混合召回、Cross-Encoder 精排、上下文压缩重排，最后带引用约束生成并校验。调优绝不能靠拍脑袋改 Prompt，而要按漏斗逐层归因，先保 Recall@K，再提精排 MRR，最后治生成忠实度。",
        steps: [
          "离线数据管线：针对 PDF/HTML/表格做版面还原与去噪，采用结构化或父子分块，补充标题路径、时间、权限等元数据，同时写入倒排索引（ES/BM25）与向量库（HNSW），保证索引增量更新与一致性。",
          "Query 理解与改写：针对口语化、指代省略和多意图问题，执行历史指代消解、同义词扩展、子问题拆解（Multi-Query）或假设文档生成（HyDE），并通过轻量分类器决定是否走检索、查库或直答。",
          "多路召回与精排：并行触发关键词 BM25、稠密向量和元数据过滤召回（如各取 Top-50），经加权 RRF 融合去重后，送入 Cross-Encoder Reranker（如 BGE-Reranker）精排截断至 Top-5~8。",
          "上下文组装与重排：按父文档回溯补全上下文，处理 Lost-in-the-Middle 效应（高相关片段放首尾），按 Token 预算裁剪冗余句，并对过低相关度触发拒答或二次检索（CRAG）。",
          "数据驱动的归因调优：构建涵盖单跳/多跳/拒答的黄金评测集，用漏斗拆解 Badcase——若正确答案未进 Top-50 调分块与召回；进了 Top-50 未进 Top-5 调融合权重与 Rerank；进了上下文仍答错才调 Prompt、模型或后置校验。"
        ],
        example: "实战调优案例：某知识库问答初始端到端准确率 68%，拆解漏斗发现 Recall@50 仅 76%（主因表格切碎与专有名词漏召），改用 Markdown 表格整块保留 + BM25/向量加权 RRF + BGE-Reranker 后，Recall@50 提至 94%，Context Precision 提至 86%，端到端准确率升至 85%，而 P95 延迟仅增加 110ms。"
      },
      knowledgePoints: {
        summary: "RAG 调优的核心不是玄学改 Prompt，而是围绕“召回漏斗 -> 精排排序 -> 上下文信噪比 -> 生成忠实度”做分层归因与定量迭代。",
        keyPoints: [
          "离线决定上限，在线逼近上限：80% 的 RAG 线上 Badcase 源于文档解析乱码、表格割裂、分块边界错误或脏数据未清理，而非大模型本身。",
          "两阶段检索（Retrieve-then-Rerank）必要性：Bi-Encoder 向量检索支持毫秒级百万召回但 Query 与 Doc 缺乏词级交互；Cross-Encoder 深度交叉注意力精度高但计算量大，只适合对 Top-50~100 精排。",
          "Lost-in-the-Middle 现象：长上下文中 LLM 对开头和结尾信息注意力显著高于中间，精排后可采用长上下文重排（高分放两侧、低分放中间）缓解信息遗漏。",
          "RAGAS 核心评估四元组：Context Recall（召回覆盖）、Context Precision（上下文信噪比）、Faithfulness（回答忠实于上下文）、Answer Relevance（回答切题度）。"
        ],
        followUps: [
          "加了 Query 改写和 Rerank 后延迟超标怎么优化：对简单高频 Query 走语义缓存与轻量意图路由跳过改写；多路召回完全并发执行；Rerank 选用轻量级 Cross-Encoder（如 MiniLM/BGE-Reranker-base）并控制候选数在 30~50，用 ONNX/TensorRT 批推理把精排压到 40~80ms。",
          "知识库文档频繁更新时如何保证倒排索引与向量库一致：以文档版本号 + Outbox/CDC 事件流异步双写，用统一 `doc_id + version` 幂等覆盖并逻辑删除旧 Chunk，定期做对账巡检而非同步强锁双写。"
        ],
        pitfalls: [
          "面试时只背“切片-Embedding-查向量-塞 Prompt”四步流水账，缺少 Query 改写、多路召回、Rerank、元数据权限过滤与评测归因闭环。",
          "不区分检索失败与生成失败，遇到答错一味堆砌 Prompt 规则或调大 Top-K，反而引入更多噪声导致准确率下降。"
        ],
        codeOrDiagram: [
          "[离线链路] Raw Docs -> 版面解析/清洗 -> 结构化/父子分块 -> 元数据注入 -> ES(BM25) + VectorDB(HNSW)",
          "",
          "[在线链路] User Query -> 意图路由/指代消解/改写",
          "                        ├──> BM25 召回 Top-50 ──┐",
          "                        └──> 向量召回 Top-50  ──┴─> 加权 RRF 融合 -> Cross-Encoder 精排 Top-5",
          "                                                                          |",
          "  [输出 + 溯源] <── NLI/引用校验 <── LLM 闭合生成 <── 父块补全 + 首尾重排 + 阈值拒答"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-02",
      topicId: "rag-eval",
      subtopic: "文档分块策略与 Overlap",
      question: "文档分块（Chunking）有哪些主流策略及优缺点？Overlap 重叠分块主要解决什么问题，边界在哪里？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-14"],
      answer: {
        directAnswer: "主流分块有固定长度、递归字符、Markdown/AST 结构切分、语义断点切分，以及最常用的父子分块和上下文前缀增强。Overlap 重叠分块用于防止硬切导致句子截断和跨块指代断裂，比例通常控在 10%~20%，过大反而会引发索引膨胀和重复片段挤占 Top-K 窗口。",
        steps: [
          "固定长度与递归字符切分：固定长度实现最简单、Token 可控，但极易把句子、表格和代码块拦腰截断；递归字符切分按 `\\n\\n -> \\n -> 句号 -> 空格` 逐级回退，是通用无结构文本的默认基线。",
          "结构感知切分（Document-Aware）：针对 Markdown 按 H1/H2/H3 标题树切分、代码按 AST 函数/类切分、表格整块保留，天然保持语义完整，但需设置最大长度兜底防止单个超长章节撑爆窗口。",
          "语义切分（Semantic Chunking）：对相邻句子算 Embedding 余弦相似度，在相似度骤降的波谷处切分，主题聚拢度高，但离线计算开销大且阈值对不同体裁敏感。",
          "父子分块（Small-to-Big）与上下文前缀增强：用 128~256 Token 的子块做精准检索，命中后回溯 1024 Token 父块送给 LLM 兼顾精度与完整语境；或在每个子块前追加“文档名+章节路径+一句话背景摘要”消除孤块歧义。",
          "Overlap 的作用与工程边界：Overlap 让相邻块共享边缘句子，防止关键事实恰好跨在切分点上导致两块都召不回；但若重叠超过 25%~30%，会导致索引体积剧增、Top-K 被高度重复片段占满，且无法替代长距离指代（如跨页主语）的语义补全。"
        ],
        example: "典型边界问题：原文“方案 B 仅在 QPS>5000 时启用。该方案的超时阈值设为 200ms。”若切分点恰好在两句之间且无 Overlap，第二块只剩“该方案的超时阈值设为 200ms”，用户问“方案 B 超时阈值是多少”时第二块缺乏主语难以命中。加 15% Overlap 或注入章节标题前缀即可解决。"
      },
      knowledgePoints: {
        summary: "分块本质是在“检索粒度越细越精准”与“生成上下文越完整越少幻觉”之间寻找平衡，工业界首选结构切分 + 父子索引。",
        keyPoints: [
          "Chunk 过小（<100 Token）：语义残缺、主语丢失、向量表征噪声大；Chunk 过大（>1000 Token）：多主题混杂导致向量平均化失真，检索信噪比骤降。",
          "父子索引解耦：检索阶段面向 Embedding（要小而纯），生成阶段面向 LLM（要全而连贯），Small-to-Big 把两个互相矛盾的粒度目标拆开优化。",
          "Contextual Retrieval（Anthropic 实践）：离线用廉价模型为每个 Chunk 生成 50~100 Token 上下文定位说明再同时建 BM25 和向量索引，可显著降低孤块检索失败率。",
          "Overlap 命中去重：启用 Overlap 后，若相邻两个重叠块同时进入 Top-K，需在上下文组装阶段按原始字符偏移合并重叠区间，避免重复喂给 LLM 浪费 Token。"
        ],
        followUps: [
          "代码文件和表格怎么切分最合理：代码必须用 Tree-sitter 解析 AST，按类/方法粒度切分并保留 import 与类签名；Markdown/HTML 表格尽量整表独立成块，超长表格按行拆分时必须把表头重复拼接到每一个子块。",
          "Chunk Size 怎么定，有没有通用经验值：先看 Embedding 有效窗口与业务问答粒度——事实型 FAQ 适合 200~350 Token，技术文档/研报适合 400~600 Token 子块 + 1200~1500 Token 父块，最终以离线 Recall@K 网格实验为准。"
        ],
        pitfalls: [
          "回答 Overlap 时只说“防止信息丢失”，说不出具体解决的是边界截断与局部指代断裂，也没提过度 Overlap 会挤占 Top-K 窗口和带来存储膨胀。",
          "盲目迷信“语义切分一定最好”，忽略其建索引耗时高、对结构化文档（表格/代码/多级标题）反而破坏原有层次的缺点。"
        ],
        codeOrDiagram: [
          "分块策略         | 语义完整性 | 建索引成本 | 典型适用场景",
          "-----------------+------------+------------+----------------------------------",
          "固定长度切分     | 差         | 极低       | 仅用于快速原型/日志流兜底",
          "递归字符切分     | 中         | 低         | 通用纯文本默认基线 (配10-20%重叠)",
          "标题/AST结构切分 | 高         | 低         | Markdown、技术文档、源码仓库",
          "语义断点切分     | 较高       | 高         | 无清晰标题的长访谈/纪要文本",
          "父子分块(S2B)    | 极高       | 中         | 企业知识库主力方案(细召回+宽上下文)"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-03",
      topicId: "rag-eval",
      subtopic: "PDF 多模态解析与向量化",
      question: "相比 Markdown 文档，PDF 文档在解析、分块和向量化过程中需要进行哪些特殊处理？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-14"],
      answer: {
        directAnswer: "Markdown 天生带有标题树、代码块和表格等显式语义结构，而 PDF 本质上是面向打印排版的坐标流，没有逻辑段落结构。因此 PDF 必须先过文档版面分析、阅读顺序还原、扫描件 OCR、复杂表格/公式重建和页眉页脚去噪，再把结构化结果转成带页码元数据的中间表示做分块与多模态向量化。",
        steps: [
          "电子版与扫描件分流：先检测 PDF 是否含可提取文本层与乱码率（如字体编码缺失），电子版优先用版面感知解析器提取坐标块，扫描件或图片型页面自动路由至高精 OCR 引擎。",
          "版面分析与阅读顺序恢复：通过 Layout Detection 模型（如 MinerU/DocLayout-YOLO）识别标题、正文、多栏排版、页眉页脚、水印和脚注；剔除重复页眉页脚避免污染切块，按多栏逻辑重排避免左右栏文字串行拼接。",
          "复杂表格与公式特殊处理：跨页表格、合并单元格直接抽纯文本会彻底丢掉行列对应关系，需还原为 HTML/Markdown 表格，并在跨页时自动拼接表头；数学公式需通过公式 OCR 转成 LaTeX，避免符号错乱。",
          "图表多模态与双索引向量化：对架构图、折线图等关键图片，可用 VLM 生成结构化文字描述并保留原图引用（或采用 ColPali 类视觉文档检索直接编码页面 Patch）；表格可做“摘要向量检索 + 完整表格原文入 Prompt”双路存储。",
          "元数据保留与细粒度溯源：在解析阶段给每个块绑定 `source_file`、`page_no`、`bbox` 坐标和重建后的章节层级，既支持分块时按章节边界切分，也让最终回答能高亮定位到 PDF 原文具体页和区域。"
        ],
        example: "典型踩坑案例：直接用 PyPDF2 解析双栏金融研报 PDF，左右两栏同一水平线的句子被强行拼在一起，且每页底部的免责声明和页码混入正文；切块向量化后语义完全错乱。切换为 MinerU 版面检测 + 表格转 HTML + 跨页表头补齐后，表格类问题召回率提升超 35%。"
      },
      knowledgePoints: {
        summary: "PDF 处理的本质是“逆向排版工程”——先把二维视觉坐标还原成一维逻辑结构树，再复用结构化分块与多模态索引。",
        keyPoints: [
          "去噪优先级极高：重复页眉、页脚、页码、水印如果不提前剥离，不仅割裂跨页自然段，还会让 BM25/向量召回大量命中无关页眉模板词。",
          "跨页断裂修复：PDF 中一个段落或一张表格经常跨两页分布，解析层必须检测跨页续接（如上页末无句号结束、下页首非标题或同列数表格）进行合并后再分块。",
          "表格双表征策略：直接对大 HTML 表格做 Embedding 语义稀释严重，工程上常为表格生成自然语言描述/关键字段摘要用于检索，命中后把原始结构化表格送入 LLM 推理。",
          "端到端视觉检索新范式：对于图表密集、版式极复杂的 PDF（如财报/PPT/手册），可引入 ColPali / ColQwen 等基于 VLM + Late Interaction 的多模态检索，绕过脆弱的 OCR 级联误差。"
        ],
        followUps: [
          "PDF 表格里包含大量数值计算问题，纯文本 RAG 回答容易算错怎么办：把复杂表格抽成结构化 CSV/SQLite 表存储，Agent 检索定位到表后，调用 Code Interpreter / SQL 工具精确计算，而非让 LLM 肉眼心算。",
          "MinerU/PaddleOCR 这类重型解析管线吞吐低、耗时高怎么工程化：离线入库采用异步消息队列 + GPU 解析 Worker 池按页并发拆解，对纯文本电子 PDF 走轻量规则快路径，仅对含表格/扫描/多栏的复杂页走深度学习版面模型。"
        ],
        pitfalls: [
          "只说“PDF 要用 OCR 转文字”，忽略电子 PDF 同样存在多栏错序、跨页断行、合并单元格表格崩塌和页眉页脚污染等核心痛点。",
          "丢失页码和章节路径元数据，导致后续做溯源引用时只能给文档名，无法定位到具体页码。"
        ],
        codeOrDiagram: [
          "PDF 页面 -> [文本层检测] ─┬─ 扫描页 ──> OCR + 版面检测 (Layout/Table/Formula)",
          "                          └─ 电子页 ──> 坐标解析 + 多栏阅读顺序重建",
          "                                               |",
          "           去页眉页脚/水印 + 跨页段落&表格合并 + 图表VLM描述",
          "                                               |",
          "           结构化中间层 (Markdown + HTML Table + LaTeX + page/bbox元数据)",
          "                                               |",
          "           标题树/父子分块 -> 文本/摘要向量化 + 表格/原图双索引入库"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-04",
      topicId: "rag-eval",
      subtopic: "Embedding、向量库选型与 HNSW",
      question: "Embedding 模型和向量数据库应该如何选型？请深入讲清楚 HNSW 索引原理以及召回率与延迟的权衡参数。",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7"],
      answer: {
        directAnswer: "Embedding 选型要基于私有集实测 Recall@K，综合语种、窗口长度、维度与延迟，必要时做微调或 MRL 降维；向量库重点看数据规模、混合检索与标量过滤性能及运维成本。HNSW 将跳表多层思想引入近邻图，上层大跨度导航、底层精搜，靠 M、efConstruction、efSearch 权衡内存、召回与延迟。",
        steps: [
          "Embedding 模型选型维度：1) 业务数据集实测（C-MTEB/MTEB 仅作初筛，必须拿自身 Query-Doc 测 Recall@10/MRR）；2) 输入长度与多语言能力（如 BGE-M3 同时支持 8192 长度与 Dense+Sparse+ColBERT）；3) 吞吐、维度与 MRL（Matryoshka 可无损截断降维省内存）；4) 垂直领域（医疗/代码/法务）可用业务点击或困难负样本做对比学习微调。",
          "向量数据库选型考量：百万级以下、已用 Postgres 且需强事务与复杂 SQL 过滤可首选 pgvector（HNSW）；中小团队需要开箱即用混合检索与高过滤性能可选 Qdrant；千万至十亿级、存算分离高并发场景选 Milvus；若已有重度 Elasticsearch 集群可直接启用 ES 稠密向量 + BM25 原生融合，降低额外组件运维负担。",
          "HNSW（Hierarchical Navigable Small World）原理：构建多层近邻图，第 0 层包含全部节点，越高层节点按指数衰减概率稀疏采样。查询时从最高层入口点贪心向目标逼近，每层到达局部最优后下沉一层作为新入口，最终在第 0 层维护一个大小为 `efSearch` 的动态候选优先队列做广度探索并返回 Top-K。",
          "三大核心参数与量化权衡：`M` 控制每节点最大连边数（越大图连通性越好、Recall 越高，但内存占用与建图时间线性上升，常用 16~32）；`efConstruction` 控制建图时的候选队列大小（越大图质量越高、只拖慢建索引不影响查询内存，常用 100~200）；`efSearch` 控制查询时动态探索队列大小（在线可调，越大 Recall 越高、查询延迟越高，需 >= K）。内存紧张时可叠加 SQ8/PQ/BQ 量化或 DiskANN 磁盘图索引。"
        ],
        example: "调参权衡实例：1000 万条 1024 维 FP32 向量仅原始向量就占约 40GB 内存，叠加 HNSW(M=16) 图邻接表约需 55~65GB 内存。通过 MRL 降维到 512 维 + SQ8 标量量化，内存压到 ~10GB；在线按业务 SLA 把 `efSearch` 从 64 调至 128，Recall@10 从 93% 升至 98.2%，P99 延迟从 8ms 增至 15ms，在 20ms 预算内达成最优平衡。"
      },
      knowledgePoints: {
        summary: "HNSW 以“跳表式多层导航 + 底层动态优先队列”换取毫秒级高召回，内存占用高是其最大代价，需靠 M/ef 参数与量化精细平衡。",
        keyPoints: [
          "标量过滤陷阱（Pre-filter vs Post-filter）：在 HNSW 上带多租户/权限过滤时，后过滤（先搜 Top-K 再过滤）会导致结果数严重不足甚至为空；现代向量库采用单阶段 Filtered HNSW（图遍历时跳过不满足位图条件的节点），但过滤选择率极低（如 <1%）时仍可能断图，需退化为倒排直扫或按租户分片。",
          "HNSW 写入与删除痛点：HNSW 是内存密集型图结构，物理删除节点会破坏图连通性，通常采用软删除（Tombstone 标记）+ 后台定期压缩重建（Compaction）。",
          "IVF-PQ vs HNSW vs DiskANN：IVF-PQ 内存极省但需聚类训练且召回偏低；HNSW 延迟最低、召回最高但吃内存；DiskANN/Vamana 结合 SSD 与内存压缩向量，适合十亿级低成本场景。",
          "Bi-Encoder 对称 vs 非对称：短 Query 搜长 Doc 属于非对称检索，必须核对模型是否要求在 Query 端加指令前缀（如 BGE 系列的 instruction prompt），漏加会导致召回暴跌。"
        ],
        followUps: [
          "向量库高并发下内存爆了怎么办：1) 启用 MRL 截断低维或 SQ8/BQ 量化，配合精排阶段用磁盘原始向量重算（Oversampling + Rescore）；2) 按时间/业务冷热分层，冷数据迁至 DiskANN 或对象存储按需加载；3) 适当调小 `M` 并清理已删除分片。",
          "为什么 HNSW 建图时选邻居不是简单连最近的 M 个点（启发式剪枝）：简单连最近 M 个点容易在聚类内部形成孤岛、缺乏跨簇长边；HNSW 启发式算法优先保留“离目标更近且离已选邻居相对更远”的多样化方向边，确保小世界图的全局连通性。"
        ],
        pitfalls: [
          "把 `efConstruction` 和 `efSearch` 混为一谈：前者只影响离线建图耗时和图质量，后者是每次在线查询动态控制 Recall 与延迟的旋钮。",
          "选向量库只背名字不谈业务约束（数据量、QPS、标量过滤选择率、多租户隔离与已有基建运维成本）。"
        ],
        codeOrDiagram: [
          "Layer 2 (稀疏高速路):  [Entry] --------------------> [B]",
          "                                                      |",
          "Layer 1 (中层导航):    [A] ------> [C] -------------> [B] ----> [D]",
          "                                                                |",
          "Layer 0 (全量精搜):    [1]-[A]-[2]-[C]-[3]-[4]-[5]-[B]-[6]-[D]-[Target] (维护大小 efSearch 优先队列)",
          "",
          "参数影响:  M ↑ => 召回↑ 内存↑ 建图慢 | efConstruction ↑ => 召回↑ 建图慢 | efSearch ↑ => 召回↑ 查询延迟↑"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-05",
      topicId: "rag-eval",
      subtopic: "向量召回缺陷与相似度度量",
      question: "向量召回有哪些固有缺陷？距离/相似度度量（余弦相似度、欧氏距离 L2、内积 IP）分数范围各是多少，分别适合什么场景？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-17", "xhs-22"],
      answer: {
        directAnswer: "向量召回的固有缺陷是对精确型号/报错码、否定词、数值区间不敏感，且存在语义平均化与高维 Hubness 误召。度量对比：余弦相似度范围 [-1, 1]，忽略模长、是文本默认首选；欧氏距离 L2 范围 [0, +∞) 越小越近，关注绝对空间位置；内积 IP 范围 (-∞, +∞)，单位归一化后等价于余弦且计算最快。",
        steps: [
          "向量召回的五大固有缺陷：1) 字面精确匹配弱（搜 `ERR_50421`、型号 `RTX-4090D`、人名/API 名时常被语义相近词淹没）；2) 逻辑与否定词不敏感（“支持退款”和“不支持退款”在向量空间极近）；3) 数值/时间范围无能为力（“2025 年后大于 500 元”无法靠相似度表达）；4) 信息压缩瓶颈（长 Chunk 或多意图 Query 压缩到单向量发生语义平均化）；5) 高维空间距离集中与 Hubness（少数通用空泛文本成为“万金油枢纽”，频繁误召）。",
          "余弦相似度（Cosine Similarity）：计算两向量夹角余弦 `cos(u, v) = (u·v) / (||u|| ||v||)`，理论范围 `[-1, 1]`（1 最相似）。优点是屏蔽文本长度或向量模长差异、纯看语义方向；注意很多向量库返回的是 Cosine Distance = `1 - cos`（范围 `[0, 2]`，越小越近）或归一化分数 `(cos + 1)/2`（范围 `[0, 1]`），面试必须说清接口口径！",
          "欧氏距离（L2 Distance）：计算 `||u - v||_2`，范围 `[0, +∞)`（0 表示完全重合，越小越相似）。同时受方向和模长影响，适合向量模长有真实物理意义的空间坐标、图像特征或聚类场景（如 K-Means）。",
          "内积（Inner Product / Dot Product）：计算 `u·v = ||u|| ||v|| cosθ`，范围 `(-∞, +∞)`（越大越相似）。当向量严格 L2 归一化（`||u|| = ||v|| = 1`）时，内积在数值上完全等于余弦相似度，且免去了查询时的除法开方开销（MIPS 性能最优）；在推荐系统双塔模型中，常刻意不归一化让物品模长编码热门度或质量分。"
        ],
        example: "数学等价关系（高频追问）：若 u 和 v 均已单位归一化（||u|| = ||v|| = 1），则 L2 平方与余弦/内积严格单调等价：`||u - v||² = ||u||² + ||v||² - 2(u·v) = 2 - 2·cos(u, v)`。因此单位向量下按 L2 升序、按 IP 降序、按 Cosine 降序得到的 Top-K 排序完全一致，工程上通常离线做 L2 归一化后在线用 IP 加速。"
      },
      knowledgePoints: {
        summary: "文本语义检索选 Cosine（或归一化后用 IP 提速），但必须靠 BM25 补字面精确匹配、靠标量过滤补数值时间条件、靠 Rerank 补细粒度逻辑。",
        keyPoints: [
          "切勿把接口返回值死记成“一定是 0 到 1”：不同向量库实现不同——FAISS `IndexFlatIP` 归一化后在 `[-1, 1]`，ES cosine 常用 `(1 + cos) / 2` 映射到 `[0, 1]` 保证非负评分，Milvus `COSINE` 返回 `[-1, 1]` 而 `L2` 返回 `[0, +∞)` 平方距离。",
          "绝对阈值不可跨模型复用：不同 Embedding 模型存在各向异性（Anisotropy），有的模型无关文本余弦都在 0.65 以上（如早期的未白化模型），直接硬写 `score > 0.7` 会全量误召，必须基于离线分布校准阈值。",
          "针对向量召回缺陷的组合解法：精确词靠 BM25/SPLADE 稀疏检索；数值与权限靠 Metadata Filter；长文本信息稀释靠父子分块或 ColBERT 多向量 Late Interaction；否定词与逻辑关系靠 Cross-Encoder Rerank 精排纠偏。",
          "高维空间距离集中效应：维度极高时任意两点 L2 距离比值趋近 1，区分度下降，因此选型时并非维度越高越好。"
        ],
        followUps: [
          "为什么很多 Embedding 模型文档推荐“先 L2 Normalize 再用 Inner Product”：归一化把余弦相似度计算简化为纯向量点积，既消除了模长干扰，又能充分利用硬件 SIMD/AVX-512/TensorCore 的乘加指令最大化吞吐。",
          "怎么解决“不支持 A 功能”被误召回给“支持 A 功能”的问题：一阶段召回很难彻底避免（都强相关于 A 功能），核心靠二阶段 Cross-Encoder 精排与生成阶段显式对比上下文原文，而不是指望单向量区分否定逻辑。"
        ],
        pitfalls: [
          "腾讯凉经高频挂点：只背出“用余弦相似度”，被追问“接口返回分数范围是多少、为什么不用 L2 或内积、归一化后三者什么关系”时答不上来。",
          "忽视向量库返回的是“相似度（越大越好）”还是“距离（越小越好）”，在写过滤阈值或融合代码时把排序方向搞反。"
        ],
        codeOrDiagram: [
          "度量方式         | 公式                     | 值域       | 方向  | 典型适用场景",
          "-----------------+--------------------------+------------+-------+------------------------------------",
          "余弦相似度 Cos   | (u·v) / (||u||·||v||)    | [-1, 1]    | 越大↑ | 文本语义检索(忽略长度/模长差异)",
          "余弦距离         | 1 - cos(u, v)            | [0, 2]     | 越小↓ | 向量库距离接口(如 Qdrant/PG <=>",
          "欧氏距离 L2      | sqrt(sum((u_i - v_i)^2)) | [0, +∞)    | 越小↓ | 空间坐标、绝对幅值敏感、K-Means聚类",
          "内积 IP          | sum(u_i * v_i)           | (-∞, +∞)   | 越大↑ | 归一化后替代Cos提速; 推荐双塔含热度",
          "",
          "单位向量恒等式(||u||=||v||=1):  L2^2 = 2 - 2*IP = 2*(1 - Cos)  => 三者排序严格等价"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-06",
      topicId: "rag-eval",
      subtopic: "混合检索与加权 RRF 融合排序",
      question: "BM25 关键词检索和向量检索如何做融合排序？请写出加权 RRF 的精确公式，解释 k 的含义以及权重如何通过离线评测确定。",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-12", "xhs-22"],
      answer: {
        directAnswer: "BM25 无界偏态而向量有界，直接加权极易受离群值破坏，所以主流先用加权 RRF 按排名融合再进精排。公式为 Score(d) = Σ w_i / (k + rank_i(d))（rank 从 1 计，未命中计 0），k（默认 60）平滑头部尖峰，权重 w_i 靠按意图分层的离线黄金集网格搜索 Recall@K/NDCG@K 确定。",
        steps: [
          "为什么不用直接分数加权（Score-based Fusion）：BM25 得分范围 `[0, +∞)` 受文档词频和长度影响大，且 Top-1 可能远高于 Top-2；余弦相似度集中在狭窄区间（如 0.6~0.85）。即使做 Min-Max 归一化，也会因单条极端高分文档压缩其他候选分布，导致权重极不稳定。",
          "加权 RRF 精确公式与计算细节：对文档 `d`，`RRF(d) = Σ_{i=1..m} w_i / (k + rank_i(d))`，其中 `i` 遍历各检索通道（BM25、Dense 向量等），`rank_i(d) ∈ {1, 2, ...}` 是文档 `d` 在第 `i` 路的排名；若某路未召回该文档，该项计 0（等价于 `rank = +∞`）。最终按 `RRF(d)` 降序截断 Top-N。",
          "平滑常数 `k` 的物理含义：`k`（原论文经典默认值为 60）控制高排名项的权重衰减斜率。`k` 越小（如 1~10），第 1 名相对于第 5 名优势极其悬殊，单路霸榜文档容易压过双路中等命中文档；`k` 越大（如 60~100），排名梯度越平缓，更偏爱在多路检索中同时靠前出现的“共识文档”。",
          "权重 `w_i` 的科学确定流程：1) 构造按 Query 类型分层的离线评测集（精确编号/术语类 vs 语义意译类 vs 混合类）；2) 固定 `k=60`，在验证集上对 `w_bm25 : w_dense`（如 0.1~0.9 步长 0.1）做网格搜索，以精排前入口的 `Recall@50` 与融合后的 `MRR / NDCG@10` 为目标函数选最优静态权重；3) 进阶做法是引入 Query 路由动态赋权——检测到报错码/专有名词/引号精确词时动态抬高 `w_bm25`，纯自然语言口语提问时抬高 `w_dense`。",
          "融合后的精排协同：RRF 只看各路排名、丢弃了语义细节，仅作为多路候选归一化的“低成本聚合器”；融合取 Top-50 后仍应接 Cross-Encoder Rerank 输出最终 Top-5。"
        ],
        example: "具体算例：设 k=60，w_bm25=0.4，w_dense=0.6。文档 A 在 BM25 排第 1、向量排第 10，得分 = 0.4/(60+1) + 0.6/(60+10) = 0.00656 + 0.00857 = 0.01513；文档 B 仅在向量排第 1、BM25 未召回，得分 = 0 + 0.6/(60+1) = 0.00984。双路共识的文档 A 反超单路第一的文档 B，直观体现了 RRF 的多路交叉验证优势。"
      },
      knowledgePoints: {
        summary: "加权 RRF `Σ w_i / (k + rank_i)` 用排名倒数消除异构打分尺度差异，`k` 调平头部尖峰，权重 `w_i` 必须靠分层离线评测网格寻优而非拍脑袋定死。",
        keyPoints: [
          "阿里淘天真实凉经挂点：面试官会直接让你手写加权 RRF 公式，并追问“没召回的文档 rank 怎么算”“k=60 改成 k=1 会怎样”“权重 0.3/0.7 是怎么拍出来的”。",
          "BM25 核心原理速记：`BM25(q, d) = Σ IDF(t) · [tf·(k1+1)] / [tf + k1·(1 - b + b·|d|/avgdl)]`，通过 `k1`（词频饱和，默认 1.2~1.5）防止高频词刷分，`b`（长度归一化，默认 0.75）惩罚超长水文。",
          "线性融合（Convex Combination）何时可用：若将 BM25 做 Z-score 或 atan 压缩，且在固定领域用学习排序（Learning-to-Rank）标定过分布参数，CC 在部分基准上可略优于无参 RRF，但鲁棒性与冷启动泛化远不如 RRF。",
          "多路去重粒度：若按父子块或重叠块建库，RRF 聚合主键必须统一为 `chunk_id`（或合并到同一 `parent_doc_id` 取最高排名），否则重复片段会虚增得分。"
        ],
        followUps: [
          "如果已经有 Cross-Encoder Rerank 了，为什么前面还需要 RRF：Cross-Encoder 一次只能精排几十条（延迟约束），RRF 负责把 BM25 Top-100 和向量 Top-100（甚至 3~4 路召回）低延迟合并截断成高质量的 Top-50 送给精排，防止某一路独霸精排输入槽位。",
          "中文场景下 BM25 分词有什么坑：默认按字切分丢词义，IK/Jieba 默认词典缺失业务专有名词（如内部服务名、商品 SKU、缩写）会导致漏召，必须维护业务热更新自定义词典，并配合 N-gram 或英文驼峰/下划线拆分。"
        ],
        pitfalls: [
          "把公式背错成 `1 / (k * rank)` 或漏写平滑常数 `k`，导致 rank=1 权重是 rank=2 的两倍，失去抗噪平滑特性。",
          "回答权重确定只说“经验值 0.5/0.5”或“调了几个样例感觉不错”，没有离线分层指标（Recall@K / NDCG@K）和消融依据。"
        ],
        codeOrDiagram: [
          "加权 RRF 精确公式:",
          "                  m        w_i",
          "  RRF(d) =  sum  -----------------   (rank_i(d) >= 1; 未命中该路则该项为 0)",
          "                 i=1  k + rank_i(d)",
          "",
          "def weighted_rrf(ranked_lists, weights, k=60):",
          "    scores = defaultdict(float)",
          "    for docs, w in zip(ranked_lists, weights):",
          "        for rank, doc_id in enumerate(docs, start=1):",
          "            scores[doc_id] += w / (k + rank)",
          "    return sorted(scores.items(), key=lambda x: x[1], reverse=True)"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-07",
      topicId: "rag-eval",
      subtopic: "RAG 溯源引用与全链路幻觉治理",
      question: "RAG 系统中如何实现可验证的溯源引用（Citation），并从全链路角度系统性治理检索与生成幻觉？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-24"],
      answer: {
        directAnswer: "可信溯源不能只靠 Prompt 让模型随口标 `[1]`，而要靠“索引期元数据绑定 + 生成期结构化句级归因 + 后置蕴含校验”闭环，防止虚假引用。幻觉治理则分四层：检索侧控质量与低分拒答、上下文侧去噪与冲突消解、生成侧强闭合约束与先摘录后总结、输出侧做 NLI/原子事实核验与在线 Faithfulness 监控。",
        steps: [
          "可验证溯源引用设计：入库时给每个 Chunk 绑定唯一 `chunk_id`、文档链接、章节路径、页码及原文偏移；组装 Prompt 时用 `<doc id=\"1\">...</doc>` 显式编号；要求模型按句或按论点输出 `[1][2]` 引用标号，前端渲染成可点击高亮跳转卡片；高敏场景强制模型先输出“支撑原句摘录（Quote）”再给结论，并通过精确子串匹配核验原句确实存在于对应 Chunk 中。",
          "防线一·检索侧控源与拒答（防无米之炊）：若 Rerank 最高分低于离线校准阈值，说明知识库无答案，直接触发拒答或走 CRAG（Corrective RAG）改写 Query 二次检索/联网补充，严禁把低相关脏片段硬塞给模型诱导胡编。",
          "防线二·上下文去噪与冲突治理（防脏上下文误导）：在上下文进入 LLM 前做句子级相关度过滤，剔除无关段落；当召回多篇存在时间或版本冲突的文档时，在 Chunk 头部显式标注 `updated_at` 与权威等级，并在 Prompt 中明确“优先采信最新生效版本，无法确定时向用户说明差异”。",
          "防线三·生成侧强约束与解码控制：System Prompt 明确闭合世界假设（只依据给定材料作答，禁止动用未证实的参数记忆，材料未提及必须明确拒答）；事实型问答调低 `temperature`（0~0.2）；对数值、法条、代码片段要求原样引用不得改写。",
          "防线四·后置核验与评测闭环（防虚假引用）：对高风险回复做异步或同步后置校验——将回答拆解为原子声明（Atomic Claims），用轻量 NLI 模型或评判模型校验每条声明是否被其标注的 `[i]` 片段逻辑蕴含（Entailment），计算 Faithfulness（忠实度）与 Citation Precision（引用准确率），不通过则触发重写或降级拒答。"
        ],
        example: "虚假引用避坑示例：模型回答“公司年假为 15 天[2]”，但 Chunk [2] 实际写的是“病假规定”，15 天是模型靠预训练记忆脑补的。引入“声明-引用 NLI 校验”后，检测出 Claim 与 Chunk [2] 为 Neutral/Contradiction，拦截并触发重写，线上无中生有类幻觉率从 7.4% 降至 1.2%。"
      },
      knowledgePoints: {
        summary: "RAG 幻觉分为“检索错导致的错答”与“检索对但模型自由发挥导致的背离”，必须用拒答阈值、闭合约束与后置 NLI/引用校验组成四层防线。",
        keyPoints: [
          "两类核心幻觉区分：1) 上下文忠实度幻觉（Faithfulness Error，违背或捏造给定资料）；2) 事实正确性幻觉（Factuality Error，资料本身过时/冲突或检错了文档）。",
          "引用质量双指标：Citation Recall（回答中需要支撑的声明有多少给出了有效引用）与 Citation Precision（给出的引用中，有多少确实支撑了对应声明，防止乱标编号）。",
          "Quote-then-Answer 模式：先让模型提取原文字段再生成答案，虽增加少量输出 Token，但能用确定性字符串匹配低成本验证原文真实性，大幅降低数值与专有名词篡改。",
          "拒答率与召回率平衡：拒答阈值设太高会导致大量可答问题误拒（False Refusal），设太低会放行幻觉；需在包含 20% 不可答问题的测试集上画 Precision-Recall / ROC 曲线选折中点。"
        ],
        followUps: [
          "同步后置校验会增加首字延迟（TTFT），生产环境怎么兼顾体验和准确：高敏场景（金融/医疗/合规）采用流式输出 + 末尾异步校验徽章/自动撤回修订，或对轻量 NLI（如 DeBERTa-NLI，单句 <15ms）做句子级并发边生成边验；一般场景线下抽检监控 Faithfulness 驱动模型与检索迭代。",
          "为什么有时候召回了正确文档，模型还是按自己旧记忆乱答（Parametric vs Context Conflict）：预训练强先验压过了上下文，可通过 Prompt 强调“假设当前材料为最新权威事实”、减少无关噪声块数量、把最关键块放在上下文末尾（贴近问题）以及微调指令遵循能力缓解。"
        ],
        pitfalls: [
          "只回答“在 Prompt 里写不要胡说八道、调低 temperature”，缺乏检索拒答阈值、冲突文档消解和后置引用校验等工程手段。",
          "以为让模型输出 `[1][2]` 就等于解决了溯源，忽略了大模型经常“正确编造答案 + 随机贴一个存在的编号”的虚假引用现象。"
        ],
        codeOrDiagram: [
          "                  ┌── Rerank Max Score < 阈值? ──Yes──> 拒答 / CRAG 重检索",
          "                  │",
          "Top-K Chunks ─────┴──> 冲突版本标注 + 噪声过滤",
          "                            │",
          "                            v",
          "             [闭合约束 Prompt + <doc id=i> 注入 + Quote-then-Answer]",
          "                            │",
          "                            v",
          "             回答拆解为原子声明 (Claims) + 标注引用 [i]",
          "                            │",
          "                            v",
          "             NLI / 校验器判断 Entailment(doc[i] => claim)",
          "                 ├── 全部通过 -> 展示回答 + 原文高亮锚点",
          "                 └── 存在幻觉 -> 剔除未证实句 / 触发重写 / 降级拒答"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-08",
      topicId: "rag-eval",
      subtopic: "超大跨微服务代码库检索与日志定位",
      question: "面对十万行代码、目录嵌套七八层且横跨四五个微服务仓库的线上系统，Agent 如何结合代码库精准分析和定位日志中的异常？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-10"],
      answer: {
        directAnswer: "核心思路是“日志先收敛锚点 + 跨仓拓扑定边界 + 代码结构化分层检索 + 变更归因”，绝对不能把十万行代码直接切片塞向量库硬搜。先用 TraceId 和异常堆栈把范围从全库缩到具体服务与入口函数，再通过跨仓接口契约与调用图串联上游下游，最后借助 AST 符号索引、RepoMap 和 Ripgrep 渐进式按需读代码，并结合近期 Git 变更锁定根因。",
        steps: [
          "日志侧收敛与异常锚点提取：先按 `TraceId / SpanId` 拉取完整分布式调用链，区分“首爆根因节点”与“上游级联超时/包装异常”；对海量重复日志做模板聚簇（Drain 类算法），提取精确异常类名、堆栈文件名、方法名、行号、入参摘要及时间窗前后上下文。",
          "多仓库/微服务跨仓关系建模：离线扫描各仓库的接口定义与通信边界——包括 Protobuf/gRPC IDL、OpenAPI/Swagger、Feign/HTTP 路由注解、MQ Producer/Consumer Topic 以及共享 DB 表读写关系，结合线上 APM/OpenTelemetry Span 实际调用拓扑，构建统一的跨仓 Service & RPC 依赖图。",
          "十万行深嵌套代码库的分层索引与高效定位：代码是强结构图谱，不依赖纯文本向量切片。离线用 Tree-sitter 解析 AST 建立符号索引（类、函数签名、路径、导出符号）和函数级 Call Graph，生成浓缩的 RepoMap（目录骨架 + 关键符号 PageRank 排序）；在线 Agent 采用“定位工具链”渐进下钻：先按堆栈类名/日志模板串用 Ripgrep/倒排精确命中文件 -> 用 AST 查调用者/被调者（Go-to-Definition / Find-References）跨文件追踪 -> 只读取目标函数体及关键类型定义，避免一次性灌爆上下文。",
          "动态数据与版本变更联动定位：线上异常八成由近期发布或配置变更诱发。定位到可疑函数后，Agent 自动调用 `git blame` / `git log -S` 检索近 7 天关联 Commit Diff 与配置中心/数据库 DDL 变更记录，把代码静态逻辑、日志运行时参数和最近变更三方交叉印证，输出带精确文件行号与证据链的根因报告。"
        ],
        example: "跨仓实战排障流：订单服务报 `NullPointerException at OrderService.java:184`。Agent 先查 TraceId 发现上游由网关调用订单、订单 RPC 调库存服务 `InventoryRpc.deduct()` 返回了空对象但错误码为 0；通过 Proto/Feign 依赖图跳入库存仓，用 AST 查到 `deduct()` 某异常分支 swallow 了异常返回 null；再查 `git log` 命中 2 小时前重构提交，3 分钟内完成跨双仓根因闭环。"
      },
      knowledgePoints: {
        summary: "代码库检索的核心是“确定性结构检索（堆栈/符号/AST/调用图/Trace）”优先于“模糊语义向量检索”，用图谱与工具按需渐进展开。",
        keyPoints: [
          "为什么纯向量检索在大代码库极易失效：十万行代码里大量相似命名（`handleRequest`、`OrderDTO`）和 7~8 层目录嵌套，纯语义 Embedding 找不到精确调用关系，且把代码按行数硬切会破坏作用域与控制流。",
          "静态分析 + 动态 Trace 双图互补：静态 IDL/AST 能看清代码分支但容易漏掉动态路由/反射/灰度配置；动态 OpenTelemetry Trace 知道真实运行时经过哪些服务，二者对齐才能准确跨仓定位。",
          "代码版本一致性（关键细节）：线上跑的二进制往往对应某个 Release Tag 或 Commit SHA，Agent 检索代码库时必须 checkout/索引对应线上部署版本，否则堆栈行号全部错位。",
          "上下文防爆炸策略：采用工具按需读文件（行号范围读取 + 符号大纲预览），严禁把整目录或几千行大文件直接塞进 Prompt。"
        ],
        followUps: [
          "如果报错日志是框架层异常（如连接池耗尽、OOM、SQL 死锁），没有明确业务代码行号怎么定位：结合异常发生时间窗的指标与慢查询/线程 Dump/GC 日志，检索业务仓中访问该数据源/连接池的所有入口（AST 引用搜索 + 事务注解扫描），重点排查长事务、未释放连接或近期新增大查询 Commit。",
          "跨仓符号索引如何做到增量更新而不每次全量重解析：监听 Git Push/Merge Webhook，仅对变更文件做 Tree-sitter 增量 AST 解析并更新受影响边（文件级依赖图），秒级同步各仓库索引。"
        ],
        pitfalls: [
          "只回答“把五个仓库的代码全部切块存向量数据库，用报错日志做相似度搜索”，在十万行深目录场景下召回率极低且完全无法追踪跨仓 RPC 调用链。",
          "忽略日志里“级联报错”现象——盯着最后抛错的网关/上游服务猛查，没用 TraceId 找到最底层的首爆根因服务。"
        ],
        codeOrDiagram: [
          "线上异常日志 ──> [TraceId/Span 聚合] ──> 锁定首爆服务 + 堆栈(File:Line) + 错误模板",
          "                                               │",
          "          ┌── 跨仓定位 (Proto/Feign/MQ Topic + APM 拓扑构建跨仓 Service Graph)",
          "          ▼",
          "  [目标仓库 @ 线上Commit版本] -> 符号表(AST) + Ripgrep精确搜索 -> 命中目标函数",
          "          │",
          "          ├── 向上/向下追踪 Call Graph (Find-References / Go-to-Definition)",
          "          └── 联动 git blame / 发布记录 / 配置变更 ──> 输出证据链与修复建议"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-09",
      topicId: "rag-eval",
      subtopic: "Agent Benchmark 全景与 SWE-bench 指标",
      question: "主流 Agent Benchmark 有哪些（通用与专项）？请详细拆解 SWE-bench 的核心指标与主要变体。",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-8"],
      answer: {
        directAnswer: "主流 Agent Benchmark 分四象限：通用工具推理看 GAIA，多轮规则遵循与稳定性看 τ-bench（引入 Pass^k），桌面/网页操作看 OSWorld 与 WebArena，软件工程看 SWE-bench。SWE-bench 在 Docker 沙箱跑真实单测，主指标 Resolved Rate 要求 FAIL_TO_PASS 全过且 PASS_TO_PASS 零回归，常用 Verified 500 题清洗子集。",
        steps: [
          "通用与多工具综合 Benchmark：GAIA（分 Level 1~3 考察现实世界多步推理、网页搜索、多模态文件读写与工具组合，人类约 92%，答案简短客观易精确匹配）；ToolBench / BFCL（Berkeley Function Calling Leaderboard，专注单/多/并行/嵌套函数调用的语法与语义准确率及误触发拒答）。",
          "交互一致性与策略遵循 Benchmark：τ-bench（tau-bench，模拟航空/零售等客服业务，Agent 需在多轮动态用户对话中严格遵守业务 Policy 并调用数据库 API；核心指标除任务成功率外，特别引入 `Pass^k`——连续 k 次独立运行全部成功的概率，专门揭露 Agent 的随机不稳定性）。",
          "真实 GUI / 浏览器操作 Benchmark：OSWorld（真实 Ubuntu/Windows 桌面跨软件复杂任务，如 LibreOffice/VSCode/Chrome 联动，基于最终系统状态脚本验证）；WebArena / VisualWebArena（自托管电商、论坛、GitLab、地图等真实网页环境，用功能状态与 URL/DOM 断言评测端到端执行力）。",
          "SWE-bench 核心机制与详细指标：每道题由真实开源仓库的 `base_commit` + Issue 描述 + 隐藏测试补丁组成。Agent 输出 Git Patch 后在隔离 Docker 容器中执行测试：核心指标 `Resolved Rate`（% Resolved）要求 `FAIL_TO_PASS`（复现 Bug 的新增测试）全部通过且 `PASS_TO_PASS`（原有回归测试）全部不挂；辅助观测 `Apply Rate`（补丁能否无冲突 `git apply`）、`Pass@k`（k 次采样至少成功一次）及平均 Token/步数/成本。",
          "SWE-bench 主要变体演进：Full（2294 题，耗时长且含部分欠描述或过严测试）；Lite（300 题高频子集，方便快速迭代）；Verified（500 题，由资深工程师逐题清洗剔除歧义描述和脆弱测试，成为当前行业最具公信力的标准）；Multilingual / Multimodal（拓展至 Java/Go/TS/Rust 与前端视觉 Bug）；SWE-bench Live / Pro（持续引入最新 Issue 防止模型预训练数据污染）。"
        ],
        example: "面试官追问避坑示范：不要只说“SWE-bench 看通过率”。精确表述为：“SWE-bench Verified 共 500 题，主指标是 Resolved Rate，单题只有同时满足 patch 成功应用、所有 `FAIL_TO_PASS` 用例由红变绿、且所有 `PASS_TO_PASS` 回归用例保持全绿才算 Resolved；如果要看成本效益，还会同步报单题平均 Token 消耗、平均轮次与 Pass@1 vs Pass@5 的提升空间。”"
      },
      knowledgePoints: {
        summary: "选 Benchmark 要按能力象限匹配（通用 GAIA、策略稳定性 τ-bench Pass^k、GUI OSWorld/WebArena、编码 SWE-bench Verified），并能准确说出每套基准的判定机制与防污染局限。",
        keyPoints: [
          "Pass@k vs Pass^k 的本质区别：`Pass@k` 衡量能力上限（k 次尝试中至少成功 1 次的概率，常用于代码生成/竞赛）；τ-bench 提出的 `Pass^k` 衡量生产可靠性（k 次尝试全部成功的概率，只要单次 80%，`Pass^8` 就会跌到 `0.8^8 ≈ 16.8%`）。",
          "SWE-bench Verified 诞生的直接原因：原始 SWE-bench 中有相当比例题目存在 Issue 信息不足（需要读隐藏测试才能猜出接口名）或测试过度绑定实现细节，导致真实能力天花板被低估，Verified 通过人工审查修复了测试效度。",
          "公开 Benchmark 的三大通病：1) 数据污染（老仓库 Issue 被吞进预训练语料）；2) 刷榜过拟合特定 Harness 脚手架；3) 与企业私有业务分布脱节（如内部微服务、私有权限与非标准工具）。",
          "评测时必须固定 Harness 与模型变量：同一模型在不同 Agent Scaffold（如 SWE-agent vs OpenHands vs Agentless）上的 SWE-bench Verified 分数可差 10~20 个百分点，汇报分数必须注明脚手架与采样配置。"
        ],
        followUps: [
          "如果让你防止 Agent 在 SWE-bench 上“偷看 git log 或改测试文件作弊”，沙箱怎么做隔离：1) 构造镜像时清除 `base_commit` 之后的所有 Git 历史与 Reflog；2) 评测用的测试补丁在 Agent 运行阶段完全不存在于容器内，等 Agent 提交 Patch 后再由外部 Harness 在干净环境中打入测试补丁并运行；3) 禁用容器公网访问防止直接搜 GitHub PR。",
          "GAIA 和 SWE-bench 的评判方式有什么区别：GAIA 主要是精确匹配（Exact Match）短文本/数字答案，侧重跨工具信息检索与推理；SWE-bench 是基于 Docker 环境执行真实测试套件的功能验证（Execution-based Verification），属于确定性代码状态判定。"
        ],
        pitfalls: [
          "字节凉经真实挂因：只听说过 SWE-bench，讲不清 `FAIL_TO_PASS` / `PASS_TO_PASS` / `Resolved Rate` / `Verified` 子集，也答不出 GAIA、τ-bench、OSWorld 等通用 Agent 评测基准。",
          "混淆不同 Benchmark 的定位，把考察单步函数调用的 BFCL 当成端到端长程 Agent 基准。"
        ],
        codeOrDiagram: [
          "Benchmark      | 考察象限            | 判定机制                      | 核心指标",
          "---------------+---------------------+-------------------------------+--------------------------",
          "SWE-bench Ver. | 真实仓库代码修复    | Docker 跑单测(F2P+P2P)        | Resolved Rate, Apply Rate",
          "GAIA           | 通用多步推理+工具   | 简短标准答案精确匹配          | Accuracy (L1 / L2 / L3)",
          "tau-bench      | 多轮策略遵循+API    | 模拟用户交互后校验 DB 终态    | Pass@1, Pass^k (稳定性)",
          "OSWorld        | 真实桌面 OS 操作    | 脚本检查文件/应用系统终态     | Task Success Rate",
          "WebArena       | 真实网页端到端执行  | URL/DOM/后端状态断言          | Success Rate",
          "BFCL           | Function Calling    | AST 语法+参数执行校验+拒答    | Overall Acc / Irrelevance"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-10",
      topicId: "rag-eval",
      subtopic: "评测数据集构造与防作弊设计",
      question: "如何从 0 到 1 构建高质量、抗过拟合的 Agent / RAG 评测数据集？原始文档从哪来，单一意图与复合意图如何分层？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-11", "xhs-12", "xhs-19"],
      answer: {
        directAnswer: "构建评测集绝不能“全靠自己拍脑袋编造”，否则极易陷入自证陷阱。正确做法是建立三层来源金字塔：优先采线上脱敏真实 Query 与 Badcase，其次从真实业务知识库抽样做受控合成，最后辅以专家编写的高难对抗样本；样本按“单一意图、复合多跳意图、异常拒答边界”分层配比，并物理隔离调优开发集（Dev）与盲测验证集（Holdout）防止过拟合。",
        steps: [
          "原始文档与数据来源三层结构：1) 线上真实流量脱敏（最高优先级：包含真实口语错别字、模糊表述和长尾高频痛点，以及历史线上 Badcase 回归集）；2) 真实业务知识库/代码库抽样（文档来源必须来自真实生产文档库，按文档类型、长度、更新频率分层抽取，而非人工造几段干净玩具文本）；3) 受控合成数据（冷启动阶段用强模型基于真实文档反推 QA，但必须经过“问题真实性过滤 + 人工抽检”，防止问法过于机械像“阅读理解抄原句”）。",
          "意图与难度四维分层设计：1) 单一意图（约 40%，单文档事实查找/单工具调用，守住基础盘）；2) 复合意图（约 30%，多跳跨文档推理、多条件聚合对比、串行/并行多工具编排）；3) 上下文与时序交互（约 15%，多轮指代、条件中途修正、过期信息覆盖）；4) 边界与对抗样本（约 15%，知识库无答案的拒答样本、权限越界、提示词注入、工具报错降级）。",
          "标注契约与质量把关：每条样本不仅标“参考答案”，还要标“必中证据片段 ID（Golden Context）”“预期工具调用链/最终状态断言”及“评分 Rubric”；核心盲测集至少双人独立标注或人机协同抽检，计算一致性指标（如 Cohen's Kappa >= 0.8）。",
          "防过拟合与生命周期治理：严格拆分为 Dev 集（日常调 Prompt/检索参数可见）和 Blind Holdout 集（仅发版门禁运行、严禁针对单题硬编码补丁）；建立线上 Badcase 自动回流机制，每周滚动扩充盲测集并标记版本号，保证评测分布始终贴合最新业务。"
        ],
        example: "避坑对比（阿里淘天凉经痛点）：错误做法是自己写 50 条干净单句问题测自己的 RAG，准确率轻松 95% 但一上线就崩；正确做法是从业务真实 Wiki/工单库按文档类型抽 200 篇，结合近 30 天脱敏用户日志聚簇选 120 条真实问法 + 50 条跨文档复合意图 + 30 条无答案拒答样本，双人校对 Golden Chunk，拆出 100 条盲测集作为发版门禁。"
      },
      knowledgePoints: {
        summary: "好的评测集是业务真实分布的缩影，必须“真文档 + 真实日志回流 + 复合/拒答分层 + Dev/Holdout 隔离”，绝不能用同源玩具数据自娱自乐。",
        keyPoints: [
          "合成数据的两大陷阱：1) 词汇泄露（模型照着 Chunk 原文出题，导致 BM25/向量召回虚高，与真实用户口语表述严重脱节）；2) 同模偏见（用同一模型出题、作答并打分，会系统性高估自身表现）。解决方式是引入 Persona 风格改写、隐藏原句词表约束与跨模型/人工校验。",
          "复合意图拆解重要性：真实线上复杂任务往往包含“查 A + 查 B + 按规则对比 + 调工具写回”，只测单一意图完全测不出规划器（Planner）的拆解与状态传递缺陷。",
          "回归集（Regression Set）机制：每一次线上事故或用户严重吐槽都必须沉淀为一条永久回归用例，发版 CI 要求历史回归集通过率 100%，防止“修好新 Bug 搞崩老功能”。",
          "数据集规模参考：冷启动最小可用黄金集建议 100~300 条（保证各子维度有统计意义），成熟核心业务建议 500~2000 条并区分快测烟雾集（50 条，PR 必跑）与全量盲测集（夜间/发版跑）。"
        ],
        followUps: [
          "冷启动阶段完全没有线上用户日志，怎么构造不那么假的测试集：找一线客服/业务专家/研发收集真实高频 FAQ 和工单记录；用真实知识库文档先按多角色 Persona（小白用户/专业工程师/挑刺用户）生成口语化、含省略与歧义的问题，再让业务方筛选修正 100 条种子集，上线灰度后第一时间替换为真实脱敏流量。",
          "怎么判断你构建的评测集本身质量好不好：看三个指标——1) 区分度（强弱方案在上面能否拉开合理差距，不能全员 98% 或全员 10%）；2) 与线上真实指标相关性（离线涨分时线上采纳率/解决率是否同步上涨）；3) 标注者一致性与覆盖度。"
        ],
        pitfalls: [
          "淘天一面典型挂因：被追问“测试集哪来的、原始文档从哪拿的、是单意图还是复合意图”时，坦白“全是自己编了二三十条”，直接暴露缺乏工程评测严谨性。",
          "没有划分 Dev 与 Blind Holdout，反复对着同一批几十条题调 Prompt 和超参，把测试集背下来却毫无线上泛化能力。"
        ],
        codeOrDiagram: [
          "评测集构成配比 (示例 300 题):",
          "  ├── 40% 单一意图 (基础事实检索 / 单步工具) ── 守底线",
          "  ├── 30% 复合意图 (多跳检索 / 跨文档对比 / 多工具编排) ── 测推理上限",
          "  ├── 15% 多轮上下文 (指代消解 / 状态更新 / 纠偏) ── 测记忆与对话",
          "  └── 15% 拒答与对抗 (无答案 / 越权 / 工具超时 / 注入) ── 测安全与幻觉",
          "",
          "物理隔离: [Dev 调优集 60%] (允许看 Badcase 迭代)  ≠  [Blind Holdout 40%] (发版门禁盲测)"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-11",
      topicId: "rag-eval",
      subtopic: "Agent / Harness 指标体系与端到端判定",
      question: "Agent 评测与 Harness 系统的核心指标体系怎么设计？如何向面试官讲清楚“为什么决定看这些指标”以及端到端成功率怎么判定？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-5", "xhs-11", "xhs-12"],
      answer: {
        directAnswer: "设计指标不能堆砌名词，必须按“北极星结果 -> 过程归因漏斗 -> 成本与稳定性护栏”三层推导，每个指标都要对应一个可落地的优化动作。端到端成功率判定坚持“确定性 Verifier 优先、结构化 Rubric 次之、人工校准兜底”：能校验最终状态（单测、数据库状态、API 副作用）的绝不靠大模型主观打分，开放式回答则用细粒度 Checklist 拆项判定。",
        steps: [
          "为什么决定看这些指标（三层设计判断）：1) 结果北极星（回答“有没有替用户把事办成”，如端到端任务成功率 E2E Success Rate、有效解决率）；2) 过程归因指标（回答“失败卡在哪个模块”，如检索 Recall@K、意图路由准确率、工具参数合规率/执行成功率、死循环/最大步数触达率，没有这层就无法定位是模型弱、检索差还是工具烂）；3) 成本与体验护栏（回答“能不能规模化上线”，如 TTFT、端到端 P95 延迟、单任务平均 Token 与调用轮数、Harness 沙箱超时/OOM/环境崩溃率）。",
          "Harness 系统专属观测指标：除业务正确率外，Harness 必须把“环境基础设施故障”与“Agent 能力失败”彻底解耦——监控容器冷启/池化耗时、工具调用超时率、沙箱异常退出率（Infrastructure Error Rate）、可复现性方差（同题多次运行一致性）以及单次任务资源水位（CPU/内存/Token 熔断触发率）。",
          "端到端成功率的四级判定标准：L1 确定性状态验证（最高置信：运行单元测试、核对 DB/文件系统终态、校验 API 写入参数与返回值）；L2 规则与结构断言（正则/JSON Schema/必含关键实体/引用存在性校验）；L3 Rubric-based LLM-as-a-Judge（把“好回答”拆成 3~5 条二元可核验打分点，如“是否点出根因”“是否给出无害方案”“是否无幻觉”，并用人工标注集校准 Judge 准确率 >= 85%）；L4 人工专家盲评（用于高风险上线前抽检与校准自动评审器）。",
          "指标看板展示设计：面向管理层看北极星趋势与成本曲线；面向算法/研发看分维度雷达图（按任务类别拆解）、失败归因饼图（检索错/规划错/工具错/环境错）和一键下钻到完整 Trajectory（思考+工具入参出参）的 Badcase 调试视图。"
        ],
        example: "阿里二面深挖应对示范：面试官问“为什么不看单纯的工具调用准确率，而要同时看平均轮次和循环率？”答：“因为工具调用准确率只反映单步语法对不对；线上常见 Agent 每次调参都合法，但一直在重复搜索或来回试错 15 轮耗光 Token 才放弃。同步监控平均轮次、重复动作率与预算触达率，才能直接发现规划器陷入局部死循环并触发反思/早停优化。”"
      },
      knowledgePoints: {
        summary: "好指标的核心不是“全”，而是“可归因、可行动、把基建故障和模型失败分开”，且端到端判定优先用确定性环境终态验证。",
        keyPoints: [
          "阿里二面核心考点：一面问“你看了哪些指标”，二面问“为什么选这几个指标而不是别的”。回答必须把每个指标和对应的业务决策/故障归因挂钩（Actionable Metrics vs Vanity Metrics）。",
          "基建错误与算法错误隔离（Harness 关键设计）：若评测中 8% 的失败是因为沙箱网络抖动、第三方 API 限流或 Docker OOM，必须归为 `Infra Failure` 并自动重试或单独统计，绝不能混入模型失败率误导算法迭代。",
          "LLM-as-a-Judge 常见偏置及对策：位置偏置（偏爱放前面的选项 -> 双向交换位置求平均）、长度偏置（偏爱啰嗦长文 -> 改用原子 Checklist 二元得分）、自夸偏置（用同家族模型打分 -> 跨家族强模型评审 + 人工黄金集校准）。",
          "指标联动防止“按葫芦起瓢”：例如单纯优化“响应速度”可能导致模型跳过思考导致成功率暴跌；单纯优化“召回率”可能导致上下文变长拖垮成本与信噪比，必须用北极星 + 护栏联合约束。"
        ],
        followUps: [
          "如果一个任务有 5 个子步骤，前 4 步都对、第 5 步出错，端到端成功率算 0 还是 0.8：在端到端任务成功率（E2E Success Rate）上必须严格记 0（用户没拿到结果就是失败），但同时记录“步骤完成度（Milestone/Partial Credit）”作为过程辅助指标，帮助判断迭代是否在变好（否则稀疏 0/1 信号在早期看不出趋势）。",
          "怎么验证你写的 LLM-as-a-Judge 靠不靠谱：抽 100~200 条覆盖成功与失败的样本由人工双盲打分作为 Ground Truth，计算 Judge 与人工的一致率、Precision/Recall 和 Cohen's Kappa，只有 Kappa >= 0.8 且误放行率可控时才接入自动评测流水线。"
        ],
        pitfalls: [
          "背出一堆 DAU、PV、BLEU、ROUGE 等与 Agent 执行无关的传统指标，说不出过程归因指标和 Harness 基础设施稳定性指标。",
          "端到端判定直接写一句“请 GPT-4 打 1~5 分，4 分以上算成功”，没有任何拆项 Rubric、确定性校验或人工一致性校准。"
        ],
        codeOrDiagram: [
          "                  [北极星层] E2E Success Rate (确定性终态 / Rubric 校准)",
          "                      │",
          "        ┌─────────────┼──────────────┬─────────────────┐",
          "        ▼             ▼              ▼                 ▼",
          "  [检索归因]      [规划/执行归因]   [Harness 基建]   [成本/体验护栏]",
          "  Recall@K        工具参数合规率    Infra Error Rate  TTFT / P95延迟",
          "  Faithfulness    死循环/重试率     沙箱冷启/超时率   单任务Token/步数",
          "                  里程碑完成度      多次运行方差      单任务美元成本"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-12",
      topicId: "rag-eval",
      subtopic: "记忆评测 LongMemo 与 Token 级 F1",
      question: "长对话记忆评测基准（如 LongMemo / LoCoMo / LongMemEval）到底评的是什么能力？Token 级 F1 精确怎么算？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-12"],
      answer: {
        directAnswer: "LongMemo / LoCoMo / LongMemEval 核心考五维记忆能力：单跳提取、跨会话多跳推理、时序因果、旧事实覆写与未知拒答。Token 级 F1 先归一化分词，再用词袋多重集求交集频次 num_same = Σ min(c_p, c_g)，算 P = num_same/|Pred|、R = num_same/|Gold|，最终得 F1 = 2PR/(P+R)。",
        steps: [
          "长对话记忆基准核心评估的五大能力：1) 信息提取（Single-Hop / Fact Recall，从数十个历史会话中精准捞出单一事实）；2) 跨会话多跳推理（Multi-Hop，把会话 A 的实体关系与会话 B 的事件拼起来推导答案）；3) 时序推理（Temporal Reasoning，理解事件先后顺序、相对时间换算及持续时长）；4) 知识更新（Knowledge Update / Conflict Resolution，用户后来改了偏好或计划，必须以最新事实覆盖旧记忆）；5) 拒答能力（Abstention，面对从未提过的事实能诚实说不知道，不编造）。",
          "Token 级 F1 精确计算步骤（SQuAD / LoCoMo 标准口径）：1) 文本归一化（英文转小写、去除标点、去除英文冠词 `a/an/the`、合并多余空白；中文通常按字或统一分词器切分）；2) 构造预测词袋 `Counter(pred_tokens)` 与参考词袋 `Counter(gold_tokens)`；3) 计算多重集交集总频次 `num_same = Σ_t min(pred_cnt[t], gold_cnt[t])`（注意不是 `set` 交集，重复词按较小频次计）；4) 边界处理：若两者皆空则 F1=1，若任一为空或 `num_same == 0` 则 F1=0；5) 计算 `Precision = num_same / len(pred_tokens)`、`Recall = num_same / len(gold_tokens)`、`F1 = 2 * P * R / (P + R)`。",
          "Token F1 的局限与工程双轨汇报：Token F1 计算极快、可复现，但对生成式长对话有两个天然缺陷——一是“啰嗦惩罚”（模型答对了事实但多解释了两句，分母 `len(pred)` 暴涨拉低 Precision）；二是“同义改写误杀”（如答 `NYC` vs 标答 `New York City`，或 `3月5日` vs `March 5th`）。因此工业评测通常同时报 `Token F1`（对齐论文基线）与 `LLM-as-a-Judge 语义准确率`（反映真实体验）。"
        ],
        example: "手算 Token F1 演示：标准答案 Gold = \"Alice lives in Seattle\" -> 归一化分词 `['alice', 'lives', 'in', 'seattle']`（长度 4）；模型预测 Pred = \"Alice currently lives in Seattle, Washington\" -> 分词 `['alice', 'currently', 'lives', 'in', 'seattle', 'washington']`（长度 6）。交集 `num_same = 4`（alice, lives, in, seattle）。Precision = 4/6 = 0.667，Recall = 4/4 = 1.0，F1 = 2*(0.667*1.0)/(0.667+1.0) = 0.800。由此也直观看出多答冗余词会直接拉低 F1。"
      },
      knowledgePoints: {
        summary: "长对话记忆基准评的是“单跳提取、跨会话多跳、时序推理、知识更新、诚实拒答”五维能力；Token F1 用词袋多重集交集算 P/R 调和平均，但必须注意同义词与长度惩罚局限。",
        keyPoints: [
          "阿里淘天真实凉经挂点：简历写了在 LongMemo/LoCoMo 500 题上评测记忆系统并给出 F1 分数，被面试官追问“这个基准到底考哪几个维度”“F1 具体怎么算（是分类 F1 还是 Token 级 F1，重复词怎么处理）”时卡壳。",
          "分类 F1 vs 抽取/QA Token 级 F1 的区别：二分类 F1 基于样本级的 TP/FP/FN 计算；QA 基准的 Token F1 对每道题独立算词袋重叠 F1，最后对所有题目取算术平均（Macro Average over questions）。",
          "不同子类别得分不能只看总平均：例如某记忆方案在 Single-Hop 很高，但在 Knowledge Update（旧事实覆盖）和 Temporal（时序）上极低，必须分维度拆解汇报才能看清短板。",
          "Prompt 格式对 F1 影响极大：在跑 LoCoMo 等 F1 基准时，明确约束模型“只用极简短语回答，不加多余寒暄”往往能让 F1 凭空暴涨 10+ 分，这也是比较基线时必须核对 Prompt 口径的原因。"
        ],
        followUps: [
          "如果模型回答“我不知道”，而标准答案也是“无法从对话中得知（拒答类题）”，Token F1 会怎么算：直接用字面 F1 会因为措辞不同误判为 0；因此在 Abstention 拒答子类上，必须用专门的二分类拒答识别（或 LLM Judge 判断是否表达了拒答意图）来算准确率和召回率。",
          "在多会话评测中，如何防止系统靠把全量几十万 Token 硬塞进长上下文“暴力作弊”：除正确率外必须同步汇报平均检索输入 Token 数、单次响应延迟和单题 API 成本，体现记忆压缩与精准召回的性价比优势。"
        ],
        pitfalls: [
          "被问 Token F1 时直接套用二分类 `TP / (TP + FP)` 的概念却说不清在自然语言答案里谁是 TP、谁是 FP、重复词怎么计数。",
          "用 Python `set(pred) & set(gold)` 而不是 `Counter` 多重集交集来写 Token F1，忽略重复 Token 频次计算错误。"
        ],
        codeOrDiagram: [
          "from collections import Counter",
          "def token_f1(pred: str, gold: str) -> float:",
          "    p_toks, g_toks = normalize(pred).split(), normalize(gold).split()",
          "    if not p_toks and not g_toks: return 1.0",
          "    if not p_toks or not g_toks:  return 0.0",
          "    common = Counter(p_toks) & Counter(g_toks)   # 多重集交集: min(c_p, c_g)",
          "    num_same = sum(common.values())",
          "    if num_same == 0: return 0.0",
          "    precision = num_same / len(p_toks)",
          "    recall    = num_same / len(g_toks)",
          "    return 2 * precision * recall / (precision + recall)"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-13",
      topicId: "rag-eval",
      subtopic: "记忆机制 vs BM25 优势与关键信息丢失率",
      question: "相比纯 BM25 检索，Agent 记忆机制的本质优势体现在哪里？如何设计一个评测维度来量化衡量记忆是否丢掉了关键信息？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-12"],
      answer: {
        directAnswer: "BM25 是无状态静态词检索，而记忆机制的本质优势是动态状态演化：支持旧事实冲突覆写、消除指代并锚定绝对时间、跨会话归纳结构化画像与实体多跳关联。衡量关键信息丢失可设计“加权原子事实丢失率”：抽分层关键事实清单，用 NLI 逐条核验压缩后记忆库的遗漏率与篡改率。",
        steps: [
          "记忆机制相比纯 BM25 的四大本质优势：1) 状态更新与冲突消解（用户第 1 周说住北京、第 5 周说搬去上海，BM25 会把两条旧新原话一起召回造成模型精分，而记忆系统会执行 UPDATE/INVALIDATE 保留最新有效态与历史版本链）；2) 语义与指代归一化（把“下周二和老王讨论那个预算表”固化为绝对日期、完整人名与项目名，脱离原上下文依然可检）；3) 跨会话抽象归纳（BM25 只能搜原话里出现过的词，记忆层能从多次隐式交互提炼“用户偏好简洁代码、忌口海鲜”等高层 Profile）；4) 实体关系多跳检索（结合 Episodic + Semantic/Graph 记忆支持跨对话链路追踪，而非单一关键词共现）。",
          "设计“关键信息丢失率”评测维度——第一步：构建原子关键事实清单（Atomic Facts）。对原始长对话用人工或强模型抽取所有独立原子事实 `F = {f_1, ..., f_n}`，并按业务影响分为三档权重：P0 硬约束/决策/数值/状态变更（权 3）、P1 长期偏好/实体关系（权 2）、P2 一般背景事件（权 1），明确剔除无意义寒暄。",
          "第二步：记忆库回查与三态 NLI 判定。运行待测记忆系统的写入/摘要/压缩流水线得到持久化记忆快照 `M`；对清单中每条有效事实 `f_i`（排除已被后续对话显式推翻的失效旧事实），用高精度 NLI/Judge 检索并比对 `M`，给出三类标签：`Retained`（完整保留）、`Lost`（遗漏丢失）、`Corrupted`（数值/实体/主语被篡改扭曲）。",
          "第三步：指标公式与权衡监控。定义加权关键信息丢失率 `LossRate = Σ_{i ∈ Lost ∪ Corrupted} w_i / Σ w_i`，并单独拆出 `CorruptionRate`（篡改比丢失更危险，因为会主动诱导幻觉）与 `CompressionRatio`（记忆 Token / 原对话 Token），在“压缩省 Token”与“零 P0 事实丢失”之间画帕累托前沿曲线。"
        ],
        example: "实战对比场景：50 轮对话中用户共给出 12 条 P0 约束（如预算上限 2 万、交付截止 6 月 1 日、禁用某开源协议）。某纯滚动摘要记忆压缩比达到 15x，但测出 P0 关键信息丢失率高达 25%（丢掉了开源协议限制与预算更新）；改用“结构化槽位/事件抽取 + 增量 Upsert 记忆”后，在保持 10x 压缩比的同时将 P0 丢失率压到 2% 以内，篡改率降为 0。"
      },
      knowledgePoints: {
        summary: "BM25 是无状态的静态历史档案柜，记忆系统是带时间轴、版本覆写与结构归纳的动态世界模型；测信息丢失必须用“分层加权原子事实 + NLI 留存/篡改双指标”。",
        keyPoints: [
          "区分“主动遗忘”与“关键丢失”：好记忆不是把每句废话全背下来（那等价于无压缩），而是主动忘掉寒暄和已过期旧状态，同时保证 P0 约束、关键数值和最新决策零丢失。",
          "失效事实不能算丢失：如果第 3 轮说“预算 1 万”、第 20 轮改为“预算调到 3 万”，第 3 轮的旧数值被覆写或标记为 `superseded` 是正确的记忆更新，评测清单构建时必须做好最新有效态标注。",
          "BM25 并非一无是处：当用户精确引用历史某段报错栈、专有编号或原文措辞时，BM25 依然极强；最佳工程实践是“结构化记忆（状态/Profile/图谱）+ 原始对话按需混合回查（Episodic BM25+Vector）”。",
          "逆向问答探测法（Probe QA）：除直接比对记忆库外，也可针对每条原子事实自动生成一道必答题，让仅能读取记忆库 `M` 的轻量模型作答，通过 Probe Recall 间接度量记忆可读性与信息保真度。"
        ],
        followUps: [
          "记忆摘要压缩多轮之后容易出现“传话筒失真（Iterative Drift）”，怎么在架构上防止：不要反复对“摘要的摘要”做递归改写；改为“只增不改的原子事件日志（Append-only Fact Store）+ 周期性基于原子事实重算实体视图/Profile”，并给每条记忆保留原始对话 `turn_id` 指针以便回溯。",
          "如果两个不同轮次的信息发生隐式矛盾（比如用户没明说覆盖，但前后说法冲突），记忆系统怎么处理：通过冲突检测器识别同实体同属性的不同值，记录置信度与时间戳，高风险场景在下次交互时主动向用户澄清确认，而不是静默随机丢弃一条。"
        ],
        pitfalls: [
          "回答“记忆比 BM25 强”时只泛泛说“记忆有语义理解”，没讲出状态更新/旧信息覆写、时间指代归一化和跨会话画像归纳这几个 BM25 天生做不到的本质差异。",
          "设计“关键信息丢失率”时用 ROUGE/余弦相似度比对摘要和原文——这类字面指标对丢失一个关键“不”字或一个小数点完全不敏感，必须用原子事实级 NLI 校验。"
        ],
        codeOrDiagram: [
          "原始长对话 (Turn 1..N)",
          "  ├──> [待测记忆流水线] ──> 压缩/结构化记忆库 M",
          "  └──> [事实抽取器+权重分级] ──> 有效原子事实集 F = {(f_i, w_i)} (排除已覆盖旧事实)",
          "                                        │",
          "                                 逐条 NLI 核验 (M => f_i ?)",
          "                       ┌────────────────┼────────────────┐",
          "                       ▼                ▼                ▼",
          "                   Retained           Lost           Corrupted (高危)",
          "",
          "加权关键信息丢失率 = sum(w_i for i in Lost+Corrupted) / sum(w_i)",
          "同时观测: P0硬约束丢失率 (红线指标) + 篡改率 + Token压缩比"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-14",
      topicId: "rag-eval",
      subtopic: "评测抽样方法论与提升幅度核验",
      question: "Coding Agent / 长对话评测如何科学抽样（单跳/多跳/时序/跨会话）？简历里“指标提升 8.96%”被追问基线和计算口径时如何严谨证明？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-19", "xhs-22"],
      answer: {
        directAnswer: "抽样绝不能随便挑 10 条对话下结论，必须按单跳/多跳/时序/跨会话分层抽样，并加重多跳、时序、跨会话等高区分度类别配比，同时留单跳防退化。面对“提升 8.96%”追问，要讲清绝对百分点 vs 相对涨幅、对齐同条件复现基线与官方基线、补齐多 Seed/配对显著性检验与消融实验。",
        steps: [
          "分层抽样（Stratified Sampling）方法论：面对包含单跳、多跳、对话时序、跨会话的公开数据集，若受成本限制只能抽子集快测，必须先按类别和对话长度分层，按比例或重点加权抽取，并固定随机种子（Seed）确保不同方案在同一子集上配对评测；千万不能人工挑“看起来顺眼”的 10 段对话（选择性偏差）。",
          "四类测试集的选测优先级判断：如果只能重点选类别重测以检验记忆/Coding Agent 的真实架构优势，首选“跨会话（Cross-Session）+ 多跳（Multi-Hop）+ 对话时序（Temporal）”。原因在于单跳事实检索连简单 BM25 或基础上下文都能拿高分、区分度极低；而跨会话关联、多跳因果与时序变更最考验状态管理与架构深度，但仍需保留 15%~20% 单跳样本作为回归护栏，防止新方案复杂化后把简单题做坏。",
          "严谨核验“提升 8.96 个百分点”的四步闭环：1) 明确口径：8.96 个百分点（percentage points, pp，例如从 61.20% 升至 70.16%）不同于相对提升（+14.64%）；2) 基线对齐：明确对比的是“同底模、同 Prompt、同评测脚本、同子集上的自复现基线”，并解释与论文官方基线的差异（例如官方跑全集 500 题、自测受预算限先跑分层 100 题，同时核对自复现基线与官方分数的误差范围）；3) 统计显著性：小样本（如仅 10 条对话）1 题波动就差 10%，毫无统计意义；需扩大样本量（建议 >=100~300 题）并跑多次 Seed 或做配对 McNemar 检验 / Bootstrap 置信区间确认 p < 0.05；4) 消融实验（Ablation Study）：逐一关闭你新增的模块（如 RRF、记忆更新、Rerank），证明 8.96pp 的每一段增益各自来自哪个具体改动。",
          "证明“线上真的提升了”：离线指标只是代理，最终要靠线上 A/B 实验或灰度对照（相同流量分层下看采纳率、解决率、人工转接率与延迟成本），完成离线到线上的双向验证。"
        ],
        example: "腾讯一面凉经精准防坑话术：如果之前只在 10 段对话里测出 +8.96%，千万别硬吹“显著超越官方 SOTA”。诚实且专业地拆解：“这 10 段对话下含约 100+ 问答对，当时做快速迭代验证时按类别分层抽样，并以同模型同工具配置的原生基线做配对对比（绝对分从 62.10% 升至 71.06%，+8.96pp）；但我也意识到 10 段对话的会话级多样性不足，如果要正式发版验证，我会扩充至全量分层集，重点增加跨会话与时序类样本，并补齐 3-Seed 均值与配对显著性检验。”"
      },
      knowledgePoints: {
        summary: "小样本随机波动大，抽样要分层重配高区分度类别（多跳/时序/跨会话）；汇报提升数字必须说清“绝对 pp vs 相对%、同口径复现基线、显著性检验与消融拆解”。",
        keyPoints: [
          "腾讯凉经核心挂点：简历写了一个精确到小数点后两位的提升数字（如 8.96%），却答不出分母样本量多大、基线是自己跑的还是抄论文的、子集是怎么抽出来的，面试官会立刻质疑数据造假或缺乏科研/工程严谨性。",
          "样本量与置信区间直觉：按二项分布标准误 `SE = sqrt(p(1-p)/n)`，当 `p=0.7` 时，`n=20` 的 95% 置信区间宽达 ±20%（+8.96% 完全在噪声里）；`n=100` 时约 ±9%；`n=400` 时才收敛到 ±4.5%。配对检验（同一批题对比 A 和 B）能比独立样本检验显著缩小方差。",
          "McNemar 配对检验适用场景：比较两个模型在完全同一批样本上的 0/1 对错结果时，只看分歧格子（A 错 B 对的题数 `b` vs A 对 B 错的题数 `c`），比直接看总体均值更科学地判断改进是否真实。",
          "跨口径比较大忌：严禁拿自己用新强模型跑出的结果，直接去减一年前论文用旧模型跑的官方基线，把底模红利算成自己的架构功劳。"
        ],
        followUps: [
          "如果新方案比旧方案总体提升 5%，但有 3% 原来答对的题现在答错了（Regression），你怎么分析：做 Win/Loss 矩阵拆解（A对B错 vs A错B对），把 3% 退化样本单独拉出来归因——如果是因为引入新检索过滤误杀了简单单跳题，说明阈值或路由过激，应通过路由分流或融合保留原通路来消除退化。",
          "大样本全量跑一次要花几百美元太贵，工程上怎么平衡评测成本和统计可信度：采用两级门禁——日常调优跑 100~150 条分层代表集（固定 Seed + 低成本快路径），候选版本合并前和发版前跑全量 Blind Holdout 集确认统计显著性。"
        ],
        pitfalls: [
          "把“仅挑 10 条案例测出来的漂亮数字”包装成全局结论，被面试官一问样本量和置信度立刻露馅。",
          "混淆百分点（pp）和相对提升百分比，例如 50% 升到 55%，含糊说成“提升了 10%”却不标明是相对值还是绝对值。"
        ],
        codeOrDiagram: [
          "配对 McNemar 矩阵 (同一批 N 道题对比 Baseline vs New):",
          "                    New 对      New 错",
          "  Baseline 对   |    a (保持) |   c (退化 Regression)  |",
          "  Baseline 错   |    b (净增) |   d (均错)             |",
          "",
          "净提升 (pp) = (b - c) / N * 100%",
          "统计显著性重点看 b 与 c 的偏离度 (chi2 = (|b - c| - 1)^2 / (b + c))，而非盲信小样本均值差。"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-15",
      topicId: "rag-eval",
      subtopic: "Skill 评测与 Replay 60% 上线决策",
      question: "Skill 评测的核心关注点有哪些？如果一个 Skill 在离线 Replay 测试得分只有 60%，你会考虑上线试用吗？决策依据是什么？",
      difficulty: "high",
      tracks: ["agent", "qa"],
      postIds: ["xhs-12"],
      answer: {
        directAnswer: "Skill 评测核心看触发精准度、SOP 遵循、工具合规、多 Skill 抗污染隔离与 Token 开销。Replay 60% 绝不能一刀切决定上不上，要先拆解 40% 失败是否含高危不可逆错误、相比无 Skill 基线有无净增益、是否具备人工确认或降级兜底，满足安全前提再走 Shadow 或白名单灰度试用。",
        steps: [
          "Skill 评测的五大核心关注点：1) 路由与触发（Trigger Precision & Recall：描述写太泛会劫持其他任务，写太窄会漏触发）；2) 流程与规范遵循（是否严格按 Skill 定义的前置检查、步骤顺序和输出格式执行）；3) 边界与工具健壮性（入参校验、参数缺省时主动追问而非瞎编、工具报错后的优雅降级）；4) 组合干扰测试（挂入 10~30 个其他 Skill 同时存在时，系统是否出现上下文膨胀与误选冲突）；5) 效率指标（Skill 加载额外消耗的 Prompt Token 与多出的交互轮次）。",
          "Replay 得分 60% 是否上线的四维决策框架——1) 拆解 40% 失败的错误性质：如果是“格式轻微不规范、漏了非核心润色、但主干正确且能明确报错”，风险低；如果包含“写错数据、发错外部消息、越权操作、静默编造结果”，哪怕总分 90% 也坚决不能上。",
          "2) 评估业务风险可逆性与兜底机制：属于只读查询/草稿建议（Copilot 模式，需人点确认才生效）且有明显降级路径，60% 可能已具备内部试用价值；属于自动执行写操作/资金交易/不可逆变更（Autopilot 模式），必须拦死。",
          "3) 对比无 Skill 基线与 ROI：若不用该 Skill 时原模型基线只有 15%~20%，60% 已是巨大跃升，值得在可控范围内灰度收集真实轨迹快速迭代；若原基线就有 55% 且新 Skill 延迟翻倍，则收益不抵成本，不应上线。",
          "4) 灰度上线与止损方案（若决定试用）：先走 Shadow Mode（影子流量暗跑对比不暴露给用户）或内部种子用户白名单 + 显式“Beta 试用”标识；配置硬护栏（写操作二次确认、异常率熔断自动回退）和全量失败轨迹回流，设定明确转正门槛（如两周内迭代至 85%+，否则下线）。"
        ],
        example: "场景化决策对比：场景 A 是“研发周报自动草拟 Skill”，Replay 60%（失败多为风格不够精炼，用户可手改，无副作用），原手工写耗时 30 分钟 -> 可内部白名单灰度试用，收集人工修改 Diff 反哺迭代；场景 B 是“电商自动退款审批 Skill”，Replay 60%（存在误放行资损风险）-> 坚决不上线，必须拆分高置信简单单先走自动化，复杂单全部转人工或先跑 Shadow 模式验证。"
      },
      knowledgePoints: {
        summary: "Skill 评测既测单 Skill 执行力更测多 Skill 触发隔离；Replay 60% 能否上线不看裸分看“错误严重度 × 可逆性 × 基线增益 × 灰度止损”。",
        keyPoints: [
          "多 Skill 退化效应（Skill Interference）：单测某个 Skill 时 90 分，放到包含 20 个 Skill 的总控 Agent 里可能掉到 60 分，主因是各 Skill 的 Trigger Description 语义重叠或 Prompt 指令互相冲突，评测必须包含“多 Skill 混跑负样本集”。",
          "Replay 评测的局限性：离线 Replay 通常基于历史静态轨迹回放，难以完全模拟真实多轮交互中用户的追问澄清和环境动态变化，有时离线 60% 其实是“历史数据里缺少必要入参导致 Skill 正确反问、却被旧 Replay 判定失败”，因此上线决策前必须先做 40% 失败样本人工抽检归因。",
          "分级发布策略（Progressive Rollout）：Shadow 暗跑 -> 内部 Dogfooding -> 1% 白名单带人工确认 -> 放量；每一级都绑定自动化回滚熔断指标。",
          "触发精确率往往比召回率更影响口碑：Skill 没触发只是退回普通对话，用户无感；但 Skill 误触发强行把闲聊拖进复杂表单流程，用户挫败感极强。"
        ],
        followUps: [
          "针对离线 Replay 得分 60% 的情况，拿到 40% 失败样本后你怎么在 3 天内快速把分数拉到 80%+：先按失败根因聚类（帕累托二八法则），优先修高频共性问题——通常是触发描述边界不清、缺少 2~3 个关键边界 Few-shot、或者工具返回字段过大/报错提示不友好导致模型理解偏差，最后才考虑拆分子 Skill 降低单 Skill 复杂度。",
          "如何设计 Skill 的触发评测集：构建 1:2 或 1:3 的正负样本比——正样本覆盖同义口语表达与隐式需求，负样本重点放“表面关键词相近但意图完全不同”的困难负样本（Hard Negatives），同时测 Trigger Precision、Recall 和 F1。"
        ],
        pitfalls: [
          "面试官问“60% 上不上”，直接僵硬回答“绝对不上，必须 95% 才上”或“可以上试试”，没有区分错误严重级别、只读/写操作风险和 Shadow/白名单灰度策略。",
          "谈 Skill 评测只谈回答对不对，漏掉了最致命的“误触发劫持其他任务”和“多 Skill 共存冲突”。"
        ],
        codeOrDiagram: [
          "Replay 60% 上线决策树:",
          "  40% 失败是否含高危/不可逆错误? ──Yes──> [拦截] 禁止上线，先修护栏与规则",
          "               │ No (仅体验瑕疵/可安全降级)",
          "               ▼",
          "  相对无 Skill 基线是否有显著净增益? ──No──> [拦截] 收益不足，继续离线打磨",
          "               │ Yes",
          "               ▼",
          "  是否具备人工确认 / 影子流量 / 自动熔断? ──Yes──> [受控灰度] Shadow -> 白名单 -> 轨迹回流迭代"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-16",
      topicId: "rag-eval",
      subtopic: "Agent 自进化训练与用户反馈有效性判定",
      question: "Agent 自进化训练闭环在工程上是怎么落地的？线上如何区分并判断 Agent 用户反馈信号的有效性？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-5", "xhs-16"],
      answer: {
        directAnswer: "Agent 自进化分双闭环：快闭环在推理侧把失败反思沉淀为记忆、Skill 或 Few-shot；慢闭环在权重侧走轨迹采集 -> Verifier 过滤 -> 拒绝采样 SFT + RLVR/DPO/GRPO + 盲测门禁。用户反馈不能只看稀疏带噪的点赞点踩，要叠加直接采纳、代码留存、编辑距离、立即重试与人工接管等隐式强信号交叉判定。",
        steps: [
          "步骤一·多步轨迹采集与清洗：全链路落盘 Agent 的完整 Trajectory（System/Prompt 版本、Observation、Thought、Tool Call 入参出参、终态与耗时），经隐私 PII 脱敏、异常基建故障剔除（不把超时崩溃当策略错误）和去重聚簇，形成候选经验池。",
          "步骤二·双层自进化架构（非参数快进化 + 参数慢进化）：1) 非参数快进化（小时/天级）：对高频失败轨迹运行自动归因器（Reflector），提炼避坑经验写入 Episodic/Procedural Memory 或自动更新 Skill 提示词与 Few-shot，经离线回归门禁验证后热发布；2) 参数化模型训练（周/月级）：利用确定性环境 Verifier（单测、编译器、SQL 校验、任务终态断言）筛选高分成功轨迹做拒绝采样微调（RFT/SFT），再基于同题成对优劣轨迹做 DPO，或直接接入可验证奖励强化学习（RLVR / GRPO）优化多步规划与工具纠错策略。",
          "步骤三·防坍塌与防遗忘门禁：自进化最大的风险是“自产自销模型坍塌（Model Collapse）”和过拟合窄场景导致通用能力退化；工程上必须混入一定比例高质量通用指令数据、严控合成轨迹的客观 Verifier 通过门槛，并在上线前强制通过通用基准 + 业务盲测集 + 安全红队三重门禁。",
          "步骤四·用户反馈有效性判定体系（针对显式反馈稀疏且失真问题）：1) 显式反馈去噪（点赞/点踩通常覆盖率 <5% 且易受情绪或误触影响，需结合用户历史反馈一致性、停留阅读时长剔除“秒点”和恶意刷评）；2) 隐式行为强信号挖掘（高置信正向：代码一键采纳/PR 合入、文案直接复制发送、任务自然结束无重问；高置信负向：立刻点重新生成、短时间内换说法追问同一意图、大幅改写输出后提交、主动中断转人工）；3) 综合反馈融合与延迟校验：用“显式反馈 + 隐式采纳/编辑距离（Edit Distance）+ 任务终态回传”交叉验证，仅在多信号一致或高置信场景下才进入自动训练池，其余抽样交人工复核。"
        ],
        example: "Coding Agent 反馈有效性实战：用户对生成的代码补丁既没点赞也没点踩，但 IDE 埋点观测到：补丁被点击 Accept，且在随后 30 分钟保存/提交时行级留存率（Code Survival Rate）达 85% 且 CI 单测全绿 -> 判定为极高置信正向轨迹，自动进入 SFT/RLVR 正样本池；反之若 Accept 后 2 分钟内整段撤销并手动重写 -> 判定为隐式负向样本，连同用户最终提交代码构成高质量偏好对（Chosen vs Rejected）。"
      },
      knowledgePoints: {
        summary: "自进化不是盲目拿模型输出喂自己，必须以“客观 Verifier + 双层快慢闭环 + 防遗忘门禁”为核心；判断用户反馈有效性要靠显式去噪叠加高置信隐式行为交叉印证。",
        keyPoints: [
          "阿里二面 15 分钟拷打深水区：面试官会刨根问底——“奖励信号怎么防 Reward Hacking”“多步轨迹中前 4 步对、第 5 步错，怎么把惩罚精确归因到第 5 步（Credit Assignment）”“训练数据配比和防灾难性遗忘怎么控”。",
          "Outcome Reward (ORM) vs Process Reward (PRM)：仅看最终结果奖励（ORM）在长程多步 Agent 中稀疏且容易把“歪打正着”轨迹当正样本；结合中间步骤 Verifier（如编译通过、检索命中、单步工具返回合法）构造步骤级信号或蒙特卡洛 Rollout 估算价值，能大幅提升 RL 收敛效率。",
          "GRPO（Group Relative Policy Optimization）在 Agent 自进化中的优势：对同一任务并行采样一组（G 条）轨迹，用组内相对奖励均值/标准差归一化计算优势值，省去庞大 Critic 价值网络显存开销，天然适配带沙箱 Verifier 的 Coding/Tool Agent 训练。",
          "隐式反馈指标设计核心——编辑距离与留存：在写作、代码、客服辅助等场景，用户采纳后的“归一化编辑距离（1 - Levenshtein/len）”和“24 小时代码/方案留存率”远比点赞率更客观、覆盖面广 10 倍以上。"
        ],
        followUps: [
          "自进化过程中怎么防止模型学会 Reward Hacking（比如为了拿单测高分去删测试或硬编码返回值）：1) Verifier 测试集物理不可见且防篡改；2) 增加静态规则与安全惩罚项（检测删断言、空实现、死循环拖延）；3) 定期人工抽检高分轨迹并把发现的作弊模式加入负样本惩罚。",
          "显式反馈和隐式行为冲突了怎么办（比如用户点了赞，但实际上立刻把内容全删了自己重写）：优先按“最终结果行为”降权处理，把该条标记为低置信/矛盾样本踢出自动训练集，避免脏标签污染偏好对齐。"
        ],
        pitfalls: [
          "把自进化讲成“收集线上聊天记录直接拿去微调模型”，完全没提 Verifier 筛选、隐私脱敏、防模型坍塌和通用能力防遗忘。",
          "讨论用户反馈有效性时只停留在“看点赞点踩率”，没有意识到线上显式点击率极低、存在严重选择性偏差，也未设计隐式采纳/编辑距离/重试率等行为代理指标。"
        ],
        codeOrDiagram: [
          "线上/沙箱交互 ──> [全链路轨迹落盘 + PII脱敏 + 剔除Infra故障]",
          "                         │",
          "          ┌──────────────┴──────────────────┐",
          "          ▼                                 ▼",
          "  [显式+隐式反馈有效性判定]          [确定性 Verifier / PRM 校验]",
          "  点赞去噪 + 采纳/留存/编辑距离      单测/编译/状态断言/安全规则",
          "          └──────────────┬──────────────────┘",
          "                         ▼ (高置信过滤 + 难度均衡 + 混入通用防遗忘数据)",
          "          ┌──────────────┴──────────────────┐",
          "          ▼ (快闭环: 小时/天级)              ▼ (慢闭环: 周/月级)",
          "  反思规则 -> Memory / Skill / Few-shot   RFT(SFT) -> DPO / RLVR(GRPO)",
          "          └──────────────┬──────────────────┘",
          "                         ▼",
          "              [盲测集 + 通用回归 + 红队门禁] ──> 灰度上线"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-17",
      topicId: "rag-eval",
      subtopic: "MTP 原理、Softmax Mask 区别与 Next-Token 本质",
      question: "MTP（Multi-Token Prediction）的原理和推理影响是什么？它与在 Softmax 上加 Mask 有什么本质区别？大模型本质上是不是一个 Next-Token 预测模型？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-6", "xhs-10"],
      answer: {
        directAnswer: "MTP 在主干上加顺序预测头同时预测未来多 Token，训练期增强规划表征，推理期原生充当无损投机解码草稿头大幅提速。它与 Softmax Mask 本质不同：后者只在单步置负无穷约束可见性或语法词表，不改目标函数与步数。大模型数学上是 Next-Token 预测器，但借极小化预测误差涌现隐式世界模型，再配 RL 与工具成为 Agent。",
        steps: [
          "MTP（Multi-Token Prediction）机制原理：传统 LLM 每个位置仅计算预测 `t+1` 的交叉熵损失；MTP（以 Meta 2024 论文和 DeepSeek-V3 串联式 MTP Module 为代表）在共享 Transformer 主干之上挂接多个顺序预测头，在位置 `t` 同时预测 `t+1, t+2, ..., t+D`。DeepSeek-V3 的关键改进是串联保留因果依赖——第 `k` 个 MTP 模块把上一层隐状态与 `t+k` 的真实 Embedding 拼接再过轻量层，使多步预测既连贯又几乎不增推理主干参数。",
          "MTP 对训练与推理的双重影响：1) 训练期：迫使主干隐状态提前编码未来数步的语义规划，缓解局部短视，数据效率更高且对代码、数学等结构化推理提升显著；2) 推理期：如果只丢弃 MTP 头，单步延迟不变但模型质量已变强；若保留 MTP 头，它就是天然对齐目标模型的轻量 Draft Model，可无缝用于 Speculative Decoding（投机解码）——一次生成多步草稿再由主模型单次前向并行校验，把 Memory-Bound 的解码阶段吞吐大幅拉升（通常 1.5x~2x+），且经拒绝采样保证输出分布与原模型数学上严格等价。",
          "MTP 与在 Softmax 上加 Mask 的本质区别：1) 作用阶段与对象不同：Softmax Mask 作用在单步 Logits 或 Attention 矩阵上，通过将非法位置置 `-∞` 让其 Softmax 概率归零（如 Causal Mask 屏蔽未来 Token 防止信息泄露，或 Constrained Decoding / FSM Mask 在解码时把不符合 JSON Schema/语法的词表概率置 0）；2) 目标函数不同：Softmax Mask 仍然是一步只预测 1 个 Token，不增加多步监督信息，也不能减少解码前向步数（甚至计算词表 Mask 还略增 CPU/GPU 调度开销）；而 MTP 改变了多步联合预测损失与架构头，既提升表征又可驱动投机解码并行出字。",
          "大模型本质上是不是 Next-Token 预测模型（高分辩证回答）：1) 数学与训练基座层面：是的，预训练核心目标就是最大化自回归似然 `Π P(x_t | x_<t)`；2) 认知与工程能力层面：不能简单贬低为“高级文字接龙”。根据压缩即智能视角，要在代码、数学、物理与人类对话上精准预测下一个 Token，模型必须在权重内部压缩出因果规律、语法树与隐式状态机；再经 Post-Training（SFT + RLVR 强化学习长思维链）和外部环境/工具闭环（Agent Loop），它已从静态概率分布演变为可规划、可验证、可试错的决策系统。"
        ],
        example: "DeepSeek-V3 MTP 落地数据参考：DeepSeek-V3 在训练中采用 `depth=1`（额外预测 t+2）的串联 MTP 模块，在推理开启 MTP 投机解码时，第二个 Token 的接受率（Acceptance Rate）可达 85%~90%，在几乎不额外增加显存占用的前提下实现约 1.8x 的解码 TPS 加速，同时保持完全无损输出。"
      },
      knowledgePoints: {
        summary: "MTP 通过多步预测头强化训练规划并在推理端原生支持无损投机解码；Softmax Mask 只是单步概率空间的硬过滤；Next-Token 预测是数学形式，压缩涌现与 RL+工具闭环构成工程智能。",
        keyPoints: [
          "为什么投机解码（含 MTP）能加速推理：LLM Decode 阶段是典型的访存瓶颈（Memory-Bandwidth Bound），读取一次几十 GB 权重只算 1 个 Token 严重浪费算力；主模型一次并行验证 2~4 个草稿 Token 的耗时与算 1 个 Token 几乎相同，从而把算术强度翻倍。",
          "DeepSeek-V3 串联 MTP vs Meta 并联 MTP：早期并联多头各自独立从同一隐状态预测 `t+2, t+3`，忽略了 `t+1` 与 `t+2` 之间的强条件依赖，导致长步预测模糊；DeepSeek-V3 串联设计显式链式传递，显著提高预测精度与投机接受率。",
          "Softmax Mask 的两类常见用法要分清：1) Attention 中的 Causal/Padding Mask（控制可见范围）；2) Output Logits 上的 Vocabulary Mask（用于结构化输出 JSON/正则受限解码，保证 100% 合法语法但可能轻微扭曲语义分布）。",
          "Next-Token 预测的局限性（加分点）：自回归单向不可回退导致“一旦早期犯错容易一路圆谎（Exposure Bias / 雪崩效应）”，这也是为什么需要 Test-Time Compute（思维链反思、多路径搜索）与 Agent 外部工具验证来弥补纯自回归短板。"
        ],
        followUps: [
          "投机解码中如果 MTP 预测错了一个 Token 会怎么样，会降低生成质量吗：不会降低质量。主模型并行前向计算出真实概率分布后，经标准 Speculative Sampling 验收准则，一旦第 `j` 个草稿被拒，直接丢弃 `j` 及之后草稿并从修正残差分布中采样出正确的第 `j` 个 Token，数学上严格保证最终采样分布与纯主模型逐字解码 100% 一致。",
          "在结构化 JSON 输出场景下，对 Softmax 加 Logits Mask 有什么工程开销和坑：需要维护有限状态机（FSM/CFG）并在每步解码动态构造词表掩码，若不缓存预处理索引会拖慢解码；此外强行 Mask 掉模型高概率词可能诱导模型提前闭合 JSON 或输出空字段，需与 Prompt 引导及模型原生 Structured Output 配合。"
        ],
        pitfalls: [
          "小红书一面真实考点：把 MTP 误解成“一次采样输出好几个 Token 直接拼接，不管条件概率”，忽略了需要主模型并行校验（投机解码）才能保证质量无损。",
          "回答“大模型是不是 Next-Token 预测”时走向两个极端——要么死板说“就是个概率接龙没啥智能”，要么脱离数学本质否认自回归目标；高分答案必须兼顾数学形式、信息压缩涌现与后训练/Agent 工具闭环。"
        ],
        codeOrDiagram: [
          "[MTP 串联模块 (DeepSeek-V3 风格)]",
          "  Main Transformer 输出 h_t ──> LM Head ──> 预测 x_{t+1}",
          "         │",
          "         └── concat(RMSNorm(h_t), Emb(x_{t+1})) -> 轻量投影+Block -> LM Head -> 预测 x_{t+2}",
          "",
          "[MTP vs Softmax Mask 对比]",
          "维度         | MTP (Multi-Token Prediction)        | Softmax Mask (Attention / Logits)",
          "-------------+-------------------------------------+-------------------------------------",
          "本质机制     | 改架构头与损失函数，多步联合监督    | 单步置 -inf，过滤非法注意力或词表",
          "推理影响     | 可作 Draft 头驱动无损投机解码提速   | 保证因果性或100%语法合规，不减步数",
          "是否改分布   | 投机校验后严格无损保持目标分布      | Logits Mask 会截断并重归一化分布"
        ].join("\n")
      }
    },
    {
      id: "rag-eval-18",
      topicId: "rag-eval",
      subtopic: "AI 前沿追踪与新技术工程落地方法论",
      question: "平时如何系统跟踪 AI 前沿技术？如果面试官让你深入介绍一项最近研究过的新技术，如何讲出硬核工程视角？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-20"],
      answer: {
        directAnswer: "我平时坚持“一手信源输入 + 源码/PoC 复现 + 业务对照沉淀”闭环，不靠二手营销号：固定追踪主流实验室技术报告、arXiv 核心论文以及头部开源项目源码，并在本地用最小实验验证效果与成本边界。向面试官介绍一项新技术时，按“旧方案痛点 -> 新技术核心机制 -> 量化收益与对比 -> 工程落地代价与适用边界”四段展开，能立刻和泛泛背新闻的候选人拉开差距。",
        steps: [
          "系统化 AI 学习信源体系：1) 一手工程报告与论文（Anthropic/OpenAI/DeepSeek/Qwen 技术报告、arXiv cs.CL 与 cs.SE 高赞论文）；2) 头部开源仓库源码与 PR（vLLM、SGLang、LangGraph、OpenHands、MinerU 等，直接看架构演进和 Issue 踩坑）；3) 动手复现闭环（每学一项核心机制，抽半天写最小可运行脚本或接入自己评测集跑出前后数据，把结论沉淀成结构化笔记）。",
          "高分技术拆解模板（以 Anthropic Contextual Retrieval 为例）——旧痛点：传统 RAG 把长文档切分成 500 Token 小块后，单个 Chunk 丢失了所属文档名、时间周期和章节主体，导致 BM25 与向量检索均高频漏召。",
          "核心机制与成本巧思：在离线建索引阶段，将整篇文档与单个 Chunk 一起喂给轻量模型，为每个 Chunk 生成 50~100 Token 的上下文说明前缀并拼接回原块，再同时建 Contextual Embedding 与 Contextual BM25 索引；工程核心是结合 Prompt Caching 缓存整篇原文前缀，把额外建索引成本压低 90%（百万 Token 仅需约 1 美元级）。",
          "量化效果与工程边界判断：官方多领域测试中，Contextual Embedding + Contextual BM25 结合 Rerank 可将 Top-20 检索失败率降低 67%。但落地也要看清边界：1) 文档超长（超单次缓存窗口）时需改用章节级摘要而非整篇塞入；2) 仅适用于读多写少的静态/半静态知识库，对秒级高频变更流式数据成本过高；3) 不能替代前期 PDF 表格解析清洗。"
        ],
        example: "面试延展备选硬核选题（可按岗位切换）：面 Agent Infra 岗可讲 DeepSeek-V3 MTP + FP8 + DualPipe 或 SGLang RadixAttention Prefix Cache；面 RAG/搜索岗可讲 Contextual Retrieval 或 ColPali 多模态视觉文档检索；面 Agent 算法/应用岗可讲 DeepSeek-R1 GRPO 可验证奖励强化学习或 Anthropic Building Effective Agents 的 Harness 设计哲学。"
      },
      knowledgePoints: {
        summary: "回答“怎么学 AI 和最近看了什么新技术”的关键是展示一手信源习惯、动手验证闭环以及对技术成本边界的冷静工程判断。",
        keyPoints: [
          "字节等大厂一面高频开放题：表面是聊学习习惯，底层考的是技术热情、信息鉴别力、以及你能否把一篇 Paper/Blog 翻译成可落地的系统架构与 Trade-off。",
          "四段式技术表达法：Pain（解决什么老问题）-> Mechanism（怎么解决的，讲到数据结构/公式/缓存细节）-> Evidence（量化收益多少）-> Boundary（什么场景不该用、有什么隐藏成本）。",
          "避免只选“昨天刚发、自己只看了标题”的热点：面试官很可能会顺着你提的新技术连续深挖 3 个细节，务必准备 1~2 个真正读过论文/源码甚至做过实验的杀手锏主题。",
          "结合目标岗位选材：不要在面试 Agent Infra 时大谈某个消费级文生图玩具，优先挑选与检索、评测、推理加速、记忆或沙箱强相关的前沿演进。"
        ],
        followUps: [
          "Contextual Retrieval 生成的上下文前缀如果本身产生幻觉怎么办：离线生成阶段温度置 0 且强约束“仅定位该片段在原文中的章节与实体归属，不扩展推理”，并做长度上限与抽样质检；同时保留原始 Chunk 原文用于最终生成展示，前缀主要服务于召回阶段。",
          "新技术层出不穷，你怎么决定一个新技术要不要引入你们的生产项目：看三道过滤网——1) 是否直击当前评测漏斗里占比最大的 Top-1 瓶颈；2) 接入改造成本与维护复杂度是否可控（能否先做 1 周 PoC 在盲测集上验证显著增益）；3) 延迟、显存/Token 成本和稳定性是否满足线上 SLA。"
        ],
        pitfalls: [
          "回答“平时刷公众号、小红书、B 站看 AI 新闻”，缺乏论文、官方文档、开源源码和动手实验验证的一手链路。",
          "介绍新技术只停留在发布会的宣传口号（如“效果特别强、吊打某模型”），讲不出核心原理、开销代价和落地限制。"
        ],
        codeOrDiagram: [
          "新技术高分拆解框架 (P-M-E-B):",
          "  1. Pain      : 传统方案核心瓶颈是什么? (如 Chunk 孤岛导致主语/时间丢失)",
          "  2. Mechanism : 关键机制与工程技巧?     (如整文+Chunk生成前缀 + Prompt Cache 降本90%)",
          "  3. Evidence  : 离线/线上量化收益?      (如结合 BM25+Rerank 检索失败率降 67%)",
          "  4. Boundary  : 什么场景不适用/有何代价? (如高频写入流成本高、超长文需分章缓存)"
        ].join("\n")
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
