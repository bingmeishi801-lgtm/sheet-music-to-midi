# Site memory

<!-- site-memory/1 -->

What this site's agents (the engineer, its repairs, the designer and the maker) decided and learned, so a mistake fixed once stays fixed.
Every build, repair and design run reads it first. It is your file: edit, add or delete any line, and add sections of your own.
One line per entry: `- date · what — why: reason (from where)`.
An owner decision that relays your words reads `- date · intent — owner's words: "…" — examples, not rules: … — why: …`: your words kept verbatim, the intent in one sentence, and what you named only as an example.

## Owner decisions
- 2026-12-03 · Keep the approved piano-lacquer redesign and build every later repair inside it: near-blacks #121211 and #1f1e1c, off-white text #f1eee8, yellow #f2c230 only on the converter's next-step button, no blue; DM Serif Display / DM Sans / DM Mono; the three-mode converter desk (ConverterDesk) and the How it works picture chapters (HomePage, ReadingSpecimen). A repair changes behaviour or copy in place; it never restores the old blue look or the old HomePage/ScoreTool layout. — owner's words: "可以提交", "合并后重新提交" — examples, not rules: none — why: a QA repair restarted from an older version and dropped the redesign once already (from owner, via source-patch)

## Never do
- 2026-12-02 · 不要用带「3 Pages Free」的旧分享图补本站素材链，也不要把图库候选或陈列示意当作可下载谱例。 — why: 免费权益是完整单页；该图会误导访客，候选尚未核实授权，也不能证明识谱结果。 (from run_da8d247b-e95-design)

## Product decisions
- 2026-12-03 · Maker chose build: On / put exactly one data-tool-action=primary on each actual conversion button inside its live data-tool scope. Preserve PDF metadata/readiness so a cold page-p — why: Both paid workspaces now mount and review real files in Chromium. The frozen replay gets past the Page 2 selector but cannot find the actual primary action; the visible manual button works. The credited example is genuinely missing. The fro (from run_b38498fe-843-infra-qa)
- 2026-12-03 · Maker chose build: On / render functional ordered-pages and score-batch workspaces with the frozen hooks and accessible entry below the primary free uploader on mobile. Reuse real — why: The PRD and parity already require all three workflows, free anonymous export and annual-charge-first pricing. QA found ScoreWorkspaces.tsx present but not rendered by HomePage, and a cold PDF sample loses the first select during Loading se (from run_7e9ba14b-326-infra-qa)
- 2026-12-03 · Maker chose build: On / mount functional, accessible ordered-pages and score-batch workspaces with the frozen hooks and a compact entry that preserves the free uploader first on m — why: The approved product and parity already require all three workflows; QA and both browser runs found the paid workspaces absent, not merely disconnected. Page 2 works manually after a wait, so separate PDF metadata and page selection from ra (from run_93d1f3a1-09e-infra-qa)
- 2026-12-02 · 公开首页在真实钢琴谱识别、分手试听和独立软件导入过关前保留冻结的未开放说明；不以状态绘制或回归谱的下载代替上线验收。 — why: 真实浏览器识谱仍有缺口，绘制只证明首屏可见性和状态编排。 (from run_da8d247b-e95-design)

## Open issues
- 2026-12-03 · QA keeps finding [tool.single-page.example]: qa-agent:/: [launch tool] [done D18] The converter does not offer a runnable, credited printed-piano sample. — evidence: Home offers only Choose file; no element marked data-s — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_b38498fe-843-infra-qa)
- 2026-12-03 · QA keeps finding [page.home.job]: qa-agent:/: [launch tool] [done D20] The home workspace supports an image result, but the frozen PDF review flow cannot reach or verify Page 2 with its prescribed sample steps. — evidenc — why: it blocked 3 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_b38498fe-843-infra-qa)
- 2026-12-03 · QA keeps finding [page.pricing.job]: qa-agent:/pricing/: [launch payment] [done D17] Yearly pricing gives the monthly equivalent the large price treatment, not the amount charged first. Practice leads with $6.66 and Repe — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_b38498fe-843-infra-qa)
- 2026-12-03 · QA keeps finding: tool-spec-unmounted:ordered-pages:the plan declares this tool but no route renders a [data-capability="ordered-pages"] surface; author it on its route — never drop a declared tool — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 3×] (from run_7e9ba14b-326-infra-qa)
- 2026-12-03 · QA keeps finding: route-1:jtbd-e2e-failed:recognize-piano-page:single-page:sample:review-page-two:acceptance_failed:single-page:review-page-two: select "[data-page-picker]": nothing on the page matches it — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_7e9ba14b-326-infra-qa)
- 2026-12-03 · QA keeps finding [tool.ordered-pages.surface]: qa-agent:/: [launch tool] [done D02] The preview only offers single-page conversion; there is no ordered-pages workspace to select and combine multiple pages of one score. — — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_7e9ba14b-326-infra-qa)
- 2026-12-03 · QA keeps finding [tool.score-batch.surface]: qa-agent:/: [launch tool] [done D03] The preview has no batch workspace to add multiple scores, review them separately or download the batch ZIP. — evidence: Both platform bro — why: it blocked 2 QA rounds; fix its cause, and check an earlier fix did not bring it back [seen 2×] (from run_7e9ba14b-326-infra-qa)

## Lessons
- 2026-12-03 · The Terms name the same billing support form as the pricing FAQ when telling readers how to stop renewal. — why: QA sent it back on /terms/ (from copy agent)
- 2026-12-03 · 首页工作区是否交付，以新浏览器从实际预览页完成上传、选页和复核为准；代码库里有组件文件不算。 — why: 两轮质检仍找不到多页和批量工作区；第二轮已发现组件存在，但首页没有挂载。 (from run_7e9ba14b-326-infra-qa)
- 2026-12-03 · 识谱验收用有授权、音符与拍号可核对的真实双手钢琴谱；非乐谱只测明确报错与恢复。 — why: 睡莲照片和通用报告不能验证识谱；有双轨 MIDI 文件也不能证明音高、时值或拍号正确。 (from run_93d1f3a1-09e-infra-qa)
