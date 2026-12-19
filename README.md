# 第 31 题 · 企业 AI 转型快速诊断

双击 index.html 可以在本地完成八项访谈、查看三项建议、调整报价和导出报告。访谈内容由浏览器处理。deliverables/order-31 包含十二套 HTML 和 PDF 示例。

使用 Node.js 24 运行 npm install、npm run build、npm test。运行 npm start 后打开 http://127.0.0.1:18331/ 。独立的本机 SQLite 接口为 /api/db/ai-diagnoses，内置演示数据。离线页面不会自动同步访谈到该接口。共享数据层依赖的类型和样例位于 apps/api/src/modules/m30。

报价为可调整的演示估算，实际成本需向供应商核实。
