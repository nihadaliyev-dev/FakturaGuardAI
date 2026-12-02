#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
FakturaGuard AI — Test Invoice PDF Generator
=============================================
Generates 3 realistic supplier invoice PDFs for end-to-end testing of the
upload -> Vision extraction -> semantic SKU mapping -> 3-way match pipeline.

Every value below is cross-referenced against src/data/mockErpDb.ts
(PURCHASE_ORDERS, WAREHOUSE_GRNS, ERP_SKUS) so each file has a single,
deterministic expected audit outcome.

Run:  python generate_test_invoices.py
"""

import os
from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.lib.colors import HexColor
from reportlab.pdfgen import canvas
from reportlab.pdfbase import pdfmetrics
from reportlab.pdfbase.ttfonts import TTFont

# --- Fonts: Arial carries Azerbaijani (ə, ğ, ı, ş) + Cyrillic + ² ---------
FONT_DIR = r"C:\Windows\Fonts"
pdfmetrics.registerFont(TTFont("AZ", os.path.join(FONT_DIR, "arial.ttf")))
pdfmetrics.registerFont(TTFont("AZ-B", os.path.join(FONT_DIR, "arialbd.ttf")))
REG, BOLD = "AZ", "AZ-B"

NAVY = HexColor("#0F172A")
SLATE = HexColor("#334155")
GREY = HexColor("#64748B")
LINE = HexColor("#CBD5E1")
ZEBRA = HexColor("#F1F5F9")
ACCENT = HexColor("#1D4ED8")

W, H = A4
M = 18 * mm  # margin

BUYER = {
    "name": "AzərSənaye İstehsalat MMC",
    "voen": "1300492811",
    "addr": "Sumqayıt Kimya Sənaye Parkı, Sülh küçəsi 48, AZ5000",
}


def money(v):
    return f"{v:,.2f}"


def draw_invoice(path, inv):
    """inv: dict describing one supplier invoice."""
    L = inv["labels"]
    c = canvas.Canvas(path, pagesize=A4)
    c.setTitle(inv["number"])
    c.setAuthor(inv["supplier"]["name"])
    c.setSubject(L["doctype"])

    # ---------------- Header band ----------------
    c.setFillColor(NAVY)
    c.rect(0, H - 34 * mm, W, 34 * mm, fill=1, stroke=0)

    c.setFillColor(HexColor("#FFFFFF"))
    c.setFont(BOLD, 15)
    c.drawString(M, H - 15 * mm, L["doctype"])
    c.setFont(REG, 8.5)
    c.setFillColor(HexColor("#93C5FD"))
    c.drawString(M, H - 20.5 * mm, L["subtitle"])

    # right-side meta
    c.setFont(BOLD, 9)
    c.setFillColor(HexColor("#FFFFFF"))
    meta = [
        (L["no"], inv["number"]),
        (L["date"], inv["date"]),
        (L["currency"], inv["currency"]),
    ]
    y = H - 13 * mm
    for k, v in meta:
        c.setFont(REG, 8)
        c.setFillColor(HexColor("#94A3B8"))
        c.drawRightString(W - M - 32 * mm, y, k)
        c.setFont(BOLD, 9)
        c.setFillColor(HexColor("#FFFFFF"))
        c.drawRightString(W - M, y, v)
        y -= 5.6 * mm

    # ---------------- Party boxes ----------------
    top = H - 42 * mm
    bw = (W - 2 * M - 6 * mm) / 2
    for i, (title, p) in enumerate(
        [(L["seller"], inv["supplier"]), (L["buyer"], BUYER)]
    ):
        x = M + i * (bw + 6 * mm)
        c.setStrokeColor(LINE)
        c.setFillColor(HexColor("#F8FAFC"))
        c.roundRect(x, top - 26 * mm, bw, 26 * mm, 2 * mm, fill=1, stroke=1)
        c.setFillColor(GREY)
        c.setFont(BOLD, 6.8)
        c.drawString(x + 3 * mm, top - 5 * mm, title.upper())
        c.setFillColor(NAVY)
        c.setFont(BOLD, 9.5)
        c.drawString(x + 3 * mm, top - 10.5 * mm, p["name"])
        c.setFillColor(SLATE)
        c.setFont(REG, 7.6)
        c.drawString(x + 3 * mm, top - 15 * mm, f"{L['taxid']}: {p['voen']}")
        c.drawString(x + 3 * mm, top - 19 * mm, p.get("addr", "")[:58])
        if p.get("iban"):
            c.drawString(x + 3 * mm, top - 23 * mm, f"IBAN: {p['iban']}")

    # ---------------- Reference strip ----------------
    ry = top - 32 * mm
    c.setStrokeColor(LINE)
    c.setFillColor(HexColor("#EFF6FF"))
    c.rect(M, ry - 11 * mm, W - 2 * M, 11 * mm, fill=1, stroke=1)
    refs = [
        (L["po"], inv["po"]),
        (L["grn"], inv["grn"]),
        (L["terms"], inv["terms"]),
    ]
    cw = (W - 2 * M) / len(refs)
    for i, (k, v) in enumerate(refs):
        x = M + i * cw + 3 * mm
        c.setFont(REG, 6.6)
        c.setFillColor(GREY)
        c.drawString(x, ry - 4 * mm, k.upper())
        c.setFont(BOLD, 8.4)
        c.setFillColor(ACCENT if i < 2 else SLATE)
        c.drawString(x, ry - 8.4 * mm, v)

    # ---------------- Line item table ----------------
    ty = ry - 18 * mm
    cols = [M, M + 9 * mm, W - M - 62 * mm, W - M - 44 * mm, W - M - 24 * mm, W - M]
    c.setFillColor(NAVY)
    c.rect(M, ty - 8 * mm, W - 2 * M, 8 * mm, fill=1, stroke=0)
    c.setFillColor(HexColor("#FFFFFF"))
    c.setFont(BOLD, 7.4)
    c.drawString(cols[0] + 2 * mm, ty - 5.4 * mm, "#")
    c.drawString(cols[1], ty - 5.4 * mm, L["desc"])
    c.drawRightString(cols[3] - 2 * mm, ty - 5.4 * mm, L["qty"])
    c.drawRightString(cols[4] - 2 * mm, ty - 5.4 * mm, L["price"])
    c.drawRightString(cols[5] - 2 * mm, ty - 5.4 * mm, f"{L['amount']} ({inv['currency']})")

    rh = 9.5 * mm
    y = ty - 8 * mm
    for idx, it in enumerate(inv["lines"]):
        y -= rh
        if idx % 2 == 0:
            c.setFillColor(ZEBRA)
            c.rect(M, y, W - 2 * M, rh, fill=1, stroke=0)
        c.setStrokeColor(LINE)
        c.setLineWidth(0.4)
        c.line(M, y, W - M, y)

        c.setFillColor(GREY)
        c.setFont(REG, 8)
        c.drawString(cols[0] + 2 * mm, y + 3.4 * mm, str(idx + 1))

        c.setFillColor(NAVY)
        c.setFont(BOLD, 8.3)
        c.drawString(cols[1], y + 5.2 * mm, it["desc"])
        if it.get("note"):
            c.setFillColor(GREY)
            c.setFont(REG, 6.6)
            c.drawString(cols[1], y + 1.6 * mm, it["note"])

        c.setFillColor(SLATE)
        c.setFont(REG, 8.3)
        c.drawRightString(cols[3] - 2 * mm, y + 3.4 * mm, f"{it['qty']:g} {it['unit']}")
        c.drawRightString(cols[4] - 2 * mm, y + 3.4 * mm, money(it["price"]))
        c.setFillColor(NAVY)
        c.setFont(BOLD, 8.3)
        c.drawRightString(cols[5] - 2 * mm, y + 3.4 * mm, money(it["total"]))

    # ---------------- Totals ----------------
    sub = sum(i["total"] for i in inv["lines"])
    vat = round(sub * 0.18, 2)
    grand = round(sub + vat, 2)

    by = y - 6 * mm
    bx = W - M - 72 * mm
    for label, val, strong in [
        (L["subtotal"], sub, False),
        (L["vat"], vat, False),
    ]:
        c.setFont(REG, 8.4)
        c.setFillColor(SLATE)
        c.drawString(bx, by, label)
        c.setFont(BOLD, 8.8)
        c.setFillColor(NAVY)
        c.drawRightString(W - M - 2 * mm, by, f"{money(val)} {inv['currency']}")
        by -= 6 * mm

    c.setFillColor(NAVY)
    c.rect(bx - 3 * mm, by - 9 * mm, W - M - bx + 3 * mm, 10 * mm, fill=1, stroke=0)
    c.setFillColor(HexColor("#FFFFFF"))
    c.setFont(BOLD, 9)
    c.drawString(bx, by - 5.6 * mm, L["grand"])
    c.setFillColor(HexColor("#38BDF8"))
    c.setFont(BOLD, 10)
    c.drawRightString(W - M - 2 * mm, by - 5.6 * mm, f"{money(grand)} {inv['currency']}")

    # ---------------- Footer ----------------
    fy = by - 20 * mm
    if inv.get("footnote"):
        c.setFillColor(GREY)
        c.setFont(REG, 7.2)
        c.drawString(M, fy, inv["footnote"])
        fy -= 6 * mm

    c.setStrokeColor(LINE)
    c.line(M, fy - 2 * mm, M + 55 * mm, fy - 2 * mm)
    c.line(W - M - 55 * mm, fy - 2 * mm, W - M, fy - 2 * mm)
    c.setFillColor(GREY)
    c.setFont(REG, 7)
    c.drawString(M, fy - 6 * mm, L["sig_seller"])
    c.drawRightString(W - M, fy - 6 * mm, L["sig_buyer"])

    c.setFont(REG, 6.4)
    c.setFillColor(HexColor("#94A3B8"))
    c.drawCentredString(W / 2, 12 * mm, inv["supplier"]["name"] + "  •  " + inv["number"])

    c.showPage()
    c.save()
    return sub, vat, grand


# =========================================================================
# LABELS
# =========================================================================
AZ = dict(
    doctype="ELEKTRON QAİMƏ-FAKTURA",
    subtitle="Azərbaycan Respublikası  •  Mal və materialların təhvil-təslimi",
    no="SƏNƏD №", date="TARİX", currency="VALYUTA",
    seller="Təchizatçı (Satıcı)", buyer="Alıcı (Sifarişçi)", taxid="VÖEN",
    po="Satınalma Sifarişi (PO)", grn="Anbar Qəbul Aktı (GRN)", terms="Ödəniş şərtləri",
    desc="Malın / materialın adı", qty="Miqdar", price="Vahid qiymət", amount="Məbləğ",
    subtotal="ƏDV-siz məbləğ (Subtotal):", vat="ƏDV (18%):", grand="YEKUN ÖDƏNİLƏCƏK:",
    sig_seller="Təchizatçı imzası / möhür", sig_buyer="Alıcı (qəbul edən) imzası",
)
EN = dict(
    doctype="COMMERCIAL INVOICE",
    subtitle="International supply of industrial components  •  CPT Baku",
    no="INVOICE No", date="DATE", currency="CURRENCY",
    seller="Seller / Supplier", buyer="Buyer / Consignee", taxid="Tax ID",
    po="Purchase Order", grn="Goods Receipt Note", terms="Payment terms",
    desc="Description of goods", qty="Qty", price="Unit price", amount="Amount",
    subtotal="Subtotal (excl. VAT):", vat="VAT (18%):", grand="TOTAL DUE:",
    sig_seller="Authorised signature / stamp", sig_buyer="Received by",
)

# =========================================================================
# TEST FILE 1 — expected GREEN (auto-approve)
# PO-2026-102 / GRN-2026-405 — Xəzər Elektromexanika ASC
# =========================================================================
INV1 = dict(
    number="INV-2026-0957", date="2026-12-01", currency="AZN", labels=AZ,
    supplier=dict(name="Xəzər Elektromexanika ASC", voen="1500882191",
                  addr="Bakı şəh., Xətai ray., Nobel pr. 23A",
                  iban="AZ29NICB38090019441234567890"),
    po="PO-2026-102", grn="GRN-2026-405", terms="Köçürmə — 30 təqvim günü",
    lines=[
        dict(desc="Güc Kabeli NYY-J 4x16 mm² (Mis)", note="Qablaşdırma: rulon = 100 metr",
             qty=5, unit="rulon", price=1480.00, total=7400.00),
        dict(desc="Təzyiq Sensoru Danfoss MBS 3000 (0-16 bar)",
             note="Kalibrləmə pasportu əlavə olunub", qty=12, unit="ədəd",
             price=195.00, total=2340.00),
    ],
    footnote="Mallar GRN-2026-405 saylı Anbar Qəbul Aktı üzrə tam həcmdə təhvil verilmişdir.",
)

# =========================================================================
# TEST FILE 2 — expected RED (price overcharge, foreign currency)
# PO-2026-103 / GRN-2026-407 — Bosphorus Endüstriyel Makina A.Ş. (USD)
# =========================================================================
INV2 = dict(
    number="INV-TR-2026-4417", date="2026-12-01", currency="USD", labels=EN,
    supplier=dict(name="Bosphorus Endüstriyel Makina A.Ş.", voen="9900412081",
                  addr="İkitelli OSB, Başakşehir, İstanbul, Türkiye",
                  iban="TR330006100519786457841326"),
    po="PO-2026-103", grn="GRN-2026-407", terms="SWIFT transfer — CPT Baku",
    lines=[
        dict(desc="Festo Pneumatic Cylinder DSBC-63-200", note="HS code 8412.31 — origin DE",
             qty=8, unit="pcs", price=210.00, total=1680.00),
        dict(desc="Масло редукторное Mobilgear 600 XP 220 (20л канистр)",
             note="Industrial gear oil — 8 canisters x 20 L", qty=8, unit="kanistr",
             price=108.00, total=864.00),
    ],
    footnote="Customs declaration GB-44912.  Invoice issued in USD — CBAR rate applies at posting date.",
)

# =========================================================================
# TEST FILE 3 — unit-of-measure trap + off-contract item
# PO-2026-104 / GRN-2026-409 — AvroTexnika Supply LLC
# =========================================================================
INV3 = dict(
    number="INV-2026-0968", date="2026-12-02", currency="AZN", labels=AZ,
    supplier=dict(name="AvroTexnika Supply LLC", voen="1701122331",
                  addr="Bakı şəh., Nizami ray., H.Əliyev pr. 114",
                  iban="AZ19IBAZ38090019449102831105"),
    po="PO-2026-104", grn="GRN-2026-409", terms="Köçürmə — 10 gün",
    lines=[
        dict(desc="Metal Bərkidici Bolt M12x40 (Qutu 100 əd)",
             note="Miqdar ƏDƏD ilə göstərilib (20 qutu x 100 əd)",
             qty=2000, unit="ədəd", price=1.20, total=2400.00),
        dict(desc="Kontaktor Siemens 3RT2026-1BB40 (24V DC)", note="Orijinal qablaşdırma",
             qty=10, unit="ədəd", price=85.00, total=850.00),
        dict(desc="Altıbucaqlı Qayka M12 DIN 934 (Sinklənmiş)",
             note="Əlavə sifariş — müqavilədə nəzərdə tutulmayıb",
             qty=500, unit="ədəd", price=0.35, total=175.00),
    ],
    footnote="Qeyd: 3-cü sətir PO-2026-104 müqaviləsinə daxil deyil (şifahi razılaşma əsasında).",
)

if __name__ == "__main__":
    here = os.path.dirname(os.path.abspath(__file__))
    targets = [
        ("INV-2026-0957_Xezer-Elektromexanika_PO-2026-102.pdf", INV1),
        ("INV-TR-2026-4417_Bosphorus_PO-2026-103_USD.pdf", INV2),
        ("INV-2026-0968_AvroTexnika_PO-2026-104.pdf", INV3),
    ]
    for fname, data in targets:
        p = os.path.join(here, fname)
        sub, vat, grand = draw_invoice(p, data)
        size = os.path.getsize(p)
        print(f"{fname}")
        print(f"   subtotal {money(sub)} | VAT {money(vat)} | total {money(grand)} "
              f"{data['currency']}  ({size:,} bytes)")
