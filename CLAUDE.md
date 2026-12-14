# CLAUDE.md — Project Reference

> This file is the single source of truth for this project. Read it fully before
> writing or modifying any code. Every implementation decision should be checked
> against the objectives and conventions defined here.

---

## 1. What this project is

A **live, public technical SEO laboratory**: a Portuguese-first content site +
free web tools focused on **technical SEO for developers who build modern
websites**, with Next.js as the reference implementation, built to
rank organically on Google and to serve as a verifiable portfolio piece for
Technical SEO Specialist job applications.

The site itself is the experiment. The repository, the measurement plan, and
the documented before/after results are the portfolio artifact.

**Name / domain:** **SEO Técnico** — `seotecnico.dev.br`
**Niche:** Technical SEO for developers who build modern websites (React,
Next.js and equivalent stacks), with Next.js as the reference implementation.
The differentiator is the method: public lab, experiments registered before
their data and closed before anything is published about them, open code,
measurement on this domain. Portuguese-first, with selected pages in
English under `/en` using hreflang. *Widened from "Next.js developers" on
2026-10-04 (owner decision): what the lab measures is a property of the HTML a
server delivers, not of one framework, and Next.js-only queries in pt-BR carry
almost no demand (288 Brazilian impressions for the whole site in three
months, `docs/research/2026-09-13-page-creation.md`).*

**Branding rules:**
- Display brand: "SEO Técnico" (with accent, title case) — used in logo, OG
  images, and `WebSite` JSON-LD `name`. The bare `seotecnico` form is used
  only for handles/repo names.
- English-facing pages (`/en/*`) and the GitHub README lead with the author's
  personal name ("by Nalpi — technical SEO engineer" style), since the brand
  name is Portuguese. Author byline + `Person` schema on every article (E-E-A-T).
- Note on exact-match domain: it gives no ranking bonus, only a small CTR
  advantage — and it raises the quality bar. Thin content on an exact-match
  domain pattern-matches to spam. Never publish filler articles.

---

## 2. Why this project exists (the reason)

- Certifications (GA4, GTM) prove theory. This project proves **execution**:
  a real domain, real Google Search Console data, real analytics implementation.
- The owner is a web developer (PHP, Next.js, Python) transitioning into
  Technical SEO roles. The strongest possible narrative is:
  *"developer who implements his own SEO fixes and measures them with
  statistical rigor."*
- Existing personal tooling (`local-seo-toolkit`, `gsc-monitor`,
  `ai-search-monitor`, `nextjs-cwv-toolkit`, `experimento.py`) needs a live
  target to be dogfooded against. This site is that target.

---

## 3. Objectives (measurable)

| # | Objective | How it's measured | Target window |
|---|-----------|-------------------|---------------|
| O1 | Get the site indexed and appearing in Google | GSC: pages indexed, first impressions | Week 1–2 |
| O2 | Rank for long-tail Portuguese queries (positions 1–20) | GSC queries report (manual exports; `gsc-monitor` not running, §7.3) | Month 2–4 |
| O3 | Fully working GTM → GA4 pipeline with documented events | DebugView validation + measurement plan doc | Week 1 |
| O4 | Perfect technical SEO baseline (CWV green, valid structured data, clean crawl) | Lighthouse CI, Rich Results Test, Screaming Frog crawl | Week 1–2 |
| O5 | At least one free tool page attracting usage + backlinks | GA4 key events; Ahrefs/GSC links report | Month 1–3 |
| O6 | Documented before/after SEO experiment with confidence tiers | `experimento.py` methodology, published case study | Month 3+ |
| O7 | AEO/GEO: get cited by at least one AI search engine | `ai-search-monitor` tracking (not running, §7.3) | Month 3+ |
| O8 | The way the site is built is public and checkable: AI use is disclosed, and every number about the project's history prints the command that reproduces it | `/projeto` entries (§5.4), each linking a versioned artifact | Month 4+ |

If a proposed feature does not serve one of these objectives, do not build it.

---

## 4. Tech stack & infrastructure

- **Framework:** Next.js (App Router, latest stable), TypeScript.
- **Styling:** Tailwind CSS.
- **Content:** MDX files committed to the repo (`/content`). No CMS.
- **Hosting:** Vercel (Hobby plan). Deploys from `main` via Git.
- **Domain:** `seotecnico.dev.br` (registered at registro.br). DNS pointed to
  Vercel; GSC verified via DNS record at the domain-property level (covers
  all subdomains/protocols).
- **Analytics:** GA4 via GTM (web container). Consent Mode v2 + LGPD banner.
- **Testing:** Vitest (unit), Playwright (SEO regression), Lighthouse CI (performance budgets in GitHub Actions).
- **Repo:** Public on GitHub. README in English telling the full story.

Total recurring cost target: domain only (~R$40/year).

---

## 5. Site architecture

### 5.1 Route map

```
/                               → Home (positioning + latest content + tools)
/blog                           → Article index
/blog/[slug]                    → Articles (MDX)
/guia/seo-tecnico-nextjs        → PILLAR PAGE (the cornerstone)
/ferramentas                    → Tools index
/ferramentas/gerador-json-ld    → Tool 1: JSON-LD generator
/ferramentas/validador-meta-tags→ Tool 2: meta tag preview/validator
/ferramentas/checador-cwv       → Tool 3: CWV quick check (CrUX API)
/sobre                          → About / credentials / contact
/design                         → Design colophon (visual system rationale; pair of /en/design)
/projeto                        → Project section index (§5.4; pair of /en/project)
/projeto/[slug]                 → Project entries (MDX, content/projeto)
/en/...                         → Selected English versions (hreflang pairs)
sitemap.xml                     → via app/sitemap.ts (dynamic)
robots.txt                      → via app/robots.ts
```

### 5.2 Topic cluster (pillar + spokes)

Content follows three layers:
1. **Generic hubs and lab articles:** title without a framework; a closing
   "No Next.js" section carries the real implementation from this repo.
2. **Next.js implementation spokes:** framework in the title.
3. **Next.js long-tail.**

Examples in other stacks (React with Vite, WordPress, PHP) are marked as
illustrative. Claims about them stay at the mechanism level (§10, claims
policy) until measured. The no-hypothetical-production-code rule still
applies. A generic page and a Next.js spoke never share an equivalent
`primaryQuery`, and no published slug is renamed for this.

**Pillar:** *Guia completo de SEO técnico para Next.js* — long, canonical,
internally links to every spoke; every spoke links back to it.

**Spoke articles (initial batch, one long-tail query each):**

1. Metadata API do Next.js: guia prático (title, canonical, OG)
2. Como implementar JSON-LD no Next.js (App Router)
3. sitemap.ts e robots.ts: sitemaps dinâmicos no Next.js
4. SSR vs SSG vs ISR: o que o Googlebot enxerga
5. Core Web Vitals no Next.js: otimizando LCP
6. INP no Next.js: como diagnosticar e corrigir
7. next/image e SEO: boas práticas
8. Hreflang no Next.js: site bilíngue passo a passo
9. Redirects e canonicals no Next.js (next.config vs middleware)
10. Como rastrear SPA/Next.js no GTM (history change, virtual pageviews)

Rule: each spoke targets ONE primary query, answers it directly in the first
paragraph (AEO pattern), and includes at least one original statistic, code
sample, or measurement.

**Original-data content (link magnets, produced later):**
- Benchmark: Core Web Vitals de N e-commerces brasileiros (CrUX API batch)
- Estado do SEO técnico em sites Next.js brasileiros

### 5.3 Tools (conversion drivers + link magnets)

Each tool page = client component for the tool UI + server-rendered
explanatory content below it (the content is what ranks; the tool is what
gets linked and used).

| Tool | Source of logic | GA4 key event |
|------|-----------------|---------------|
| Gerador de JSON-LD | new (form → schema.org output) | `tool_generate_jsonld` |
| Validador de meta tags | port from Python toolkit | `tool_validate_meta` |
| Checador de CWV | CrUX API (free, key required — free quota) | `tool_check_cwv` |

Tools must work without login. No stored user data (LGPD simplicity).

### 5.4 Project section (documentation of the project itself)

Entries document how this site is built and run: decisions, methods,
tooling, processes (including how AI is used), postmortems. Since 2026-10-26
(owner decision; `docs/archive/project-section.md` and its review).

- **Scope:** this project only. No personal subjects (§13).
- **Evidence:** every entry links at least one versioned artifact (commit,
  PR, file in `docs/`). A number about the project's history prints the
  command that reproduces it, and the commit it was measured at.
- **Claims policy** (§10) applies unchanged.
- **Surfaces:** sitemap, hreflang pairs, on-site search, `llms.txt` (under its
  own heading). Not in `/blog`, related articles or the RSS feed: the blog's
  topical cluster stays clean.
- **Frontmatter:** the article schema (§10) without `category`.
  `primaryQuery` is the honest question the entry answers; search demand is
  not required.
- **Bilingual:** like articles, every entry ships PT + EN in the same PR.
- **Reachable** from `/sobre`, `/en/about` and the footer's "Projeto" /
  "Project" column, whose title links the index (§6, no orphans). `/design`
  is listed on the index as a hand-written entry.
- **Procedure:** the `content-page` skill (`.claude/skills/content-page/`).

What each page about the site is for, so entries do not drift into each other:

| Page | Answers | Changes |
|---|---|---|
| `/sobre`, `/en/about` | who runs it and what the site is | rarely |
| `/laboratorio`, `/en/lab` | what was measured, and the method of each experiment | per experiment |
| `/en/case-studies` | results, told for a hiring reader | per case |
| `/projeto`, `/en/project` | how the site is built and run | per entry |

---

## 6. SEO requirements (non-negotiable, apply to EVERY page)

- Unique `<title>` (≤60 chars) and meta description (≤155 chars) via Metadata API.
- Self-referencing canonical on every page.
- Exactly one `<h1>`; logical heading hierarchy.
- JSON-LD on every page type:
  - Articles → `Article` + `BreadcrumbList` (+ `FAQPage` when applicable)
  - Tools → `SoftwareApplication` + `BreadcrumbList`
  - Home → `WebSite` + `Person` (author entity)
- `hreflang` pairs for PT/EN pages (including `x-default`).
- OG image per page via `next/og` (dynamic generation).
- All pages statically generated (SSG/ISR) unless a tool requires otherwise.
- Internal links: every spoke ↔ pillar; every article links to ≥1 tool.
  Generic hubs (§5.2, layer 1) link the Next.js pillar as the reference
  implementation until a generic pillar exists; creating one is a separate
  decision.
- Images: `next/image`, explicit dimensions, descriptive `alt` in page language.
- No orphan pages: everything reachable within 3 clicks from home.

**Performance budgets (enforced by Lighthouse CI):**
- Performance ≥ 95, LCP < 2.0s, CLS < 0.05, INP < 200ms (lab TBT proxy).
- Build fails if budgets regress.
- Timings are the median of 5 runs, on pull requests only, never against
  production. The budgets measure the site's own code (gtm.js blocked);
  alongside them, deterministic ceilings that do not move with runner CPU:
  first-party script bytes, font files, zero stylesheet requests, DOM ≤ 1400.
- GTM's cost is measured next to the budgets, not inside them: a separate
  job runs three URLs with GTM (GA4 beacons blocked), reports its timings as
  warnings and blocks only on third-party bytes. On a typical runner GTM +
  gtag.js add ~+200ms TBT (2026-09-23) — an open item, not an accepted cost.
  Values and rationale in `lighthouserc.js`.
- These are **lab** budgets, deliberately stricter than Google's **field**
  thresholds (LCP 2.5s / INP 200ms / CLS 0.1 at p75 of CrUX). Lab runs one
  emulated device on one emulated network; the field p75 includes the slow
  tail. The gap is headroom, not a disagreement with the published threshold —
  a page at 2.4s in lab has no margin left for real users. Never "relax" a lab
  budget to match a field threshold: the published articles teach 2.5s as the
  field number, and that stays correct.

---

## 7. Analytics & measurement plan

### 7.1 Stack

GTM web container → GA4. All tags fire through GTM; **no hardcoded gtag**.
Consent Mode v2: default denied; banner grants `analytics_storage`.
LGPD-compliant: banner in Portuguese, reject as easy as accept.

### 7.2 Event documentation (measurement plan)

Maintained in `/docs/measurement-plan.md`. Every event MUST be documented
there BEFORE being implemented. Schema per event:

```
| Event name | Description | Trigger (GTM) | Parameters | GA4 key event? |
```

**Initial events:**

| Event | Trigger | Parameters | Key event |
|-------|---------|------------|-----------|
| `page_view` | History change (SPA) | default | no |
| `tool_generate_jsonld` | dataLayer.push on generate | `schema_type` | yes |
| `tool_validate_meta` | dataLayer.push on validate | `issues_found` | yes |
| `tool_check_cwv` | dataLayer.push on check | `lcp_bucket` | yes |
| `article_read` | element visibility (end of article) | `article_slug` | no |
| `outbound_click` | link click (external) | `link_domain` | no |
| `scroll_depth` | 25/50/75/90% | `percent` | no |

All custom events pushed via a typed `dataLayer` helper in
`/lib/analytics.ts` — never raw `window.dataLayer.push` scattered in components.

### 7.3 External measurement (dogfooding own tools)

- `gsc-monitor`: weekly indexing + query snapshots. **Not running:** this
  project has no Search Console API access (the only credentials belong to
  another account, which this project does not use), so the toolkit has never
  run against this site. Search Console data comes from manual exports, dated
  in the file that records them (owner, 2026-10-26).
- `nextjs-cwv-toolkit`: CrUX/PSI time series into SQLite. **Not running:** the
  toolkit has never run against this site (owner, 2026-10-26). Field data in
  the repository comes from dated one-off queries (CrUX through Tool 3's
  endpoint, `docs/baseline/`); lab data from Lighthouse CI and
  `scripts/baseline-lighthouse.mjs`. There is no time series.
- `experimento.py`: before/after deltas with confidence tiers for every
  deliberate SEO change. Changes are logged in `/docs/experiment-log.md`
  (date, change, hypothesis or "No prediction", result).
- `ai-search-monitor`: monthly AEO citation checks. **Not running:** the
  toolkit has never run against this site (owner, 2026-10-26), so no AEO
  citation check has been made with it.
- **Power before registration.** Every hypothesis in the log states, next to
  its window, the smallest effect or count that window can detect given the
  traffic already observed. This domain's human traffic cannot power a
  per-visitor test (a pilot hypothesis needed 10× the fetches the domain gets),
  so prefer units with volume: agent requests, lab runs, public datasets
  (CrUX, HTTP Archive), dated prompts to AI assistants. Rule since 2026-09-25.
- **Nothing pending at publication** (owner, 2026-11-15). A page publishes
  only finished work: the research, the measurement and any experiment it
  reports are closed, with their verdict written, before the PR opens. Its
  log row records the publication as a fact (date, deploy, PR, indexing
  request) with "No prediction" and a result, never `pending` and never a
  window that closes after the merge. Registering a hypothesis before its
  data still applies, but only to lab experiments, and the experiment closes
  before an article about it ships. A document never keeps an open owner
  checklist after its PR merges: an owner action that cannot be done in the
  PR goes to the single list in `docs/README.md`, and nowhere else.

### 7.4 ZOOT (AI-crawler telemetry, owner decision 2026-12-13)

`src/proxy.ts` also reports requests that declare an AI agent to ZOOT, the
owner's own measurement service (private repository `Alf4kill/zoot`, running
on Cloudflare's free plan). It is not a paid service and not a database of
visitors, so it does not conflict with §13; this paragraph is the explicit
exception that §13 and §7 need.

- **Only requests whose User-Agent declares a catalogue AI agent** go to
  ZOOT. Browsers and other traffic never do. No cookie is read or set.
- **Fields:** the closed list in ZOOT's `HIT_EVENT_FIELDS`: time, host, path
  (no query string; `utm_source` alone), method, User-Agent, agent id,
  verification level, `Accept`, `Signature-Agent`, the Referer's host only,
  and the client network as a /24 (IPv4) or /48 (IPv6) prefix.
- **Full IP only at levels 3 and 4:** the address is inside a range the
  vendor itself publishes (ZOOT ADR 0006). It is deleted after 90 days and
  only the prefix stays. Levels 0 to 2 never send the full IP.
- **Secrets:** `ZOOT_INGEST_URL` and `ZOOT_SITE_KEY` (Ed25519 private key)
  live only in Vercel environment variables (§14).
- **Rules live in ZOOT.** A change to what is sent is a ZOOT issue first and
  a PR here second; `/politica-de-privacidade` and `/en/privacy-policy`
  change in the same PR as any change to the fields.

---

## 8. Testing requirements

- **Vitest:** unit tests for `/lib` utilities (analytics helper, schema builders, content parsing).
- **Playwright (SEO regression suite)** — for every route, assert:
  - exactly one `<h1>`
  - `<title>` and meta description present and within length limits
  - self-referencing canonical present
  - JSON-LD present and parses as valid JSON with expected `@type`
  - hreflang pairs consistent (PT ↔ EN both directions)
- **Lighthouse CI:** runs in GitHub Actions on every PR; fails on budget regression.

CI blocks merge on any failure. This is a headline feature of the project:
*"my CI blocks deploys that break SEO."*

---

## 9. Layout & responsiveness conventions

Use the standard container proportions (applied via Tailwind):

- `.container` → 80% width, max 1280px (`w-4/5 max-w-screen-xl mx-auto`)
- `.container-wide` → 80% width, max 1600px
- `.container-xl` → 90% width, max 1600px
- Mobile: 90% width below 768px, 95% below 350px

Keep the design clean, fast, and content-first. No heavy JS libraries for
presentation.

**Visual system: "Swiss retro-futurism", dark by default + light theme.**
Since 2026-09. The full reference — tokens with measured contrast in both
themes, type scale, grid, components, art, rules and the accepted performance
cost — is `docs/design-system.md`; the public rationale is the `/design` page.
Dark is the base (and the theme without JavaScript); light ("warm paper, cold
metal") is `:root[data-theme='light']` in `globals.css` and nothing else. The
inline `ThemeScript` in `<head>` writes `data-theme` before first paint (saved
choice → system preference); `ThemeToggle` stores the choice. Never add a
`dark:` utility or a `prefers-color-scheme` block — `design-rules.test.ts`
fails on them. Code blocks stay dark in both themes (`.theme-dark-island`).

- All colors come from CSS custom properties in `globals.css`. Tailwind consumes
  the `*-rgb` channel triplets via `rgb(var(--x) / <alpha-value>)`, which is what
  keeps opacity modifiers like `bg-primary/10` working. **Never hardcode a hex in
  a component or in `tailwind.config.js`.** The only hex mirror is
  `src/lib/design-tokens.ts` (`colors` = dark, `lightColors` = light, for
  Satori, the favicon and the `/design` contrast tables);
  `design-tokens.test.ts` fails if either drifts from `globals.css`.
- `primary` is text, link, rule and button surface at once — cyan #3ED8C8 in
  dark, teal ink #0A5F59 in light. Text on a solid primary or amber surface is
  `text-on-primary` (graphite in dark, paper in light), never white.
- Text roles: `foreground` (headings), `body` (long reading), `muted` (support),
  `label` (mono labels — **not** on `surface-2`, use `label-code` there),
  `danger` (red text; `shape-danger` and `shape-reference` are shapes only).
  Form controls use `border-gray-control` (3:1); `border-gray` is a
  decorative 1px rule.
- The system forbids rounded corners (only `rounded-full` for the circle
  shape), shadows, decorative gradients, emoji and illustrative icons.
  `tailwind.config.js` removes those utilities and `src/design-rules.test.ts`
  fails the build on any that come back.
- **Art** (`src/components/art/`, registry `src/lib/art.ts`, rules in
  `docs/design-system.md` §10) is the one exception to "no illustration":
  scenes (one trio per blog axis), tool emblems and background marks. Always
  `aria-hidden` inline SVG in token colours (`fill-art-*`, `fill-foreground`…),
  never raster; at most one scene and one central mark per page, never inside
  the article body. New artwork goes through `scripts/art-import.mjs`, which
  fails on any colour without a token.
- The inline SVG diagrams consume `--foreground`, `--background`,
  `--color-accent` and `--color-diagram-*` **as colors, not channels**, so those
  tokens exist in both forms. Never convert them to channel-only: it would
  break every published diagram.
- Contrast is a gate, not a preference: `design-tokens.test.ts` checks the
  palette pairs of both themes, `tests/seo/contrast.spec.ts` measures rendered
  text by role on several routes in both themes, `shiki-theme.test.ts` checks
  every code token and `tests/seo/design.spec.ts` checks every diagram label
  against the shape behind it, in both themes. Measure before changing a color
  pair.
- Fonts (Space Grotesk, IBM Plex Sans, IBM Plex Mono) load with
  `display: 'optional'` and no preload; the measured trade-off is in
  `RootShell.tsx` and `docs/design-system.md` §8. Do not add a preload or a
  fourth family without re-measuring.

**Diagram palette (inline SVGs in articles)** — CSS custom properties defined
in `globals.css`, shared by every cluster's diagrams and screenshot
annotations. Use these tokens (English names, per §10) instead of hardcoded
colors:

- `--color-accent: #E89B3C` — highlight phases / annotation boxes and arrows
- `--color-diagram-phase-a: #1E3A5F` — neutral phase fill (blue)
- `--color-diagram-phase-b: #14432F` — neutral phase fill (green)
- `--color-diagram-axis: #7A8798` — axes, connector lines
- `--color-diagram-on-accent` — label ON a solid `--color-accent` box
  (graphite in both themes; `--background` would turn to paper in light)
- `--color-diagram-accent-text` — label written IN amber (ink amber in light)
- Text inside diagrams uses `--foreground` (≥9:1 on both phases, in both
  themes). `--color-accent` stays #E89B3C in both themes (it is a fill); the
  phases and the axis have light values. Never a fixed hex for text: a
  label that is dark on a light phase disappears on a dark one. Diagrams are
  inline SVG in MDX (real `<text>` labels, crawlable/citable), each with a
  textual mirror (table or paragraph) next to it.

---

## 10. Content conventions

- Site content: Portuguese (pt-BR) primary, with an English version under
  `/en` paired by hreflang. **Every new article ships in both languages in the
  same PR** (owner rule, 2026-10-23); a Portuguese-only article is not
  published.
- The English side is written for an English reader, not transliterated:
  American English, US dates in prose (ISO in tables and logs), the site's
  glossary, and a native read of the English kept separate from the fidelity
  check against the Portuguese. Procedure: the `english-version` skill
  (`.claude/skills/english-version/`), since 2026-10-27, after feedback that
  the English pages read as translated.
- Code identifiers, commits, README, and `/docs`: **English**.
- MDX frontmatter schema (enforced):

```yaml
title:          # ≤60 chars, contains primary query
description:    # ≤155 chars
slug:
datePublished:
dateModified:
primaryQuery:   # the ONE query this page targets
lang: pt-BR | en
translationOf:  # slug of hreflang pair, optional
category:       # blog posts: required, one of lib/categories.ts (no URL is generated)
status:         # optional: em-medicao | fechado | regressao | referencia — only when true
keywords:       # optional list → synonyms for the SITE's search index only
faq:            # optional array → renders FAQPage JSON-LD
tldr:           # optional, ≤300 chars: direct answer, rendered on top and as Article.abstract
basedOn:        # optional list of experiment slugs in the same language collection → isBasedOn
```

- First paragraph must directly answer `primaryQuery` (AEO pattern).
- Every article: ≥1 code sample or original measurement, internal links to
  pillar + ≥1 tool, descriptive anchor text (never "clique aqui").
- `keywords` is **not** meta keywords: nothing reaches the HTML and Google
  never sees it. It feeds the on-site search only, so a reader typing "cwv"
  finds the Core Web Vitals article. It lives in frontmatter because the search
  index is derived from content (`lib/search-index.ts`) — publishing an article
  must never require editing a second file. Aim for ≥3 synonyms/abbreviations.

**Claims policy.** Every claim in published content fits one of three levels:
1. **Mechanism** (directional): follows from how browsers or crawlers process
   HTML. No numbers. Example: "text rendered only after a client-side fetch
   is not in the served HTML".
2. **Conditional:** a context-dependent fix, framed as "if X, then Y".
3. **Magnitude:** any number, rate or size of effect. Requires an actual
   measurement with declared methodology.

No fabricated metrics. No ranking promises. Claims about stacks this site does
not run stay at level 1 until measured.

---

## 11. Build phases (roadmap)

**Phase 0 — Account/property setup (before any code):**
0. Register `seotecnico.dev.br`; claim matching GitHub repo name; create GTM
   container + GA4 property with the final URL; verify domain property in GSC
   via DNS record (do this even before the site exists — history starts now).

**Phase 1 — Foundation (get indexed fast):**
1. Scaffold Next.js + TypeScript + Tailwind + MDX pipeline.
2. Layout, home, `/sobre`, sitemap.ts, robots.ts, metadata defaults.
3. GTM container + Consent Mode v2 + GA4 property + banner.
4. Deploy to Vercel, connect domain, submit to GSC + Bing, request indexing.
5. Playwright SEO suite + Lighthouse CI wired into GitHub Actions.

**Phase 2 — Core content + first tool:**
6. Pillar page + first 4 spoke articles.
7. Tool 1 (JSON-LD generator) + its key event, validated in DebugView.
8. Baseline snapshot: GSC state, CrUX state, full Screaming Frog crawl saved
   to `/docs/baseline/`.

**Phase 3 — Expansion + measurement:**
9. Remaining spokes (2/week), Tools 2–3, English versions + hreflang.
10. Monitoring from manual exports (the toolkits do not run, §7.3); log every
    deliberate change in experiment-log.
11. First deliberate experiment (e.g., FAQ schema on half the articles →
    measure CTR delta with confidence tiers).

**Phase 4 — Authority + case study:**
12. Original-data benchmark article (link magnet).
13. Public case study in repo README + LinkedIn articles.
14. AEO citation tracking report.

Work strictly in phase order. Do not start Phase N+1 features while Phase N
acceptance criteria are unmet.

---

## 12. Definition of done (per page/feature)

A page or feature is DONE only when:
- [ ] Playwright SEO assertions pass for its route
- [ ] Lighthouse CI budgets pass
- [ ] JSON-LD validates in Rich Results Test (spot-check)
- [ ] Any new event is documented in measurement-plan.md AND visible in GA4 DebugView
- [ ] Content follows frontmatter schema and AEO first-paragraph rule
- [ ] Nothing left pending (§7.3): the work it reports is closed and its log
      row has a result
- [ ] Committed with a descriptive English commit message

---

## 13. Out of scope (do NOT build)

- User accounts, logins, databases with personal data (the ZOOT
  telemetry in §7.4 records AI-crawler requests, not visitors)
- Paid services of any kind beyond the domain
- CMS integrations
- Blog content outside the niche: content SEO, link building, general
  marketing, news commentary, and any topic that is not about how machines
  (Googlebot, AI assistants) fetch, render, read or index pages. The single
  exception is the project section (§5.4), and only for entries about this
  project itself.
- Personal subjects, anywhere on the site: career, job search, personal life,
  client work, and opinions that are not about this repository.
- Anything that doesn't map to an objective in section 3

---

## 14. Repository, secrets & content protection (decisions)

**Repository visibility: PUBLIC — by design.** The public repo is the
portfolio artifact (§2). Public means read-only for the world: nobody can
commit without being added as a collaborator; external changes arrive only as
pull requests that the owner reviews and merges manually. If a collaborator
is ever added, enable branch protection on `main` (require PR review).

**Secrets hygiene (non-negotiable):**
- Secrets and API keys live ONLY in Vercel environment variables — never in
  code, never in the repo. `.gitignore` blocks `.env*`; `.env.example`
  documents variable NAMES only.
- Enable GitHub push protection / secret scanning on the repo.
- If a secret ever lands in a commit: rotate the key immediately; do not rely
  on history rewriting.
- No personal email in repo or site. Author contact uses a dedicated site
  email (to be created), set in `site.ts` → `author.email` (rendered only
  when non-empty).

**Licensing (split):**
- Code → MIT (`/LICENSE`).
- Content (`/content`, images, original data visualizations) → all rights
  reserved (`/content/LICENSE.md`). Explicitly NOT covered by MIT.
- Every article/guide page renders a copyright line; the site footer states
  the split.

**Content copy protection — win attribution, don't block copying:**
- NEVER add right-click blockers, copy-disabling JS, or text-as-images: they
  hurt accessibility and SEO and stop nobody.
- The defenses that work: self-referencing canonicals, `Article` JSON-LD with
  `datePublished`/`dateModified`, `Person` author schema, byline and internal
  links inside the content itself, and requesting indexing in GSC immediately
  on publish (first-indexed wins attribution).
- Original charts and OG images carry the domain/brand inside the image.
  Publish aggregated results, not raw datasets.
- Enforcement against scrapers/republishers: DMCA takedown to the copy's
  hosting provider + Google's DMCA form (removes the copy from search).
- Monitoring: Google Alert with a distinctive exact phrase per published
  article; periodic GSC checks for scraped copies.
