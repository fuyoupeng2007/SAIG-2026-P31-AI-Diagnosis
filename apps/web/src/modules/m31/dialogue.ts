import { money, range, pending, workUnits } from "./pricing.ts";
import { diagnose, label, questions, sectors, plays } from "./engine.ts";
import { peers, priorities } from "./casebook.ts";
import { solution } from "./solutions.ts";
import {
  amount,
  extract,
  fields,
  nextField,
  normalize,
  type Profile,
} from "./intake.ts";

export type Session = Profile & { focus: number; topic: string };
export const start = (values = questions.map(() => -1)): Session => ({
  values: [...values],
  details: {},
  focus: 0,
  topic: "plan",
});
export const plan = (s: Session) =>
  nextField(s) < 0 ? diagnose(s.values, s.details) : null;
export const hints = [
  "说说主要靠什么业务服务客户。比如做零售、加工零件或承办展会。",
  "说一个大概的人数就行，用来估计试点时需要多少人协作。",
  "先想一件每周反复做、又容易出错的事。比如反复答同样的问题，或逐张对账。",
  "选平时最常查的一处。微信和纸档要先整理，表格要统一列名，系统要确认权限。",
  "样本是可以拿来测试的旧记录。没整理过也可以，先别发原件。",
  "不出内网就选离线。能导出表格就选文件。只有确认能读取、不能写回，才选只读接口。",
  "谁最能判断结果对不对，就由谁复核。还没人选也可以先做方案。",
  "只算这一次试点能花的金额，不确定可以先选待评估。",
];
const reasons = [
  "同类问题反复出现，适合把答案和出处放在一起，让同事核实后再回复。",
  "编号、日期和金额都有明确的核对规则，可以先查漏项和差异，把判断留给经手人。",
  "交接时最容易漏掉责任人和期限，先把缺项列出来，下一班就能逐条确认。",
  "汇总最费时间的是对口径、找原始明细，先让异常项都能追溯到原表。",
];
const first = [
  "第一天挑十个常问问题，给每题标好答案和出处。第二、三天只做内部试答，周末前单独检查过期规则和答不出来的问题。",
  "第一天圈定一类单据，只看编号、日期、金额。第二、三天手工标出十张样单里的错项，周末前比对试跑清单，暂不写回系统。",
  "第一天选一个项目和五次交接，列出待办、负责人和期限。接着用旧记录回放，周末前让接班人检查遗漏。",
  "第一天确定一个指标的计算口径，再选前后两期数据。周末前手工复算一次，逐项查回原始行。",
];
const minimal = [
  "只试一个品类的十个常见问题，回答带出处，暂不接入客服平台。",
  "只用一种单据、一份脱敏台账核对编号和金额，先不做系统对接。",
  "只用一个项目的五条交接做待办清单，先不接消息提醒。",
  "只比对一张表的两期数据和一个指标，先不搭看板。",
];
const safeguards = [
  "遇到缺少依据、版本冲突或越权的问题，停止作答并交给人工。",
  "原单据只读，差异只进待审清单。金额模糊、编号重复都交给人工，不自动付款。",
  "找不到责任人或期限就留空待确认，禁止自动派单。",
  "指标口径不一致就暂停合计，不能把相关性写成原因。",
];
const intents: [string, RegExp][] = [
  [
    "return",
    /回本|节[约省]|省[下多几]|收益|收入|赚|利润|增收|roi|提效|降本|回报|提升多少/,
  ],
  [
    "running",
    /月费|每月|一个月|每个月|运维费|维护费|运行费|一年|首年|使用费|后续费用|后期费用/,
  ],
  ["privacy", /隐私|泄露|安全|保密|敏感|上传|外传|云端|数据去哪/],
  [
    "demo",
    /模拟输出|模拟一条|举个例|举例|实例|演示一下|回复样例|输出样例|具体输出|输出长什么样|输出示例/,
  ],
  ["instruction", /提示词|试用指令|怎么给它下|怎么给它说|怎么跟它说|如何提问/],
  [
    "compare",
    /比较|对比|区别|差别|哪个|哪一个|哪种|选哪|最便宜|最省钱|最快|性价比|都做|一起做/,
  ],
  ["why", /优先|推荐这个|适合|先做这个/],
  ["test", /验收|验证|测试|评估效果|准确率|达标|衡量|效果怎么样|怎么判断/],
  ["risk", /风险|出错|错了|幻觉|不准|失败|兜底|乱答|不靠谱|可靠|注意什么/],
  [
    "cheap",
    /便宜|太贵|降价|省钱|压缩|降低成本|最低|缩小|预算不足|预算不够|超预算|没钱/,
  ],
  [
    "cost",
    /单价|价格依据|计价|多少钱|定价|人天|多少[钱元]|多贵|报价|费用|价[格钱]|成本|预算|花费|收费|算[的出]|费率|人日|够吗|够不够|钱呢|多少钱/,
  ],
  [
    "time",
    /多久|几天|工期|多长时间|多[少久]天|周期|上线|交付|来得及|多快|要多长/,
  ],
  ["review", /谁|人工|复核|审核|确认人|人手|人来做|多少人/],
  ["access", /接入|离线|接口|导出|部署|对接|上云|内网|联网|api|系统/],
  ["data", /样本|样例|数据|资料|文件|素材|准备|脱敏|需要什么|要什么/],
  ["why", /为什么|为啥|为何|理由/],
  [
    "steps",
    /第一步|第一周|首周|几步|怎么[做用搞建]|如何[做用]|开始|落地|实施|流程|启动|怎么弄|怎么办|具体|明天|今天|详细|展开|再说|举例|下一步|执行|推进/,
  ],
  [
    "plan",
    /方案|建议|智能体|能做什么|讲讲|介绍|是什么|干什么|怎么帮|可以做什么/,
  ],
];

function ask(text: string, s: Session, field: number) {
  const r = plan(s);
  const index = text.match(
    /第([一二三123])(?!步|周|天|次|批|阶段|个月|年|\d)|(?:方案|建议|试点)0?([一二三123])/,
  );
  const digit = index?.[1] ?? index?.[2];
  const named = plays.findIndex((x) => text.includes(x[0]));
  const requested = digit
    ? "一二三123".indexOf(digit) % 3
    : named >= 0
      ? r?.items.findIndex((x) => x.id === named)
      : /下一个|下一条/.test(text)
        ? (s.focus + 1) % 3
        : undefined;
  if (requested === -1)
    return {
      state: s,
      reply:
        "当前三项建议里没有这项。可以直接说“优先做" +
        questions[2][named + 1] +
        "”，我会按这个难题重新排序。",
    };
  const focus = requested ?? s.focus;
  const fee =
    amount(text, false) ??
    amount(
      text
        .replace(/^(?:如果|假如|要是|那|我|我们|只|有|就|能|剩|改成)+/, "")
        .replace(/(?:呢|够吗|可以吗|行吗|能做吗|够不够)?\?*$/, ""),
      true,
    );
  const topic =
    intents.find(([, re]) => re.test(text))?.[0] ??
    (fee !== undefined ? "cost" : undefined) ??
    (requested !== undefined || /这个呢|继续|然后呢|再讲讲/.test(text)
      ? s.topic
      : "");
  const state = { ...s, focus, topic: topic || s.topic };
  const answer = (reply: string) => ({ state, reply });
  if (topic === "return")
    return answer(
      "我不能承诺节省金额、收益比例或回本时间。可以先在同一批样本上记录人工耗时、返工次数和复核时间，再用试点数据做对照。",
    );
  if (topic === "privacy")
    return answer(
      "本页在浏览器里处理对话，刷新后会清空。下载报告包含访谈字段、计价设置和手改正文，不含原始对话。试点请先去掉姓名、电话、客户编号等信息，限定可见范围，别上传原始文件。",
    );
  if (
    /同行|同类企业|别家|其他公司|同类型|同业|竞品|借鉴|对标|别人.{0,4}做|参考案例|第二家|第一家/.test(
      text,
    )
  ) {
    if (s.values[0] < 0 || s.values[2] < 0)
      return answer(
        "请先告诉我行业和最费时的事情。比如“我们做零售，客服总在重复回答”。我会据此找出可参考的公开案例。",
      );
    const pair = r ? solution(s.values, r, focus).agentPeers : peers(s.values);
    const p = pair[/第二家|另一家|再举|还有别的/.test(text) ? 1 : 0];
    return answer(
      (s.values[0] === 3 ? "先按类似流程举例。" : "") +
        p.fact +
        "\n可以学的一步是，" +
        p.borrow +
        p.limit +
        (r
          ? focus === 0
            ? " 详细报告第 2 页有两个案例和原文链接。"
            : " 这项的参照见报告第 " + (5 + focus * 2) + " 页。"
          : ""),
    );
  }
  if (
    /不足|短板|差距|欠缺|缺点|优劣|要补什么|哪里不好|有.{0,3}问题要改/.test(
      text,
    )
  ) {
    if (!r)
      return answer(
        "我会从资料、样本、接入和复核四方面找差距。先补齐访谈信息，再区分已知限制和待核问题。",
      );
    return answer(
      "按目前的信息，建议先核查这两点。\n" +
        priorities(s.values)
          .slice(0, 2)
          .map((p, i) => i + 1 + ". " + p)
          .join("\n") +
        "\n这些是待核事项，详细报告第 3 页列出了检查方法。",
    );
  }
  if (
    /怎么选|什么意思|怎么填|不懂|不理解|什么叫|没明白|解释一下|例如呢|举个例/.test(
      text,
    ) &&
    field >= 0 &&
    topic !== "cost"
  )
    return answer(hints[field]);
  if (
    /^(?:你好|在吗|嗨|您好|hi|hello|帮助|你是谁|怎么用|你能做什么)[?。!]*$/.test(
      text,
    )
  )
    return answer(
      r
        ? "可以问我这三项建议的做法、工期、价格和验收，也可以告诉我条件变了。比如“第二项怎么验收？”或“改成只能离线”。"
        : "我可以帮你选 AI 试点。直接说“我们是家 15 人的网店，客服总在重复回答”，我会记下能确定的信息，再问缺的几项。",
    );
  if (/下载|保存报告|导出报告|修改报告|编辑报告|改正文/.test(text))
    return answer(
      r
        ? "打开「看完整报告」，点「编辑正文」修改文字，点「调整计价」改日价和额外支出。保存修改后下载 HTML，下次在首页打开已存报告即可接着改。"
        : "确认完 8 项信息就能下载 HTML 报告。还差 " +
            s.values.filter((v) => v < 0).length +
            " 项。",
    );
  if (!r) {
    if (topic === "access")
      return answer(hints[5] + " 没有接口也可以先做小范围验证。");
    if (topic === "review") return answer(hints[6]);
    if (topic === "data")
      return answer(
        hints[4] + " 只需说明是纸质、表格还是系统，以及能否提供脱敏记录。",
      );
    if (topic === "cost" || topic === "time" || topic === "running")
      return answer(
        "价格有依据，就是能查到单价、列清工作量、算回上下限。准备、AI 开发和测试各按人日计费，高值再加一次修订和复测。参考《2026年中国软件行业基准数据》，可换成供应商报价。",
      );
    const pain = s.values[2];
    if (pain >= 0 && topic)
      return answer(
        "按你提到的" +
          questions[2][pain + 1] +
          "，可以先试" +
          plays[pain][0] +
          "。" +
          (topic === "test" ? plays[pain][2] : first[pain]),
      );
    return answer(
      (topic
        ? "要把建议落到你们的业务上，还需要了解一些情况。"
        : "这句我还没听明白，已填内容保持不变。") + hints[field],
    );
  }
  const item = r.items[focus],
    id = item.id;
  const title = item.name + " · ";
  const x = solution(s.values, r, focus);
  if (topic === "running") {
    const g = r.rates;
    return answer(
      title +
        "启动小计 " +
        range(item.low, item.high) +
        "。" +
        (s.values[5] === 0
          ? "仅限离线，先查设备容量、本机许可和维护，不计在线模型调用。"
          : "先查每月用量、输入输出单价、平台席位和维护工时。") +
        "\n首年按启动小计加 12 个月运行费估算。" +
        (g.inputs.care === undefined && g.inputs.service === undefined
          ? "月费尚未填报。"
          : "当前已填月费 " + money(g.monthly) + "。") +
        "已知首年小计 " +
        range(item.annualLow, item.annualHigh) +
        "。" +
        pending(g) +
        (g.inputs.care === undefined
          ? "若每月另购半天维护，按" +
            g.city +
            "运维基准试算约 " +
            g.halfDay +
            " 元/月，未自动计入。"
          : "") +
        "详见第 12 页。",
    );
  }
  if (
    (topic === "cost" ||
      /价格|报价|费用|多少钱|多少元|造价|花多少钱/.test(text)) &&
    /(?<!第)三[个项]|每个|各自|分别|一共|一起|都做|合计/.test(text)
  ) {
    return answer(
      r.items
        .map(
          (c, i) =>
            i +
            1 +
            ". " +
            c.name +
            " · " +
            range(c.low, c.high) +
            "，" +
            c.gap +
            "。\n" +
            workUnits[c.id] +
            "。",
        )
        .join("\n") +
        "\n以上为各自启动小计。准备工作可能共用，打包先核重复人日。" +
        pending(r.rates) +
        "第 10–12 页可逐项复算。",
    );
  }
  if (
    /(?:三[个项种套]|所有|全部|每个|分别).*(?:具体|详细|建议|方案|讲|做什么)|(?:详细|具体|展开).*三[个项种套]/.test(
      text,
    )
  ) {
    return answer(
      r.items
        .map((candidate, j) => {
          const part = solution(s.values, r, j);
          return (
            j +
            1 +
            ". " +
            candidate.name +
            "（第 " +
            part.page +
            "–" +
            (part.page + 1) +
            " 页）\n" +
            part.action +
            "交付" +
            part.design.artifact +
            "。" +
            candidate.estimate +
            "。"
          );
        })
        .join("\n\n"),
    );
  }
  const review =
    s.values[6] === 2
      ? "先指定一位复核人，确认前不要对外启用。"
      : "请" + label(6, s.values[6]) + "逐项确认。";
  if (
    /如果|假如|假设|要是|改用|改成|换成/.test(text) &&
    ["cost", "time", "access", "data", "review"].includes(topic)
  ) {
    // Recalculate a proposed change against the same selected recommendation.
    const simulated = extract(text, -1, s);
    const changes = [...simulated.changes.keys()].filter(
      (i) => i !== 2 && i !== 7,
    );
    if (changes.length) {
      const values = s.values.slice();
      for (const key of changes) values[key] = simulated.values[key];
      if (fee !== undefined)
        values[7] = fee <= 10000 ? 0 : fee <= 30000 ? 1 : 2;
      const projected = diagnose(values, {
        ...simulated.details,
        budget: fee ?? s.details.budget,
      });
      const result = projected.items.find((x) => x.id === id);
      if (result)
        return answer(
          title +
            "按" +
            changes
              .map((i) => label(i, values[i], simulated.details))
              .join("、") +
            (fee !== undefined ? "、" + fee + " 元" : "") +
            "试算，" +
            result.estimate +
            "，" +
            result.scope +
            "。" +
            projected.next +
            "原报告未改。",
        );
    }
  }
  switch (topic) {
    case "demo":
      return answer(
        title +
          "模拟记录\n收到　" +
          x.scene[1] +
          "\n建议输出　" +
          x.scene[2] +
          "\n人工处理　" +
          x.scene[3] +
          review,
      );
    case "instruction":
      return answer(title + "试用指令\n" + x.query + "\n" + x.evidence);
    case "why":
      return answer(
        (focus === 0 ? "优先建议" : "备选建议") +
          item.name +
          "，可以先用" +
          item.input +
          "来做。" +
          reasons[id] +
          (focus === 0
            ? ""
            : "目前排第一的是" +
              r.items[0].name +
              "，它直接对应你选的“" +
              label(2, s.values[2]) +
              "”。"),
      );
    case "test":
      return answer(
        title +
          item.check +
          review +
          "\n" +
          x.exercise +
          "\n" +
          x.design.gate +
          "质量指标为" +
          x.design.metric +
          "。",
      );
    case "risk":
      return answer(title + safeguards[id] + review);
    case "steps":
      return answer(
        title +
          "从" +
          item.input +
          "入手。" +
          x.action +
          "\n准备　" +
          x.prepare +
          "\n执行　" +
          x.source +
          "\n复核　" +
          x.exercise +
          review +
          "\n详细方案见第 " +
          x.page +
          "–" +
          (x.page + 1) +
          " 页。",
      );
    case "cheap":
      return answer(
        title +
          x.design.minimum +
          "这个范围需要重新核价，不能直接套用完整试点的估算。",
      );
    case "compare": {
      const best = Math.min(...r.items.map((x) => x.dev));
      return answer(
        r.items
          .map((x, i) => i + 1 + ". " + x.name + " · " + x.estimate)
          .join("\n") +
          "\n" +
          r.items
            .filter((x) => x.dev === best)
            .map((x) => x.name)
            .join("、") +
          "开发用时最短。要解决" +
          label(2, s.values[2]) +
          "，先选" +
          r.items[0].name +
          "。有共用的准备工作，费用不能直接相加。",
      );
    }
    case "time":
      return answer(
        title +
          item.estimate +
          "。按单人串行，开发 " +
          item.dev +
          " 人日，另留 2–4 人日做测试和复核。" +
          r.formula.split("。")[0] +
          "。",
      );
    case "cost": {
      const scope =
        fee !== undefined
          ? diagnose([...s.values.slice(0, 7), 0], {
              ...s.details,
              budget: fee,
            }).items[focus].scope
          : item.scope;
      return answer(
        title +
          item.estimate +
          "。" +
          (fee !== undefined
            ? "按 " + fee + " 元试算，" + scope + "。原预算未改。"
            : scope + "。") +
          (scope.includes("超预算") ? minimal[id] : "") +
          "\n" +
          "低值由准备 " +
          r.setup +
          "×" +
          r.rates.prep +
          "、开发 " +
          item.dev +
          "×" +
          r.rates.dev +
          "、测试 2×" +
          r.rates.qa +
          " 组成，实施费 " +
          money(item.labor) +
          "。高值多一天修订和一天复测，增加 " +
          money(item.revision) +
          "。" +
          (r.rates.inputs.up !== undefined
            ? "一次性增项 " + money(r.rates.up) + " 另计入两端。"
            : "") +
          "\n工作量依据　" +
          r.formula.split("。")[0] +
          "。" +
          workUnits[id] +
          "。\n日价依据　" +
          r.rates.summary +
          pending(r.rates) +
          "详见报告第 10–12 页。",
      );
    }
    case "access":
      return answer(
        (/没有?接口|无接口|不能接|离线|没法导出|不能联网|不联网/.test(text)
          ? "没有接口也能试。用本地隔离目录，人工放入脱敏样本，只做离线核对。"
          : "按当前条件，" + r.next.split("。")[1] + "。") +
          "先用" +
          item.input +
          "试跑，不写回业务系统。",
      );
    case "data":
      return answer(
        title +
          "先找" +
          item.input +
          "。" +
          r.next.split("。")[0] +
          "。" +
          (s.values[4] === 0 || /没.{0,3}样本/.test(text)
            ? "还没有现成样本就先用虚构记录走通流程，正式验收前再换成经授权的脱敏资料。"
            : item.check),
      );
    case "review":
      return answer(title + review + safeguards[id]);
    case "plan":
      return answer(
        title +
          x.purpose +
          "\n建议做法　" +
          x.action +
          "\n交付　" +
          x.design.artifact +
          "。" +
          x.handoff +
          "\n费用　" +
          item.estimate +
          "。" +
          x.spending,
      );
    default:
      return answer(
        "我还不能确定你想了解哪一点。当前在聊" +
          item.name +
          "，可以问“第一周怎么做”“怎么验收”，也可以说“改为只能离线”。",
      );
  }
}

export function respond(s: Session, input: string, editing = -1) {
  const text = normalize(input);
  const field = editing >= 0 ? editing : nextField(s);
  const asking =
    /[?？]|怎么|如何|为什么|为啥|什么|多少|哪[个一项条种]|谁|能否|可否|如果|假设|假如|要是|多久|几天|是否|能不能|可不可以|够不够|讲讲|对比|比较|解释|帮我算|^(?:第[一二三123]|方案[123])|[吗呢么]$/;
  const question = asking.test(text);
  const preciseChoice =
    field >= 0 && questions[field].slice(1).some((x) => normalize(x) === text);
  const explicit =
    /改成|调成|改为|改到|改下|改一下|换成|调整为|变成|降到|改回|优先做|先解决/.test(
      text,
    );
  const scenario = /如果|要是|假设|假如/.test(text);
  // A description followed by a question is common on the first turn.
  // Treat hypotheticals and follow-ups on an existing report as read-only.
  const mixed =
    question && !scenario && nextField(s) >= 0
      ? text
          .split(/[,。!;]/)
          .filter((x) => x && !asking.test(x))
          .join(",")
      : "";
  const revise = text.match(
    /^(?:我想|想|请|帮我|我要)?(?:调整|修改|更改|改一下|改)(?:一下)?(行业|团队|人数|难题|痛点|资料|样本|接入|复核|预算)[。!]?$/,
  );
  if (revise) {
    const edit = fields.indexOf(
      revise[1].replace("人数", "团队").replace("痛点", "难题"),
    );
    return {
      state: s,
      reply: "可以，直接告诉我新的" + fields[edit] + "，或点选下方答案。",
      edit,
    };
  }
  const directQuestion =
    !preciseChoice &&
    (scenario ||
      (question &&
        /改成|改用|换成|调成|改为/.test(text) &&
        /能|可|行吗|怎么样|要多久|多少钱|费用/.test(text)) ||
      (!explicit &&
        (question ||
          /举个例|试用指令|模拟输出|提示词|详细介绍|详细说说|分别介绍|三个智能体/.test(
            text,
          ) ||
          /回本|收益|赚多少|省多少|保密|隐私|安全|太贵|超预算|风险|下载报告|第一步|第一周|同行|同类企业|同类型|借鉴|短板|差距|我们有哪些不足|第二家|第一家/.test(
            text,
          ))));
  if ((!directQuestion || mixed) && text) {
    const target =
      s.topic === "cost" && field === -1 && /改成|改为/.test(text) ? 7 : field;
    const { values, details, changes, ambiguous } = extract(
      directQuestion ? mixed : text,
      target,
      s,
    );
    if (changes.size || ambiguous.length) {
      const state = {
        values,
        details,
        focus: changes.has(2) ? 0 : s.focus,
        topic: "plan",
      };
      const r = plan(state);
      const summary = Array.from(changes.keys())
        .sort()
        .map((i) => label(i, values[i], details))
        .join("、");
      let reply = summary ? "记下了，" + summary + "。" : "";
      if (ambiguous.length)
        reply +=
          "你提到了几种可能，请点选一个主要的" + fields[ambiguous[0]] + "。";
      if (r && changes.size) {
        const item = r.items[state.focus];
        reply +=
          (nextField(s) < 0 ? "报告已更新。" : "三项建议已生成。") +
          (state.focus === 0 ? "优先试试" : "现在看的这项是") +
          item.name +
          "。" +
          item.estimate +
          "，" +
          item.scope +
          "。" +
          (item.scope.includes("超预算") ? minimal[item.id] : "");
      } else if (!r && changes.has(2)) {
        const id = values[2];
        reply +=
          (values[0] === -1
            ? ""
            : "可以先从" + sectors[values[0]][id] + "入手。") + reasons[id];
      }
      if (directQuestion && mixed && changes.size && !ambiguous.length) {
        const last = text.split(/[,。!;]/).find((x) => asking.test(x))!;
        const answer = ask(last, state, nextField(state));
        return {
          ...answer,
          reply: "记下了，" + summary + "。" + answer.reply,
          edit: changes.has(editing) ? -1 : editing,
        };
      }
      return {
        state,
        reply,
        edit: ambiguous[0] ?? (changes.has(editing) ? -1 : editing),
      };
    }
  }
  return { ...ask(text, s, field), edit: editing };
}
