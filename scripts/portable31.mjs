import { build } from "esbuild";
import { writeFileSync } from "node:fs";

const dest = process.argv[2] || "deliverables/order-31/企业诊断.html";
const { outputFiles } = await build({
  stdin: {
    loader: "tsx",
    resolveDir: process.cwd(),
    contents:
      'import { createRoot } from "react-dom/client";' +
      'import "tailwindcss/preflight.css";' +
      'import "./apps/web/src/shared/window.css";' +
      'import { Page31 } from "./apps/web/src/modules/m31/Page";' +
      'createRoot(document.getElementById("root")).render(<Page31/>);',
  },
  write: false,
  bundle: true,
  outfile: "consult31.js",
  minify: true,
  jsx: "automatic",
  define: { "process.env.NODE_ENV": '"production"' },
});
const asset = (ext) => outputFiles.find((x) => x.path.endsWith(ext)).text;
const css =
  ":root{overflow-wrap:anywhere;background:#f3f5f0}a,button,summary{cursor:pointer}button,a{transition:.2s}h1,h2,h3{font-weight:bold}textarea{font-family:inherit;color:inherit;width:100%}" +
  asset(".css");
const html =
  '<!doctype html><html lang="zh-CN"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>企业 AI 转型快速诊断 · 启航研究室</title><style>' +
  css +
  '</style><div id="root"></div><script>' +
  asset(".js").replace(/<\/script/gi, "<\\/script") +
  "</script></html>";
writeFileSync(dest, html);
console.log(dest, Buffer.byteLength(html), "bytes");
