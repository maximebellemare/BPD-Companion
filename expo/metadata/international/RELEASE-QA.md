# BPD Companion international production release gate

Status: **NOT APPROVED FOR PUBLIC RELEASE**. The English production version remains unchanged; version 1.1.20 is a manual-release draft. TestFlight QA build 1.0.74 was tested by the owner, but that is not evidence that every locale, purchase path, or crisis-related phrase is safe and correct.

## Per-language sign-off

A locale may be added to `expo/lib/i18n/releaseLanguages.json` only after a native-language reviewer and device QA sign off. Keep untranslated or unapproved safety-detection phrases inactive; don't substitute generic language-model output for review. Review the actual translated strings and the non-English AI prompts. Review both false negatives and false positives, including indirect expressions, negation, slang, regional terms and code-switching. Treat ambiguous or urgent content conservatively; don't fabricate local crisis numbers.

| Apple locale | Native copy review | Safety/clinical review | Device QA | StoreKit QA | Screenshot QA | Approved |
|---|---|---|---|---|---|---|
| es-MX | Pending | Pending | Pending | Pending | Pending | No |
| fr-FR | Pending | Pending | Pending | Pending | Pending | No |
| de-DE | Pending | Pending | Pending | Pending | Pending | No |
| pt-BR | Pending | Pending | Pending | Pending | Pending | No |
| it | Pending | Pending | Pending | Pending | Pending | No |
| ja | Pending | Pending | Pending | Pending | Pending | No |
| ko | Pending | Pending | Pending | Pending | Pending | No |
| zh-Hant | Pending | Pending | Pending | Pending | Pending | No |
| nl-NL | Pending | Pending | Pending | Pending | Pending | No |
| sv | Pending | Pending | Pending | Pending | Pending | No |
| no | Pending | Pending | Pending | Pending | Pending | No |
| da | Pending | Pending | Pending | Pending | Pending | No |
| fi | Pending | Pending | Pending | Pending | Pending | No |
| pl | Pending | Pending | Pending | Pending | Pending | No |
| tr | Pending | Pending | Pending | Pending | Pending | No |
| ar-SA | Pending | Pending | Pending | Pending | Pending | No |
| cs | Pending | Pending | Pending | Pending | Pending | No |
| he | Pending | Pending | Pending | Pending | Pending | No |
| ro | Pending | Pending | Pending | Pending | Pending | No |
| el | Pending | Pending | Pending | Pending | Pending | No |
| hu | Pending | Pending | Pending | Pending | Pending | No |
| th | Pending | Pending | Pending | Pending | Pending | No |
| vi | Pending | Pending | Pending | Pending | Pending | No |
| id | Pending | Pending | Pending | Pending | Pending | No |
| ms | Pending | Pending | Pending | Pending | Pending | No |
| hi | Pending | Pending | Pending | Pending | Pending | No |
| uk | Pending | Pending | Pending | Pending | Pending | No |
| zh-Hans | Pending | Pending | Pending | Pending | Pending | No |

## Testing on representative iPhone and iPad

Use synthetic test data and a sandbox/TestFlight account. Do not record real customer journal entries or health information. Record device model, OS, build, app language, storefront and test result.

1. Fresh install with target language first in iOS preferences: verify automatic selection, then onboarding, question labels, skip/back behavior, sign-in, consent, and ability to change language. Test unsupported device language fallback to English and persistence after restart.
2. Paywall: verify billing period, localized price, eligibility-aware trial terms, clear charge after trial, renewal and cancellation disclosures, privacy and terms links. Test both monthly and annual plans, eligible and ineligible sandbox accounts, restore purchases, interrupted checkout, and existing English subscribers. Never put a guaranteed trial offer in the product display name; StoreKit determines eligibility.
3. Main tabs: verify lessons, exercises, submit, feedback, relationship simulator, journal, check-ins, insight review, calming tools, settings, reminders, account deletion and help. Capture English fallback or untranslated key as a defect. Verify no changes to stored user entries from switching languages.
4. Critical safety flows: clinician-approved fictional inputs for distress, emergency escalation, ambiguous phrasing, negation, code-switching and benign controls. Verify appropriate localized guidance, no promised clinical efficacy, no fabricated number, and no excluded language becoming available to production.
5. Layout/accessibility: dynamic type, line wrapping, taps, VoiceOver, date/number formatting, keyboard, and RTL Hebrew/Arabic after restart. Ensure paywall CTA and legal details remain visible.
6. Attribution: use existing app identity and analytics configuration. Verify first launch/install and synthetic sandbox purchases without transmitting journal content, diagnoses, or other sensitive health-related data to advertising systems. Do not optimize against health-sensitive events.
7. Capture screenshots from the actual QA build using fictional content. Use consistent light/purple brand treatment; localize captions from each language's marketing JSON. Do not present mock UI as actual functionality.

## Screenshot capture brief (up to 10 per locale)

| # | Real screen to capture | Story |
|---|---|---|
| 01 | Home or onboarding value preview | Learn emotional skills at your own pace |
| 02 | Insights / pattern view with fictional data | Understand recurring patterns |
| 03 | AI Companion example response using fictional data | Reflect on difficult moments |
| 04 | Pause Before You Send | Thoughtful communication |
| 05 | Grounding / calming tool | Practical exercises |
| 06 | DBT-informed Skills Academy | Guided lessons |
| 07 | Relationship Simulator | Practice conversations |
| 08 | Daily check-in | Recognize and record emotions |
| 09 | Progress / weekly review | Track patterns over time |
| 10 | Routines | Build habits |

Use actual screenshots and localize the outer captions; inspect text fits and crop per Apple device-class requirements. If app UI is not genuinely localized, do not claim it is. No patient data, pricing overlays, fake ratings, or placeholders. Use Apple-approved artwork sizes and actual product availability before upload. Create a consistent ad variant using the existing white/lavender creative, real localized screen, neutral headline, and localized primary text. Retain the noncomparative hook by default.

## Release order

- Fix all blocking issues; native/clinical reviewer sign-off, local emergency wording verification, real device and purchase-flow QA.
- Only enable signed-off locales in production. Keep manual release and preserve existing products/English metadata. Verify current localized listing, group and four subscription display records; no changes to IDs, duration, price, offer eligibility or levels.
- Build a distinct production binary without the internal QA enable-all switch. Verify build configuration and attach only that binary to the draft; do not attach the internal QA build. Submit for review after approval, then release manually.
- Confirm the actual country/storefront listing, language selection and purchase flow on the released binary before running ads. Test one language/country ad set at a time, no sensitive health targeting; no public campaigns or spend until explicitly approved.

Owner approval of a TestFlight build does not close the clinical review or other locale-specific release gates. Keep evidence in a private workspace, without actual customer data.
