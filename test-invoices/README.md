# FakturaGuard AI — Test Fakturaları (Test Invoices)

3 ədəd real PDF hesab-faktura. Hər biri `src/data/mockErpDb.ts` faylındakı
faktiki PO / GRN / SKU məlumatları ilə uzlaşdırılıb, ona görə də **gözlənilən
nəticə deterministikdir** və aşağıda dəqiq göstərilib.

Yenidən yaratmaq üçün: `python generate_test_invoices.py`

> ⚠️ **Bu fayllar yalnız "Canlı AI API" rejimində sınaqdan keçirilməlidir.**
> "Demo Sürətli Rejim"də `inferFallbackFromUpload()` tanınmayan hər hansı yüklənmiş
> faylı avtomatik olaraq **Tələ Fakturası (INV-2026-0912)** kimi qaytarır — yəni
> ekranda bu PDF-lərin deyil, AvroTexnika nümunəsinin nəticəsini görəcəksiniz.

---

## 1. `INV-2026-0957_Xezer-Elektromexanika_PO-2026-102.pdf`

**Gözlənilən nəticə: 🟢 YAŞIL — Avto-Təsdiq**

| | |
|---|---|
| Təchizatçı | Xəzər Elektromexanika ASC (VÖEN 1500882191) |
| Sənədlər | PO-2026-102 • GRN-2026-405 |
| Məbləğ | 9,740.00 + 18% ƏDV = **11,493.20 AZN** |
| Sızma | **0.00 AZN** |

> ✅ **Canlı sınaqdan keçirilib** (`gemini-3.5-flash-lite`): GREEN, 0.00 AZN, əminlik 100/100.
> İlk sınaqda SARI alınmışdı — səbəbi `confidenceScore` şkala uyğunsuzluğu idi
> (model 0–1 qaytarırdı, mühərrik isə faiz kimi oxuyurdu). Düzəldilib:
> `aiExtractor.ts` → `normalizeConfidenceScale()`.

**Nəyi yoxlayır:**
- Ölçü vahidi çevrilməsi: `5 rulon → 500 metr` (SKU-7040, `1 baraban = 100 metr` qaydası)
- Qiymətlərin müqavilə ilə tam uyğunluğu (14.80 AZN/metr, 195.00 AZN/ədəd)
- Anbar qəbulunun tam olması (500 metr, 12 ədəd)
- **Yalançı dublikat xəbərdarlığının olmaması:** bu fakturanın məbləği (11,493.20 AZN)
  tarixçədə artıq ödənilmiş `INV-2026-0815` ilə eynidir, lakin faktura nömrəsi
  fərqlidir → sistem dublikat kimi işarələməməlidir.

---

## 2. `INV-TR-2026-4417_Bosphorus_PO-2026-103_USD.pdf`

**Gözlənilən nəticə: 🔴 QIRMIZI — Ödəniş Bloklandı**

| | |
|---|---|
| Təchizatçı | Bosphorus Endüstriyel Makina A.Ş. (VÖEN 9900412081) |
| Sənədlər | PO-2026-103 • GRN-2026-407 |
| Məbləğ | 2,544.00 + 18% ƏDV = **3,001.92 USD** (MB məzənnəsi 1.70) |
| Sızma | **408.00 AZN** (ƏDV ilə **481.44 AZN**) |
| Təsdiqlənən | 4,621.82 AZN (ƏDV ilə) |

**Nəyi yoxlayır — bunların heç biri mövcud demo nümunələrində YOXDUR:**
- **Xarici valyuta (USD) üzrə üzləşdirmə:** 210.00 USD × 1.70 = 357.00 AZN/ədəd,
  müqavilə qiyməti isə 180.00 USD × 1.70 = 306.00 AZN/ədəd → fərq 51.00 × 8 = 408.00 AZN
- Çoxdilli oxunuş bir sənəddə: **EN** (`Festo Pneumatic Cylinder`) + **RU**
  (`Масло редукторное ... 20л канистр`)
- Kiril əlifbası + vahid çevrilməsi birlikdə: `8 kanistr → 160 litr`
- İngilis dilli beynəlxalq "Commercial Invoice" şablonunun oxunması

---

## 3. `INV-2026-0968_AvroTexnika_PO-2026-104.pdf`

**Gözlənilən nəticə: 🔴 QIRMIZI — 240.00 AZN (ƏDV ilə 283.20 AZN) + 1 SARI xəbərdarlıq**

> ✅ **Hər iki qüsur düzəldilib və bu fayl indi regres testidir.**
> Əvvəl bu fayl uydurma **2,378.40 AZN** göstərirdi; indi düzgün **240.00 AZN**
> verir. Sətir 3 isə artıq "tam uyğun" sayılmır — yeni `OFF_CONTRACT_ITEM`
> qaydası onu SARI kimi işarələyir.

| | |
|---|---|
| Təchizatçı | AvroTexnika Supply LLC (VÖEN 1701122331) |
| Sənədlər | PO-2026-104 • GRN-2026-409 |
| Məbləğ | 3,425.00 + 18% ƏDV = **4,041.50 AZN** |

Bu fayl iki **məlum qüsuru** aşkara çıxarmaq üçün hazırlanıb:

### 3a. Ölçü vahidinin 100 dəfə şişməsi (`auditEngine.ts:76`)

Sətir 1 düzgün yazılıb: **2,000 ədəd × 1.20 AZN = 2,400.00 AZN**.
Lakin məhsulun adında `"(Qutu 100 əd)"` sözü var. `resolveConversion()` açar sözləri
`rawUnit + rawDescription` birləşməsində axtardığı üçün `"qutu"` sözünə ilişir və
kataloq qaydasını (×100) tətbiq edir:

| | Düzəlişdən əvvəl | İndi (düzgün) |
|---|---|---|
| Normallaşdırılmış miqdar | 200,000 ədəd | **2,000 ədəd** |
| Vahid qiymət | 0.012 AZN | **1.20 AZN** |
| Anbar kəsiri | 198,200 ədəd | **200 ədəd** |
| **Sızma** | 2,378.40 AZN | **240.00 AZN** |

**Düzəliş:** `resolveConversion()` artıq açar sözləri əvvəlcə `rawUnit`-də axtarır,
və əgər `rawUnit` onsuz da ERP baza vahididirsə (`ədəd`, `pcs`, `шт` və s.),
qablaşdırma qaydası ümumiyyətlə tətbiq edilmir. 4 test bunu qoruyur.

### 3b. Müqavilədə olmayan mal — artıq aşkarlanır

Sətir 3 — `Altıbucaqlı Qayka M12 DIN 934` (SKU-4115) — **nə PO-2026-104-də, nə də
GRN-2026-409-da var**. Əvvəl `poLine` və `grnLine` `null` qaldığı üçün heç bir
yoxlama işləmirdi və sətir 🟢 "PO və Anbar ilə 100% uyğundur" qeydi ilə keçirdi.

**Düzəliş:** yeni **Qayda 6 — `OFF_CONTRACT_ITEM`** əlavə edilib. Kataloqda olan,
lakin aktiv PO-da olmayan mal indi 🟡 SARI kimi işarələnir və Satınalma
Departamentinin təsdiqini tələb edir. 175.00 AZN-lik nəzarətsiz xərc artıq
avtomatik təsdiqlənmir.

---

## Yoxlanılmış nəticələr (faktiki `runDeterministicAudit()` çıxışı)

| Fayl | Status | Sızma (net) | Sızma (ƏDV ilə) | PO | GRN | MB məzənnəsi |
|---|---|---|---|---|---|---|
| INV-2026-0957 | 🟢 GREEN | 0.00 | 0.00 | PO-2026-102 | GRN-2026-405 | 1.00 |
| INV-TR-2026-4417 | 🔴 RED | 408.00 | 481.44 | PO-2026-103 | GRN-2026-407 | 1.70 |
| INV-2026-0968 | 🔴 RED | 240.00 | 283.20 | PO-2026-104 | GRN-2026-409 | 1.00 |

Hər üç fayl canlı `gemini-3.5-flash-lite` oxunuşu ilə təsdiqlənib (əminlik 100%).

---

## Texniki qeydlər

- **Format:** PDF (A4). `UploadZone.tsx:151` yalnız `.pdf,.png,.jpg,.jpeg,.webp,.svg`
  qəbul edir — `.docx` işləməz və səssizcə demo nümunəsinə düşər.
- **Şrift:** Arial (`ə`, `ğ`, `ı`, `ş`, Kiril, `²`, `№` tam dəstəklənir). Mətn
  qatı PDF-ə yerləşdirilib, buna görə də Vision modeli üçün oxunaqlıdır.
- **Fayl adları** bilərəkdən `841`, `clean`, `temiz`, `101`, `standart` sətirlərini
  ehtiva etmir — əks halda `inferFallbackFromUpload()` onları Təmiz Nümunə kimi
  tanıyıb keşdən qaytarardı.
