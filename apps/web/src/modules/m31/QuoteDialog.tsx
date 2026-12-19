import { useEffect, useRef, useState } from "react";
import { X, Check } from "lucide-react";
import { diagnose, type Details } from "./engine";
import {
  cities,
  rateCard,
  costFields,
  range,
  money,
  reference,
  pending,
  type Rates,
} from "./pricing";

type Props = {
  values: number[];
  details: Details;
  close: () => void;
  apply: (values: number[], d: Details) => void;
};
export function QuoteDialog({ values, details, close, apply }: Props) {
  const dialog = useRef<HTMLDialogElement>(null);
  const initial = details.rates ?? {};
  const [city, setCity] = useState(initial.city ?? "武汉");
  const [note, setNote] = useState(initial.note ?? "");
  const [fields, setFields] = useState(() =>
    costFields.map((k) => initial[k]?.toString() ?? ""),
  );
  const [budget, setBudget] = useState(details.budget?.toString() ?? "");
  useEffect(() => {
    dialog.current?.showModal();
  }, []);
  const ref = rateCard({ city });
  const rates: Rates = { city };
  if (note.trim()) rates.note = note.trim();
  let error = "";
  fields.forEach((v, i) => {
    if (!v.trim()) return;
    if (
      !/^\d+$/.test(v) ||
      Number(v) < (i < 3 ? 1 : 0) ||
      Number(v) > (i < 3 ? 99999 : 99999999)
    ) {
      error = "日价须为 1 至 99999 的整数，其他费用可填 0 至 99999999 元。";
      return;
    }
    rates[costFields[i]] = Number(v);
  });
  const next = values.slice(),
    d: Details = { ...details, rates };
  if (budget.trim()) {
    if (!/^\d{1,9}$/.test(budget)) error = "预算上限请填不超过九位的非负整数。";
    else {
      const cap = Number(budget);
      d.budget = cap;
      next[7] = cap <= 10000 ? 0 : cap <= 30000 ? 1 : 2;
    }
  } else if (details.budget !== undefined) {
    delete d.budget;
    next[7] = 3;
  }
  const r = diagnose(next, d);
  const editField = (i: number) => (
    <label key={costFields[i]}>
      {
        [
          "资料准备",
          "AI 开发",
          "测试复核",
          "一次性增项",
          "每月资源费",
          "每月维护费",
        ][i]
      }
      <input
        inputMode="numeric"
        placeholder={i < 3 ? String(ref.standard[i]) : "待核"}
        value={fields[i]}
        onChange={(e) =>
          setFields(fields.map((v, k) => (k === i ? e.target.value : v)))
        }
      />
    </label>
  );
  return (
    <dialog
      className="quote31"
      ref={dialog}
      aria-label="调整计价"
      onCancel={close}
    >
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (!error) apply(next, d);
        }}
      >
        <div className="line31">
          <h2>调整计价</h2>
          <button type="button" aria-label="关闭计价" onClick={close}>
            <X size={17} />
          </button>
        </div>
        <p>
          按一家供应商、同一套运行环境分别试算三项方案。修改后下方金额会立即更新。
        </p>
        <div className="inputs31 two31">
          <label>
            参考城市
            <select value={city} onChange={(e) => setCity(e.target.value)}>
              {Object.keys(cities).map((c) => (
                <option key={c}>{c}</option>
              ))}
            </select>
          </label>
          <label>
            试点预算上限（元）
            <input
              inputMode="numeric"
              value={budget}
              placeholder={
                details.budget !== undefined ? "待评估" : r.profile[7]
              }
              onChange={(e) => setBudget(e.target.value)}
            />
          </label>
        </div>
        <h3>
          实施日价 <small>元 / 人日</small>
        </h3>
        <div className="inputs31">{[0, 1, 2].map(editField)}</div>
        <p>
          {city}参考费率为 {money(ref.month)} /
          人月。留空使用灰色参考值，手填日价优先。
          <a href={reference + "#page=13"} target="_blank" rel="noreferrer">
            查看基准表 ↗
          </a>
        </p>
        <h3>
          其他支出 <small>元 · 每个独立试点</small>
        </h3>
        <div className="inputs31">{[3, 4, 5].map(editField)}</div>
        <p>
          设备、许可等填一次性增项。资源费含模型、算力或平台。留空表示未询价，确认无新增支出再填
          0。若每月需半天维护，按{city}运维基准试算约 {ref.halfDay}{" "}
          元，仅供询价对照。
        </p>
        <label>
          报价来源或测算说明（选填）
          <input
            maxLength={60}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="例如，供应商 A 试点报价单，版本日期，是否含税"
          />
        </label>
        <div className="quotePreview31" aria-live="polite">
          {error ? (
            <b role="alert">{error}</b>
          ) : (
            <>
              <div>
                <b>独立启动</b>
                <b>启动小计</b>
                <b>对照预算</b>
              </div>
              {r.items.map((t) => (
                <div key={t.id}>
                  <span>{t.name.replace("智能体", "")}</span>
                  <b>{range(t.low, t.high)}</b>
                  <span>{t.gap}</span>
                </div>
              ))}
              <p>
                首选项首年已知小计{" "}
                {range(r.items[0].annualLow, r.items[0].annualHigh)}。
                {pending(r.rates)}
              </p>
            </>
          )}
        </div>
        <div className="line31">
          <button
            type="button"
            onClick={() => {
              setFields(costFields.map(() => ""));
              setNote("");
            }}
          >
            清空手填费用
          </button>
          <button type="submit" className="go" disabled={!!error}>
            <Check size={16} />
            应用到报告
          </button>
        </div>
      </form>
    </dialog>
  );
}
