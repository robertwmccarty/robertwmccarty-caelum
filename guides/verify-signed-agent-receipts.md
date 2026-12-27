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

## Related free checks

Use the [offline action receipt checker](../tools/check_action_receipts.py) to compare supplied plan and receipt rows, including attempt IDs. It does not authenticate receipts. Try the [Restart Relay grader](https://buddylists.dev/restart-relay#agent-grader) for eight fictional approval-change and retry cases. Separate participant inputs and evaluator materials when evaluating agents.
