import { range, money, pending, workUnits, reference } from "./pricing.ts";
import { plain } from "./revision.ts";
import { solution } from "./solutions.ts";
import { examples, peers, priorities, comparisons } from "./casebook.ts";
import { designs, scenes } from "./playbook.ts";
import { paper } from "./paper.ts";
type Analysis = ReturnType<typeof import("./engine.ts").diagnose>;
const pad = (n: number) => String(n).padStart(2, "0");
const box = (title: string, p: string, tone = "panel") =>
  `<div class="${tone}"><h3>${title}</h3><p>${p}</p></div>`;
const row = (title: string, p: string) =>
  `<div class="row"><b>${title}</b><p>${p}</p></div>`;
const table = (heads: string[], rows: string[][], widths: number[] = []) =>
  `<table><thead><tr>${heads.map((x, i) => `<th${widths[i] ? ' style="width:' + widths[i] + '%"' : ""}>${x}</th>`).join("")}</tr></thead><tbody>${rows.map((line) => `<tr>${line.map((c) => `<td>${c}</td>`).join("")}</tr>`).join("")}</tbody></table>`;
const block = (title: string, content: string) =>
  `<div><h3 style="margin-bottom:8px">${title}</h3>${content}</div>`;
const menu = [
  "结论",
  "同行",
  "差距",
  "方案一",
  "实施一",
  "方案二",
  "实施二",
  "方案三",
  "实施三",
  "预算",
  "依据",
  "月费",
  "实施",
  "验收",
  "决策",
];
const captions = [
  "行业",
  "团队",
  "难题",
  "资料",
  "样本",
  "接入",
  "复核",
  "预算",
];
export function renderReport(
  a: number[],
  r: Analysis,
  sampleName: string,
  budget?: number,
) {
  const [sector, size, pain, storage, data, access, review, band] = a;
  const sample = examples.find((x) => x.name === sampleName);
  const original =
    sample &&
    sample.answers.every((v, i) => v === a[i]) &&
    budget === undefined &&
    r.profile[1].includes("人") &&
    /[–以]/.test(r.profile[1]);
  const name = sample
    ? sample.name + (original ? "" : " · 调整版")
    : r.profile[0] + "企业";
  const profile = r.profile;
  const firstSolution = solution(a, r, 0);
  const primary = r.items[0],
    d = designs[pain],
    scene = scenes[sector][pain],
    bench = peers(a);
  const lead = review === 2 ? "待指定的业务复核人" : profile[6];
  const clearance =
    review === 2
      ? "先指定复核人和替补。确认前只能用模拟数据做内部演练，不得向客户或业务系统发布结果。"
      : "由" +
        lead +
        "签署标准答案，指定一名替补。未经复核的输出必须留在内部。";
  const cap = r.cap;
  const blocked =
    cap === undefined
      ? "先核预算"
      : cap < primary.low
        ? "先缩小范围"
        : cap < primary.high
          ? "先锁定上限"
          : "可评审试点";
  const status =
    review === 2 ? "先指定复核人" : data === 0 ? "先整理样本" : blocked;
  const budgetAdvice =
    cap === undefined
      ? "尚无明确的预算上限。先限定试点范围，核对启动及持续费用，再确定可批额度。"
      : cap < primary.low
        ? `以 ${money(cap)} 为上限，距已知启动费低值还差 ${money(primary.low - cap)}。先用现有工具验证，不签完整范围合同。`
        : cap < primary.high
          ? `以 ${money(cap)} 为上限，已知启动费高值会超出 ${money(primary.high - cap)}。先把字段与版式固定，要求实施方拆出可取消的工作并书面确认上限。`
          : `按 ${money(cap)} 上限试算，优先项启动费高值后尚余 ${money(cap - primary.high)}。核清未计费用后再决定是否启动。`;
  const [base, proof] = [
    [
      "能找到原始业务痕迹，但需把分散的材料整理成可查记录。",
      "拿一份纸档或聊天记录，由两人分别录入同一模板，核对有分歧的字段。",
    ],
    [
      "已有表格可用于快速回放，首先要统一标题、日期及单位。",
      "取两份来源不同的表，记录同名列含义、日期格式和空白值处理规则。",
    ],
    [
      "已有业务系统可供核对，需先确认记录是否能按版本还原。",
      "取一项发生过变更的业务，核对系统编号、原件和修改时间是否对应。",
    ],
  ][storage];
  const sampleProof = [
    "目前尚未整理样本。先用下文的模拟记录演练，再由业务人员整理独立的真实脱敏样本供验收。",
    "已有少量脱敏样本。先覆盖常规和例外两类，单独保留一批从未参与调试的记录。",
    "已有标准样本集。请第二位经手人复标争议项，冻结版本，另留近期的新记录做独立检验。",
  ][data];
  const path = [
    "仅从授权电脑上的隔离目录读入副本，记录批次截止时间。更新失败时继续用原有人工流程。",
    "每批导出文件标注来源、经手人和快照日期。缺列或重复批次暂停导入，不用旧文件冒充最新状态。",
    "系统管理员只开放已批准的读取字段，用测试账号验证不可写。超时或字段改变就停止本批处理。",
  ][access];
  const team = [
    "一名经手人搭配一名复核人，交叉检查争议记录。",
    "先选一组同事试用，指定一个跨岗位联络人，避免多人同时维护规则。",
    "先选一个部门做试点。由部门代表统一定义，其他部门只旁听复盘，暂不推广。",
  ][size];
  const page = (n: number, title: string, subtitle: string, content: string) =>
    `<section class="sheet" id="p${n}"><div class="top"><b>启航研究室　/　企业 AI 诊断</b><span>${name}　·　${sample ? "虚拟案例" : "访谈版"}</span></div>${n === 1 ? "" : `<div><div class="over">${pad(n)}　/　${menu[n - 1]}</div><h2>${title}</h2><p class="intro">${subtitle}</p></div>`}${content}<footer class="foot"><span>${profile[0]}　·　${profile[2]}　/　内部讨论稿</span><strong>${pad(n)}　/　15</strong></footer></section>`;
  const cover = page(
    1,
    "",
    "",
    `
    <div class="hero"><div class="over">${sample ? "虚拟企业案例" : "本地访谈"}　/　${original ? sample!.business : profile[0]}　·　${status}</div>
    <h1>${name} · AI 转型诊断报告</h1>
    <p>针对“${profile[2]}”，建议先试<strong>${primary.name}</strong>。<em>首轮围绕${primary.input}，只选${d.unit}，交付一份${d.artifact}。</em></p>
    <div class="stats"><div><small>单人串行工期</small><strong>${primary.lo}–${primary.hi} 工作日</strong></div><div><small>已知启动小计</small><strong>${money(primary.low)}–${money(primary.high)}</strong></div><div><small>启动前的判断</small><strong>${blocked}</strong></div></div></div>
    ${box(original ? "现场情境 · 虚构" : "判断依据", original ? sample!.story : `你们有${profile[1]}，资料以“${profile[3]}”为主，当前条件为“${profile[5]}”。${firstSolution.gap}建议从${firstSolution.place}核查，实际差错频率仍需现场记录。`, "soft")}
    ${block("八项访谈信息", `<table class="info"><tbody>${[0, 2, 4, 6].map((i) => `<tr><td>${captions[i]}</td><td>${profile[i]}</td><td>${captions[i + 1]}</td><td>${profile[i + 1]}</td></tr>`).join("")}</tbody></table>`)}
    ${box("建议负责人先决定的一件事", original ? sample!.decision : firstSolution.action + " " + firstSolution.handoff, "call")}
    <div>${row("先补什么", priorities(a)[0])}${row("资金边界", budgetAdvice)}${row(
      "暂缓事项",
      r.items
        .slice(1)
        .map((x) => x.name)
        .join("、") + "保留为备选。优先项通过验收后，再决定是否扩展。",
    )}</div>
    <p class="byline">本报告按八项输入和已整理的公开案例生成。第 2 页可核对原始来源，第 4–9 页逐项展示方案与验收，业务示例均为虚构。第 10–12 页列出启动和运营费用，不代表正式报价或收益承诺。</p>`,
  );
  const peersPage = page(
    2,
    "同类团队怎样处理这类问题",
    sector === 3
      ? "行业信息不足，以下仅按流程相似性选取跨行业参照，不作同业排名。"
      : "按业务环节选取两项公开实践。企业规模、系统投入与样本条件不同，本页只比较做法。",
    `
   ${bench
     .map(
       (
         p,
         i,
       ) => `<div class="panel"><div class="cap"><h3>${i ? "B" : "A"}　${p.name}</h3><a class="source" rel="noopener noreferrer" target="_blank" href="${p.url}">${p.publisher} ↗</a></div>
    <p class="fact">${p.fact}</p>${row("值得借鉴", p.borrow)}${row("适用边界", p.limit)}</div>`,
     )
     .join("")}
   ${box("这次试点具体学哪一步", comparisons[sector][pain], "call")}
   ${block(
     "从案例到本企业的验证动作",
     table(
       ["要核实的事", "现场动作", "留下什么"],
       [
         ["能否找到依据", proof, "字段与出处清单"],
         ["是否适合现有接入", path, "读取范围与失败记录"],
         ["人工能否接管", scene[3], "签收和退回样例"],
       ],
       [22, 55, 23],
     ),
   )}
   <p class="byline">点击案例右上角可查看公开原文，需联网。原文由企业或方案提供方发布。借鉴建议为本报告分析，未用案例披露的绩效数字推算本企业收益。</p>`,
  );
  const gaps = page(
    3,
    "现有基础、缺口与核查顺序",
    "将已经回答的情况和需要拿证据核实的问题分开。下列风险是检查方向，不能据此认定企业已经发生损失。",
    `
  ${box("可以直接利用的条件", base + team, "soft")}
  ${block(
    "逐项检查现状",
    table(
      ["已确认", "需要检查的差距", "怎么验证"],
      [
        [profile[3], "业务原件能否对应到同一编号和有效版本？", proof],
        [profile[4], "是否同时包含正常、缺失和冲突样本？", sampleProof],
        [profile[5], "资料过期、字段调整或访问失败时会怎样？", path],
        [
          profile[6],
          review === 2
            ? "复核职责未落实，缺少放行依据。"
            : "复核人不在场或不同意时由谁接替？",
          clearance,
        ],
        [
          profile[7],
          "估算是否覆盖软件、设备、运维与培训？",
          "把人力和其他费用分开询价。在未获得单独报价前，额外费用标为待核。",
        ],
      ],
      [19, 30, 51],
    ),
  )}
  ${box(original ? "范例中的具体不足" : "首要业务风险", original ? sample!.gap : firstSolution.gap + firstSolution.exercise, "warm")}
  ${block(
    "建议先完成这几项",
    priorities(a)
      .slice(0, 3)
      .map((p, i) => row("步骤 " + (i + 1), p))
      .join(""),
  )}
  <p class="byline">缺少业务量、原错漏率、人工用时和真实成本时，不给出成熟度分数。请用第 14 页的记录表补充基线。</p>`,
  );

  const plans = r.items
    .map((item, i) => {
      const x = solution(a, r, i),
        {
          design,
          scene: [risk, input, result, who],
        } = x;
      const role = i === 0 ? "优先试点" : "备选方案 " + i;
      const target = review === 2 ? "复核人待指定" : profile[6] + "复核";
      const prepEnd = r.setup,
        buildEnd = r.setup + item.dev;
      const peer = x.agentPeers[0];
      return (
        page(
          x.page,
          item.name + " · " + design.artifact,
          x.purpose,
          `
      <div class="cap"><span class="pill">${role}　/　${x.place}</span><b>${item.estimate}</b><span class="green">${item.scope}</span></div>
      ${box("具体建议 · " + x.operator + "怎么用", x.action, "call")}
      <div>${row("先检查什么", x.gap)}${row("输入材料", item.input + "。" + design.fields + "。")}</div>
      ${block("从收到材料到交给人确认", `<div class="flow">${design.steps.map((p, n) => `<div><b>0${n + 1}　${["核对来源", "按规则处理", "人工确认"][n]}</b>${p}</div>`).join("")}</div>`)}
      <div class="scenario"><h3>模拟回放 · 以下内容为虚构</h3><p><b>收到　</b><em>${input}</em></p><p><b>输出　</b><em>${result}</em></p><p><b>交接　</b><em>${who}</em></p></div>
      <div>${row("适用条件", design.prerequisite)}${row("验收标准", design.gate)}${row("缩小范围", design.minimum)}</div>
      <p class="byline">原有业务保持人工决策。<a href="#p${x.page + 1}">下一页查看本项实施步骤、试用指令和验收表 →</a></p>`,
        ) +
        page(
          x.page + 1,
          item.name + " · 实施与验收",
          `${role}　/　${profile[1]}团队　·　${profile[5]}　·　${target}　·　预算${profile[7]}`,
          `
      ${box("试用时可以这样提要求", x.query, "call")}
      ${block(
        "本项怎么落地",
        table(
          ["阶段", "建议动作", "检查凭据"],
          [
            [
              `准备 · ${prepEnd} 人日`,
              x.prepare + " " + x.evidence,
              "脱敏输入、版本号及经手人确认的预期结果。",
            ],
            [
              `开发 · ${item.dev} 人日`,
              x.source + x.exercise,
              design.artifact + "及异常退回记录。",
            ],
            [
              "复核 · 2–4 人日",
              x.reviewer + "记录" + x.log + "。",
              "原始结果、修订意见和复测记录。",
            ],
          ],
          [22, 53, 25],
        ),
      )}
      ${block("用哪些记录验收", table(["测试组", "如何准备", "什么结果才合理"], design.tests, [23, 30, 47]))}
      <div>${row("质量指标", design.metric + "。保留原始计数，分母为零时不计算。")}
      ${row("投入建议", `单人串行 ${buildEnd + 2}–${buildEnd + 4} 个工作日，启动小计 ${money(item.low)}–${money(item.high)}。${x.spending}`)}</div>
      <div class="soft"> <b>流程参照　</b><a href="${peer.url}" rel="noopener noreferrer" target="_blank">${peer.name} ↗</a>　${peer.borrow}</div>`,
        )
      );
    })
    .join("");
  const q = r.rates,
    o = q.inputs;
  const amountOrUnknown = (k: number | undefined) =>
    k === undefined ? "待核" : money(k);
  const ref = (pg: number, title: string) =>
    `<a rel="noopener noreferrer" target="_blank" href="${reference}#page=${pg}">${title} ↗</a>`;
  const costs = page(
    10,
    "三个智能体，分别要花多少钱",
    "按单项独立试点测算。启动小计含实施服务和已填的一次性增项，不含月费。三项共用的准备工作要先去重。",
    `
  ${table(
    ["候选项目", "人日", "实施服务费", "启动小计", "对照预算"],
    r.items.map((t) => [
      t.name,
      t.lo + "–" + t.hi,
      range(t.labor, t.labor + t.revision),
      range(t.low, t.high),
      t.gap,
    ]),
    [20, 10, 24, 24, 22],
  )}
  ${block(
    "每笔钱买到什么 · 人民币",
    table(
      ["项目", "资料准备", "AI 开发", "首轮测试", "按需修订与复测"],
      r.items.map((t) => [
        t.name,
        t.prepCost + " 元",
        t.devCost + " 元",
        t.testCost + " 元",
        "另加 " + t.revision + " 元",
      ]),
      [22, 19, 18, 18, 23],
    ),
  )}
  ${box("拿" + primary.name + "复算一次", `准备　${r.setup} 天 × ${q.prep} 元　＋　开发　${primary.dev} 天 × ${q.dev} 元　＋　测试　2 天 × ${q.qa} 元<br>低值　${money(primary.prepCost)} ＋ ${money(primary.devCost)} ＋ ${money(primary.testCost)} ＝ ${money(primary.labor)}<br>高值　${money(primary.labor)} ＋ 修订 ${money(q.dev)} ＋ 复测 ${money(q.qa)} ＝ ${money(primary.labor + primary.revision)}<br>一次性增项　${amountOrUnknown(o.up)}　·　启动小计　${range(primary.low, primary.high)}`, "call")}
  <div>${row("低值条件", "字段、版式与判断规则已冻结，两天内能完成回放、核对与交付。")}${row("高值条件", "出现争议样本，再安排一天调整规则、一天重测。新增系统或第二种版式应单独估价。")}</div>
  ${box("本次建议 · " + profile[7], budgetAdvice + " " + pending(q), "warm")}
  <p class="byline">工期按单人串行安排。第 11 页列出日价和工时依据，第 12 页列出运行成本与询价清单。金额精确到元是为了便于复算，实际价格以书面报价为准。</p>`,
  );
  const basis = page(
    11,
    "单价和工作量从哪里来",
    "公开资料提供参考费率。下面的分工、工作量与修订次数是本次试点假设，须由实施方看过脱敏样本后确认。",
    `
  ${box("公开基准 · " + q.city + "（参考城市）", q.source + "1 人日表示 1 个人投入 1 个工作日。费率含服务方直接和间接人力、间接非人力、利润及税，设备等直接支出另核。", "soft")}
  ${table(
    ["计价环节", "参考岗位", "折算方法", "参考日价", "采用日价"],
    [
      [
        "资料准备",
        "数据工程师",
        q.month + " ÷ 21.75 × 0.93",
        money(q.standard[0]),
        money(q.prep) + (o.prep !== undefined ? " *" : ""),
      ],
      [
        "方案开发",
        "AI 开发工程师",
        q.month + " ÷ 21.75 × 1.28",
        money(q.standard[1]),
        money(q.dev) + (o.dev !== undefined ? " *" : ""),
      ],
      [
        "核验复测",
        "软件测试",
        q.month + " ÷ 21.75 × 0.87",
        money(q.standard[2]),
        money(q.qa) + (o.qa !== undefined ? " *" : ""),
      ],
    ],
    [17, 21, 29, 16, 17],
  )}
  <p class="byline">《2026年中国软件行业基准数据》CSBMK 202610　${ref(13, "表 4.7 城市费率")}　${ref(14, "人月口径")}　${ref(15, "表 4.9 岗位系数")}<br>${q.custom ? "* 为手填日价，仅替代对应岗位的参考值。" : "采用参考日价。可按实际交付城市或供应商报价重新计算。"}${o.note ? " 记录来源　" + plain(o.note) : ""}</p>
  ${box("为什么要准备 " + r.setup + " 人日", r.formula.split("。")[0] + "。" + r.prep + "，按“" + r.intake + "”安排。按数据工程岗位统一折算准备工作，企业内部配合时间另记。", "call")}
  ${block(
    "同一套准备条件，为什么开发时间不同",
    table(
      ["智能体", "人日", "开发工作拆分"],
      r.items.map((t) => [t.name, String(t.dev), workUnits[t.id] + "。"]),
      [22, 12, 66],
    ),
  )}
  ${row("验收安排", "测试人员先用一天核对正常样本，再用一天检查异常并提交记录。仅在首轮退回时，增加一次开发修订和一次复测。")}
  <p class="byline">参考城市用于演示，不能推断企业所在地。行业基准没有给这三个智能体定价。试点假设复用现成工具，只针对一种业务范围，不含训练专属模型。</p>`,
  );
  const extras = page(
    12,
    "上线后还要付哪些钱",
    "按同一套运行环境分别比较三项方案。空白费用暂列待核，只有确认无新增开销时才填 0。以下按运行 12 个月统一比较。",
    `
    ${table(
      ["项目", "怎么核实", "本次填报"],
      [
        [
          "一次性增项",
          "设备、授权和额外集成按数量 × 含税单价。已在开发工时中的工作不重复收费。",
          amountOrUnknown(o.up),
        ],
        [
          "资源费 / 月",
          access === 0
            ? "仅限离线，不接付费在线模型。核对本机算力、电费、备份和离线许可。已有设备也要核实容量。"
            : "每月请求次数 × 每次平均用量 × 对应单价。输入、输出分别算，再查服务器、存储、席位和最低消费。",
          amountOrUnknown(o.service),
        ],
        [
          "维护费 / 月",
          "核对每月巡检、知识更新、异常处理和复测工时。先扣掉质保期内已包含的服务。",
          amountOrUnknown(o.care),
        ],
      ],
      [21, 62, 17],
    )}
    ${block(
      "按已知费用看首年投入",
      table(
        ["单独启动", "启动小计", "月费已填部分 × 12", "首年已知小计"],
        r.items.map((t) => [
          t.name,
          range(t.low, t.high),
          o.service === undefined && o.care === undefined
            ? "均待核"
            : money(q.monthly) + " × 12",
          range(t.annualLow, t.annualHigh),
        ]),
        [22, 25, 26, 27],
      ),
    )}
    <p class="byline">维护试算　${ref(14, "表 4.8 运维费率")}　若每月另购半天服务，${q.city}参考值为 ${q.upkeep} ÷ 21.75 × 0.5 ≈ ${q.halfDay} 元/月，全年约 ${money(q.halfDay * 12)}。半天为情景假设，未自动计入。</p>
    ${box("还要确认的费用", pending(q) + " 首年小计按月费固定测算。用量或质保变化时重新核价，内部复核工时另记。", "warm")}
    ${box("预算紧时先验证一件事", d.minimum + "缩小范围后按新任务重新核价。若三项打包，请对方列出哪些字段、权限或模板能共用，逐条扣除重复人日。", "soft")}
    ${box("可直接交给实施方的询价要求", "请就" + primary.name + "按“" + profile[5] + "”报价，交付" + d.artifact + "。请列明各岗位日价和天数、首次测试与一次复测、含税总额、质保范围、月度用量上限、超量单价和报价有效期。请将可选增项单列，未经确认不启动。", "call")}`,
  );
  const end = r.setup + primary.dev;
  const days = (first: number, last: number) =>
    first === last ? "第 " + first + " 天" : `第 ${first}–${last} 天`;
  const work = page(
    13,
    "从启动会到交付，谁负责什么",
    "以" +
      primary.name +
      "为例。表中为批准后开始计算的工作日。等待数据授权、补录资料和外部审批的时间需另排。",
    `
   ${box("启动条件", clearance + team, "call")}
   ${table(
     ["安排", "负责人", "实际工作", "进入下一步的凭据"],
     [
       [
         days(1, r.setup),
         "业务经手人、资料管理员",
         r.prep + "。明确" + primary.input + "的范围，冻结样本及人工预期结果。",
         "样本目录、字段字典、签字版标准答案。",
       ],
       [
         days(r.setup + 1, end),
         "实施人员",
         "按“" +
           r.intake +
           "”接入副本，做出" +
           d.artifact +
           "，逐项标明来源和未确认内容。",
         "用一条正常记录和一条例外记录演示。",
       ],
       [
         days(end + 1, end + 2),
         review === 2 ? "复核人须先到位" : lead,
         "使用未参与调试的记录复验。记录漏项、误报、耗时和需要退回的原因。",
         "差异清单、复核意见和暂停条件。",
       ],
       [
         days(end + 3, end + 4) + "（按需）",
         "实施人员与复核人",
         "争议样本由业务人员重新判定。修订后将原正例、反例和新增案例一并重跑。",
         "保留修订前后两次结果，负责人决定是否继续。",
       ],
     ],
     [19, 18, 36, 27],
   )}
   ${block("第一天的启动会议程", `<div>${row("前 10 分钟", "经手人展示一份真实流程的脱敏副本，口述每一步到哪里找依据。")}${row("随后 15 分钟", "复核人挑一条容易错的例外，写下标准结果及不能自动执行的动作。")}${row("最后 5 分钟", "确定样本保管位置、责任人与回放日期，确认哪种异常必须立即停止。")}</div>`)}
   ${box("交付清点", "收齐输入清单、字段字典、规则版本、待审输出、差异记录、签收表及回退说明。让一位未参与开发的同事根据说明独立回放一次。", "soft")}`,
  );
  const acceptance = page(
    14,
    "优先项验收 · " + primary.name,
    "下表是拟议验收标准，尚未执行企业现场测试。演示样本用于验证流程，不能推算全面上线后的表现。",
    `
   ${box("先留一份人工答案", sampleProof + "先由业务人员独立完成一次，再向实施人员开放输入副本。保留人工依据和用时。", "soft")}
   ${table(["测试组", "准备方式", "预期行为"], d.tests, [22, 30, 48])}
   ${box("建议放行条件", d.gate, "call")}
   ${block(
     "同批样本对照记录 · 留空待实测",
     table(
       ["观察项", "原人工流程", "试点含复核", "判定依据"],
       [
         ["处理时长", "____ 分钟", "____ 分钟", "同一批次，包含退回和返工。"],
         ["关键质量", "____ / ____", "____ / ____", d.metric + "。"],
         [
           "人工退回",
           "____ 条",
           "____ 条",
           "分开记录资料不全、误报和操作错误。",
         ],
         ["关键错误", "____ 条", "____ 条", d.danger + "。"],
       ],
       [19, 19, 20, 42],
     ),
   )}
    <div>${row("明细表字段", d.logs + "。")}${row("结果怎么读", "分母为零时标注不适用。数量少时同时列出分子和分母。处理快但遗漏重要问题，仍须暂停。")}</div>`,
  );
  const decision = page(
    15,
    "试点结束后，继续、调整还是暂停",
    "先看错误后果，再比较耗时。每轮只改一组规则，保留上一版和原始凭据，确保随时能退回人工处理。",
    `
    ${table(
      ["触发条件", "现场立即动作", "恢复前复查"],
      [
        [
          "资料过期或来源不明",
          "停止引用，登记文件版本和受影响的记录。",
          "资料管理员确认新旧边界，复核人重新签发。",
        ],
        [
          "出现越权或误发风险",
          "停止共享并收回访问，保留必要的排查记录。",
          "核对授权名单，用不具权限的账号复测。",
        ],
        [
          "关键业务判断错误",
          d.danger + "时，冻结同批输出。",
          "按原流程人工重做，补充反例后重新验收。",
        ],
        [
          "工具或接入中断",
          "退回原表和人工流程，标记中断前最后一条已确认记录。",
          "恢复后只重放未确认部分，逐条核对是否重复。",
        ],
      ],
      [23, 39, 38],
    )}
    ${block("复盘会的三种决定", `<div>${row("继续小范围试用", "达到第 14 页的放行条件，原始依据可追溯，且" + lead + "确认有能力承担日常检查。只新增一个同类场景。")}${row("调整后复测", "问题集中在一种版式或少数规则。冻结其他改动，补录新例外，使用独立样本从头复核。")}${row("暂停并回退", "出现越权、无法解释的关键差异，或没有可用的复核人。立即恢复原流程，确定责任人后再排期。")}</div>`)}
    ${box("下一次访谈请带来的材料", `一份脱敏的${primary.input}、一条曾经需要人工纠正的记录，以及该批业务的实际耗时。请同时确认谁能签字、资料多久失效、可批金额是否覆盖运维。`, "soft")}
    <div class="panel"><h3>负责人决定 · 会后填写</h3><p>□ 继续小范围试用　　□ 调整后复测　　□ 暂停并回退</p><p>负责人 __________　复核人 __________　下次复核日期 __________</p><p>仍需补齐的证据 ________________________________________</p></div>
    <p class="byline">报告仅用于试点讨论。企业案例的公开出处见第 2 页，模拟情境、工时和费用均不构成对外承诺。</p>`,
  );
  return `<!doctype html><html lang="zh-CN"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="referrer" content="no-referrer"><title>${name} · 企业 AI 转型诊断报告</title><style>${paper}</style></head><body><nav aria-label="报告目录">${menu.map((x, i) => `<a href="#p${i + 1}">${pad(i + 1)} ${x}</a>`).join("")}</nav>${cover}${peersPage}${gaps}${plans}${costs}${basis}${extras}${work}${acceptance}${decision}</body></html>`;
}
