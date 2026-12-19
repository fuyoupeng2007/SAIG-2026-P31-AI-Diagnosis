export const reference =
  "https://www.csbmk.com/uploads/soft/261030/2026%E5%B9%B4%E4%B8%AD%E5%9B%BD%E8%BD%AF%E4%BB%B6%E8%A1%8C%E4%B8%9A%E5%9F%BA%E5%87%86%E6%95%B0%E6%8D%AE.pdf";
export const cities: Record<string, number> = {
  北京: 32641,
  天津: 24519,
  上海: 31724,
  重庆: 23826,
  石家庄: 20768,
  太原: 22581,
  呼和浩特: 20286,
  西安: 24985,
  成都: 25765,
  昆明: 23848,
  武汉: 23589,
  长沙: 23059,
  合肥: 24733,
  长春: 20800,
  沈阳: 23018,
  大连: 23030,
  哈尔滨: 22487,
  济南: 23356,
  青岛: 23917,
  郑州: 22370,
  南京: 28692,
  苏州: 27257,
  杭州: 29057,
  宁波: 25925,
  福州: 27050,
  厦门: 26706,
  广州: 27737,
  深圳: 33073,
  南昌: 23186,
  南宁: 23310,
  海口: 23133,
  兰州: 20913,
  贵阳: 23054,
  银川: 19092,
  乌鲁木齐: 20860,
  拉萨: 24158,
  西宁: 20603,
};
const operations: Record<string, number> = {
  北京: 26608,
  天津: 19425,
  上海: 25492,
  重庆: 19638,
  石家庄: 16476,
  太原: 18829,
  呼和浩特: 16333,
  西安: 21037,
  成都: 20980,
  昆明: 19194,
  武汉: 19211,
  长沙: 18986,
  合肥: 20650,
  长春: 16486,
  沈阳: 18638,
  大连: 18825,
  哈尔滨: 18350,
  济南: 18588,
  青岛: 19581,
  郑州: 18389,
  南京: 22217,
  苏州: 22334,
  杭州: 23756,
  宁波: 21968,
  福州: 22124,
  厦门: 22052,
  广州: 22740,
  深圳: 26902,
  南昌: 18025,
  南宁: 19202,
  海口: 18722,
  兰州: 16957,
  贵阳: 19237,
  银川: 15640,
  乌鲁木齐: 16296,
  拉萨: 19221,
  西宁: 16805,
};
export const workUnits = [
  "条款拆分 1 天、检索与引用 1 天、冲突拦截 1 天",
  "字段映射 1 天、跨表匹配 2 天、金额复算 1 天、异常清单 1 天",
  "整理事项 1 天、确认状态规则 1 天、签收与退回清单 1 天",
  "指标口径 1 天、汇总与复算 2 天、异常溯源 1 天",
];
export const costFields = [
  "prep",
  "dev",
  "qa",
  "up",
  "service",
  "care",
] as const;
export type Rates = Partial<Record<(typeof costFields)[number], number>> & {
  city?: string;
  note?: string;
};
export const money = (n: number) => "¥" + n.toLocaleString("en-US");
export const range = (a: number, b: number) => money(a) + "–" + money(b);
export function rateCard(o: Rates = {}) {
  const city = o.city ?? "武汉";
  if (!Object.hasOwn(cities, city)) throw Error("请重新选择参考城市");
  for (const k of costFields) {
    const val = o[k];
    const daily = ["prep", "dev", "qa"].includes(k);
    if (
      val !== undefined &&
      (!Number.isSafeInteger(val) ||
        val < (daily ? 1 : 0) ||
        val > (daily ? 99999 : 99999999))
    )
      throw Error("金额请填写有效的整数元");
  }
  const month = cities[city],
    base = month / 21.75;
  const standard = [0.93, 1.28, 0.87].map((f) => Math.round(base * f));
  const [prep, dev, qa] = [
    o.prep ?? standard[0],
    o.dev ?? standard[1],
    o.qa ?? standard[2],
  ];
  const custom = [o.prep, o.dev, o.qa].some((v) => v !== undefined);
  const missing = [o.up, o.service, o.care].flatMap((v, i) =>
    v === undefined ? [["一次性增项", "每月资源费", "每月维护费"][i]] : [],
  );
  const up = o.up ?? 0,
    monthly = (o.service ?? 0) + (o.care ?? 0);
  const source =
    city +
    "软件开发中位数 " +
    month +
    " 元/人月 ÷ 21.75 天，按岗位系数折算，取整到元。";
  const summary =
    "《2026年中国软件行业基准数据》表 4.7、4.9。" +
    source +
    (custom ? "手填日价覆盖对应岗位。" : "") +
    "本次准备 " +
    prep +
    "、AI 开发 " +
    dev +
    "、测试 " +
    qa +
    " 元/人日。";
  return {
    city,
    upkeep: operations[city],
    halfDay: Math.round((operations[city] / 21.75) * 0.5),
    month,
    standard,
    prep,
    dev,
    qa,
    custom,
    up,
    monthly,
    missing,
    summary,
    source,
    inputs: o,
  };
}
export function quote(
  r: ReturnType<typeof rateCard>,
  setup: number,
  dev: number,
  cap?: number,
) {
  const prepCost = setup * r.prep,
    devCost = dev * r.dev,
    testCost = 2 * r.qa;
  const revision = r.dev + r.qa;
  const labor = prepCost + devCost + testCost,
    low = labor + r.up,
    high = low + revision;
  const scope =
    cap === undefined
      ? "待核预算"
      : low > cap
        ? "超预算，先缩至单份样本验证"
        : high > cap
          ? "上限超预算，先限定字段与样本"
          : "在预算上限内";
  const gap =
    cap === undefined
      ? "额度待确认"
      : low > cap
        ? "低值差 " + money(low - cap)
        : high > cap
          ? "高值超 " + money(high - cap)
          : "余量 " + money(cap - high);
  const annualLow = low + 12 * r.monthly,
    annualHigh = high + 12 * r.monthly;
  return {
    low,
    high,
    prepCost,
    devCost,
    testCost,
    revision,
    labor,
    scope,
    gap,
    annualLow,
    annualHigh,
  };
}
export const budgetCap = (band: number, exact?: number) =>
  exact ?? [10000, 30000, undefined, undefined][band];
export const pending = (r: ReturnType<typeof rateCard>) =>
  r.missing.length
    ? r.missing.join("、") + "待核，未计入小计。"
    : "已按填写金额纳入三类增项。";
