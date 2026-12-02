/**
 * Real 1C:Предприятие 8 integration over the standard OData interface.
 *
 * 1C publishes every configuration object at `/<base>/odata/standard.odata/` once
 * "Публикация на веб-сервере → OData" is enabled. That endpoint is part of the
 * platform, not of any particular configuration, so this client works against a
 * stock 1C:Бухгалтерия without a single line of 1C-side code.
 *
 * What it deliberately does NOT do: create master data. If the supplier is not
 * already in `Справочник.Контрагенты`, or a SKU is not in
 * `Справочник.Номенклатура`, the push stops and says so. An AP agent that
 * silently invents counterparties in a production accounting base is a far worse
 * problem than one that refuses to post.
 *
 * When the environment is not configured the caller gets `mode: "simulated"` and
 * must label it as such in the UI — see `/api/export-erp`.
 */

import { generate1CXml } from "@/lib/erpExporters";
import type { CatalogItem } from "@/lib/catalogSource";
import type { AuditResult, BaseUnit } from "@/types/invoice";

export interface OneCConfig {
  baseUrl: string;
  username: string;
  password: string;
  documentEntity: string;
  counterpartyEntity: string;
  itemEntity: string;
  organizationInn: string | null;
}

export type OneCStage =
  | "config"
  | "probe"
  | "counterparty"
  | "items"
  | "post"
  | "done";

export interface OneCPushResult {
  mode: "live" | "simulated";
  ok: boolean;
  stage: OneCStage;
  httpStatus: number | null;
  documentRef: string | null;
  documentNumber: string | null;
  /** Azerbaijani, shown verbatim in the export modal. */
  message: string;
  /** Step-by-step log, Azerbaijani — what was actually attempted. */
  steps: string[];
  /** The CommerceML 2.08 document, always produced regardless of mode. */
  commerceMlXml: string;
}

const REQUEST_TIMEOUT_MS = 12_000;

/** Reads the 1C connection from the environment. Returns null when unconfigured. */
export function readOneCConfig(): OneCConfig | null {
  const baseUrl = process.env.ONEC_ODATA_URL?.trim();
  const username = process.env.ONEC_USERNAME?.trim();
  const password = process.env.ONEC_PASSWORD;

  if (!baseUrl || !username || password === undefined || password === "") {
    return null;
  }

  return {
    baseUrl: baseUrl.replace(/\/+$/, ""),
    username,
    password,
    documentEntity:
      process.env.ONEC_DOCUMENT_ENTITY?.trim() ||
      "Document_ПоступлениеТоваровУслуг",
    counterpartyEntity:
      process.env.ONEC_COUNTERPARTY_ENTITY?.trim() || "Catalog_Контрагенты",
    itemEntity:
      process.env.ONEC_ITEM_ENTITY?.trim() || "Catalog_Номенклатура",
    organizationInn: process.env.ONEC_ORGANIZATION_INN?.trim() || null,
  };
}

/** True when a live 1C base is wired up. Safe to call from a route handler. */
export function isOneCConfigured(): boolean {
  return readOneCConfig() !== null;
}

/** Host only — never the credentials. Used for the UI badge. */
export function describeOneCTarget(): string | null {
  const cfg = readOneCConfig();
  if (!cfg) return null;
  try {
    const u = new URL(cfg.baseUrl);
    return `${u.host}${u.pathname}`;
  } catch {
    return cfg.baseUrl;
  }
}

function authHeader(cfg: OneCConfig): string {
  return `Basic ${Buffer.from(`${cfg.username}:${cfg.password}`).toString(
    "base64"
  )}`;
}

async function odataFetch(
  cfg: OneCConfig,
  path: string,
  init: RequestInit = {}
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(`${cfg.baseUrl}${path}`, {
      ...init,
      signal: controller.signal,
      headers: {
        Authorization: authHeader(cfg),
        Accept: "application/json",
        ...(init.body ? { "Content-Type": "application/json" } : {}),
        ...(init.headers ?? {}),
      },
      cache: "no-store",
    });
  } finally {
    clearTimeout(timer);
  }
}

/** OData string literals are single-quoted; an embedded quote is doubled. */
function odataString(value: string): string {
  return `'${value.replace(/'/g, "''")}'`;
}

interface OneCRef {
  Ref_Key: string;
  Description?: string;
  Code?: string;
  Number?: string;
  Номер?: string;
}

async function findFirst(
  cfg: OneCConfig,
  entity: string,
  filter: string
): Promise<OneCRef | null> {
  const res = await odataFetch(
    cfg,
    `/${entity}?$filter=${encodeURIComponent(filter)}&$top=1&$format=json`
  );
  if (!res.ok) {
    throw new Error(`${entity}: HTTP ${res.status}`);
  }
  const json = (await res.json()) as { value?: OneCRef[] };
  return json.value?.[0] ?? null;
}

/**
 * Reads `Справочник.Номенклатура` so the composer can price a document against
 * the live 1C catalogue instead of the demo one.
 *
 * Reading is the easy half of the integration — a GET with no master-data
 * consequences — which is why the catalogue source is the right place to start
 * when wiring a new ERP. The mapping below is the stock 1C:Бухгалтерия field
 * set; a modified configuration needs these names remapped.
 */
export async function fetchOneCCatalog(): Promise<{
  items: CatalogItem[];
  error: string | null;
}> {
  const cfg = readOneCConfig();
  if (!cfg) return { items: [], error: null };

  try {
    const res = await odataFetch(
      cfg,
      `/${cfg.itemEntity}?$filter=${encodeURIComponent(
        "DeletionMark eq false"
      )}&$top=500&$format=json`
    );
    if (!res.ok) {
      return { items: [], error: `1C kataloqu oxunmadı: HTTP ${res.status}` };
    }

    const json = (await res.json()) as { value?: OneCCatalogRow[] };
    const items: CatalogItem[] = (json.value ?? [])
      .filter((r) => r.Артикул || r.Code)
      .map((r) => ({
        skuCode: String(r.Артикул || r.Code),
        erpName: String(r.Description ?? r.Артикул ?? r.Code),
        category: String(r.ВидНоменклатуры ?? "1C nomenklaturası"),
        baseUnit: mapOneCUnit(r.ЕдиницаИзмерения),
        glAccount: "205 - Xammal və materiallar",
        standardPriceAzn: Number(r.Цена ?? 0),
        aliases: [String(r.НаименованиеПолное ?? "")].filter(Boolean),
        // 1C carries packaging in a separate register; absent it, no multiplier
        // is invented — the composer shows the raw unit instead.
        conversionRules: [],
      }));

    return { items, error: null };
  } catch (err) {
    return {
      items: [],
      error: `1C kataloqu oxunmadı: ${
        err instanceof Error ? err.message : "naməlum xəta"
      }`,
    };
  }
}

interface OneCCatalogRow {
  Ref_Key?: string;
  Code?: string;
  Артикул?: string;
  Description?: string;
  НаименованиеПолное?: string;
  ВидНоменклатуры?: string;
  ЕдиницаИзмерения?: string;
  Цена?: number;
}

/** 1C unit names → the five base units this engine normalises to. */
function mapOneCUnit(value: string | undefined): BaseUnit {
  const v = (value ?? "").toLowerCase();
  if (v.includes("литр") || v.includes("л")) return "litr";
  if (v.includes("кг") || v.includes("килограмм")) return "kq";
  if (v.includes("метр") || v.includes("м")) return "metr";
  if (v.includes("компл")) return "dəst";
  return "ədəd";
}

/**
 * Pushes an audited invoice into 1C as a goods-receipt document.
 *
 * Only ever called for an invoice the engine approved — a RED verdict must not
 * reach the accounting base at all, which is the whole point of the product.
 */
export async function pushToOneC(audit: AuditResult): Promise<OneCPushResult> {
  const commerceMlXml = generate1CXml(audit);
  const cfg = readOneCConfig();

  if (!cfg) {
    return {
      mode: "simulated",
      ok: true,
      stage: "config",
      httpStatus: null,
      documentRef: null,
      documentNumber: `SIM-${audit.auditId.slice(-6).toUpperCase()}`,
      message:
        "Simulyasiya rejimi — canlı 1C bazası qoşulmayıb. CommerceML 2.08 sənədi hazırdır və yüklənə bilər.",
      steps: [
        "ONEC_ODATA_URL / ONEC_USERNAME / ONEC_PASSWORD təyin edilməyib.",
        "CommerceML 2.08 sənədi yaradıldı — fayl olaraq 1C mübadilə qovluğuna qoyula bilər.",
      ],
      commerceMlXml,
    };
  }

  const steps: string[] = [];
  const inv = audit.invoice;

  try {
    // 1. Is the base reachable and is the document entity actually published?
    const metaRes = await odataFetch(cfg, "/$metadata");
    if (!metaRes.ok) {
      return {
        mode: "live",
        ok: false,
        stage: "probe",
        httpStatus: metaRes.status,
        documentRef: null,
        documentNumber: null,
        message: `1C OData cavab vermədi: HTTP ${metaRes.status}. İstifadəçi adı/şifrə və ya nəşr parametrlərini yoxlayın.`,
        steps: [`GET ${cfg.baseUrl}/$metadata → HTTP ${metaRes.status}`],
        commerceMlXml,
      };
    }
    const metadata = await metaRes.text();
    steps.push(`GET /$metadata → 200 OK (${metadata.length} bayt sxem)`);

    if (!metadata.includes(cfg.documentEntity)) {
      return {
        mode: "live",
        ok: false,
        stage: "probe",
        httpStatus: 200,
        documentRef: null,
        documentNumber: null,
        message: `Baza qoşuldu, lakin "${cfg.documentEntity}" OData interfeysinə daxil edilməyib. 1C-də "Публикация → OData → Состав" bölməsindən əlavə edin.`,
        steps,
        commerceMlXml,
      };
    }
    steps.push(`Sxemdə "${cfg.documentEntity}" tapıldı.`);

    // 2. Supplier must already exist. Never create one from an invoice.
    const supplier = await findFirst(
      cfg,
      cfg.counterpartyEntity,
      `ИНН eq ${odataString(inv.supplierVoen)}`
    );
    if (!supplier) {
      return {
        mode: "live",
        ok: false,
        stage: "counterparty",
        httpStatus: 200,
        documentRef: null,
        documentNumber: null,
        message: `VÖEN ${inv.supplierVoen} 1C kontragentlər sorğu kitabçasında yoxdur. Agent mühasibat bazasında yeni kontragent yaratmır — əvvəlcə 1C-də qeydiyyatdan keçirin.`,
        steps: [
          ...steps,
          `${cfg.counterpartyEntity}?$filter=ИНН eq '${inv.supplierVoen}' → 0 nəticə`,
        ],
        commerceMlXml,
      };
    }
    steps.push(
      `Kontragent tapıldı: ${supplier.Description ?? inv.supplierName} (${supplier.Ref_Key})`
    );

    // 3. Every mapped SKU must resolve to a Номенклатура element.
    const itemRefs = new Map<string, string>();
    const missing: string[] = [];
    for (const line of audit.auditedLines) {
      if (!line.mappedSkuCode) {
        missing.push(`sətir #${line.lineNumber} (SKU təyin edilməyib)`);
        continue;
      }
      if (itemRefs.has(line.mappedSkuCode)) continue;
      const item = await findFirst(
        cfg,
        cfg.itemEntity,
        `Артикул eq ${odataString(line.mappedSkuCode)}`
      );
      if (!item) {
        missing.push(line.mappedSkuCode);
      } else {
        itemRefs.set(line.mappedSkuCode, item.Ref_Key);
      }
    }
    if (missing.length > 0) {
      return {
        mode: "live",
        ok: false,
        stage: "items",
        httpStatus: 200,
        documentRef: null,
        documentNumber: null,
        message: `1C nomenklaturasında tapılmayan mövqelər: ${missing.join(
          ", "
        )}. Sənəd göndərilmədi.`,
        steps: [...steps, `${cfg.itemEntity} üzrə ${missing.length} uyğunsuzluq`],
        commerceMlXml,
      };
    }
    steps.push(`${itemRefs.size} nomenklatura mövqeyi uyğunlaşdırıldı.`);

    // 4. Post the document. Posted=false on purpose: a human in 1C decides when
    //    it hits the ledger; the agent delivers a prepared, traceable document.
    const docBody: Record<string, unknown> = {
      Date: `${inv.invoiceDate}T00:00:00`,
      Контрагент_Key: supplier.Ref_Key,
      ВходящийДокументНомер: inv.invoiceNumber,
      ВходящийДокументДата: `${inv.invoiceDate}T00:00:00`,
      СуммаДокумента: Number(
        audit.mathSummary.approvedPayableGrossAzn.toFixed(2)
      ),
      Комментарий: `FakturaGuard ${audit.status}: ${audit.statusLabelAz} · audit ${audit.auditId}`,
      Posted: false,
      Товары: audit.auditedLines.map((line, idx) => ({
        LineNumber: String(idx + 1),
        Номенклатура_Key: itemRefs.get(line.mappedSkuCode as string),
        Количество: line.normalizedQty,
        Цена: Number(
          (line.normalizedQty > 0
            ? line.calculatedLineTotal / line.normalizedQty
            : 0
          ).toFixed(4)
        ),
        Сумма: Number(line.calculatedLineTotal.toFixed(2)),
        СуммаНДС: Number(
          ((line.calculatedLineTotal * inv.vatRate) / 100).toFixed(2)
        ),
      })),
    };

    const postRes = await odataFetch(cfg, `/${cfg.documentEntity}?$format=json`, {
      method: "POST",
      body: JSON.stringify(docBody),
    });

    const rawText = await postRes.text();
    if (!postRes.ok) {
      return {
        mode: "live",
        ok: false,
        stage: "post",
        httpStatus: postRes.status,
        documentRef: null,
        documentNumber: null,
        message: `1C sənədi qəbul etmədi: HTTP ${postRes.status}. ${rawText.slice(
          0,
          300
        )}`,
        steps: [...steps, `POST /${cfg.documentEntity} → HTTP ${postRes.status}`],
        commerceMlXml,
      };
    }

    let created: OneCRef = {} as OneCRef;
    try {
      created = JSON.parse(rawText) as OneCRef;
    } catch {
      /* 1C answered 2xx with a non-JSON body — the document still exists. */
    }

    const number = created.Номер ?? created.Number ?? null;
    steps.push(`POST /${cfg.documentEntity} → HTTP ${postRes.status}`);

    return {
      mode: "live",
      ok: true,
      stage: "done",
      httpStatus: postRes.status,
      documentRef: created.Ref_Key ?? null,
      documentNumber: number,
      message: `1C-də sənəd yaradıldı${
        number ? ` № ${number}` : ""
      } — keçirilməmiş (Posted=false) vəziyyətdə, mühasibin təsdiqini gözləyir.`,
      steps,
      commerceMlXml,
    };
  } catch (err) {
    const reason =
      err instanceof Error && err.name === "AbortError"
        ? `Sorğu ${REQUEST_TIMEOUT_MS / 1000} saniyədə cavab vermədi.`
        : err instanceof Error
          ? err.message
          : "Naməlum xəta";
    return {
      mode: "live",
      ok: false,
      stage: steps.length === 0 ? "probe" : "post",
      httpStatus: null,
      documentRef: null,
      documentNumber: null,
      message: `1C ilə əlaqə qurula bilmədi: ${reason}`,
      steps,
      commerceMlXml,
    };
  }
}
