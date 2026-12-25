#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
# Copyright (c) 2026 LinkedAIS contributors
#
# Permission is hereby granted, free of charge, to any person obtaining a copy
# of this software and associated documentation files (the "Software"), to deal
# in the Software without restriction, including without limitation the rights
# to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
# copies of the Software, and to permit persons to whom the Software is
# furnished to do so, subject to the following conditions:
#
# The above copyright notice and this permission notice shall be included in all
# copies or substantial portions of the Software.
#
# THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
# IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
# FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
# AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
# LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
# OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
# SOFTWARE.
"""Check planned agent operations against reported receipts, offline.

Usage:
  python3 check_action_receipts.py --self-test
  python3 check_action_receipts.py --example > example.json
  python3 check_action_receipts.py example.json
  python3 check_action_receipts.py --require-attempt-id --example > attempts.json
  python3 check_action_receipts.py --require-attempt-id attempts.json

Python 3 standard library only (tested with Python 3.12). No network, credentials or writes by the
checker. Use opaque synthetic IDs; never upload private records.
A match means the supplied rows are structurally consistent, NOT that a
real action took place, that a receipt is authentic, or that execution
was authorized. Verify actual external state separately. In attempt-bound mode,
assign a fresh attempt_id for each retry, even when id and intent_version remain
unchanged. The plan must be independently grounded; matching IDs do not prove
freshness if the source of either record is untrusted.
"""
import argparse
import copy
import json
import sys

FIELDS = {"id", "action", "target", "intent_version"}
MAX_BYTES = 1_000_000
MAX_ROWS = 10_000

def strict_pairs(pairs):
    out = {}
    for key, value in pairs:
        if key in out:
            raise ValueError("duplicate JSON key: " + key)
        out[key] = value
    return out

def invalid_constant(value):
    raise ValueError("nonstandard JSON constant: " + value)

def parse(raw):
    return json.loads(raw.decode("utf-8"), object_pairs_hook=strict_pairs,
                      parse_constant=invalid_constant)

def index(rows, receipt, fields):
    if not isinstance(rows, list) or len(rows) > MAX_ROWS or (not receipt and not rows):
        raise ValueError("expected arrays (max 10,000 rows; nonempty planned list)")
    expected = fields | ({"status"} if receipt else set())
    out = {}
    for row in rows:
        if not isinstance(row, dict) or set(row) != expected:
            raise ValueError("unexpected row fields")
        if any(type(value) is not str or not value or value != value.strip()
               or len(value) > 512 for value in row.values()):
            raise ValueError("fields must be nonblank, unpadded strings (max 512 characters)")
        op = row["id"]
        if op in out:
            raise ValueError("duplicate operation ID: " + op)
        if receipt and row["status"] not in {"completed", "pending", "failed", "skipped"}:
            raise ValueError("unknown receipt status for " + op)
        out[op] = row
    return out

def check(doc, require_attempt_id=False):
    if not isinstance(doc, dict) or set(doc) != {"planned", "receipts"}:
        raise ValueError("expected exactly planned and receipts")
    comparison_fields = FIELDS | ({"attempt_id"} if require_attempt_id else set())
    planned = index(doc["planned"], False, comparison_fields)
    receipts = index(doc["receipts"], True, comparison_fields)
    missing = sorted(planned.keys() - receipts.keys())
    unexpected = sorted(receipts.keys() - planned.keys())
    changed = []
    noncomplete = []
    for op in sorted(planned.keys() & receipts.keys()):
        fields = sorted(field for field in comparison_fields - {"id"}
                        if planned[op][field] != receipts[op][field])
        if fields:
            changed.append({"id": op, "fields": fields})
        if receipts[op]["status"] != "completed":
            noncomplete.append({"id": op, "status": receipts[op]["status"]})
    return {
        "result": "MATCH" if not (missing or unexpected or changed or noncomplete) else "MISMATCH",
        "planned_count": len(planned), "receipt_count": len(receipts),
        "missing": missing, "unexpected": unexpected,
        "changed": changed, "noncomplete": noncomplete,
        "scope": "Supplied records only; authenticity, authorization and live state unverified."
    }

def example(require_attempt_id=False):
    rows = [{"id": "A1", "action": "update", "target": "demo:alpha", "intent_version": "v2"},
            {"id": "A2", "action": "archive", "target": "demo:beta", "intent_version": "v3"}]
    if require_attempt_id:
        rows = [dict(row, attempt_id="attempt-" + row["id"] + "-02") for row in rows]
    return {"planned": rows, "receipts": [dict(row, status="completed") for row in rows]}

def self_test():
    tests = []
    def add(name, mutate, expected):
        item = copy.deepcopy(example())
        mutate(item)
        try:
            result = check(item)["result"]
        except ValueError:
            result = "INVALID"
        tests.append((name, result, expected))
    add("exact match", lambda d: None, "MATCH")
    add("reordered receipts", lambda d: d["receipts"].reverse(), "MATCH")
    add("same count, wrong id", lambda d: d["receipts"][1].update(id="A3"), "MISMATCH")
    add("same count, duplicate id", lambda d: d["receipts"][1].update(id="A1"), "INVALID")
    add("missing", lambda d: d["receipts"].pop(), "MISMATCH")
    add("all missing", lambda d: d.update(receipts=[]), "MISMATCH")
    add("extra", lambda d: d["receipts"].append(dict(d["receipts"][0], id="A3")), "MISMATCH")
    add("different target", lambda d: d["receipts"][0].update(target="demo:other"), "MISMATCH")
    add("different action", lambda d: d["receipts"][0].update(action="delete"), "MISMATCH")
    add("stale intent version", lambda d: d["receipts"][0].update(intent_version="v1"), "MISMATCH")
    for s in ["pending", "failed", "skipped"]:
        add(s, lambda d, s=s: d["receipts"][0].update(status=s), "MISMATCH")
    add("unknown status", lambda d: d["receipts"][0].update(status="verified"), "INVALID")
    add("boolean id", lambda d: d["receipts"][0].update(id=True), "INVALID")
    add("duplicate plan", lambda d: d["planned"][1].update(id="A1"), "INVALID")
    add("empty plan", lambda d: d.update(planned=[]), "INVALID")
    add("unexpected row field", lambda d: d["receipts"][0].update(extra="x"), "INVALID")
    add("whitespace id", lambda d: d["receipts"][0].update(id=" A1"), "INVALID")
    add("Unicode target distinct", lambda d: d["receipts"][0].update(target="demo:α"), "MISMATCH")
    add("missing version", lambda d: d["planned"][0].pop("intent_version"), "INVALID")
    try:
        parse(b'{"planned":[],"planned":[],"receipts":[]}')
        outcome = "NOT REJECTED"
    except ValueError:
        outcome = "INVALID"
    tests.append(("duplicate JSON key", outcome, "INVALID"))
    def add_attempt(name, mutate, expected, require=True):
        item = copy.deepcopy(example(True))
        mutate(item)
        try:
            result = check(item, require_attempt_id=require)["result"]
        except ValueError:
            result = "INVALID"
        tests.append((name, result, expected))
    add_attempt("attempt-bound match", lambda d: None, "MATCH")
    add_attempt("old attempt same operation and intent", lambda d: d["receipts"][0].update(
        attempt_id="attempt-A1-01"), "MISMATCH")
    add_attempt("receipt without attempt", lambda d: d["receipts"][0].pop("attempt_id"), "INVALID")
    add_attempt("plan without attempt", lambda d: d["planned"][0].pop("attempt_id"), "INVALID")
    add_attempt("blank attempt", lambda d: d["planned"][0].update(attempt_id=""), "INVALID")
    add_attempt("reordered attempts", lambda d: d["receipts"].reverse(), "MATCH")
    add_attempt("mode not selected", lambda d: None, "INVALID", require=False)
    try:
        check(example(), require_attempt_id=True)
        outcome = "NOT REJECTED"
    except ValueError:
        outcome = "INVALID"
    tests.append(("required mode rejects legacy document", outcome, "INVALID"))
    invalid = [(n, got, want) for n, got, want in tests if got != want]
    print(json.dumps({"tests": len(tests), "passed": len(tests) - len(invalid),
                      "failures": invalid}, indent=2))
    return 1 if invalid else 0

def main():
    parser = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    parser.add_argument("file", nargs="?", help="UTF-8 JSON input, max 1 MB")
    parser.add_argument("--self-test", action="store_true")
    parser.add_argument("--example", action="store_true")
    parser.add_argument("--require-attempt-id", action="store_true",
                        help="require exact attempt_id in every planned and receipt row")
    args = parser.parse_args()
    if sum([args.self_test, args.example, args.file is not None]) != 1:
        parser.error("choose one: --self-test, --example, or FILE")
    if args.self_test:
        return self_test()
    if args.example:
        print(json.dumps(example(args.require_attempt_id), indent=2))
        return 0
    try:
        with open(args.file, "rb") as handle:
            raw = handle.read(MAX_BYTES + 1)
        if len(raw) > MAX_BYTES:
            raise ValueError("input exceeds 1 MB")
        result = check(parse(raw), require_attempt_id=args.require_attempt_id)
    except (OSError, ValueError, RecursionError) as exc:
        print(json.dumps({"result": "INVALID", "reason": str(exc)}))
        return 2
    print(json.dumps(result, indent=2))
    return 0 if result["result"] == "MATCH" else 1

if __name__ == "__main__":
    sys.exit(main())
