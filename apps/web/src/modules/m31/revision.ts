import type { Details } from "./engine.ts";
import { rateCard, costFields, type Rates } from "./pricing.ts";
import { examples } from "./casebook.ts";

export type Revisions = Record<string, string>;
export function plain(t: string) {
  return t
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
function keyFor(page: number, index: number, original: string) {
  let h = 2166136261;
  for (let i = 0; i < original.length; i++)
    h = Math.imul(h ^ original.charCodeAt(i), 16777619);
  return page + "-" + index + "-" + (h >>> 0).toString(36);
}
export function prepareCopy(
  html: string,
  values: number[],
  details: Details,
  name: string,
  changes: Revisions,
) {
  const saved: Revisions = {};
  const doc = html.replace(
    /<section class="sheet" id="p(\d+)">[\s\S]*?<\/section>/g,
    (sheet, p) => {
      const page = Number(p);
      if (page >= 10 && page <= 12) return sheet;
      let i = 0;
      // Only regenerate the plain text of authored blocks. Links, calculation fields and interview facts stay bound to the source.
      return sheet.replace(
        /<(p|h1|td|em)>([^<>]+)<\/\1>/g,
        (full, tag, source, offset) => {
          const head = sheet.slice(0, offset);
          if (
            tag === "td" &&
            (page === 1 ||
              (page === 3 && head.endsWith("<tr>")) ||
              /人日|第 \d+.*天/.test(source))
          )
            return full;
          if (
            /¥|金额为试点|人力估算|人力费用|按单人串行|预算口径|预算尚未|上限未|核预算|费用.*承诺/.test(
              source,
            )
          )
            return full;
          const key = keyFor(page, i++, source);
          const edited =
            Object.hasOwn(changes, key) &&
            typeof changes[key] === "string" &&
            changes[key] !== source;
          if (edited) saved[key] = changes[key];
          return (
            "<" +
            tag +
            '><span data-copy="' +
            key +
            '"' +
            (edited ? ' data-revised="1"' : "") +
            ">" +
            (edited ? plain(changes[key]) : source) +
            "</span></" +
            tag +
            ">"
          );
        },
      );
    },
  );
  const meta = encodeURIComponent(
    JSON.stringify({
      version: 1,
      values,
      details: {
        people: details.people,
        budget: details.budget,
        rates: details.rates
          ? Object.fromEntries(
              Object.entries(details.rates).sort(([a], [b]) =>
                a.localeCompare(b),
              ),
            )
          : undefined,
      },
      name,
      changes: saved,
    }),
  );
  return doc.replace(
    "</head>",
    '<meta name="diagnosis31" content="' + meta + '"></head>',
  );
}
export function readSaved(html: string) {
  const raw = html.match(/<meta name="diagnosis31" content="([^"]+)">/)?.[1];
  if (!raw || raw.length > 2000000) throw Error("请选择本版生成的 HTML 报告");
  const j = JSON.parse(decodeURIComponent(raw));
  const ok = (n: unknown) =>
    typeof n === "number" &&
    Number.isSafeInteger(n) &&
    n >= 0 &&
    n <= 999999999;
  if (
    j.version !== 1 ||
    !Array.isArray(j.values) ||
    j.values.length !== 8 ||
    !j.values.every(ok) ||
    typeof j.name !== "string" ||
    (j.name && !examples.some((e) => e.name === j.name))
  )
    throw Error("报告信息有误");
  const details: Details = {};
  for (const k of ["budget", "people"] as const) {
    if (j.details?.[k] !== undefined) {
      if (!ok(j.details[k])) throw Error("访谈数据有误");
      details[k] = j.details[k];
    }
  }
  const rate = j.details?.rates;
  if (rate) {
    if (
      typeof rate.city !== "string" ||
      (rate.note !== undefined &&
        (typeof rate.note !== "string" || rate.note.length > 60))
    )
      throw Error("计价设置有误");
    const r: Rates = { city: rate.city };
    for (const k of costFields) if (rate[k] !== undefined) r[k] = rate[k];
    if (rate.note) r.note = rate.note;
    rateCard(r);
    details.rates = r;
  }
  const changes: Revisions = {};
  for (const [k, t] of Object.entries(j.changes ?? {})) {
    if (
      !/^\d{1,2}-\d{1,3}-[a-z0-9]{1,8}$/.test(k) ||
      typeof t !== "string" ||
      t.length > 1600
    )
      throw Error("修改内容有误");
    changes[k] = t;
  }
  return {
    values: j.values as number[],
    details,
    name: j.name as string,
    changes,
  };
}
