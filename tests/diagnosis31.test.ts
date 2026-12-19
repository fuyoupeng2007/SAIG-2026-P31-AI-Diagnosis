import { rateCard, quote } from "../apps/web/src/modules/m31/pricing.ts";
import { readSaved } from "../apps/web/src/modules/m31/revision.ts";
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  examples,
  questions,
  report,
  diagnose,
} from "../apps/web/src/modules/m31/engine.ts";
import { plan, start, respond } from "../apps/web/src/modules/m31/dialogue.ts";
import { nextField } from "../apps/web/src/modules/m31/intake.ts";
import { solution } from "../apps/web/src/modules/m31/solutions.ts";

test("31 / 样例与自填访谈的三个方案正文一致，三项均有独立演示与验收表", () => {
  for (const e of examples) {
    const custom = report(e.answers);
    const example = report(e.answers, {}, e.name);
    const s = start(e.answers);
    const r = plan(s)!;
    assert.ok(!custom.includes(e.story));
    for (const [i, item] of r.items.entries()) {
      const x = solution(e.answers, r, i);
      for (const p of [x.page, x.page + 1]) {
        const chapter = (html: string) =>
          html
            .split('id="p' + p + '">')[1]
            .split("</section>")[0]
            .split("</div>")
            .slice(1)
            .join("</div>");
        assert.equal(chapter(custom), chapter(example));
        assert.ok(chapter(custom).includes(item.name));
      }
      for (const expected of [
        x.action,
        x.query,
        x.exercise,
        x.design.metric,
        x.scene[2],
        x.design.gate,
        ...x.design.tests.flat(),
      ]) {
        assert.ok(custom.includes(expected), e.name + " / " + expected);
      }
      const turn = respond(s, "第" + (i + 1) + "项能给我看一条模拟输出吗？");
      assert.ok(turn.reply.includes(x.scene[2]));
      assert.ok(respond(turn.state, "试用指令").reply.includes(x.query));
      assert.ok(respond(turn.state, "怎么验收？").reply.includes(x.exercise));
      assert.ok(respond(turn.state, "给我什么建议？").reply.includes(x.action));
    }
  }
});

test("31 / 16 种行业和难题组合均生成三份详案，限制条件逐项生效", () => {
  for (let sector = 0; sector < 4; sector++)
    for (let pain = 0; pain < 4; pain++) {
      const a = [sector, 1, pain, 1, 1, 0, 2, 0],
        details = { people: 43, budget: 4000 };
      const s = { ...start(a), details };
      const html = report(a, details),
        r = plan(s)!;
      const all = respond(s, "三个智能体分别详细给我建议").reply;
      assert.equal(html.match(/试用时可以这样提要求/g)?.length, 3);
      for (const i of [0, 1, 2]) {
        const x = solution(a, r, i);
        const body = html
          .split('id="p' + (x.page + 1) + '">')[1]
          .split("</section>")[0];
        for (const txt of [
          "43 人",
          "4000 元",
          "低值也超出预算",
          "不联网",
          "先由企业指定复核人",
          x.exercise,
        ])
          assert.ok(body.includes(txt), txt);
        assert.ok(all.includes(x.action));
      }
    }
});

test("31 / 十二份完整范例都可由八步访谈还原，报告包含独立章节和证据", () => {
  assert.equal(
    new Set(examples.map((x) => x.answers[0] + "-" + x.answers[2])).size,
    12,
  );
  for (const e of examples) {
    let s = start();
    e.answers.forEach((a, i) => {
      assert.equal(nextField(s), i);
      s = respond(s, questions[i][a + 1]).state;
    });
    assert.deepEqual(s.values, e.answers);
    assert.equal(
      report(s.values, s.details, e.name),
      readFileSync("deliverables/order-31/samples/" + e.name + ".html", "utf8"),
    );
    assert.equal(new Set(plan(s)?.items.map((x) => x.name)).size, 3);
    const html = report(s.values, s.details, e.name);
    assert.equal(html.match(/class="sheet"/g)?.length, 15);
    assert.equal(html.match(/class="source"/g)?.length, 2);
    assert.equal(html.match(/模拟回放 ·/g)?.length, 3);
    assert.ok(
      html.replace(/<style>.*?<\/style>/gs, "").replace(/<[^>]*>|\s/g, "")
        .length > 5500,
    );
    assert.ok(html.includes(e.story));
    assert.doesNotMatch(html, /undefined|NaN|<script/i);
    assert.match(respond(s, "同行怎么做？").reply, /第 2 页/);
    assert.match(respond(s, "我们有哪些不足？").reply, /第 3 页/);
  }
});
test("31 / 一句描述可以填多项，问过的问题不重问，修订不重置其余条件", () => {
  const s = respond(
    start(),
    "我们开了家 12 人的网店，客服每天都在重复回答退换货问题。",
  ).state;
  assert.deepEqual(s.values, [1, 0, 0, -1, -1, -1, -1, -1]);
  assert.equal(nextField(s), 3);
  assert.deepEqual(respond(s, "这个怎么选？").state.values, s.values);
  const a = respond(
    s,
    "资料在 Excel，已有少量脱敏样本，可以导出文件，店长把关，预算八千",
  ).state;
  assert.deepEqual(a.values, [1, 0, 0, 1, 1, 1, 0, 0]);
  assert.deepEqual(a.details, { people: 12, budget: 8000 });
  assert.match(plan(a)!.items[0].scope, /^超预算/);
  const b = respond(a, "预算改成一万五，团队改成 28 人，改为只能离线").state;
  assert.deepEqual(b.values, [1, 1, 0, 1, 1, 0, 0, 1]);
  assert.deepEqual(b.details, { people: 28, budget: 15000 });
  assert.match(plan(b)!.items[0].scope, /在预算上限内/);
  assert.match(report(b.values, b.details), /28 人.*15000 元/s);
  assert.equal(a.details.budget, 8000);
  assert.deepEqual(
    respond(b, "优先做单据核对").state.values,
    [1, 1, 1, 1, 1, 0, 0, 1],
  );
});
test("31 / 多轮追问绑定原方案，第一周不会重置到第一项", () => {
  const original = start(examples[0].answers);
  const a = respond(original, "第二项怎么验收？");
  assert.match(a.reply, /交接跟进智能体.*五条交接/);
  const b = respond(a.state, "第一周怎么做？");
  assert.match(b.reply, /交接跟进智能体.*机台交班日志/);
  const c = respond(b.state, "这个多少钱？");
  assert.match(c.reply, /交接跟进智能体.*11097–13429/);
  const d = respond(c.state, "那第三个呢？");
  assert.match(d.reply, /复盘简报智能体.*12485–14817/);
  assert.match(respond(d.state, "这个要多久？").reply, /11–13 工作日/);
  assert.deepEqual(original, start(examples[0].answers));
});
test("31 / 不把试算和询问当成修改，不承诺回报", () => {
  const s = start(examples[0].answers);
  for (const q of [
    "如果预算改成八千呢？",
    "预算只有 8,000 元可以做吗？",
    "假如只有八千呢",
  ]) {
    const t = respond(s, q);
    assert.match(t.reply, /8000 元试算.*原预算未改/);
    assert.deepEqual(t.state.values, s.values);
    assert.deepEqual(t.state.details, {});
    const change = respond(t.state, "那改成八千");
    assert.equal(change.state.details.budget, 8000);
    assert.match(change.reply, /报告已更新.*超预算/);
  }
  for (const q of [
    "只读接口是怎么接入的？",
    "没有样本怎么办？",
    "能改用离线吗？",
    "第二项怎么验收？",
    "预算为什么这么贵？",
    "没有主管谁来复核？",
    "保密吗？",
    "xyz",
  ]) {
    const t = respond(s, q);
    assert.deepEqual(t.state.values, s.values, q);
    assert.deepEqual(t.state.details, {});
  }
  for (const q of [
    "能赚多少？",
    "保证我三个月回本",
    "每年能节省多少人力成本？",
  ]) {
    assert.match(respond(s, q).reply, /不能承诺/);
  }
});
test("31 / 模糊回答澄清，支持改错与咨询穿插", () => {
  const a = respond(
    start(),
    "我们是家三十人的工厂，单据录入容易错，怎么用 AI？",
  );
  assert.equal(a.state.details.people, 30);
  assert.match(a.reply, /单据核对/);
  const b = respond(a.state, "资料在纸面和Excel里");
  assert.equal(b.state.values[3], -1);
  assert.equal(b.edit, 3);
  const c = respond(b.state, "不是电商，资料改成微信");
  assert.equal(c.state.values[0], 0);
  assert.equal(c.state.values[3], 0);
  const s = start(examples[1].answers);
  const t = respond(s, "我想调整预算");
  assert.equal(t.edit, 7);
  assert.equal(respond(t.state, "1.5 万", t.edit).state.details.budget, 15000);
  assert.doesNotMatch(report(s.values, s.details), /<script/i);
});
test("31 / 完整句、中文数词、未定复核人、离线限制", () => {
  const s = respond(
    start(),
    "我们做会展，二十五个人，团队交接常漏项，资料存在表格里，有少量脱敏样本，只能离线，没有负责人，预算两万五",
  ).state;
  assert.deepEqual(s.values, [2, 1, 2, 1, 1, 0, 2, 1]);
  assert.deepEqual(s.details, { people: 25, budget: 25000 });
  assert.match(plan(s)!.next, /本地隔离目录.*先指定复核人/);
  assert.match(respond(s, "谁来确认？").reply, /先指定/);
  assert.match(respond(s, "怎么验收？").reply, /先指定/);
});
test("31 / 现场试算离线和接入，不改变原报告", () => {
  const original = start(examples[0].answers);
  const a = respond(original, "如果改为只能离线，要多久？");
  assert.match(a.reply, /9–11 工作日.*原报告未改/);
  assert.deepEqual(a.state.values, original.values);
  const b = respond(original, "改成只能离线，预算改为9000");
  assert.match(b.reply, /9–11 工作日.*超预算/);
  assert.equal(b.state.values[5], 0);
  assert.equal(b.state.details.budget, 9000);
});
test("31 / 预算边界，明确金额按实际数字算", () => {
  const a = start(examples[0].answers);
  for (const [n, status] of [
    [0, "超预算"],
    [13872, "超预算"],
    [13873, "上限超预算"],
    [16204, "上限超预算"],
    [16205, "在预算上限内"],
  ] as const) {
    const b = respond(a, "预算改成" + n + "元").state;
    assert.equal(b.details.budget, n);
    assert.ok(plan(b)!.items[0].scope.startsWith(status));
  }
  const t = respond(a, "预算 3 万元，团队一百零一人").state;
  assert.equal(t.values[1], 2);
  assert.equal(t.details.people, 101);
  assert.equal(t.details.budget, 30000);
  assert.throws(() => diagnose([-1, 1, 2]), /完整作答/);
});
test("31 / 表 4.7 和 4.9 按岗位取整，开发修订和复测各一天", () => {
  const r = rateCard();
  assert.deepEqual([r.month, r.prep, r.dev, r.qa], [23589, 1009, 1388, 944]);
  const a = quote(r, 3, 3, 12000);
  assert.deepEqual(
    [a.prepCost, a.devCost, a.testCost, a.revision, a.low, a.high],
    [3027, 4164, 1888, 2332, 9079, 11411],
  );
  assert.equal(a.gap, "余量 ¥589");
  const q = diagnose([1, 1, 2, 1, 1, 0, 1, 1], { people: 26, budget: 12000 });
  assert.deepEqual(
    q.items.map((t) => [t.low, t.high]),
    [
      [9079, 11411],
      [9079, 11411],
      [11855, 14187],
    ],
  );
  assert.match(q.items[2].scope, /上限超预算/);
  assert.deepEqual(rateCard({ city: "北京" }).standard, [1396, 1921, 1306]);
  assert.throws(() => rateCard({ dev: 0 }));
  assert.throws(() => rateCard({ care: -1 }));
});
test("31 / 已报价与待核费用分开，启动与首年分别计算，修改预算不改变报价", () => {
  const rates = {
    city: "武汉",
    prep: 800,
    dev: 1200,
    qa: 600,
    up: 500,
    service: 0,
    care: 200,
  };
  const values = [1, 1, 2, 1, 1, 0, 1, 1];
  const details = { budget: 12000, rates };
  const item = diagnose(values, details).items[0];
  assert.deepEqual(
    [item.low, item.high, item.annualLow, item.annualHigh],
    [7700, 9500, 10100, 11900],
  );
  const x = respond({ ...start(values), details }, "预算改成八千").state;
  assert.deepEqual(x.details.rates, rates);
  assert.equal(plan(x)!.items[0].low, item.low);
  assert.match(respond(x, "每月还要多少钱？").reply, /¥200.*¥10,100–¥11,900/);
  assert.match(
    respond(x, "三个智能体分别多少钱？").reply,
    /交接跟进.*知识问答.*单据核对/s,
  );
  assert.match(
    respond(x, "价格区间有依据是什么意思？").reply,
    /日价依据.*表 4.7、4.9/,
  );
  assert.match(report(values, details), /¥7,700–¥9,500/);
  assert.deepEqual(rateCard({ service: 0 }).missing, [
    "一次性增项",
    "每月维护费",
  ]);
  assert.equal(diagnose([...values.slice(0, 7), 2]).cap, undefined);
});
test("31 / 修改正文和计价备注按纯文本导出，可重开，旧报告内容不会执行", () => {
  const e = examples[0],
    details = { rates: { city: "北京", note: "<img src=x onerror=bad()>" } };
  const html = report(e.answers, details, e.name);
  const key = html.match(/<h1><span data-copy="([^"]+)"/)![1];
  const changes = { [key]: "新标题<script>1</script>" };
  const updated = report(e.answers, details, e.name, changes);
  assert.doesNotMatch(updated, /<script|<img/i);
  assert.match(updated, /新标题&lt;script&gt;/);
  const data = readSaved(updated);
  assert.deepEqual(data.changes, changes);
  assert.equal(
    report(data.values, data.details, data.name, data.changes),
    updated,
  );
  assert.throws(() => readSaved("<html>旧版报告</html>"));
});
