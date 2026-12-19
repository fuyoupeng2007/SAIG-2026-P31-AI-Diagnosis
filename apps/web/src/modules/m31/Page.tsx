import { QuoteDialog } from "./QuoteDialog";
import { readSaved, type Revisions } from "./revision";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  ArrowLeft,
  ChartNoAxesCombined,
  Check,
  Clock3,
  Compass,
  Download,
  Factory,
  Files,
  BookOpen,
  Printer,
  LockKeyhole,
  MessagesSquare,
  Pencil,
  RotateCcw,
  Store,
  Undo2,
  X,
} from "lucide-react";
import { examples, label, questions, report } from "./engine";
import { peers, priorities } from "./casebook";
import { solution } from "./solutions";
import { fields, nextField } from "./intake";
import { start, plan, respond, type Session } from "./dialogue";
import "./consult.css";

type Step = { input: string; reply: string; state: Session; edit: number };
type Chat = {
  name: string;
  initial: Session;
  changes?: Revisions;
  turns: Step[];
  began: number;
  draft: string;
};
function createChat(example?: (typeof examples)[number]): Chat {
  return {
    name: example?.name ?? "",
    initial: start(example?.answers),
    turns: [],
    began: Date.now(),
    draft: "",
  };
}
const cards = [Factory, Store, Files];
const prompts = [
  "我们开了家 12 人的网店，客服每天都在重复回答退换货问题。",
  "我们工厂有 60 人，采购单都要手工录入，预算 2 万元。",
];
const follow = [
  "同行怎么做？",
  "我们有哪些不足？",
  "第一周怎么做？",
  "怎么验收？",
  "费用怎么算？",
  "对比三项方案",
];
const placeholders = [
  "我们是家 12 人的网店，客服总在回答相同的问题…",
  "例如，团队有 32 个人",
  "例如，每天都要核对订单，容易出错",
  "例如，资料在 Excel 表格里",
  "例如，有一些脱敏样本",
  "例如，不能联网，只能离线",
  "例如，主管负责确认",
  "例如，预算只有 8000 元",
];

function Clock({ began, done }: { began: number; done: boolean }) {
  const [elapsed, tick] = useState(0);
  useEffect(() => {
    if (done) return;
    const update = () => tick(Math.floor((Date.now() - began) / 1000));
    update();
    const id = setInterval(update, 1000);
    return () => clearInterval(id);
  }, [began, done]);
  return (
    <span className="time31">
      <Clock3 size={15} />
      {[Math.floor(elapsed / 60), elapsed % 60]
        .map((x) => String(x).padStart(2, "0"))
        .join(":")}
    </span>
  );
}

export function Page31() {
  const openBudget = useRef(
    new URLSearchParams(location.search).get("demo") === "shop26",
  );
  const [chat, setChat] = useState<Chat>(() => {
    const fresh = createChat();
    if (openBudget.current) {
      let current = fresh.initial;
      for (const text of [
        "我们开网店，团队有 26 人，最想解决售后交接。",
        "资料都在 Excel，有少量脱敏样本，只能离线，主管确认，预算 12000 元。",
      ]) {
        const step = respond(current, text);
        fresh.turns.push({ input: text, ...step });
        current = step.state;
      }
    }
    return fresh;
  });
  const [saved, save] = useState<Chat | null>(null);
  const [edit, setEdit] = useState(-1);
  const log = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const interview = useRef<HTMLElement>(null);
  const side = useRef<HTMLElement>(null);
  const preview = useRef<HTMLDialogElement>(null);
  const reader = useRef<HTMLIFrameElement>(null);

  const importFile = useRef<HTMLInputElement>(null);
  const [notice, setNotice] = useState("");
  const [pricing, setPricing] = useState(false);
  const [editing, setEditing] = useState(false);
  const [editHint, setEditHint] = useState("");
  const [version, setVersion] = useState(0);
  const scrollBack = useRef<number | null>(null);
  function beginEditing() {
    const doc = reader.current?.contentDocument;
    if (!doc) return;
    setEditHint("");
    setEditing(true);
    doc.body.classList.add("revising");
    if (
      ["p10", "p11", "p12"].some((id) => {
        const box = doc.getElementById(id)?.getBoundingClientRect();
        return box && box.top < 170 && box.bottom > 170;
      })
    ) {
      doc.getElementById("p1")?.scrollIntoView();
      setEditHint(
        "已回到正文。虚线内文字可改，预算页请用「调整计价」统一重算。",
      );
    }
    doc.querySelectorAll<HTMLElement>("[data-copy]").forEach((el) => {
      el.dataset.before = el.innerText;
      el.contentEditable = "plaintext-only";
      el.setAttribute("spellcheck", "false");
      el.setAttribute("role", "textbox");
    });
  }
  function endEditing(saveText: boolean, reset = false) {
    const doc = reader.current?.contentDocument;
    if (!doc) return;
    if (saveText) {
      const changes: Revisions = reset ? {} : { ...chat.changes };
      if (!reset) {
        for (const el of doc.querySelectorAll<HTMLElement>("[data-copy]")) {
          const next = el.innerText.trim();
          if (next === el.dataset.before?.trim()) continue;
          if (!next || next.length > 1600) {
            el.focus();
            setEditHint("每处请保留 1–1600 个字。");
            return;
          }
          changes[el.dataset.copy!] = next;
        }
      }
      setChat({ ...chat, changes });
      setEditHint(reset ? "已恢复生成的原文" : "已更新，请下载 HTML 留存");
    } else setEditHint("已取消本次修改");
    scrollBack.current = reader.current?.contentWindow?.scrollY ?? 0;
    setEditing(false);
    setVersion((i) => i + 1);
  }
  async function openFile(file?: File) {
    if (!file) return;
    try {
      if (file.size > 4000000) throw Error();
      const data = readSaved(await file.text());
      const initial = { ...start(data.values), details: data.details };
      if (!plan(initial)) throw Error();
      const imported = {
        ...createChat(),
        name: data.name,
        initial,
        changes: data.changes,
      };
      changeSession(imported);
      setNotice("");
    } catch {
      setNotice("无法读取，请选择用新版「下载报告」保存的 HTML 文件。");
    }
  }

  const [library, setLibrary] = useState(-1);
  const { turns, initial, draft, name } = chat;
  const state = turns.at(-1)?.state ?? initial;
  const r = plan(state);
  const documentHtml = useMemo(
    () =>
      nextField(state) < 0
        ? report(state.values, state.details, name, chat.changes)
        : "",
    [state.values, state.details, name, chat.changes],
  );
  const fileName = (name || "企业") + "-AI转型详细诊断.html";
  const fileLink =
    "data:text/html;charset=utf-8," + encodeURIComponent(documentHtml);
  const missing = nextField(state);
  const current = edit >= 0 ? edit : missing;
  const filled = state.values.filter((v) => v >= 0).length;
  const intro = plan(initial);
  const sample = !!name;
  const selected = examples.find(
    (x) =>
      x.name === name &&
      x.answers.every((v, i) => v === state.values[i]) &&
      state.details.budget === undefined &&
      state.details.people === undefined,
  );
  const first = !turns.length && !intro;
  useEffect(() => {
    document.title = "企业 AI 转型快速诊断 · 启航研究室";
  }, []);
  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [turns, edit]);

  function showChat() {
    interview.current?.scrollIntoView({ block: "nearest" });
  }
  function changeSession(next: Chat) {
    setChat(next);
    setEditHint("");
    setEditing(false);
    setEdit(-1);
    window.scrollTo(0, 0);
  }
  function readReport(page = 1) {
    setEditHint("");
    preview.current?.showModal();
    reader.current?.contentDocument
      ?.getElementById("p" + page)
      ?.scrollIntoView({ block: "start" });
  }
  function send(message: string, keepDraft = false) {
    const value = message.trim();
    if (!value) return;
    const answer = respond(state, value, edit);
    if (selected && answer.reply.includes("第 3 页"))
      answer.reply = selected.gap + "\n详细报告第 3 页列出了各项核查方法。";
    setChat({
      ...chat,
      turns: [...turns, { input: value, ...answer }],
      draft: keepDraft ? draft : "",
    });
    setEdit(answer.edit);
    if (document.activeElement !== input.current) showChat();
  }
  function modify(i: number) {
    setEdit(i);
    showChat();
  }
  function back() {
    const history = turns.slice(0, -1);
    setEdit(history.at(-1)?.edit ?? -1);
    setChat({ ...chat, turns: history });
  }
  function askAbout(j: number) {
    send("第" + "一二三"[j] + "项怎么落地？", true);
    showChat();
  }
  return (
    <div className="win consult31">
      <header>
        <a href={location.protocol === "file:" ? "#" : "/"}>
          <Compass size={24} />
          启航研究室
        </a>
        <div className="actions31">
          <span className="local31">
            <span />
            本地会话
          </span>
          {!intro && <Clock key={chat.began} began={chat.began} done={!!r} />}
          {saved && (
            <button
              onClick={() => {
                changeSession(saved);
                save(null);
              }}
            >
              <ArrowLeft size={16} />
              返回我的访谈
            </button>
          )}
          {(turns.length > 0 || !!intro) && (
            <button
              onClick={() => {
                changeSession(createChat());
                save(null);
              }}
            >
              <RotateCcw size={15} />
              重新诊断
            </button>
          )}
        </div>
      </header>
      <main>
        <div className="banner31">
          <div>
            <h1>
              {name
                ? name + " · 范例诊断"
                : r
                  ? "你的 AI 试点建议"
                  : "企业 AI 转型快速诊断"}
            </h1>
            <p>
              {r
                ? "点击「看完整报告」可编辑正文、核对费用。下载 HTML 后，可在首页重新打开继续修改。"
                : "说说最费时的事。确认 8 项信息，生成一份含同行案例、现状差距和落地步骤的详细报告。"}
            </p>
          </div>
          {r ? (
            <div className="readActions31">
              <button className="full31" onClick={() => readReport()}>
                <BookOpen size={18} />
                看完整报告
              </button>
              <a className="btn" download={fileName} href={fileLink}>
                <Download size={18} />
                下载报告
              </a>
            </div>
          ) : (
            <svg aria-hidden="true" viewBox="0 0 260 112" className="plot31">
              {Array.from({ length: 15 }, (_, i) => (
                <path
                  key={i}
                  d={
                    "M0 " +
                    (98 - i * 3) +
                    " C65 " +
                    (95 - i * 7) +
                    " 140 " +
                    (110 + i * 2) +
                    " 258 " +
                    (8 + i * 5)
                  }
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity={1 - i * 0.042}
                />
              ))}
              <circle cx="196" cy="49" r="6" fill="currentColor" />
              <circle
                cx="196"
                cy="49"
                r="12"
                fill="none"
                stroke="currentColor"
              />
            </svg>
          )}
        </div>
        <div className={"layout31" + (r ? " has-report31" : "")}>
          <section
            className="panel31 chat31"
            ref={interview}
            aria-label="诊断对话"
          >
            <div className="line31 top31">
              <h2>
                <MessagesSquare size={21} />
                访谈顾问
              </h2>
              {turns.length > 0 && (
                <button className="text31" onClick={back}>
                  <Undo2 size={15} />
                  上一步
                </button>
              )}
              <span className="count31">
                {r ? "报告已生成" : "已确认 " + filled + " / 8"}
              </span>
            </div>
            <div className="meter31">
              <i style={{ width: filled * 12.5 + "%" }} />
            </div>
            <div
              className="log31"
              ref={log}
              role="log"
              aria-label="对话记录"
              tabIndex={0}
            >
              <div className="bubble31">
                {intro ? (
                  <>
                    {name
                      ? "这是虚拟企业「" + name + "」的诊断。"
                      : "已打开保存的访谈报告。"}
                    针对
                    {label(2, initial.values[2])}，我建议先试
                    <b>{intro.items[0].name}</b>，从{intro.items[0].input}
                    开始。你想深入了解哪一项？
                  </>
                ) : (
                  <>
                    你好，我是你的诊断顾问。可以直接描述业务、人数和难题，也可以点选回答。我会接着问还缺的信息。
                  </>
                )}
              </div>
              {turns.map((m, i) => (
                <div key={i}>
                  <div className="bubble31 user31">{m.input}</div>
                  <div className="bubble31">{m.reply}</div>
                </div>
              ))}
              {first && (
                <div className="try31">
                  <small>试着这样说</small>
                  {prompts.map((p) => (
                    <button
                      key={p}
                      onClick={() => {
                        setChat({ ...chat, draft: p });
                        input.current?.focus();
                      }}
                    >
                      {p}
                      <ArrowUpRight size={16} />
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="controls31">
              <div className="line31 prompt31" aria-live="polite">
                {current >= 0 ? (
                  <b>
                    {edit >= 0 ? "修改" + fields[current] + " · " : ""}
                    {questions[current][0]}
                  </b>
                ) : (
                  <b>正在聊 · {r!.items[state.focus].name}</b>
                )}
                {edit >= 0 ? (
                  <button className="text31" onClick={() => setEdit(-1)}>
                    <X size={15} />
                    取消
                  </button>
                ) : r ? (
                  <button
                    className="text31 mobile31"
                    onClick={() => side.current?.scrollIntoView()}
                  >
                    查看报告
                    <ArrowDown size={15} />
                  </button>
                ) : null}
              </div>
              <div className="choices31">
                {(current >= 0 ? questions[current].slice(1) : follow).map(
                  (x) => (
                    <button key={x} onClick={() => send(x, true)}>
                      {x}
                    </button>
                  ),
                )}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  send(draft);
                  input.current?.focus();
                }}
              >
                <textarea
                  rows={2}
                  maxLength={500}
                  aria-label="和诊断顾问对话"
                  ref={input}
                  value={draft}
                  onChange={(e) => setChat({ ...chat, draft: e.target.value })}
                  onKeyDown={(e) => {
                    if (
                      e.key === "Enter" &&
                      !e.shiftKey &&
                      !e.nativeEvent.isComposing &&
                      e.keyCode !== 229
                    ) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  placeholder={
                    current >= 0
                      ? placeholders[current]
                      : "继续问，例如「第二项怎么验收？」或「预算改成八千」"
                  }
                />
                <div className="line31">
                  <small>
                    {draft.length >= 450
                      ? draft.length + " / 500"
                      : "Enter 发送 · Shift + Enter 换行"}
                  </small>
                  <button className="go" disabled={!draft.trim()}>
                    <ArrowUp size={17} />
                    发送
                  </button>
                </div>
              </form>
              <div className="fine31">
                <LockKeyhole size={13} />
                本地规则问答 · 刷新即清空，请勿填写敏感信息
              </div>
            </div>
          </section>
          <aside ref={side}>
            {r && (
              <div className="report31">
                <div className="panel31 insight31">
                  <div className="line31">
                    <h3>诊断摘要</h3>
                    <small>15 页 · 每项方案 2 页</small>
                  </div>
                  <button onClick={() => readReport(2)}>
                    <span>
                      <b>{state.values[0] === 3 ? "流程参照" : "同行案例"}</b>　
                      {peers(state.values)
                        .map((x) => x.name)
                        .join("、")}
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                  <button onClick={() => readReport(3)}>
                    <span>
                      <b>优先核查</b>　
                      {selected?.gap ?? priorities(state.values)[0]}
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                  <button onClick={() => readReport(10)}>
                    <span>
                      <b>价格依据</b>　{r.rates.city}参考费率 ·
                      三项费用明细和首年预算
                    </span>
                    <ArrowUpRight size={17} />
                  </button>
                </div>
                <div className="line31">
                  <h2>
                    <ChartNoAxesCombined size={21} />
                    试点方案
                  </h2>
                  <button className="text31" onClick={() => setPricing(true)}>
                    调整计价
                  </button>
                  <button className="text31" onClick={() => modify(7)}>
                    <Pencil size={14} />
                    调整预算
                  </button>
                </div>
                {r.items.map((item, j) => {
                  const x = solution(state.values, r, j);
                  return (
                    <article
                      className={
                        "panel31 item31" +
                        (j === state.focus ? " active31" : "")
                      }
                      key={item.id}
                    >
                      <div className="line31">
                        <span className="ordinal31">0{j + 1}</span>
                        <h3>{item.name}</h3>
                        {j === 0 && <small>优先试点</small>}
                        <button
                          className="text31"
                          aria-label={"追问第" + (j + 1) + "项"}
                          onClick={() => askAbout(j)}
                        >
                          <MessagesSquare size={15} />
                          追问
                        </button>
                      </div>
                      <p className="what31">{x.action}</p>
                      <div className="result31">
                        <b>交付</b>
                        <span>
                          {x.design.artifact} · {x.operator}使用
                        </span>
                      </div>
                      <b>{item.estimate}</b>
                      <small className="labelCost31">
                        启动小计 · {item.gap}
                      </small>
                      <p
                        className={
                          item.scope.includes("超预算") ? "warn31" : "muted31"
                        }
                      >
                        {item.scope}
                      </p>
                      <div className="planActions31">
                        <button
                          className="go"
                          aria-label={"查看第" + (j + 1) + "项详细方案"}
                          onClick={() => readReport(x.page)}
                        >
                          <BookOpen size={15} />
                          详细方案
                        </button>
                        <button
                          aria-label={"查看第" + (j + 1) + "项实施与验收"}
                          onClick={() => readReport(x.page + 1)}
                        >
                          实施与验收
                        </button>
                        <button
                          aria-label={"演示第" + (j + 1) + "项输出"}
                          onClick={() =>
                            send(
                              "第" + "一二三"[j] + "项能给我看一条模拟输出吗？",
                              true,
                            )
                          }
                        >
                          模拟输出
                        </button>
                      </div>
                    </article>
                  );
                })}
                <details className="panel31 basis31">
                  <summary>估算依据与实施条件</summary>
                  <p>{r.next}</p>
                  <p>{r.formula}</p>
                  <p>{r.price}</p>
                </details>
              </div>
            )}
            {filled > 0 && (
              <section className="panel31 profile31">
                <div className="line31">
                  <h2>已确认的信息</h2>
                  <small>点击修改</small>
                </div>
                <div className="facts31">
                  {state.values.map(
                    (v, i) =>
                      v >= 0 && (
                        <button key={i} onClick={() => modify(i)}>
                          <span>{fields[i]}</span>
                          {label(i, v, state.details)}
                          <Pencil size={13} />
                        </button>
                      ),
                  )}
                </div>
              </section>
            )}
            {!r && (
              <section className="panel31 cases31">
                <small className="tag">CASE FILES　/　虚拟企业</small>
                <h2>12 份完整诊断范例</h2>
                <p>选一家企业，查看报告或继续追问。</p>
                <button
                  type="button"
                  className="openSaved31"
                  onClick={() => importFile.current?.click()}
                >
                  <Files size={16} />
                  打开已存报告
                </button>
                <input
                  ref={importFile}
                  type="file"
                  accept=".html,.htm"
                  hidden
                  aria-label="导入报告文件"
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    e.target.value = "";
                    void openFile(file);
                  }}
                />
                {notice && <p role="alert">{notice}</p>}
                <div className="filter31" aria-label="筛选企业">
                  {["精选", "制造", "零售", "企服", "全部"].map((x, k) => (
                    <button
                      key={x}
                      aria-pressed={library === k - 1}
                      onClick={() => setLibrary(k - 1)}
                    >
                      {x}
                    </button>
                  ))}
                </div>
                {examples
                  .filter((e, j) =>
                    library < 0
                      ? j < 3
                      : library === 3 || e.answers[0] === library,
                  )
                  .map((example) => {
                    const Icon = cards[example.answers[0]];
                    return (
                      <button
                        className={"company31 sector31-" + example.answers[0]}
                        key={example.name}
                        onClick={() => {
                          save(chat);
                          changeSession(createChat(example));
                        }}
                      >
                        <span className="icon31">
                          <Icon size={22} />
                        </span>
                        <span>
                          <b>{example.name}</b>
                          <small>
                            {example.business} · {label(2, example.answers[2])}
                          </small>
                        </span>
                        <ArrowUpRight size={19} />
                      </button>
                    );
                  })}
              </section>
            )}
            {first && (
              <section className="about31">
                <h3>报告里有什么？</h3>
                {[
                  "两项公开案例与做法对照",
                  "3 个试点方案和模拟业务记录",
                  "工期、报价依据与现场验收表",
                ].map((x) => (
                  <p key={x}>
                    <Check size={16} />
                    {x}
                  </p>
                ))}
              </section>
            )}
            {r && (
              <button className="mobile31 go" onClick={showChat}>
                继续对话 <ArrowUp size={16} />
              </button>
            )}
          </aside>
        </div>
      </main>
      {r && (
        <dialog
          className="reader31"
          ref={preview}
          aria-label="完整诊断报告"
          onCancel={(e) => {
            if (editing) {
              e.preventDefault();
              setEditHint("请先保存或取消这次修改。");
            }
          }}
        >
          <div className="readerBar31">
            {editing ? (
              <>
                <b>编辑正文</b>
                <button onClick={() => endEditing(false)}>取消修改</button>
                <button
                  onClick={() => {
                    if (
                      window.confirm(
                        "恢复全部原文？手动改过的正文会清空，计价设置保留。",
                      )
                    )
                      endEditing(true, true);
                  }}
                >
                  恢复原文
                </button>
                <button className="go" onClick={() => endEditing(true)}>
                  <Check size={16} />
                  保存修改
                </button>
              </>
            ) : (
              <>
                <b>{name || r.profile[0]} · 详细诊断</b>
                <button className="go" onClick={beginEditing}>
                  <Pencil size={15} />
                  编辑正文
                </button>
                <button onClick={() => setPricing(true)}>调整计价</button>
                <button onClick={() => reader.current?.contentWindow?.print()}>
                  <Printer size={16} />
                  打印 / 存 PDF
                </button>
                <a className="btn" download={fileName} href={fileLink}>
                  <Download size={16} />
                  保存 HTML
                </a>
                <button onClick={() => preview.current?.close()}>
                  <X size={16} />
                  回到对话
                </button>
              </>
            )}
          </div>
          {(editing || editHint) && (
            <div className="editGuide31" role="status">
              {editHint ||
                (editing
                  ? "点虚线文字即可改写。预算及计算结果请用「调整计价」。长文可能增加打印页数。"
                  : "")}
            </div>
          )}
          <iframe
            key={version}
            ref={reader}
            title="企业 AI 转型详细报告"
            srcDoc={documentHtml}
            onLoad={(event) => {
              const doc = event.currentTarget.contentDocument;
              if (openBudget.current && doc?.getElementById("p10")) {
                openBudget.current = false;
                readReport(10);
              }
              if (scrollBack.current !== null) {
                event.currentTarget.contentWindow?.scrollTo(
                  0,
                  scrollBack.current,
                );
                scrollBack.current = null;
              }
              doc?.querySelectorAll<HTMLAnchorElement>('a[href^="#p"]').forEach(
                (link) =>
                  (link.onclick = (e) => {
                    e.preventDefault();
                    doc.getElementById(link.hash.slice(1))?.scrollIntoView();
                  }),
              );
            }}
          />
        </dialog>
      )}
      {pricing && r && (
        <QuoteDialog
          values={state.values}
          details={state.details}
          close={() => setPricing(false)}
          apply={(values, details) => {
            const next = { ...state, values, details, topic: "cost" };
            const current = plan(next)!;
            const item = current.items[state.focus];
            const nextHtml = report(values, details, name, chat.changes);
            if (preview.current?.open && documentHtml !== nextHtml)
              scrollBack.current = reader.current?.contentWindow?.scrollY ?? 0;
            setChat({
              ...chat,
              turns: [
                ...turns,
                {
                  state: next,
                  input:
                    "调整计价 · " +
                    current.rates.city +
                    "参考 · " +
                    current.profile[7],
                  reply:
                    "报价测算已更新。" +
                    item.name +
                    " · " +
                    item.estimate +
                    "，" +
                    item.gap +
                    "。第 10–12 页可核对公式和增项。",
                  edit: -1,
                },
              ],
            });
            setEdit(-1);
            setPricing(false);
            setEditHint("计价已更新，详见第 10–12 页。");
          }}
        />
      )}
    </div>
  );
}
