import { NextRequest, NextResponse } from "next/server";
import { COMPANY_PROFILE } from "@/data/mockErpDb";
import type { AuditResult, DisputeDrafts } from "@/types/invoice";

function formatMoney(n: number): string {
  return n.toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function buildDeterministicDisputeDrafts(audit: AuditResult): DisputeDrafts {
  const inv = audit.invoice;
  const poNum = audit.matchedPo?.poNumber || inv.poNumber;
  const grnNum = audit.matchedGrn?.grnNumber || inv.grnNumber || "GRN-Anbar-Aktı";
  const netBlocked = formatMoney(audit.totalLeakageBlockedAzn);
  const grossBlocked = formatMoney(audit.totalLeakageWithVatAzn);
  const approvedNet = formatMoney(audit.mathSummary.approvedPayableNetAzn);
  const approvedGross = formatMoney(audit.mathSummary.approvedPayableGrossAzn);

  const criticalAnomalies = audit.anomalies.filter(
    (a) => a.severity === "CRITICAL"
  );

  // Azerbaijani bullet list
  const bulletsAz = criticalAnomalies
    .map((a, idx) => {
      if (a.type === "PRICE_OVERCHARGE") {
        return `${idx + 1}. Qiymət uyğunsuzluğu (${a.skuCode || "Məhsul"}): ${poNum} müqaviləsi üzrə razılaşdırılmış qiymət ${a.expectedValue} olduğu halda, fakturada ${a.actualValue} göstərilmişdir. Artıq hesablanmış məbləğ: +${formatMoney(a.financialImpactAzn)} AZN (ƏDV-siz).`;
      }
      if (a.type === "QTY_SHORTAGE") {
        return `${idx + 1}. Anbar miqdar kəsiri (${a.skuCode || "Məhsul"}): Fakturada ${a.actualValue} göstərilsə də, ${grnNum} saylı Anbar Qəbul Aktına əsasən faktiki olaraq ${a.expectedValue} təhvil alınmışdır. Çatışmayan mal üzrə fərq: +${formatMoney(a.financialImpactAzn)} AZN (ƏDV-siz).`;
      }
      return `${idx + 1}. ${a.title}: ${a.description} (Maliyyə fərqi: ${formatMoney(a.financialImpactAzn)} AZN).`;
    })
    .join("\n");

  // Russian bullet list
  const bulletsRu = criticalAnomalies
    .map((a, idx) => {
      if (a.type === "PRICE_OVERCHARGE") {
        return `${idx + 1}. Завышение договорной цены (${a.skuCode || "Позиция"}): согласно заказу на закупку ${poNum} утвержденная цена составляет ${a.expectedValue}, тогда как в счете указано ${a.actualValue}. Сумма переплаты: +${formatMoney(a.financialImpactAzn)} AZN (без НДС).`;
      }
      if (a.type === "QTY_SHORTAGE") {
        return `${idx + 1}. Недостача при приемке на склад (${a.skuCode || "Позиция"}): в счете выставлено ${a.actualValue}, однако согласно Акту приемки склада № ${grnNum} фактически принято ${a.expectedValue}. Сумма расхождения: +${formatMoney(a.financialImpactAzn)} AZN (без НДС).`;
      }
      return `${idx + 1}. Расхождение (${a.skuCode || "Аудит"}): ожидаемое значение — ${a.expectedValue || "-"}, в счете — ${a.actualValue || "-"} (${formatMoney(a.financialImpactAzn)} AZN).`;
    })
    .join("\n");

  // English bullet list
  const bulletsEn = criticalAnomalies
    .map((a, idx) => {
      if (a.type === "PRICE_OVERCHARGE") {
        return `${idx + 1}. Contracted Price Variance (${a.skuCode || "Item"}): Per Purchase Order ${poNum}, the contracted unit price is ${a.expectedValue}, whereas the invoice billed ${a.actualValue}. Overcharge impact: +${formatMoney(a.financialImpactAzn)} AZN (excl. VAT).`;
      }
      if (a.type === "QTY_SHORTAGE") {
        return `${idx + 1}. Warehouse Quantity Shortage (${a.skuCode || "Item"}): Invoice billed ${a.actualValue}, whereas signed Goods Receipt Note ${grnNum} confirms only ${a.expectedValue} physically arrived. Unreceived goods billed: +${formatMoney(a.financialImpactAzn)} AZN (excl. VAT).`;
      }
      return `${idx + 1}. Audit Discrepancy (${a.skuCode || "Check"}): Expected ${a.expectedValue || "valid value"}, billed ${a.actualValue || "discrepant value"} (${formatMoney(a.financialImpactAzn)} AZN).`;
    })
    .join("\n");

  return {
    az: {
      subject: `RƏSMİ ETİRAZ BİLDİRİŞİ: Hesab-faktura № ${inv.invoiceNumber} (${poNum}) — Ödəniş Dayandırıldı`,
      emailBody: `Hörmətli "${inv.supplierName}" rəhbərliyi,

"${COMPANY_PROFILE.name}" (VÖEN: ${COMPANY_PROFILE.voen}) tərəfindən təqdim etdiyiniz ${inv.invoiceDate} tarixli, ${inv.invoiceNumber} nömrəli hesab-faktura (${poNum} saylı Satınalma Sifarişi üzrə) avtomatlaşdırılmış 3-tərəfli maliyyə və anbar auditindən keçirilmişdir.

Yoxlama nəticəsində aşağıdakı uyğunsuzluqlar aşkar edilmişdir:

${bulletsAz}

Yekun Maliyyə Xülasəsi:
• Təqdim edilmiş faktura məbləği (ƏDV-siz): ${formatMoney(audit.mathSummary.calculatedSubtotal)} ${inv.currency}
• Aşkar edilmiş artıq/əsassız məbləğ (ƏDV-siz): ${netBlocked} AZN (18% ƏDV daxil: ${grossBlocked} AZN)
• Təsdiq oluna bilən faktiki ödəniş məbləği: ${approvedNet} AZN (18% ƏDV daxil: ${approvedGross} AZN)

Yuxarıda qeyd olunanlara əsasən, ${inv.invoiceNumber} nömrəli hesab-faktura üzrə ödəniş müvəqqəti olaraq BLOKLANMIŞDIR. Xahiş edirik, ${poNum} müqavilə qiymətlərinə və ${grnNum} saylı Anbar Qəbul Aktına uyğun olaraq dəqiqləşdirilmiş elektron qaimə-fakturanı (e-Qaimə) təqdim edəsiniz.

Hörmətlə,
${COMPANY_PROFILE.chiefAccountant} — Baş Mühasib
${COMPANY_PROFILE.procurementHead} — Satınalma Departamenti
${COMPANY_PROFILE.name} | VÖEN: ${COMPANY_PROFILE.voen}`,
      whatsappBody: `Salam, "${inv.supplierName}" nümayəndəsi. "${COMPANY_PROFILE.name}" üzrə göndərdiyiniz *${inv.invoiceNumber}* nömrəli faktura (${poNum}) üzrə ödəniş avtomatik audit tərəfindən dayandırılıb.

⚠️ *Aşkar edilən fərqlər:*
${bulletsAz}

💰 *Ümumi fərq:* ${netBlocked} AZN (ƏDV-siz) / *${grossBlocked} AZN* (18% ƏDV daxil).
Zəhmət olmasa ${grnNum} anbar aktına və ${poNum} müqavilə qiymətlərinə uyğun düzəliş edilmiş e-Qaimə göndərin.`,
    },
    ru: {
      subject: `ОФИЦИАЛЬНАЯ ПРЕТЕНЗИЯ: Счет-фактура № ${inv.invoiceNumber} (Заказ ${poNum}) — Оплата приостановлена`,
      emailBody: `Уважаемые партнеры «${inv.supplierName}»,

Финансовый отдел ООО «${COMPANY_PROFILE.name}» (ИНН/VÖEN: ${COMPANY_PROFILE.voen}) провел трехстороннюю сверку (3-Way Match) вашего счета-фактуры № ${inv.invoiceNumber} от ${inv.invoiceDate} по Заказу на закупку № ${poNum} и Акту складской приемки № ${grnNum}.

В ходе аудита выявлены следующие критические расхождения:

${bulletsRu}

Финансовый итог сверки:
• Сумма выставленного счета (без НДС): ${formatMoney(audit.mathSummary.calculatedSubtotal)} ${inv.currency}
• Выявленная сумма завышения / недостачи (без НДС): ${netBlocked} AZN (с учетом 18% НДС: ${grossBlocked} AZN)
• Подтвержденная к оплате сумма: ${approvedNet} AZN (с учетом 18% НДС: ${approvedGross} AZN)

Оплата по счету № ${inv.invoiceNumber} временно ЗАБЛОКИРОВАНА. Просим направить скорректированный счет-фактуру (e-Qaimə) и кредитовое авизо в соответствии с ценами договора ${poNum} и фактической приемкой по акту ${grnNum}.

С уважением,
${COMPANY_PROFILE.chiefAccountant} — Главный бухгалтер
${COMPANY_PROFILE.name} (VÖEN: ${COMPANY_PROFILE.voen})`,
      whatsappBody: `Здравствуйте, «${inv.supplierName}»! По счету *${inv.invoiceNumber}* (заказ ${poNum}) для ${COMPANY_PROFILE.name} оплата приостановлена системой аудита.

⚠️ *Выявленные расхождения:*
${bulletsRu}

💰 *Итого переплата:* ${netBlocked} AZN без НДС (*${grossBlocked} AZN* с НДС 18%).
Просим выставить исправленный счет согласно ценам ${poNum} и акту приемки склада ${grnNum}.`,
    },
    en: {
      subject: `FORMAL PAYMENT DISPUTE: Invoice #${inv.invoiceNumber} (PO: ${poNum}) — Payment Placed on Hold`,
      emailBody: `Dear ${inv.supplierName} Accounts Receivable Team,

During our automated 3-Way Procurement & Warehouse Audit at ${COMPANY_PROFILE.name} (Tax ID / VÖEN: ${COMPANY_PROFILE.voen}), discrepancies were identified on Invoice #${inv.invoiceNumber} dated ${inv.invoiceDate} referencing Purchase Order ${poNum} and Warehouse Goods Receipt Note ${grnNum}.

Specifically, the following exceptions were flagged:

${bulletsEn}

Financial Reconciliation Summary:
• Billed Subtotal (excl. VAT): ${formatMoney(audit.mathSummary.calculatedSubtotal)} ${inv.currency}
• Total Disputed Overcharge / Shortage (excl. VAT): ${netBlocked} AZN (${grossBlocked} AZN incl. 18% VAT)
• Approved Payable Amount: ${approvedNet} AZN (${approvedGross} AZN incl. 18% VAT)

Payment for Invoice #${inv.invoiceNumber} is currently BLOCKED pending correction. Please issue a revised invoice / credit note aligned with contracted PO ${poNum} rates and signed warehouse receipt ${grnNum}.

Sincerely,
${COMPANY_PROFILE.chiefAccountant} — Chief Accountant
${COMPANY_PROFILE.procurementHead} — Head of Procurement
${COMPANY_PROFILE.name}`,
      whatsappBody: `Hello ${inv.supplierName} team — Payment for Invoice *#${inv.invoiceNumber}* (${poNum}) to ${COMPANY_PROFILE.name} has been placed on hold due to audit exceptions:

⚠️ *Discrepancies Detected:*
${bulletsEn}

💰 *Total Disputed Variance:* ${netBlocked} AZN excl. VAT (*${grossBlocked} AZN* incl. 18% VAT).
Please issue a revised invoice matching PO ${poNum} and Warehouse Receipt ${grnNum}.`,
    },
    generatedBy: "deterministic-template",
  };
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const audit: AuditResult | undefined = body.auditResult;

    if (!audit) {
      return NextResponse.json(
        { ok: false, error: "Audit nəticəsi təqdim edilməyib" },
        { status: 400 }
      );
    }

    const drafts = buildDeterministicDisputeDrafts(audit);
    return NextResponse.json({
      ok: true,
      drafts,
    });
  } catch (err) {
    console.error("Dispute generation error:", err);
    return NextResponse.json(
      { ok: false, error: "Etiraz məktubu yaradılarkən xəta baş verdi" },
      { status: 500 }
    );
  }
}
