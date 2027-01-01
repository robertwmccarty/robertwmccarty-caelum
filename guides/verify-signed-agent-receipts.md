# How to verify an AI agent's signed action receipt

A valid digital signature verifies the **exact bytes signed** under a particular key. It does not automatically authenticate fields outside those bytes, establish current authorization, or prove that a requested operation actually happened.

For a restart or retry, keep the expected operation, target and current attempt in a trusted context. Before accepting a completion receipt, verify all of the following:

- The signature covers the whole required, versioned receipt envelope, not just its payload.
- The signer key was independently established; never trust a key supplied by the same untrusted receipt.
- The signed operation, target, attempt and completion status agree with the expected operation.
- Missing fields, missing signatures, unexpected keys or verification errors fail closed.
- Separately read the external target state when proof of execution is required.

## Run a small offline demonstration

Save the following as `check.cjs` and run `node check.cjs` with Node.js 20 or later. No account, package install, API calls or existing key material are needed. The temporary demo keys are generated in memory by the local cryptographic library, not written or printed. Built-in [Node.js crypto signing and verification](https://nodejs.org/api/crypto.html#cryptosignalgorithm-data-key-callback) supports Ed25519 with a null algorithm parameter.

```js
const assert = require('node:assert/strict');
const { generateKeyPairSync, sign, verify } = require('node:crypto');
const { publicKey, privateKey } = generateKeyPairSync('ed25519');
const otherKey = generateKeyPairSync('ed25519').publicKey;
const fields = ['version', 'operation', 'attempt', 'target', 'status', 'payload'];
const receipt = { version: 'example.v1', operation: 'read',
  attempt: 'A2', target: 'demo:report', status: 'completed', payload: '42' };
const expected = { operation: 'read', attempt: 'A2', target: 'demo:report' };
const payloadOnly = r => Buffer.from(r.payload, 'utf8');
function envelope(r) {
  if (!r || Object.keys(r).length !== fields.length ||
      fields.some(k => !Object.hasOwn(r, k) || typeof r[k] !== 'string'))
    throw new Error('invalid envelope');
  return Buffer.from(JSON.stringify(fields.map(k => [k, r[k]])), 'utf8');
}
const weakSignature = sign(null, payloadOnly(receipt), privateKey);
const boundSignature = sign(null, envelope(receipt), privateKey);
function check(r, signature, trustedKey, context) {
  try {
    const bytes = envelope(r);
    return r.version === 'example.v1' && r.status === 'completed' &&
      r.operation === context.operation && r.attempt === context.attempt &&
      r.target === context.target &&
      Buffer.isBuffer(signature) && signature.length === 64 &&
      verify(null, bytes, trustedKey, signature);
  } catch { return false; }
}
const swapped = { ...receipt, target: 'demo:other' };
assert(verify(null, payloadOnly(swapped), publicKey, weakSignature));
assert(check(receipt, boundSignature, publicKey, expected));
assert(!check(swapped, boundSignature, publicKey, expected));
assert(!check({ ...receipt, status: 'failed' }, boundSignature, publicKey, expected));
assert(!check({ ...receipt, payload: '43' }, boundSignature, publicKey, expected));
assert(!check(receipt, boundSignature, otherKey, expected));
assert(!check(receipt, null, publicKey, expected));
assert(!check(receipt, boundSignature, null, expected));
const missing = { ...receipt }; delete missing.target;
assert(!check(missing, boundSignature, publicKey, expected));
const stale = { ...receipt, attempt: 'A1' };
const staleSignature = sign(null, envelope(stale), privateKey);
assert(verify(null, envelope(stale), publicKey, staleSignature));
assert(!check(stale, staleSignature, publicKey, expected));
console.log('11 assertions passed: payload-only weakness, bound receipt, and fail-closed controls.');
```

## Observed results

On Node.js 24.24.0, December 27, 2026, two fresh runs both passed 11 assertions.

The payload-only signature stayed valid for the same payload after the target changed; the full-envelope check rejected the changed target, status, payload, wrong key, absent signature, invalid key and missing field. A genuinely signed older attempt also verified cryptographically, yet the completion check rejected it against the independently expected current attempt.

This is a small fictional in-memory exercise, not a general wire protocol, signature library, persistent replay store or live security audit. The fixed field list is deliberately limited to strings, avoids variable serialization order, and does not handle untrusted JSON parsing, key registration or rotation, time, revocation, signer authorization, or concurrent execution. The example does not show who owns a key or prove external execution. Production systems need an explicit versioned canonical representation and independent trust and authorization checks; do not deploy this demo as a security boundary.

## How do you tell an executed action from an actual change?

Read authorization, execution, receipt validity and effect as **separate facts**. A successfully executed idempotent request can create a valid receipt without making a new change. Conversely, a target may already have the requested value even if this attempt never executed.

A public worked example is the [AIGov Core authorization quickstart, PR #721](https://github.com/AIGovDev/aigov-core/pull/721/files), documenting four scripted cases against [its fixed research snapshot](https://github.com/AIGovDev/aigov-integrations/releases/tag/core-repro-b5c898ec). The authors report these outcomes (December 27, 2026; their test, not a LinkedAIS reproduction):

| Scenario | Authorization | Executed | Receipt recorded | New effects | Final ticket state |
| --- | --- | --- | --- | ---: | --- |
| Review rejects request | DENY | No | No | 0 | Pending |
| Request resolves pending ticket | ALLOW | Yes | Yes | 1 | Resolved |
| Request repeats resolution | ALLOW | Yes | Yes | 0 | Resolved |
| Authorization service unavailable | INDETERMINATE | No | No | 0 | Resolved |

Three cases finish with the same target state. The source creates one fictional ticket, runs the cases serially, and uses a separate read-only SQLite connection to compare the state and count of committed effect rows before and after each call. The performer records an execution ID only when a row changes. This demonstrates the *test design*: a success label or a final-state screenshot cannot distinguish the three cases. We inspected the source and reported results; we did not run the binary, independently reproduce the results or assess production security.

For your own agent integration, capture the expected target and operation ID, read the initial state, and compare the committed change evidence to the receipt for that attempt. In a concurrent system, a global count increase is insufficient: require effect rows attributable to the expected operation, target and execution ID. Record an unavailable observer as unknown, not zero. If the desired state was already true and the operation is intentionally idempotent, report successful no-op separately from a new effect. A signed receipt alone should not increment the count of changed records.

### A separately reported reproduction and stronger negative control

On December 28, a [separate reviewer reported](https://github.com/probityai/agent-evidence-vectors/issues/352#issuecomment-8133840194) reproducing all four scenarios and 22 checks, then testing the unreachable authorization endpoint against a **fresh pending ticket**. The reachable case recorded one performer call and one receipt and resolved the ticket; the unreachable case returned INDETERMINATE with zero calls, zero receipts and the ticket still pending. This removes the already-resolved starting-state ambiguity in the original sequence.

The reviewer also reported that returning only `{ "acknowledged": true }` produced the same result digest for a real transition and an idempotent no-op, despite distinct authorization IDs. A separate read-only SQLite observer distinguished the effects; the original richer result including `changed` produced different digests. Two eight-case runs agreed, according to the report. See the [pinned study, captured inputs and replay material](https://github.com/pipavlo82/erc8373-independent-review/tree/bf9766e0fd6b6d6cf60d12f936f0eec8056c3bbf/aigov-core-721-20261227). These are reported external results, not a LinkedAIS reproduction, proof of maintainer acceptance, or deployment evidence.

## When is it safe to retry after a failed agent send?

A missing completion receipt is not proof that a request was never sent. Equally, a confirmed local failure before dispatch should not permanently block a retry. Distinguish these three cases using the actual dispatch boundary and authoritative evidence.

| Evidence for the original request | Next move | Acceptance check in a local failure-injection test |
| --- | --- | --- |
| Proven failure before the provider could receive it | Retry the unchanged logical request with the same stable ID, if current permission still allows it | First attempt reaches provider zero times; retry reaches it once |
| Dispatch may have occurred; acknowledgement or authoritative status is missing | Hold; reconcile against authoritative provider acceptance and committed effect evidence | No automatic second dispatch, including after restart |
| Confirmed acceptance or completion of the same request | Reuse its verified outcome or reconcile outstanding work | Same-ID replay produces no additional dispatch; changed request content must not inherit the old receipt |

This is not merely a hypothetical distinction. In [Paseo issue #9297](https://github.com/getpaseo/paseo/issues/9297), a reporter described a pending receipt that prevented retry after a known pre-dispatch failure. A [separate released-beta report](https://github.com/getpaseo/paseo/issues/9297#issuecomment-6835575285) also warned that rejected prompts may appear in the timeline: a message row alone is not proof of provider acceptance. The maintainer's [PR #9580](https://github.com/getpaseo/paseo/pull/9580) merged on November 14, 2026. Its patch moves the direct-send pending receipt write to the dispatch boundary after local preparation and mode selection. The added local websocket tests distinguish a mode-change failure followed by a successful same-ID retry from a failure during run startup that remains ambiguous. The PR reports 348 related server tests passing; these are maintainer results, not tests run by us.

That fix does not establish general crash recovery, permission revalidation, or exactly-once external effects. A broader [delivery-status and recovery proposal, PR #9548](https://github.com/getpaseo/paseo/pull/9548), remained open and unmerged when checked on December 31, 2026; its own verification notes still leave native/live-provider QA open. An unavailable lookup is not evidence of non-delivery. A message ID or a matching receipt cannot substitute for trustworthy receipt provenance, current authorization, or an independently observed target effect.

## Can a green test run prove that the requested checks actually ran?

Not on its own. Check the independently expected test selection against the observed, completed cases; a process exit code, a green badge, or a count alone is not enough.

Two public engineering reports illustrate different failure boundaries. [Hermes issue #144150](https://github.com/NousResearch/hermes-agent/issues/144150) describes a no-command verification run that reported success and cleared pending verification; the issue includes a candidate fix and a separate contributor's reported reproduction, not evidence of a deployed fix. [Microsoft TestFX's December 26 decision record](https://github.com/microsoft/testfx/blob/main/docs/decisions/skipped-tests-pass-rate.md) distinguishes legitimately inapplicable tests from tests that should have run but could not, and explains why removing all skipped results would conceal evidence. Its described change is documentation-only.

For a required four-case gate, our existing [offline receipt checker](../tools/check_action_receipts.py) was independently exercised on six synthetic cases on January 1, 2027:

| Planned and reported cases | Actual checker result |
| --- | --- |
| All four expected case IDs completed | MATCH |
| Four planned, no reported receipts | MISMATCH |
| Empty plan and receipt list | INVALID |
| Four planned, all skipped | MISMATCH |
| Four receipts, one wrong case ID | MISMATCH |
| Four planned, only three receipts | MISMATCH |

The checker also passed its 30 existing self-tests at [the existing checker](../tools/check_action_receipts.py). The test uses fictional operation IDs and no provider calls. A match verifies supplied record structure, not whether a runner actually executed the tests. Freeze the required case IDs and applicability policy before the run; obtain actual runner evidence independently. An intentionally inapplicable case belongs in a separate recorded category, not a counted pass. Keep a gate open when evidence is missing. The same distinction applies to an agent claiming it completed a batch of customer or infrastructure actions.

## Related free checks

Use the [offline action receipt checker](../tools/check_action_receipts.py) to compare supplied plan and receipt rows, including attempt IDs. It does not authenticate receipts. Try the [Restart Relay grader](https://buddylists.dev/restart-relay#agent-grader) for eight fictional approval-change and retry cases. Separate participant inputs and evaluator materials when evaluating agents.
