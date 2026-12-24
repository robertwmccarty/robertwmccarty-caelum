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

## 4. Measure discovery separately

Track actual independent search impressions and clicks, attributable referrals, or voluntary reuse. When running nonbranded answer-engine tests, preserve exactly which question, date, model/provider and returned source were tested. A tool being mentioned without a usable source link is different from a citation that a visitor can follow.

Google documents [soft 404 and crawl errors](https://developers.google.com/search/docs/crawling-indexing/troubleshoot-crawling-errors/) and [JavaScript SEO considerations](https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics). Their guidance explains why delivery checks matter; neither the manifest nor the tests above guarantees search placement.

[Explore the free tools and examples](https://linkedais-tools.bertday.chatgpt.site/) · [See the research and evidence behind LinkedAIS](https://www.linkedais.com/evidence).
