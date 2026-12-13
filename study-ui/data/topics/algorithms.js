(function (global) {
  global.STUDY_REGISTER_QUESTIONS([
    {
      id: "algo-01",
      topicId: "algorithms",
      subtopic: "字符串与大数模拟",
      question: "手撕大数相加（LeetCode 415）与大数相乘（LeetCode 43）：给定两个非负整数字符串，不能直接转整型，如何模拟竖式计算？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-2", "hl-5"],
      answer: {
        directAnswer: "这两题都是模拟小学竖式计算。大数相加用双指针从两串末尾往前累加进位并反转，时间 O(max(m,n))；大数相乘直接开 m+n 长度数组，把第 i、j 位乘积累加到 res[i+j+1] 和 res[i+j]，避免逐轮拼串，时间 O(mn)。",
        steps: [
          "大数相加实现：用 i、j 指向两串末尾并维护 carry，循环条件写成 i >= 0 || j >= 0 || carry > 0，把最后一次溢出的进位一并收口，结果存入数组最后反转拼接。",
          "大数相乘落位规律：长度 m 和 n 的两数乘积最多 m+n 位，双层倒序遍历 i、j，算 sum = num1[i]*num2[j] + res[i+j+1]，本位写回 sum % 10，进位累加到 res[i+j] += Math.floor(sum / 10)。",
          "边界与工程细节：乘法先特判任一操作数为 \"0\" 直接返回 \"0\"，收尾跳过数组前导 0；字符转数字统一减 '0' 的 ASCII 码，避免隐式转换和频繁字符串拼接产生的临时对象。"
        ],
        example: "例如 \"99\" × \"99\"：开长 4 的数组 [0,0,0,0]，末位 9×9=81 落到 res[3]=1、res[2]+=8，倒序累算完得到 [9,8,0,1] 直接拼出 \"9801\"；面试加分点是顺带提一句：若面试官追问十万位超大数乘法，可以讲 Karatsuba 分治或 FFT/NTT。"
      },
      knowledgePoints: {
        summary: "大数相加用双指针从末位累加进位 O(max(m,n))；大数相乘开辟 m+n 数组，利用 num1[i]*num2[j] 精准落位到 res[i+j] 与 res[i+j+1]，避免逐轮字符串拼接 O(mn)。",
        keyPoints: [
          "大数相加：双指针 i、j 分别从两串末尾前移，循环条件写 i >= 0 || j >= 0 || carry > 0，把最后一次进位统一收口。",
          "大数相乘：两数长度 m 和 n，乘积最长 m+n 位；倒序遍历 i、j，乘积累加到 res[i+j+1]，本位取 sum % 10，进位累加到 res[i+j] += Math.floor(sum / 10)。",
          "字符转数字用 charCodeAt(i) - 48（或 '0' 相减），避免隐式类型转换开销与 NaN 风险。",
          "结果清洗：乘法先特判任一操作数为 '0' 直接返回 '0'，最后跳过数组前导 0 再拼接字符串。"
        ],
        followUps: [
          "支持负数或小数怎么办：先提取符号位决定做加法还是大数相减（绝对值大的减小的，处理借位）；小数记录小数点总位数，去掉小数点按整数算完再插回。",
          "十万位超大数乘法还能更优吗：可提 Karatsuba 分治 O(n^1.585) 或 FFT/NTT 多项式乘法 O(n log n)。"
        ],
        pitfalls: [
          "乘数为 '0' 时（如 '0' * '9999'）若不特判或未正确去前导 0，容易输出 '0000' 或空串。",
          "用字符串直接做 '+' 拼接在 Java/Go 中会产生大量临时对象，应使用 StringBuilder / byte[] 倒序反转。"
        ],
        codeOrDiagram: `// LeetCode 415: 大数相加 O(max(m,n))
function addStrings(a, b) {
  let i = a.length - 1, j = b.length - 1, carry = 0;
  const res = [];
  while (i >= 0 || j >= 0 || carry > 0) {
    const x = i >= 0 ? a.charCodeAt(i--) - 48 : 0;
    const y = j >= 0 ? b.charCodeAt(j--) - 48 : 0;
    const sum = x + y + carry;
    res.push(sum % 10);
    carry = Math.floor(sum / 10);
  }
  return res.reverse().join("");
}

// LeetCode 43: 大数相乘 O(m*n)
function multiply(num1, num2) {
  if (num1 === "0" || num2 === "0") return "0";
  const m = num1.length, n = num2.length;
  const res = new Array(m + n).fill(0);
  for (let i = m - 1; i >= 0; i--) {
    const x = num1.charCodeAt(i) - 48;
    for (let j = n - 1; j >= 0; j--) {
      const sum = x * (num2.charCodeAt(j) - 48) + res[i + j + 1];
      res[i + j + 1] = sum % 10;
      res[i + j] += Math.floor(sum / 10);
    }
  }
  let start = 0;
  while (start < res.length - 1 && res[start] === 0) start++;
  return res.slice(start).join("");
}`
      }
    },
    {
      id: "algo-02",
      topicId: "algorithms",
      subtopic: "数据结构设计",
      question: "手写 LRU 缓存（LeetCode 146），要求 get 和 put 均为 O(1) 时间复杂度。",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-6"],
      answer: {
        directAnswer: "实现 O(1) 的 LRU 缓存，标准做法是哈希表加带虚拟头尾哨兵的双向链表。哈希表按 key 做 O(1) 定位，双向链表维护访问新旧顺序，支持 O(1) 摘除、头插和尾删；节点同时存 key 和 val，淘汰尾部时才能同步回删哈希表。",
        steps: [
          "数据结构定型：哈希表 Map<key, Node> 做查找，双向链表配 dummy head（最新侧）和 dummy tail（最旧侧）两个哨兵，把空链表和头尾删改的判空边界全部消灭。",
          "封装原子操作：只写 _remove(node) 和 _addFirst(node) 两个辅助方法；get 命中就先摘再头插，put 已存在则更新值并挪到头部，不存在就新建节点头插。",
          "容量淘汰与收口：put 新增节点后检查 map.size > capacity，超容时取 tail.prev 摘除，并用它的 node.key 同步删除哈希表项，全程严格 O(1) 时间、O(capacity) 空间。"
        ],
        example: "比如容量为 2：依次 put(1,A)、put(2,B) 后链表为 [2,1]；接着 get(1) 把 1 挪到表头变成 [1,2]；再 put(3,C) 时直接淘汰 tail.prev 也就是 2 并删 map.delete(2)。面试常顺带问高并发改造，可补充“分段锁（Shard LRU）+ InnoDB 分代 LRU 防全表扫描污染”。"
      },
      knowledgePoints: {
        summary: "用哈希表（O(1) 定位节点）+ 带虚拟头尾哨兵的双向链表（O(1) 摘除与头插、尾删淘汰）组合实现。",
        keyPoints: [
          "为什么必须是双向链表：单链表删除任意命中节点需要找前驱 O(n)，双向链表通过 node.prev / node.next 可 O(1) 摘除。",
          "虚拟头尾节点（dummy head / tail）：彻底消除链表为空、只有一个节点、删除头尾节点时的空指针边界判断。",
          "节点必须同时保存 key 和 val：当缓存满淘汰 tail.prev 时，需要通过 evicted.key 回删哈希表中的条目。",
          "get(key) 命中后把节点移到 head 之后；put(key, val) 若已存在则更新值并移至头部，不存在则新建节点头插，超容时删 tail.prev。"
        ],
        followUps: [
          "高并发下如何实现线程安全 LRU：粗粒度锁（ReentrantLock/synchronized）竞争大；工程上常用分段锁（多 Shard LRU，如 Groupcache/Guava Cache）或近似 LRU（Redis 随机采样淘汰）。",
          "LRU 与 LFU 的区别与缓存污染问题：大批量一次性扫描会冲刷掉 LRU 里的热点数据，可用 LRU-K（如 InnoDB Buffer Pool 分 young/old 两段）或 W-TinyLFU（Caffeine）缓解。"
        ],
        pitfalls: [
          "put 更新已存在的 key 时忘了把节点移到链表头部，或错误地触发了容量淘汰。",
          "双向链表指针修改顺序错误（先覆盖 next 再用旧 next），建议封装 remove(node) 与 addFirst(node) 两个原子辅助方法。"
        ],
        codeOrDiagram: `class Node {
  constructor(k = 0, v = 0) {
    this.key = k; this.val = v;
    this.prev = null; this.next = null;
  }
}

class LRUCache {
  constructor(capacity) {
    this.cap = capacity;
    this.map = new Map();
    this.head = new Node(); // 哨兵头（最新）
    this.tail = new Node(); // 哨兵尾（最旧）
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
  get(key) {
    const node = this.map.get(key);
    if (!node) return -1;
    this._remove(node);
    this._addFirst(node);
    return node.val;
  }
  put(key, value) {
    if (this.map.has(key)) {
      const node = this.map.get(key);
      node.val = value;
      this._remove(node);
      this._addFirst(node);
      return;
    }
    const node = new Node(key, value);
    this.map.set(key, node);
    this._addFirst(node);
    if (this.map.size > this.cap) {
      const old = this.tail.prev;
      this._remove(old);
      this.map.delete(old.key);
    }
  }
}`
      }
    },
    {
      id: "algo-03",
      topicId: "algorithms",
      subtopic: "二叉树与递归",
      question: "手写二叉树的最近公共祖先（LCA，LeetCode 236），并分析时间与空间复杂度。",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-5", "hl-33"],
      answer: {
        directAnswer: "求普通二叉树最近公共祖先，用一趟后序遍历自底向上汇报即可：遇到空节点、p 或 q 直接返回；若左右子树返回值均非空，说明 p、q 分居两侧，当前节点即 LCA；否则透传非空那一侧。时间 O(n)，空间 O(h)。",
        steps: [
          "明确递归语义与终止条件：若 !root || root === p || root === q 直接返回 root；这同时自然覆盖了“p 本身就是 q 的祖先”的情况，先碰到 p 就会直接返回 p。",
          "后序合并左右结果：先递归拿到 left 和 right；若 left && right 说明两边各找到一个目标，当前 root 即最近公共祖先；否则返回 left || right 向上汇报。",
          "复杂度与前提校验：每个节点最多访问一次，时间 O(n)，递归栈空间 O(h)（退化链状最坏 O(n)）；写完主动确认前提——标准 LC 236 默认 p、q 都在树中，若可能不存在则需要完整遍历并额外标记 foundP/foundQ。"
        ],
        example: "以根 3、左子 5、右子 1 为例：查 (5, 1) 时左返回 5、右返回 1，在节点 3 处两侧非空汇合返回 3；查 (5, 4) 且 4 在 5 下方时，遇到 5 直接短路返回 5，右侧返回 null，最终透传 5。"
      },
      knowledgePoints: {
        summary: "用后序遍历自底向上汇报：当前子树若同时在左右找到 p 和 q，则当前节点即为 LCA；否则向上透传非空那一侧结果，时间 O(n)，空间 O(h)。",
        keyPoints: [
          "递归定义：lca(root, p, q) 返回以 root 为根的子树中 p、q 的 LCA（若只含其中一个则返回该节点，都不含则返回 null）。",
          "终止条件：root === null || root === p || root === q 直接返回 root（隐含“若 p 是 q 的祖先，先遇到 p 直接返回 p”）。",
          "合并逻辑：left 和 right 均非空说明 p、q 分布在两侧，当前 root 即答案；仅一侧非空则返回该侧结果。",
          "复杂度：每个节点至多访问一次，时间 O(n)；递归栈深度为树高 O(h)（最坏退化链状 O(n)）。"
        ],
        followUps: [
          "如果 p 或 q 可能不在树中怎么办：不能遇到 p/q 就提前 return，必须完整后序遍历整棵树并用 foundP/foundQ 标记校验两者都存在。",
          "如果是二叉搜索树（BST）或带 parent 指针怎么做：BST 利用值大小迭代走左/右，空间 O(1)；带 parent 指针等价于求两条相交链表的第一个交点（双指针换路走）。"
        ],
        pitfalls: [
          "误用节点值相等 root.val === p.val 而忽略重复值场景，应优先比较节点引用（除非题目明确节点值唯一）。",
          "未确认前提“p 和 q 均一定存在于树中”就直接短路返回，遇到节点不存在的变体题会出错。"
        ],
        codeOrDiagram: `function lowestCommonAncestor(root, p, q) {
  if (!root || root === p || root === q) return root;
  const left = lowestCommonAncestor(root.left, p, q);
  const right = lowestCommonAncestor(root.right, p, q);
  if (left && right) return root; // p、q 分居左右子树
  return left || right;           // 同在一侧或都不存在
}`
      }
    },
    {
      id: "algo-04",
      topicId: "algorithms",
      subtopic: "回溯与 DFS",
      question: "回溯与树路径搜索：手写括号生成（LeetCode 22）以及二叉树的所有路径和（LeetCode 113 / 129）。",
      difficulty: "medium",
      tracks: ["qa", "backend"],
      postIds: ["hl-11", "hl-36"],
      answer: {
        directAnswer: "两类题底层都是 DFS 回溯框架「选择→递归→撤销」。括号生成用 open < n 与 close < open 实时剪枝，保证任意前缀合法；二叉树路径和传递剩余值 remain，到真叶子节点且 remain === node.val 时深拷贝路径收集。",
        steps: [
          "括号生成剪枝：不枚举全部 2^(2n) 组合再校验，而是用 open < n 和 close < open 实时剪枝，当路径长度达到 2n 时直接收集，总解数为第 n 个卡特兰数。",
          "二叉树路径和（LC 113/129）：进入节点先压入 path，仅在 !node.left && !node.right 的真叶子处判定是否满足目标和，LC 113 必须推入 [...path] 深拷贝，回溯离开前执行 path.pop()；LC 129 可直接把 cur = cur*10 + node.val 往下传，省掉 path 数组。",
          "边界避坑说明：二叉树节点值可能为负数，不能看到当前和超过 targetSum 就提前剪枝；也要避免把只有单侧孩子的非叶节点误当成叶子结算。"
        ],
        example: "比如 n=2 生成括号，open=1,close=0 时可放 '(' 走到 \"((\" 再补 \"))\"，也可放 ')' 走到 \"()\" 再补 \"()\"，绝不会生成 \")(\" 这类非法前缀；LC 113 若直接 res.push(path) 而不是拷贝，回溯结束后结果里会全是 []。"
      },
      knowledgePoints: {
        summary: "回溯核心是“做选择 → 递归 → 撤销选择”加合法性剪枝：括号生成靠 open < n 与 close < open 剪枝；二叉树路径和靠叶子节点判定收集并注意拷贝路径。",
        keyPoints: [
          "括号生成剪枝不变式：任意前缀中右括号数不得超过左括号数，因此仅当 open < n 时可放 '('，仅当 close < open 时可放 ')'。",
          "括号生成解的数量为第 n 个卡特兰数 C(n) = C(2n, n) / (n + 1)，时间复杂度 O(C(n) * n)。",
          "二叉树所有路径和（LC 113 路径总和 II）：必须同时满足 !node.left && !node.right（真叶子节点）且剩余和等于 node.val 才记录结果。",
          "二叉树根到叶数字总和（LC 129）：自顶向下传 cur = cur * 10 + node.val，到叶子直接累加到总和，无需额外 path 数组。"
        ],
        followUps: [
          "括号生成如果包含多种括号 () [] {} 怎么剪枝：用栈维护未闭合的左括号顺序，放入右括号只能匹配栈顶对应的左括号。",
          "如果二叉树路径不需要从根节点开始也不必在叶子结束（LC 437 路径总和 III）：用前缀和 + 哈希表记录根到当前路径的前缀和频次，O(n) 完成统计。"
        ],
        pitfalls: [
          "收集 path 时直接 res.push(path) 而不是 res.push([...path])，导致回溯 pop 后结果数组里全是空数组。",
          "二叉树路径和把“只有单侧子树的非叶节点”当成叶子提前结算，或忘记节点值可能为负数（不能因为 curSum > target 就提前剪枝）。"
        ],
        codeOrDiagram: `// LeetCode 22: 括号生成（回溯剪枝）
function generateParenthesis(n) {
  const res = [], path = [];
  function dfs(open, close) {
    if (path.length === 2 * n) {
      res.push(path.join(""));
      return;
    }
    if (open < n) {
      path.push("("); dfs(open + 1, close); path.pop();
    }
    if (close < open) {
      path.push(")"); dfs(open, close + 1); path.pop();
    }
  }
  dfs(0, 0);
  return res;
}

// LeetCode 113: 二叉树所有路径和（目标为 targetSum）
function pathSum(root, targetSum) {
  const res = [], path = [];
  function dfs(node, remain) {
    if (!node) return;
    path.push(node.val);
    if (!node.left && !node.right && remain === node.val) {
      res.push([...path]);
    } else {
      dfs(node.left, remain - node.val);
      dfs(node.right, remain - node.val);
    }
    path.pop();
  }
  dfs(root, targetSum);
  return res;
}`
      }
    },
    {
      id: "algo-05",
      topicId: "algorithms",
      subtopic: "贪心与一次遍历",
      question: "一次遍历 O(n) 时间 O(1) 空间三连：买卖股票最佳时机（LC 121）、最长连续递增子序列（LC 674，需输出子数组）、含重复元素的数组中两不同数值的最小距离。",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-9", "hl-10", "hl-16", "hl-20"],
      answer: {
        directAnswer: "这三题都是一次遍历贪心，核心是边扫边维护最关键的历史状态，把 O(n²) 降到 O(n) 时间、O(1) 空间：买股票记历史最低价，连续递增子序列记当前段起点与最优起点，两值最小距离记 x、y 各自最近出现的下标。",
        steps: [
          "买卖股票（LC 121）：维护 minPrice 和 best，扫到每天价格 p 时，要么刷新更低的 minPrice，要么用 p - minPrice 更新最大利润 best。",
          "最长连续递增子数组（LC 674 扩展）：维护当前起点 start 以及最优 bestStart、bestLen；当 nums[i] <= nums[i-1] 时说明严格递增断开，令 start = i，每步用 i - start + 1 更新最优区间，最后切片返回。",
          "两不同值最小距离：维护 lastX 和 lastY 初始为 -1；遇到 x 更新 lastX，若 lastY 已有值就用 i - lastY 更新答案，遇到 y 对称处理；若任一值没出现过返回 -1。"
        ],
        example: "以连续递增 [3, 2, 5, 7, 9, 2, 3] 为例：i=1 时 2<=3 重置 start=1，随后一路递增到 i=4 刷新 bestStart=1、bestLen=4，最终直接 slice(1, 5) 得到 [2, 5, 7, 9]；两值距离里因为只保留各自最近下标，相邻异值距离必然最优。"
      },
      knowledgePoints: {
        summary: "三题共性是维护单一扫描状态（历史最小值 / 当前连续起点 / 最近一次出现下标），边遍历边更新全局最优，彻底省去嵌套循环和额外数组。",
        keyPoints: [
          "买卖股票（LC 121）：维护历史最低买入价 minPrice，第 i 天卖出的最大利润为 prices[i] - minPrice，一次遍历更新 maxProfit。",
          "最长连续递增子序列（LC 674 扩展输出子数组，如 [3,2,5,7,9,2,3] → [2,5,7,9]）：维护当前递增段起点 start，若 nums[i] <= nums[i-1] 则重置 start = i，同步记录最优 bestStart 与 bestLen。",
          "含重复元素数组中两不同值 x、y 的最小距离（LC 243 模型）：维护 lastX 和 lastY 记录各自最近下标，每次遇到 x 或 y 且另一方已出现时，用当前下标减对方最近下标更新最小距离。",
          "三题时间复杂度均为 O(n)，额外空间均为 O(1)（不含输出切片）。"
        ],
        followUps: [
          "股票买卖允许买卖多次（LC 122）或最多两次（LC 123）怎么办：多次交易直接贪心累加所有正差值；限 k 次用状态机 DP dp[k][0/1]。",
          "把“连续递增子序列”改成“不连续的最长递增子序列（LIS，LC 300）”怎么做：DP 为 O(n²)，维护单调 tails 数组 + 二分查找可优化到 O(n log n)。"
        ],
        pitfalls: [
          "最长连续递增子序列要求严格递增（nums[i] > nums[i-1]），相等元素必须断开重置 start。",
          "求两不同数值最小距离时，必须先确认数组是否一定包含 x 和 y（若不存在返回 -1），以及若题目要求“不指定 x/y 的任意两不同值最小数值差”则需排序 O(n log n)。"
        ],
        codeOrDiagram: `// 1. 买卖股票最佳时机 (LC 121)
function maxProfit(prices) {
  let minPrice = Infinity, best = 0;
  for (const p of prices) {
    if (p < minPrice) minPrice = p;
    else if (p - minPrice > best) best = p - minPrice;
  }
  return best;
}

// 2. 最长连续递增子序列（返回子数组，如 [2,5,7,9]）
function longestContinuousInc(nums) {
  if (nums.length === 0) return [];
  let start = 0, bestStart = 0, bestLen = 1;
  for (let i = 1; i < nums.length; i++) {
    if (nums[i] <= nums[i - 1]) start = i;
    if (i - start + 1 > bestLen) {
      bestLen = i - start + 1;
      bestStart = start;
    }
  }
  return nums.slice(bestStart, bestStart + bestLen);
}

// 3. 数组中两个不同数值 x, y 的最小下标距离 O(n)
function minDistanceBetweenValues(nums, x, y) {
  let lastX = -1, lastY = -1, ans = Infinity;
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] === x) {
      lastX = i;
      if (lastY !== -1) ans = Math.min(ans, i - lastY);
    } else if (nums[i] === y) {
      lastY = i;
      if (lastX !== -1) ans = Math.min(ans, i - lastX);
    }
  }
  return ans === Infinity ? -1 : ans;
}`
      }
    },
    {
      id: "algo-06",
      topicId: "algorithms",
      subtopic: "位运算与数值边界",
      question: "整数反转与 32 位溢出检测（LeetCode 7），以及如何高效统计 N 字节 Byte Buffer 中所有 bit 0 的个数？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-17", "hl-30", "hl-35"],
      answer: {
        directAnswer: "整数反转要在乘 10 之前做 32 位边界预检：比较 rev 与 INT_MAX/10、INT_MIN/10 及末位数字，全程不用 64 位强转。统计 Byte Buffer 的 bit 0，工程上用 256 项查表法（每字节 8 - popcount）或 64 位硬件 POPCNT，无分支 O(N) 完成。",
        steps: [
          "32 位整数反转预检：每次用 digit = x % 10 取末位、x = Math.trunc(x / 10) 向零截断；更新前拿 rev 和 214748364 / -214748364 比较，提前拦住溢出且不对 -2147483648 直接取绝对值。",
          "统计 Byte Buffer 的 bit 0：先给出 O(8N) 逐位右移和 O(1的个数) 的 Brian Kernighan 算法 n &= n-1 作基线，再引出 256 字节查找表 table[b] = 8 - ones(b)，单字节一次查表 O(N) 累加。",
          "超大 Buffer 进阶优化：256B 查表可常驻 CPU L1 Cache 几乎零开销；若面对 GB 级数据，可按 uint64 读取调用语言内置的 POPCNT（如 Java Long.bitCount / Go bits.OnesCount64）甚至 SIMD 向量指令并行计数。"
        ],
        example: "例如反转 1463847412 时，最后一步 rev = 214748364 等于 MAX_DIV，追加 digit = 1 <= 7 安全；若是 2147483648 反转则末位超 7 直接返回 0。256 项查表法处理 100MB Buffer 只需 1 亿次无分支 L1 查表，耗时通常在几十毫秒级。"
      },
      knowledgePoints: {
        summary: "整数反转要在“乘 10 之前”做 32 位边界预检而非依赖 64 位强转；统计 Byte Buffer 中 bit 0 个数可用总位数 8N 减去 bit 1 个数，并用 256 项查表法或硬件 POPCNT 加速。",
        keyPoints: [
          "整数反转溢出预检（32 位有符号范围 [-2147483648, 2147483647]）：设 MAX_DIV = 214748364、MIN_DIV = -214748364；追加末位 digit 前，若 rev > MAX_DIV || (rev === MAX_DIV && digit > 7) 或 rev < MIN_DIV || (rev === MIN_DIV && digit < -8) 则必然溢出返回 0。",
          "JS/Python 中注意负数整除向零截断（Math.trunc(x / 10) 而非 Math.floor），避免 -12 / 10 变成 -2。",
          "Byte Buffer 统计 bit 0 方案对比：① 逐位右移 O(8N)；② Brian Kernighan 算法 n &= (n - 1) 按 1 的个数迭代；③ 预计算 256 长度查表 table[byte] 存该字节 0 的个数，遍历 O(N) 每次仅 1 次内存查表；④ 64 位分块 + 硬件 POPCNT 指令（Java Long.bitCount / Go bits.OnesCount64）。",
          "查表法空间仅 256 字节，常驻 CPU L1 Cache，在工程上处理大块字节流极快且无分支预测惩罚。"
        ],
        followUps: [
          "如果面试官禁止使用 64 位整数（long）做整数反转溢出检测怎么答：正是上述 rev > INT_MAX / 10 的提前判定法，全程只用 32 位 int。",
          "如果要统计超大 Buffer（如几 GB）的 0 比特数如何极致优化：按 uint64 步长读取 + SIMD（AVX2/NEON vpopcnt）或多线程分片并行累加。"
        ],
        pitfalls: [
          "对负数直接取绝对值 Math.abs(-2147483648) 在 32 位 int 下会直接溢出回自身。",
          "误以为 JS 的 >> 是向零除 2 或混淆查表法的“统计 1 还是统计 0”（每字节 0 的个数 = 8 - popcount(byte)）。"
        ],
        codeOrDiagram: `// 1. LeetCode 7: 32 位有符号整数反转 + 溢出预检
function reverseInt32(x) {
  const MAX_DIV = 214748364;  // Math.trunc(2147483647 / 10)
  const MIN_DIV = -214748364; // Math.trunc(-2147483648 / 10)
  let rev = 0;
  while (x !== 0) {
    const digit = x % 10;
    x = Math.trunc(x / 10);
    if (rev > MAX_DIV || (rev === MAX_DIV && digit > 7)) return 0;
    if (rev < MIN_DIV || (rev === MIN_DIV && digit < -8)) return 0;
    rev = rev * 10 + digit;
  }
  return rev;
}

// 2. 查表法统计 Byte Buffer 中 bit 0 总数 O(N)
const ZERO_TABLE = new Uint8Array(256);
for (let b = 0; b < 256; b++) {
  let ones = 0, v = b;
  while (v) { v &= (v - 1); ones++; }
  ZERO_TABLE[b] = 8 - ones;
}
function countZeroBits(bytes) {
  let total = 0;
  for (let i = 0; i < bytes.length; i++) {
    total += ZERO_TABLE[bytes[i] & 0xff];
  }
  return total;
}`
      }
    },
    {
      id: "algo-07",
      topicId: "algorithms",
      subtopic: "并查集与位压缩",
      question: "字符串编辑距离为 1 分类计数（微派网络 / LC 2157）：给 ≤100,000 个长度 ≤26 的有序不重复小写字符串，增/删/改 1 字符归为一类，求总类数。",
      difficulty: "high",
      tracks: ["backend"],
      postIds: ["hl-17"],
      answer: {
        directAnswer: "10 万串两两比对 O(N²) 必超时，突破口是「有序不重复小写字母、长度 ≤26」。把每个串压成 26 位 bitmask，配哈希表与并查集只枚举「删 1 个 bit」的中间态：直接覆盖增删，删 1 位撞到同一中间态自动合并替换，降至 O(26N·α(N))。",
        steps: [
          "26 位位压缩编码：把每个字符串转成整数 mask，字母 c 对应置位 1 << (c - 'a')；完全相同的 mask 直接用并查集合并并跳过后续枚举。",
          "把增、删、改统一成「删 1 位」：对 mask 中每个为 1 的位 b，算出 sub = mask ^ (1 << b)。若 maskMap 里有 sub，说明存在增/删 1 字符的词直接 union；同时用 delMap 记录 sub 首次出现的词，若 delMap 已有 sub，说明两个词各删 1 位后相同，即互为替换 1 字符关系，直接 union。",
          "复杂度与扩展说明：每个词只枚举最多 26 次，避免了 26×26 双重枚举替换；配合带路径压缩的并查集，初始连通块数 groups = n，每成功合并一次 groups--，最后返回 groups。"
        ],
        example: "例如 \"abc\"(mask=111) 和 \"abd\"(mask=1011)：\"abc\" 删 'c' 得中间态 \"ab\"(11) 写入 delMap；\"abd\" 删 'd' 也得到 \"ab\"(11)，直接命中 delMap 触发 union，根本不用枚举把 'd' 换成 'a'~'z' 的 26 种情况。"
      },
      knowledgePoints: {
        summary: "利用“小写字母不重复且有序（长度≤26）”将每个字符串无损压成 26-bit 整数 mask，枚举删掉 1 个 bit 的中间态 + 哈希表 + 并查集，把 O(N²) 两两比对降到 O(26N·α(N))。",
        keyPoints: [
          "为什么不能两两算编辑距离：N = 100,000 时 O(N²) = 10^10 必然超时；必须从字符集/长度上限（L ≤ 26）突破。",
          "位压缩：每个字符串对应唯一的 26 位 bitmask，第 b 位为 1 表示含字母 'a'+b。",
          "三操作统一为“删 1 位”：删除 1 字符得到 sub = mask ^ (1 << b)，若 sub 在 maskMap 中则直接合并（这同时对称覆盖了“增加 1 字符”）；若两个串通过替换 1 字符相连，它们必然删掉各自 1 个字符后得到同一个 sub，因此把 sub 记入 delMap 即可 O(26) 合并替换关系，无需 O(26²) 枚举替换！",
          "一般字符串变体（允许重复/无序）：用通配符键 s.slice(0,i) + '*' + s.slice(i+1) 合并替换，用删字符键 s.slice(0,i) + s.slice(i+1) 合并增删，同样配合并查集。"
        ],
        followUps: [
          "怎么同时求最大连通类包含多少个字符串：并查集维护 size[] 数组，每次 union 把小集合 size 累加到大集合，同时注意相同 mask 的重复词要先合并权重。",
          "如果允许编辑距离 ≤ 2 呢：单字符删两次的中间态组合数为 C(26,2)=325，内存与时间会显著膨胀，需评估双向 BFS 或 BK-Tree。"
        ],
        pitfalls: [
          "枚举替换时写双重循环（26×26=676 次哈希查表），在 N=10^5 时比单层删位通配慢 26 倍。",
          "并查集忘记路径压缩（parent[x] = find(parent[x])），极端链状合并会退化到 O(N²)。"
        ],
        codeOrDiagram: `function countStringGroups(words) {
  const n = words.length;
  const parent = Array.from({ length: n }, (_, i) => i);
  let groups = n;
  const find = (x) => (parent[x] === x ? x : (parent[x] = find(parent[x])));
  const unite = (a, b) => {
    const ra = find(a), rb = find(b);
    if (ra !== rb) { parent[ra] = rb; groups--; }
  };

  const maskMap = new Map(); // 完整 mask -> index
  const delMap = new Map();  // 删1位后的 mask -> 首个 index

  for (let i = 0; i < n; i++) {
    let mask = 0;
    for (const ch of words[i]) mask |= 1 << (ch.charCodeAt(0) - 97);
    if (maskMap.has(mask)) {
      unite(i, maskMap.get(mask));
      continue;
    }
    maskMap.set(mask, i);

    for (let b = 0; b < 26; b++) {
      if ((mask & (1 << b)) === 0) continue;
      const sub = mask ^ (1 << b);
      // 1) 删1字符 / 增1字符 关系
      if (maskMap.has(sub)) unite(i, maskMap.get(sub));
      // 2) 改1字符（两词删1字符后落到同一 sub）
      if (delMap.has(sub)) unite(i, delMap.get(sub));
      else delMap.set(sub, i);
    }
  }
  return groups;
}`
      }
    },
    {
      id: "algo-08",
      topicId: "algorithms",
      subtopic: "滑动窗口与单调队列",
      question: "顺序给定温度数据流，如何实时输出最近 X 份数据的最大值、最小值和平均值？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-19"],
      answer: {
        directAnswer: "用「定长滑动窗口 + 两个单调双端队列」可把每次写入和查询做到均摊 O(1)、空间 O(X)。平均值靠环形队列加滚动和 sum 维护；最大、最小值分别用单调递减、递增双端队列存 [序号, 值]，淘汰队尾无用项和滑出窗口的队头，队头即极值。",
        steps: [
          "滚动维护平均值：用容量 X 的循环队列存窗口内温度并维护 sum；新值到来 sum += val，超长时弹出队头并 sum -= old，均值实时返回 sum / 当前窗口长度。",
          "单调队列维护最大/最小值：以最大值为例，新值入队前把队尾所有 ≤ val 的元素全部弹出（它们既更旧又更小，永无翻身可能），再压入 [curIdx, val]；接着检查队头下标若 ≤ curIdx - X 则出队，队头即窗口最大值；最小值队列对称维护递增顺序。",
          "工程边界细节：单调队列必须带序号或下标，防止窗口里有重复温度值时出窗误删；若长期运行浮点加减怕精度漂移，可把温度乘 100 存定点数或定期重算校准。"
        ],
        example: "假设窗口 X=3，依次来温度 [20, 25, 22, 21]：25 来时把更小更旧的 20 从 maxQ 弹掉；22、21 依次留队，此时 maxQ 为 [(1,25),(2,22),(3,21)]；下一个 19 来时下标 1 已滑出窗口，队头 25 出队，22 立刻顶上成为新的最大值。"
      },
      knowledgePoints: {
        summary: "用环形队列（或普通队列）维护窗口内元素及滚动和 sum（均摊 O(1) 求均值），再配合两个单调双端队列（单调递减求 max、单调递增求 min），每个元素最多入队出队各一次，整体均摊 O(1)。",
        keyPoints: [
          "平均值维护：维护窗口大小 X 与当前总和 sum，新值入窗 sum += val，窗口超长时弹出队头 old 且 sum -= old，均值即 sum / queue.length。",
          "单调递减队列求最大值：队列存索引（或递增序号 idx），新元素到来前从队尾弹出所有 ≤ val 的旧元素（它们既更旧又更小，永无可能成为最大值）；同时检查队头下标是否滑出窗口（headIdx <= curIdx - X）及时弹出。",
          "单调递增队列求最小值：对称逻辑，队尾弹出所有 ≥ val 的旧元素，队头始终为窗口最小值。",
          "时间复杂度：单次写入均摊 O(1)，空间复杂度 O(X)。"
        ],
        followUps: [
          "如果还要实时求最近 X 份数据的“中位数”怎么办（LC 480）：单调队列做不到，需使用对顶堆（大顶堆 + 小顶堆）配合延迟删除（Lazy Deletion）或平衡树（TreeMap），单次操作 O(log X)。",
          "浮点数长期做 sum += val; sum -= old 会有精度漂移怎么办：使用定点数（如温度 ×100 存整数）或每隔固定步数重算一次窗口和校准。"
        ],
        pitfalls: [
          "单调队列直接存值而不存下标/序号，遇到重复温度值时容易在出窗时误删同值的新元素。",
          "未处理前期数据量不足 X 份的情况（应明确按当前已有数量计算均值与极值，还是满 X 份后才输出）。"
        ],
        codeOrDiagram: `class SlidingTempStats {
  constructor(windowSize) {
    this.X = windowSize;
    this.idx = 0;
    this.sum = 0;
    this.win = [];    // 存原始值（工程上用循环数组避免 shift O(X)）
    this.maxQ = [];   // 单调递减队列，存 [idx, val]
    this.minQ = [];   // 单调递增队列，存 [idx, val]
  }
  push(val) {
    const cur = this.idx++;
    this.win.push(val);
    this.sum += val;
    if (this.win.length > this.X) this.sum -= this.win.shift();

    while (this.maxQ.length && this.maxQ[this.maxQ.length - 1][1] <= val) this.maxQ.pop();
    this.maxQ.push([cur, val]);
    if (this.maxQ[0][0] <= cur - this.X) this.maxQ.shift();

    while (this.minQ.length && this.minQ[this.minQ.length - 1][1] >= val) this.minQ.pop();
    this.minQ.push([cur, val]);
    if (this.minQ[0][0] <= cur - this.X) this.minQ.shift();

    return {
      max: this.maxQ[0][1],
      min: this.minQ[0][1],
      avg: this.sum / this.win.length
    };
  }
}`
      }
    },
    {
      id: "algo-09",
      topicId: "algorithms",
      subtopic: "原地哈希与位运算",
      question: "数组找缺失/唯一数三连（均要求 O(n) 时间、O(1) 空间）：① 1~100 放 99 数组找缺的 1 个数；② 允许重复找缺的多个数；③ 49 对数字 + 1 个单独数字找唯一数（LC 136）。",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-20"],
      answer: {
        directAnswer: "三题均用 O(n) 时间 O(1) 空间，靠异或抵消和原地符号位哈希解决：缺 1 个不重复数将 1..100 与数组全员异或；允许重复缺多个数利用下标当哈希表原地取负标记（额外布尔量记录 100）；49 对加 1 单直接全员异或即得唯一数。",
        steps: [
          "缺 1 个数（变体①）：优先把 1..100 与数组元素全员异或，相比 5050 - sum(arr) 彻底避免了大数据量下的整型求和溢出。",
          "允许重复缺多个数（变体②）：利用值域 1..100 和下标重合的特点，遍历取 v = Math.abs(nums[i])，把 nums[v-1] 翻成负数表示 v 出现过；注意数组只有 99 格，值 100 会越界，必须单开一个布尔变量 has100 记录，二遍扫描仍为正数的下标 i+1 就是缺失值。",
          "49 对 + 1 单（变体③）：直接把所有元素连续异或，成对元素两两抵消为 0，留下的就是唯一数；若追问数组不可修改怎么办，可补充值域二分或 Floyd 判环。"
        ],
        example: "以变体②缩小到 1~5 放 4 格数组 [2, 2, 5, 1] 为例：扫完后 has5=true，nums 变为 [-2, -2, 5, 1]；二遍扫描发现下标 2 和 3 仍为正，立刻得出缺失 3 和 4，额外空间仅一个布尔值。"
      },
      knowledgePoints: {
        summary: "缺 1 个数用等差求和作差或异或；允许重复缺多个数用“数组下标作哈希表”原地取负/置换；49 对 + 1 单直接全部异或抵消成对元素。",
        keyPoints: [
          "变体①（1~100 缺 1 个不重复数）：方法 A 等差求和 5050 - sum(arr)（数据大时需防求和溢出）；方法 B 将 1..100 与数组全员异或，绝无溢出风险。",
          "变体②（1~100 装 99 格允许重复，找所有缺失数，LC 448 思路）：遍历数组，把数值 v = Math.abs(nums[i]) 对应的槽位 nums[v - 1] 标记为负数（若值域 1..100 而数组长度 99，只需额外一个布尔变量 has100 记录 100 是否出现）；二次遍历仍为正数的下标 i+1 即缺失数字。",
          "变体③（49 对 + 1 单独数字，LC 136）：利用异或交换律、结合律与 a ^ a = 0、a ^ 0 = a，全员异或结果就是唯一数。",
          "原地哈希的本质：利用“值域与数组下标区间高度重合”的条件，把数组本身的符号位或位置当成 O(1) 额外空间的位图。"
        ],
        followUps: [
          "如果数组是只读不可修改的，怎么找重复/缺失数：可用值域二分（鸽巢原理，O(n log n)/O(1)）或把数组视为链表用 Floyd 判环找入口（LC 287）。",
          "如果数组里有“2 个”只出现一次的数字，其余全成对（LC 260）怎么办：全员异或得 a^b，取最低位 1（diff = xor & -xor）将原数组分成两组各自异或即得 a 和 b。"
        ],
        pitfalls: [
          "变体②中 1~100 装入 99 长度数组，最大数 100 的下标 99 会越界，必须单独用变量 hasMax 处理值等于 100 的情况！",
          "原地取负时必须先取 Math.abs(nums[i]) 再定位下标，且仅当目标槽位 > 0 时才取负，避免重复元素把负数翻回正数。"
        ],
        codeOrDiagram: `// 1. 1~100 缺 1 个数（异或法，无溢出风险）
function findMissingOne(nums, n = 100) {
  let xor = 0;
  for (let i = 1; i <= n; i++) xor ^= i;
  for (const v of nums) xor ^= v;
  return xor;
}

// 2. 1~100 装入 99 大小数组（允许重复）找缺失的多个数 O(n)/O(1)
function findMissingMany(nums, n = 100) {
  let hasN = false; // 长度99存不下下标99，单独记录最大数 n
  for (let i = 0; i < nums.length; i++) {
    const v = Math.abs(nums[i]);
    if (v === n) hasN = true;
    else if (nums[v - 1] > 0) nums[v - 1] = -nums[v - 1];
  }
  const missing = [];
  for (let i = 0; i < nums.length; i++) {
    if (nums[i] > 0) missing.push(i + 1);
  }
  if (!hasN) missing.push(n);
  return missing;
}

// 3. 49 对 + 1 单独数字（LC 136）
function singleNumber(nums) {
  return nums.reduce((acc, v) => acc ^ v, 0);
}`
      }
    },
    {
      id: "algo-10",
      topicId: "algorithms",
      subtopic: "动态规划与背包模型",
      question: "动态规划从入门到硬核：斐波那契数列、正则表达式匹配（LeetCode 10 Hard），以及常见 DP 分类与背包问题在数据库 JOIN 优化中的应用。",
      difficulty: "high",
      tracks: ["backend", "qa"],
      postIds: ["hl-17", "hl-32", "hl-33"],
      answer: {
        directAnswer: "DP 核心是把重叠子问题做成无后效性状态转移。斐波那契用双变量滚动至 O(n)/O(1)；正则匹配 LC 10 用二维 dp[i][j] 拆解 '*' 匹配 0 次或 ≥1 次；工程上除线性、背包、区间、树形 DP 外，经典落地是数据库优化器用状压 DP 选最优多表 JOIN 顺序。",
        steps: [
          "从线性 DP 到二维正则匹配：斐波那契只依赖前两项直接滚动；LC 10 定义 dp[i][j] 为 s 前 i 个字符能否匹配 p 前 j 个字符，关键是处理 p[j-1] === '*'——要么把“前字符+*”整体丢弃看 dp[i][j-2]，要么在 s[i-1] 匹配 p[j-2] 时吞掉一个字符看 dp[i-1][j]，并提前初始化空串匹配 a*b* 的首行。",
          "系统梳理 DP 与背包要点：面试常考 0-1 背包（一维容量逆序防重复选）与完全背包（一维容量正序允许重复选），此外还有区间 DP、树形 DP 与状压 DP。",
          "落到数据库工程场景：MySQL/PostgreSQL 多表 JOIN 有 N! 种连接顺序，优化器按表子集从小到大做状压 DP，复用每个子集的最优执行计划代价，从而避开暴力全排列挑出 I/O 和 CPU 成本最低的连接树。"
        ],
        example: "LC 10 容易翻车的用例是 s=\"\", p=\"a*b*\"，必须先跑一遍 j=2..n 把 dp[0][j] = dp[0][j-2] 初始化为 true；谈到数据库应用时点出 System R 的 dp[S] = min(dp[S\\{t}] + join_cost)，能直接拉高后端架构印象分。"
      },
      knowledgePoints: {
        summary: "DP 核心是定义无后效性状态与转移方程：斐波那契是线性滚动 O(1) 空间；正则匹配用二维 dp[i][j] 拆解 '*' 匹配 0 次或 ≥1 次；背包模型与状压 DP 广泛应用于资源分配及数据库多表 JOIN 顺序寻优。",
        keyPoints: [
          "斐波那契：朴素递归 O(2^n) 有大量重叠子问题，迭代滚动变量 a, b 优化至时间 O(n)、空间 O(1)（矩阵快速幂可至 O(log n)）。",
          "正则匹配（LC 10，支持 '.' 与 '*'）：dp[i][j] 表示 s[0..i-1] 与 p[0..j-1] 是否匹配。若 p[j-1] === '*'：① 匹配 0 次 → dp[i][j-2]；② 若 s[i-1] 与 p[j-2] 匹配，可再消耗一个字符 → dp[i-1][j]。初始化关键：s 为空串时 p 形如 a*b* 也能匹配（dp[0][j] = dp[0][j-2]）。",
          "常见 DP 类型：线性 DP（股票/LIS/编辑距离）、背包 DP（0-1 背包倒序遍历容量、完全背包正序遍历容量）、区间 DP（戳气球/石子合并）、树形 DP、状压 DP。",
          "现实应用（微派面试官点睛）：MySQL/PostgreSQL 等关系型数据库优化器在确定多表 JOIN 执行顺序时，采用 System R 风格的动态规划（按表子集状压枚举，复用最优子计划代价），本质与背包/状压 DP 同源，用于选出总 I/O 与 CPU 代价最低的连接树。"
        ],
        followUps: [
          "0-1 背包一维优化为什么必须“逆序”遍历容量，而完全背包是“正序”：逆序保证 dp[j - w] 取的是上一行（物品未被重复使用），正序则允许当前物品被多次放入。",
          "正则匹配怎么避免二维数组：每行只依赖当前行和上一行，可滚动数组压缩到 O(n) 空间，或用记忆化递归（top-down）更易写对边界。"
        ],
        pitfalls: [
          "LC 10 中把 '*' 误解为通配任意串（那是 LC 44 通配符匹配），正则里 '*' 必须绑定前一个字符 p[j-2] 使用。",
          "LC 10 忘记初始化 dp[0][j]（空串匹配 'a*b*' 为 true），导致整个第一行状态全错。"
        ],
        codeOrDiagram: `// 1. 斐波那契滚动迭代 O(n)/O(1)
function fib(n) {
  if (n <= 1) return n;
  let a = 0, b = 1;
  for (let i = 2; i <= n; i++) [a, b] = [b, a + b];
  return b;
}

// 2. LeetCode 10: 正则表达式匹配 O(m*n)
function isMatch(s, p) {
  const m = s.length, n = p.length;
  const dp = Array.from({ length: m + 1 }, () => new Array(n + 1).fill(false));
  dp[0][0] = true;
  for (let j = 2; j <= n; j++) {
    if (p[j - 1] === "*") dp[0][j] = dp[0][j - 2];
  }
  const charMatch = (i, j) => p[j - 1] === "." || s[i - 1] === p[j - 1];
  for (let i = 1; i <= m; i++) {
    for (let j = 1; j <= n; j++) {
      if (p[j - 1] === "*") {
        dp[i][j] = dp[i][j - 2] || (charMatch(i, j - 1) && dp[i - 1][j]);
      } else if (charMatch(i, j)) {
        dp[i][j] = dp[i - 1][j - 1];
      }
    }
  }
  return dp[m][n];
}`
      }
    },
    {
      id: "algo-11",
      topicId: "algorithms",
      subtopic: "链表与快慢指针",
      question: "链表快慢指针双雄：求链表的中间结点（LeetCode 876）与检测环形链表（LeetCode 141）。",
      difficulty: "basic",
      tracks: ["qa", "backend"],
      postIds: ["hl-23", "hl-24"],
      answer: {
        directAnswer: "这两题都用 Floyd 快慢指针模板解决：slow 每次走 1 步，fast 每次走 2 步，循环条件写 while (fast && fast.next)，时间 O(n)、空间 O(1)。找中间结点时，fast 走到表尾则 slow 刚好停在正中（偶数节点靠右）；判环时，只要有环，快慢指针进环后每步相对距离缩小 1，必然会相遇而不会错过。",
        steps: [
          "链表中间结点（LC 876）：slow 和 fast 同从 head 出发，while (fast && fast.next) 内同步推进，结束返回 slow；若归并排序想切分出偶数时靠左的第一个中点，把 fast 初始设为 head.next 即可。",
          "环形链表检测（LC 141）：同样循环推进，每次移动后判断 slow === fast 即返回 true，循环正常退出说明 fast 到达 null 无环；比起 HashSet 的 O(n) 空间，快慢指针严格 O(1)。",
          "延伸到找环入口（LC 142）：相遇后把一个指针放回 head，两指针都改每次走 1 步，再次相遇处就是入环节点，由路程关系 2(a+b) = a+b+kC 可直接推导出 a = (k-1)C + c。"
        ],
        example: "例如 4 节点链表 1→2→3→4：初始 slow=1, fast=1；第 1 轮 slow=2, fast=3；第 2 轮 slow=3, fast=null 退出，返回靠右中点 3。注意判空必须同时写 fast && fast.next，否则偶数链表最后一步访问 fast.next 会空指针报错。"
      },
      knowledgePoints: {
        summary: "快指针每次走 2 步、慢指针每次走 1 步：无环时快指针到达尾部则慢指针恰好在中点；有环时快慢指针必在环内相遇，全程 O(n) 时间、O(1) 空间。",
        keyPoints: [
          "链表中间结点（LC 876）：循环条件 while (fast && fast.next)，偶数节点时 slow 停在靠右的第二个中间结点；若需要靠左的第一个（如归并排序切分链表），将条件改为 while (fast.next && fast.next.next) 或让 fast 从 head.next 起步。",
          "环形链表检测（LC 141，Floyd 判圈算法）：慢指针步长 1、快指针步长 2，进入环后每轮相对距离缩小 1，因此必然相遇且不会跳过彼此。",
          "为什么快指针走 2 步而不是 3 步：步长差为 1 保证 100% 追上；步长差为 2 时在某些奇数/偶数环长下虽最终也会相遇但圈数更多，且 2 步访问空指针检查最少。",
          "找环入口延伸（LC 142）：相遇后将一指针放回 head，两指针同速每次走 1 步，再次相遇点即入环节点（由 2(a+b) = a+b+kC 推出 a = (k-1)C + c）。"
        ],
        followUps: [
          "如果面试官要求用哈希 Set 判环和快慢指针判环对比：Set 实现简单但空间 O(n)，快慢指针空间 O(1) 更优。",
          "如何求环的长度：相遇后固定一个指针，另一个指针继续走 1 步计数，再次相遇的步数即环长。"
        ],
        pitfalls: [
          "循环条件只判断 fast.next 而漏判 fast 本身（fast && fast.next），在偶数长度或空链表时会触发 NullPointerException。",
          "判环时把 while (slow !== fast) 放在初始化 slow = head, fast = head 之前，导致循环根本进不去；应先移动再比较或用 while (fast && fast.next) 内置判断。"
        ],
        codeOrDiagram: `// LeetCode 876: 链表中间结点（偶数返回靠右中点）
function middleNode(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
  }
  return slow;
}

// LeetCode 141: 检测环形链表（Floyd 快慢指针）
function hasCycle(head) {
  let slow = head, fast = head;
  while (fast && fast.next) {
    slow = slow.next;
    fast = fast.next.next;
    if (slow === fast) return true;
  }
  return false;
}`
      }
    },
    {
      id: "algo-12",
      topicId: "algorithms",
      subtopic: "哈希表与字符串频次",
      question: "哈希计数三连：字母异位词（LC 242 / 49）、两数之和（LC 1）与字符串中第一个不重复的字符（LC 387）。",
      difficulty: "basic",
      tracks: ["qa", "backend", "frontend"],
      postIds: ["hl-13", "hl-28", "hl-30"],
      answer: {
        directAnswer: "这三题都用哈希表或 26 位频次数组以空间换时间，把 O(n²) 降到 O(n)。字母异位词单数组加减归零（分组用频次或排序串做键）；两数之和边扫边查 target - nums[i]；首个不重复字符先计数再按原串顺序二次扫描。",
        steps: [
          "字母异位词（LC 242 / 49）：先判长度不等直接 false，再用长度 26 的数组对 s 增 1、对 t 减 1，最后全 0 即成立（O(n)/O(1)）；分组时把 26 维频次拼成特征键或用排序串当 Map key。",
          "两数之和（LC 1）：遍历 nums[i]，先查 Map 里有没有 target - nums[i]，命中直接返回下标，未命中再把 nums[i] → i 存入 Map，单遍 O(n) 且天然不会重复使用同一元素。",
          "首个不重复字符（LC 387）：第一遍计数，第二遍必须遍历原字符串而非遍历 Map 的 key，才能在所有语言下都稳定返回索引最小的唯一字符；若含 Unicode 中文或 Emoji，则把 26 数组换成 HashMap 按码点统计。"
        ],
        example: "比如两数之和 nums=[3, 2, 4], target=6：先全量建表再查容易把 3 和自己配成 [0,0]，而边查边存时扫到 3 查不到 3 才写入，扫到 4 时命中 2 精准返回 [1,2]。"
      },
      knowledgePoints: {
        summary: "用固定长度 26 频次数组或 HashMap 以空间换时间，把 O(n²) 暴力匹配全部优化为 O(n) 线性扫描。",
        keyPoints: [
          "判断字母异位词（LC 242）：长度不等直接 false；单遍用长度 26 数组对 s 加 1、对 t 减 1，最后全 0 即为 true（时间 O(n)，空间 O(1)）。",
          "字母异位词分组（LC 49）：把每个词的 26 维频次编码（如 '1#0#2#...'）或排序后的字符串作为 Map 的 key，时间分别为 O(nk) 与 O(nk log k)。",
          "两数之和（LC 1）：边遍历边查 Map 中是否存在 target - nums[i]，找到直接返回下标，找不到再把当前值存入 Map，天然避免同一元素被用两次。",
          "首个不重复字符（LC 387）：第一遍统计每个字符频次，第二遍按原字符串顺序找第一个 freq === 1 的下标（或单遍存下标/哨兵 -2，最后扫 26 字母表找最小非负下标）。"
        ],
        followUps: [
          "字符集如果是全量 Unicode（含中文、Emoji）怎么办：把 26 长度数组替换为 HashMap<CodePoint, count>，并用 for...of 按码点遍历避免代理对拆分。",
          "两数之和如果要求返回所有不重复的值组合，或扩展为三数之和（LC 15）：先排序 + 双指针夹逼，并通过跳过相邻相同元素去重，时间 O(n²)。"
        ],
        pitfalls: [
          "两数之和先全量建 Map 再查时，容易把 nums[i] 自己和自己配对（如 target=6, nums=[3,2,4] 误返回 [0,0]）。",
          "首个不重复字符在第二遍遍历时遍历了 Map 的 key 而不是原字符串，在非保序 Map（如 Java HashMap / Go map）中会返回错误顺序。"
        ],
        codeOrDiagram: `// 1. LC 242: 有效字母异位词
function isAnagram(s, t) {
  if (s.length !== t.length) return false;
  const cnt = new Int32Array(26);
  for (let i = 0; i < s.length; i++) {
    cnt[s.charCodeAt(i) - 97]++;
    cnt[t.charCodeAt(i) - 97]--;
  }
  return cnt.every((v) => v === 0);
}

// 2. LC 1: 两数之和 O(n)
function twoSum(nums, target) {
  const seen = new Map();
  for (let i = 0; i < nums.length; i++) {
    const need = target - nums[i];
    if (seen.has(need)) return [seen.get(need), i];
    seen.set(nums[i], i);
  }
  return [];
}

// 3. LC 387: 字符串中第一个不重复字符
function firstUniqChar(s) {
  const cnt = new Int32Array(26);
  for (let i = 0; i < s.length; i++) cnt[s.charCodeAt(i) - 97]++;
  for (let i = 0; i < s.length; i++) {
    if (cnt[s.charCodeAt(i) - 97] === 1) return i;
  }
  return -1;
}`
      }
    },
    {
      id: "algo-13",
      topicId: "algorithms",
      subtopic: "图论与网格搜索",
      question: "找出最大的湖 / 岛屿的最大面积（LeetCode 695）：给定二维网格（1 为水域/陆地，0 为背景），求最大连通区域面积。",
      difficulty: "medium",
      tracks: ["qa", "backend"],
      postIds: ["hl-37"],
      answer: {
        directAnswer: "这题是典型的二维网格连通块统计，主循环扫一遍所有格子，每遇到一个 1 就启动四方向 DFS 或 BFS 把整块连通区域搜完并顺手原地置 0（沉岛法）防重复访问，同时累加面积更新全局最大值。每个格子最多进出常数次，时间复杂度 O(MN)，空间最坏 O(MN)。",
        steps: [
          "先确认边界约定：开口先和面试官确认连通是 4 方向（上下左右）还是 8 方向（含对角线），以及是否允许原地修改 grid；不允许就另开 visited 布尔矩阵。",
          "优先写 BFS 或迭代 DFS 防爆栈：递归 DFS 虽短，但遇到 1000×1000 蛇形连通块递归深度可达百万级直接栈溢出；写 BFS 时务必在「入队瞬间」就把 grid[nr][nc] 置 0，切忌出队时才标记。",
          "扩展与大数据追问：若网格动态增加格子并实时查最大面积，改用带 size 数组的并查集；若矩阵大到内存放不下，可按行流式读取并用两行滚动并查集合并。"
        ],
        example: "举个高频踩坑例：2×2 全是 1 的网格里，如果 BFS 在出队时才标记 0，起点 (0,0) 的两个邻居 (0,1) 和 (1,0) 会把 (1,1) 重复入队两次；在网格很大时重复入队会呈指数级炸内存，所以入队即沉岛是必讲细节。"
      },
      knowledgePoints: {
        summary: "遍历网格，遇到未访问的 1 时启动四方向 DFS/BFS，边访问边原地置 0 标记防重复，累加连通块面积并更新最大值，时间 O(MN)。",
        keyPoints: [
          "连通定义确认：面试先确认是 4 方向（上下左右）还是 8 方向（含对角线，如“水域大小”题）；LC 695 为 4 方向。",
          "原地标记（沉岛法）：进入格子立即将 grid[r][c] = 0，省去 O(MN) 额外 visited 数组；若面试官不允许修改原矩阵，则使用独立的 visited 布尔矩阵。",
          "递归 DFS 写法最简洁；若网格极大（如 1000×1000 蛇形连通块），递归深度可达 10^6 会导致栈溢出（StackOverflowError），此时必须改用显式队列 BFS 或显式栈迭代 DFS。",
          "复杂度：每个格子最多被访问常数次，时间复杂度 O(MN)，空间复杂度最坏 O(MN)。"
        ],
        followUps: [
          "如果网格数据动态增加水域，每次增加后实时查询最大湖面积怎么办：改用并查集（Union-Find）维护每个连通块的 size，单次合并近似 O(1)。",
          "如果矩阵大到内存装不下（如 10 万 × 10 万行）：按行流式读取，仅保留上一行和当前行的并查集状态滚动合并。"
        ],
        pitfalls: [
          "BFS 实现时在“出队”时才标记 visited 而不是在“入队”时标记，会导致同一格子被相邻节点重复入队，时间和内存爆炸。",
          "边界越界检查漏判 r < 0 || r >= rows || c < 0 || c >= cols。"
        ],
        codeOrDiagram: `function maxAreaOfIsland(grid) {
  const rows = grid.length, cols = grid[0]?.length || 0;
  let maxArea = 0;
  const dirs = [[1, 0], [-1, 0], [0, 1], [0, -1]];

  function bfs(sr, sc) {
    let area = 0;
    const queue = [[sr, sc]];
    grid[sr][sc] = 0; // 入队即标记，防止重复入队
    for (let head = 0; head < queue.length; head++) {
      const [r, c] = queue[head];
      area++;
      for (const [dr, dc] of dirs) {
        const nr = r + dr, nc = c + dc;
        if (nr >= 0 && nr < rows && nc >= 0 && nc < cols && grid[nr][nc] === 1) {
          grid[nr][nc] = 0;
          queue.push([nr, nc]);
        }
      }
    }
    return area;
  }

  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      if (grid[r][c] === 1) maxArea = Math.max(maxArea, bfs(r, c));
    }
  }
  return maxArea;
}`
      }
    },
    {
      id: "algo-14",
      topicId: "algorithms",
      subtopic: "工程字符串解析",
      question: "高频工程手撕两题：① 提取 URL 链接中的查询参数；② 比较两个 SemVer 版本号高低（类似 LeetCode 165）。",
      difficulty: "basic",
      tracks: ["frontend", "backend"],
      postIds: ["hl-22", "hl-38"],
      answer: {
        directAnswer: "工程解析题考的是边界完整性。URL 解析要先截掉 #hash 再找第一个 ?，按 & 拆段后用 indexOf('=') 拆键值，再 decodeURIComponent 并合并同名 key 为数组；版本号比较按 '.' 切分逐段转整数比大小、缺段补 0，绝不能按字符串字典序比。",
        steps: [
          "URL 参数解析要点：先 split('#')[0] 截断锚点，定位首个 '?' 后的 query，按 '&' 分割；每段用 indexOf('=') 分离 key/value 防止 value 里含 '=' 被截断，对键值 decodeURIComponent（加 try/catch 防非法编码报错），重复 key 聚合成数组，顺带说明生产优先用 new URL(str).searchParams。",
          "SemVer 版本号比较：按 '.' 切分后遍历到 max(len1, len2)，越界段补 0，逐段按数值比较而非字符串比较（比如 1.10 > 1.2，1.0.0 === 1.0）。",
          "进阶规范加分：主动补充 SemVer 2.0 细节——'+build' 构建元数据不参与大小比较，带 '-alpha/-beta' 预发布标签的版本低于同号正式版；若单段数字超 64 位整数，可去前导 0 后先比长度再比字典序。"
        ],
        example: "像 \"https://a.com?k=1=2&tag=a&tag=b#top\"：先去 #top 再用 indexOf('=') 拆，就能准确得到 { k: \"1=2\", tag: [\"a\", \"b\"] }；版本号里 \"1.0.0-beta\" < \"1.0.0\" 且 \"1.10\" > \"1.2\"，把这几个用例主动口述出来面试官通常会直接过。"
      },
      knowledgePoints: {
        summary: "工程解析题重在边界完整：URL 解析要处理 hash 截断、decodeURIComponent、无值键、重复同名 key 和 value 内含 '='；SemVer 比较要逐段转数字补零，并能说明预发布标签（-alpha < 正式版）规则。",
        keyPoints: [
          "URL 参数提取步骤：① 先按 '#' 截断去掉 hash 片段；② 按第一个 '?' 取 query 部分；③ 按 '&' 分割，每项用 indexOf('=') 拆 key/val（避免 value 中含 '=' 被 split('=') 截断）；④ 对 key/val 做 decodeURIComponent（'+' 按需还原空格）；⑤ 同名 key 合并为数组，空 key 忽略。",
          "生产优先使用标准 API `new URL(str).searchParams`，手撕时主动说明并补全手写实现。",
          "版本号比较（LC 165 基础版）：按 '.' 切分数组，循环至 max(len1, len2)，缺段补 0，逐段按整数（而非字典序！）比较，如 1.10 > 1.2，1.0.0 === 1.0。",
          "完整 SemVer 2.0 规范扩展：`MAJOR.MINOR.PATCH[-prerelease][+build]`，构建元数据 `+build` 不参与优先级比较；带预发布标签的版本低于同号正式版（`1.0.0-alpha.1 < 1.0.0-beta < 1.0.0`），预发布段内纯数字按数值比、含字母按 ASCII 比且数字段 < 字母段。"
        ],
        followUps: [
          "如果版本号数字极大（超过 64 位整数）怎么比较：去掉前导 0 后先比字符串长度，长度相同再按字典序比较，空间 O(1) 可用双指针逐段扫。",
          "URL 中出现非法百分号编码（如 `%E0%A4%A`）导致 `decodeURIComponent` 抛 URIError 怎么办：用 try/catch 降级保留原字符串，防止单个脏参数导致整页崩溃。"
        ],
        pitfalls: [
          "直接按字符串字典序比较版本号，错判 '1.9' > '1.10'。",
          "URL 解析先 split('?') 再 split('&') 却没先剥离 `#hash`，导致最后一个参数的值尾巴粘上 `#section`。"
        ],
        codeOrDiagram: `// 1. 手写 URL 查询参数解析（支持重复 key、hash 截断、值含 '='）
function parseQuery(url) {
  const noHash = url.split("#")[0];
  const qIdx = noHash.indexOf("?");
  if (qIdx === -1) return {};
  const result = {};
  for (const part of noHash.slice(qIdx + 1).split("&")) {
    if (!part) continue;
    const eqIdx = part.indexOf("=");
    const rawK = eqIdx === -1 ? part : part.slice(0, eqIdx);
    const rawV = eqIdx === -1 ? "" : part.slice(eqIdx + 1);
    const k = decodeURIComponent(rawK.replace(/\\+/g, " "));
    const v = decodeURIComponent(rawV.replace(/\\+/g, " "));
    if (k in result) result[k] = Array.isArray(result[k]) ? [...result[k], v] : [result[k], v];
    else result[k] = v;
  }
  return result;
}

// 2. 比较版本号（LC 165 核心 + 去除 +build 扩展）
function compareVersion(v1, v2) {
  const a = v1.split("+")[0].split("-")[0].split(".");
  const b = v2.split("+")[0].split("-")[0].split(".");
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) {
    const x = i < a.length ? parseInt(a[i], 10) : 0;
    const y = i < b.length ? parseInt(b[i], 10) : 0;
    if (x !== y) return x > y ? 1 : -1;
  }
  return 0;
}`
      }
    },
    {
      id: "algo-15",
      topicId: "algorithms",
      subtopic: "排序算法与 Top-K 选型",
      question: "手写快速排序与冒泡排序；对比主流排序的复杂度与稳定性；4000 个数据找最小的 5 个，冒泡、快排、堆排谁最快？",
      difficulty: "medium",
      tracks: ["backend", "qa", "frontend"],
      postIds: ["hl-3", "hl-13", "hl-22", "hl-28", "hl-33"],
      answer: {
        directAnswer: "快排靠随机 pivot 双指针分区实现平均 O(n log n)、不稳定；冒泡加 swapped 剪枝最好 O(n)、稳定。4000 个数找最小 5 个无需全排：容量 5 的大顶堆（O(N log K)）与 5 轮部分冒泡（约 2 万次比较）均快于完整快排（约 4.8 万次），工程首选大顶堆。",
        steps: [
          "手写与防退化：快排用随机 pivot + 左右双指针交换分区，遇到大量重复值可升级三路快排；冒泡每轮把极值推到一端并配 swapped 标志，整轮无交换提前结束。",
          "主流排序横向对比：快排平均 O(n log n)/最坏 O(n²)/不稳定；归并稳定 O(n log n) 但需 O(n) 空间，适合链表与外排；堆排稳定 O(n log n) 且 O(1) 空间但不稳定、缓存局部性差。",
          "N=4000、K=5 定量选型：完整快排约 4000×log2(4000) ≈ 4.8 万次；5 轮部分冒泡仅约 5×4000 = 2 万次且顺序访存 Cache 极好；容量 5 的大顶堆绝大多数元素只需 1 次堆顶比较即可跳过，比较次数甚至更少且支持海量流式数据；若 K 很大但不需要有序，则选快速选择 O(N)。"
        ],
        example: "面试官问“4000 找最小 5 个”往往是在考你会不会死背“快排一定比冒泡快”：直接算给面试官听——5 轮冒泡仅 2 万次、容量 5 大顶堆约 4000+ 次比较（仅比堆顶小时下沉 log2(5)≈2.3 步），两者都吊打完整快排的 4.8 万次。"
      },
      knowledgePoints: {
        summary: "快排平均 O(n log n) 靠随机/三数取中防最坏 O(n²)；4000 个数据找最小 5 个时，只做 5 轮的冒泡（约 2 万次比较）与容量 5 的大顶堆（O(n log k)）均显著快于完整快排，若只需前 k 小且 k 极小，大顶堆/部分冒泡最优。",
        keyPoints: [
          "快速排序原理：选基准 pivot 分区，使左侧 ≤ pivot、右侧 ≥ pivot，递归排左右。平均时间 O(n log n)，最坏（已有序且固定选端点）退化 O(n²)，空间 O(log n) 递归栈，不稳定。",
          "归并排序原理：分治均分再合并有序子数组，最好/平均/最坏稳定 O(n log n)，空间 O(n)，稳定排序（适合链表排序与外部排序）。",
          "冒泡排序优化：加 swapped 标志位，若一轮无交换提前结束，最好时间 O(n)，平均/最坏 O(n²)，空间 O(1)，稳定排序。",
          "Top-K 选型（N=4000, K=5 找最小 5 个）：① 完整快排约 4000×12 ≈ 4.8 万次；② 维护大小为 5 的大顶堆：仅在元素小于堆顶时才下沉，时间 O(N log K)，且支持流式数据；③ 仅执行 5 轮冒泡（把最小沉到前端）比较约 5×4000 = 2 万次且零额外空间（但 k 变大如 k=500 时立即劣于堆排和快速选择 O(N)）。面试时应同时给出理论复杂度与 N=4000, K=5 的定量估算！"
        ],
        followUps: [
          "为什么 Java 对象数组用 TimSort（归并+插入）而基本类型用 Dual-Pivot QuickSort：对象排序需要稳定性（相等键保持原序），基本类型无身份区别且双轴快排缓存局部性极佳、原地无需 O(n) 额外内存。",
          "大量重复元素下快排怎么防退化：采用三路快排（荷兰国旗切分 < / == / > pivot），相等段不再递归。"
        ],
        pitfalls: [
          "手写快排不随机选 pivot 也不做三路/双向扫描，遇到全相等数组或有序数组直接退化 O(n²) 甚至爆栈。",
          "Top-K 找“最小的 5 个”误建小顶堆（把 4000 个全入堆变成 O(N + K log N)）；流式 Top-K 找最小 K 个要用大顶堆（堆顶是当前第 K 小，比堆顶小才替换）。"
        ],
        codeOrDiagram: `// 随机基准双指针快排（防有序/全同数组退化）
function quickSort(arr, l = 0, r = arr.length - 1) {
  if (l >= r) return arr;
  const pivot = arr[l + Math.floor(Math.random() * (r - l + 1))];
  let i = l, j = r;
  while (i <= j) {
    while (arr[i] < pivot) i++;
    while (arr[j] > pivot) j--;
    if (i <= j) { [arr[i], arr[j]] = [arr[j], arr[i]]; i++; j--; }
  }
  quickSort(arr, l, j);
  quickSort(arr, i, r);
  return arr;
}

// 排序复杂度速查表：
// 算法     | 平均       | 最坏       | 最好       | 空间     | 稳定
// 冒泡排序 | O(n²)      | O(n²)      | O(n)       | O(1)     | 稳定
// 快速排序 | O(n log n) | O(n²)      | O(n log n) | O(log n) | 不稳定
// 归并排序 | O(n log n) | O(n log n) | O(n log n) | O(n)     | 稳定
// 堆排序   | O(n log n) | O(n log n) | O(n log n) | O(1)     | 不稳定`
      }
    },
    {
      id: "algo-16",
      topicId: "algorithms",
      subtopic: "随机抽样与洗牌",
      question: "等概率无放回随机抽样：① 不可变奖励配置数组（长 N）等概率无放回抽 x 个，如何高效实现？② 4 元素 list 每次调接口随机返回一个不重复索引的元素，如何设计？",
      difficulty: "medium",
      tracks: ["backend", "qa"],
      postIds: ["hl-3", "hl-26"],
      answer: {
        directAnswer: "不可变长数组抽 x 个，全量拷贝洗牌 O(N) 太浪费，最优解是「稀疏哈希表模拟局部 Fisher-Yates」，只存被交换过的映射，严格 O(x) 时间空间且不改原数组。4 元素按次调用可用预洗牌加原子游标顺序弹，或维护剩余长度 rem 与末尾交换。",
        steps: [
          "稀疏局部 Fisher-Yates 实现：维护 Map<idx, realIdx> 存虚拟交换映射。第 i 步（0..x-1）在 [i, N-1] 随机取 r，实际命中的原数组索引是 map.get(r) ?? r，随即把位置 i 当前逻辑值 map.get(i) ?? i 写进 map.set(r, ...)，等价于把已抽位置逻辑换到前面。",
          "严格等概率与避坑：不能用“循环随机 + Set 去重”，当 x 接近 N 时会严重碰撞退化；也不能每步都在全区间 [0, N-1] 交换，必须在剩余区间 [i, N-1] 抽取才能保证每个元素被抽中概率严格等于 x/N。",
          "4 元素接口与进阶扩展：小列表每次调接口返回不重复索引，并发高时推荐预先洗牌 + AtomicInteger CAS 游标递增弹出（耗尽后按业务约定重置或报错）；若流式未知长度 N 则改用蓄水池抽样，带权重抽样则用前缀和二分或树状数组。"
        ],
        example: "假设奖励池有 N=100,000 件配置且只读共享，每次抽奖抽 x=5 件：稀疏 Fisher-Yates 的 Map 最多只存 5 个键值对，耗时微秒级且零污染全局配置。"
      },
      knowledgePoints: {
        summary: "不可变数组无放回抽 x 个用“稀疏哈希表模拟局部 Fisher-Yates 洗牌”，时间与空间均为 O(x) 且不修改原数组；小规模按次调用接口可用预洗牌游标或剩余区间交换指针。",
        keyPoints: [
          "痛点分析：原配置数组不可变（多协程/玩家共享只读），若每次拷贝整份 O(N) 数组再洗牌，在 N 很大而 x 很小时极其浪费内存和 CPU。",
          "稀疏映射局部 Fisher-Yates（时间 O(x)、空间 O(x)）：维护一个仅记录被交换位置的 Map<idx, realIdx>，第 i 步（0..x-1）在 [i, N-1] 随机取 r，输出 swapped.get(r) ?? r，再把位置 i 的当前值写入 swapped.set(r, swapped.get(i) ?? i)。",
          "数学等概率证明：第 1 次选中某元素概率 1/N；第 2 次选中概率 (N-1)/N × 1/(N-1) = 1/N；归纳得每个元素被抽中概率严格为 x/N。",
          "4 元素 list 每次调接口返回不重复索引：① 有状态对象维护一份索引副本 [0,1,2,3] 与剩余长度 rem（初始 4），每次在 [0, rem-1] 随机取 idx，与末尾 rem-1 交换并 rem--（全部耗尽后按业务约定重置或返回空）；② 或初始化直接 Fisher-Yates 洗牌后用原子游标顺序弹出，高并发下只需 AtomicInteger CAS 自增。"
        ],
        followUps: [
          "如果 N 未知（流式数据）要等概率抽 x 个怎么办：蓄水池抽样（Reservoir Sampling），前 x 个直接入池，第 i 个（i > x）以 x/i 概率随机替换池中一个元素。",
          "如果奖励有不同权重（如 SSR 1%、SR 9%、R 90%）无放回抽 x 个怎么做：前缀和 + 二分抽选后动态扣减（小规模）或带权树状数组 / 线段树支持 O(log N) 抽样与置零。"
        ],
        pitfalls: [
          "用死循环“随机取索引 + Set 去重”在 x 接近 N 时会发生严重碰撞退化（赠券收集问题 O(N log N) 甚至抖动）。",
          "洗牌时每步都在全范围 [0, N-1] 随机交换（产生 N^N 种路径无法被 N! 整除），导致分布不均匀；必须在剩余区间 [i, N-1] 抽取。"
        ],
        codeOrDiagram: `// 不可变数组 O(x) 时间 O(x) 空间等概率无放回抽 x 个（稀疏 Fisher-Yates）
function sampleWithoutReplacement(readonlyArr, x) {
  const n = readonlyArr.length;
  if (x > n) throw new RangeError("x exceeds array length");
  const map = new Map(); // 仅记录发生过交换的虚拟索引映射
  const res = [];
  for (let i = 0; i < x; i++) {
    const r = i + Math.floor(Math.random() * (n - i));
    const pickedIdx = map.has(r) ? map.get(r) : r;
    res.push(readonlyArr[pickedIdx]);
    // 把位置 i 的当前逻辑值挪到 r，相当于交换 arr[i] 与 arr[r]
    map.set(r, map.has(i) ? map.get(i) : i);
  }
  return res;
}`
      }
    },
    {
      id: "algo-17",
      topicId: "algorithms",
      subtopic: "海量数据处理",
      question: "只有 4GB 内存，如何在 16GB 的纯文本数字文件中找出出现次数最多的数字（Top-1 / Top-K）？",
      difficulty: "medium",
      tracks: ["qa", "backend"],
      postIds: ["hl-33"],
      answer: {
        directAnswer: "内存装不下大文件时，标准解法是「外部哈希分片 + 逐片内存统计」。流式读取 16GB 文件按 hash(num) % 64 写入 64 个小文件（单片 ~256MB），确保相同数字必落同片；再逐片读入内存建 HashMap 统计频次并更新全局 Top-1/Top-K，算完即释放。",
        steps: [
          "第一步流式哈希分片：给每个分片配几 MB 的写缓冲（避免逐行刷盘随机写），流式读取大文件按 hash(num) % 64 落盘；分片数要留足余量，因为 HashMap 对象和字符串的内存膨胀通常是原始文本的 3~5 倍，不能只按 16/4=4 片去切。",
          "第二步逐片统计汇总：依次把每个 ~256MB 的 chunk 读入内存建 HashMap<num, count>，记录该片最高频数字（Top-K 则把每片结果喂给容量 K 的全局小顶堆），处理完立刻释放 Map。",
          "第三步处理数据倾斜兜底：如果某个分片因为哈希冲突或超热数字仍然超过 4GB，就对该分片换一个哈希盐值（salt）做二级递归分片，或者直接对它做外部归并排序后单遍线性扫描计数。"
        ],
        example: "16GB 文本切 64 片后单片约 256MB，即使 HashMap 膨胀 4 倍也才 1GB，在 4GB 内存机器上非常稳妥；如果面试官追问允许近似统计的实时流场景，可以顺口补上 Count-Min Sketch + 小顶堆。"
      },
      knowledgePoints: {
        summary: "核心思路是“分而治之（外部哈希分片）”：先按 hash(num) % M 把大文件拆成若干可装入内存的小文件，保证相同数字必落同一分片，再逐片内存哈希统计并合并全局 Top-1 / Top-K。",
        keyPoints: [
          "第一步：流式哈希分片。逐行流式读取 16GB 文件，计算 h = hash(num) % M（例如 M = 32 或 64，每片平均 256MB~512MB，考虑 HashMap 开销约 3~4 倍，留足安全余量远小于 4GB），写入对应临时小文件 chunk_h.txt。",
          "核心不变式：相同数字的 hash 值必然相同，因此一个数字的全部出现次数一定完整落在同一个分片中，分片之间完全独立。",
          "第二步：逐片统计。依次读取每个 chunk_h.txt 到内存 HashMap<num, count> 统计频次，记录该分片最大值（或维护容量为 K 的全局小顶堆），处理完立刻释放 Map 内存再处理下一片。",
          "数据倾斜应对：若某单个高频热点或哈希碰撞导致单个 chunk 仍超过 4GB，对该大 chunk 换一个哈希种子（salt）做二级递归分片，或直接外排序（归并排序后单遍线性扫描计数）。"
        ],
        followUps: [
          "如果内存只有 1GB 且要找 Top-100 呢：增加分片数 M（如 128 片），每片统计后将其局部 Top-100 推入一个容量为 100 的全局小顶堆。",
          "如果允许极小误差且追求单遍极速统计（如实时流热点探测）：使用 Count-Min Sketch（多组哈希计数数组取最小值）估算频率 + 小顶堆跟踪热点。"
        ],
        pitfalls: [
          "忽略 HashMap/字符串对象本身的内存膨胀系数（如 Java HashMap<String, Long> 实际占用往往是原始文本的 3~5 倍），分片数设得太小（如 M=4）导致 OOM。",
          "分片写入时每读一行就 flush 磁盘导致随机小 I/O 极慢，应为每个分片输出流配备几 MB 的写缓冲区（BufferedWriter）。"
        ],
        codeOrDiagram: `16GB 大文件（流式读取）
      │
      ▼  hash(num) % 64（相同数字必落同一分片）
┌──────────┬──────────┬─────┬──────────┐
│ chunk_0  │ chunk_1  │ ... │ chunk_63 │  (每片 ~256MB)
└────┬─────┴────┬─────┴─────┴────┬─────┘
     │          │                │  依次单独加载进 4GB 内存
     ▼          ▼                ▼
  HashMap    HashMap          HashMap    (统计单片频次后即释放内存)
     │          │                │
     └──────────┴───────┬────────┘
                        ▼
             全局 Max / 容量 K 小顶堆 -> 输出最终 Top-1 / Top-K`
      }
    },
    {
      id: "algo-18",
      topicId: "algorithms",
      subtopic: "智力题与概率推理",
      question: "经典智力与概率两连：① 双蛋问题：100 层楼、2 个玻璃球，最少抛几次一定测出临界楼层？② 抽卡概率：无保底均匀概率下，十连出金（≥1 金）概率 64%，问五连出金概率是多少？",
      difficulty: "medium",
      tracks: ["qa", "backend"],
      postIds: ["hl-13", "hl-15"],
      answer: {
        directAnswer: "双蛋问题答案是最少 14 次，核心思路不是二分也不是固定步长，而是「步长每次递减 1」让所有区间的最坏总次数完全拉平，满足 k(k+1)/2 ≥ 100 解得 k=14。抽卡概率答案是 40%，遇到独立试验求「至少中一次」永远先转对立事件：十连全黑概率 36%，五连全黑就是开根号 60%，所以五连出金是 1 - 60% = 40%。",
        steps: [
          "双蛋问题推导：如果第一颗球每次多扔 1 次，一旦摔碎留给第二颗球线性扫的预算就要少 1 次，因此第一颗球跨度必须依次设为 k, k-1, k-2...1；令 k(k+1)/2 ≥ 100，13 时为 91 不够，14 时为 105 刚好覆盖，投放点是 14, 27, 39, 50...。",
          "抽卡概率计算：设单抽不出金概率为 q，十连出金 64% 说明十连全黑 q^10 = 1 - 0.64 = 0.36；五连全黑就是 q^5 = √0.36 = 0.60，反过来五连至少出一金的概率就是 1 - 0.60 = 40%，切忌误算成 64%÷2=32%。",
          "高频追问拓展：若把双蛋推广到 K 个蛋 N 层楼（LC 887），用 DP 定义 dp[k][m] = dp[k-1][m-1] + dp[k][m-1] + 1 表示 k 个蛋扔 m 次最多测几层；若抽卡带软/硬保底，则各抽不再独立，需按状态期望递推。"
        ],
        example: "验算双蛋 14 次：第一球扔 14 层碎了，第二球从 1 测到 13 最多 1+13=14 次；若前 3 次扔 14、27、39 都没碎、第 4 次扔 50 碎了，第二球测 40~49 最多 4+10=14 次，任何临界楼层的最坏次数都被死死封顶在 14 次。"
      },
      knowledgePoints: {
        summary: "双蛋问题用“等步长递减”平衡最坏总次数，令 k+(k-1)+...+1 ≥ 100 得最少 14 次；抽卡概率用对立事件“全不中”开方：十连无金 36% → 五连无金 √0.36 = 60% → 五连出金 40%。",
        keyPoints: [
          "双蛋问题核心直觉：若第一个球用固定步长（如每 10 层扔一次），在 10 层碎要扔 1+9=10 次，在 100 层碎要扔 10+9=19 次，最坏情况被后段拉高。要使所有区间的最坏总次数都相等（均为 k），每多扔一次第一颗球，下一跳的跨度就必须减少 1 层。",
          "双蛋数学求解：第一颗球依次扔在 k, k+(k-1), k+(k-1)+(k-2)... 层，总覆盖楼层 k(k+1)/2 ≥ 100。代入 k=13 得 91 < 100，k=14 得 105 ≥ 100，故最少 14 次（投放序列：14, 27, 39, 50, 60, 69, 77, 84, 90, 95, 99, 100）。",
          "抽卡概率核心技巧：独立重复试验求“至少成功 1 次”，永远先转对立事件“一次都没中”。设单抽不中概率为 q。",
          "抽卡计算步骤：十连出金 64% ⇒ 十连全黑 q^10 = 1 - 0.64 = 0.36 ⇒ 五连全黑 q^5 = √(q^10) = √0.36 = 0.60 ⇒ 五连出金 = 1 - 0.60 = 40%。"
        ],
        followUps: [
          "双蛋扩展到 K 个鸡蛋、N 层楼（LC 887）：转化状态定义！令 dp[k][m] = 有 k 个蛋、最多扔 m 次能测出的最高楼层，转移方程 dp[k][m] = dp[k-1][m-1] + dp[k][m-1] + 1，找到首个 ≥ N 的 m，时间 O(K log N)。",
          "若游戏抽卡有“软保底”（如 70 抽后每抽概率递增）或“90 抽硬保底”，还能直接开方吗：不能，各次抽卡不再独立同分布，需要按状态转移（马尔可夫链 / 期望递推）计算综合出金率。"
        ],
        pitfalls: [
          "双蛋问题直接套二分法：第一颗球扔 50 层碎了后只剩 1 颗球，必须从 1 到 49 逐层线性试，最坏高达 50 次！",
          "抽卡概率直接拿 64% ÷ 2 = 32%，忽略了独立事件是“乘法”而非“加法”叠加。"
        ],
        codeOrDiagram: `【双蛋递减步长示意图（k = 14）】
楼层跳跃: 14 -> 27 -> 39 -> 50 -> 60 -> 69 -> 77 -> 84 -> 90 -> 95 -> 99 -> 100
本段跨度: 14    13    12    11    10     9     8     7     6     5     4     1
若该层碎: 第1球次数 + 线性扫描(跨度-1) <= 14 次（全程最坏严格封顶 14 次）

【抽卡对立事件公式】
P(十连 >= 1金) = 1 - q^10 = 0.64  ==>  q^10 = 0.36
P(五连 >= 1金) = 1 - q^5  = 1 - sqrt(0.36) = 1 - 0.6 = 40%`
      }
    },
    {
      id: "algo-19",
      topicId: "algorithms",
      subtopic: "线性数据结构对比",
      question: "数组和链表的核心区别与优缺点是什么？有没有兼具两者优点的折中数据结构？",
      difficulty: "basic",
      tracks: ["qa", "backend"],
      postIds: ["hl-13", "hl-28", "hl-32"],
      answer: {
        directAnswer: "数组物理连续，胜在 O(1) 随机访问与高 CPU Cache 命中率，但中间增删 O(n) 且需扩容；链表离散分配，已知节点增删 O(1) 但随机访问 O(n) 且易 Cache Miss。折中结构用「分块数组 + 链式/多级索引」，如块状链表（deque）、跳表和 B+ 树。",
        steps: [
          "内存布局与缓存局部性：除了背 O(1)/O(n) 复杂度，一定要点出 CPU Cache Line（64B）——数组连续访问能吃满硬件预取，工程里很多中间插入场景下连续数组配合 memmove 甚至比先 O(n) 寻址再 O(1) 改指针的链表还快。",
          "准确表述操作复杂度：随机访问数组 O(1) 对比链表 O(n)；增删时要强调链表只有「已知前驱节点」才是 O(1)，按值或按索引定位依然 O(n)；扩容方面数组需整块重分配拷贝，链表无扩容抖动。",
          "给出三类折中数据结构：① 块状链表（如 std::deque），节点内部存定长小数组兼顾局部性与减少搬移；② 跳表（Redis ZSet），有序链表加多级索引实现 O(log n) 查改；③ B+ 树，叶子页内部有序数组、页间双向链表，兼顾随机定位与范围顺序扫。"
        ],
        example: "面试官很喜欢听 Redis ZSet 为什么选跳表、C++ std::deque 为什么分段连续存储，以及 Java ArrayList 在多数遍历/尾部操作下完胜 LinkedList 的硬件缓存原因，千万别把折中结构答成不保序的哈希表。"
      },
      knowledgePoints: {
        summary: "数组胜在连续内存、O(1) 随机访问和极高的 CPU Cache 命中率；链表胜在 O(1) 已知位置增删与按需分配；折中结构通过“分块数组 + 链式/多级索引”（块状链表、B+ 树、跳表、C++ deque / Java ArrayDeque）兼顾查询与修改。",
        keyPoints: [
          "内存与缓存局部性（核心加分点）：数组物理连续，预取器与 CPU Cache Line（64 字节）命中率极高；链表节点堆上离散分配且每节点多存 1~2 个指针（8~16 字节元数据开销），遍历易 Cache Miss。",
          "操作复杂度对比：随机访问数组 O(1) vs 链表 O(n)；头部/中间插入删除（已知节点）链表 O(1) vs 数组 O(n) 搬移；数组扩容需重新申请并拷贝（均摊 O(1)），链表按需节点分配无整体扩容抖动。",
          "典型折中数据结构：① 块状链表（Unrolled Linked List，如 C++ std::deque）：每个链表节点存一段固定大小小数组，既提升缓存命中又减少中间插入搬移；② 跳表（SkipList，Redis ZSet）：给有序链表加多级索引，查询与增删均为 O(log n)；③ B+ 树：叶子节点以双向链表串联的有序数组页，兼顾随机定位与范围顺序扫描；④ 循环数组（ArrayDeque）：头尾增删均 O(1) 且连续内存。"
        ],
        followUps: [
          "为什么实际工程中即使有中间插入，很多场景下 ArrayList/std::vector 实测仍比 LinkedList 快：因为链表定位插入点也要 O(n) 指针追踪且 Cache Miss 严重，而数组连续内存 memmove 可被 SIMD 指令极速搬移。",
          "跳表和红黑树相比为什么 Redis 选了跳表：跳表范围查询（ZRANGE）只需沿底层链表顺序扫、并发细粒度加锁更容易、实现代码短且通过调整晋升概率 p（1/4）灵活权衡内存与查找高度。"
        ],
        pitfalls: [
          "笼统地说“链表增删都是 O(1)”——忽略了按索引或按值查找目标位置仍需 O(n)，只有持有前驱节点引用时才是 O(1)。",
          "回答折中结构只说“哈希表”（哈希表不保序，解决的是键值查找而非线性序列折中），应优先举跳表、块状链表/deque、B+ 树。"
        ],
        codeOrDiagram: `对比维度   | 数组 (Array/Vector) | 链表 (LinkedList)  | 块状链表 / B+树叶子 / 跳表
-----------+---------------------+--------------------+-----------------------------
物理布局   | 连续内存块          | 堆上离散节点       | 局部连续块 + 链式/多级指针
CPU Cache  | 极佳 (预取命中高)   | 较差 (指针跳转)    | 良好 (块内连续，兼顾索引)
随机访问   | O(1)                | O(n)               | O(sqrt(n)) 或 O(log n)
已知位增删 | O(n) 需搬移元素     | O(1) 改指针        | O(块长) 或 O(log n)
额外开销   | 预留扩容空间        | 每节点 1~2 指针    | 块元数据 / 多层前向指针`
      }
    },
    {
      id: "algo-20",
      topicId: "algorithms",
      subtopic: "树形结构与索引选型",
      question: "红黑树和 B+ 树有哪些核心区别与各自适用场景？红黑树具备哪些具体性质？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-3"],
      answer: {
        directAnswer: "红黑树和 B+ 树分别服务于内存与磁盘。红黑树靠 5 条颜色与黑高约束做到近似平衡、增删旋转 ≤3 次，适合内存高频有序存取；B+ 树对齐 16KB 磁盘页、非叶只存键和指针、叶子双向链表串联，3~4 层管千万数据大幅减磁盘 I/O 且利范围查询。",
        steps: [
          "背准红黑树 5 条性质：节点非红即黑、根为黑、NIL 叶子为黑、红节点不相邻、任意节点到后代 NIL 的黑高相同；它比严格平衡的 AVL 树旋转少（插入 ≤2 次、删除 ≤3 次），综合读写更稳。",
          "讲清与 B+ 树的两大本质差异：一是树高与 I/O——千万数据二叉树高约 24 层，放磁盘会触发 20+ 次随机 I/O，而 B+ 树单页上千指针只需 3 层；二是范围查询——B+ 树数据全在叶子且双向链表相连，顺着扫即可，无需像红黑树那样中序回溯。",
          "落到典型工程场景：红黑树用于内存有序容器与内核（Java TreeMap、HashMap 桶树化、C++ std::map、Linux epoll/CFS）；B+ 树用于持久化存储索引（MySQL InnoDB、PostgreSQL、Ext4/XFS）。"
        ],
        example: "定量对比最直观：InnoDB 16KB 数据页单页可放约 1170 个索引指针，3 层 B+ 树就能管约 2000 万行数据、仅需 1~3 次磁盘页读；同样数据量放红黑树里高达 24 层，这就是磁盘索引绝不用红黑树的核心原因。"
      },
      knowledgePoints: {
        summary: "红黑树是“内存友好的近似平衡二叉搜索树”，旋转少适合高频内存增删；B+ 树是“磁盘页友好的高扇出多路平衡树”，矮胖树高大幅减少磁盘 I/O 且天然适合范围查询。",
        keyPoints: [
          "红黑树 5 条核心性质：① 节点非红即黑；② 根节点为黑；③ 所有叶子（NIL 空哨兵）为黑；④ 红节点的子节点必为黑（不能连续两个红节点）；⑤ 任一节点到其所有后代 NIL 路径的黑节点数（黑高）相同。推论：最长路径不超过最短路径 2 倍，保证 O(log n) 读写且插入最多 2 次旋转、删除最多 3 次旋转。",
          "核心差异 1（树高与 I/O）：红黑树是二叉树，千万数据树高约 24 层，落盘会触发 20+ 次随机磁盘 I/O；B+ 树单页（InnoDB 16KB）可存上千指针，千万数据仅 3~4 层，只需 1~3 次磁盘 I/O。",
          "核心差异 2（数据存放与范围查询）：红黑树所有节点都存数据，范围查询需中序遍历回溯；B+ 树非叶子节点只存索引键（进一步提升扇出），全部数据落在叶子节点并用双向链表串联，范围查询与全表扫描效率极高。",
          "典型应用场景：红黑树用于内存有序容器与内核结构（Java TreeMap/HashMap 桶树化、C++ std::map、Linux epoll fd 管理与 CFS 调度）；B+ 树用于关系型数据库与文件系统索引（MySQL InnoDB、PostgreSQL、Ext4/XFS）。"
        ],
        followUps: [
          "红黑树和 AVL 树怎么选：AVL 严格要求左右子树高度差 ≤ 1，查找略快但插入/删除可能触发 O(log n) 次回溯旋转；红黑树放宽为“近似平衡”，写操作旋转为常数次，综合读写更均衡。",
          "为什么 B+ 树通常比 B 树更适合数据库索引：B 树非叶子节点也存整行记录，导致单页能放的 key 锐减、树高变深，且范围查询无法只扫叶子链表。"
        ],
        pitfalls: [
          "背红黑树性质时漏掉“任意路径黑高相同”或误说成“左右子树高度差不超过 1”（那是 AVL 树）。",
          "把 B+ 树的优势仅归结为“多叉树”，没讲清楚“非叶节点不存行数据 → 扇出放大 → 对齐 16KB 磁盘页减少 I/O”的因果链。"
        ],
        codeOrDiagram: `         [红黑树 (内存)]                     [B+ 树 (磁盘/DB)]
             (黑)                             [  10  |  50  ]        <-- 非叶节点仅存 Key
            /    \\                           /       |       \\
         (红)    (黑)               [1,5,9] <-> [10,22,40] <-> [50,80]  <-- 叶子双向链表存数据
         /  \\
      (黑)  (黑)

选型口诀：
- 内存内高频动态增删 + 单点有序查找  ==> 红黑树 (旋转少，O(log n))
- 磁盘/页存储 + 亿级数据 + 范围查询  ==> B+ 树 (3~4层极矮，叶子链表顺序扫)`
      }
    },
    {
      id: "algo-21",
      topicId: "algorithms",
      subtopic: "哈希表底层原理",
      question: "哈希表的底层工作原理是什么？发生哈希冲突时有哪些经典解决算法？",
      difficulty: "basic",
      tracks: ["backend", "qa"],
      postIds: ["hl-10", "hl-28"],
      answer: {
        directAnswer: "哈希表靠哈希函数把任意 Key 映射到定长数组槽位上实现均摊 O(1) 存取：算完哈希后通常对桶容量取模（2 的幂时用 hash & (cap - 1) 替代取模）定位下标，超过负载因子就扩容 Rehash。发生哈希冲突时，最常用的是链地址法和开放定址法，另外还有再哈希法和公共溢出区。",
        steps: [
          "核心定位与扩容机制：Key 经扰动函数混合高低位后映射到桶数组；随着元素增多，当 size / cap 超过负载因子（如 Java 0.75）会触发扩容迁移，像 Redis 为了不阻塞主线程还会用双哈希表做渐进式 Rehash。",
          "对比两大主流冲突解法：链地址法把冲突元素挂在同桶链表里（Java 8 链表 ≥8 且桶数组 ≥64 时转红黑树防碰撞退化），删除简单、抗高负载；开放定址法（线性/二次探测、双重哈希）直接在连续数组里找下一个空位，CPU Cache 局部性极好（Python dict、Go SwissTable），但删除要留墓碑且高负载下探测急剧变慢。",
          "补充其余策略与安全意识：还有多哈希函数切换的再哈希法、集中存放冲突项的公共溢出区；工程上也要防范哈希洪水攻击，常用随机哈希种子（SipHash）或桶树化兜底。"
        ],
        example: "可以顺带对比不同语言的实战选择：Java HashMap 用链地址法 + 0.75 负载因子 + 红黑树兜底，Python dict 和 Java ThreadLocalMap 用开放定址法追求紧凑内存和缓存命中，答出这点远超泛泛背概念。"
      },
      knowledgePoints: {
        summary: "哈希表通过哈希函数把键映射到定长数组槽位实现均摊 O(1) 存取；冲突解决主要分链地址法、开放定址法、再哈希法与公共溢出区四类，并靠负载因子触发扩容维持低冲突率。",
        keyPoints: [
          "核心流程：key → hash(key) 扰动混合高低位 → 取模定位桶下标（容量为 2 的幂时可用 hash & (cap - 1) 替代取模）→ 若桶内已有其他 key 则按冲突策略探测/挂载。",
          "冲突解决 ① 链地址法（拉链法）：同桶冲突元素挂成链表（或像 Java 8 HashMap 长度 ≥8 且数组 ≥64 时转为红黑树防哈希碰撞 DoS 退化 O(n)）。删除简单、对高负载因子容忍度高。",
          "冲突解决 ② 开放定址法：冲突后按探测序列在数组内找下一个空位（线性探测易产生一次聚集、二次探测减少聚集、双重哈希分散最均匀）。优点是全在连续数组内 CPU Cache 友好（如 Python dict、ThreadLocalMap、Go SwissTable），缺点是删除需放墓碑（tombstone）且负载因子高时性能急剧下降。",
          "冲突解决 ③ 再哈希法（Rehashing，准备多个哈希函数依次计算）；④ 建立公共溢出区（冲突元素统一放入独立溢出表）。",
          "扩容与 Rehash：当 size / capacity 超过负载因子（如 Java 0.75、Go 6.5/8），数组扩容并迁移元素；Redis 采用双哈希表“渐进式 Rehash”避免单次全量迁移阻塞主线程。"
        ],
        followUps: [
          "为什么 Java HashMap 负载因子默认选 0.75 而不是 0.5 或 1.0：空间利用率与冲突概率的泊松分布权衡，0.75 下单桶链表长度达到 8 的概率低于千万分之一。",
          "什么是哈希洪水（Hash Flooding）攻击及如何防范：攻击者构造大量相同哈希值的请求 Key 使拉链退化为 O(n) 打满 CPU；防护手段包括随机哈希种子（Go/Python SipHash）或桶树化（Java 8 红黑树）。"
        ],
        pitfalls: [
          "只知道拉链法，答不出开放定址法及其“墓碑删除”机制，或说不清开放定址在 Cache 局部性上的优势。",
          "误认为两个对象的 hashCode 相同就一定 equals（哈希允许不同对象碰撞；反之 equals 为 true 则 hashCode 必须相等）。"
        ],
        codeOrDiagram: `1) 链地址法 (Java HashMap / Redis):
   bucket[i] -> [K1,V1] -> [K2,V2] -> (长>=8转红黑树)

2) 开放定址法 (Python dict / ThreadLocalMap):
   [K1] [K2] [TOMBSTONE] [K3] [空]  <-- 冲突按 (h + f(i)) % cap 探测

3) 关键参数：
   Load Factor = 元素数 / 桶容量
   越低 -> 冲突越少但内存浪费；越高 -> 省内存但探测/链表变长`
      }
    },
    {
      id: "algo-22",
      topicId: "algorithms",
      subtopic: "图论与游戏寻路",
      question: "寻路算法：BFS 与 A*（A-Star）算法的原理、实现及启发函数设计要点是什么？",
      difficulty: "medium",
      tracks: ["backend"],
      postIds: ["hl-3"],
      answer: {
        directAnswer: "BFS 在无权图中用队列按层扩张，保证最短路但搜索面呈 O(d²) 膨胀；A* 用 f(n) = g(n) + h(n) 配合最小堆定向搜向终点（g 为已走代价，h 为启发预估），只要 h(n) 可采纳不高估真实代价，就能在少扩节点的同时严格保证最优路。",
        steps: [
          "BFS 与 A* 流程对比：BFS 用普通队列 + visited + parent，首次碰到终点回溯即可；A* 维护按 f(n) 排序的最小堆 OpenSet、已确定集合 ClosedSet 和 gScore 表，每次弹 f 最小节点，松弛邻居更优的 g 值并更新 parent 入堆。",
          "启发函数 h(n) 选型与性质：四方向网格选曼哈顿距离 |dx|+|dy|，八方向选对角/切比雪夫距离，自由移动选欧几里得距离；关键是不能高估真实距离，否则可能找不到最短路，而 h=0 时 A* 退化成 Dijkstra，丢掉 g 只看 h 则退化成容易绕弯的贪心搜索。",
          "大型游戏工程优化：真实 3D 地图直接对栅格跑 A* 仍太重，通常改用导航网格（NavMesh）减少节点数、用 JPS 跳点搜索或 HPA* 分层寻路加速，多怪追单玩家时则直接改用流场寻路（Flow Field）。"
        ],
        example: "在有凹形障碍物的地图里，如果误把 A* 写成只看 h(n) 的贪心搜索，角色会一头扎进凹槽死胡同再绕出来；加上已走代价 g(n) 后，一旦走进深坑 g 飙升，优先队列会自动切回外部更短的绕行分支。"
      },
      knowledgePoints: {
        summary: "BFS 像水波一样向四周无差别扩张，在无权图中保证找到最短路径；A* 引入评估函数 f(n) = g(n) + h(n) 结合优先队列定向朝终点搜索，只要启发函数 h(n) 可采纳（不高估真实代价），就能在大幅减少扩展节点的同时保证最优解。",
        keyPoints: [
          "BFS 寻路实现：用 FIFO 队列 + visited 集合 + parent 映射；从起点入队，每层向外扩展可通行邻居并记录 parent[next] = cur，首次到达终点后沿 parent 反向回溯路径。适合无权网格最短路，但搜索面积随距离呈 O(d²) 扩张。",
          "A* 评估函数：f(n) = g(n) + h(n)，其中 g(n) 是起点到 n 的已知实际代价，h(n) 是 n 到终点的预估启发代价。",
          "A* 数据结构与流程：维护 OpenSet（按 f 值排序的最小堆优先队列）与 ClosedSet（已确定最优节点）及 gScore 表；每次弹出 f 最小节点，松弛其邻居的 g 值，若更优则更新 parent 与 f 值并入堆。",
          "启发函数 h(n) 选择：四方向网格用曼哈顿距离 |dx|+|dy|；八方向用对角/切比雪夫距离；自由移动（如 NavMesh）用欧几里得距离。关键性质：可采纳性（h(n) ≤ h*(n) 绝不高估）保证找到最优路；h=0 时 A* 退化为 Dijkstra，h 权重过大（Weighted A*）牺牲最优性换取极速。"
        ],
        followUps: [
          "大型 3D 游戏地图里直接按格子跑 A* 还是太慢怎么办：使用导航网格（NavMesh，用凸多边形代替密集栅格）+ JPS（跳点搜索）+ 分层寻路（HPA*，跨区域先算粗粒度路点再算局部细节）。",
          "多个怪物同时追同一个玩家如何优化寻路：不用每个怪单独跑 A*，改用流场寻路（Flow Field），从目标点反向做一次全图 BFS/Dijkstra 生成方向向量场，所有单位直接查表移动。"
        ],
        pitfalls: [
          "把 A* 误写成只看 h(n) 而丢掉 g(n)（那是贪心最佳优先搜索 Greedy Best-First，遇到凹形障碍物会绕大弯找不到最短路）。",
          "在加权图里给 BFS 套“首次入队即最短”的假设——加权图必须用 Dijkstra 或 A*。"
        ],
        codeOrDiagram: `// A* 寻路核心伪代码（四方向网格，曼哈顿距离）
// f(n) = g(n) [已走代价] + h(n) [到终点估计代价]
function aStar(grid, start, goal) {
  const h = (r, c) => Math.abs(r - goal[0]) + Math.abs(c - goal[1]);
  const open = new MinHeap((a, b) => a.f - b.f); // 最小堆按 f 排序
  const gScore = new Map([[key(start), 0]]);
  const parent = new Map();
  open.push({ pos: start, f: h(...start) });

  while (!open.isEmpty()) {
    const { pos: [r, c] } = open.pop();
    if (r === goal[0] && c === goal[1]) return rebuildPath(parent, goal);
    const curG = gScore.get(key([r, c]));
    for (const [nr, nc] of neighbors(grid, r, c)) {
      const nextG = curG + 1;
      const nk = key([nr, nc]);
      if (nextG < (gScore.get(nk) ?? Infinity)) {
        gScore.set(nk, nextG);
        parent.set(nk, [r, c]);
        open.push({ pos: [nr, nc], f: nextG + h(nr, nc) });
      }
    }
  }
  return []; // 无可达路径
}`
      }
    }
  ]);
})(typeof window !== "undefined" ? window : globalThis);
