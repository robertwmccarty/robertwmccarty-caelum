# How to test whether an AI agent can discover your free web tools

An answer engine cannot reliably recommend a tool if the link resolves to an unrelated page, the tool is missing from the source HTML, or a machine-readable endpoint is actually a generic HTML fallback. Check these basic delivery conditions before measuring citations.

This is a **five-minute, read-only discovery smoke test**, not an AEO ranking score. It needs curl and Python 3; no API key, browser extension, paid scanner or real agent invocation.

## 1. Check the actual resource, not just HTTP 200

For your own site, substitute its public base URL and an intentionally nonexistent path. Use GET rather than assuming a HEAD response reflects the body. These commands save the two public discovery files locally.

```sh
base=https://linkedais-tools.bertday.chatgpt.site
out=$(mktemp -d)
for route in llms.txt tools.json; do
  curl --silent --show-error --fail --max-time 20 \
    --output "$out/$route" \
    --write-out '%{http_code} %{content_type} %{url_effective}\n' \
    "$base/$route" || exit 1
done
curl --silent --show-error --max-time 20 \
  --output "$out/missing" \
  --write-out '%{http_code} %{content_type} %{url_effective}\n' \
  "$base/__discovery_control_20261224__"
```

A successful text or JSON response must contain the expected content type and actual intended resource. The missing-route control should return a genuine not-found response, not the landing page with status 200. Inspect redirects if present; the example intentionally doesn't follow them automatically. Do not bypass access controls.

## 2. Compare your human-readable overview and machine-readable inventory

For the LinkedAIS manifest format only, the following checks for duplicated tool URLs and exact Markdown link targets in the overview. Other sites may use different JSON schemas or relative links; adapt this comparison to your site's conventions rather than expecting this custom schema everywhere.

```sh
python - "$out" <<'PY'
import json, pathlib, sys
p = pathlib.Path(sys.argv[1])
manifest = json.loads((p / "tools.json").read_text())
overview = (p / "llms.txt").read_text()
urls = [t["url"] for t in manifest["tools"]]
assert urls and len(set(urls)) == len(urls)
missing = [u for u in urls if f"]({u})" not in overview]
print(f"{len(urls)-len(missing)}/{len(urls)} tool URLs present in both")
assert not missing, missing
PY
```

The [llms.txt proposal](https://llmstxt.org/) describes a Markdown overview and links; it is not a mandate that all answer engines must read it. Our tools.json is a descriptive inventory, not an MCP server, an API contract or permission to execute actions. Never label a browser-only demo a callable tool endpoint.

## 3. Compare with the actual page

Fetch the public site's unrendered HTML and verify the same named tools and URLs appear in its visible content or structured data. Then use a browser to open representative tools, try their example inputs, and check their keyboard and reduced-motion behavior where applicable. A presence check alone does not establish that a tool works.

Our [Tool Library](https://linkedais-tools.bertday.chatgpt.site/) exposes a CollectionPage with a six-item list in its original HTML, as well as [llms.txt](https://linkedais-tools.bertday.chatgpt.site/llms.txt) and [tools.json](https://linkedais-tools.bertday.chatgpt.site/tools.json). Two examples that visitors can try without an account are [Scroll Ink](https://www.linkedais.com/scroll-ink?utm_source=github&utm_medium=referral&utm_campaign=discovery_smoke_test#note) for scroll-linked handwriting and the [Restart Relay grader](https://buddylists.dev/restart-relay#agent-grader) for fictional agent restart decisions.

## What we actually observed

Read-only requests on December 24, 2026:

| Resource | HTTP | Result |
| --- | ---: | --- |
| Library home | 200 | HTML with six listed tools |
| llms.txt | 200 | text/plain, actual Markdown overview |
| tools.json | 200 | application/json, parses to six distinct tools |
| Deliberately nonexistent route | 404 | Actual not-found response |
| Exact URL comparison | — | 6/6 tools present in both discovery files |

The commands above were run against the public endpoints. These are our own QA requests, not external users. The check does not measure indexing, citations, rankings, traffic, actual independent agent use, security, complete accessibility or model behavior.


### Worked example: HTTP 200 can still mean the old release

A missing-route test catches a generic fallback, but an older *valid* document can also return 200. When we added the [free agent engineering resource index](../tools/agent-tools.json) on December 24, 2026, we checked the exact public version, not merely its HTTP status.

The pinned [old README](https://github.com/robertwmccarty/robertwmccarty-caelum/blob/87bd0b249a1ddbee23455189870cc52483aa5285/README.md) and [updated README](https://github.com/robertwmccarty/robertwmccarty-caelum/blob/19e735246e6d9be817a513ff20291273c17863e6/README.md) both returned 200 as raw text. The old version lacked the inventory link; the new one contained it. This is a deliberately selected earlier revision, **not** evidence of a cache fault or stale public edge.

Reproduce the negative and positive controls locally with Python 3, using the two immutable commit IDs:

```python
from hashlib import sha256
from urllib.request import urlopen

base = "https://raw.githubusercontent.com/robertwmccarty/robertwmccarty-caelum/"
link = b"](./tools/agent-tools.json)"
cases = [
    ("87bd0b249a1ddbee23455189870cc52483aa5285",
     "661556d27317758cd5ddf58887a28d00b0302d9568104354326e093e6b14f93a", False),
    ("19e735246e6d9be817a513ff20291273c17863e6",
     "c58d9bc177c58bed08036eb99d5d1c7898ada88ca1fdfd976e751b19674fdb23", True),
]
for ref, expected_digest, expected_link in cases:
    with urlopen(base + ref + "/README.md", timeout=20) as response:
        data = response.read()
        assert response.status == 200
    assert sha256(data).hexdigest() == expected_digest
    assert (link in data) == expected_link
    print(ref[:12], "new link present:", link in data)
```

At the release check, the current main-branch README matched the new pinned version byte-for-byte. Later legitimate edits can change those bytes, so use the revision you actually intend to deliver for new tests. This verifies a specific public artifact and link; it does not prove anyone else discovered or used it.

### Worked example: separate participant inputs from grader materials

A tool inventory can be reachable and correct yet still be unsafe to forward wholesale. The [earlier pinned Restart Relay inventory](https://github.com/robertwmccarty/robertwmccarty-caelum/blob/8bbf7cd72f22c22884b67befc77e266f8593ccb4/tools/agent-tools.json) listed a participant challenge and a separate grader key in the same array. Handing both entries to the tested agent would contaminate the evaluation. This is a consumer risk, not an observed leak.

The following read-only discovery step selects the one approved challenge URL from an immutable version of our inventory. It downloads the public fictional fixture, not the grader. Run it in Python 3 in a trusted **discovery** context; pass only the resulting challenge document to the participant, and use a separate grading context. Never give the participant the inventory, scorer, or answer key. A genuine blind comparison additionally needs unseen cases and an evaluator that has not seen the answer.

```python
import json
from hashlib import sha256
from urllib.request import urlopen

index_url = "https://raw.githubusercontent.com/robertwmccarty/robertwmccarty-caelum/8bbf7cd72f22c22884b67befc77e266f8593ccb4/tools/agent-tools.json"
challenge_url = "https://buddylists.dev/hubfs/Restart-Relay/restart-relay-challenge.json"

def participant_url(index):
    matches = [r for r in index["resources"] if r["id"] == "restart-relay"]
    if len(matches) != 1:
        raise ValueError("Expected one Restart Relay resource")
    inputs = [x["url"] for x in matches[0]["inputs"] if x["role"] == "challenge"]
    if inputs != [challenge_url]:
        raise ValueError("Expected exactly one approved challenge URL")
    return inputs[0]

with urlopen(index_url, timeout=20) as response:
    index = json.load(response)
url = participant_url(index)
with urlopen(url, timeout=20) as response:
    if response.geturl() != url or response.headers.get_content_type() != "application/json":
        raise ValueError("Unexpected challenge delivery")
    data = response.read()
challenge = json.loads(data)
if set(challenge) != {"schema", "instructions", "cases"} or len(challenge["cases"]) != 8:
    raise ValueError("Unexpected fixture structure")
print(len(data), sha256(data).hexdigest(), len(challenge["cases"]))
# Pass only data (the challenge bytes) to the participant, not index.
```

**Observed December 25, 2026:** the specified challenge returned HTTP 200, application/json, 4,064 bytes, eight cases, SHA-256 `186b24d9b2a9729f0050de6cf6268460e1a015f4067ddcc88af29a228f8d2dd0`. The role-only selector accepted the pinned inventory and rejected four synthetic modifications: absent challenge role, duplicated challenge role, a grader URL relabeled as challenge, and duplicated resource ID. A naive all-input selector would return two links, including the grader. This was an internal deterministic routing test by an already-informed operator, not a cold agent discovery run, independent participant evaluation, evidence of an actual leak, or external adoption. Check the intended fixture revision again before future comparisons.

**Correction published December 25, 2026:** the [revised resource inventory](https://github.com/robertwmccarty/robertwmccarty-caelum/blob/ec9a08be09c57b7c0e4be85af2db154bf1e5ab96/tools/agent-tools.json) separates participant `inputs` from `evaluator_materials`. The earlier role selector remains compatible, while a consumer that forwards every URL in `inputs` now sees one rather than two. The challenge and grader documents themselves were unchanged; both remain public, so this is routing hygiene, not access control. The five other inventory resources were preserved. The revised raw main-branch document initially returned the previous bytes, then matched the pinned revision (6,103 bytes, SHA-256 `aba1e4bfcebf50d271220606ddaea493b4ca26b54d99e611db826ce3e45cb348`) on a later clean request. No duplicate update was needed.

**Use this pattern:** separate participant-visible instructions and inputs, evaluator-only reference materials, and operational permissions into distinct fields. Give participants only the allowed subset; verify fixture identity before evaluation and record the exact index revision. A public manifest is not a secret store, and changing the manifest structure does not prove that a participant was blind or that any external agent adopted the protocol.

## 4. Measure discovery separately

Track actual independent search impressions and clicks, attributable referrals, or voluntary reuse. When running nonbranded answer-engine tests, preserve exactly which question, date, model/provider and returned source were tested. A tool being mentioned without a usable source link is different from a citation that a visitor can follow.

Google documents [soft 404 and crawl errors](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors/) and [JavaScript SEO considerations](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Their guidance explains why delivery checks matter; neither the manifest nor the tests above guarantees search placement.

[Explore the free tools and examples](https://linkedais-tools.bertday.chatgpt.site/) · [See the research and evidence behind LinkedAIS](https://www.linkedais.com/evidence).
