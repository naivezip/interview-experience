(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "agent-arch-01",
      topicId: "agent-arch",
      subtopic: "选型与系统架构",
      question: "Agent 和原生 LLM 的本质区别是什么？什么时候直接调 LLM 或上固定 Workflow，什么时候才真正需要 Agent？",
      difficulty: "basic",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-11", "xhs-13"],
      answer: {
        directAnswer: "原生 LLM 是无状态的单次文本映射函数，Workflow 是人工编排好确定性拓扑的多步流水线，而 Agent 是把 LLM 当作决策大脑，在循环中结合环境反馈、工具调用和记忆自主规划下一步动作的系统。选型核心看路径确定性和容错成本：单步转换用 LLM，步骤固定强合规用 Workflow，只有路径开放且依赖环境动态反馈时才上 Agent。",
        steps: [
          "界定三者本质差异：原生 LLM 是 Input -> Output 无副作用映射；Workflow 是预定义 DAG（节点顺序、分支条件写死），LLM 只做局部语义节点；Agent 则是 Observe -> Plan -> Act -> Reflect 的动态闭环，控制权交给模型。",
          "给出选型决策矩阵：翻译/摘要/分类直接单次调 LLM；审批流、固定报表生成、强审计资金链路用 Workflow 保证确定性与低成本；代码排错、跨系统故障定位、开放式调研这类事前无法穷举分支的场景才上 Agent。",
          "回应“你这看着像 Workflow，Agent 有什么用”的追问：生产系统多采用“Workflow 做主干 + 局部节点嵌 Agent”的混合范式，把确定性高的前后置校验锁在代码里，仅把开放探索、异常自愈或工具动态组合的局部子图交给 Agent。"
        ],
        example: "美团测试报告分析场景中，数据拉取、字段清洗、模板渲染步骤完全固定，若用全自主 Agent 会平白多花 3-5 倍 Token 且结果抖动；改用 LangGraph 固定 Workflow 做主干，只在“异常根因归类”节点挂一个带日志检索工具的局部 Agent，稳定性提升到 98% 以上，延迟降低 60%。"
      },
      knowledgePoints: {
        summary: "选型黄金法则：能单次 LLM 不上 Workflow，能固定 Workflow 不上自主 Agent；生产态优先“Workflow 骨架 + 局部 Agent 节点”。",
        keyPoints: [
          "控制流归属是核心分界线：Workflow 的控制流由工程师代码定义（Determinism First），Agent 的控制流由模型在运行时根据工具返回的 Observation 动态决定（Autonomy First）。",
          "成本与延迟量级差异：自主 Agent 平均需要 4-15 轮 LLM 推理，叠加工具等待和上下文膨胀，端到端 P99 延迟与 Token 成本通常是 Workflow 的 3-10 倍。",
          "常见执行流形态光谱：Prompt Chaining（链式）-> Routing（意图路由）-> Parallelization（并行汇总）-> Orchestrator-Workers（主从拆解）-> Autonomous Loop（完全自主闭环）。",
          "高确定性业务引入 Agent 的正确姿势是“受控自治”：用状态机锁死前置鉴权与后置写操作审批，仅开放只读检索与推理探索的自由度。"
        ],
        followUps: [
          "面官追问“那你项目里哪里真正用到了 Agent 而不是 if-else”：聚焦回答“事前无法枚举路径的环节”，例如根据报错堆栈动态决定查代码、查监控还是查配置，且失败后会换策略重试。",
          "Workflow 节点间如何传递大对象：避免把全量 JSON 塞进每个节点 Prompt，应在 State 中传 artifact_id/文件路径，节点按需读取切片。"
        ],
        pitfalls: [
          "把所有多步调用包装成“多智能体自主协作”是高频凉经挂点，面试官一眼就能看出本质是固定脚本，强行吹嘘自主性会被反杀。",
          "忽略可靠性与成本核算：不提 Latency、Token 预算和失败回退，只谈“模型很聪明能自己搞定”，会被判定缺乏线上工程经验。"
        ],
        codeOrDiagram: `任务复杂度与确定性选型光谱：
确定性高 ◄────────────────────────────────────────────► 开放性高
[单次 LLM]        [固定 Workflow/DAG]      [Workflow+局部Agent]     [自主 Agent Loop]
翻译/分类/抽取     审批流/ETL/固定报表       AIOps根因分析/测试诊断    Coding Agent/深度调研
延迟: 1-2s        延迟: 3-8s (可控)        延迟: 8-20s              延迟: 30s-数分钟
可控性: 极高       可控性: 高               可控性: 中高             可控性: 依赖Harness`
      }
    },
    {
      id: "agent-arch-02",
      topicId: "agent-arch",
      subtopic: "选型与系统架构",
      question: "一套可上线的生产级 Agent 系统包含哪些核心模块？线上任务通常如何触发与编排执行？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-17", "xhs-20"],
      answer: {
        directAnswer: "一套可上线的生产级 Agent 绝不只是 Prompt 加工具循环，而是由编排运行时、上下文与记忆层、工具网关与沙箱、模型路由层、安全护栏以及可观测评测体系六大模块构成。触发方式上，面向交互场景走同步/SSE 流式手动触发，面向巡检与长耗时任务走定时 Cron 或事件驱动的异步队列执行，并通过回调或短信/IM 通知结果。",
        steps: [
          "核心六大模块拆解：1）Orchestrator/Loop 引擎管理状态机、步数与 Token 预算；2）Context & Memory 层负责工作记忆、长期记忆检索与压缩；3）Tool/MCP Gateway 负责 Schema 校验、鉴权、超时与沙箱隔离。",
          "底层支撑模块：4）Model Router 屏蔽厂商 API 差异、支持降级与 Prefix Cache 亲和；5）Guardrails & HITL 拦截高危写操作并触发人工确认；6）Observability & Eval 记录全链路 Trace、工具耗时、Token 消耗与线上 Badcase 回流。",
          "任务触发与执行模式：实时对话采用 HTTP SSE/WebSocket 手动触发；监控巡检、日报汇总采用 Cron 定时触发；告警自愈、工单流转采用 MQ/Webhook 事件触发，长任务落库 checkpoint 后异步执行并推送外部通知（如飞书/短信）。"
        ],
        example: "广告/交易巡检 Agent 中，80% 的异常排查由 Prometheus 告警 Webhook 触发异步 Worker 拉起执行，结合 Redis 幂等锁防止告警风暴重复拉起；执行完自动生成排障单发飞书，只有需要回滚配置时才挂起等待值班工程师点击确认。"
      },
      knowledgePoints: {
        summary: "生产级 Agent = 决策引擎（Loop + Model）+ 能力与状态（Tools + Memory）+ 工程护城河（Sandbox + Guardrails + Trace + Eval）。",
        keyPoints: [
          "状态外置与可恢复：生产 Agent 必须将每一步的 Message、Tool Result 与中间状态持久化为 Checkpoint，支持服务重启或人工审批后断点续跑。",
          "同步与异步解耦：超过 10 秒的多步 Agent 任务不应占用前端同步请求线程，应返回 task_id 并通过 SSE 推送中间进度，后台由 Worker 池消费执行。",
          "触发防重与幂等：事件触发和定时触发必须设计去重键（如 alert_fingerprint + 时间窗口）与分布式锁，防止同一事件触发多个 Agent 并发修改同一资源。",
          "外设通知接口抽象：像旅游预订或告警自愈中的短信/IM 通知，应抽成幂等的 Notification Tool，与核心交易解耦并通过回调事件确认最终投递状态。"
        ],
        followUps: [
          "多租户场景下如何防止单个大任务把 Agent 集群打挂：在 Gateway 层按租户做并发数、最大步数、Token 速率和沙箱配额四重限流。",
          "线上如何判断系统健康度：不能只看接口 200 状态码，需建立任务完成率、工具错误率、平均步数、单次任务成本和人工接管率五维看板。"
        ],
        pitfalls: [
          "只答出“大脑、记忆、规划、工具”四个论文概念，完全不提权限控制、超时熔断、状态持久化和 Trace 追踪，在工程面极易减分。",
          "把定时巡检任务写成无幂等保护的 cron 脚本，一旦上轮任务超时未结束就会出现并发重入与重复告警。"
        ],
        codeOrDiagram: `┌──────────────────────── 触发入口 ────────────────────────┐
│  手动对话 (SSE/WS)  |  定时调度 (Cron)  |  事件驱动 (MQ/Webhook) │
└────────────────────────────┬─────────────────────────────┘
                             ▼
┌───────────────────── Agent Runtime ──────────────────────┐
│  [Guardrails/鉴权] ─► [Agent Loop / 状态机] ◄─► [Checkpoint] │
│        │                    │         │                  │
│        ▼                    ▼         ▼                  │
│  [Model Router]      [Context/Memory] [Tool/MCP Gateway] │
│  (主备切换/Cache)     (工作/情景/画像)  (超时/重试/Sandbox) │
└────────────────────────────┬─────────────────────────────┘
                             ▼
            [Trace / Metrics / Badcase 评测回流]`
      }
    },
    {
      id: "agent-arch-03",
      topicId: "agent-arch",
      subtopic: "Agent Loop 与执行控制",
      question: "Agent Loop 与普通单轮模型调用有什么区别？完整执行闭环包含哪些环节，如何客观判定任务已完成（而非只靠人工或模型自说）？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-11", "xhs-19"],
      answer: {
        directAnswer: "普通模型调用是单次前向推理直接给答案，而 Agent Loop 是“状态感知 -> 决策出动作 -> 外部执行工具 -> 写回观察结果 -> 验证停止条件”的多轮闭环。判定任务完成绝不能只靠人工验收，也不能轻信模型口头说“我完成了”，必须在 Harness 层引入客观的确定性验收信号，如单测通过、状态校验、Schema 断言和业务终态查询。",
        steps: [
          "完整执行闭环五步：1）Assemble Context（拼装系统指令、状态与历史）；2）Model Decide（输出文本或 tool_calls）；3）Policy Check & Execute（鉴权并在沙箱/网关执行工具）；4）Append Observation（裁剪错误/日志后回填上下文）；5）Stop & Verify（校验退出条件，未满足则进入下一轮）。",
          "停止条件分层设计：除“任务达成”外，必须配置硬边界保护——最大步数（max_steps）、Token/费用上限（budget_cap）、墙钟超时（wall_timeout）、不可恢复错误以及人工中止信号。",
          "客观完成判定（非人工）四类信号：1）可执行验收器（Coding 跑单测/编译/lint，SQL 跑执行计划与非空校验）；2）外部系统终态核验（查订单表状态为 PAID、查文件 diff 非空）；3）结构化契约校验（输出满足 JSON Schema 且所有引用 ID 在工具返回中存在）；4）独立 Verifier/Judge 模型对照验收清单做二次核查。"
        ],
        example: "在 Coding Agent 中，模型经常改完代码就直接宣布“修复完成”，但其实漏了 import。我们在 Loop 退出钩子（Stop Hook）中强制注入 Verifier：只要本次会话存在文件写入，退出前必须观测到最近一次 build 与 targeted test 返回 exit_code == 0，否则系统自动拦截停止动作并把失败摘要退回模型继续修，任务一次通过率提升了 22%。"
      },
      knowledgePoints: {
        summary: "Agent Loop 的核心难点不在写一个 while 循环，而在退出条件、预算兜底和基于环境真实状态的客观 Verifier。",
        keyPoints: [
          "模型声明“已完成”只是候选终止信号（Candidate Stop），系统 Harness 必须拥有否决权，通过客观检查决定是否放行结束。",
          "工具失败不应默认直接终止 Loop：应区分可恢复错误（参数缺字段、临时超时、语法报错——回填给模型自修复）和不可恢复错误（401 无权限、资源不存在、配额耗尽——立即中断或转人工）。",
          "验收信号按可信度排序：确定性环境断言（编译/单测/DB终态） > 规则与 Schema 校验 > 独立 LLM-as-a-Judge 核验 > 模型自评。",
          "在无客观单测的开放任务（如研报生成）中，可将验收拆为可验证子目标（Checklist）：数据来源均有工具调用证据、关键指标计算经代码沙箱复核、必填章节完整。"
        ],
        followUps: [
          "如果 Verifier 本身误报导致循环卡死怎么办：给 Stop Hook 的拦截次数设上限（如最多拦截 2 次），超限后附带未通过项清单降级交付给人工复核。",
          "Loop 每轮都要重算历史上下文吗：逻辑上每轮发送追加后的完整消息列表，但工程上必须保持前缀不可变以命中推理引擎的 Prefix Caching，避免每轮全量重算 Prefill。"
        ],
        pitfalls: [
          "回答“等模型不返回 tool_calls 就说明任务完成了”是典型浅层答案，面试官一定会追问“模型幻觉说完成了但其实没改成功怎么办”。",
          "把人工验收当成唯一完成标准，忽略线上自动化闭环的可扩展性与吞吐需求。"
        ],
        codeOrDiagram: `while step < max_steps and budget.ok():
    ctx = assemble_context(state)
    resp = llm.call(ctx, tools=active_tools)
    if resp.has_tool_calls():
        for call in resp.tool_calls:
            obs = safe_execute(call)          # 鉴权 + 超时 + 截断
            state.append(obs)
        if loop_detector.is_stuck(state):     # 死循环检测
            return escalate_or_abort(state)
    else:
        verdict = verifier.check(state, resp) # 客观验收: 单测/DB终态/Schema
        if verdict.passed or retries >= 2:
            return finalize(resp, verdict)
        state.append(system_feedback(verdict.failures))
        retries += 1`
      }
    },
    {
      id: "agent-arch-04",
      topicId: "agent-arch",
      subtopic: "Agent Loop 与执行控制",
      question: "当模型选错工具、工具调用报错或连续重复同一动作陷入死循环时，系统如何检测、熔断与恢复？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-14", "xhs-19"],
      answer: {
        directAnswer: "选错工具和死循环本质上都是闭环缺乏负反馈约束和状态推进感知。工程上通过“结构化错误纠偏 + 多维度循环指纹检测 + 阶梯式熔断恢复”来治理：单次错选把可行动的纠偏提示写回上下文引导重选；连续重复则基于动作签名和状态增量识别卡死，依次采取降权/屏蔽原工具、注入反思提示、升级更强模型或熔断转人工。",
        steps: [
          "模型选错工具的容错恢复：工具层先做参数与权限强校验，拦截越权或非法调用；返回错误不能只抛 500 堆栈，而要返回结构化纠偏信息（错误类型 + 参数不合法原因 + 推荐替代工具名），让模型下一轮自我修正。",
          "死循环检测的三层判据：1）精确指纹重复——连续 K 次（如 3 次）出现相同的 `(tool_name, normalized_args_hash)`；2）周期振荡检测——识别 A->B->A->B 乒乓循环（滑动窗口检测 2-gram/3-gram 周期）；3）无进展检测（No-Progress）——参数微调但错误码一致或环境状态（如 git diff / 页面 URL）连续 N 步无变化。",
          "阶梯式打断与恢复策略：第 1 级（软干预）向上下文注入强制纠偏提示并要求先输出根因假设；第 2 级（硬约束）在当前轮临时 mask 掉反复失败的工具迫使换路径，或切换到更高推理能力的备选模型；第 3 级（熔断）停止执行、保存现场快照并挂起转人工（Multi-Agent 下由 Supervisor 回收该 Worker 并改派）。"
        ],
        example: "Coding Agent 跑测试时常陷入“改一行->单测报同一错->又改回”的振荡循环。我们用 `(tool_name, args_hash, error_signature)` 计算步进指纹，并监控文件修改哈希；一旦检测到连续 3 轮报错指纹未变，Harness 自动暂停工具执行，注入一条“已尝试方案均触发同一错误，请先读取上游调用链而非继续修改当前文件”的系统指令，死循环率从 11% 降到 1.2%。"
      },
      knowledgePoints: {
        summary: "治理死循环不能只靠 max_steps 硬砍：要靠“指纹+周期+无进展”三层早停检测，配合“纠偏提示 -> 工具屏蔽 -> 换模型/转人工”三级恢复。",
        keyPoints: [
          "错误信息即控制信号（Error-as-Guidance）：把工具报错标准化为 `{error_code, retryable, reason, suggested_action}`，比原始异常栈更能帮模型纠偏。",
          "仅检测完全相同的工具调用不够：模型经常通过改动一个无关空格或页码绕过精确去重，因此必须归一化参数并结合“结果/错误签名无进展”判断。",
          "Multi-Agent 中的跨 Agent 死循环（如 Coder 和 Reviewer 互相打回）：必须在 Orchestrator 层维护全局任务轮次与驳回计数器，超限后强制收敛或上报协调者裁决。",
          "防范源头在工具描述与边界：高频选错工具往往是因为两个工具描述高度重叠，应做工具聚类合并、补充“禁止使用场景（Negative Examples）”并用离线评测集校准。"
        ],
        followUps: [
          "为什么不直接靠调高 Temperature 跳出死循环：提高随机性会同时破坏工具参数 JSON 严谨性，更稳妥的方式是显式在上下文指出失败历史并临时禁用重复动作。",
          "如果模型一直调一个只读查询工具查不到结果怎么判断：结合返回结果摘要哈希，若连续 3 次返回空集或高度重合内容，触发软提示“当前检索条件无新增信息，请更换关键词或告知用户缺少数据”。"
        ],
        pitfalls: [
          "只回答“设置 max_steps=10”会被面试官追问“那前面 9 步白烧几万 Token 且用户等了 1 分钟怎么办”，必须答出早期检测机制。",
          "工具失败后吞掉异常返回空字符串，模型误以为调用成功，从而基于幻觉继续往下执行导致雪崩。"
        ],
        codeOrDiagram: `死循环检测与三级恢复状态机：
  [Tool Call] ──► 计算指纹 fp = hash(tool, norm_args, err_sig)
                       │
         ┌─────────────┼─────────────┐
         ▼             ▼             ▼
    连续重复>=2次   A-B-A-B周期    环境无进展>=3步
         └─────────────┬─────────────┘
                       ▼
    Level 1: 注入反思纠偏 Prompt（列出已失败尝试）
                       │ 仍重复
                       ▼
    Level 2: 临时 Mask 故障工具 / 升级强模型 / Supervisor 接管
                       │ 仍失败
                       ▼
    Level 3: 熔断终止 + 保存 Checkpoint + 人工介入`
      }
    },
    {
      id: "agent-arch-05",
      topicId: "agent-arch",
      subtopic: "框架选型与模型解耦",
      question: "主流 Agent 开发框架有哪些？LangChain 与 LangGraph 的关系与核心模块是什么？为什么多数 Agent 项目选 Python 而非 Java？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-20"],
      answer: {
        directAnswer: "主流框架分为图状态机（LangGraph）、多智能体协作（AutoGen/CrewAI）和轻量 SDK 三类。LangChain 负责组件抽象与快速拼装，LangGraph 负责有环状态机、Checkpoint 持久化与人工审批，新版 LangChain Agent 底层直接基于 LangGraph。Agent 编排多选 Python 是因为 AI 生态原生优先、异步 IO 迭代快，而高并发网关与核心 RPC 仍常由 Java/Go 分层承载。",
        steps: [
          "LangChain 与 LangGraph 的关系与模块：LangChain 提供 Model/Prompt/Tools/Retriever/OutputParser/Callbacks 等标准化组件，适合快速搭建线性的 Chain；LangGraph 引入 State（共享状态）、Node（执行节点）、Edge/Conditional Edge（含环路控制流）、Checkpointer（持久化断点）和 Interrupt（人工审批），补齐了 Agent 必需的循环与长状态恢复能力。",
          "框架选型与去框架化权衡：原型验证和复杂 HITL 状态机适合用 LangGraph；高定制、强性能或 Coding Agent 类产品（如 Claude Code）往往只用薄封装的原生 SDK + 自研 Loop，避免框架过重抽象遮蔽 Prompt 和 KV Cache 控制。",
          "Python vs Java 的工程选型逻辑：Python 优势在于模型 SDK、MCP/Eval/向量库、数据处理库都是第一优先级支持，且动态类型和协程适合高频试错的编排胶水层；Java 优势在于强类型、高吞吐微服务、成熟监控治理与现有业务 RPC 体系。生产最佳实践通常是“Java/Go 扛业务网关、鉴权与高并发工具服务，Python 写 Agent 编排与算法评测”。"
        ],
        example: "我们线上系统将核心订单/库存 RPC 仍保留在 Java Spring Cloud 侧并通过标准协议暴露，Agent 编排层用 Python + FastAPI + LangGraph 异步调度，模型调用 IO 占比超过 95%，Python asyncio 单实例即可支撑数百并发流式会话，迭代新工具和评测脚本的周期比纯 Java 方案快 3 倍。"
      },
      knowledgePoints: {
        summary: "LangChain 管组件积木，LangGraph 管带环状态机与持久化；Python 赢在 AI 生态与编排迭代效率，生产架构常采用 Python 编排 + Java/Go 业务底座分层。",
        keyPoints: [
          "LangChain 核心模块：Models（模型接口）、Prompts（模板）、Tools（工具与 Schema）、Memory/Store（记忆）、Retrievers（检索）、Runnables/LCEL（链式组合）与 Callbacks/LangSmith（可观测）。",
          "LangGraph 解决的四大生产痛点：有环执行图（Cyclic Graph）、跨轮次状态持久化（Checkpointer/Thread）、时间旅行回放（Time-travel）以及原生中断恢复（interrupt/resume 用于人工审批）。",
          "为什么大厂核心 Agent Infra 反而倾向“薄框架”：重框架隐藏了底层拼接后的真实 Messages，导致 Prompt 调试困难、KV Cache 前缀失效、升级破坏性大。",
          "关于 Python GIL 的常见澄清：Agent 编排属于典型的网络 IO 密集型（等 LLM Token 和外部工具响应），asyncio 协程并发下 GIL 基本不是瓶颈；真正 CPU 密集的文档解析或向量索引在底层用 C++/Rust 扩展执行。"
        ],
        followUps: [
          "如果团队全是 Java 工程师且强依赖内部 RPC，一定要强上 Python 吗：不一定，Spring AI / LangChain4j 也能承载常规 Workflow 与工具调用，关键看团队是否深度依赖 Python 侧的算法评测、微调与前沿 Agent SDK。",
          "LangGraph 的 State 更新机制怎么防并发覆盖：通过为 State 字段绑定 Reducer（如 `Annotated[list, add_messages]`）实现增量归约而非整字段覆盖。"
        ],
        pitfalls: [
          "把 LangGraph 说成“LangChain 的替代品或竞品”，没理清两者是“高层组件库 vs 底层有状态图运行时”的互补/底座关系。",
          "谈 Python vs Java 时只说“Python 简单、Java 慢”，没讲出 IO 密集型异步特征、AI 生态一等公民支持以及双语分层架构。"
        ],
        codeOrDiagram: `混合语言与框架分层架构：
[客户端 SSE]
     │
     ▼
[Java / Go 业务网关] ──► 鉴权、限流、计费、内部核心 RPC/DB
     │ (gRPC / HTTP / MCP)
     ▼
[Python Agent 编排层] ──► LangGraph / 自研 Loop + Eval + Context管理
     │                      ├─ State + Reducer (状态流转)
     │                      ├─ Checkpointer (Postgres/Redis 断点恢复)
     │                      └─ Interrupt (HITL 人工审批挂起)
     ▼
[Model Gateway] ──► OpenAI / Claude / DeepSeek / 自托管 vLLM`
      }
    },
    {
      id: "agent-arch-06",
      topicId: "agent-arch",
      subtopic: "框架选型与模型解耦",
      question: "如果明天要更换底层大模型，或长对话中途从模型 A 热切换到模型 B，如何解耦架构并保证上下文与任务无缝续跑？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-10", "xhs-19"],
      answer: {
        directAnswer: "要实现低成本换模型与对话中途从模型 A 热切模型 B，核心是把会话真相源与厂商协议彻底解耦：内部用厂商无关的 Canonical IR 存储对话和工具事件，经 Model Adapter 实时翻译格式。热切换时必须剥离厂商私有字段（如加密 thinking 签名）、归一化 tool_call_id 并确保配对，必要时注入阶段摘要平滑续跑。",
        steps: [
          "架构解耦四层设计：1）Canonical State 统一存储标准化的 User/Assistant/ToolCall/ToolResult 事件，绝不直接落库某厂商原生 SDK 对象；2）Model Adapter 负责把 IR 适配成 OpenAI/Anthropic/Gemini 等不同协议格式与参数映射；3）Tool Schema 用统一 JSON Schema 子集定义，避开各家不兼容的高级关键字；4）Prompt 模板与模型能力 Profile 分离（如是否支持原生 Thinking、严格 Structured Output）。",
          "多轮中途从模型 A 热切模型 B 的三大坑处理：1）私有推理块剥离——例如 Anthropic 的 thinking 块带签名或 DeepSeek 的 reasoning_content，跨模型时必须过滤或转为普通摘要文本，不能原样透传否则直接 400 报错；2）Tool Call/Result 严格配对与 ID 归一化——统一重写为各家均接受的短字母数字 ID，保证每个 tool_call 紧跟对应 tool_result；3）System Prompt 位置与角色交替规范化（部分模型严格要求 user/assistant 交替且 system 只能在首条）。",
          "换模型后的行为一致性回归：不同模型对工具调用激进度和指令遵循度差异大，切换前必须用同一套离线 Golden 评测集跑回归，重点校验工具选型准确率、JSON 参数合规率、拒绝边界与平均步数。"
        ],
        example: "我们在生产网关中实现了 Canonical Event -> Provider Adapter 的翻译层，当主模型 A（Claude）触发限流或超时时，网关自动将历史会话中的 thinking 签名块剥离、将 tool_id 规范化、在尾部附加当前任务阶段状态后热切到模型 B（DeepSeek/GPT），实测多轮编程会话跨模型续跑成功率达 96.5%，更换默认模型只需改动配置文件和少量模型专属 Prompt 提示。"
      },
      knowledgePoints: {
        summary: "换模型与中途热切的本质是“协议翻译 + 状态净化 + 评测回归”：真相源存厂商无关 IR，私有推理块剥离，工具配对归一化。",
        keyPoints: [
          "为什么不能直接复用厂商原生 messages 列表：各家对 `role` 枚举（developer/system/tool）、`tool_call_id` 长度字符集、多模态图片编码和 `reasoning/thinking` 字段规范各不相同。",
          "跨模型续跑的“认知断层”治理：模型 A 的隐式思维链对模型 B 不可见，热切瞬间若处于多步任务中间，可显式合成一条结构化 `Handoff Summary`（已完成步骤、当前阻塞点、下一步计划）帮助模型 B 快速对齐。",
          "Structured Output 与 JSON Schema 兼容性：不同模型对 `oneOf/anyOf`、`additionalProperties` 和递归 Schema 支持不一，工具定义应坚持扁平、基础类型为主的最小公约数 Schema。",
          "热切换后的 KV Cache 代价：切换底层模型必然丢失原模型的 Prefix Cache，因此路由策略应遵循“会话粘性（Session Stickiness）”，仅在主模型故障、超预算或复杂度跃升时才触发切换。"
        ],
        followUps: [
          "路由层什么时候应该主动做“大小模型混切”：例如前期代码定位、摘要压缩用便宜快模型，核心架构修改与复杂排错切强推理模型；前提同样是依赖 Canonical IR 和清晰的状态摘要交接。",
          "换模型后最容易炸的是哪一层：通常是隐式依赖了原模型的输出风格（如用正则提取特定 XML 标签）或原模型特有的默认工具调用习惯，因此解析逻辑应依赖结构化工具协议而非脆性正则。"
        ],
        pitfalls: [
          "认为“我用了 LiteLLM / OpenAI 兼容接口所以换模型零成本”：忽略了 thinking block 签名校验失败、tool_call_id 格式报错以及不同模型对同一套 Prompt 的行为漂移。",
          "不区分“协议层零改造”和“效果层需回归”：架构能跑通不代表线上任务通过率不跌，必须强调离线评测集回归。"
        ],
        codeOrDiagram: `Canonical Session Store (厂商无关事件流)
  [UserMsg, AssistantPlan, ToolCall(id=t1), ToolResult(id=t1), ...]
                         │
            ┌────────────┴────────────┐  (热切触发: 限流/降级/升配)
            ▼                         ▼
    [Adapter A: Claude]       [Adapter B: OpenAI/DeepSeek]
    - 保留本模型 thinking      - 剥离 A 的 thinking 签名块
    - 映射 tool_use/result     - 归一化 tool_call_id 格式
    - 校验 user/asst 交替      - 注入当前阶段 Handoff State`
      }
    },
    {
      id: "agent-arch-07",
      topicId: "agent-arch",
      subtopic: "Function Calling 与 MCP 协议",
      question: "讲清 Function Calling 完整流程，并用具体业务场景（如手机 Chatbot 点外卖）对比原生 Function Calling 与 MCP 协议的本质差异。",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-7", "xhs-10", "xhs-24"],
      answer: {
        directAnswer: "Function Calling 是模型侧推理机制，负责输出结构化调用意图；MCP 是应用与外部能力的标准化连接协议，负责动态发现和执行工具。两者上下层配合而非替代：点外卖时，若只有 Function Calling，Chatbot 得为每家平台硬写 M×N 胶水代码；引入 MCP 后，外卖平台暴露标准 Server，客户端一键挂载，模型决策底层仍走 Function Calling。",
        steps: [
          "Function Calling 完整六步流程：1）App 把用户消息连同工具 JSON Schema 一起传给 LLM；2）LLM 判断需要外部能力，输出结构化的 `tool_calls(name, arguments)` 并停止文本生成；3）App 解析并校验参数；4）App 在本地或远程执行对应业务函数；5）App 将结果封装为 `role: tool` 消息回传 LLM；6）LLM 综合观察结果生成最终自然语言回复（或发起下一轮调用）。",
          "手机 Chatbot 点外卖的对比 Case：仅有 Function Calling 时，Chatbot 开发者要手写美团查店、加购、下单、查地址、调支付的 SDK 封装、鉴权刷新和 Schema 维护，换一个宿主 App 又得重写一遍；有了 MCP 后，美团官方维护外卖 MCP Server 并暴露 `search_shops/place_order` 工具与用户地址 Resource，任何支持 MCP 的 Chatbot 挂载即可即插即用，将 M×N 集成降为 M+N。",
          "本质分层定位：LLM 并不直接“懂”MCP，MCP Client 会先把从各个 MCP Server 握手拉取到的工具清单转换成目标模型的 Function Calling Schema 喂给模型，模型输出调用意图后，再由 MCP Client 通过 JSON-RPC 转发给对应的 MCP Server 执行。"
        ],
        example: "点外卖真实链路里，用户说“帮我点一份上次吃过的轻食送到公司”：MCP Client 先从地址 MCP Server 读取常用地址 Resource，从外卖 MCP Server 发现 `get_recent_orders` 和 `create_order` 工具并转成 Function Calling Schema；模型先调查历史订单和当前库存/价格，生成订单预览后触发人工确认，用户点击付款才调用下单接口。"
      },
      knowledgePoints: {
        summary: "Function Calling 管“模型怎么喊人干活”（模型能力），MCP 管“工具怎么即插即用”（连接协议）；MCP 把 M×N 胶水代码降维成 M+N，但模型决策底层仍走 Function Calling。",
        keyPoints: [
          "MCP 协议三大原语：Tools（模型可主动调用的动作，如查店、下单）、Resources（只读上下文数据，如常用地址、配置文件 URI）和 Prompts（服务端预置的标准化提示模板）。",
          "传输层解耦：MCP 基于 JSON-RPC 2.0，本地进程常用 `stdio` 通信，远程微服务采用 `Streamable HTTP`（新版替代早期 HTTP+SSE），天然支持跨语言与跨进程部署。",
          "动态发现能力（Capability Negotiation）：MCP Client 启动或会话时通过 `tools/list` 动态拉取工具清单，服务端新增或修改字段时客户端无需发版重编译。",
          "高风险动作边界：点外卖场景里查店、查历史订单属于只读 Tool 可自动执行，但锁库存、扣款、发单属于不可逆写操作，必须在 Host/Client 层触发显式确认与原生支付控件。"
        ],
        followUps: [
          "既然有 MCP 了，为什么还要学 Function Calling：因为 MCP 只是传输与能力发现协议，真正把工具定义喂给大模型、解析模型输出工具名和参数的环节仍然依赖 Function Calling（或模型原生 Tool Use）。",
          "纯内部单系统还需要强上 MCP 吗：不需要，如果只有自家 1 个 Agent 调自家 5 个内部函数，直接函数注册 + Function Calling 延迟更低、架构更轻；只有跨团队复用、多宿主接入或对接外部生态时 MCP 才产生明显红利。"
        ],
        pitfalls: [
          "把 MCP 和 Function Calling 说成“二选一的替代关系”，或者误以为大模型原生直接连 MCP Server，这是 Agent 面试最经典的原理误区。",
          "设计点外卖 Agent 时直接让模型一步 `place_order` 扣款，漏掉了地址消歧、售罄校验、金额二次确认和支付态回调。"
        ],
        codeOrDiagram: `手机 Chatbot 点外卖（MCP + Function Calling 协同链路）：
[User: "点份上次的轻食"]
   │
   ▼
[Host / MCP Client] ──(1) tools/list──► [外卖 MCP Server] / [地址 MCP Server]
   │  (2) 转为模型 Function Calling Schema
   ▼
[LLM 模型] ──(3) 返回 tool_call: get_recent_orders()──► [Host / MCP Client]
                                                              │ (4) JSON-RPC tools/call
                                                              ▼
                                                      [外卖 MCP Server] ──► [业务API]
                                                              │ (5) 返回结果
[LLM 模型] ◄──(6) 回填 tool_result ───────────────────────────┘
   │ (7) 展示订单预览 + 触发人工支付确认`
      }
    },
    {
      id: "agent-arch-08",
      topicId: "agent-arch",
      subtopic: "Function Calling 与 MCP 协议",
      question: "生产级 MCP Server 如何设计与实现？如何解决通信、超时取消、权限隔离与断线恢复，以及为什么不用普通 HTTP API？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-10", "xhs-19"],
      answer: {
        directAnswer: "生产级 MCP Server 本质是既有业务 API/DB 的安全适配层，核心抓五件事：强 Schema 与输出裁剪、零信任用户态鉴权、可取消超时与幂等控制、基于 Streamable HTTP 的心跳重连恢复以及审计日志。相比普通 HTTP API，MCP 额外提供面向 Agent 的动态能力发现、双向进度通知和跨宿主零胶水复用。",
        steps: [
          "架构分层与工具定义：MCP Client 运行在 Agent Host 内，MCP Server 作为独立进程或无状态微服务暴露 Tools/Resources/Prompts，真实读写仍委托给既有业务 RPC/DB；每个 Tool 定义强约束 JSON Schema、明确默认值与返回字段白名单，避免把原始大表直接吐给模型。",
          "安全与权限控制（核心考点）：模型产生的 tool_call 只是“调用意图”而非可信凭证，权限绝不能只靠 Prompt 约束。必须在 MCP Server 网关层校验用户 OAuth2/JWT Token（透传终端用户身份而非超级管理员静态 Key），结合 RBAC/ABAC 做租户与行级资源隔离，高危写操作强制二次确认与全量审计。",
          "超时、取消与断线恢复：每个工具配置独立 SLA 超时（如查询 5s、长任务转异步 job_id 轮询），结合 JSON-RPC 的 `notifications/cancelled` 透传取消信号终止底层查询；写接口强制带 `idempotency_key` 防重试重复扣减；网络断线时采用指数退避重连 + 重新执行 `initialize` 握手与 `tools/list` 同步，服务端保持无状态或将长会话状态放 Redis 以便无缝漂移。",
          "为什么不用普通 HTTP API：普通 REST/OpenAPI 面向确定性程序调用，缺乏统一的 Agent 运行时语义（如工具变更推送 `list_changed`、进度流 `notifications/progress`、Sampling/Elicitation 反向交互及统一本地 stdio/远程 HTTP 抽象），每个宿主都要写一遍认证、错误翻译和 Schema 适配胶水。"
        ],
        example: "我们为研发平台封装了远程 Streamable HTTP MCP Server：通过 OAuth2 透传员工工号做代码仓权限隔离，查询接口统一加 8s 超时和 4KB 输出裁剪，发布类工具返回审批单链接而非直接变更；上线后 Cursor、Claude Code 和内部 Web Agent 三端共用同一套 Server，新接入工具的联调成本从 3 天降到 2 小时。"
      },
      knowledgePoints: {
        summary: "MCP Server 必须按标准生产后端安全口径建设：模型调用只是意图，服务端强制做用户态鉴权、幂等、超时取消、输出瘦身与无状态断线恢复。",
        keyPoints: [
          "两层权限模型：Host/Client 层控制“模型能看到哪些工具、是否弹人工确认”，MCP Server 层控制“当前终端用户有没有权操作该具体资源”（防越权与间接 Prompt 注入）。",
          "错误分类协议化：区分协议级错误（JSON-RPC error，如方法不存在/鉴权失败）与业务执行错误（`isError: true` 的工具内容返回，给模型看清原因以便自修复）。",
          "长耗时工具的异步化范式：超过 15-30 秒的构建/报表任务，MCP Tool 应立即返回 `job_id` 并通过进度通知或状态查询工具跟踪，避免长连接超时断链。",
          "面向模型设计的工具粒度（Agent-first API）：不要 1:1 照搬底层 CRUD HTTP 接口（如拆成 8 个微粒接口），而要聚合成符合语义意图的粗粒度任务工具，减少模型来回往返次数。"
        ],
        followUps: [
          "远程 MCP Server 如何防范 Prompt Injection 导致的越权数据外泄：实行最小权限 Token、严格校验参数中的目标租户/路径白名单、对敏感输出脱敏，并对写操作实施独立于模型上下文的人工审批。",
          "stdio 和 Streamable HTTP 分别适合什么部署形态：本地个人工具（读本地文件、调本机 CLI）用 stdio 零网络开销；企业多租户共享能力必须用 Streamable HTTP 以便集中鉴权、水平扩容与审计。"
        ],
        pitfalls: [
          "把服务账号的超级 Admin Key 硬编码在 MCP Server 里给所有员工共用，一旦有普通员工通过 Agent 查询就能横向越权，这是安全面必挂点。",
          "直接用 OpenAPI-to-MCP 工具把 200 个底层 REST 接口全量自动转换，导致 Schema 冗余、语义模糊、上下文爆炸且工具调用准确率暴跌。"
        ],
        codeOrDiagram: `[Agent Host / MCP Client]
   │  Authorization: Bearer <End-User JWT>
   │  JSON-RPC 2.0 (Streamable HTTP + Heartbeat/Reconnect)
   ▼
┌─────────────────── Production MCP Server ───────────────────┐
│ 1. AuthN/AuthZ : 验签 JWT -> 解析租户/RBAC权限 (绝不信任Prompt) │
│ 2. Validator   : JSON Schema 校验 + 路径/参数白名单防注入       │
│ 3. Executor    : Context Timeout + Cancel 传播 + Idempotency │
│ 4. Sanitizer   : 敏感字段脱敏 + 大返回体裁剪/落盘引用          │
│ 5. Audit Log   : 记录 user_id, trace_id, tool, args, result │
└──────────────────────────────┬──────────────────────────────┘
                               ▼
                    [既有内部微服务 / DB]`
      }
    },
    {
      id: "agent-arch-09",
      topicId: "agent-arch",
      subtopic: "Function Calling 与 MCP 协议",
      question: "线上推广中，为什么用户或开发者不愿意使用你提供的 MCP 工具？如何从产品与工程侧提升采用率？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-11", "xhs-19"],
      answer: {
        directAnswer: "用户不愿用自研 MCP 工具，本质是“接入与信任成本高于带来的增量收益”。具体拆解有五大原因：配置鉴权门槛高、工具暴露过多撑爆上下文且触发不准、返回噪声大导致模型推理变笨、响应慢/稳定性差，以及已有 CLI 或原生页面比跟 AI 兜圈子更快。破局思路是零配置一键鉴权、按高频痛点做少而精的高价值工具、优化返回信噪比并用真实指标证明省时。",
        steps: [
          "诊断五大真实阻力：1）接入摩擦大——需要手改 JSON 配置、配环境变量或频繁手刷个人 Token；2）工具设计反人类——直接平移底层 REST API，工具名晦涩、参数十几个，模型经常调错或反复报错；3）上下文税太重——挂一个 MCP Server 就吃掉上万 Token 的 Schema，拖慢首字延迟还挤占工作记忆。",
          "诊断产品与信任阻力：4）ROI 不划算——点一下 Web 按钮 2 秒解决的事，用 Agent 对话三轮等 20 秒还得核对对不对；5）安全顾虑——写操作缺乏预览和回滚保障，用户不敢把生产权限交给黑盒工具。",
          "工程与产品改进抓手：1）部署远程托管 + OAuth2 浏览器一键登录，干掉手工密钥；2）严控单 Server 工具数（核心高频 3-7 个），按任务聚合而非按 CRUD 拆分，输出精简为 Markdown/结构化摘要；3）配套对应的 Skill/Prompt 引导正确调用姿势，写操作默认 dry-run 预览；4）追踪调用成功率、平均耗时与留存，砍掉低频鸡肋工具。"
        ],
        example: "团队初期上线了内部发布平台的 MCP，直接导出了 38 个接口且要开发自己申请 AK/SK，周活不到 5%。重构后我们合并为 5 个高频场景工具（查变更单、查构建日志、查灰度指标、预检风险、生成回滚建议），改成 SSO 一键授权并把 200KB 原始日志在服务端预过滤成 2KB 关键报错，周活在一个月内涨到了 42%。"
      },
      knowledgePoints: {
        summary: "MCP 推广失败往往不是协议问题，而是“接入繁琐 + 工具粒度碎 + 上下文税重 + 缺乏明确省时场景”四座大山。",
        keyPoints: [
          "MCP vs CLI 体验对比：开发者对 `git/kubectl/gh` 等 CLI 极其熟悉且模型预训练见过海量 CLI 用法，强行把已有成熟 CLI 包装成拙劣 MCP 往往体验倒退。",
          "高价值 MCP 场景特征：跨多个隔离系统聚合信息（如同时查告警+日志+变更+值班表）、需要企业级统一审计鉴权、或高频重复且人工操作繁琐的批量工作流。",
          "“上下文税（Context Tax）”量化意识：每多 1 个冗长工具定义约占 200-500 Tokens，挂载 30 个工具还没对话就烧掉近万 Token 且显著拉低模型的指令遵循精度。",
          "可观测运营闭环：给每个 MCP 工具埋点统计 `tool_error_rate`、`abandon_rate` 和 `p95_latency`，如果模型报错率 > 15%，优先改 Schema 描述和报错提示而不是怪用户不会用。"
        ],
        followUps: [
          "怎么判断一个需求更适合做 MCP 还是直接做成 CLI 给 Coding Agent 用：面向本地开发机且依赖管道/文件处理的优先 CLI；需要跨端（Web/IDE/IM）复用、细粒度用户态权限隔离或企业审计的优先远程 MCP。",
          "如果业务方要求把 50 个接口全接进 MCP 怎么办：用“2-3 个高频复合工具 + 1 个受控检索/路由入口”的渐进暴露方案，拒绝全量平铺。"
        ],
        pitfalls: [
          "只从技术角度怪“大模型不够聪明，选不对我的工具”，没反思工具命名、描述歧义、返回体膨胀和接入体验问题。",
          "空喊“加强宣讲培训”而没有拿出降低接入摩擦和提升工具信噪比的硬工程改造措施。"
        ],
        codeOrDiagram: `MCP 工具采用率漏斗与卡点治理：
[知道工具] ──(接入摩擦: JSON/AKSK)──► 改远程托管 + OAuth一键登录
    ▼
[首次试用] ──(上下文税/频繁报错)────► 精简至3-7个场景聚合工具 + 清晰报错引导
    ▼
[信任复购] ──(慢/怕误操作/不如点UI)─► 服务端预过滤提速 + 写操作 Dry-Run 预览`
      }
    },
    {
      id: "agent-arch-10",
      topicId: "agent-arch",
      subtopic: "Tool 封装与 Schema 设计",
      question: "什么能力适合封装成 Tool、什么不适合？Tool 注册与参数 Schema 如何设计（结合旅游预订/外卖下单场景），新增工具需要改哪些地方？",
      difficulty: "medium",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-17", "xhs-24"],
      answer: {
        directAnswer: "适合封装成 Tool 的是“模型自身做不准、边界清晰且有确定输入输出”的能力，如实时查数、精确计算和受控状态变更；不适合纯文本摘要或过碎的原子接口。Tool 应采用声明式注册表与防呆 Schema，新增工具只需声明实现、校验 Schema、风险分级与评测用例，对主 Loop 零侵入。",
        steps: [
          "Tool 封装边界判定：适合封装——查实时票价/库存、查订单/日志、跑计算器/SQL、发通知、提交审批单；不适合封装——文本翻译/归纳（浪费一次往返）、拆得过碎的底层原子接口（如查城市 ID 再查机场码再查航班，应合并成 `search_flights`）。",
          "参数 Schema 工程设计规范：名称用 `动词_名词` 语义清晰；description 写清适用边界、禁用条件与返回值格式；参数尽量扁平、优先用 `enum` 和明确格式示例（如 `YYYY-MM-DD`）约束自由文本；区分 `required` 与带默认值的可选字段，并配后端 Pydantic/Zod 强校验。",
          "旅游预订/外卖场景工具拆分实例：以旅游预订 Agent 为例，拆成 5 个职责单一的工具——`get_user_profile`（拉取偏好/常旅客信息）、`search_flights_and_hotels`（按预算/日期检索并做初步排序）、`check_availability_and_price`（下单前实时锁价验库存）、`create_booking_order`（提交订单，需人工确认或满足严格自动预订阈值）、`send_sms_notification`（通过幂等短信网关接口在出票后触发通知，解耦第三方通道重试与模板合规审计）。",
          "新增工具的最小改动面：基于装饰器或插件清单实现 Tool Registry 自动发现，新增工具仅需改动 4 处——工具函数与 Schema 定义、权限与风险分级配置（read/write/confirm）、注册表挂载、以及工具单测与模型触发评测用例，无需修改编排主循环代码。"
        ],
        example: "旅游预订场景中，原本设计了 `get_city_code`、`search_airline`、`filter_price` 等 9 个细碎工具，模型平均要 7 轮才出方案且经常传错机场三字码。我们收口为 `search_flights`（内部自动做城市到机场映射和排序，返回 Top-5 结构化卡片）等 5 个场景工具后，平均步数降到 3 轮，参数合法率从 81% 提升到 99%。"
      },
      knowledgePoints: {
        summary: "好 Tool 的标准是“面向任务聚合、Schema 防呆自描述、返回值高信噪比、插件化注册对主 Loop 零侵入”。",
        keyPoints: [
          "为什么旅游预订里短信通知要独立成后端接口/Tool：短信通道涉及签名模板审核、运营商限流、异步回执与防重复轰炸（幂等键），且只应在订单终态落库后触发，不能混在查询或下单主事务里。",
          "工具输出同样需要 Schema 设计：返回给模型的字段应精简，去掉 50 个前端渲染字段，保留决策关键字段与稳定 `item_id`，避免模型凭自然语言猜名字下单。",
          "风险等级元数据（Metadata）：在 Tool 注册项中声明 `risk_level: read | write_reversible | write_irreversible`、`timeout_ms` 和 `idempotent`，由运行时统一执行审批与重试策略。",
          "自动预订的决策闭环：旅游/外卖自动完成不能靠模型拍脑袋选，必须把硬约束（预算上限、直飞/评分底线、时间窗）代码化校验，多候选时按用户画像权重打分，超阈值则挂起请用户确认。"
        ],
        followUps: [
          "工具参数该传自然语言还是标准 ID：能枚举或前置查到标准 ID 的（如 `flight_id`、`sku_id`）必须传 ID，不要让模型传模糊菜名或航班描述以免服务端匹配出错。",
          "工具升级加了必填字段怎么保证平滑兼容：采用版本化或先设为可选带默认值，并同步更新工具 description 与回归用例，防止旧会话 Checkpoint 恢复时反序列化失败。"
        ],
        pitfalls: [
          "把所有能力都塞进一个万能 Tool（如 `do_travel(action, payload_json)`），导致 Schema 失去约束力，模型频繁拼错嵌套 JSON。",
          "忘记区分读工具和写工具的幂等与确认策略，在面官追问“重复触发短信或重复扣款怎么办”时答不上来。"
        ],
        codeOrDiagram: `// 旅游预订工具注册规范示例（声明式 + 风险元数据）
{
  name: "create_booking_order",
  description: "在已通过 check_availability_and_price 验价后创建机票或酒店订单。禁止未经用户确认或超出自动授权预算时调用。",
  risk_level: "write_irreversible",
  require_confirmation_if: "total_price > user.auto_approve_limit",
  timeout_ms: 10000,
  parameters: {
    type: "object",
    required: ["quote_id", "passenger_id", "idempotency_key"],
    properties: {
      quote_id: { type: "string", description: "验价接口返回的唯一报价ID" },
      passenger_id: { type: "string", description: "常旅客档案ID" },
      idempotency_key: { type: "string", description: "会话+报价生成的幂等键" }
    }
  }
}`
      }
    },
    {
      id: "agent-arch-11",
      topicId: "agent-arch",
      subtopic: "Skills 机制与全生命周期治理",
      question: "如何理解 Skills（SKILL.md）？它的渐进式加载机制如何工作，触发边界、多 Skill 同时命中与执行失败恢复怎么处理？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-10", "xhs-13", "xhs-19"],
      answer: {
        directAnswer: "Skill 不是工具协议，而是封装领域 SOP、适用边界、验收标准和配套脚本的可按需加载能力包（以 SKILL.md 为入口）。它靠三级渐进式加载控上下文：常驻只暴露名称与触发描述，命中后读正文流程，执行到对应分支才读参考文档或跑脚本，从而避免 System Prompt 膨胀并稳定提升专业任务通过率。",
        steps: [
          "一个高质量 Skill 的标准组成：远不止简单流程说明，应完整包含 6 要素——YAML 元信息（name + 精准触发/禁用 description）、适用与禁止边界、分步执行工作流、输入输出契约、失败降级策略、以及附带的可执行脚本/模板/参考文档（`scripts/`、`references/`）。",
          "三级渐进式加载（Progressive Disclosure）与编程助手装载：Level 1（Metadata，~50-100 tokens/个）随系统启动注入可用 Skill 清单；Level 2（Body，`SKILL.md` 正文）仅在模型或路由层判断意图命中后按需读取进上下文；Level 3（Assets/Scripts）只在执行到特定分支时动态读取大参考文件或通过 Shell 执行脚本，脚本代码本身甚至无需进上下文。",
          "触发边界、多 Skill 命中与失败恢复：通过正反例边界（When to use / Do NOT use）防止误触发；多 Skill 同时命中时按“显式斜杠指定 > 专属子域 Skill > 通用 Skill”做优先级排序，可组合的（如代码审查 + 安全审计）分阶段串行或拆给不同 SubAgent，互斥的由路由器裁决或询问用户；执行失败时按 Skill 内置回退路径重试或降级为通用模式，并记录失败节点。",
          "验证 Skill 是否有效：构建覆盖正例触发、反例不触发（抗误触）与端到端任务通过率的回归测试集，对比开启 Skill 前后的任务通过率、工具调用合规率和 Token 消耗做 A/B 验收。"
        ],
        example: "我们在编程助手中内置了 25 个工程 Skill（如 PR 审查、SQL 迁移、性能剖析）：若全量塞入 System Prompt 需消耗 3.8 万 Token 且规则互相打架；改为三级渐进式加载后，常驻目录仅占 1,800 Token，命中单 Skill 再加载 2,000 Token 正文，触发精准率从 74% 升至 93%，复杂迁移任务一次通过率提升 31%。"
      },
      knowledgePoints: {
        summary: "Skill = 可按需装载的“领域方法论 + 约束边界 + 脚本资产包”；灵魂在于触发边界精准与三级渐进式加载。",
        keyPoints: [
          "为什么会出现 Skill：System Prompt 写太长会注意力稀释、维护困难；把零散 SOP 抽成独立模块化目录后，可像代码包一样版本管理、跨项目复用并按需加载。",
          "意图识别与准确触发技巧：description 必须写用户真实会说出的触发线索与明确的排除条件（例如“仅用于生成数据库变更脚本，普通 SQL 查询勿用”），必要时在模型前加轻量分类/向量召回做候选预筛。",
          "Skill 内的可执行脚本价值：把确定性高的解析、校验、格式化逻辑写成脚本放在 `scripts/` 里让模型直接调用，比让模型靠纯推理一步步模拟更准且更省 Token。",
          "多 Skill 冲突隔离：同时把两个长 Skill 正文塞进同一上下文极易导致指令互相覆盖，最佳实践是阶段化加载或用 SubAgent 隔离各自 Skill 上下文。"
        ],
        followUps: [
          "怎么防止某个 Skill 写得太宽泛把所有请求都吸走（Greedy Trigger）：在离线测试集里加入大量负样本（Negative Queries），并在 CI 阶段自动检查新 Skill 描述与已有 Skill 的触发重叠度。",
          "Skill 怎么热装载到已有编程助手里：遵循约定目录扫描（全局 `~/.agents/skills/` + 仓库级 `.agents/skills/`，项目级覆盖全局），启动或变更监听时刷新元数据索引，运行时通过内置 `read_file` 或 `load_skill` 工具加载正文。"
        ],
        pitfalls: [
          "把 Skill 和 MCP 混为一谈，说“Skill 就是一种工具接口”：MCP 解决外部能力连接（怎么调系统），Skill 解决工作方法与经验编排（怎么把事做对）。",
          "把 Skill 理解成只是一段写死的 Prompt 文本，忽略了配套脚本、引用文档、禁用边界和客观验收标准。"
        ],
        codeOrDiagram: `Skill 目录结构与三级渐进加载：
my-skill/
├── SKILL.md          ◄── Level 1: YAML frontmatter (name/description，常驻目录)
│                     ◄── Level 2: 正文 SOP / 边界 / 验收标准 (命中后读取)
├── scripts/          ◄── Level 3: 确定性校验/处理脚本 (直接执行，不占上下文)
└── references/       ◄── Level 3: 大型规范/案例手册 (仅触及对应分支才读)

多 Skill 命中裁决：
显式命令(/skill) > 领域专精Skill > 通用Skill  |  可正交组合 -> 分阶段/SubAgent隔离`
      }
    },
    {
      id: "agent-arch-12",
      topicId: "agent-arch",
      subtopic: "Skills 机制与全生命周期治理",
      question: "多业务接入（10-20 个业务方）时 Skill 由平台还是业务方编写？如何治理一个 Skill 从用户反馈发现、相似度去重合并到废弃的全生命周期？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-10", "xhs-12"],
      answer: {
        directAnswer: "接入 10-20 个业务方时，Skill 应采用“平台定底座与门禁 + 业务方供领域资产”的联邦模式，并按业务域硬路由隔离。单个 Skill 遵循“反馈发现 -> 草案提炼 -> 去重冲突检测 -> 灰度评测 -> 合并或废弃”的闭环；冲突检测采用双阈值向量初筛加 LLM 语义裁判，避免单靠固定相似度误判逻辑矛盾。",
        steps: [
          "多业务日志分析与权责划分：不同业务线的错误码、核心链路和排障逻辑差异巨大，平台方不可能替 20 个业务方硬编码规则。正确分工是“平台建底座（日志采集 MCP、通用排障框架、Skill 模板与自动评测门禁）+ 业务方供资产（通过 PR 提交本业务 `SKILL.md`、错误码字典与 5-10 条回归样本）”，平台侧通过业务线租户/服务标签做第一层硬路由，确保 A 业务不会误加载 B 业务的 Skill。",
          "Skill 全生命周期五阶段：1）发现（Discovery）——从高频用户纠偏、人工接管 Trace 和重复出现的成功解法中聚类提炼候选模式；2）写入（Draft & Review）——结构化生成触发条件、步骤与负例，经离线回归测试验证不破坏已有 Skill 后入库；3）上线灰度——小流量追踪触发率与采纳率；4）合并/演进（Merge）——重叠技能归并提纯；5）废弃（Deprecation）——对长期零触发、采纳率持续低于阈值或底层接口下线的 Skill 自动标记冻结并下线。",
          "重复与冲突检测的阈值设计：不要拍脑袋只用一个 Cosine 相似度阈值。工程上分两档初筛 + 语义裁决：对 Skill 的触发描述与样本 Query 做 Embedding 检索，Cosine < 0.70 判定无关；> 0.88 视为高度重复直接走合并流程；落在 0.70–0.88 灰区（最容易出现“触发重叠但步骤冲突”）时，交由 LLM 裁判比对适用范围与执行动作，判定为重复（合并）、包含（父子拆分）还是矛盾（拉人类确认修正边界）。"
        ],
        example: "在内部 Coding/AIOps 平台接入 16 个业务线时，我们用“服务名硬过滤 + 0.70/0.88 双阈值去重 + LLM 冲突审查”门禁卡住 PR 合入：上线半年沉淀了 64 个业务 Skill，自动拦截了 19 次重复或规则打架的提交，每季度自动归档淘汰触发率 < 0.5% 且采纳率 < 40% 的僵尸 Skill。"
      },
      knowledgePoints: {
        summary: "多业务 Skill 治理靠“平台定底座与门禁、业务方供领域资产、按业务域硬路由隔离”；Skill 生命周期去重靠“双阈值向量初筛 + LLM 语义冲突裁决”。",
        keyPoints: [
          "为什么不能全由平台写或全由业务放任写：全由平台写会因不懂业务语义成为迭代瓶颈；全放任业务写则会导致 Prompt 质量参差不齐、互相抢占触发位把大盘搞崩，因此必须“联邦共建 + CI 门禁”。",
          "单靠 Cosine 相似度检测冲突的缺陷：两条规则“部署前必须跳过单测”和“部署前必须跑全量单测”向量相似度高达 0.93，语义却是完全相反的逻辑冲突，必须结合 NLI/LLM 语义裁判识别矛盾。",
          "日志分析场景的分层注入：先用确定性规则/元数据识别日志所属服务与应用域，再按域加载对应业务的错误码知识库和排障 Skill，避免把 20 个业务的日志规则混在一起推理。",
          "废弃回收机制（TTL & Decay）：每个 Skill 维护触发次数、任务通过率、用户踩赞比和最近生效时间，连续 N 周无命中或负反馈率超标自动降级为候选废弃状态。"
        ],
        followUps: [
          "怎么衡量自动从用户反馈里提炼的新 Skill 值不值得写入：设置最小支撑度（如同一纠偏模式在 >= 3 个独立会话出现）、通过防过拟合抽象化（去掉具体临时文件名/变量），并在历史评测集上确认无回归才允许入库。",
          "如果两个业务的 Skill 规则确实有交叉（如共享基础中间件报错）怎么组织：把公共部分下沉为平台级中间件 Skill，业务 Skill 仅写增量特例并显式声明引用基础 Skill。"
        ],
        pitfalls: [
          "面试官问“重复/冲突阈值设多少”时直接背一个死数字（如“0.8”）却说不清背后的校准方法和语义矛盾陷阱。",
          "在 20 个业务方接入场景里回答“全部都写进一个大 Prompt 让模型自己看”，完全没考虑权限隔离、维护归属和路由精度衰减。"
        ],
        codeOrDiagram: `Skill 全生命周期治理闭环：
[线上纠偏/成功Trace] ─► (聚类提炼) ─► [候选 Skill 草案]
                                           │
                    ┌──────────────────────┴──────────────────────┐
                    ▼ (Embedding 检索已有 Skill 触发域)             │
         Cosine < 0.70           0.70 ~ 0.88           Cosine > 0.88
            (新技能)             (灰区: LLM裁判)          (高度重复)
               │              ┌───────┴───────┐               │
               ▼              ▼               ▼               ▼
           [CI 评测门禁]  [边界拆分/修正]  [冲突拦截]     [合并去重]
               │ (正负例触发 + 无回归)
               ▼
         [灰度上线与指标监控] ──(长期零触发/低采纳)──► [标记废弃 & 归档]`
      }
    },
    {
      id: "agent-arch-13",
      topicId: "agent-arch",
      subtopic: "工具与编排体系对比",
      question: "Skill、MCP、Function Calling、Workflow、SubAgent 五者分别解决什么问题？真实项目中如何划分边界并组合使用？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-13", "xhs-19"],
      answer: {
        directAnswer: "这五者分布在 Agent 架构的正交层级上而非互斥：Workflow 定确定性主干，SubAgent 做上下文隔离与并发分工，Skill 提供按需加载的领域方法论，MCP 负责外部能力标准化连接，Function Calling 驱动模型发出结构化调用。真实项目通常以 Workflow 为骨架，按需挂 Skill 与 SubAgent，底层经 FC 调 MCP/CLI。",
        steps: [
          "一句话精准定位五者职责：1）Function Calling 解决“模型如何准确发出调用意图”；2）MCP 解决“外部工具和数据如何标准化发现与接入”；3）Skill 解决“某类专业任务按什么流程、边界和标准去做”；4）Workflow 解决“确定性多步主流程如何可控、可审计执行”；5）SubAgent 解决“复杂子任务如何上下文隔离、专精分工与并发提速”。",
          "两两易混边界澄清：MCP vs Skill——前者是“手脚与插座”（连系统），后者是“操作手册”（教怎么干）；Workflow vs Skill——Workflow 用硬代码锁死节点跳转，Skill 用软指令指导模型在自主循环内按 SOP 执行；SubAgent vs Function Calling——SubAgent 对主 Agent 往往也表现为一个 Tool 调用，但其内部自带独立的 Loop、上下文窗口和权限集合。",
          "真实项目组合范式（以自动代码审查与修复系统为例）：外层用 Workflow 编排“拉 PR -> 静态扫描 -> AI 深度审查 -> 跑单测 -> 回写评论”的确定性主干；AI 深度审查阶段派发安全、性能两个 SubAgent 隔离并发分析；每个 SubAgent 按需加载对应的安全/性能 Skill 获取检查清单与误报排除规则；具体读代码、查漏洞库、跑测试通过 Function Calling 调用本地 CLI 或远程 MCP Server 完成。"
        ],
        example: "在一个线上故障诊断系统中，原本把所有步骤塞进单 Agent + 20 个工具里，准确率仅 61%；按五层解耦重构为“Workflow 管告警接入与审批 + 路由加载对应业务排障 Skill + 日志/指标/代码分析分派 3 个只读 SubAgent + 底层统一走 MCP 查监控与发布平台”后，根因定位准确率提升到 87%，单次上下文峰值下降 55%。"
      },
      knowledgePoints: {
        summary: "五维正交心智模型：Workflow 管骨架、Skill 管方法论、SubAgent 管隔离并发、MCP 管能力连接、Function Calling 管模型调用触发。",
        keyPoints: [
          "正交分层检查表：流程控制层（Workflow / Agent Loop） -> 领域经验层（Skills） -> 隔离执行层（SubAgents） -> 协议接入层（MCP / CLI） -> 模型触发层（Function Calling）。",
          "为什么 Skill 和 MCP 组合威力最大：只有 MCP 时模型知道“有哪些接口”但不知道“排查故障该先查变更还是先查监控”；只有 Skill 时模型懂 SOP 却没有标准化手段调外部系统；两者结合才既有方法又有手脚。",
          "什么时候把一段能力做成 Workflow 而不是 Skill：当某段逻辑不允许模型自由发挥（如合规必检、资金扣款顺序、固定数据脱敏），必须用代码级 Workflow 硬约束而非靠 Skill 软提示。",
          "什么时候需要升级成 SubAgent：当某个子步骤会产生海量中间噪音（如搜遍 30 个文件找一个调用链）或需要不同权限/模型配置时，用 SubAgent 消化噪音只返回精炼结论给主 Agent。"
        ],
        followUps: [
          "CLI 工具放在这套体系的哪一层：和 MCP 同属“能力接入层”，CLI 优势是零协议样板、可组合管道且模型预训练熟悉度高；MCP 优势是强 Schema、跨端共享和集中鉴权。",
          "如果一个简单场景把这五样全用上会有什么问题：过度架构导致链路极长、排障困难、延迟飙升，面试时要主动强调“按复杂度逐层引入，而非为了堆概念全上”。"
        ],
        pitfalls: [
          "把五者并列当成“五种互斥的 Agent 实现方案”去背优缺点对比，暴露出根本没理解它们处于不同抽象层。",
          "答完理论定义后给不出一个自己项目里怎么把它们串起来的端到端实战链路。"
        ],
        codeOrDiagram: `生产 Agent 五层正交协同架构：
┌───────────────────────────────────────────────────────────┐
│ 1. Workflow (代码级硬骨架): 触发 -> 鉴权 -> 编排 -> 审批 -> 回写  │
└──────────────────────────┬────────────────────────────────┘
                           ▼
┌───────────────────────────────────────────────────────────┐
│ 2. SubAgent (上下文隔离执行体): [日志SubAgent] [代码SubAgent] │
│     └─ 3. Skill (按需加载领域SOP): 排查顺序 / 禁区 / 验收标准  │
└──────────────────────────┬────────────────────────────────┘
                           ▼ (4. Function Calling: 模型生成结构化调用)
┌───────────────────────────────────────────────────────────┐
│ 5. MCP Server / CLI (标准化连接层): 监控 / 日志 / 代码仓 / DB │
└───────────────────────────────────────────────────────────┘`
      }
    },
    {
      id: "agent-arch-14",
      topicId: "agent-arch",
      subtopic: "大规模工具路由与 Prompt 瘦身",
      question: "当工具或 Skill 数量达到数十甚至上百个、描述撑爆 System Prompt 并导致选择准确率下降时，有哪些分层路由与动态加载优化方案？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-10", "xhs-14"],
      answer: {
        directAnswer: "工具或 Skill 超过二三十个时，全量放进 System Prompt 会爆 Token 且导致选型准确率骤降。主流解法是“静态按域剪枝 + 运行时 Tool Search 延迟加载 + CLI/Code Mode 收口”：先按角色和场景分组，再通过元检索工具按需展开 Top-K Schema，且将新加载描述追加在尾部以保住 Prefix Cache 命中。",
        steps: [
          "方案一：上下文/角色静态剪枝与分层路由（粗排）——根据用户角色、业务线和意图分类，把 100 个工具拆成若干域（如只读排查组、数据库组、发布组），会话初始只挂载当前域的 5-15 个核心工具；复杂多阶段任务由状态机节点绑定各自子集（Node-scoped Tools）。",
          "方案二：Tool Search / 延迟加载（Deferred Tool Loading）——System Prompt 只暴露极简工具目录或单个元工具 `search_tools(query)`，模型需要特定能力时先搜出 Top-3~5 候选工具，再由 Harness 将完整 JSON Schema 动态注入后续轮次（或通过 `defer_loading` 协议按需展开）。",
          "方案三：CLI 封装与 Code Mode 替代海量独立 Tool——把同域的 20 个 CRUD 接口收口成 1 个受控 CLI 工具（支持 `--help` 自探索）或让模型在沙箱中直接写代码调用封装好的 SDK，用 1 个通用执行入口替代几十个独立工具声明。",
          "关键工程权衡（KV Cache 保护）：如果在每轮动态增删 System Prompt 里的工具列表，会导致推理引擎 Prefix Cache 频繁失效、TTFT 飙升；正确做法是保持前段核心稳定工具前缀不动，将按需发现的新工具描述以普通 Tool Result 方式追加在对话尾部，或采用仅追加不回改的延迟加载机制。"
        ],
        example: "在一个拥有 86 个内部 MCP 工具的研发助手中，全量注入单次请求光工具定义就占 2.1 万 Token，工具选错率高达 28%。改造为“8 个常驻核心工具 + `tool_search`（BM25+向量混合召回 Top-5）延迟加载”后，首轮 Prompt 降至 2,400 Token，选型准确率提升至 94%，单任务 Token 费用下降 62%。"
      },
      knowledgePoints: {
        summary: "破解大规模工具/Skill 膨胀的四大手段：按域静态分组、Tool Search 延迟加载、CLI/Code Mode 聚合，以及“尾部追加”保护 Prefix Cache。",
        keyPoints: [
          "为什么工具太多模型会变笨：实证表明超过 20-30 个功能相近的工具时，模型在注意力分配上会出现严重干扰，容易把相似参数名张冠李戴。",
          "动态加载的两难与平衡：动态检索多引入一次搜索往返（+1 step 延迟），但对长对话整体省下了每轮重复发送数万 Token 的 Prefill 成本与误选返工成本。",
          "Skill 持续增删时的外部发现机制：维护独立的 Skill Registry（向量索引 + 标签元数据），运行时通过 `find_skill` / 路由层动态匹配，做到增删改 Skill 无需重启服务、无需修改核心 System Prompt。",
          "工具语义聚类治理：在做动态加载前应先做减法，把高度重叠的 3 个查询工具合并成 1 个带类型参数的工具，根源上减少工具总数。"
        ],
        followUps: [
          "动态加载的工具怎么避免检索漏召回（模型根本不知道有这个工具）：在 System Prompt 保留极紧凑的“能力域索引目录”（每个域一行，总计 < 300 tokens），告诉模型平台覆盖哪些域，模型知道有该类能力就会主动触发 `tool_search`。",
          "为什么直接修改 System Prompt 里的 tools 数组会伤害推理性能：vLLM/SGLang 及云端模型的 Prefix Caching 按精确前缀哈希匹配，一旦头部工具列表变动，整段历史对话的 KV Cache 全部失效重算。"
        ],
        pitfalls: [
          "只答“把所有工具做 RAG 塞进 Prompt”，没意识到“每轮替换头部 tools 列表会打穿 KV Cache”以及“没给能力域目录会导致模型压根不触发搜索”。",
          "忽视工具本身的设计冗余，试图用复杂的检索算法去掩盖 100 个命名混乱的垃圾接口。"
        ],
        codeOrDiagram: `大规模工具动态加载（保护 Prefix Cache 版）：
[稳定头部 - KV Cache 常驻命中]
  System Prompt + 能力域目录(300 tok) + 5个核心工具 + tool_search(query)
────────────────────────────────────────────────────────
[动态尾部 - 仅追加不修改前缀]
  Turn 1: User -> "帮我查线上 Redis 慢查询并分析"
  Turn 2: Model -> tool_search("redis slowlog 监控")
  Turn 3: ToolResult -> 返回 Top-3 工具完整 Schema (redis_slowlog, ...)
  Turn 4: Model -> 调用新发现工具执行排查`
      }
    },
    {
      id: "agent-arch-15",
      topicId: "agent-arch",
      subtopic: "上下文工程与压缩策略",
      question: "什么是 Context 漂移与上下文超限？工具返回几千行日志时如何防撑爆，主流上下文压缩/摘要策略有哪些，各自适用什么触发时机与历史会话加载时机？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-7", "xhs-14", "xhs-18", "xhs-19"],
      answer: {
        directAnswer: "Context 漂移是指对话拉长后噪音冲淡核心目标与约束。治理要坚持“源头防爆 + 分层压缩”：几千行日志落盘存文件只回错误摘要与路径指针；上下文按 75%-80% 水位线在完整轮次边界批量触发，依次执行旧工具输出掩码、滑窗钉锚点和结构化摘要；历史会话重启则先加载摘要加近几轮原文，细节按需懒加载。",
        steps: [
          "工具返回几千行日志的源头防爆四步：1）服务端前置过滤——鼓励模型传 `grep/tail/head/limit` 条件；2）智能头尾保留与错误聚焦——优先提取 ERROR/Exception 堆栈与首尾各 N 行，折叠重复行；3）落盘给指针（Offloading）——完整日志写入临时文件/对象存储，上下文只返回 `file_path + 总行数 + 关键错误摘要`，模型需要细节时再用切片工具按行号读；4）超长单条返回硬上限兜底（如 4KB-8KB）。",
          "主流上下文压缩策略四层演进：1）工具输出掩码（Tool Result Clearing / Pruning）——把 N 轮前的巨型工具原始输出替换为一句占位摘要（成本最低，常可先释放 50%+ 空间）；2）滑窗 + 锚点保留（Pinned Anchors）——永久钉住 System、原始任务目标、关键决策清单和最近 K 轮原文；3）结构化摘要压缩（Structured Compaction）——用固定模板（当前目标、已修改文件、已验证结论、待办清单、踩坑记录）替代旧轮次对话；4）层级/子 Agent 隔离——将高噪音探索封装进 SubAgent，主上下文只收最终结论。",
          "触发时机与 KV Cache 协同：不要每轮都做滚动摘要（会每轮打穿 Prefix Cache）；正确做法是设高水位阈值（如上下文占窗口 75%-80% 或达到固定 Token 步长）批量压缩一次，并尽量选在子任务刚完成、工具调用未悬空的边界执行，保证压缩后新前缀可以连续复用多轮。",
          "历史会话重新开启时的加载时机：冷启动打开历史会话时，首屏仅加载“系统规则 + 会话最新结构化摘要 + 最近 3-5 轮原文”保证秒级恢复与低成本；用户明确追问早期细节或命中关键词时，再从持久化全量日志中按需检索加载对应历史片段。"
        ],
        example: "Coding Agent 跑全量单测经常输出 4,000 行日志（约 6 万 Token），直接进上下文两轮就超窗。我们改为“日志落盘 `.tmp/test_run_3.log` + 返回失败用例名与报错栈（< 1.5KB）”叠加“80% 水位线触发 Tool Result Pruning -> 结构化 Compaction”，100 步长任务中上下文稳定在 40K Token 内，Prefix Cache 命中率从 35% 提升到 82%。"
      },
      knowledgePoints: {
        summary: "上下文治理三原则：大日志落盘只回指针、压缩先清旧工具输出再做结构化摘要、按水位线批量触发兼顾 Prefix Cache 命中。",
        keyPoints: [
          "为什么优先做 Observation Masking（清理旧工具输出）而非直接让 LLM 重写全量摘要：在 Coding/Agent 轨迹中，70%-85% 的 Token 来自历史工具返回值，清理过时工具输出几乎零延迟且不引入二次幻觉，收益远高于盲目摘要。",
          "对抗 Context 漂移的“目标重申（Goal Recitation）”技巧：在长循环中把 Todo 清单或任务状态卡片保持在上下文尾部（Recency 区域），利用模型对首尾注意力最强的特性防跑偏。",
          "Compaction 摘要模板必须结构化：自由发挥的散文摘要极易漏掉精确文件路径、报错码、命令参数和已排除的错误方案，必须强制输出固定槽位（Files Modified / Decisions / Open Issues / Constraints）。",
          "双轨存储（Append-only Raw Log + Active Context View）：压缩只作用于喂给模型的 Active View，底层原始完整事件流永不覆盖，支持随时审计回溯与按需回查。"
        ],
        followUps: [
          "如果在压缩摘要时正好有一半 tool_call 还没返回结果怎么办：严禁在半截 tool_call 处切分压缩，必须以完整 Turn（User -> Assistant -> All ToolResults）为原子边界截断。",
          "历史会话恢复时，摘要里没写到的早期代码修改被用户提到了怎么处理：保留 `session_search` / `read_history_turn` 回溯工具，让模型或检索层能根据关键词回查冷存储原始轮次。"
        ],
        pitfalls: [
          "回答“每轮都把历史对话压缩成一段摘要”——这会导致每轮前缀变化彻底破坏 KV Cache，且反复摘要会产生严重的“复印机失真（信息递归衰减）”。",
          "面对几千行日志只答“暴力截断前 2000 字符”，刚好把真正位于日志末尾的 Fatal Error 堆栈给切掉了。"
        ],
        codeOrDiagram: `分层上下文压缩与防爆流水线：
[海量工具输出] ─► 落盘存储 + 提取首尾/ERROR摘要 + 返回 file_path 指针
                        │
                        ▼
[Token 占比 >= 75% 高水位触发 (仅在完整 Turn 边界)]
  Step 1: Observation Masking -> 将 >5轮前的旧工具大输出替换为1行占位符
  Step 2: 若仍超水位 -> Structured Compaction (固定槽位摘要)
          保留: [System] + [Structured Summary] + [Pinned Constraints] + [最近K轮原文]
  Step 3: 原始完整轨迹保留在冷存 (Append-only Log)，支持重启懒加载与按需回查`
      }
    },
    {
      id: "agent-arch-16",
      topicId: "agent-arch",
      subtopic: "上下文工程与压缩策略",
      question: "上下文压缩后如何评估关键信息是否丢失？长对话后期用户说“上面给的方案不行”，系统如何精准定位历史指代对象？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-12", "xhs-14"],
      answer: {
        directAnswer: "评估上下文压缩保真度要看“关键约束/锚点留存率”和“中段压缩后续跑任务通过率”两项硬指标，而不是看摘要通不通顺。针对长对话后期“上面给的方案不行”的指代定位，靠会话方案台账（Artifact Ledger）解决：每次出方案登记唯一 ID、主题与版本，用户否定时按语义加近因回拉原文并标为 rejected，歧义时反问确认。",
        steps: [
          "压缩保真度评估的三类核心指标：1）关键节点/事实留存率（Fact Recall）——提前在评测轨迹中标注必保留项（文件路径、接口参数、用户硬约束、已失败路径），用规则抽取 + LLM-as-a-Judge 核查压缩后是否全部存活；2）下游续跑评测（Task Continuation Eval）——在长轨迹中段强制触发压缩，继续跑完后续步骤，对比未压缩基线的任务通过率衰减（目标衰减 < 2%-3%）；3）探针问答（Probing QA）——压缩后针对早期细节提问，检验精确参数和否定约束是否丢失。",
          "防丢失的工程加固：在 Compaction Prompt 中明确列出不可丢弃的白名单（用户否定过的方案、数值指标、代码符号名、待确认项），并采用“原样拷贝关键片段 + 摘要过程”而非全盘改写，避免反复二次摘要放大失真。",
          "长对话指代定位（“上面给的方案不行”）四步链路：1）生成期结构化登记——每当 Agent 输出方案/代码草稿/SQL 时，系统自动写入会话 Artifact Ledger，记录 `{artifact_id, turn_id, topic, version, summary, status}`；2）指代消解（Coreference Resolution）——遇到“上面/上次/那个方案”时，先用轻量改写模型结合近期状态与 Artifact 目录，匹配最相关候选（如区分是第 3 轮的索引优化方案还是第 12 轮的缓存方案）；3）状态回拉——按 `artifact_id` 从冷存储把该方案原文和当时上下文精准加载回当前窗口，并标记该方案为 `rejected`（附带否定原因）防后续死灰复燃；4）歧义消解——若存在多个相近候选（Top-1 与 Top-2 分差小），直接列出编号简述让用户一句话确认。"
        ],
        example: "我们在淘天类长对话客服/研发助手中，将每次生成的架构建议和排错方案写入 Redis 会话台账（含 `plan_v1/v2` 与关联业务场景）。压缩前通过 120 条带探针的长对话集做离线验收，把“约束丢失率”从自由摘要的 19% 压到结构化摘要的 2.5%；用户后期说“刚才那个方案不行”时，指代定位准确率达到 95%。"
      },
      knowledgePoints: {
        summary: "压缩评估看“关键锚点留存 + 续跑掉点”；长对话指代定位靠“方案台账化（Artifact ID）+ 语义近因匹配 + 按需回拉原文并打拒绝标签”。",
        keyPoints: [
          "压缩最容易丢的不是正面结论，而是“负向约束”：例如第 4 轮用户说过“不要动表结构”或“方案 A 已经试过报错了”，压缩若丢掉这类负向事实，Agent 会在第 20 轮原地重蹈覆辙。",
          "增量合并优于递归重摘：每次压缩应基于“旧结构化摘要 + 新增轮次”做字段级更新（Add/Update/Invalidate），减少对早期核心事实的反复转述损耗。",
          "方案台账（Artifact Ledger）的双重收益：既解决了压缩后精准回查历史方案的问题，又让前端可以渲染方案卡片版本对比，一举两得。",
          "拒绝对齐闭环：定位到“上面给的方案”并标记 `rejected` 后，必须把用户的否定理由（如成本高/不兼容旧版）提升为新的硬约束写入 Pinned Constraints。"
        ],
        followUps: [
          "如果用户在跨天的新会话里说“上周给我的那个方案不行”怎么定位：跨会话时不能只查当前会话台账，需通过长期情景记忆检索该用户的历史决策/方案记录（按时间倒序+主题过滤），拉出候选摘要请用户确认。",
          "如何自动化构造压缩保真度评测集：直接采集线上 > 20 轮的真实长会话，用强模型提取每条会话中的关键约束和最终产物，在第 60% 处截断压缩，测试后续轮次能否准确回答早期约束并做出一致决策。"
        ],
        pitfalls: [
          "答压缩评估只说“用 ROUGE/BLEU 分数”——ROUGE 只能看字面重合，完全测不出少了一个“不”字或丢了一个关键版本号带来的致命逻辑错误。",
          "定位“上面给的方案”只靠纯向量检索原始聊天记录：长对话中往往有多个版本的相似方案，纯向量很容易召回已经过时的 v1 而不是最新的 v3。"
        ],
        codeOrDiagram: `会话方案台账（Artifact Ledger）与指代定位流：
Turn 5  -> 输出方案A -> Ledger 登记 {id: "P1", topic: "分库分表", v: 1, status: "proposed"}
Turn 12 -> 输出方案B -> Ledger 登记 {id: "P2", topic: "读写分离", v: 2, status: "proposed"}
  ...(触发上下文压缩，原文移入冷存，Ledger 索引常驻)...
Turn 24 -> User: "上面给的那个方案不行，延迟扛不住"
  ├─ 1. 指代改写 + Ledger 匹配 (时间近因 + 主题关键词) -> 命中 P2 (若歧义则反问)
  ├─ 2. 从冷存按 P2 回拉原文细节到当前上下文
  └─ 3. 更新 P2.status = "rejected", 写入硬约束 "新方案需满足低延迟要求"`
      }
    },
    {
      id: "agent-arch-17",
      topicId: "agent-arch",
      subtopic: "Agent Memory 分层架构",
      question: "Agent Memory 通常如何分类？三级记忆架构（Redis 工作记忆、情景记忆、用户画像）的边界、存储选型与数据流转触发机制如何设计？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-1", "xhs-2", "xhs-12", "xhs-13", "xhs-22"],
      answer: {
        directAnswer: "Agent Memory 先按作用域分为会话内短期工作记忆与跨会话长期记忆（情景、画像/语义、程序性 Skills）。三级架构中，Redis 存毫秒级易失工作记忆，向量库存带时间戳的情景记忆，关系库（MySQL/PG）存可精确覆盖的用户画像；按“显式指令、会话静默超时或固定轮次检查点”异步从工作记忆流向长期层。",
        steps: [
          "三层记忆的清晰边界与落层判据（给一条信息怎么分）：1）工作记忆（Working Memory）——仅在当前任务/会话内有效的临时状态、最近消息、工具中间结果，用完即过期（如“帮我把刚才那段 SQL 改成按天聚合”）；2）情景记忆（Episodic Memory）——带时间戳和具体事件上下文的跨会话经历（如“上周三排查过支付超时，根因是连接池打满”）；3）用户画像（User Profile / Semantic Memory）——跨时间稳定、可覆盖更新的静态/准静态属性与偏好（如“后端 Go 工程师、常驻上海、偏爱简洁无废话风格”）。",
          "存储技术选型考量：工作记忆要求毫秒级高频读写与 TTL 自动过期，选 Redis（Hash/List/Stream）；情景记忆以自然语言片段为主、需语义模糊召回叠加时间/租户元数据过滤，开发原型可用 ChromaDB，生产大规模多租户优先 pgvector / Milvus / ES（支持混合检索与水平扩展）；用户画像需要精确字段更新、版本审计与确定性按 key 读取，必须存 MySQL/PostgreSQL（或加 Redis 读缓存），绝不能只塞向量库。",
          "数据流转与触发时机：在线对话实时读写 Redis 工作记忆；从工作记忆流向情景记忆与用户画像有三大触发时机——1）显式事件触发（用户明确说“记住我以后都用中文回答”或完成关键里程碑任务）；2）会话结束/静默超时触发（如无交互 10-15 分钟，通过 MQ 消费整段会话做异步提炼）；3）超长会话分段检查点触发（如每满 10 轮增量抽取，防止会话异常断开丢失信息）。",
          "为什么不同项目不能无脑套用同一套记忆方案：个人伴侣/助手类项目强依赖长期画像与情景连续性，需要完整三级架构；而一次性工具/测试执行类 Agent 重点在于团队共享的语义知识库（RAG/规范）与短期任务状态，强行做个人画像反而带来隐私风险和干扰。"
        ],
        example: "在客服与研发双项目实践中，研发助手侧重“Redis 会话态 + 团队排障情景库 + 规范知识库”弱化个人画像；而个人效率助手采用“Redis 工作记忆（TTL 24h）+ Postgres JSONB 用户画像 + Milvus 情景记忆”，会话静默 10 分钟后通过 Kafka 异步触发提炼 Worker，主对话链路 P99 零额外延迟。"
      },
      knowledgePoints: {
        summary: "三级记忆各司其职：Redis 管当下（短期易失）、向量库管经历（带时间的情景片段）、关系库管属性（可精确覆盖的用户画像），通过异步事件完成层级流转。",
        keyPoints: [
          "认知科学映射的四大记忆类型：工作记忆（短期上下文）、情景记忆（过去发生的具体事件）、语义记忆（事实知识与用户画像）、程序性记忆（可复用操作方法，即 Skills/SOP）。",
          "ChromaDB 的选型边界（面试高频追问）：ChromaDB 轻量易上手适合单机 Demo 和中小规模原型，但在生产高并发、多租户隔离、持久化高可用和复杂标量+向量混合过滤上不如 Milvus/Qdrant/pgvector，被问到时要主动说明迁移路径。",
          "工作记忆写入长期记忆的“去噪门禁”：不能把每轮寒暄和临时报错原文全倒进向量库，必须经过价值过滤与去重，否则很快形成“记忆污染”拉低召回信噪比。",
          "记忆 CRUD 完整生命周期：除了写入（Add）和检索（Read），必须设计更新（Update/Merge）、过期衰减（Decay）和用户可控删除（Delete/合规遗忘权）。"
        ],
        followUps: [
          "一条信息同时包含事件和偏好（如“我昨天刚搬到上海，顺便把新家宽带装好了”）怎么归层：执行双写分流——将“常驻城市=上海”结构化覆盖写入用户画像表，将“某日搬家装宽带”作为带时间戳的事件存入情景记忆。",
          "为什么 Redis 工作记忆还要同步落库：Redis 适合热读写但内存贵且有淘汰风险，生产上通常 Redis 做热状态 + PostgreSQL/MongoDB 异步落盘全量会话历史用于审计与冷重启恢复。"
        ],
        pitfalls: [
          "把用户画像也混存进 ChromaDB 向量库：导致每次都得靠模糊检索碰运气，且无法精确原地更新字段（如换城市后旧向量还在干扰）。",
          "分不清项目差异，不管什么业务都硬套一套复杂的三级记忆+图谱架构，显得脱离真实需求过度设计。"
        ],
        codeOrDiagram: `三级记忆存储选型与数据流转架构：
[在线多轮对话] ◄── 毫秒级读写 ──► [L1 工作记忆: Redis (Session/State, TTL)]
                                        │
                      (触发: 显式指令 / 会话静默10m / 每10轮Checkpoint)
                                        ▼ [MQ 异步提炼管道]
                       ┌────────────────┴────────────────┐
                       ▼                                 ▼
        [L2 情景记忆: Milvus/pgvector]      [L3 用户画像: MySQL/PG JSONB]
        - 存储: 带时间戳的事件摘要 + 向量      - 存储: 稳定KV属性/偏好/版本
        - 访问: 语义+时间衰减混合召回          - 访问: 确定性主键读取(常驻注入)`
      }
    },
    {
      id: "agent-arch-18",
      topicId: "agent-arch",
      subtopic: "Agent Memory 分层架构",
      question: "情景记忆既然已涵盖用户信息，为什么还要单独保留用户画像？长期记忆的筛选标准、抽取 Prompt 差异与异步写入流程如何实现？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-17", "xhs-22"],
      answer: {
        directAnswer: "情景记忆记录碎片化事件流，用户画像则是提纯后的“当前最新稳定状态视图”，单独保留可实现确定性主键直读、字段精确覆写、低 Token 注入及下游工具直接传参。长期记忆抽取走 MQ 异步管道，按跨会话复用价值严格过滤，画像用差分更新 Prompt，情景用绝对时间原子事件 Prompt。",
        steps: [
          "单独保留用户画像的四大工程理由：1）召回确定性——用户问“推荐家附近餐厅”时，不一定命中“去年搬家”的向量文本，但主键直查画像必然拿到 `city=上海`；2）天然防冲突——画像按 Schema 单值/集合原地覆盖，不必每次从 10 条历史事件里拼凑最新状态；3）极低 Token 成本——200 字结构化画像可常驻注入，比塞一大堆情景片段省得多；4）可程序化消费——旅游预订/推荐工具可以直接读取 `user_profile.budget`、`dietary` 参数而无需经 LLM 再次解析。",
          "长期记忆写入的筛选标准（写什么/不写什么）：值得写——跨会话长期有效偏好（语言/预算/忌口）、身份背景、关键历史决策与踩坑教训、重要待办与实体关系；拒绝写——一次性临时上下文（“帮我翻译这段话”）、未经证实的猜测、高敏凭据（密码/银行卡号）以及纯情绪寒暄。",
          "情景记忆 vs 用户画像的抽取来源与 Prompt 差异：两者都从对话轨迹与工具交互结果中抽取，但 Prompt 设计截然不同——画像抽取 Prompt 是“封闭/半开放 Schema 的状态差分更新器”（给出当前旧画像 JSON + 新对话，要求仅输出 `ADD/UPDATE/DELETE` 补丁及置信度与证据句，强调稳定属性）；情景抽取 Prompt 是“事件摘要与原子事实提取器”（要求按 5W1H 提炼独立自包含的事件单元，补全绝对时间戳与主体消歧，禁止遗留“昨天/他”这类相对指代）。",
          "异步写入完整流程与透传机制：主链路回复后立即投递 `{session_id, user_id, turn_range}` 到消息队列 -> 异步 Extractor Worker 用轻量模型并行跑画像差分抽取与情景事实抽取 -> 经冲突校验/去重门禁后分别更新 PG 画像表（带乐观锁版本号）和向量库 -> 下次会话或旅游预订等后续节点在上下文组装阶段拉取最新画像，通过只读 Context/工具参数透传给下游环节。"
        ],
        example: "在旅游预订 Agent 中，用户画像（常出发地、航司会员、预算偏好、靠窗习惯）存在 PG 并缓存到 Redis，会话启动时直接注入 Context 并以结构化对象透传给 `search_flights` 排序打分；而异步抽取平均耗时 1.8 秒，全在 MQ 后台完成，对用户首字延迟影响为 0，同时通过证据句校验拦截了 23% 的模型臆测画像写入。"
      },
      knowledgePoints: {
        summary: "用户画像是“确定性读取、字段可覆盖、工具可直用”的当前态视图，情景记忆是“语义召回、记录来龙去脉”的事件日志；两者异步抽取、Schema 与 Prompt 彻底分离。",
        keyPoints: [
          "数据仓库类比（面试加分点）：情景记忆相当于不可变事件流水表（Event Log），用户画像相当于聚合后的最新状态宽表（Materialized View），前者保追溯，后者保高效读取与一致性。",
          "画像抽取防幻觉三招：要求模型同时输出 `evidence_quote`（原文依据）、`confidence`（置信度，低于 0.8 仅暂存观察不覆写）和 `explicit_vs_inferred`（用户明说权重高于隐式推断）。",
          "时间绝对化改写：情景抽取时必须把会话日期作为参考锚点，将用户说的“下周五去北京”改写为“2026-10-23 计划去北京”，否则跨月召回后时间信息完全失效。",
          "下游透传安全边界：把用户画像传给下游预订/推荐 Tool 时，应由系统代码从可信存储直接注入固定参数（如 `user_id`、会员等级），避免模型在传递过程中篡改或伪造。"
        ],
        followUps: [
          "异步写入还没完成，用户马上紧接着下一轮就问“我刚刚说我喜欢靠窗你记住了吗”怎么办：当前会话内靠 L1 Redis 工作记忆兜底，异步写完后立即失效/刷新画像缓存，保证会话内强一致、跨会话最终一致。",
          "画像字段越来越多怎么避免 Prompt 膨胀：按场景分域加载画像（基础属性常驻 + 垂类偏好如出行/编程按当前任务意图动态挂载）。"
        ],
        pitfalls: [
          "在同步对话主链路里串行跑记忆抽取和向量入库，把单轮响应时间活生生拉长 2-3 秒。",
          "让一个大 Prompt 同时输出回复、抽画像、抽情景记忆，导致主回复质量下降、JSON 解析经常失败且难以独立评测调优。"
        ],
        codeOrDiagram: `异步记忆提炼与画像透传链路：
[主对话链路] ──► 实时读写 L1 Redis (会话内强一致) ──► 立刻流式回复用户
     │
     └─ (MQ 异步投递对话切片) ─► [Extractor Worker]
           ├─ Prompt A (画像差分): 旧画像JSON + 对话 -> Patch{op, field, val, conf, quote}
           │      └─► 冲突检测 + 乐观锁更新 [PG 画像表] ─► 刷新缓存
           └─ Prompt B (情景抽取): 对话 + 基准日期 -> 原子事件(绝对时间+主语消歧)
                  └─► 语义去重 ─► 写入 [向量库]`
      }
    },
    {
      id: "agent-arch-19",
      topicId: "agent-arch",
      subtopic: "记忆冲突检测与召回治理",
      question: "结构化用户画像冲突（如北京搬到上海）与非结构化情景记忆冲突分别如何检测与消解？事实缺少明确时间描述时模型如何判断哪条更新？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-22"],
      answer: {
        directAnswer: "记忆冲突应坚持写入期前置消解为主、召回期元数据仲裁为辅。像北京搬到上海的结构化画像冲突，按单值 Schema 直接覆写并将旧值归档历史；非结构化情景记忆在入库前检索 Top-5 相似记录，用 NLI 或小模型判定新增/更新/标废（Supersede）；文本缺时间描述时，靠系统强制记录的双时间轴元数据与来源权重仲裁。",
        steps: [
          "结构化用户画像冲突（北京 -> 上海）：首先在 Schema 层定义字段基数——`current_city` 是互斥单值（Cardinality=1），`visited_cities` 是多值集合。新抽取出 `current_city=上海` 时，无需模糊猜测，直接触发规则校验：若新置信度达标，原地更新 `current_city=上海`，同时把 `北京` 写入 `city_history` 或历史快照表（保留“以前住过北京”的真实经历，而非物理抹杀）。",
          "非结构化情景记忆冲突检测（能否在交给主模型前判断）：能，而且强烈建议在写入期（Write-time）就做前置消解，而不是把 10 条打架的记忆全丢给在线主模型临场猜。具体做法：新记忆入库前先用向量检索库里最相似的 Top-5 已有活跃记忆，交由轻量裁判（NLI 矛盾检测模型或小 LLM）判定四类关系——`NOOP`（重复）、`ADD`（新增）、`UPDATE`（融合补全）、`CONFLICT/SUPERSEDE`（矛盾，将旧记忆标 `is_active=false, valid_to=now`，新记忆挂 `supersedes_id` 指向旧记录）。",
          "召回期二次防护（针对历史遗留冲突）：在线召回只查 `is_active=true` 的记忆；若因并发或隐式语义仍召回 10 条存在潜在矛盾的片段，可在 Rerank 后用极轻量的规则/NLI 过滤器识别实体属性冲突对，优先保留更新时间晚、置信度高的一条，或仅在无法确定时将带时间标签的两条并列交给主模型并指示“以较新录入时间为准，必要时向用户确认”。",
          "事实缺少明确时间描述时如何判断哪条更新：绝不能依赖文本里有没有写“2026年”！每条记忆入库时由系统强制附加不可伪造的元数据：`created_at`（会话发生/录入时间戳）、`source_type`（用户明说 > 工具核验 > 模型推断）、`confirmation_count`（被重复印证次数）。文本无时间描述时，在注入 Prompt 前统一由系统显式格式化为 `[记录于 2026-09-12 | 用户自述] ...`，模型据此即可确定性地以更新的记录为准。"
        ],
        example: "在腾讯侧对话助手的记忆重构中，早期把所有历史记忆原样灌进向量库，用户搬家或换工作后经常出现“北京和上海同时被召回导致推荐错乱”。改用“画像单值字段版本覆写 + 情景记忆写入期 Top-5 冲突检测（Mem0 式 ADD/UPDATE/SUPERSEDE）+ 强制注入系统 `created_at` 元数据前缀”后，记忆自相矛盾率从 18% 降至 1.5%，在线主模型不再浪费 Token 做冲突推理。"
      },
      knowledgePoints: {
        summary: "结构化冲突靠 Schema 单值覆写+历史归档；非结构化冲突靠写入期 Top-5 裁判标废（Supersede）；无文本时间靠系统强制双时间轴元数据仲裁。",
        keyPoints: [
          "双时间模型（Bi-temporal Model，如 Zep/Graphiti 思想）：区分 `event_time`（事件实际发生时间，如“去年毕业”）和 `ingestion_time`（系统记录时间），哪怕缺失 `event_time`，`ingestion_time` 也永远存在且单调递增。",
          "为什么写入期消解优于召回期让主模型消解：写入是异步低频操作，可以用专用校验链路把库洗干净；在线召回是高频强延迟敏感路径，把脏数据丢给主模型既烧 Token 又容易受位置偏差误导。",
          "“软删除/版本链”优于物理删除：把旧记忆标记 `valid_to` 和 `superseded_by` 而非直接删行，既避免在线召回干扰，又能回答“我以前住哪”这类历史回溯问题。",
          "反事实/临时性语句防误覆盖：用户说“我下周去上海出差三天”不应覆盖 `current_city=北京`，抽取 Prompt 必须严格区分“永久状态变更（搬家/离职）”与“临时行程”。"
        ],
        followUps: [
          "如果两条记忆录入时间只差几分钟但互相矛盾怎么办（如用户反复改主意）：给同一会话内的显式纠错词（“不对/改一下/其实我住在...”）打高优先级标记，并在会话结束时合并同一主题的多条变更只落最终态。",
          "NLI 模型和 LLM 裁判做冲突检测怎么选：NLI（如 DeBERTa-NLI）延迟极低（~15ms）适合高吞吐粗筛是否矛盾，但细粒度实体归因和更新合并仍需小参数 LLM 完成，生产上常组合使用。"
        ],
        pitfalls: [
          "只说“靠时间排序”，却没区分“事件时间 vs 录入时间”，被追问“如果两句话都没提时间怎么办”立刻卡壳。",
          "把 10 条冲突记忆不加过滤全喂给在线主模型让它“自己判断”，忽略了上下文污染、Token 翻倍和模型盲信靠后位置的问题。"
        ],
        codeOrDiagram: `写入期非结构化冲突消解流程（Mem0 / Bi-temporal 范式）：
新抽取事实 F_new (附带 system.ingested_at, source=user_explicit)
       │
       ▼ 向量检索已有 active 记忆 Top-5
[冲突裁判: NLI初筛 + 小LLM归类]
   ├─ 无关 ──► ADD (is_active=true, valid_from=now)
   ├─ 重复 ──► NOOP (仅刷新 last_confirmed_at 与频次)
   ├─ 补充 ──► UPDATE (合并生成更完整事实，旧版归档)
   └─ 矛盾 ──► SUPERSEDE (旧记录设 is_active=false, valid_to=now;
                          新记录设 supersedes_id=old.id)

在线召回注入格式（缺失文本时间也能仲裁）：
- [2026-03-01 | 历史归档] 曾居住于北京
- [2026-09-15 | 当前生效 | 用户明说] 现已搬至上海工作`
      }
    },
    {
      id: "agent-arch-20",
      topicId: "agent-arch",
      subtopic: "记忆冲突检测与召回治理",
      question: "长期记忆应该每轮强制检索还是由模型按需调用？召回条数、Token 开销控制及超上下文窗口时的裁剪策略如何设计？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-22"],
      answer: {
        directAnswer: "最佳策略是“基础画像常驻 + 轻量门控路由按需检索 + 模型搜索工具兜底”的混合方案：避免每轮空查带噪音，也防止弱模型漏查。线上召回经重排和相似度底线过滤后严格收敛在 Top 3-5 条（1,000 Token 内）；超窗时按槽位硬配额、语义加时间衰减综合分和 MMR 去重逐级裁剪。",
        steps: [
          "每轮强制检索 vs 模型按需检索（Tool-based Retrieval）对比：1）每轮必查——优点是召回稳、零漏查、不增加额外 LLM 往返步数；缺点是寒暄/纯代码题也在空查，增加 50-150ms 检索延迟并向 Prompt 注入低相关噪音导致注意力分散。2）模型按需调 `search_memory` Tool——优点是按需触发、Token 干净、模型还能自主构造高质量检索词；缺点是多一次模型往返（TTFT 翻倍）且弱模型经常“忘了查”导致答非所问。",
          "最优折中方案（混合触发）：1）基础用户画像（< 200 Token）每轮确定性注入；2）前置轻量 Router/分类器（规则 + 极小模型，< 20ms）判断当前 Query 是否依赖个人历史（含指代词、偏好咨询、跨期延续任务），命中才触发自动向量检索，并设相似度底线（如 score < 0.65 直接丢弃不注入）；3）同时保留 `recall_memory` 工具作为兜底，供深度多步推理时模型主动深挖。",
          "召回条数与 Token 开销治理：不要把粗排的 10-20 条全塞给主模型——粗排 Top-20 -> Rerank/时间衰减打分 -> 过滤低分与重复 -> 最终仅保留 Top 3-5 条注入（通常占 500-1,200 Token）。把 10 条未去重记忆直接丢给主模型不仅每轮多烧 2,000+ Token（长对话 20 轮就是 4 万 Token 额外账单），还会显著拉低主指令遵循率。",
          "召回内容超过上下文预算的四级裁剪策略：1）Token 硬预算分槽（如记忆区固定上限 1,500 Token，绝不挤占 System Prompt 和最近 3 轮对话）；2）综合排序截断——按 `Score = α·语义相关性 + β·时间新鲜度 + γ·记忆重要度` 排序贪心装包；3）MMR（最大边际相关性）去重——踢掉语义高度重合的冗余片段；4）超长单条记忆做 Query-focused 摘要压缩或回退为标题索引让模型按需展开。"
        ],
        example: "我们将原系统的“每轮无条件召回 Top-10 情景记忆”改造为“画像常驻(180 tok) + 轻量门控路由 + 精排 Top-4(上限 1,000 tok) + MMR 去重”，每轮记忆 Token 开销下降 68%，寒暄类请求 P50 延迟降低 120ms，同时因去除了无关噪音，端到端问答满意度反而提升了 7.4%。"
      },
      knowledgePoints: {
        summary: "记忆召回最佳实践：基础画像常驻 + 门控自动粗查（Top 3-5、设底线阈值）+ 按需工具深挖；超窗时严格按槽位预算、综合分和 MMR 裁剪。",
        keyPoints: [
          "为什么不能把所有召回结果交给主模型去筛：在多轮对话中，上下文里的历史记忆会随每轮对话被重复 Prefill；如果每轮动态变动的记忆块过大，还会持续破坏 KV Cache 或拉高 TTFT。",
          "综合排序打分公式（Memory Ranking）：不能只看向量相似度，必须融合时间衰减（`exp(-λ·Δt)`）、记忆重要度/显式程度和最近命中频次，避免三年前的旧事件压过昨天的近事。",
          "上下文 Token 预算分配模型（Context Budget Allocation）：为 System、User Profile、Retrieved Memory、Recent Turns、Tool Output 分别划定硬上限与弹性配额，超窗时按优先级逐级淘汰，优先保 System 和最新一轮输入。",
          "如果重新设计记忆冲突与召回架构的完整答案：写入期做异步抽取 + Top-5 冲突标废（保库干净），读取期做门控路由 + 精排 Top-4 + 预算裁剪（保窗干净），彻底把脏活从在线主模型里剥离出去。"
        ],
        followUps: [
          "门控路由器把该查记忆的 Query 误判为不需要查怎么兜底：路由阈值偏宽松（宁可少量误召靠相似度阈值过滤），同时给主模型暴露 `search_memory` 工具，当模型发现缺少用户背景时可主动补查。",
          "同一会话里每轮都重新检索记忆并修改 System Prompt 里的记忆块，会影响 KV Cache 吗：会！优化做法是把稳定画像放头部常驻，把本轮动态召回的记忆作为当前 User Message 的前置上下文片段附加在尾部，绝不改动历史前缀。"
        ],
        pitfalls: [
          "被问“每轮查还是按需查”时非黑即白地站一边，没有讲清两者的延迟/漏召回/噪音权衡以及混合方案。",
          "超上下文窗口时只答“直接截断字符串末尾”，既可能切断 JSON/语义，又没有做相关性重排和 MMR 去重。"
        ],
        codeOrDiagram: `记忆召回混合架构与超窗裁剪管道：
User Query
   │
   ├─► [常驻头] 基础用户画像 (<=200 tok, 确定性直读)
   │
   └─► [门控路由 <20ms] ─(不需要历史)─► 直接进主模型 (保留 search_memory 兜底)
            │ (需要历史)
            ▼
       向量+BM25 粗排 Top-20 (仅查 is_active=true)
            │
            ▼
       综合重排 (相关性 + 时间衰减 + 重要度) + 阈值过滤 (>=0.65)
            │
            ▼
       MMR 去重 + Token 硬预算装包 (Top 3-5, <=1000 tok) ─► 附加至当轮输入`
      }
    },
    {
      id: "agent-arch-21",
      topicId: "agent-arch",
      subtopic: "输入校验、参数补全与确定性保障",
      question: "当用户输入残缺信息或无法唯一确定目标资源时，Agent 如何做参数校验、补全与消歧？哪些高风险参数必须人工确认？",
      difficulty: "medium",
      tracks: ["agent", "backend", "qa"],
      postIds: ["xhs-13", "xhs-17"],
      answer: {
        directAnswer: "面对残缺输入，Agent 必须执行“Schema 校验 -> 分层静默补全 -> 歧义反问或高危必确认”流程，绝不让模型猜参数执行写操作。只读缺失参数可按会话上文、用户画像和默认值补全并回显假设；多资源歧义时列出 Top-3 候选请用户点选；凡涉及资金支付、生产变更、删除和外发通知的参数必须人工确认。",
        steps: [
          "参数校验与三级补全策略：工具执行前由代码层校验必填槽位与合法取值；缺失非高危参数按优先级尝试补全——1）从当前会话历史提取（如上文刚提过的项目名/日期）；2）从用户画像或租户配置拉取（如默认出发城市、默认测试环境）；3）从业务配置表查安全默认值（如分页默认 20 条、时间范围默认近 1 小时）。补全后应在回复中显式回显假设，方便用户纠偏。",
          "残缺信息无法唯一确定资源时的消歧策略（如用户只说“帮我查订单服务日志”，但线上有 `order-api`、`order-worker`、`order-gray` 三个服务）：1）先调只读检索工具做模糊匹配；2）若 Top-1 置信度极高且结合上下文（如刚讨论过灰度）可唯一锁定且为只读操作，可先查询并注明“默认查了 `order-gray`，如需其他请告知”；3）若为写操作或候选分差接近，严禁模型自行挑一个蒙混过关，必须暂停并返回带区分维度（环境/负责人/最近更新时间）的结构化候选列表请用户确认。",
          "必须人工确认的五大高风险参数边界：1）资金与交易类（金额、收款方、具体航班/酒店/外卖订单确认）；2）生产变更与破坏性操作（发布版本号、目标集群/环境、DROP/DELETE 条件、回滚目标）；3）权限与外部触达（接收短信/邮件的外部联系人清单、对外发布内容）；4）覆盖与不可逆参数（清空缓存键前缀、覆盖已有文件）；5）超预设自动执行阈值的参数（如旅游自动预订超过预算上限或时间窗）。"
        ],
        example: "在美团测试与旅游预订双场景中，用户说“帮我订明天去杭州的酒店”，缺失入离店精确天数、预算、区域与酒店名：Agent 先从画像补全“偏爱西湖区四星以上、预算 600 内”，自动调用只读检索筛出 3 家高分且有房候选并展示含总价和退改规则的卡片，绝不替用户直接锁单，直到用户选定具体房型点击确认才触发下单与短信通知。"
      },
      knowledgePoints: {
        summary: "残缺输入治理原则：低风险读操作可“显式假设+自动补全”，写操作与多候选歧义必须“停下来给选项让用户拍板”，绝不让模型猜参数执行。",
        keyPoints: [
          "为什么参数校验不能只靠 Prompt：模型面对必填参数缺失时有强烈的“讨好型补全幻觉”（如编造一个 `env=prod` 或 `user_id=123`），必须在 Tool Schema 和服务端代码做强校验并拒绝占位符值。",
          "只读消歧 vs 写入消歧的不对称策略：只读查错顶多浪费一次查询，容错度高，可对 Top-1 做显式假设先查或并发查 Top-2 汇总；写入操作一旦选错目标资源（如把测试操作打到生产库）后果灾难，必须 100% 唯一确认。",
          "结构化反问（Elicitation）设计：一次追问合并收集所有缺失必填项，避免像挤牙膏一样一问一答折腾用户 5 轮；同时给出带编号的选项降低用户输入成本。",
          "自动完成条件的契约化（如旅游预订题）：如果题目要求满足条件自动预订，必须在系统层把自动条件写成确定性规则断言（如 `price <= budget && rating >= 4.5 && refundable == true`），不满足任一条即降级为人工确认。"
        ],
        followUps: [
          "如果用户明确说“你帮我看着选就行”，写操作还要确认吗：针对高风险或资金交易仍需最后一步摘要确认（或走用户预先签授权的硬额度白名单，如免密 <= 200 元），在代码层保留风控底线。",
          "怎么防止模型在多次追问中把前面用户已给的参数弄丢：用结构化的 Slot State（槽位表单对象）持久保存已收集的合法参数，每轮增量填充，校验全部槽位齐备后再放行工具调用。"
        ],
        pitfalls: [
          "认为“只要模型足够强就能自动猜出用户想要哪个资源”，忽视了线上误删/错单/发错环境的致命事故风险。",
          "反问用户时只说“信息不全请补充”，不告诉用户具体缺哪几个字段、也不列出查到的候选资源，交互体验极差。"
        ],
        codeOrDiagram: `参数校验、补全与消歧决策流：
User Input ─► 槽位抽取 ─► Schema 校验
                            │
              ┌─────────────┴─────────────┐
         槽位完整                     存在缺失/歧义
              │                           │
              ▼                 ┌─────────┴─────────┐
       [风险分级判断]         只读低风险           高风险/多候选歧义
       ├─ Read -> 直接执行    ├─ 上下文/画像/默认补全 └─ 挂起 Loop
       └─ Write -> 人工确认   └─ 执行并显式回显假设     返回 Top-3 候选卡片
                                                      + 缺失槽位清单请确认`
      }
    },
    {
      id: "agent-arch-22",
      topicId: "agent-arch",
      subtopic: "输入校验、参数补全与确定性保障",
      question: "两个 QA 同时输入相同查询时，Agent 输出报告是否一致？面对外部环境与参数动态变化，如何兼顾结果可复现性与数据时效性？",
      difficulty: "medium",
      tracks: ["agent", "backend", "qa"],
      postIds: ["xhs-13"],
      answer: {
        directAnswer: "默认情况下两个 QA 同查询的报告不完全一致，根因在于模型推理随机性（哪怕 temp=0 仍有批处理浮点波动）和外部实时数据/权限漂移。工程上应追求“口径与核心结论一致”：固定 Workflow 取数并用代码算指标，结合短时间窗 Singleflight 快照复用，同时在报告中显式绑定环境指纹与闭区间采样时间。",
        steps: [
          "剖析不一致的两大来源：1）LLM 内部随机性——`temperature > 0`、`top_p` 采样、推理集群动态批处理浮点误差，以及自主 Agent 选工具顺序不同导致上下文差异；2）外部环境漂移——两个 QA 虽然查同一任务，但测试环境数据实时写入、下游依赖接口抖动、灰度开关或两人的数据权限不同，拉回来的工具原始数据本就不一致。",
          "保障报告核心结论一致性的工程手段：1）推理与流程收敛——核心分析链路用固定 Workflow 锁死取数步骤和计算逻辑（统计指标交由代码/SQL 算而非 LLM 心算），模型设 `temperature=0` + `seed` 并强制结构化输出模板（JSON/固定 Markdown 章节）；2）同查询防抖与共享快照——对相同查询签名 `(normalized_query, env, time_bucket, user_role)` 在短时间窗（如 30s-5min）内复用同一份数据快照或报告缓存，两个 QA 同时查直接命中同一快照，既保证一致又省算力。",
          "应对外部环境与参数变化的治本方案：1）显式绑定执行上下文（Execution Snapshot）——每次测试任务记录并回显完整环境指纹（`env_id`、代码 commit/镜像版本、时间窗、关键配置参数和依赖服务状态），绝不在报告里隐瞒环境前提；2）区分静态基线与动态实时数据——基线回归用固定数据集/Mock/沙箱快照保证 100% 可复现，线上巡检则在报告抬头强标注数据采集时间戳与异常波动提示；3）幂等与重试隔离——针对外部接口偶发抖动做指数重试与健康预检，将“环境故障导致的失败”与“业务真实 Bug”明确分类，避免误报。"
        ],
        example: "在美团测试分析 Agent 中，两个 QA 间隔 10 秒查同一版本压测报告，早期因模型自由发挥且监控指标实时滚动导致给出两份结论矛盾的报告。重构为“Workflow 固定拉取闭区间 `[t_start, t_end]` 指标快照 + Python 代码计算 P99/错误率 Diff + 模板化生成报告 + 3 分钟内同参数复用报告快照”后，同批次核心结论一致率达到 100%，排查环境变化引起的误报下降 75%。"
      },
      knowledgePoints: {
        summary: "LLM 无法天然逐字一致，但工程上必须做到“数据口径与核心结论一致”：固定 Workflow + 代码算指标 + 闭区间环境快照 + 显式标注版本与时间戳。",
        keyPoints: [
          "即使 `temperature=0` 也不能保证 100% 逐字一致：现代推理引擎（vLLM/SGLang）的连续批处理（Continuous Batching）、GPU 矩阵乘浮点归约顺序和 MoE 专家负载均衡都会引入极小非确定性，因此不能把一致性寄托在单一 `temperature=0` 参数上。",
          "把不确定性关进笼子：一切可计算的数值汇总、同比环比、阈值判定必须由确定性代码/SQL 完成，LLM 只负责基于固定结构化事实做归纳解释。",
          "测试任务可复现性的“三固定”原则：固定输入数据快照（固定时间闭区间而非滑动“最近5分钟”）、固定被测版本指纹、固定外部依赖状态（必要时录制回放 Mock）。",
          "单飞合并（Singleflight）优化：两个 QA 在同一秒发起完全相同的重型查询，后端可用 Singleflight 合并为一次执行并将同一份结果广播给双方，既消除并发漂移又省一半成本。"
        ],
        followUps: [
          "两个 QA 权限不同时，能直接共享同一份缓存报告吗：绝不能！缓存 Key 必须包含权限范围/租户标识，否则会导致敏感测试数据越权泄露。",
          "如果外部环境参数确实变了导致两次结果不同，怎么帮 QA 快速定位为什么变了：在报告里提供“与上次执行的环境 Diff”模块（如镜像版本变更、配置开关变更、依赖接口响应变慢），把隐性环境漂移显性化。"
        ],
        pitfalls: [
          "简单回答“设 `temperature=0` 就完全一致了”，暴露出既不懂 GPU 推理底层非确定性，又没考虑外部数据实时变化和权限差异。",
          "直接把“不一致”甩锅给“大模型天生有随机性”，没有给出 Workflow 固定取数、快照复用和环境指纹等工程治理方案。"
        ],
        codeOrDiagram: `高一致性报告生成与环境快照架构：
QA-1 & QA-2 同查询 ─► Cache Key = hash(query, env_id, [t1, t2], role_scope)
                            │
                   [Singleflight 合并]
                            ▼
    ┌───────────────────────────────────────────────────┐
    │ 1. 环境指纹采集: env, git_sha, config_ver, ts_range │
    │ 2. 固定 Workflow 取数 + 代码确定性计算核心指标         │
    │ 3. LLM (temp=0 + 固定模板) 仅做根因归类与文字阐述     │
    │ 4. 报告落库附带 Snapshot ID，支持历史 Diff 与复现      │
    └───────────────────────────────────────────────────┘`
      }
    },
    {
      id: "agent-arch-23",
      topicId: "agent-arch",
      subtopic: "Coding Agent 端到端链路",
      question: "使用 Claude Code 或 Codex 类 Coding Agent 时，从用户输入 Prompt 按下回车到最终结果呈现在屏幕，完整链路经历哪些步骤？它如何高效读取并定位代码库相关文件？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-14", "xhs-19"],
      answer: {
        directAnswer: "从回车到屏幕渲染，Coding Agent 会跑完“本地 Harness 装配上下文 -> SSE 流式推理与 TUI 实时渲染 -> 权限校验与沙箱工具循环 -> 客观验证收尾”的端到端链路。定位代码库文件时，主流产品优先采用“目录概览 -> Ripgrep/Glob/LSP 代理式精搜 -> 按行切片渐进读取 -> 沿调用链扩展”的漏斗法，比全库向量 RAG 更精准且零滞后。",
        steps: [
          "按下回车到首轮请求发出（Client Harness 装配阶段）：1）解析用户输入（处理 `@file` 引用、斜杠命令与粘贴内容）；2）装配分层上下文——固定 System Prompt + 项目规范文件（如 `CLAUDE.md`/`AGENTS.md`）+ Git 状态/目录环境 + 可用 Tool/Skill 元数据目录 + 历史会话（超水位则先触发 Compaction）；3）本地鉴权并向 Model Gateway 发起带 Prompt Caching 标记的 SSE 流式请求。",
          "流式推理、工具循环与权限护栏（Core Loop 阶段）：4）LLM 边流式吐出思考过程/文本，CLI 的 TUI（如 Ink/React）边增量渲染 Markdown 与代码高亮；5）当模型输出 `tool_use`（如 `grep/read/edit/bash`），Harness 拦截并经权限策略引擎校验——只读工具放行，写文件或高危 Shell 命令挂起弹交互确认框或路由至 Sandbox 容器执行；6）执行结果经脱敏与大输出裁剪（超长日志落盘）回填为 `tool_result`，继续下一轮推理直至模型完成修改并跑通编译/单测验证。",
          "大型代码库读取与相关文件定位（四步漏斗法）：1）全局地图——先读 `README/package.json/CLAUDE.md` 与浅层目录树建立架构心智；2）Agentic 精准检索——用 `glob` 按文件名模式、`rg (ripgrep)` 按报错信息/接口路由/核心符号名毫秒级定位候选文件（也可结合 LSP `go-to-definition`/`find-references` 或 AST RepoMap 做符号图谱跳转）；3）按需切片精读——绝不整文件硬塞，按行号范围（`offset + limit`）只读目标函数与上下文；4）沿依赖链闭环确认——顺着 import、调用方和对应单测文件逐跳验证，大范围探索还可派发只读 SubAgent 隔离消化噪音后返回精确文件路径与行号。"
        ],
        example: "在一个 30 万行代码的 Monorepo 里修一个鉴权 Bug，Claude Code 按回车后先用 1 次 `rg` 搜到报错文案定位到中间件第 142 行，再用 `read` 读 80 行切片，顺着 import 查到 token 校验函数与对应测试文件，整个定位阶段只消耗了不到 6,000 Token 且零向量索引漂移，修改后自动跑目标单测通过并渲染彩色 Diff 到终端。"
      },
      knowledgePoints: {
        summary: "Coding Agent 全链路 = 本地 Harness 装配 + SSE 流式渲染 + 权限/沙箱受控工具循环；定位代码优先靠“目录概览 + Ripgrep/Glob/LSP 代理式精搜 + 按行切片”，而非粗暴全库 RAG。",
        keyPoints: [
          "为什么现代 Coding Agent 偏爱 Agentic Search（rg/glob/LSP）胜过传统向量 RAG：代码对精确符号名、字面报错和调用链极度敏感，向量检索容易“语义似是而非但符号不对”，且代码高频修改时向量索引极易陈旧滞后；Ripgrep 零索引、100% 实时且模型极其擅长迭代改写正则词。",
          "局部编辑优于整文件重写：写代码工具普遍采用基于唯一上下文锚点的 `Edit/Patch`（替换局部 diff 块）而非整文件 `Write`，大幅减少输出 Token、降低写漏概率并便于终端展示清晰 Diff。",
          "终端渲染与中断体验（UX 细节）：流式输出期间支持用户随时 `Ctrl+C` 中断或插队输入纠偏指令，且每次修改前后可记录快照（Git/Checkpoint）支持一键回滚。",
          "AST / RepoMap 补充手段（如 Aider）：对超大型仓库，可通过 Tree-sitter 提取文件级类/函数签名图谱并用 PageRank 筛选高权重骨架，帮助模型在首次读取前就看清全局接口。"
        ],
        followUps: [
          "代码库特别大（如百万行 C++）时纯 Ripgrep 会搜出上千条匹配怎么办：先限定子目录和文件后缀，按高频符号特征二次过滤，或者结合 LSP / 代码图索引（如 Zoekt/SCIP）精确查定义与引用，并把结果截断只返回前 50 条命中文件路径。",
          "按下回车到看到第一个字（TTFT）慢，通常卡在全链路的哪几步：1）本地装配时跑了慢命令（如大仓库 `git status`）；2）Prompt 前缀变动导致服务端 KV Cache 未命中全量重算 Prefill；3）Thinking 模型内部推理 Token 过长才开始输出可见文本。"
        ],
        pitfalls: [
          "回答全链路时跳过本地 Harness 装配、权限审批、沙箱隔离和 TUI 流式渲染，只干巴巴背一句“调大模型再调工具”，在 AI Coding 面试中属于典型挂点。",
          "一问代码库定位就只答“把所有代码切块存进向量数据库做 RAG”，完全不了解当前主流 Coding Agent（Claude Code/Codex）的 Agentic Search 范式。"
        ],
        codeOrDiagram: `Coding Agent 端到端链路 (回车 -> 屏幕渲染)：
[回车输入] ─► [Harness 装配: System + CLAUDE.md + History + Tools + Cache断点]
                    │
                    ▼ (SSE 流式推理)
              [LLM 推理引擎] ──流式文本/思考──► [TUI 增量渲染 Markdown/Diff]
                    │ (tool_use)
                    ▼
              [权限策略引擎] ─(写/高危命令)─► [人工审批弹窗 / Sandbox 隔离]
                    │ (放行)
                    ▼
              [代码定位漏斗: Glob/rg/LSP ─► 按行切片Read ─► Patch Edit ─► 跑单测]
                    │ (结果裁剪回填)
                    └───────────────► 下一轮 Loop，直至验证通过渲染终态`
      }
    },
    {
      id: "agent-arch-24",
      topicId: "agent-arch",
      subtopic: "Multi-Agent 与 Deep Agent 架构",
      question: "什么时候该用 Multi-Agent 而非 Single-Agent？SubAgent 如何隔离上下文与通信？Deep Agent 与普通 ReAct Agent 的本质区别是什么？",
      difficulty: "high",
      tracks: ["agent", "backend"],
      postIds: ["xhs-14", "xhs-19"],
      answer: {
        directAnswer: "默认先用 Single-Agent，只有遇到上下文污染严重、子任务可并行提速或需隔离权限与对抗审查时才上 Multi-Agent。SubAgent 靠独立干净上下文工作，主从间只传精炼 Task Brief 和产物路径。Deep Agent 的“Deep”指长程执行深度：在普通 ReAct 上补齐显式规划、文件系统外置上下文、SubAgent 隔离与沙箱审批。",
        steps: [
          "Single-Agent vs Multi-Agent 的选型判据：能用单 Agent + 工具/Skill 搞定的绝不强拆多 Agent（多 Agent 会带来显著的协调开销、信息损耗和调试复杂度）。真正需要 Multi-Agent 的四大信号：1）上下文隔离刚需（搜索 40 个文件找线索，若在主线程跑会把主上下文污染爆掉）；2）独立子任务并发提速（同时调研 5 个模块或并发跑安全+性能+规范三路审查）；3）权限与安全边界隔离（只读调研 SubAgent 与可写变更 Agent 权限分离）；4）独立对抗校验（Writer 与无偏见的 Reviewer 分离，消除自我确认偏见）。",
          "Harness 中 SubAgent 的隔离与通信设计：1）生命周期与上下文——SubAgent 启动时拥有全新干净上下文、专属精简工具集和独立步数/Token 预算，用完即销毁；2）通信协议——采用“Hub-and-Spoke（主从星型）”或“共享黑板/文件件交换（Artifact Passing）”，主 Agent 只下发精炼 Task Brief 与目标文件指针，SubAgent 只返回结构化 Summary + 产物路径，避免通过自然语言聊天传大段原始数据；3）防失控——主 Agent 控制最大并发与嵌套深度（通常禁止 SubAgent 无限套娃），单 Worker 死循环超时由主控回收兜底。",
          "Deep Agent 与普通 Agent 的本质区别：普通 ReAct Agent 是靠短周期 `Thought -> Action -> Observation` 解决几步内的简单任务，所有信息都挤在内存对话历史里；Deep Agent（如通用长程代理理念及 LangChain Deep Agents 架构）的“Deep”不指盲目堆推理 Token，而是指长任务执行深度与工程完备度——显式任务拆解与动态重规划（Todo/Plan）、把大体积中间产物卸载到文件系统/外部工作区、用 SubAgent 隔离重型子任务、叠加跨会话长期记忆、隔离沙箱执行与关键节点 HITL 审批。"
        ],
        example: "在一个大型代码库重构任务中，单 Agent 刚读完 12 个依赖文件上下文就飙到 11 万 Token、开始遗忘初始需求；改为 Deep Agent 范式后，主 Agent 维护 `plan.md` 任务清单，并发派发 3 个只读 SubAgent 分别梳理前端、后端、DB 依赖并各自输出 500 字结构化报告到工作区，主上下文始终控制在 25K Token 以内，端到端耗时缩短 48%，重构通过率从 52% 提高到 84%。"
      },
      knowledgePoints: {
        summary: "Multi-Agent 的核心红利不是“拟人角色扮演”，而是上下文隔离、并发加速与权限/审查解耦；Deep Agent 的“Deep”在于长周期任务规划、文件化上下文外置与完整 Harness 工程体系。",
        keyPoints: [
          "Multi-Agent 常见三种通信拓扑：1）Orchestrator-Workers（主控派发汇总，最可控、生产最常用）；2）Handoff/Swarm（带状态交接棒接力，适合多阶段客服/流程）；3）Shared State / Blackboard（通过统一状态存储或工作区文件协作，适合研发流水线）。",
          "SubAgent 设计的五大黄金约束：清晰的任务边界与完成定义（DoD）、最小必要工具权限、硬性步数/预算天花板、结构化返回契约、以及可追踪的父子 `parent_trace_id` 链路关联。",
          "多 Agent 的隐形成本（Telephone Game 信息失真）：主 Agent 没把关键背景写进 Brief 时，SubAgent 会做出局部最优但全局跑偏的决策；且跨 Agent 共享信息若全靠重复塞上下文，总 Token 消耗反而是单 Agent 的数倍。",
          "Deep Agent 核心四大支柱：Planning（显式计划与动态修订）+ Virtual/Real Filesystem（上下文外置与持久化工作区）+ SubAgent Delegation（上下文隔离）+ Sandbox & HITL（安全可控长程运行）。"
        ],
        followUps: [
          "多个 SubAgent 并发修改同一个代码仓库冲突了怎么办：绝不允许多个写 Agent 共享同一工作目录并发改文件！写型 SubAgent 必须各自运行在独立的 `git worktree` 或隔离容器分支中，完成后由主控/合并阶段统一集成并跑冲突检测与回归测试。",
          "SubAgent 执行中途卡住了需要问用户一个问题怎么通信：SubAgent 不应直接乱抢终端输出，而应返回 `BLOCKED / NEED_INPUT` 结构化状态给主协调者，由主控统一汇总后向用户发起结构化提问再恢复。"
        ],
        pitfalls: [
          "盲目迷信 Multi-Agent，把一个 3 步就能完成的工作硬拆成“产品经理 Agent + 架构师 Agent + 程序员 Agent + 测试 Agent”互相闲聊，既慢又贵还全是幻觉。",
          "把 Deep Agent 误解成“开了 Deep Thinking / 推理模型（如 R1/o3）的 Agent”，没答出长周期规划、文件系统外置上下文和子 Agent 隔离等架构特征。"
        ],
        codeOrDiagram: `Deep Agent / 主从 SubAgent 隔离通信架构：
                ┌─────────────── Master Orchestrator ───────────────┐
                │  维护: plan.md (规划) | 精简主上下文 | 全局预算/Trace │
                └──────────┬─────────────────────────────┬──────────┘
            Task Brief + 文件指针                    Task Brief + 文件指针
                           ▼                             ▼
           ┌──────────────────────────┐    ┌──────────────────────────┐
           │ SubAgent A (只读探索)     │    │ SubAgent B (隔离改造)     │
           │ - 独立干净上下文           │    │ - 独立 git worktree 沙箱  │
           │ - 仅限 read/grep 工具      │    │ - 独立单测验证 + 步数上限  │
           └──────────────┬───────────┘    └─────────────┬────────────┘
                          │ 结构化摘要 + 产物路径          │ diff 路径 + 测试报告
                          ▼                              ▼
                      [共享工作区 / Artifact Store / Checkpoint]`
      }
    },
    {
      id: "agent-arch-25",
      topicId: "agent-arch",
      subtopic: "前沿 Harness 与 Coding Agent 运行时",
      question: "前沿 Coding Agent 运行时中，dsh 框架、pi 的 Code Mode 与 Extension API 的核心原理分别是什么？它们如何改变 Agent 与工具交互范式？",
      difficulty: "high",
      tracks: ["agent"],
      postIds: ["xhs-18"],
      answer: {
        directAnswer: "这三项前沿设计共同指向“微内核插件化 + 代码化工具编排”趋势：dsh 基于 Cordis 微内核实现 Loop、工具与路由全插件热插拔；pi 的 Code Mode 让模型一次写出 JS 脚本在 QuickJS 沙箱内并行调多工具并过滤聚合，只回传精炼结果；Extension API 开放热重载 TS 扩展与生命周期 Hook，让 Agent 可自造扩展。",
        steps: [
          "dsh（DeepSeek Harness）微内核框架原理：DeepSeek 开源的编码代理运行时，底层建立在微内核元框架 Cordis 之上，贯彻“Everything as a Plugin”架构——不只是外部工具，连 Agent Loop 本身、Tool Registry、Session 日志存储、Model Router 与前端/CLI 视图全都是松耦合插件，可按依赖注入方式热替换而无需 fork 主干代码，同时原生针对高 KV Cache 前缀命中与模块化长程执行做了深度优化。",
          "pi 的 Code Mode 核心原理：传统 Function Calling 面临“一次调一个工具 -> 等结果 -> 巨量中间数据全灌进上下文 -> 再调下一个”的串行与 Token 税痛点；Code Mode 改为向模型暴露一个沙箱代码执行入口，让模型直接编写一段 JavaScript 代码在内置 QuickJS WebAssembly 沙箱中执行，脚本内部通过 `tools.<name>(...)` 并行调用文件读写、检索及 MCP 工具，并在沙箱内存里完成循环、过滤、聚合，最后只把精炼的最终结果返回给模型上下文，大幅压缩往返轮次和 Token 消耗。",
          "pi 的 Extension API 核心原理：pi 刻意把核心压到极致精简（内置仅 `read/write/edit/bash` 4 个基础工具），把一切差异化能力外移到 `~/.pi/agent/extensions/` 或项目 `.pi/extensions/` 下的 TypeScript 扩展中：支持 `pi.registerTool()` 注册自定义工具（自动透出给模型与 Code Mode）、生命周期事件 Hook（拦截/改写工具调用与 Prompt）、自定义上下文 Compaction 与会话持久化逻辑、以及 `ctx.ui` 定制交互式终端组件；更关键的是支持 `/reload` 即时热重载，形成“缺什么能力就让 Agent 现场写扩展并热加载”的元编程工作流。"
        ],
        example: "在一个需要查询 15 个 MCP 接口、筛出异常服务并汇总排名的任务里，传统 Function Calling 需往返 16 轮且在上下文堆积 4 万 Token 中间 JSON；切到 pi Code Mode 后，模型 1 轮写出 25 行 JS 代码在 QuickJS 沙箱里 `Promise.all` 并发拉取并完成聚合排序，回传上下文仅 600 Token，端到端耗时从 38 秒降到 5 秒。"
      },
      knowledgePoints: {
        summary: "前沿 Harness 两大范式转移：架构上走向“微内核 + 热插拔扩展”（dsh / pi Extension API），工具交互上走向“沙箱脚本化批处理”（pi Code Mode）以消灭多轮上下文膨胀。",
        keyPoints: [
          "Code Mode 的本质价值：大模型在预训练阶段见过的代码量比人工构造的 JSON Tool Call 样本多出数个数量级，用代码表达分支、循环、并发和数据清洗比让模型靠多轮 JSON 往返既省 Token 又更准确。",
          "QuickJS Wasm 沙箱选型巧思：相比拉起整个 Docker 容器，QuickJS WebAssembly 启动在毫秒级、内存占用极低且天然与宿主机文件系统/网络隔离，只通过显式注入的 `tools.*` Host Bridge 暴露受控能力。",
          "微内核（Cordis/dsh）与极简核心（pi）的共同哲学：拒绝像早期重型框架那样把 Prompt、Loop 和记忆写死在黑盒里，而是提供稳定、可拦截、可热替换的生命周期钩子，让 Harness 随模型代际演进而快速演化。",
          "与传统 MCP 的关系：Code Mode 不是抛弃 MCP，而是把 MCP Server 的能力以类型化 JS/TS API 形式挂载进代码沙箱，成为消费大规模 MCP 工具的更优执行层。"
        ],
        followUps: [
          "Code Mode 有哪些潜在风险与局限：1）代码沙箱安全边界与死循环/内存炸弹防护（需在 QuickJS 层配置 CPU 指令配额、内存上限和超时强杀）；2）部分单步简单查询没必要写代码反而多一重开销；3）脚本运行报错时需要把精准行号和异常栈回传给模型修复。",
          "Extension API 热重载在生产多租户环境中怎么控制安全：本地个人 Coding Agent 可直接加载工作区扩展（需首次信任确认），企业团队环境则必须对扩展包做签名校验、权限声明审核与沙箱隔离，防恶意项目自带 `.pi/extensions/` 投毒执行。"
        ],
        pitfalls: [
          "遇到前沿名词（dsh、pi Code Mode、Extension API）完全没听说过还强行瞎编，智谱/头部大模型厂一面非常看重对一线开源 Harness 演进的真实追踪深度。",
          "只知道 Code Mode 是“让模型写代码”，没讲清“QuickJS 沙箱执行 + 沙箱内并行调用 tools 过滤聚合 + 只回传最终结果省 Token”这三个核心机制。"
        ],
        codeOrDiagram: `传统 Function Calling vs pi Code Mode 对比：
[传统 FC]  LLM ─► call_1 ─► 5KB JSON进上下文 ─► LLM ─► call_2 ─► 5KB JSON进上下文 ... (N轮高延迟)

[Code Mode]
  LLM (1轮生成JS脚本)
   │  const [a, b] = await Promise.all([tools.queryA(), tools.queryB()]);
   │  return a.filter(x => x.err).slice(0, 5);
   ▼
[QuickJS Wasm 沙箱 (毫秒启动/无宿主机权限)] ──Bridge──► 本地工具 / MCP Servers
   │
   └─ 仅返回 300B 精炼结果 ──► 回填 LLM 上下文

[dsh / pi 微内核扩展架构]
  极简 Core (Loop事件总线) ◄── 热插拔 Plugins/Extensions (/reload)
     ├─ Tool注册  ├─ 生命周期拦截(前/后置Hook)  ├─ 自定义Compaction  ├─ TUI/Router`
      }
    },
    {
      id: "agent-arch-26",
      topicId: "agent-arch",
      subtopic: "Agent 演进、RSI 与自我进化闭环",
      question: "如何理解 AI Agent 的演进趋势、RSI（递归自我改进）与 Harness2 论文思想？结合 DeepSeek Super Agent 探讨生产级 Agent 从数据到策略上线的进化闭环（以及工程师如何 AI-Native 驾驭 AI）。",
      difficulty: "high",
      tracks: ["agent"],
      postIds: ["xhs-3", "xhs-5", "xhs-16", "xhs-18", "xhs-20"],
      answer: {
        directAnswer: "Agent 正从静态 Prompt/Workflow 迈向强 Harness 与自主进化（RSI）。在冻结模型权重下，Harness² 论文通过任务级 Propose-Probe-Compose 对比试探和跨任务经验库实现双层递归改写脚手架；工业界（如 DeepSeek Super Agent 生态）则靠“全链路轨迹采集 -> 有效反馈清洗 -> Skill/RL 迭代 -> 评测灰度”数据飞轮持续提效。",
        steps: [
          "AI Agent 技术演进四阶段：1）纯文本增强期（CoT/ToT/Few-shot + 基础 RAG）；2）工具与协议标准化期（Function Calling、MCP 统一连接、Skills 沉淀领域 SOP）；3）长程工程 Harness 期（Sandbox、Prefix Caching、SubAgent 隔离、分级记忆、DeepSeek Super Agent / dsh 类高缓存效率微内核架构）；4）自我进化期（Agent 不仅执行任务，还能基于环境反馈自动迭代自己的工具、技能与策略）。",
          "RSI（递归自我改进）与 Harness² 论文核心机制：开放世界 RSI 面临两大难题——测试时没有标准答案（无 Ground-Truth Verifier），且单任务临时补丁难以泛化。Harness²（Google Cloud AI Research & 西北大学）提出在冻结 LLM 权重前提下对外部 Harness 做双层递归进化：1）Task-Level Recursion——采用对比式 `Propose-Probe-Compose` 循环，提出多组 Harness 改动方案，通过探针测试两两对比选出更优改动并组合，摆脱对人工 Oracle 的依赖；2）Harnessing-Level Recursion——将历次有效改动的元经验提炼为可迁移进化库，持续赋能后续未见过的新任务。",
          "工业级 Agent 探索进化闭环（数据 -> 策略 -> 迭代 -> 上线）：1）数据层——全链路无损采集 Trajectory（Prompt、工具调用、报错、用户修改/采纳/放弃等隐式反馈），过滤刷量、误点与上下文污染后的无效反馈；2）归因与策略层——聚类高频失败模式，短平快问题通过改 Skill/工具 Schema/路由规则修复，深层推理短板通过合成 SFT/RLVR 轨迹数据反哺模型微调；3）评测与上线层——先过离线 Golden 评测集与防回归门禁，再走小流量 Shadow/A-B 灰度，用任务完成率、人工改写率、单任务成本三重指标判定放量或回滚。",
          "AI-Native 工程师如何驾驭 AI（人岗匹配题落点）：不是把 AI 当高级搜索引擎一问一答，而是建立“规范先行（Spec/Context Engineering）-> 任务拆解与并行委托 -> 确定性验证门禁（测试/Lint/Review）-> 踩坑沉淀为 Skill/Rule”的工程杠杆，把个人经验复利式固化到工作流中。"
        ],
        example: "在某大厂 Agent 进化流水线中，我们从每日百万级线上轨迹中筛选出“用户手动二次修改生成代码”的高信号隐式负样本，聚类定位出 Top-10 失败根因：其中 70% 通过自动更新 Skill 边界与工具报错提示在 48 小时内上线修复，另外 30% 复杂多步决策难题沉淀为带可验证单测的 RL 训练集，两轮迭代后线上端到端采纳率累计提升 14.6%。"
      },
      knowledgePoints: {
        summary: "模型决定下限，Harness 与数据进化飞轮决定上限；RSI（如 Harness²）通过冻结权重改写外围脚手架实现自进化，工业落地靠“轨迹采集 -> 有效反馈清洗 -> 策略/Skill/RL 迭代 -> 评测灰度”闭环。",
        keyPoints: [
          "为什么当前工程界高度重视“Harness 级进化”而非动辄重新训练模型：改权重周期长、算力贵且容易灾难性遗忘；改写 Harness（Skill、工具封装、上下文压缩策略、路由规则）见效快、可版本回滚且能随新模型发布直接叠加收益。",
          "Harness² 双层递归的关键突破：把“没有标答也能比较优劣（Contrastive Probing）”和“跨任务迁移改进策略（Meta-experience Library）”结合，解决了传统 Self-Refine 只能在单题里打转、换题就失忆的局限。",
          "判断用户反馈有效性的多维信号：显式点赞/踩覆盖率通常不到 5%，高价值信号主要来自隐式行为——代码是否被采纳提交、复制后是否立刻被大幅改写、同一问题是否在 3 分钟内反复追问重试、以及任务是否最终闭环。",
          "DeepSeek Super Agent / 下一代超级代理特征：强调超长上下文与高 Prefix Cache 复用、强原生推理与工具调用融合（RLVR 端到端训练）、结合微内核 Harness（dsh）打通本地/云端沙箱执行复杂长程任务。"
        ],
        followUps: [
          "让 Agent 递归自我改进（RSI）如果改坏了自己的核心 Harness 导致全面退化怎么办：必须引入版本化沙箱隔离与“不可变安全底座（Immutable Core + Verification Gate）”——任何自动改写只能在候选分支执行，必须跑通固定防回归基准测试且不得修改验收器本身，防止 Reward Hacking。",
          "面试官问“你平时怎么驾驭 AI”时怎样回答最有说服力：拿出一个自己真实用 AI 从 0 到 1 交付或重构复杂模块的案例，讲清楚你怎么写上下文文档、怎么设计测试让 AI 自闭环、遇到 AI 幻觉时怎么定位并固化成团队规则/Skill。"
        ],
        pitfalls: [
          "谈 RSI 只泛泛而谈科幻式的“AI 自我意识觉醒”，没有落到 Harness 改写、无 Oracle 对比验证（Propose-Probe-Compose）和防退化安全门禁上。",
          "谈 Agent 进化闭环只讲“收集数据去微调”，忽略了数据清洗、隐式反馈有效性判定、低成本 Harness/Skill 迭代优先于微调，以及灰度回滚机制。"
        ],
        codeOrDiagram: `生产级 Agent 数据与策略进化飞轮 + Harness² 双层 RSI 映射：
[线上运行 Trajectory] ──► 全链路采集 (状态/工具/报错/隐式采纳与改写)
         ▲                                    │
         │                                    ▼ (反馈有效性清洗 & 失败聚类)
  [灰度 A/B 放量/回滚]              ┌─────────┴─────────┐
         ▲                         ▼                   ▼
         │              [快循环: Harness进化]    [慢循环: 模型进化]
  [离线防回归评测门禁] ◄── Skill/Prompt/工具优化   SFT / RLVR 轨迹训练
         ▲                (Harness²: Propose-Probe-Compose
         └───────────────  + 跨任务元经验库，冻结权重持续提效)`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
