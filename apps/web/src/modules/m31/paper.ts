export const paper = `
:root{color:#173731;background:#e8eee9;font:16px/1.72 "Microsoft YaHei","PingFang SC",sans-serif;--ink:#103b37;--jade:#076956;--line:#cfdfd8;--lime:#d8ef87;--gray:#526960}
*{box-sizing:border-box;min-width:0}
body,h1,h2,h3,h4,p{margin:0}
body{overflow-wrap:anywhere}
nav{display:flex;flex-wrap:wrap;gap:5px;background:#113c37;justify-content:center;align-items:center;position:sticky;top:0;z-index:2;padding:9px}
em{font-style:normal}
[data-copy]{white-space:pre-wrap}
nav a{color:#fff;font-size:13px;padding:4px 5px;text-decoration:none;border-radius:4px}
nav a:hover,nav a:focus{color:var(--lime);background:#20534a}
.sheet{background:white;max-width:875px;margin:26px auto;scroll-margin-top:64px;padding:42px 53px 32px;box-shadow:0 8px 42px #1d483612;display:flex;flex-direction:column;min-height:1090px;gap:16px}
.top,.foot,.cap,.stats,.flow,.cols{display:flex;align-items:center;justify-content:space-between;gap:14px}
.top,.foot{font-size:12px;line-height:1.6;color:var(--gray);letter-spacing:.05em}
.top{padding-bottom:12px;border-bottom:1px solid var(--line)}
.top b{color:var(--jade)}
.foot{border-top:1px solid var(--line);padding-top:12px;margin-top:auto}
.foot strong{font:600 13px Consolas,monospace;color:var(--jade)}
h1,h2,h3,h4{line-height:1.4;color:var(--ink);font-weight:700}
h1{font-size:34px}h2{font-size:28px;margin-top:4px}h3{font-size:18px}h4{font-size:16px}
.over,.num{font:700 13px/1.45 Consolas,"Microsoft YaHei",sans-serif;letter-spacing:.08em;color:var(--jade)}
.intro{color:var(--gray);margin-top:7px}
.hero{background:#103b37;color:#f1f8f3;padding:24px 27px;border-radius:14px}
.hero h1{color:white;margin:9px 0}
.hero .over,.hero strong{color:var(--lime)}
.stats,.cols,.flow{align-items:stretch}
.stats>div,.cols>div,.flow>div{flex:1}
.stats{border-top:1px solid #ffffff42;padding-top:15px;margin-top:16px}
.stats small{display:block;color:#c9e2d8;font-size:12px}
.stats strong{display:block;font-size:18px;line-height:1.5}
.panel,.call,.soft,.warm,.scenario{border:1px solid var(--line);border-radius:10px;padding:16px 19px}
.panel h3,.panel h4,.call h3,.soft h3,.warm h3,.scenario h3{margin-bottom:6px}
.call{border:none;border-left:4px solid #237d63;background:#edf6ef}
.soft{border:none;background:#f3f6f3}
.warm{border:none;background:#faf3e3;color:#6d4614}
.warm h3{color:#704713}
.scenario{background:var(--ink);color:white;border:none}
.scenario h3,.scenario b{color:var(--lime)}
.scenario p{margin-top:6px}
table{border-collapse:collapse;font-size:.94em;width:100%;line-height:1.6}
td,th{border-bottom:1px solid var(--line);text-align:left;vertical-align:top;padding:10px 12px}
th{color:#fff;background:#23594e;font-size:.93em}
td:first-child{color:#154e42;font-weight:700}
tbody tr:nth-child(even){background:#f6f9f7}
.info td:nth-child(odd){width:15%;background:#edf4f0;color:var(--jade);font-weight:600}
.info td:nth-child(even){width:35%}
.byline,small{font-size:.84em;color:var(--gray)}
a{color:#006451;text-underline-offset:3px}
.source{font-size:13px;font-weight:500}
.cap{margin-bottom:7px;flex-wrap:wrap}
.cap h3{margin:0}
.row{display:grid;grid-template-columns:105px 1fr;gap:12px;border-top:1px solid var(--line);padding:9px 0}
.row:last-child{padding-bottom:0}
.row>b,.green{color:var(--jade)}
.panel>p+.row{margin-top:10px}
.pill{padding:4px 10px;border-radius:5px;background:var(--lime);color:var(--ink);font-size:13px;font-weight:700}
.flow>div{border-top:3px solid #468e76;background:#f3f7f4;padding:12px}
.flow b{display:block;color:var(--jade);margin-bottom:4px}
.band{display:flex;gap:3px;margin:10px 0}
.band span{display:block;text-align:center;padding:10px 2px;background:#286c59;color:white;font-weight:700;font-size:14px}
.band span:nth-child(2){background:#153f3b}
.band span:nth-child(3){background:#daec99;color:#223e36}
@media screen{
body.revising [data-copy]{outline:1px dashed #68a399;outline-offset:2px;background-color:#16968110;border-radius:2px;cursor:text}
body.revising [data-copy]:focus{outline:2px solid #dc8b21;background:#fff7de;color:#123b30}
body.revising [data-copy]:empty:before{content:'点击填写';color:#899b92}
body.revising [data-revised]{background-color:#d29f3629}
}
a:focus-visible{outline:3px solid #dd9b35}
@media screen and (min-width:741px) and (max-width:1000px){.sheet{scroll-margin-top:93px}}
@media screen and (max-width:740px){
:root{font-size:15px}nav{position:static;justify-content:flex-start}.sheet{padding:22px 16px;min-height:0;gap:14px;margin:12px auto}.top,.foot{font-size:11px}.sheet{scroll-margin-top:0}
.cols,.flow,.stats{flex-direction:column;gap:9px}.stats>div{display:flex;justify-content:space-between;align-items:center}
h1{font-size:24px}h2{font-size:22px}h3{font-size:17px}.stats strong{font-size:16px}
.hero,.panel,.soft,.warm,.call,.scenario{padding:14px}.row{grid-template-columns:68px 1fr;gap:9px}
td,th{font-size:13px;padding:7px 5px}table{table-layout:fixed}.info td:nth-child(odd){width:16%}.info td:nth-child(even){width:34%}
.band span{font-size:12px}
}
@page{size:A4;margin:0}
@media print{
:root{background:white;font-size:10.6pt;line-height:1.61}
*{-webkit-print-color-adjust:exact;print-color-adjust:exact}
nav{display:none}
#p10,#p11,#p12{gap:3.5mm}
#p12{gap:2.9mm}
#p10 td,#p10 th,#p11 td,#p11 th,#p12 td,#p12 th{padding:7px 8px;line-height:1.47}
#p10 .row,#p11 .row{padding:7px 0}
#p10 .call,#p10 .warm,#p11 .soft,#p11 .call,#p12 .warm,#p12 .soft,#p12 .call{padding:12px 16px}
.stats strong{font-size:12pt}
.sheet{box-shadow:none;margin:0;max-width:none;width:210mm;min-height:296mm;gap:3.7mm;padding:12mm 14mm 10mm;break-after:page}
#p2 .panel{padding:12px 16px}#p2 .row{padding:6px 0 3px}#p2 .cap{margin-bottom:4px}
#p2 {gap:3.2mm}#p2 .byline{font-size:8.5pt}#p1 .hero h1{font-size:22pt}
#p4,#p6,#p8{gap:3.1mm}
#p4 .row,#p6 .row,#p8 .row{padding:7px 0}
#p5,#p7,#p9{gap:3mm}
#p5 td,#p7 td,#p9 td{padding:6px 9px;line-height:1.53}
#p5 .soft,#p7 .soft,#p9 .soft{padding:11px 16px}
#p5 .row,#p7 .row,#p9 .row{padding:6px 0}
.sheet:last-child{break-after:auto}
.panel,.call,.soft,.warm,.scenario,.hero{break-inside:avoid}
.top,.foot{font-size:9pt}h1{font-size:24pt}h2{font-size:20pt}
td,th{padding:7px 10px}
}
`;
