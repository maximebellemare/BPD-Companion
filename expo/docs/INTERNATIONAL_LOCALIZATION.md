# International localization release
Baseline: 1.1.19; separate `international-localization` branch. Existing account, subscription product IDs, entitlements, app identifiers, analytics and English release stay unchanged.

## Current scope
29 locale identifiers (English + 28). A release allow-list gates device resolution and selection; the current allow-list remains English only. A catalog being generated is not a release approval.

## Pipeline
1. Run `node scripts/localization/extract.cjs` from Expo (requires installed TypeScript). Source-only extraction covers formal JSON entries, existing inline localization helpers, user-facing fields and raw JSX candidates. The private work directory is ignored by Git.
2. Run `python scripts/localization/batch.py prepare`; inspect estimate / source provenance. Submit only within an authorized cost cap; do not include customer data.
3. Run `python scripts/localization/batch.py status` and `collect` after completion. The batch API may take up to 24 hours. Review all missing/mismatched entries and translation quality; independently check high-risk text and placeholders. Drafts must not be shipped.
4. Materialize explicitly reviewed catalogs with `materialize.py --reviewed <path> --locale <code>` (pass every previously reviewed locale as well). The app resource imports are generated without enabling languages.
5. Wire every reported dynamic expression and raw JSX string; check English-screen equivalence, locale reactivity and UI overflow. Audit source-language leaks, plural forms, date/currency formatting, RTL, localized voice and permission prompts, marketing and legal copy.
6. Independent bilingual review, especially DBT lessons, safety and billing. Verify regional crisis services by country independently of interface language. Existing safety phrase matching primarily covers English/Spanish; implement and test multilingual signal detection, negation, slang and output safeguards before enabling any additional language. Never translate phone numbers by inference.
7. Test full account flow, onboarding, RevenueCat purchases/trials, restore, existing entitlement/data retention, AI safe responses, assistive technology and device layouts. Validate EAS build on each platform and verify direct Meta install reporting. No health details, journal contents, or diagnosis should be sent to ads.
8. Add locale to allow-list only after release gates pass. Localize ASC/Play listing, subscription names and screenshots before launch. Existing English campaign unchanged.

## No perfect-translation claim
Machine translation and structural checks cannot guarantee clinical accuracy, safety, or native phrasing. A fluent reviewer must approve safety-critical content; run QA and track regressions. The old Spanish lesson implementation uses repetitive generated summaries rather than a faithful translation of every section. Replace Spanish lesson text with full source-faithful translations before launch.

## Translation checkpoint (2026-12-28)
- 8,872 extracted source entries (including static candidates, pre-existing bilingual variants, and safety phrase candidates); 28 non-English drafts; 248,416 source/locale pairs, no missing or structurally invalid entries.
- Identifier-locked repair batches have completed. A separate fresh-context machine review was submitted; see review report and validated correction catalogs after retrieval.
- Catalogs use lazy per-locale resource loading and compact static IDs. Production remains gated to English.
- Unresolved source audit: 155 dynamic expressions require classification/wiring; 62 conditional/nested template entries (some overlap) need locale-safe handling, including pluralization. The static candidate count is not a count of distinct lessons or confirmed UI strings.
- Generated safety phrase candidates are **not enabled** until bilingual safety testing. Review emergency guidance in each market, and test direct links and appropriate responses. A device language alone does not establish a user's actual country.
- The existing en-US metadata is stale (includes an optional-free-core claim); reconcile it with the actual current paywall and subscription offer before translating it for store listings.
- Before a release: reconcile every remaining expression, run native reviewer checks, RTL and truncation checks, test paywall/store offer eligibility, validate localized App Store / Play metadata and screenshots, and confirm install attribution does not transmit health data.
- Review reconciliation: an initial review pass reported 1,273 requests with ambiguous or invalid positional corrections; its output is not a release catalog. A second pass, using explicit per-request IDs constrained by JSON schema, is implemented in `review_ids.py`. Preserve original drafts; run `prepare`, `submit` (budget-gated), then `status`/`collect`. Only corrections tied to an exact supplied ID with preserved placeholders can be applied. If `report.json` includes issues, resolve them before materialization.

### Machine-review completion
- Identifier-locked review: 2,212/2,212 completed; 51,409 validated corrections. Two duplicate IDs (one French, one Italian) were compared against source; retained one valid correction each. No unresolved structural issues.
- All 28 materialized locales: 248,416 entries, exact IDs and placeholders verified. Generated resources use lazy loaders and single static key dictionary. TypeScript compilation passes. English-only release gate remains unchanged.
- This is a machine-reviewed engineering milestone, not independent native-language or clinical sign-off. The unresolved dynamic/plural, safety activation, native layout, purchase, and store metadata release gates still apply.
