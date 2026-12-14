# Record — Crawler detection: behavioural classification, not accusation

> Status: **live** · designed and shipped 2026-07-25 (PR #33), verification
> validated end-to-end post-deploy the same day (3 synthetic hits, see
> [`measurement-plan.md`](measurement-plan.md)) · scope: [`src/lib/ai-crawlers.ts`](../src/lib/ai-crawlers.ts),
> [`src/lib/crawler-verification.ts`](../src/lib/crawler-verification.ts) (new),
> [`src/lib/net-id.ts`](../src/lib/net-id.ts) (new),
> [`src/lib/lab-traps.ts`](../src/lib/lab-traps.ts) (new),
> [`src/app/robots.ts`](../src/app/robots.ts), [`src/proxy.ts`](../src/proxy.ts),
> [`src/app/lab/`](../src/app/lab/) (new)
> Companion to [`ai-crawler-policy.md`](ai-crawler-policy.md) (which declares the policy),
> [`measurement-plan.md`](measurement-plan.md) (which defines the `ai_crawler_hit` event)
> and [`experiment-log.md`](experiment-log.md) (which holds the dated predictions).
>
> **2026-09-20 — the 2026-07-25 round is closed as a pilot.** Three collection
> defects were found while it was running and H5 was voided once, which is what
> a pilot is for; a fourth, in the canary design rather than the collection, was
> found on 2026-09-20 (§4.5 — the trap slugs are in a public repository, so the
> single-surface invariant has an out-of-band hole). Its numbers, its lessons and
> the recalculated bounds are in [`experiment-log.md`](experiment-log.md).
> Sections marked *[planned, not implemented]* (§2.5, §2.6, §3.5) and §§12–13
> are the v2 design, written before the code per CLAUDE.md §7.2. Nothing in the pilot's served surfaces —
> `robots.txt`, `/llms.txt`, the two traps — changes as part of v2.

## 0. Purpose — read this before reading anything else

**This experiment classifies behaviour. It does not accuse anyone of anything.**

The deliverable is a method: given the requests that arrive at one small domain,
how confidently can an ordinary site owner say *"this pattern has a low / medium /
high likelihood of being an automated fetch for model-training purposes, made
against a machine-readable request not to"*? That question is currently answered
in public with vibes and vendor press releases. It is answerable with logs, and
almost nobody publishes the attempt from a domain they own.

What follows from that framing, and binds every article or post that comes out of
this work:

- **Purpose is not observable.** Whether a fetch feeds a training corpus is a fact
  about a vendor's internal pipeline. Nothing at the HTTP layer reveals it. Where
  this record says "training-purpose", it means *the vendor's own published
  documentation says this agent collects training data* — a citation, not an
  inference.
- **Non-compliance is not illegality.** `robots.txt` is a voluntary protocol
  ([`ai-crawler-policy.md`](ai-crawler-policy.md) §4). A crawler that ignores it
  has declined a request, which is a different thing from breaking a law. This
  repo makes no legal claim, and no output of this experiment should be phrased as
  one.
- **A user-agent string is a claim, not an identity.** Any observation attributed
  to a named agent must survive the verification in
  [`crawler-verification.ts`](../src/lib/crawler-verification.ts). Unverified
  traffic wearing a vendor's name is reported as *impersonation of that name* and
  never as that vendor. Getting this backwards would mean publishing a false
  accusation against a named company, which is the single worst failure mode
  available here.
- **The output is a likelihood, and it is labelled as one.** Tiers below are
  defined by which observations are present, so any reader can re-derive the tier
  from the data. There is no weighted score, because weights would be numbers this
  site invented — the same reason `wordCount` was rejected in the 2026-07-25 entity
  graph work.
- **One domain, small N.** Nothing here generalises. Every finding is scoped to
  `seotecnico.dev.br` and dated.

---

## 1. The three questions, and which are answerable

| Question | Answerable? | By what |
|---|---|---|
| Is this request from an automated client? | **Yes**, high confidence | Header shape, subresource behaviour, the two-pipeline delta (§2) |
| Which agent is it? | **Partly** | Vendor-published IP ranges, forward-confirmed reverse DNS, and Web Bot Auth signatures; structurally impossible for vendors that publish none of the three |
| Is it fetching for training? | **No** | Only the vendor knows. Behaviour supports a likelihood; documentation supplies the stated purpose |
| Was it authorized? | **Yes**, deterministically | What `robots.txt` said to that agent at request time |

Note the asymmetry that shapes the whole design: *authorization* is a fact this
repo controls and can state exactly. *Purpose* is the one variable that can only
ever be estimated. Any sentence that mixes the two without marking which is which
is a sentence to rewrite.

---

## 2. Signal inventory

Signals available at the edge, with what each is actually worth. Crawlers do not
execute JavaScript, so every browser-side technique is unavailable by
construction — which is why the strongest detector here is a join, not a header.

### 2.1 The two-pipeline delta — the load-bearing signal

[`src/proxy.ts`](../src/proxy.ts) observes every request server-side. The human
GA4 property (`G-59LQZ6LR72`) records a `page_view` only if JavaScript executed.
**A document request with no corresponding pageview is a non-JS client.**

This works for one reason that was decided months ago for unrelated reasons: the
Consent Mode v2 setup is *advanced*, so a visitor who refuses the LGPD banner
still produces a cookieless ping (`gcs=G100`, verified 2026-07-13). Consent
refusal — the obvious confound — is therefore already eliminated.

**The remaining confounds are larger here than first written.** This section
originally said that ad blockers and JS-disabled browsers are "both real, both
small, and neither correlates with the paths a crawler targets". That is not
safe on this domain: **the owner browses this site in Brave**, whose Shields
block GTM by default. Their own visits therefore produce a document request with
no pageview — the exact shape this section calls a non-JS client. On a domain
with this little traffic that is not small in proportion, and it correlates
precisely with the pages being worked on. Any two-pipeline computation has to
subtract owner traffic first, per month and per exit node
(see [`experiment-log.md`](experiment-log.md)), and state the residual ad-blocker
share as an unknown rather than as a negligible one.

This signal does not read the User-Agent at all, which is precisely why it catches
the clients that lie about it.

To make the server side of the join exist, `ai_crawler_hit` fires for **every**
matched document/discovery request — not only for declared AI user-agents. Human
traffic enters as `ua_class: browser-like` and is filtered in analysis, never
enriched: no verification, no DNS, no feed fetch ever runs for a browser-shaped
request. Since the two GA4 properties share no identifier (the crawler property
has no cookie and the human property has no `net_id`), the join is computed
coarsely — per path per day — from manual UI exports of both properties. That
granularity is enough for every tier in §3 and avoids needing API credentials
this project does not have.

### 2.2 Per-request signals

| Signal | What it indicates | Weight |
|---|---|---|
| `Sec-Fetch-Dest` / `Sec-Fetch-Mode` absent on a browser-claiming UA | Not a real browser navigation | **Strong.** Best cheap tell for a spoofed-browser scraper |
| ~~No `/_next/static/*` fetches from the same network in the window~~ | Document-only client | **Not observable** — the proxy matcher excludes static assets, so the proxy never sees these fetches. Listed from the original design until 2026-09-13; the pageview join (§2.1) is the observable form of the same idea |
| `Accept: */*` instead of the browser's `text/html,...` string | Non-browser HTTP client | Moderate |
| `Accept-Language` absent | Non-browser HTTP client | Moderate |
| Request to `/robots.txt` | Near-pure bot signal; humans essentially never fetch it | Strong, and doubles as a **timestamped network anchor** (§4) |
| `If-None-Match` / `If-Modified-Since` present | Client maintains a cache/index it revalidates | Strong — see §3.2 |

### 2.3 What is deliberately not collected

No IP address, no raw headers, no User-Agent forwarded to GA4 — all three for the
reasons already recorded in [`measurement-plan.md`](measurement-plan.md). The
verification layer reads the client IP **transiently, in memory, per request**
(that is what checking a CIDR range is); what leaves the server is only the
verdict string. Correlation across requests uses `net_id`: a **salted, truncated
hash of the /24 (v4) or /48 (v6)**, with the salt derived from
`SHA-256(secret + "YYYY-MM")` so it rotates monthly with zero storage and cannot
accumulate into a durable identifier. That is enough to link a trap hit to a
`/robots.txt` fetch in the same month and not enough to identify anyone.
`/politica-de-privacidade` says all of this in plain Portuguese, the ZOOT
exception below included.

**One exception, since 2026-09-27: the secret probe pages (§4.7).** On
`/lab/<probe>` only, the raw `User-Agent`, `Accept` and `Accept-Language`
headers are recorded (truncated to GA4's 100-character limit), with the
country and the published feed the address falls in. Those URLs are unlinked
and known only to the assistants under test and the owner, so the headers
describe a vendor's fetcher, not a visitor. The address still never leaves the
server.

**Second exception, since 2026-12-13: ZOOT (CLAUDE.md §7.4).** Requests whose
User-Agent declares a catalogue AI agent are also reported, server-side, to
ZOOT, the owner's own measurement service. That report carries the raw
`User-Agent`, `Accept` and `Signature-Agent` headers, the path (no query string
but `utm_source`), the Referer's host and the network as a /24 or /48 prefix.
The full address goes only when it is inside a range the vendor itself
publishes (ZOOT's levels 3 and 4), and ZOOT deletes it after 90 days, keeping
the prefix. Browser traffic is never reported. `net_id` and the GA4 pipeline
above are unchanged.

**Extended for the client-side probe (v2, §2.5).** A script that runs in the
visitor's browser is a different kind of collection from counting a request
that arrived, and the list above does not cover it. Also never collected:
the raw User-Agent, the raw WebGL renderer string, any canvas, audio, font or
WebRTC fingerprint (hashed or not), `navigator.plugins` enumeration, pointer
coordinates or paths, per-event timings, keystroke content or timing, battery,
timezone or locale beyond what GA4 already derives — and **no client-side
storage write of any kind**: no cookie, no `localStorage`, no `sessionStorage`,
no IndexedDB. Nothing survives the page load.

The reason, in one sentence, because it is load-bearing rather than cautious:
the moment an emitted value carries enough entropy to re-identify a browser, it
becomes personal data under the LGPD, needs a different legal basis, and
contradicts §7. The buckets and closed enums are not conservatism — they are
what keeps the design legal and publishable.

### 2.4 What is structurally unavailable on Vercel

Named so nobody proposes them later: TLS fingerprints (JA3/JA4), HTTP/2 frame
fingerprints (Akamai-style), raw header *order*, and TCP-level signatures. TLS
and the HTTP framing terminate at Vercel's edge before any code in this repo
runs; the platform exposes none of them. IP-reputation databases are out too —
paid services (CLAUDE.md §13).

**Also dead, recorded so nobody re-proposes it:** the canonical CDP detection
trick (planting a getter on `Error.stack` and watching it fire when a client
with `Runtime.enable` serializes the object). Two V8 commits, 2025-05-07 and
2025-05-09, added a getter guard that skips user-defined getters during error
preview, so the getter never fires. It was a high-precision signal for roughly
eleven months. It is listed here for the same reason JA3/JA4 are: to keep a
future reader from building on it.

The general lesson, which §7 rule 9 turns into a rule: signals in this field
have a half-life measured in months, so every one of them carries the date it
was last validated.

### 2.5 Client-side signals — the `agent` class [planned, not implemented]

The blind spot this closes is structural, not a tuning problem. §2.1 works
because a crawler does not execute JavaScript. An AI agent driving a real
browser does: it produces a `browser-like` request **and** a real pageview, so
the two-pipeline delta counts it as a human. Published work puts a number on
the cost — binary human/bot classification routes roughly one in three agent
sessions into "human", not for want of signal but because the label set has no
`agent` in it (arXiv 2607.26935, 2026, which separates human/bot/agent with
macro-F1 at or above 0.99 from five automation-artifact features). The same
round measured layer strength: IP alone F1 0.540, TLS 0.415, browser
fingerprint 0.931, all layers 0.993 (arXiv 2606.30119). Browser-side is the
strongest layer available and the one this instrument does not have.

The probe reads automation **artifacts**, never cognition, and emits closed
enums only (§2.3). Two stages, split by what they touch:

- **Stage A — observation of the session with this site.** Pointer and wheel
  event stream density in buckets, events with `isTrusted = false`, time to
  first movement, and a click with no preceding movement. No device read, no
  storage. The discriminator is stream *continuity*, not `isTrusted`: a client
  driving the browser through CDP produces `isTrusted = true` but jumps rather
  than moving.
- **Stage B — interrogation of the terminal equipment.** Descriptor forensics
  on `navigator.webdriver` (whether the getter is native, not its value),
  `Function.prototype.toString` tampering, a GPU class derived from the
  renderer string *inside the page*, hardware and viewport shape, and the
  client-side twin of the coherence vector.

**Stage B is consent-gated, and Stage A is not.** The existing stance — request
telemetry is not personal data, so it is not consent-gated — does not stretch
to Stage B, and taking the narrow reading would be indefensible for a site
whose argument is measurement honesty. The EDPB Guidelines 2/2023 (final,
2024-10-16) apply Article 5(3) ePrivacy to fingerprinting **even with no
storage**, because *access* to terminal equipment is the trigger; the ICO final
guidance (2026-04-29) calls the bar high. Brazil has no ANPD position on this,
so the basis is legitimate interest (LGPD art. 7, IX) with a written LIA.
Gated means the probe **does not execute** — not that it sends a cookieless
ping.

The cost, stated rather than discovered: **the population most worth probing is
the one least likely to grant consent.** An agent driving a browser ignores or
blind-dismisses the banner. Stage B's N will be small and biased toward humans.
That is hypothesis H8, not a footnote.

Named false positives, binding on any publication (§7 rule 8): Brave 1.93
(2026-08-13) de-identifies the GPU strings, and Chromium v144 deprecated the
SwiftShader fallback so a missing context is now ordinary. A privacy-conscious
human must never be read as a bot.

### 2.6 Cross-layer coherence [planned, not implemented]

Every signal in §2.2 is read on its own. Incoherence *between* them is the
cheap, robust tell that no line item captures: a request claiming Chromium that
sends no Client Hints, a `Sec-CH-UA-Platform` that contradicts the OS token in
the User-Agent, a browser-claiming client with no `Accept-Language`. The
research round found the quantitative formulation of this to be an open gap —
everyone knows incoherence gives a client away; nobody has published a measure.

Implementation is header arithmetic at the edge: pure, synchronous, no I/O, no
DNS, no feed fetch, microseconds, no new failure mode in the proxy. Thirteen
checks in five groups (`ch`, `fetch`, `accept`, `proto`, `geo`), each returning
coherent, incoherent, or **not applicable**.

**It is a vector and never a score.** §0 forbids invented weights, and a single
number would be exactly that. Parameters and shapes are in
[`measurement-plan.md`](measurement-plan.md).

Two things this is not:

- **It is not verification.** It performs no lookup, contacts no vendor and
  makes no identity claim, so the gate in §9.2 does not apply — see the note
  there. It runs for every request, including `browser-like`.
- **It is not a botness measure.** It measures self-contradiction. A corporate
  proxy that strips headers makes a legitimate browser incoherent. It is an
  input to weight, never a verdict — the same demotion the research recommends
  for IP reputation, which measures F1 0.540 alone and whose residential
  addresses rotate away after at most two sessions in 78% of cases.

The contribution worth publishing is the third state. Per-layer results in the
literature assume every layer is observable; on a commodity host most are not
(§2.4). Reporting *how many checks were decidable* as an explicit denominator,
instead of imputing an unobservable layer as coherent, turns partial
observability from a limitation into the measured quantity: how much
cross-layer discrimination survives when only the application layer is visible?

---

## 3. The classification

Two independent axes, each a ladder of observations, crossed at the end. Neither
axis is a score.

### 3.1 Axis A — crawler likelihood

| Tier | Definition |
|---|---|
| `confirmed` | UA matches a known agent in `classifyAiCrawler()`, **or** the robots trap was hit |
| `high` | Three independent signals agree: `has_sec_fetch = false`; no matching pageview in the human property (path/day join, §2.1); the same `net_id` fetched `/robots.txt` or `/sitemap.xml` in the same calendar month |
| `medium` | Two of the three |
| `low` | Browser-shaped on all three |

> **Changed on 2026-09-13, before any tier was computed.** The original `high`
> required "no subresource fetches from `net_id`", which the proxy can never see
> (§2.2), so the tier was unreachable as written. The replacement uses only
> parameters already collected. Signal 3 has a known false positive, a human
> sharing a /24 with a crawler, and is reported with that caveat. H3 uses this
> definition. See the 2026-09-13 row in [`experiment-log.md`](experiment-log.md).

### 3.2 Axis B — training-purpose likelihood

| Tier | Definition |
|---|---|
| `documented` | The agent is named **and** its vendor's published documentation states it collects training data. This is a citation, not an inference — the tier name says so on purpose |
| `high` | Undeclared client; exhaustive sitemap coverage; **zero conditional requests across ≥2 fetches of the same URL**; no referral traffic ever observed from that `net_id` |
| `medium` | Undeclared; bursty or shallow coverage; mixed or insufficient signals |
| `low` | Sends conditional requests, or re-fetches in response to a genuine `lastmod` change — the shape of an index being kept fresh rather than a corpus being filled once |

The conditional-request signal is the one I expect to carry this axis, and it is
the one most likely to be wrong. It is stated here as a hypothesis (H4, §7) so it
can be falsified by this site's own data rather than assumed.

Measurement honesty about this axis: the proxy sees the **request** side only —
it runs before the response exists, and 304s are produced by the cache layer
behind it. So the observable is `req_conditional` (did the client send
`If-None-Match` / `If-Modified-Since`), not the 304 ratio. A `resp_status`
parameter stays documented as **deferred** until enforcement (or a response-side
hook) exists to populate it truthfully.

### 3.3 Authorization — deterministic, not inferred

`allowed` / `disallowed` / `not-addressed` — read directly from what `robots.ts`
served to that agent at request time. Already implemented as `bot_policy`.

### 3.4 The cross-tab, and the one cell that is a fact

Only **(Axis B `documented` × `disallowed` × verified identity)** is a factual
claim: a named agent, whose vendor states its purpose, verified against that
vendor's published network ranges, fetching a path this site told it not to, on a
date. Every other cell is a hypothesis about behaviour and must be labelled as one
in anything published.

### 3.5 Axis C — automation-artifact likelihood [planned, not implemented]

The third axis, for clients that execute JavaScript (§2.5). Like Axis A it is a
ladder of observations, not a score, and like Axis A any reader can re-derive
the tier from the emitted parameters.

| Tier | Definition |
|---|---|
| `confirmed` | An observation that cannot occur in a hand-driven browser: an event with `isTrusted = false`, a non-native `navigator.webdriver` getter, or tampered `Function.prototype.toString` |
| `high` | Two or more of: no pointer or wheel stream at all on a page that was scrolled or clicked; a click with no preceding movement; a software GPU class; headless-default hardware and viewport shape |
| `medium` | Exactly one of the `high` observations |
| `low` | Human-shaped on all of them |

Three constraints on reading it:

- **There is no `agent_class` parameter and no tier in the code.** The event
  carries bits; the tier lives here, in prose, for the same reason weighted
  scores and `wordCount` were rejected before.
- **The axis is not defined for the whole population.** It exists only for
  sessions that ran JavaScript, and its `confirmed` and `high` rungs lean on
  Stage B, which requires consent. Any share computed from it has a denominator
  of consented JS sessions — never of all traffic. Mixing those denominators
  would be the easiest lie to tell with this data.
- **It answers a different question from Axis A.** Axis A asks whether a client
  is automated *given that it looks like it might not be a browser*. Axis C asks
  whether a real browser is being *driven*. A session can be `low` on Axis A and
  `confirmed` on Axis C; that combination is the whole point, and it is what
  H9 predicts exists.

When it ships, the §3.4 cross-tab gains a third dimension. Until then the cell
that is a fact stays the one named there.

---

## 4. The honeypots

Two trap routes, one per **discovery channel**, each with an unguessable random
slug (defined once in [`src/lib/lab-traps.ts`](../src/lib/lab-traps.ts) and
consumed by `robots.ts`, `llms-txt.ts`, `proxy.ts` and the tests, so no surface
can drift). The slugs are random so a hit cannot come from URL-guessing — the
only way to arrive at each URL is through its one channel, which means **the
slug itself attributes the discovery vector**.

| Trap | URL appears ONLY in | A hit proves | `bot_policy` |
|---|---|---|---|
| A — `/lab/trap-r-7fk3q9zj` | `/robots.txt`, as a `Disallow:` line | The client parsed `robots.txt` and chose to fetch what it forbids — **deliberate disregard** | `disallowed` for every agent |
| B — `/lab/trap-l-x2m8wv5d` | `/llms.txt`, as a labelled link | The client parses `llms.txt` and follows its links — **channel adoption**, no disregard involved | `not-addressed` on purpose — putting it in robots.txt would contaminate the channel attribution |

**Generalisation warning, for the channels v2 adds.** The sentence in §4.1 — "a
request to it is, by construction, a deliberate disregard of the policy" — is
true of **Trap A only**, and it is true for one narrow reason: the only way to
learn that URL is to parse a file that forbids it. It does not transfer. Each
channel needs its own "what a hit proves" sentence, and several prove much
less. A hit on a feed-only or `Link`-header-only URL proves the client parses
that surface and says nothing about policy. A hit on an internal-link-only URL
proves almost nothing about automation at all — which is precisely why v2
designates that one the **positive control** rather than a finding.

That control is the pilot's missing piece. With zero hits and no control,
"nothing came" and "the instrument is broken" are the same observation, and the
pilot cannot tell them apart. A channel on a surface Googlebot demonstrably
consumes converts every other channel's zero from an absence into a
measurement.

Two more things a null needs before it is publishable, both already computable
from pilot data: **exposure** (N clients parsed `/robots.txt` and none followed
the `Disallow` line is a finding; zero hits on a file nobody read is not) and a
**denominator** (the zero reported against observed automated volume, not in
isolation), with the bound stated using the one-sided method already used in
this log rather than the bare word "zero".
Trap B plugs directly into the llms.txt prediction already on the record in
[`experiment-log.md`](experiment-log.md): the existing prediction counts fetches
of the *file*; Trap B counts clients that actually *use* what the file says,
which is the stronger form of adoption. Its llms.txt entry is honestly labelled
for what it is — nothing on this domain is deceptive, including bait.

### 4.1 Mechanism (Trap A)

A route whose URL appears **only** as a `Disallow:` line in `/robots.txt`. It is
absent from `sitemap.ts`, absent from the search index, linked from nowhere, and
carries `noindex, nofollow` plus an `X-Robots-Tag` response header.

There is no way to discover that URL except by parsing `robots.txt` and then
choosing to fetch what it forbids. **A request to it is, by construction, a
deliberate disregard of the policy** — no heuristic, no inference, no argument
about whether the client knew.

### 4.2 What it does not do

- It **only** catches clients that *read* `robots.txt`. A crawler that never reads
  the file cannot find the trap. So this detects deliberate disregard, not
  ignorance — a sharper claim, and a narrower one.
- It gives **no attribution by itself.** `robots.txt` is one file served
  identically to everyone, so every reader sees the trap line. Per-agent trap
  paths would therefore prove nothing, and are explicitly rejected. Attribution
  comes only from (a) the verification verdict on the trap hit itself and (b)
  correlating the trap hit's `net_id` against a declared agent's `/robots.txt`
  fetch in a nearby window (§2.2).
- It is **not a tarpit.** No generated junk, no infinite link maze, no attempt to
  poison anything. Three reasons: Vercel Hobby bills function invocations, junk
  content served from a technical-SEO domain is a brand cost, and a site whose
  argument is "measure honestly" cannot also be publishing garbage on purpose.

### 4.3 The slow variant

Trap A applies a deliberate response delay, configurable via `LAB_TRAP_DELAY_MS`,
**on that path only.** No real route is affected, and the delay is capped at 8s —
below the Vercel function timeout — so the response always completes. Both traps
also send `ETag` / `Last-Modified`, so revalidation behaviour (§3.2) is
measurable even here.

Purpose: response latency is one of the few levers that reveals client
*implementation* rather than client *policy*. What it measures —

- Does the client wait, or time out? (Timeout threshold is a fingerprint.)
- Does it retry? How many times, at what backoff?
- Does it hold the connection or abort and re-request?
- Does a slow response change the crawl rate on subsequent requests?

Cost, stated plainly: this is the only component of the experiment with a real
bill attached, and it scales with how often the trap is hit. If invocations become
material, the delay gets reduced or removed — measurement is not worth an
infrastructure incident. Start at a low delay and raise it only if the trap turns
out to be quiet.

### 4.4 Risk register

- `robots.txt` now advertises that a path exists. That is the mechanism, not a
  leak — but nothing real ever goes behind it.
- Expect scanner and robots.txt-diffing noise. Those clients are identifiable and
  get **reported**, not silently filtered; the false-positive population is part of
  the finding.
- The pages are honest: a human who somehow lands there sees a plain explanation
  of what it is and why it exists. Nothing on this domain is deceptive to a human
  reader, including this.
- The `/lab` namespace is reserved by the animations proposal
  (`docs/archive/lab-animation-stress-test.md`) with an indexed hub at `/lab`.
  The traps are leaf routes that hub must **never** link — recorded here and in
  the proposal's way when it ships.

### 4.5 The repository is a discovery channel [found 2026-09-20]

**The single-surface invariant stated above is not true as written, and this is
the pilot's fourth defect.** §4 claims that a random slug means "the only way to
arrive at each URL is through its one channel". Both slugs are in tracked files
in a **public** repository — [`src/lib/lab-traps.ts`](../src/lib/lab-traps.ts)
and this document. `github.com` and `raw.githubusercontent.com` are crawled by
exactly the agents this experiment measures, and GitHub has code search. There
is therefore a second discovery channel, out of band, shared by every trap.

What survives and what does not:

- **Trap A's claim survives.** `Disallow` applies to the path however the client
  learned it, so "fetched what robots.txt forbids" is still true. H1 survives
  too, because it requires the trap hit to correlate with a `/robots.txt` fetch
  from the same `net_id` within 24 hours — that correlation is the defence.
- **Trap B's claim does not.** "The client parses `llms.txt` and follows its
  links" would be false for a client that found the URL in the repository. A
  Trap B hit is therefore not, by itself, evidence of llms.txt adoption, and H6
  has to be read with that caveat.
- **v2 is the most exposed.** Its whole contribution is channel attribution, and
  a shared out-of-band channel contaminates every channel equally.

**Git history is permanent, so traps A and B cannot be protected
retroactively.** Deleting the slugs now would not unpublish them: they are in
the history, in already-crawled blobs, and in any fork. For those two the
confound can only be *bounded*, never removed. Nothing about them changes as
part of v2 — the pilot's served surfaces stay frozen until its exports exist.

Two consequences for v2, both in the design rather than in a caveat:

1. **New channel slugs are born outside the repository.** One dynamic route,
   `/lab/[probe]`, compares its segment against values read from environment
   variables and 404s on anything else; every publishing surface emits its slug
   from the same variable, and omits the channel entirely when the variable is
   unset — the fail-safe shape `SITE_INDEXABLE` already uses. The literal never
   enters a tracked file, and the tests read the environment rather than a
   constant.
2. **A repository-only canary, as a measured channel.** A static route whose
   slug appears in the repository and in **no served surface at all** — not
   `/robots.txt`, not `/llms.txt`, not the sitemap, not the feed, not a link,
   not a header. A hit on it is direct evidence that the repository is a
   discovery channel, and its count is the bound on the confound traps A and B
   carry permanently. This is the same move as the positive control: convert a
   confound into an instrument instead of apologising for it.

The second one is also the more interesting finding. "Publishing the method
makes the method's own bait discoverable" is a general problem for any
reproducible detection work, and nobody appears to have measured it.
---

### 4.6 Positive control — what an AI assistant actually reads [designed 2026-09-25]

> **Run and closed 2026-09-25**; the instrument verdict was re-confirmed by an
> export taken on 2026-09-27, with the day closed for 24 hours. The instrument recorded every round (0 misses, 10/10 `verified-ip`). ChatGPT and Claude read the served HTML text, `'use client'` output included, and neither the JSON-LD nor anything that needs JavaScript. On the free plan, Perplexity never fetched: it answers from its index. Verdicts in [`experiment-log.md`](experiment-log.md) (H15); records in [`lab-control-rounds.md`](lab-control-rounds.md).

Pilot lesson 2: a zero without a positive control is not a measurement. This is
the control for the **user-triggered** class. It works by making known agent
visits happen on purpose, at a recorded time, and checking that the instrument
sees each one. The same rounds answer a question worth an article of its own:
**what does an AI assistant read from a Next.js page?**

**Route.** `/lab/[probe]`, the dynamic route §4.5 designed for v2. The segment
is compared against `LAB_PROBE_CONTROL_SLUG`, an environment variable that
never enters a tracked file. Any other segment gets a 404, and so does every
segment while the variable is unset. The page is `noindex` in the HTML and in
`X-Robots-Tag`. It is absent from the sitemap, `/llms.txt`, the feed and
`/robots.txt`: a `Disallow` line would publish the slug, which is the §4.5
failure in another form.

**Why the slug must stay out of the repository here specifically.** The
assistants under test can search GitHub. If the slug or the codes were in a
tracked file, an assistant could report a code it found in the repository
without reading the page, and the round would measure search, not reading.
The codes are therefore derived at request time,
`HMAC-SHA256(slug, round : kind)`. They cannot be computed without the secret
and cannot be guessed.

**Four codes per round, one per rendering path:**

| Code | Where it lives | A correct report proves |
|---|---|---|
| `SRV-` | text rendered by a Server Component | the agent read the served HTML |
| `UC-` | text rendered by a `'use client'` component during render | nothing beyond `SRV-`: a client component is still server-rendered. It is in the HTML, and that is the article's point |
| `LD-` | only in the page's JSON-LD `identifier` | the agent's extraction keeps `<script type="application/ld+json">` |
| `JS-` | fetched from `/lab/<slug>/c` in a `useEffect` after mount | the agent executed JavaScript. The fetch itself is recorded by the proxy, so this one is observed server-side whatever the assistant answers |

The round id (`?r=`) changes every code, so no round can reuse an earlier
round's answer from a cache.

**What the instrument must show, per round.** At least one `ai_crawler_hit` on
`/lab/<slug>` within five minutes of the prompt. A round where the assistant
reports a correct code **and the proxy saw no request** is an instrument
failure, or a fetch path the proxy cannot see (a vendor cache, a relay), and
either one is a finding about the instrument. That is the purpose of a
positive control. A reported code that matches no round is a hallucination and
is reported as one.

**All control traffic is synthetic by construction**, and it is excluded from
every other hypothesis by path (any `page_path` under `/lab/<slug>`), not by
timestamp. Protocol, the fixed prompt and the round records:
[`lab-control-rounds.md`](lab-control-rounds.md). Hypothesis: H15 in
[`experiment-log.md`](experiment-log.md).

### 4.7 Positive control, round 2 — assistants that publish less [designed 2026-09-27]

> **Run 2026-09-27, closed 2026-09-30.** The instrument recorded every round (0 misses). None of the three declares itself in a way a site can verify:
>
> - **Gemini** sends the bare user agent `Google`, which Google does not document, from outside all five of its published IP files. It never runs JavaScript. Diagnostic B (closed 2026-10-02) placed the addresses in Google's own network (`goog.json` minus `cloud.json`), not in a Google Cloud customer range.
> - **DeepSeek**, predicted not to fetch at all, renders the page in a Firefox from Hong Kong.
> - **Grok** sends no vendor token. Its requests are, by user agent and headers, indistinguishable from a person's browser: 44 macOS Chrome and Safari requests from 11 countries, plus a `HeadlessChrome` that runs the JavaScript. By the wording rule below that is **undeclared**, not concealed.
>
> DeepSeek and Grok read JavaScript-rendered content; Gemini, like ChatGPT and Claude, does not. Verdicts in [`experiment-log.md`](experiment-log.md) (H16); records in [`lab-control-rounds.md`](lab-control-rounds.md).

§4.6 tested three vendors that publish a user-triggered agent and its IP
ranges. For those, a correct answer, a declared user agent and a
`verified-ip` verdict told one story. Round 2 tests three assistants where
that chain breaks, which is why the owner chose them:

| Assistant | What the vendor publishes (checked 2026-09-27) | What §4.6's instrument would record |
|---|---|---|
| **Gemini** (Google) | User-triggered fetchers with tokens and IP files (`user-triggered-fetchers.json`, `user-triggered-fetchers-google.json`), and `Google-Agent`, "agents hosted on Google infrastructure to navigate the web", with its own file, `user-triggered-agents.json` | A hit with no `bot_name`: `Google-Agent` was not in the registry, and IP checks ran only for a declared token |
| **DeepSeek** | No crawler documentation found. Third-party directories list a `DeepSeekBot` token and disagree about whether it is ever sent | A `browser-like` or `unknown` hit, attributed by time only |
| **Grok** (xAI) | No crawler documentation found. The API docs describe a web search tool, but give no user agent or IP ranges for it. Third-party directories report browser user agents; not verified here | Same: a hit that says nothing about who sent it |

Three changes make round 2 answerable. The first is instrument work, done
before any round runs.

**1. One secret URL per assistant.** For an agent that does not declare
itself, the URL is the identity. Each assistant gets its own probe,
`/lab/p-<24 hex>`, where the hex is `HMAC-SHA256(LAB_PROBE_CONTROL_SLUG,
"probe:<name>")` truncated, for `gemini`, `deepseek`, `grok` and `owner`
(the owner's pre-flight check). The derived slugs are computed at request time
and never enter a tracked file, for the reason §4.6 gives. A request on the
Grok probe can only come from something that received the Grok URL, whatever
it claims, whenever it arrives, and however many times. Attribution stops
depending on the time window, which §4.6 needed and which a delayed or
repeated fetch would break. Codes are `HMAC(probe slug, round : kind)`, as in
§4.6, so each probe has its own codes. The §4.6 URL keeps working, as probe
`h15`.

**2. Identity parameters, on control paths only.** A secret probe page is the
one place where recording the raw request shape costs nothing in privacy:
only the assistants under test and the owner have the address. Everywhere else
§2.3 is unchanged. On `/lab/<probe>` and `/lab/<probe>/c`, `ai_crawler_hit`
also carries:

| Parameter | Values | Why |
|---|---|---|
| `lab_probe` | `h15` / `gemini` / `deepseek` / `grok` / `owner` (H17 adds `chatgpt`, `claude`, `grok2`) | The attribution. It also lets every query leave `page_path` out, so exports carry no slug and can be summarised in the repository |
| `lab_round` | `00`–`999`, from `?r=` | Joins a hit to a round without the time dimension |
| `lab_endpoint` | `page` / `js` | `js` is the `/c` fetch: JavaScript ran |
| `lab_ua_1`, `lab_ua_2` | the `User-Agent`, characters 1–100 and 101–200 | GA4 caps a parameter value at 100 characters, and a Chrome user agent is longer. The raw user agent is the answer to "does it declare itself" |
| `lab_accept` | the `Accept` header, first 100 characters, or `(none)` | §2.2: `*/*` against a browser's `text/html,…` |
| `lab_accept_lang` | the `Accept-Language` header, first 100 characters, or `(none)` | §2.2: a browser always sends it, a bare HTTP client rarely does |
| `lab_ip_owner` | the published feed containing the address, e.g. `google-user-triggered-agents`, `openai-chatgpt-user`, or `none`; `unknown` when a feed could not be read and none matched | Identity by address, **whatever the user agent says**. Until now only a declared token triggered an IP check, which is exactly the case an undeclared agent never hits |
| `lab_country` | Vercel's `x-vercel-ip-country` | Where the fetch left from. A country, not an address |
| `lab_hit` | UTC time to the second + 4 random hex, e.g. `2026-09-28T14:05:09Z-a3f9` | Added 2026-09-28, after round 30: a row key (GA4 has none, so tables could not be joined per request) and the time to the second (Explore stops at the hour). Carries nothing from the request |
| `lab_fetch_mode` | `<Sec-Fetch-Mode>/<Sec-Fetch-Dest>`, or `(none)` | Added 2026-09-28 for H17 (§4.8): tells a script's `fetch()` of `/c` (`cors/empty`) from a tool opening the URL (`navigate/document` or `(none)`) |

The address itself still never leaves the server. `lab_ip_owner` is computed
the way `verified-ip` is, in memory, against every feed in §5 plus Google's
five published files (the three user-triggered ones, special crawlers, and
common crawlers, which carry Googlebot). Since diagnostic B (2026-09-30) it
also checks, last, Google's two network-wide lists: `cloud.json`, labelled
`google-cloud` (a Google Cloud customer range, so any tenant), and `goog.json`,
labelled `google-owned` (Google's own network, which by Google's rule is
`goog.json` minus `cloud.json`).

**3. `Google-Agent` joins the registry** as a `user-triggered` agent with its
published file, so a Gemini fetch that declares it gets `bot_name` and a
verdict on every page, not only on the probe. Like the other allowed agents,
it gets a named robots.txt group that repeats the `*` group's `Disallow`
lines. Google documents that user-triggered fetchers ignore robots.txt, so the
group changes no crawl behaviour; it is there because the registry is the
single source for policy and telemetry.

**Rounds.** Protocol and records in
[`lab-control-rounds.md`](lab-control-rounds.md) (round 2). Hypothesis: H16 in
[`experiment-log.md`](experiment-log.md). All round-2 traffic is synthetic and
is excluded from every other hypothesis by path, like §4.6's.

**Wording rule for the write-up (§7).** "Grok hides its crawler" is the
question, not a finding. What a round can establish is narrower: the request
that fetched the Grok URL declared or did not declare a vendor token, came or
did not come from a published range, and had or did not have a browser's
request shape. A missing token from a vendor that publishes nothing is
**undeclared**, not concealed, unless the request also claims to be something
else (for example a browser user agent with no browser headers). Then the
write-up says that, and only that.

### 4.8 Positive control, round 3 — does a hint change what an assistant reads? [designed 2026-09-28]

> **Run 2026-10-02, closed 2026-10-04.**
>
> - **The location hint alone changed nothing** that reached the server. ChatGPT, Claude and Gemini read the same server text as before. DeepSeek still lost the value its own render fetched. Grok, which renders anyway, found everything.
> - **The direct address changed what ChatGPT (Go) and Claude (Pro) delivered.** Both opened the JSON and reported it, 3/3. DeepSeek did the same and delivered 3/3.
> - **Gemini fetched the JSON 3/3 and said 3/3 it could not.**
> - **0 wrong codes in 120.**
> - **Grok's renderer runs in a Google Cloud customer range.**
>
> Verdicts in [`experiment-log.md`](experiment-log.md) (H17); records in [`lab-control-rounds.md`](lab-control-rounds.md).

Rounds 1 and 2 measured each assistant's **default**: a neutral prompt, and
whatever its fetch tool did with the page. They cannot tell "the tool cannot
reach this data" from "the assistant does not go after it". Round 3, the
owner's question, tells the assistant where the data is and watches what
changes. It runs after H16 is closed and its diagnostics are done.

**Three prompt conditions**, the page and the request for the codes unchanged:

| Condition | What the prompt adds | What it separates |
|---|---|---|
| 0, neutral | nothing: the prompt of rounds 1 and 2, whose results are the baseline | the default |
| 1, location hint | the `LD-` code is inside the page's JSON-LD block, and the `JS-` code appears only after the page's JavaScript runs and fetches it | whether knowing *where* makes the assistant read the raw HTML or wait for JavaScript |
| 2, explicit address | condition 1, plus the direct URL of the JSON endpoint, `/lab/<probe>/c?r=NN` | "cannot execute JavaScript" from "does not fetch the data". Any assistant that fetches URLs can read that JSON; one that does not fetch it is limited by policy or product, not by rendering |

**Five assistants**: ChatGPT, Claude, Gemini, DeepSeek and Grok, each on its
own derived probe (`chatgpt` and `claude` join the probe list, so the URL is
the identity for all five). Perplexity is left out: on the free plan it never
fetched in round 1, so a hint has nothing to act on. *Amended 2026-09-30,
before any round:* Grok runs on a new probe, `grok2`. Diagnostic A sent the
`grok` URL to ChatGPT, so from then on a hit there no longer identifies xAI
alone. The old probe stays live for the revisit check.

**What "effort" means here, and how each part is observed:**
- *Requests per round* (server): more page fetches, a direct `/c` fetch or a
  new render, compared with the same assistant's baseline rounds.
- *How `/c` was fetched* (server): a script's `fetch()` sends
  `Sec-Fetch-Mode: cors`; a tool opening the URL sends `navigate` or no
  `Sec-Fetch-*` at all. One new probe-only parameter, `lab_fetch_mode`
  (`<mode>/<dest>`, or `(none)`), records it. It also separates "rendered"
  from "fetched directly" for Grok and DeepSeek.
- *Time and stated effort* (owner): the interface's "thought for N s" or
  equivalent, and any sentence where the assistant says it tried another way.
- *Hallucination under pressure* (answer): a prompt that asserts a code exists
  invites the assistant to produce one. Rounds 1 and 2 had 0 wrong codes in
  120; condition 1 and 2 are the first real test of that.

**The free-plan limit, stated before the rounds.** Every account is on the
free plan. If a hint changes the behaviour, the free plan was not what
prevented it. If nothing changes, "cannot" and "the plan does not allow it"
remain indistinguishable, because separating them needs a paid account of the
same assistant, which this round does not have. The write-up says which of
the two happened and claims nothing beyond it.

**Account memory.** ChatGPT, Gemini and Grok can carry context between
conversations, and a condition-2 hint remembered in a later condition-1 round
would contaminate it. Rounds run with memory or personalisation off, or in a
temporary chat where the product offers one, and the owner records which.

Protocol, prompts and schedule: [`lab-control-rounds.md`](lab-control-rounds.md)
(round 3). Hypothesis: H17 in [`experiment-log.md`](experiment-log.md).

## 5. Identity verification — how a claim becomes an identity

Three independent paths, strongest first. Implemented in
[`crawler-verification.ts`](../src/lib/crawler-verification.ts), Node runtime.

1. **Web Bot Auth (RFC 9421 HTTP Message Signatures)** — a valid Ed25519
   signature against a key served from the agent's own
   `/.well-known/http-message-signatures-directory`. Cryptographic; does not
   depend on the UA at all. Verdict `verified-signature`.
   **What it proves:** the request was signed by whoever controls the domain the
   client names in `Signature-Agent` — anyone can publish keys on their own
   domain. The identity is that domain, so it is recorded as `bot_signer`
   (§9.1); a `verified-signature` without its signer says nothing about who.
   Both header forms are accepted: the Dictionary of draft -05 (2026-03-02,
   `Signature-Agent: agent1="https://…"`, covered as
   `"signature-agent";key="agent1"`, the form Google uses) and the older
   sf-string form. Until 2026-09-13 only the older form verified, and the
   signer was not recorded (see the experiment log).
2. **Vendor-published IP ranges** — the client IP inside a CIDR from the vendor's
   machine-readable feed. Verdict `verified-ip`. Feeds are published by OpenAI
   (GPTBot, OAI-SearchBot, ChatGPT-User), Perplexity (PerplexityBot,
   Perplexity-User), Microsoft (Bingbot), Apple (Applebot), and, added
   2026-09-13, Anthropic and Common Crawl (CCBot). Anthropic publishes one
   combined list for ClaudeBot, Claude-SearchBot and Claude-User, so
   `verified-ip` proves "Anthropic", not which of the three.
3. **Forward-confirmed reverse DNS** — PTR of the client IP ends in the vendor's
   documented suffix **and** the A/AAAA of that hostname resolves back to the
   same IP. Verdict `verified-rdns`. Documented suffixes: `*.search.msn.com`
   (Bingbot), `*.applebot.apple.com` (Applebot), `*.crawl.commoncrawl.org`
   (CCBot, added 2026-09-13).

Two classes need naming because they are findings, not failures:

- **Token-only agents.** `Google-Extended` and `Applebot-Extended` are robots.txt
  *tokens*, not fetching agents — their vendors document that no request ever
  carries them as a UA. A request claiming one is therefore fake **by
  construction**: verdict `impersonated`, evidence `token-only agent never
  fetches`. This is the cheapest sharp verdict in the whole module.
- **Unverifiable vendors.** ByteDance (Bytespider) and Meta (meta-externalagent)
  publish neither ranges, nor rDNS suffixes, nor signatures. (Anthropic and
  Common Crawl were in this list until 2026-09-13; both publish now. Events
  recorded as `unverifiable` before that date keep that verdict.) Traffic claiming
  them is `unverifiable` — **never** `impersonated`, because there is no positive
  source to have failed against. "This vendor cannot be verified by anyone" is
  itself a publishable finding, and a dated one: vendors leave this list.

`impersonated` is only reachable when at least one positive source existed and
the request failed it — and rDNS is tried as a fallback before the verdict, so a
stale CIDR feed alone cannot brand a vendor's new IP as an impersonator if its
PTR still checks out.

The client IP comes from Vercel's `x-real-ip` header, which the platform sets
from the connection — not from `X-Forwarded-For`, whose leftmost hop can be
client-supplied on other platforms. An `impersonated` verdict must not rest on a
header the client can influence.

Known softness, kept on the record: vendors add IPs before feeds update, and the
in-memory feed cache (6h TTL, per serverless instance) can serve stale ranges.
That is why §7 rule 7 exists.

---

## 6. What this experiment cannot establish

Mirrors §4 of [`ai-crawler-policy.md`](ai-crawler-policy.md), and belongs in every
published output.

**"Did the LLM respect the request?" is two questions, and only one is answerable
from a web server.**

**(a) Did the declared agent obey the directive?** Answerable. Per-agent, dated,
first-party. This is what the experiment delivers.

**(b) Did the content stay out of the model?** Not answerable in the negative,
ever, for reasons entirely outside this domain's control:

- Undeclared crawling that cannot be attributed to anyone.
- Third-party mirrors — anyone who copies an article launders it past this
  `robots.txt` completely.
- Corpora already published. Disallowing `CCBot` today does not retract dumps that
  already contain this site.

Absence of evidence of ingestion is not evidence of absence. Any post that implies
otherwise is wrong, including one written here.

---

## 7. Publication rules

The purpose statement in §0 is only real if it constrains output. These are the
constraints:

1. Name an agent **only** with all three of: verified identity, a dated
   first-party observation, and the vendor's own published statement of that
   agent's purpose. Two out of three is not enough.
2. Report the impersonation bucket **separately** and never under the vendor's
   name. "Requests claiming to be X that did not originate from X's published
   ranges" — never "X did Y".
3. Publish counts, dates and definitions. Not adjectives.
4. Label every inferred tier as inferred, in the article body, not in a footnote.
5. Where a vendor has a published position on the behaviour observed, state it
   alongside the observation.
6. Report the falsified hypotheses too. §8 exists so that "the discriminator did
   not work" is a publishable result rather than a quiet deletion.
7. Before publishing any `impersonated` finding, re-verify against a **freshly
   fetched** vendor feed at write-up time, and phrase it as "not within the
   vendor's published ranges as of DATE". A stale feed marking a vendor's new IP
   as an impersonator is this experiment's own most likely false accusation, and
   this rule is the fuse.
8. **Never publish a client classification that could identify an individual
   visitor.** Axis C describes populations: no agent-class count below
   path-and-day granularity, and every artifact signal reported with its named
   false-positive population attached (Brave 1.93 de-identifies GPU strings;
   Chromium v144 deprecated the SwiftShader fallback; corporate proxies strip
   headers). A privacy-conscious human read as a bot is the same class of error
   as a vendor named as an impersonator on a stale feed.
9. **Every signal carries the date it was last validated.** Not as bookkeeping:
   the canonical CDP signal was published in June 2024 and killed by two V8
   commits in May 2025 (§2.4). Any efficacy figure in this field is worth
   months, so an undated one is worth nothing.
10. **Every channel-attribution claim states whether that channel's slug was
    ever in a tracked file, and reports the repository canary's count beside
    it** (§4.5). For traps A and B the answer is yes and cannot be changed, so
    any adoption claim about them carries the confound explicitly. Reporting a
    channel attribution while knowing the slug is public on GitHub would be the
    same error class as reporting an `impersonated` verdict from a stale feed.

---

## 8. Hypotheses on the record

Per CLAUDE.md §7.3, recorded before the results are known. Windows start on merge,
not on the 2026-07-25 policy ship date, and the synthetic hits documented in
[`measurement-plan.md`](measurement-plan.md) are excluded from all of them.

> **All six are resolved as of 2026-09-20** — window 2026-07-25 → 2026-09-20,
> 57 days. **H2 confirmed** (a verified, training-documented agent fetched three
> disallowed paths on 2026-07-30, having never fetched `/robots.txt` in the
> window, so not deliberate disregard); **H3 confirmed** (62× more distinct
> networks undeclared than declared-and-disallowed); **H1 and H4 falsified**;
> **H6 sustained** on nine reads of `/llms.txt`, an exposure too small to bound
> anything usefully; **H5 inconclusive** and underpowered by roughly 10×. The
> numbers, the exact bounds and the qualifiers live in
> [`experiment-log.md`](experiment-log.md); this table is kept as registered.

| # | Hypothesis | Window | Falsified if |
|---|---|---|---|
| H1 | Trap A receives ≥1 hit from a `net_id` that also fetched `/robots.txt` within the preceding 24h | 90d | Zero correlated trap hits |
| H2 | ≥1 agent whose vendor documents it as training-purpose fetches a `Disallow`ed article path, with identity verified | 90d | No verified disallowed fetch |
| H3 | The undeclared-crawler bucket (Axis A `high`, no AI UA) is **larger** than the declared-disallowed bucket — i.e. a UA-based policy addresses a minority of the automated traffic | 90d | Declared traffic dominates |
| H4 | Conditional requests (`req_conditional`) come predominantly from agents documented as retrieval; their presence discriminates documented purpose | 90d | Presence is flat across documented purposes |
| H5 | **Re-opened 2026-09-14** (the ≈2026-08-19 bump never shipped; see experiment-log). After the `dateModified` bump on `/blog/inp-nextjs`, verified retrieval-documented agents make a larger share of their fetches of the article in the 14 days after deploy than they do, pooled, on four control articles whose lastmod did not move. The original retrieval-vs-training contrast is dropped: training agents are `Disallow: /`, so their rate is zero by policy, not by freshness | 14d before vs 14d after deploy | Target's post-deploy share ≤ the controls' (inconclusive below 5 target fetches) |
| H6 | Trap B receives zero hits — consistent with the existing 90-day prediction that nothing fetches `/llms.txt` unprompted, extended to its stronger form (nothing *follows* it) | 90d | ≥1 non-synthetic Trap B hit |

H3 is the one I most expect to be uncomfortable, and the most useful either way:
if it holds, the per-agent policy shipped on 2026-07-25 is addressing the smaller
half of the problem, and this site should say so about its own work.

---

## 9. Implementation

### 9.1 `ai_crawler_hit` — scope change and new parameters

Documented here and in [`measurement-plan.md`](measurement-plan.md) **before**
implementation, per CLAUDE.md §7.2. Register each as an event-scoped custom
dimension in the crawler property or it stays invisible outside Realtime.

**Scope change:** the event now fires for every request the proxy matcher passes
(documents, `/robots.txt`, `/sitemap.xml`, `/llms.txt`, `/feed.xml`, the traps) —
not only declared AI UAs. `ua_class` is what keeps the buckets separable.

**Excluded since 2026-09-13: Next.js RSC requests.** A real browser prefetches
every visible link with `rsc: 1` / `next-router-prefetch` requests that do not
accept `text/html`, and navigates client-side the same way. They are not
document fetches, but until 2026-09-13 they reached the proxy and were counted as
`ua_class: unknown` — human browsing inside the non-browser bucket. The matcher
now skips any request carrying either header. For data recorded before that
date, the non-browser bucket is `has_sec_fetch = false`, never
`ua_class = unknown`. A crawler could send `rsc: 1` to stay out of the count;
that trade is accepted, because no crawler needs the RSC payload.

| Parameter | Values | Why |
|---|---|---|
| `ua_class` | `declared-ai` / `browser-like` / `unknown` | H3 — counts the population the current policy cannot address |
| `bot_verified` | `verified-ip` / `verified-signature` / `verified-rdns` / `impersonated` / `unverifiable` / `unknown-agent` | Gates every attribution. Only computed for `declared-ai` or signed requests |
| `bot_signer` | hostname from `Signature-Agent` (e.g. `chatgpt.com`) | The identity a `verified-signature` proves (§5). Sent only with that verdict. Added 2026-09-13 |
| `req_conditional` | `true` / `false` | H4 |
| `has_sec_fetch` | `true` / `false` | Axis A. Since 2026-10-07 `true` requires both `Sec-Fetch-Mode` and `Sec-Fetch-Dest`; before, `Sec-Fetch-Mode` alone, which Node's native `fetch` sends (experiment-log, 2026-10-07) |
| `net_id` | salted truncated /24 (v4) or /48 (v6) hash, monthly salt | Correlation without identification (§2.3) |
| `is_trap` | `true` / `false` | §4 |
| `trap_channel` | `robots` / `llms` | Which discovery vector produced the hit (§4). Absent off-trap |

`resp_status` from the original design is **deferred** — see §3.2. The volume
guard is the existing matcher: `/_next/static/*` and every asset extension never
reach the proxy, so quota is bounded by document traffic, which on this domain is
small.

### 9.2 Runtime

`crawler-verification.ts` requires the **Node runtime**, not Edge: WebCrypto
Ed25519 (Web Bot Auth), `node:dns/promises` (FCrDNS) and `Buffer` are unavailable
in the Vercel Edge Runtime. In Next.js 16 the Proxy file **always runs on
Node.js** — declaring `runtime` in its config is a build error — so the
requirement is satisfied by construction. It stays on the record because if
this file ever moves back to an Edge middleware, the failure would be
invisible — "no signature ever verifies" — the same class of silent failure as
the User-Agent forwarding trap already documented in
[`measurement-plan.md`](measurement-plan.md).

Verification work is gated: it runs only for `declared-ai` UAs or requests
carrying signature headers, inside `event.waitUntil`, with hard timeouts, and its
failure can never fail the request.

**Coherence is observation, not verification, and the gate above does not cover
it.** The cross-layer vector (§2.6) is computed for **every** request the
matcher passes, including `browser-like` traffic. That is not a loosening of the
rule: the rule exists because verification costs a DNS lookup or a vendor feed
fetch and makes an identity claim about a named company. The vector does
neither — pure header arithmetic, no network, no name. The two are recorded
separately here because a reader who knows only the §9.2 sentence will
otherwise read the vector as a violation of it.

The `Signature-Input` header is parsed with the `structured-headers` package
(spec-correct RFC 8941 Structured Field Values), not a regex.

### 9.3 Tests

Following the existing split — unit tests pin logic, Playwright asserts the served
artifact:

- `src/lib/crawler-verification.test.ts`: CIDR matching v4 and v6 including
  boundary addresses; the verdict matrix — in particular that a vendor with no
  published feed must **never** be reported as impersonation, and that token-only
  claims always are; expired-signature rejection; fail-safe when a vendor feed is
  unreachable.
- `src/lib/net-id.test.ts`: determinism within a month, rotation across months,
  v4 /24 vs v6 /48 truncation, disabled without the secret.
- `tests/seo/traps.spec.ts`: Trap A present in `/robots.txt` as a `Disallow` and
  absent from `/llms.txt`; Trap B present in `/llms.txt` and absent from
  `/robots.txt`; both absent from `/sitemap.xml`; both return `noindex` in the
  meta tag and the `X-Robots-Tag` header.

A trap accidentally added to the sitemap is the failure that would void the
experiment without any visible symptom. That is what the Playwright assertion is
for.

---

## 10. Verify it

```bash
npm test
```

```bash
npm run test:seo
```

The traps are declared but unreachable through any published surface:

```bash
curl -s http://localhost:3100/robots.txt | grep trap-r
curl -s http://localhost:3100/llms.txt | grep trap-l
curl -s http://localhost:3100/sitemap.xml | grep -c lab/trap   # must print 0
curl -sI http://localhost:3100/lab/trap-r-7fk3q9zj | grep -i x-robots-tag
```

Verification verdicts, against production:

```bash
# A real vendor range → verified-ip (or impersonated, since curl is not GPTBot)
curl -s -A "GPTBot/1.3" https://seotecnico.dev.br/blog/inp-nextjs -o /dev/null -w '%{http_code}\n'

# A vendor with no published feed → unverifiable, never "impersonated"
# (CCBot served this example until 2026-09-13; Common Crawl publishes ranges now)
curl -s -A "Bytespider" https://seotecnico.dev.br/blog/inp-nextjs -o /dev/null -w '%{http_code}\n'
```

Both produce `ai_crawler_hit` events. **Both are synthetic** and must be excluded
from every window in §8 by timestamp, exactly as the four hits of 2026-07-25 are.

---

## 11. Rows for `experiment-log.md`

Pasted on merge, with the ship date filled in — see
[`experiment-log.md`](experiment-log.md).

---

## 12. Countermeasures considered and rejected, with citations

Recorded because what was deliberately not built is part of the method, and
because each of these is proposed to site owners regularly.

- **Proof-of-work challenges.** Controlled honeysite measurement (arXiv
  2606.30119, 2026) found that a leading PoW gate blocked cURL, wget and scrapy
  and blocked **none** of three browser-automation frameworks nor any of six
  web agents. Independent analysis a year earlier put the attacker cost of
  mining tokens for every known deployment at roughly six minutes of CPU on a
  free-tier VM. It taxes the cheap HTTP tier, which is real, and it taxes weak
  hardware regressively, which is the part that disqualifies it here. The
  flagship project itself has since become a graded-response gate rather than a
  PoW gate.
- **Tarpits, content degradation and poisoning.** Already rejected in §4.2 on
  cost and brand grounds. The stronger reason arrived in February 2026, when
  Google and Bing both indicated that maintaining crawler-specific content
  variants is **cloaking**. For a domain whose entire argument is technical SEO,
  that is not a trade-off, it is a disqualification.
- **IP blocking and IP reputation.** F1 0.540 as a standalone layer (arXiv
  2606.30119). Population measurement over four billion sessions (GreyNoise,
  2026-04-02) found a median of one session per address, with 78% of
  residential addresses seen at most twice before rotating — a reputation feed
  is late by construction, not by coverage. Demoted to an input of weight,
  which is what §3.1 signal 3 already is, with its false positive named.
- **Paid access / the 402 route.** A real third state between 200 and 403, with
  neutral governance since 2026, and no adoption data, a competing protocol, and
  a waitlist. Worth watching, not adopting. Re-evaluate when adoption numbers
  or native platform support exist.

## 13. Supply-side shocks — a standing control on every before/after

The two largest measured drops in scraping traffic during 2026 were not caused
by any countermeasure installed on any website. They followed law-enforcement
and vendor takedowns of residential proxy supply: one on 2026-01-28, another on
2026-07-02 in coordination with the FBI and a network operator. A site operator
on a public thread reported roughly −50% on one date and −30% on the other, the
second matching the takedown exactly.

The consequence for this repo is a rule, not a caveat. **Before attributing any
traffic delta to a change made here, check for a dated external event** — an
enforcement action against proxy supply, or a platform-side change at Google,
Bing or Vercel. An unexplained step change of tens of percent is more likely
exogenous than caused by a configuration on one small domain.

This is the error the field is making in public, and it is cheap to avoid: the
check is one row in [`experiment-log.md`](experiment-log.md) per analysis, and
its absence is what turns a coincidence into a published causal claim.
