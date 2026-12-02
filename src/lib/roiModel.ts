/**
 * Transparent ROI model — pure TypeScript, no hidden constants.
 *
 * The earlier CFO panel printed hardcoded "saved hours" and an "18× payback"
 * claim that nothing in the codebase could justify. Judges and CFOs discount
 * numbers they cannot reproduce, so every figure here is derived from inputs the
 * viewer can change live on screen, and every formula is published next to its
 * result via `ROI_FORMULAS`.
 *
 * Nothing in this file touches the audit engine; it is a business model laid
 * over whatever throughput the plant actually has.
 */

export interface RoiAssumptions {
  /** Supplier invoices received per month across the plant. */
  invoicesPerMonth: number;
  /** Minutes an accountant spends keying + checking one invoice by hand. */
  manualMinutesPerInvoice: number;
  /** Fully loaded accountant cost, AZN per hour. */
  accountantCostPerHourAzn: number;
  /** Average invoice value, AZN (ƏDV-siz). */
  avgInvoiceValueAzn: number;
  /** Share of invoices that contain at least one billing error (%). */
  errorInvoiceSharePct: number;
  /** On an erroneous invoice, how much is over-billed, as % of its value. */
  avgErrorSizePct: number;
  /** Share of that leakage the agent actually catches (%) — never assume 100. */
  detectionRatePct: number;
  /** Share of invoices cleared with no human touch (%). */
  stpRatePct: number;
  /** Platform + inference cost, AZN per month. */
  platformCostPerMonthAzn: number;
}

export interface RoiResult {
  /** Minutes a human still spends per invoice, averaged over STP and reviewed. */
  blendedMinutesPerInvoice: number;
  hoursSavedPerMonth: number;
  laborSavingPerMonthAzn: number;
  monthlySpendAzn: number;
  erroneousInvoicesPerMonth: number;
  theoreticalLeakageAzn: number;
  recoveredLeakagePerMonthAzn: number;
  grossBenefitPerMonthAzn: number;
  netBenefitPerMonthAzn: number;
  netBenefitPerYearAzn: number;
  /** Gross benefit ÷ platform cost. 1.0 means it exactly pays for itself. */
  roiMultiple: number;
  /** Calendar days until the monthly fee is earned back. */
  paybackDays: number;
}

/**
 * Residual human effort. An auto-approved invoice is not free — someone still
 * eyeballs the 1C posting — and a flagged one is faster to fix than to key from
 * scratch because the agent already did the extraction and the 3-way match.
 */
export const MINUTES_ON_AUTO_APPROVED = 0.5;
export const MINUTES_ON_REVIEWED = 6;

/** Plant-scale defaults for a mid-size Azerbaijani manufacturer. */
export const DEFAULT_ROI_ASSUMPTIONS: RoiAssumptions = {
  invoicesPerMonth: 850,
  manualMinutesPerInvoice: 25,
  accountantCostPerHourAzn: 14,
  avgInvoiceValueAzn: 8500,
  errorInvoiceSharePct: 4,
  avgErrorSizePct: 8,
  detectionRatePct: 72,
  stpRatePct: 80,
  platformCostPerMonthAzn: 6000,
};

/** Slider bounds, shown and enforced in the UI. */
export const ROI_INPUT_BOUNDS: Record<
  keyof RoiAssumptions,
  { min: number; max: number; step: number }
> = {
  invoicesPerMonth: { min: 50, max: 5000, step: 50 },
  manualMinutesPerInvoice: { min: 5, max: 60, step: 1 },
  accountantCostPerHourAzn: { min: 5, max: 60, step: 1 },
  avgInvoiceValueAzn: { min: 500, max: 50000, step: 500 },
  errorInvoiceSharePct: { min: 0, max: 25, step: 0.5 },
  avgErrorSizePct: { min: 0, max: 30, step: 0.5 },
  detectionRatePct: { min: 0, max: 100, step: 1 },
  stpRatePct: { min: 0, max: 100, step: 1 },
  platformCostPerMonthAzn: { min: 500, max: 40000, step: 500 },
};

/** Published next to the numbers so nothing is taken on trust. */
export const ROI_FORMULAS = {
  blendedMinutes:
    "qalıq dəq = STP% × 0.5 dəq + (1 − STP%) × 6 dəq",
  hoursSaved:
    "qənaət saat/ay = faktura/ay × (əl ilə dəq − qalıq dəq) ÷ 60",
  laborSaving: "əmək qənaəti = qənaət saat/ay × mühasib AZN/saat",
  erroneousInvoices: "xətalı faktura/ay = faktura/ay × xətalı faktura payı%",
  recoveredLeakage:
    "tutulan sızma = xətalı faktura/ay × orta məbləğ × xəta ölçüsü% × aşkarlama%",
  net: "xalis fayda = (əmək qənaəti + tutulan sızma) − platforma xərci",
  payback: "özünüödəmə = platforma xərci ÷ (ümumi fayda ÷ 30 gün)",
} as const;

function round2(v: number): number {
  return Math.round((v + Number.EPSILON) * 100) / 100;
}

function clamp(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return min;
  return Math.min(max, Math.max(min, v));
}

/** Clamps every field to its slider bounds — a free-typed input cannot poison the model. */
export function sanitizeAssumptions(a: RoiAssumptions): RoiAssumptions {
  const out = {} as RoiAssumptions;
  for (const key of Object.keys(ROI_INPUT_BOUNDS) as (keyof RoiAssumptions)[]) {
    const b = ROI_INPUT_BOUNDS[key];
    out[key] = clamp(a[key], b.min, b.max);
  }
  return out;
}

export function computeRoi(raw: RoiAssumptions): RoiResult {
  const a = sanitizeAssumptions(raw);
  const stp = a.stpRatePct / 100;

  const blendedMinutesPerInvoice =
    stp * MINUTES_ON_AUTO_APPROVED + (1 - stp) * MINUTES_ON_REVIEWED;

  // An agent that is slower than the accountant saves nothing — never negative.
  const minutesSavedPerInvoice = Math.max(
    0,
    a.manualMinutesPerInvoice - blendedMinutesPerInvoice
  );
  const hoursSavedPerMonth = (a.invoicesPerMonth * minutesSavedPerInvoice) / 60;
  const laborSavingPerMonthAzn = hoursSavedPerMonth * a.accountantCostPerHourAzn;

  const monthlySpendAzn = a.invoicesPerMonth * a.avgInvoiceValueAzn;

  // Leakage is not a flat percentage of all spend — it sits inside the minority
  // of invoices that carry an error. Modelling it as "x% of total spend" is what
  // produced the earlier, indefensible 71x return: splitting it into how OFTEN
  // an invoice is wrong and how BADLY keeps the number arguable with a CFO.
  const erroneousInvoicesPerMonth =
    a.invoicesPerMonth * (a.errorInvoiceSharePct / 100);
  const theoreticalLeakageAzn =
    erroneousInvoicesPerMonth * a.avgInvoiceValueAzn * (a.avgErrorSizePct / 100);
  const recoveredLeakagePerMonthAzn =
    theoreticalLeakageAzn * (a.detectionRatePct / 100);

  const grossBenefitPerMonthAzn =
    laborSavingPerMonthAzn + recoveredLeakagePerMonthAzn;
  const netBenefitPerMonthAzn =
    grossBenefitPerMonthAzn - a.platformCostPerMonthAzn;

  const roiMultiple =
    a.platformCostPerMonthAzn > 0
      ? grossBenefitPerMonthAzn / a.platformCostPerMonthAzn
      : 0;

  const dailyBenefit = grossBenefitPerMonthAzn / 30;
  const paybackDays =
    dailyBenefit > 0
      ? Math.min(999, a.platformCostPerMonthAzn / dailyBenefit)
      : 999;

  return {
    blendedMinutesPerInvoice: round2(blendedMinutesPerInvoice),
    hoursSavedPerMonth: round2(hoursSavedPerMonth),
    laborSavingPerMonthAzn: round2(laborSavingPerMonthAzn),
    monthlySpendAzn: round2(monthlySpendAzn),
    erroneousInvoicesPerMonth: round2(erroneousInvoicesPerMonth),
    theoreticalLeakageAzn: round2(theoreticalLeakageAzn),
    recoveredLeakagePerMonthAzn: round2(recoveredLeakagePerMonthAzn),
    grossBenefitPerMonthAzn: round2(grossBenefitPerMonthAzn),
    netBenefitPerMonthAzn: round2(netBenefitPerMonthAzn),
    netBenefitPerYearAzn: round2(netBenefitPerMonthAzn * 12),
    roiMultiple: round2(roiMultiple),
    paybackDays: round2(paybackDays),
  };
}
