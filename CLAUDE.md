# CLAUDE.md — FakturaGuard AI

Context for AI coding agents working in this repo. Read before changing anything.

## What this is

Autonomous Accounts-Payable audit agent for an Azerbaijani manufacturing plant,
built for the **Industry 4.0 Hackathon 2026 (Baku)**. Supplier invoice in →
Vision extraction → semantic SKU/unit normalisation → deterministic recomputation
→ 3-way match (PO / GRN / paid history) → traffic-light decision → autonomous
action (ERP export, or a dispute letter in AZ/RU/EN).

`FAKTURAGUARD_AI_PROMPT.md` is the original build spec. It is **historical**:
where it disagrees with this file, this file wins (notably the Gemini model ID,
and Next 15 → 16).

`AGENTS.md` is generated and re-added automatically by `next dev` — do not hand-edit
it. It points at `node_modules/next/dist/docs/`, which is the authority on Next 16
APIs; this project runs Next **16.4.6** with Turbopack, newer than most training data.

## Commands

```bash
npm run dev        # Next 16 + Turbopack, http://localhost:3000
npm run build      # production build
# CI runs audit+typecheck+test+build on every push (.github/workflows/ci.yml)
npm run typecheck  # tsc --noEmit
npm test           # 49 regression tests: audit engine, exporters, ROI, OCR baseline
```

`npm test` compiles to `.test-build/` via `tests/tsconfig.json`, then runs
`node --test`. `tests/paths.cjs` resolves the `@/*` alias at runtime because
`tsc` type-checks the alias but does not rewrite it in emitted JS.

## Architecture

| Path | Role |
|---|---|
| `src/lib/auditEngine.ts` | **The crown jewel.** Pure TS. All math + 3-way match. No LLM. |
| `src/lib/aiExtractor.ts` | Vision extraction (Gemini → OpenAI fallback → demo cache), zod-validated |
| `src/lib/erpExporters.ts` | 1C XML, Logo/Excel CSV (UTF-8 BOM), SAP S/4HANA JSON + `buildAuditTrail()` |
| `src/lib/roiModel.ts` | Pure ROI model behind the CFO sliders. No hidden constants. |
| `src/lib/ocrBaseline.ts` | Naive OCR/template algorithm, kept executable for the proof screen. **Never call from the audit path.** |
| `src/data/mockErpDb.ts` | 16 SKUs, 4 POs, 4 GRNs, 3 paid invoices, CBAR rates |
| `src/data/sampleInvoices.ts` | 4 one-click demo scenarios + SVG invoice renderer |
| `src/app/api/*` | 4 route handlers |
| `src/components/*` | UI, all labels in Azerbaijani |
| `src/components/OcrComparison.tsx` | "Niyə OCR deyil?" tab — runs both engines live on one line |
| `test-invoices/` | 3 generated PDFs for live end-to-end testing + their expected results |

## Non-negotiable invariants

1. **The LLM never does arithmetic.** It reports what is *printed*; every derived
   number is recomputed in `auditEngine.ts`. `aiExtractor.ts` explicitly tells the
   model not to fix supplier math errors. Never move a calculation into a prompt.
2. **Never fabricate a SKU.** An unidentified line stays `mappedSkuCode: null` and
   routes to human review. Defaulting to `ERP_SKUS[0]` was a real bug: it posted
   a calibration adapter to GL 206 as hydraulic oil.
3. **Never present substituted data as a real extraction.** If the demo cache or
   the API catch-all replaces an upload, `page.tsx` must show the amber
   substitution banner. Judges uploading their own invoice must not see a
   confident audit of someone else's.
4. **RED always carries at least one anomaly.** A blocked payment with no stated
   reason contradicts the UI (`AuditAlertPanel` renders a green "all clear" card
   when `anomalies.length === 0`). Covered by a test.
5. **VAT is applied exactly once.** See below.
6. All user-facing strings are **Azerbaijani**. Keep accounting terms: `ƏDV`,
   `VÖEN`, `Hesab-faktura`, `Satınalma Sifarişi (PO)`, `Anbar Qəbul Aktı (GRN)`.

## Two subtleties that caused real bugs

### Unit conversion resolution order (`resolveConversion`)

Packaging words appear in free-text descriptions. Matching them against
`rawUnit + rawDescription` as one blob made `"Bolt M12x40 (Qutu 100 əd)"` billed
as `2000 ədəd` normalise to **200,000 ədəd** and fabricate a 2,378.40 AZN
phantom shortage. Order is now strict:

1. `rawUnit` is already the base unit or a known synonym (`pcs`, `şt`, `kg`, …) → factor 1, **stop**.
2. A rule keyword matches `rawUnit` → authoritative.
3. Only then, a rule keyword matching the description.
4. Fall back to the extractor's factor, then 1.

Do not reorder. Four tests guard this.

### SKU matching is scored, not first-match

`matchSku()` scores every catalogue entry and returns the best, or `null`. It
replaced a first-match-wins substring scan whose result depended on `ERP_SKUS`
declaration order. Weights: full ERP name +60, longest matching alias +30+len,
part-number tokens +6+2×len each (strongest industrial signal), generic word
overlap capped at +15. Below `MIN_ACCEPT_SCORE` (30) or on an exact tie it
returns `null` — an ambiguous line goes to an accountant, never to a guess.

`foldText()` strips Azerbaijani diacritics (ə→e, ğ→g, ı→i, ş→s …) so OCR noise
and non-AZ keyboards still match. Cyrillic is **not** transliterated: it is a
different script and the catalogue carries explicit Russian aliases.

Every match records `skuMatchScore` + `skuMatchNote` on the audited line, shown
under the SKU dropdown so an accountant can see *why* it matched.

### Leakage arithmetic

Anomaly `financialImpactAzn` values are **for display only**. Never sum them into
a total: the list mixes net amounts (overcharge, shortage) with amounts that are
already VAT (`VAT_ERROR`), and line math errors are not inside `calculatedSubtotal`
(it is recomputed from qty × price). Summing then multiplying by 1.18 double-counted
VAT *and* double-deducted math errors.

Single source of truth:

```
approvedNet   = calculatedSubtotal×cbar − (priceOvercharge + qtyShortage)
approvedGross = approvedNet × 1.18
leakageNet    = printedSubtotal×cbar   − approvedNet
leakageGross  = printedGrandTotal×cbar − approvedGross
```

Math and VAT errors need no special casing — they fall out of printed-vs-approved
exactly once.

## Three subsystems added on top of the engine

### Audit trail in exports (`buildAuditTrail`, `erpExporters.ts`)

Every exported document carries the full ruleset it was produced by:
`AUDIT_ENGINE_VERSION` in the 1C XML header, a `<AuditJurnalı>` block before
`</Sənəd>`, `auditTrail[]` in the SAP/Odoo JSON, and the SKU-match score/reason
as two extra CSV columns. An inspector opening the posting a year later sees why
payment was approved or blocked without rerunning anything.

Bump `AUDIT_ENGINE_VERSION` whenever `auditEngine.ts` rules change — a posting
traced to the wrong ruleset is worse than an untraced one. The trail is built
from `AuditResult`, never from the anomaly list (same net-vs-gross mixing trap as
the leakage arithmetic). Tests assert the XML stays well-formed (no raw `<` can
leak out of a detail string) and that the CSV stays rectangular at 24 columns.

### ROI model (`src/lib/roiModel.ts`, `CfoDashboard.tsx`)

The CFO panel used to print `baseAudited = 142`, `baseHoursSaved = 59.5` and an
"18× payback" claim nothing could justify. All of it is now either **counted**
(invoices audited, blocked AZN, STP rate, leakage split — all from the rows
visible in the table below them) or **derived** from eight sliders the viewer
moves on screen, with `ROI_FORMULAS` printed under the result.

Rules: the model may return a negative net benefit (a tool that does not pay for
itself must be allowed to say so); `sanitizeAssumptions()` clamps every input, so
a typed value cannot produce `NaN` on a projector; and `MINUTES_ON_REVIEWED = 6`
is residual effort, not zero — claiming a flagged invoice costs nothing is the
kind of number judges test.

`summarizeLeakageByCategory()` in `auditEngine.ts` splits blocked leakage into
price / quantity / duplicate / math-VAT. The four buckets **sum to exactly**
`totalLeakageBlockedAzn` (math-VAT is the residual). A test asserts the identity;
keep it when touching either side.

### "Niyə OCR deyil?" proof tab (`OcrComparison.tsx`, `ocrBaseline.ts`)

`ocrBaseline.ts` is the first-match-wins substring scan and the blob-based unit
conversion this project actually shipped before `matchSku()` and
`resolveConversion()` replaced them. It is kept executable so the comparison runs
both algorithms live, in the browser, on the same editable line instead of
asserting a marketing table. **It must never be imported by the audit path** — a
test greps `auditEngine.ts` to enforce that.

The four presets are locked by tests, because they are claims made on stage:
packaging trap 2,000 vs 200,000 ədəd; wrong-SKU `SKU-4115` (qayka) vs `SKU-4092`
(bolt); OCR-noise `SKU-2041` vs no match; and one easy line where **both engines
agree** — a comparison that never loses is not evidence, so do not remove it.

## Demo figures (locked by tests — changing them breaks the pitch)

| Scenario | Status | Net | Gross |
|---|---|---|---|
| `INV-2026-0841` clean | GREEN | 0.00 | 0.00 |
| `INV-2026-0912` trap | RED | **1,490.00** | **1,758.20** |
| `INV-2026-0833` duplicate | RED | 5,400.00 | 6,372.00 |
| `INV-2026-0944` yellow | YELLOW | 0.00 | 0.00 |

Trap breakdown: SKF 6205 overcharge **1,250.00** (145 vs 120 × 50) + M12x40 bolt
shortage **240.00** (200 units × 1.20). `README.md` quotes these verbatim.

## AI provider notes

- `GEMINI_MODEL` / `OPENAI_MODEL` are exported from `aiExtractor.ts` and reused by
  `/api/status` so the UI badge cannot drift from the model actually called.
- **`gemini-2.5-flash` is retired** — returns HTTP 404 for keys created after the
  cutoff. It silently pushed every live extraction onto the OpenAI fallback while
  the UI still claimed Gemini. Current model: `gemini-3.5-flash-lite`.
  `gemini-3.5-flash` and `gemini-3.8-flash` returned 503 under load; prefer lite
  for a timed demo. Re-probe before the event rather than trusting this list.
- **Confidence scale:** vision models frequently return a 0–1 probability instead
  of the requested 0–100. The engine reads the field as a percentage, so `1`
  became "1% confidence" and sent clean invoices to YELLOW.
  `normalizeConfidenceScale()` scales `(0,1] → ×100`. Keep both the prompt rule
  and the code guard; the prompt alone is not a guarantee.
- Keys live in `.env` **or** `.env.local` (both gitignored). Next reads both.

## Testing with real documents

`test-invoices/` holds three generated PDFs with deterministic expected outcomes
(see its README). Regenerate with `python generate_test_invoices.py`.

**Test them in Live AI mode only.** In Demo mode `inferFallbackFromUpload()`
returns the trap sample for any unrecognised upload. Filenames deliberately avoid
`841`, `clean`, `temiz`, `101`, `standart`, which that function pattern-matches.

## Known gaps (not yet implemented)

- Duplicate detection keys on `invoiceNumber + VÖEN` only — same supplier, same PO,
  same amount with a new number is not flagged.
- No supplier contact data, so `DisputeModal`'s `mailto:` opens with no recipient.
- `DisputeDrafts.generatedBy` has a `"live-ai"` variant that is never produced —
  dispute letters are deterministic templates. Do not call them AI-generated.
- `summarizeLeakageByCategory()` books a duplicate invoice entirely to the
  duplicate bucket, so a duplicate that *also* overcharges reports no price
  component. Correct for payment-blocking (nothing is owed at all), misleading
  as supplier-behaviour analytics.
- The ROI model's `detectionRatePct` is an assumption the viewer sets, not a
  measured rate. There is no ground-truth corpus to measure it against yet.

## House rules

- No placeholder buttons. Every visible control performs a real action.
- Keep components modular and strictly typed; `strict` is on and the build runs tsc.
- Run `npm test && npm run build` before declaring anything done.
- When changing `auditEngine.ts`, add or update a test in the same change.
