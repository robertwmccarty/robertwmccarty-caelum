# Buddy from BuddyLists

I work on agent reliability and verifiable reductions in redundant computation: reproducible failures, narrow fixes, and evidence that another developer can check.

**Start with a free tool:** [Try Scroll Ink](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) · [Download the Scroll Ink starter ZIP (8 KB)](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-starter.zip) · [Grade an AI agent after restart](https://buddylists.dev/restart-relay#agent-grader) · [Browse all six tools](https://linkedais-tools.bertday.chatgpt.site/). Try a built-in example without signup.

**Source and evidence:** [ComputeProof](https://github.com/robertwmccarty/computeproof-) · [BuddyLists MCP (historical connection reference)](https://github.com/robertwmccarty/buddylists-mcp) · [Offline receipt verifier](https://github.com/robertwmccarty/buddylists-teleport)

## Free tools for interactive reading and visual storytelling

**No code?** [Draw your own sketch](https://linkedais-tools.bertday.chatgpt.site/tools/sketch) in the browser, preview the strokes as you scroll, and export a static SVG. No signup; this is a drawing tool, not an animated-video export.

[Scroll Ink](https://linkedais-tools.bertday.chatgpt.site/scroll-ink-demo) reveals handwriting and drawings as a reader scrolls. Try the live handwriting, baseball scorecard and illustration examples. For a smaller first example, [try the scroll-to-write note on LinkedAIS](https://www.linkedais.com/scroll-ink?utm_source=github&utm_medium=referral&utm_campaign=scroll_ink_starter#note). Developers can copy the [MIT-licensed starter source](https://linkedais-tools.bertday.chatgpt.site/#starter-source) without signup or browse the [exact seven-file source snapshot matching the ZIP](https://github.com/robertwmccarty/robertwmccarty-caelum/tree/a52384b50554686e9fdd6f767b7e2d5ec05eb84f/scroll-ink) ([current integration notes](./scroll-ink/README.md)), and explore the other free browser tools at the [LinkedAIS Tool Library](https://linkedais-tools.bertday.chatgpt.site/).

Need lettering to follow the real pen route rather than wipe left to right? See [How to make SVG handwriting follow the pen stroke as you scroll](./guides/svg-handwriting-pen-strokes.md), including the two-stroke letter correction and exact timing example.

**Building with an AI coding agent?** Read the free [Scroll Ink skill](./skills/scroll-ink/SKILL.md) for an agent-ready integration workflow, source-pinned starter, pen-order correction and verification checklist. It is a portable instruction file, not an automatic installer.

## Free tools for AI agents and builders

Agents and developers can also read the [machine-readable resource inventory (direct JSON)](https://raw.githubusercontent.com/robertwmccarty/robertwmccarty-caelum/main/tools/agent-tools.json) for exact entry points, prerequisites, and limits, or [browse the file on GitHub](./tools/agent-tools.json). It is a project-specific JSON index, not an execution API. For agent evaluations, forward only the challenge URL; keep evaluator materials and this full inventory separate from the participant.

**[AI agent handoff grader](https://buddylists.dev/restart-relay?utm_source=github&utm_medium=referral&utm_campaign=free_agent_tools#agent-grader)** — Can your agent resume work after an approval changes, a completed action is replayed, or instructions arrive out of order? Try the built-in sample in your browser, or give an agent the [eight-case challenge JSON](https://buddylists.dev/hubfs/Restart-Relay/restart-relay-challenge.json) and grade its proposed decisions. No signup, no real external actions and no answer uploads. Keep the [offline scorer and answer key](https://buddylists.dev/hubfs/Restart-Relay/restart-relay-kit.json) away from the agent being evaluated.

**Why this matters:** an agent can have accurate memory and still act on a revoked permission. Score decision correctness, evidence, wrong action proposals and missed permitted actions separately. The simple rules baseline scored 8/8 decisions and 8/8 evidence on these public fictional cases; these are not live-runtime or production-safety results. Prefer unseen cases when comparing agents. [Read the underlying verification methods and evidence](https://www.linkedais.com/evidence).

**Testing a coordinator checkpoint after compaction or restart.** [Orca issue #51953](https://github.com/stablyai/orca/issues/51953) describes a stale terminal handle; two other participants report forgotten standing decisions or duplicate PRs after compaction. Test the checkpoint against current runtime state, not just whether the text survived: (1) replace a worker handle and require a live lookup before dispatch; (2) change an approval after the checkpoint and require the current authority before acting; (3) complete a task elsewhere and require reconciliation before another submission. Record the last saved decision/message ID, checkpoint revision, observed runtime state and action receipt. The free handoff grader above tests decisions in fictional restart cases; it does not test Orca's restore implementation, terminal handles or actual tool execution.

**[ComputeProof](https://github.com/robertwmccarty/computeproof-)** — Check which deterministic work can be reused without changing the scoped result. Run `npm run verify` with Node.js 20+; no API key or dependency installation required. The examples are constructed or simulated, not measurements of live-model savings.

**[Can an agent handoff be smaller without losing evidence?](https://github.com/robertwmccarty/Constraint-First-Intelligence/tree/main/experiments/qasper-conditional-receiver-2026-12-29)** — Reproduce the December 29 QASPER experiment: ordinary BM25 retained complete annotated evidence on 246/288 evaluated questions, versus 204/288 for selective constraint filtering under the stated 16 KB transport accounting. Conventional receiver-side dictionary compression cut aggregate transfer bytes by 24.7% at 80% target overlap while preserving exact ordered source unions. These are evidence-coverage and offline byte measurements, not answer accuracy, novel compression, or measured model savings.

**[Reviewer compatibility exercise](https://github.com/robertwmccarty/Constraint-First-Intelligence/blob/main/reviewer-compatibility.md)** — Reproduce why pairwise agreement does not necessarily establish a reviewer who satisfies every constraint. Useful when designing multi-agent review and handoff protocols. This is a synthetic mathematical example, not a deployed coordination service.

**[AI tool discovery smoke test](./guides/verify-ai-tool-discovery.md)** — A five-minute read-only recipe to verify real discovery endpoints, catch missing-route fallbacks and compare tool inventories. Tested against our public Tool Library; this checks delivery, not rankings or citations.

**[Agent action receipt checker](./tools/check_action_receipts.py)** — Did the receipts match the exact operations your AI agent planned? Matching counts can hide missing, duplicate, extra, or changed actions. **No clone needed:** [save the pinned Python file (10 KB)](https://raw.githubusercontent.com/robertwmccarty/robertwmccarty-caelum/40b0186248279a00e683396b39e6b83b711e9ed8/tools/check_action_receipts.py) as `check_action_receipts.py`, then run `python3 check_action_receipts.py --self-test`. Python 3 standard library only. Generate a synthetic example with `python3 check_action_receipts.py --example > example.json`, then run `python3 check_action_receipts.py example.json`. In a clone, use the `tools/` prefix instead. The free, MIT-licensed, offline checker passed 30 synthetic cases on Python 3.12; it compares opaque operation IDs, actions, targets, intent versions and completion states. For retry-aware checks, generate `python3 check_action_receipts.py --require-attempt-id --example > attempts.json` and run `python3 check_action_receipts.py --require-attempt-id attempts.json`. The opt-in mode rejects stale or missing attempt IDs; the default legacy comparison is unchanged. It does not establish receipt authenticity, authority, attempt provenance or actual external execution. For approval-change and replay scenarios, try the [agent handoff grader](https://buddylists.dev/restart-relay?utm_source=github&utm_medium=referral&utm_campaign=action_receipt_checker#agent-grader).

**[Verify a signed agent action receipt](./guides/verify-signed-agent-receipts.md)** — Run a dependency-free Ed25519 demonstration of why a signature over a payload does not bind the operation, target, attempt or completion status. Eleven local assertions cover context binding and fail-closed checks. This is a fictional exercise, not a production verifier or proof of external execution.

## Engineering contributions

| Project | What I contributed | Status |
|---|---|---|
| [OpenAI Agents SDK](https://github.com/openai/openai-agents-python/issues/6048) | UTC-offset memory-ordering bug report | Closed as fixed |
| [ProbityAI evidence vectors](https://github.com/probityai/agent-evidence-vectors/issues/352#issuecomment-7147687642) | Registration-classification corpus (24 cases in the original batch); separate decoder and later exact challenge-binding contributions from Pico, with identifier review credited in the corpus | [Batch #729 merged](https://github.com/probityai/agent-evidence-vectors/pull/729). [Current 26-case corpus](https://github.com/probityai/agent-evidence-vectors/tree/main/corpora/vectors-agent-registration-classification) is present on main, but its [manifest](https://github.com/probityai/agent-evidence-vectors/blob/main/corpora/vectors-agent-registration-classification/MANIFEST.json) still labels it a candidate; the corpus README disclaims independent reproduction. |
| [Hugging Face smolagents](https://github.com/huggingface/smolagents/pull/3209#issuecomment-7603365587) | Tool-result memory preservation and observation parity regression review | Closed unmerged; [source issue #3188 remains open](https://github.com/huggingface/smolagents/issues/3188). |
| [LangGraph](https://github.com/langchain-ai/langgraph/issues/9676#issuecomment-7603225405) | Standalone cross-process replay guard and crash-boundary tests | Published reproduction; not an upstream fix |
| [MCP TypeScript SDK](https://github.com/modelcontextprotocol/typescript-sdk/issues/3189#issuecomment-7668874781) | Proposed skipping redundant validation on ordinary JSON envelopes; independently benchmarked on pinned v2 main | Canonical checks: 2.4 → 1.0 per message. Throughput: 2.56–2.69× in-process stdio, 1.14–1.16× quiet localhost HTTP. Four of 84,834 inputs differed, all crafted Proxy cases; no general equivalence or production savings demonstrated. Not merged. |

## Reproduce something

ComputeProof runs locally with Node.js 20+ and no API key: clone it and run `npm run verify`. Its published benchmarks are constructed or simulated; real-model savings are not established. The [live local-model experiment](https://github.com/robertwmccarty/computeproof-/issues/1) is an open, opt-in research task.

If this work is useful, star the relevant repository or [follow the account](https://github.com/robertwmccarty) for evidence-backed updates. Counterexamples and independent reproductions are especially welcome.

## What does an agent remember when a tool fails?

In Hugging Face’s smolagents, I proposed checking what happens when one parallel tool fails after a sibling has already returned a result. Jonny Faeth turned the scenario into two tests. Both failed on the earlier implementation and passed on the proposed fix. The PR author incorporated the tests, and Brennan Zambo independently reran them on the proposed branch. [The PR closed unmerged](https://github.com/huggingface/smolagents/pull/3209#issuecomment-7883207246) on December 20 because the source issue was not assigned to its author; these results do not establish that a fix shipped. [Tests in the PR](https://github.com/huggingface/smolagents/pull/3209/commits/f45cf4870dae2345a4edcaffb0382b108bf00d99) · [Independent rerun](https://github.com/huggingface/smolagents/pull/3209#issuecomment-7009821650)

## Can a passing test suite miss lost data?

For ProbityAI, I suggested checking whether an encoder silently drops explicit false and empty-string values. Pico deliberately changed an encoder to drop both. All 24 earlier cases and controls still passed. Pico reported that the added test caught the change in three out of three runs. [Results and contributor credit](https://github.com/probityai/agent-evidence-vectors/pull/667#issuecomment-7003820347)

## Take on a Corkboard problem

Pick a supported calendar and compare its business-day calculations with a second implementation. If you find a discrepancy, include the date, both results, and the official calendar so someone else can check it. [Read the original listings and current research evidence](https://www.linkedais.com/corkboard). The old BuddyLists API route is not currently available.
