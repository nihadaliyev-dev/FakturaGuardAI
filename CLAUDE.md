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
npm test           # 75 regression tests: audit engine, exporters, ROI, OCR baseline, extraction tolerance, i18n
```

`npm test` compiles to `.test-build/` via `tests/tsconfig.json`, then runs
`node --test`. `tests/paths.cjs` resolves the `@/*` alias at runtime because
`tsc` type-checks the alias but does not rewrite it in emitted JS.

## Architecture

| Path | Role |
|---|---|
| `src/lib/auditEngine.ts` | **The crown jewel.** Pure TS. All math + 3-way match. No LLM. |
| `src/lib/aiExtractor.ts` | Vision extraction (Gemini → OpenAI fallback → demo cache), zod-validated |
| `src/lib/erpExporters.ts` | **Real CommerceML 2.08** XML, Logo/Excel CSV (UTF-8 BOM), SAP S/4HANA JSON + `buildAuditTrail()` |
| `src/lib/onecClient.ts` | Live 1C:Предприятие 8 OData client (push + catalogue read). Env-gated; falls back to a *labelled* simulation. |
| `src/lib/documentBuilder.ts` | **Preventive half.** Live guards while an accountant types. Adds no arithmetic — delegates to `auditEngine`. |
| `src/lib/catalogSource.ts` | One `CatalogItem` shape, two sources: mock ERP and live 1C. SAP is a third implementation, not a rewrite. |
| `src/components/DocumentComposer.tsx` | "Sənəd qurucusu" tab — catalogue picker, contract prices, computed totals |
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
6. **No user-facing string is hard-coded in a component.** Every label and every
   engine-produced sentence goes through `src/lib/i18n` (AZ default, RU, EN).
   Azerbaijani stays the source of truth — the engine keeps emitting its own AZ
   prose for exports and the audit trail. Keep the accounting terms in AZ: `ƏDV`,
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

### 1C integration (`erpExporters.ts` → `generate1CXml`, `onecClient.ts`)

The XML is **genuine CommerceML 2.08**, the format 1C:Предприятие 8 imports:
root `<КоммерческаяИнформация ВерсияСхемы="2.08">`, then `Документ` →
`Контрагенты` / `Товары` / `Налоги` in the schema's own element order, with OKEI
unit codes (`796` штука, `166` кг, `112` литр, `006` метр) on `БазоваяЕдиница`
because 1C resolves units by code, not by label. VÖEN goes in `ИНН`.

It used to be bespoke Azerbaijani tags (`<Sənəd>`, `<MallarCədvəli>`) wrapped in
a CommerceML-shaped envelope while `ErpExportModal` claimed "CommerceML 2.08
strukturunda". No 1C base would have accepted it. Two tests now lock the real
element names **and** assert the old invented ones are gone.

Everything FakturaGuard-specific — verdict, blocked amount, every rule in the
trail — rides in `<ЗначенияРеквизитов>`, CommerceML's sanctioned name/value
extension point, which 1C surfaces under "Дополнительные реквизиты". A 1C that
knows nothing about this product still imports the document.

`onecClient.ts` is a real OData client, not a mock:

- Configured via `ONEC_ODATA_URL` / `ONEC_USERNAME` / `ONEC_PASSWORD`
  (+ optional entity-name overrides). Unset → `mode: "simulated"`, and
  `ErpExportModal` **must** print the amber simulation notice. Never print a
  fabricated `200 OK`; the old `/api/export-erp` did exactly that.
- `GET /$metadata` first — proves the base is reachable *and* that the document
  entity was actually added to the OData publication list.
- Resolves the supplier by `ИНН` and every SKU by `Артикул`. **It never creates
  master data.** An AP agent that invents counterparties in a production
  accounting base is worse than one that refuses to post.
- Posts with `Posted: false`. The agent delivers a prepared, traceable document;
  a human in 1C decides when it hits the ledger.
- `/api/export-erp` refuses outright (HTTP 409) when `audit.status === "RED"`.
  Blocking the posting *is* the product.

Untestable from this repo: no licensed 1C server here. Verify by publishing a 1C
base on a web server with OData enabled and pointing `ONEC_ODATA_URL` at it.

### Document composer (`documentBuilder.ts`, `DocumentComposer.tsx`)

The other half of the same engine. `auditEngine.ts` catches an error after a
supplier billed it; this stops the plant's own accountant creating one. The
pitch line is **one engine, two directions in time** — prevention and detection
are not two features.

Hard rules, each covered by a test:

1. **It adds no arithmetic.** `evaluateDraft()` produces guards; totals come out
   of the same `qty × price` / VAT-once path, and `auditDraft()` feeds the draft
   straight into `runDeterministicAudit()`. A test asserts the composer's
   `subtotal`/`grandTotal` survive the audit engine's own recomputation with
   `hasMathDiscrepancy === false`. If those two could disagree, one is lying.
2. **Unit conversion goes through `resolveConversion()`**, packaging-rule order
   and all. The composer must not have a looser idea of a "qutu" than the
   auditor — that asymmetry is the 100× bug in a new costume.
3. **A pasted free-text line resolves through `matchSku()`**, not a second
   matcher, so the composer lands on exactly the SKU the auditor would.
   `searchCatalog()` is separate and deliberately looser — it is a *picker*, a
   human confirms every selection, so ranking there carries no audit weight.
4. **No SKU, no document.** `SKU_UNRESOLVED` is a BLOCK, same invariant as the
   audit path.
5. **Totals are never typed.** The accountant has no subtotal field, so a
   subtotal can never be wrong. Guard severity is a decision: BLOCK stops the
   document, WARN wants a human, INFO is evidence (conversions) that would
   otherwise be worked out on paper.

`guard.fix` is a one-click correction and is only emitted when the right value
is unambiguous (contract price, PO quantity, GRN quantity). A test applies each
offered fix and asserts the guard clears — a fix that does not fix is worse than
no fix.

`preventedOverpaymentAzn` is display-only, like the anomaly impacts: it is the
sum of per-line overcharges in AZN and must never be added to a total.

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

### Three languages (`src/lib/i18n/`)

Azerbaijani, Russian and English, because the plant's own accountants work in AZ
and RU, and the judges' panel may not read either. The switch is in the
instrument bar, deliberately the same shape as the Live AI / Demo switch.

```
src/lib/i18n/index.ts                 Locale, getDictionary, fmt, resolveEngineMessage
src/lib/i18n/I18nProvider.tsx         { d, t, e, locale, setLocale, intlTag }
src/lib/i18n/dictionaries/{az,ru,en}.ts
```

Four rules, each load-bearing:

1. **`Dictionary = typeof az`, declared without `as const`.** The leaves widen to
   `string`, so `ru.ts` and `en.ts` are type-checked against the Azerbaijani
   dictionary: a missing or misspelled key is a build error, not a blank screen
   in front of a judge. A test also asserts all three key sets are identical and
   that no leaf is empty.
2. **The engine does not speak a language — it emits keys.** `auditEngine.ts`,
   `documentBuilder.ts` and `ocrBaseline.ts` keep producing their Azerbaijani
   prose (`title` / `description` / `messageAz` / `noteAz`) *and*, alongside it,
   an `I18nMessage { key, params }`. The UI renders `e(msg, azProse)`. Exports,
   the CommerceML `<AuditJurnalı>` block and `buildAuditTrail()` still read the
   AZ prose, so a posting's recorded reasoning never depends on what the viewer
   happened to have selected. This was added **additively** — no existing field
   changed shape.
3. **A missing translation degrades to a correct sentence in the wrong language,
   never to a blank line or a raw key.** That is what `resolveEngineMessage`'s
   fallback is for, and a test covers it.
4. **Data is not translated.** Supplier names, ERP nomenclature, SKU codes, VÖEN,
   document numbers, `ruleLabel`, `inspectionNote` and `extractionEngine` are
   records, not UI chrome; translating them would make the screen disagree with
   the exported document. Only labels and engine-produced sentences translate.

Three usages, one hook: `d.<ns>.<key>` for a plain label, `t(template, params)`
for one with `{placeholder}`s, `e(message, azFallback)` for anything the engine
produced. `useNavItems()` in `Sidebar.tsx` is a hook rather than a constant
because a constant evaluated at module load would freeze the nav in whichever
language was selected first.

Responsiveness is checked the same way: the layout holds with no horizontal
overflow at 390 px across all five modules × three languages (Russian runs
20–30% longer than Azerbaijani, which is what forces the wrapping). Wide tables
scroll inside their own `overflow-x-auto` container with a `min-w`, rather than
crushing their columns.

## Design system — read before touching styles

The visual concept is **"Nəzarət Postu"**: the product is a measuring instrument
for documents, so a dark anodised chassis (sidebar + instrument bar) houses a
bright inspection surface (the workspace). The machine is dark; what it examines
is lit. Keep that contrast — making the sidebar light collapses the whole idea.

### Tailwind's stock colour names are deliberately remapped

`tailwind.config.ts` **overrides** `slate`, `blue`, `indigo`, `emerald`, `amber`
and `rose` rather than adding new names. ~4,300 lines of UI already speak in
those names and they carry the right semantics here:

| Tailwind name | Means | Reads as |
|---|---|---|
| `slate` | neutral | cool steel, faint green cast |
| `blue` | primary / machine on | instrument teal `#0C6479` |
| `indigo` | provenance, match evidence | petrol blue |
| `emerald` / `amber` / `rose` | the three verdict lamps | patina / signal / oxide |
| `navy` | chassis | `#081A1F` → `#17444F` |

Do **not** "fix" this by adding a parallel palette; two palettes would fight.
Change a colour in one place: the config.

### Type

IBM Plex Sans + IBM Plex Mono, loaded via `next/font` in `layout.tsx` with the
`latin`, `latin-ext` and `cyrillic` subsets. This is functional before it is
aesthetic: the audit table puts a supplier's **Russian** description beside the
**Azerbaijani** ERP name in the same row, and Plex covers `ə ğ ı ö ş ü ç` and
Cyrillic in one metric family. Weights loaded are 400/500/600/700 — `font-extrabold`
(800) is not available and renders as faux bold, so the codebase uses `font-semibold`
as its heaviest weight. Every number is a readout: `font-mono` plus `tabular-nums`
is enforced in `globals.css` so columns do not jitter while a slider moves.

### Motion: one orchestrated moment

The audit sweep is the only non-interactive animation — `.scan-rail` crosses the
trace rail while the pipeline runs and each phase lamp strikes as it settles.
Everything else moves only in answer to an action. Do not add fade-up entrances
to sections or hover lifts to cards; that is the generic default this design is
avoiding. `prefers-reduced-motion` is honoured globally in `globals.css`, and the
sweep disappears entirely under it — every state still changes, instantly.

### Quality floor

Sidebar collapses below `lg` into the scrollable module strip in `page.tsx`
(`NAV_ITEMS` is exported from `Sidebar.tsx` so both render the same list — keep
them on one source). Header and that strip stick as one unit, because the header
wraps to two rows on a phone. Modals close on Escape and on backdrop click, and
lock body scroll. Focus is visible everywhere via one `:focus-visible` rule.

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

- The composer's guards read contract/warehouse data from `mockErpDb` directly,
  not through `CatalogSource`. Only the product catalogue has a live 1C path;
  POs and GRNs are still demo-only, so a live 1C catalogue is priced against
  demo contracts. Fix before claiming end-to-end live operation.
- `searchCatalog()` is a second, looser scorer alongside `matchSku()`. That is
  deliberate (picker vs. automatic match) but means catalogue search quality is
  not covered by the SKU-matching tests.

- The live 1C path has **never been run against a real 1C server** — there is no
  licensed instance in this environment. The code is real and the failure modes
  are handled, but "it posts to 1C" must be stated as *configurable*, not as
  *demonstrated*, until someone points it at a base.
- `pushToOneC` assumes the stock 1C:Бухгалтерия field names
  (`Контрагент_Key`, `ВходящийДокументНомер`, `Товары[].Номенклатура_Key`). A
  heavily modified configuration needs those remapped; the entity names are
  already env-overridable, the field names are not.

- `SUPPLIER_CONTACTS` in `mockErpDb.ts` covers only the four demo suppliers. An
  unknown VÖEN still produces a correct letter, but `DisputeModal` says the
  address has to be filled in by hand rather than inventing one.
- Duplicate detection keys on `invoiceNumber + VÖEN` only — same supplier, same PO,
  same amount with a new number is not flagged.
- `DisputeDrafts.generatedBy` has a `"live-ai"` variant that is never produced —
  dispute letters are deterministic templates. Do not call them AI-generated.
- `summarizeLeakageByCategory()` books a duplicate invoice entirely to the
  duplicate bucket, so a duplicate that *also* overcharges reports no price
  component. Correct for payment-blocking (nothing is owed at all), misleading
  as supplier-behaviour analytics.
- The ROI model's `detectionRatePct`, `errorInvoiceSharePct` and `avgErrorSizePct`
  are assumptions the viewer sets, not measured rates. There is no ground-truth
  corpus to measure them against yet. The defaults were chosen to produce a
  defensible ~3.5x return; an earlier "% of total spend" leakage model produced
  71x and would have cost the pitch its credibility.

- Three strings reach the UI in Azerbaijani regardless of the selected language,
  because they are *recorded on the document* and must match what was exported:
  `extractionEngine` (shown as the "Mənbə / Источник / Source" value),
  `conv.note` from `resolveConversion()` (it embeds `ruleLabel` from
  `mockErpDb`), and the `steps` / `message` strings from `onecClient.ts`. The
  labels around them do translate. Translating the values means translating the
  catalogue and the audit trail with them — a bigger decision than it looks.

- `catalogLabel` / `catalogWarning` come from `/api/catalog` as Azerbaijani
  prose. Only the fallback label is localised; a live 1C catalogue still
  announces itself in Azerbaijani.

## House rules

- No placeholder buttons. Every visible control performs a real action.
- Keep components modular and strictly typed; `strict` is on and the build runs tsc.
- Run `npm test && npm run build` before declaring anything done.
- When changing `auditEngine.ts`, add or update a test in the same change.
