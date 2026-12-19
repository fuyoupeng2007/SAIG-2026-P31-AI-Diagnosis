import { prepareCopy, type Revisions } from "./revision.ts";
import { budgetCap, rateCard, quote, type Rates } from "./pricing.ts";
import { renderReport } from "./report.ts";
export { examples } from "./casebook.ts";
export const questions = [
  ["你们的主营业务是什么？", "制造加工", "零售电商", "企业服务", "其他业务"],
  ["团队现在有多少人？", "1–20 人", "21–100 人", "100 人以上"],
  ["哪件事最想先解决？", "重复咨询", "单据录入", "团队交接", "经营复盘"],
  ["资料主要放在哪里？", "纸面与聊天记录", "电子表格", "已有业务系统"],
  ["可用于试点的资料有多少？", "尚未整理", "有少量脱敏样本", "已有标准样本集"],
  ["系统允许怎样接入？", "仅限离线", "可以导出文件", "有只读接口"],
  ["谁来确认智能体输出？", "业务负责人", "一线主管", "还没确定"],
  ["试点可用预算？", "一万元以内", "一至三万元", "三万元以上", "待评估"],
];
export const sectors = [
  ["设备规格与工艺手册", "采购单与物料编码", "机台交班日志", "工单与返工记录"],
  ["商品规格与退换规则", "订单与发货单", "售后跟进记录", "品类销量与退货表"],
  [
    "活动服务包与档期",
    "场地报价与采购清单",
    "项目会议纪要",
    "项目进度和费用表",
  ],
  [
    "业务手册与常见问题",
    "业务单据与台账",
    "任务清单与会议记录",
    "业务周报与统计表",
  ],
];
export const plays = [
  [
    "知识问答",
    "按版本拆分条款，检索原文，回答附文档位置。来源冲突时转人工。",
    "用十个历史问题逐条核对来源，无依据的问题必须拒答。",
  ],
  [
    "单据核对",
    "抽取编号、日期与金额，对照台账标记差异。仅输出待审清单。",
    "用十张脱敏单据测试，检查缺项、重复编号和金额差异是否均被标记。",
  ],
  [
    "交接跟进",
    "按项目整理待办、责任角色和到期日，缺失信息列为待确认。",
    "回放五条交接，逐项对照原文，禁止补造责任人或日期。",
  ],
  [
    "复盘简报",
    "按周汇总，列出异常项与原始行号，缺失口径不推断原因。",
    "对照两期人工报表，检查合计与异常行是否可追溯。",
  ],
];
export type Details = { budget?: number; people?: number; rates?: Rates };
export function label(field: number, value: number, details: Details = {}) {
  if (field === 7 && details.budget !== undefined)
    return details.budget + " 元";
  if (field === 1 && details.people !== undefined)
    return details.people + " 人";
  return questions[field][value + 1];
}
export function diagnose(a: number[], details: Details = {}) {
  if (
    a.length !== 8 ||
    a.some(
      (v, i) => !Number.isInteger(v) || v < 0 || v >= questions[i].length - 1,
    )
  )
    throw Error("请完整作答");
  const [sector, size, pain, storage, data, access, review, budget] = a;
  const profile = a.map((v, i) => label(i, v, details));
  const intake = [
    "本地隔离目录，人工导入",
    "定期导入脱敏文件",
    "只读接口，字段白名单",
  ][access];
  const prep = [
    "先建字段模板并手工整理样本",
    "统一列名和日期格式",
    "核对系统字段与导出权限",
  ][storage];
  const reviewer =
    review === 2 ? "先指定复核人，暂不对外启用" : profile[6] + "逐项确认";
  const setup = [2, 1, 0][data] + [2, 1, 1][storage] + [0, 1, 3][access] + size;
  const formula =
    "准备人日 = 样本 " +
    [2, 1, 0][data] +
    " + 整理 " +
    [2, 1, 1][storage] +
    " + 接入 " +
    [0, 1, 3][access] +
    " + 协作 " +
    size +
    " = " +
    setup +
    "。开发按任务复杂度另计，测试和复核预留 2–4 人日。";
  const picks = [
    ...new Set([
      pain,
      ...[
        [1, 2, 3],
        [0, 1, 3],
        [2, 0, 3],
        [0, 2, 1],
      ][sector],
    ]),
  ].slice(0, 3);
  const rates = rateCard(details.rates);
  const cap = budgetCap(budget, details.budget);
  const items = picks.map((i) => {
    const [name, flow, check] = plays[i],
      source = sectors[sector][i];
    const dev = [3, 5, 3, 4][i],
      lo = dev + setup + 2,
      hi = dev + setup + 4;
    const cost = quote(rates, setup, dev, cap);
    return {
      ...cost,
      id: i,
      lo,
      hi,
      name: name + "智能体",
      input: source,
      flow,
      check,
      dev,
      estimate: lo + "–" + hi + " 工作日 · ¥" + cost.low + "–" + cost.high,
    };
  });
  return {
    profile,
    rates,
    cap,
    setup,
    intake,
    prep,
    reviewer,
    status: profile.join(" / "),
    next:
      [
        prep,
        intake,
        reviewer,
        size === 2 ? "先选一个部门试点" : "先选一组同事试用",
      ].join("。") + "。",
    items,
    formula,
    price:
      rates.summary +
      "低值含两天测试，高值另加一天开发修订和一天复测。工时为本次估算。",
  };
}
export function report(
  a: number[],
  details: Details = {},
  name = "",
  changes: Revisions = {},
) {
  return prepareCopy(
    renderReport(a, diagnose(a, details), name, details.budget),
    a,
    details,
    name,
    changes,
  );
}
