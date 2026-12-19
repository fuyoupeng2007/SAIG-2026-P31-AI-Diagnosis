import { questions, type Details } from "./engine.ts";

export const fields = [
  "行业",
  "团队",
  "难题",
  "资料",
  "样本",
  "接入",
  "复核",
  "预算",
];
export type Profile = { values: number[]; details: Details };
export const nextField = (p: Profile) => p.values.indexOf(-1);

const patterns = [
  [
    /制造|加工|工厂|工贸|生产车间|五金|机械|工艺厂|汽配|精工|工业|电子厂|模具|加工厂|服装厂|印刷厂|家具厂|食品厂|生产型/,
    /零售|电商|网店|淘宝|拼多多|京东|便利店|商超|超市|餐饮|奶茶|咖啡|门店|卖货|卖衣服|服装店|直播带货|开店|实体店|杂货|商店|小店|餐馆|饭店|卖家|开了家店|水果店|花店/,
    /企业服务|会展|展会|咨询公司|咨询服务|广告公司|软件公司|活动策划|项目制|外包|设计公司|工作室|培训|商务服务|企服/,
    /其他业务|其他行业|其它行业|物流|建筑|房地产|教育|酒店|装修|农业|运输|传媒|旅游|家政|学校|诊所|医院/,
  ],
  [/小团队|不到20人|20人以内/, /中型团队/, /大团队|超过100人|百人以上|上百人/],
  [
    /重复咨询|重复回答|重复问题|客服|售前|常见问题|反复(?:问|答|解释)|(?:客户|顾客).{0,6}(?:咨询|提问|问)|总(?:是)?(?:被)?问|答疑|问答|回(?:复)?.{0,4}消息|退换货|售后咨询|咨询太多|回答.{0,4}问题|重复回复|同样的问题/,
    /单据|录单|录入|抄单|发票|对账|核账|填单|票据|核单|核对订单|手工录|订单.{0,5}(?:核对|错|漏|处理)|采购单|报销|录数据|做账/,
    /交接|交班|换班|待办|跟进|任务分配|会议纪要|项目协同|漏事项|团队协作/,
    /复盘|简报|周报|月报|分析销售|经营分析|统计报表|数据分析|汇总|做报表|销量分析/,
  ],
  [
    /纸质|纸面|纸上|纸笔|纸单|手写|聊天记录|微信群|在微信|纸张|微信里|纸档|资料.{0,5}微信|改成微信/,
    /excel|xlsx|电子表|表格|csv|w(?:p|ｐ)s|用表|在表里/,
    /erp|crm|已有业务系统|管理系统|进销存|金蝶|用友|系统里|内部系统|自研系统|有业务系统/,
  ],
  [
    /尚未整理|没(?:有)?(?:整理|样本|样例|准备|数据|资料)|未整理|零样本|未准备|没做脱敏|还没整理/,
    /少量|有(?:一些|几|一批|点|少许)(?:脱敏)?(?:样本|样例|数据|资料)|有脱敏|已有样本|已脱敏|(?:\d+|几|[一二两三四五六七八九十]+)[条份张个](?:脱敏)?(?:数据|样本|例子|样例|记录|单据)|样本不多/,
    /标准样本|样本集|完整样本|标准集|样本充足|整理好[了的]?(?:样本|数据)|大量样本|标注好/,
  ],
  [
    /离线|不(?:能|可|许|允许)?(?:上云|联网|外传|导出|出网)|只(?:能|在)?(?:本地|内网)|本地部署|不出.{0,2}(?:公司|内网|厂|电脑)|内网部署/,
    /(?:可|能|允许|支持|只|手动|定期|以)导出|文件导入|导入文件|导[成出](?:文件|表格|excel|csv)/,
    /只读(?:接口|权限|api)?|接口只读/,
  ],
  [
    /(?:业务|部门|项目|店铺)?负责人|老板|经理|店长|总监|我(?:自己)?(?:来|负责)?(?:确认|把关|复核|审核|检查)|自己审核/,
    /主管|班长|组长|领班|班组长/,
    /未(?:定|确定|指定)复核|没人(?:审|复核|确认|负责|把关)|(?:复核|审核|确认|负责人)(?:人|的)?(?:还)?(?:没有|没定|未定|没确定)|没(?:有|定)(?:人选|复核人|负责人)|没人选/,
  ],
  [
    /一万(?:元)?以[内下]|不到一万|低于一万/,
    /一(?:万)?(?:到|至|[-~])三万/,
    /三万(?:元)?以上|超过三万/,
    /待评估|预算(?:待定|不确定|没定|还没|未定|未确定)|没定预算|预算再说/,
  ],
];

// Convert conversational amounts such as “八千”“两万五” and “1.5万”.
function numeric(text: string) {
  const digits = "零一二三四五六七八九";
  return text.replace(/[零〇一二两三四五六七八九十百千万\d.]+/g, (token) => {
    if (!/[零〇一二两三四五六七八九十百千万]/.test(token)) return token;
    let total = 0,
      group = 0,
      part = "",
      last = 1;
    for (const ch of token.replaceAll("两", "二").replaceAll("〇", "零")) {
      const unit = (
        { 十: 10, 百: 100, 千: 1000, 万: 10000 } as Record<string, number>
      )[ch];
      if (!unit) {
        part += digits.includes(ch) ? String(digits.indexOf(ch)) : ch;
        continue;
      }
      if (unit === 10000) {
        total += (group + Number(part || 0)) * unit;
        group = 0;
      } else group += Number(part || 1) * unit;
      last = unit;
      part = "";
    }
    return String(
      total +
        group +
        Number(part || 0) * (part.length === 1 && last >= 100 ? last / 10 : 1),
    );
  });
}

export const normalize = (text: string) =>
  text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/\n+/g, ",")
    .replace(/\s/g, "")
    .replace(/(\d),(?=\d{3}(?!\d))/g, "$1");
export function amount(text: string, budgetPrompt: boolean) {
  const normalized = numeric(
    text
      .replace(/点(?=[一二三四五六七八九\d]+万)/g, ".")
      .replace(/(\d)k(?![a-z])/g, "$1千"),
  );
  const found =
    normalized.match(
      /(?:预算|经费|最多(?:能)?(?:出|花|投)|投入|控制在|上限|花费|手头|不超过|拿出|[¥￥])(?:大概|大约|最多|不超过|只有|就剩|大致|约|仅|只|能|有|是|在|改|调|降|到|成|为|给|了|个|就|[:¥￥])*(\d+)(?![.\d人个家张份天])/,
    ) ??
    normalized.match(/(\d+)(?:元|块)(?![每/])/) ??
    normalized.match(/(\d{3,})预算/) ??
    (budgetPrompt
      ? normalized.match(
          /^(?:那|就|改成|改为|最多|大概|只有)*(\d+)(?:左右|以内|以下|上下)?[。!]?$/,
        )
      : null);
  if (found && Number(found[1]) <= 100000000) return Number(found[1]);
  return undefined;
}

export function extract(text: string, current: number, profile: Profile) {
  const changes = new Map<number, number>();
  const details = { ...profile.details };
  const ambiguous: number[] = [];
  function set(i: number, value: number, exact?: number) {
    changes.set(i, value);
    if (i === 1) details.people = exact;
    if (i === 7) details.budget = exact;
  }
  const exact = questions.findIndex((row) =>
    row.slice(1).some((x) => normalize(x) === text),
  );
  if (exact >= 0)
    set(
      exact,
      questions[exact].slice(1).findIndex((x) => normalize(x) === text),
    );
  else {
    const choice = text.match(/^(?:选|第|我选)?([1-4一二三四abcd])(?:个|项)?$/);
    if (choice && current >= 0 && !(current === 1 && /^\d$/.test(text))) {
      const idx = "1234一二三四abcd".indexOf(choice[1]) % 4;
      if (idx < questions[current].length - 1) set(current, idx);
    } else {
      const clauses = text
        .split(/[,。!;、\n]|但是|而是|其实是/)
        .filter(Boolean);
      for (const raw of clauses) {
        if (/^(?:我们)?(?:不[是做]|不要|不想|不用|不考虑|没有用)/.test(raw))
          continue;
        const clause = raw
          .replace(/没有负责人/g, "没人负责")
          .replace(/没有样本集|没有标准样本集|没有样本/g, "没样本")
          .replace(
            /(?:没有|没用|不用|不是)(?:erp|crm|excel|系统|接口|主管|电商|工厂|负责人)/g,
            "",
          )
          .replace(
            /(?:无法|不能|不允许|不可|不)导出(?:文件|表格|excel)?/g,
            "不能导出",
          )
          .replace(/没有只读(?:接口|权限)|没有标准样本集/g, "");
        for (const [i, group] of patterns.entries()) {
          const hits = group.flatMap((pattern, j) =>
            pattern.test(clause) ? [j] : [],
          );
          if (i === 6 && hits.includes(2)) hits.splice(0, hits.length, 2);
          if (i === 4 && hits.includes(2) && !hits.includes(0))
            hits.splice(0, hits.length, 2);
          if (i === 5 && /不能导出|只能离线/.test(clause))
            hits.splice(0, hits.length, 0);
          if (
            hits.length > 1 ||
            (hits.length && changes.has(i) && changes.get(i) !== hits[0])
          )
            ambiguous.push(i);
          else if (hits.length) set(i, hits[0]);
        }
        const numberText = numeric(raw);
        const people =
          numberText.match(
            /(?:^|[^\d.\-~至到])(\d{1,7})(?:个)?(?:人(?!日|次|工|民币)|员工|名员工|名同事|位员工|位同事|号人)/,
          ) ?? (current === 1 ? numberText.match(/^(\d{1,7})$/) : null);
        if (people && Number(people[1]) > 0 && !changes.has(1)) {
          const n = Number(people[1]);
          set(1, n <= 20 ? 0 : n <= 100 ? 1 : 2, n);
        }
        if (!changes.has(7)) {
          const money = amount(raw, current === 7);
          if (money !== undefined)
            set(7, money <= 10000 ? 0 : money <= 30000 ? 1 : 2, money);
        }
      }
      if (current >= 0 && !changes.size) {
        const short: Record<number, [RegExp, number][]> = {
          0: [[/^(其他|其它|别的)$/, 3]],
          2: [
            [/^(咨询|回答问题|接待客户)$/, 0],
            [/^(订单|表单|录表)$/, 1],
            [/^(交班|协同)$/, 2],
            [/^(报表|统计)$/, 3],
          ],
          3: [
            [/^(纸|微信|聊天)$/, 0],
            [/^(表|电子版)$/, 1],
            [/^(系统|数据库)$/, 2],
          ],
          4: [
            [/^(没有|还没有|还没|暂无|没|无|0)$/, 0],
            [/^(有|一点|一些|几条|几份|不多|有一点|少|有些|\d+[份张条个])$/, 1],
            [/^(很多|充足|齐全|足够|整理好了)$/, 2],
          ],
          5: [
            [/^(本地|内网)$/, 0],
            [/^(导出|导出文件|可以导出)$/, 1],
          ],
          6: [
            [/^(我|我来|自己|本人|我自己)$/, 0],
            [/^(一线|组长)$/, 1],
            [
              /^(没定|没有|未定|还没确定|还没|不知道|暂时没有|不确定|没人|待定|还没定)$/,
              2,
            ],
          ],
          7: [
            [
              /^(还没确定|没定|未定|不清楚|待定|不确定|不知道|还没定|还没想好)$/,
              3,
            ],
          ],
        };
        const match = short[current]?.find(([re]) => re.test(text));
        if (match) set(current, match[1]);
      }
    }
  }
  for (const i of ambiguous) {
    changes.delete(i);
    if (i === 1) details.people = profile.details.people;
    if (i === 7) details.budget = profile.details.budget;
  }
  const values = profile.values.slice();
  for (const [i, val] of changes) values[i] = val;
  return { values, details, changes, ambiguous };
}
