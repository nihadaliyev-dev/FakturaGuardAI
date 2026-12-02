import { NextRequest, NextResponse } from "next/server";
import { generateSapOdooPayload } from "@/lib/erpExporters";
import type { AuditResult } from "@/types/invoice";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const audit: AuditResult | undefined = body.auditResult;
    const targetSystem: string = body.targetSystem || "1C:Mühasibatlıq 8.3 & SAP S/4HANA";

    if (!audit) {
      return NextResponse.json(
        { ok: false, error: "Audit məlumatı tapılmadı" },
        { status: 400 }
      );
    }

    const payload = generateSapOdooPayload(audit);
    const docNum = `ERP-${Math.floor(90000 + (Date.now() % 9999))}`;

    return NextResponse.json({
      ok: true,
      httpStatus: "200 OK",
      erpDocumentId: docNum,
      targetSystem,
      postedAt: new Date().toISOString(),
      message: `200 OK — Sənəd #${docNum} uğurla yaradıldı (${targetSystem})`,
      payload,
    });
  } catch (err) {
    console.error("ERP webhook simulation error:", err);
    return NextResponse.json(
      { ok: false, error: "ERP sinxronizasiya xətası" },
      { status: 500 }
    );
  }
}
