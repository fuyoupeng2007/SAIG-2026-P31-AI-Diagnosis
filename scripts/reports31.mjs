import { chromium } from "playwright-core";
import { writeFileSync, mkdirSync } from "node:fs";
import path from "node:path";
import assert from "node:assert/strict";
import { examples, report } from "../apps/web/src/modules/m31/engine.ts";
const root = path.resolve(process.argv[2] || "deliverables/order-31");
const temp = path.resolve(".browser-cache/report31");
for (const d of ["samples", "pdf"])
  mkdirSync(path.join(root, d), { recursive: true });
mkdirSync(temp, { recursive: true });
process.env.TEMP = process.env.TMP = temp;
const browser = await chromium.launch({
  channel: "chrome",
  headless: true,
  args: ["--disable-background-networking", "--no-first-run"],
});
try {
  const p = await browser.newPage({
    viewport: { width: 794, height: 1123 },
    locale: "zh-CN",
  });
  const outbound = [];
  await p.route("**/*", (route) => {
    outbound.push(route.request().url());
    return route.abort();
  });
  for (const e of examples) {
    const begin = performance.now();
    const html = report(e.answers, {}, e.name);
    writeFileSync(path.join(root, "samples", e.name + ".html"), html);
    await p.setContent(html);
    await p.emulateMedia({ media: "print" });
    await p.setViewportSize({ width: 794, height: 1123 });
    await p.evaluate(() => document.fonts.ready);
    const dims = await p
      .locator(".sheet")
      .evaluateAll((sheets) =>
        sheets.map((s) => [
          Math.round(s.getBoundingClientRect().height),
          s.scrollWidth - s.clientWidth,
          parseFloat(getComputedStyle(s.querySelector("footer")).marginTop),
        ]),
      );
    assert.equal(dims.length, 15);
    assert.ok(
      dims.every(([h, w]) => h <= 1122 && w <= 1),
      e.name + " 页面溢出 " + JSON.stringify(dims),
    );
    const file = path.join(root, "pdf", e.name + ".pdf");
    await p.pdf({
      path: file,
      format: "A4",
      preferCSSPageSize: true,
      printBackground: true,
      tagged: true,
      outline: true,
    });
    const elapsed = Math.ceil(performance.now() - begin);
    await p.emulateMedia({ media: "screen" });
    await p.setViewportSize({ width: 360, height: 780 });
    assert.ok(
      await p.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    );
    console.log(
      e.name,
      elapsed + "ms",
      dims
        .map(([h, w, g]) =>
          w ? "X" + w : h > 1122 ? "OVER+" + (h - 1122) : Math.round(g),
        )
        .join(" "),
    );
    assert.ok(elapsed < 1200000);
  }
  assert.deepEqual(outbound, []);
} finally {
  await browser.close();
}
