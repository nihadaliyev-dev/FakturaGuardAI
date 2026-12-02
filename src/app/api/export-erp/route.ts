import { NextRequest, NextResponse } from "next/server";
import { generateSapOdooPayload } from "@/lib/erpExporters";
import { describeOneCTarget, pushToOneC } from "@/lib/onecClient";
import type { AuditResult } from "@/types/invoice";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const audit: AuditResult | undefined = body.auditResult;
    const targetSystem: string =
      body.targetSystem || "1C:Mühasibatlıq 8.3 (CommerceML 2.08 / OData)";

    if (!audit) {
      return NextResponse.json(
        { ok: false, error: "Audit məlumatı tapılmadı" },
        { status: 400 }
      );
    }

    // A blocked invoice must never reach the accounting base. Refusing the post
    // is the product, not an error condition.
    if (audit.status === "RED") {
      return NextResponse.json(
        {
          ok: false,
          mode: "blocked",
          targetSystem,
          message:
            "Sənəd ERP-yə göndərilmədi: audit nəticəsi QIRMIZI. Əvvəlcə təchizatçı ilə fərq həll edilməlidir.",
          error: "RED audit — ERP göndərişi bloklandı",
        },
        { status: 409 }
      );
    }

    const result = await pushToOneC(audit);

    return NextResponse.json({
      ok: result.ok,
      mode: result.mode,
      stage: result.stage,
      httpStatus: result.httpStatus,
      erpDocumentId: result.documentNumber ?? result.documentRef,
      erpDocumentRef: result.documentRef,
      targetSystem,
      oneCTarget: describeOneCTarget(),
      postedAt: new Date().toISOString(),
      message: result.message,
      steps: result.steps,
      commerceMlXml: result.commerceMlXml,
      payload: generateSapOdooPayload(audit),
    });
  } catch (err) {
    console.error("ERP push error:", err);
    return NextResponse.json(
      { ok: false, error: "ERP sinxronizasiya xətası" },
      { status: 500 }
    );
  }
}
