# FakturaGuard AI — Avtonom Satınalma və Hesab-Faktura Auditi Agenti

[![CI](https://github.com/nihadaliyev-dev/FakturaGuardAI/actions/workflows/ci.yml/badge.svg)](https://github.com/nihadaliyev-dev/FakturaGuardAI/actions/workflows/ci.yml)
[![Next.js 16](https://img.shields.io/badge/Next.js-16.4-black?logo=next.js)](https://nextjs.org)
[![TypeScript strict](https://img.shields.io/badge/TypeScript-strict-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org)
[![Testlər](https://img.shields.io/badge/regres-75%20test-success)](./tests/auditEngine.test.ts)

> **Industry 4.0 Hackathon 2026 (Bakı, Azərbaycan)** üçün hazırlanmış sənaye səviyyəli **Multimodal AI + Deterministik Riyazi Qalxan + 3-Tərəfli Üzləşdirmə (PO / Anbar / Faktura)** platforması.

---

## Həll Etdiyimiz Sənaye Problemi

İstehsalat müəssisələri hər ay yüzlərlə təchizatçı hesab-fakturası (PDF, e-Qaimə, əzik anbar fotoları, AZ/RU/EN dillərində xarici invoyslar) qəbul edir. Əsas maliyyə itkisi sadəcə məlumatların **1C / SAP / Logo** sistemlərinə əl ilə yığılması deyil:
1. ** Dil və Ölçü Vahidi Uyğunsuzluğu:** Təchizatçının `"Масло гидравл. 20л канистр — 5 шт"` yazdığı malın zavod ERP-sində `SKU-2041 | Hidravlik Yağ ISO VG 46 | 100 litr` kimi uçota alınması.
2. **Gizli Qiymət Şişirtməsi:** Müqavilədə (`PO`) `120.00 AZN` razılaşdırılmış ehtiyat hissəsinin fakturada `145.00 AZN` göstərilməsi.
3. **Anbar Qəbul Kəsiri:** Fakturada `20 qutu (2,000 ədəd)` yazıldığı halda, Anbar Qəbul Aktında (`GRN`) faktiki `18 qutu (1,800 ədəd)` malın təhvil alınması.
4. **Təkrar (Dublikat) Ödənişlər və ƏDV Xətaları.**

---

## Əsas Arxitektura Üstünlükləri

- **Multimodal Faktura Çıxarışı:** `Gemini 3.5 Flash Lite` və ya `GPT-4o mini` Vision vasitəsilə struktur `Zod` sxeminə uyğun oxunuş.
- **Semantik SKU və Vahid Konvertasiyası:** AZ / RU / EN məhsul adlarını zavodun 16+ sənaye SKU kataloquna (`205`, `206`, `207` mühasibat hesabları) xəritələyir və qablaşdırma vahidlərini baza vahidinə çevirir.
- **Deterministik Riyazi Qalxan (`src/lib/auditEngine.ts`):** LLM riyaziyyatına etibar edilmir — bütün `miqdar × vahid qiymət`, `Subtotal`, `18% ƏDV` və `Yekun` məbləğlər saf TypeScript mühərrikində yenidən hesablanır.
- **3-Tərəfli Üzləşdirmə (3-Way Match):** Hər bir sətir aktiv **Satınalma Sifarişi (PO)**, **Anbar Qəbul Aktı (GRN)** və **Ödənilmiş Fakturalar Tarixçəsi** ilə tutuşdurulur.
- **Müqavilədən Kənar Mal Nəzarəti:** Kataloqda mövcud olan, lakin aktiv PO-ya daxil olmayan məhsullar avtomatik təsdiqlənmir — müqavilə qiyməti olmadığı üçün onlar Satınalma Departamentinin təsdiqinə yönləndirilir (nəzarətsiz xərcin qarşısının alınması).
- **Sənəd Qurucusu — səhvin qarşısını əvvəldən almaq:** Mühasib faktura yazmır.
  Malı kataloqdan seçir (AZ və **RU** adı ilə axtarış işləyir), qiymət aktiv
  müqavilədən özü gəlir, vahid çevrilməsi ekranda görünür, **bütün cəmlər
  hesablanır — subtotal sahəsi ümumiyyətlə yoxdur**, deməli səhv ola bilməz.
  Müqavilədən baha qiymət və sifarişdən çox miqdar **bloklanır** və bir kliklə
  düzəldilir. Eyni `runDeterministicAudit` mühərriki burada öz sənədimizi
  yoxlayır: **bir mühərrik, iki istiqamət** — aşkarlama və qarşısını alma.
- **Həqiqi 1C İnteqrasiyası (CommerceML 2.08 + OData):** Eksport faylı 1C:Müəssisə 8-in
  oxuduğu standartın öz element adları ilə qurulur — `КоммерческаяИнформация` → `Документ`
  → `Контрагенты` / `Товары` / `Налоги`, ÖKEI vahid kodları (796 / 166 / 112 / 006), VÖEN
  `ИНН` sahəsində. `ONEC_ODATA_URL` təyin edildikdə agent sənədi 1C-yə **canlı OData
  sorğusu** ilə göndərir; təyin edilməyibsə interfeys bunu açıq şəkildə *simulyasiya*
  kimi işarələyir. Agent 1C-də **heç vaxt yeni kontragent və ya nomenklatura yaratmır**
  və sənədi **keçirilməmiş** (`Posted=false`) qoyur — son sözü mühasib deyir.
- **Audit Jurnalı (Traceability):** Hər eksport sənədinin içində mühərrikin icra etdiyi
  **bütün qaydalar** qeyd olunur — 1C XML-də `ЗначенияРеквизитов` (standartın öz
  genişlənmə nöqtəsi, 1C bunu "Əlavə rekvizitlər" bölməsində göstərir), SAP JSON-da
  `auditTrail[]`, CSV-də SKU uyğunluq balı. Bir il sonra sənədi açan auditor ödənişin
  niyə təsdiqləndiyini və ya bloklandığını heç nəyi yenidən işə salmadan görür.
- **Şəffaf ROI Modeli:** CFO panelindəki heç bir rəqəm sabit deyil — 8 parametr münsiflərin
  özü tərəfindən canlı dəyişdirilir, istifadə olunan düsturlar nəticənin altında yazılır.
  Model mənfi nəticə də qaytara bilər: öz xərcini çıxarmayan alət bunu deyə bilməlidir.
- **"Niyə OCR deyil?" Sübut Ekranı:** Klassik OCR/şablon alqoritmi ilə deterministik
  mühərrik eyni faktura sətri üzərində **canlı, brauzerdə, yan-yana** işləyir. Sol sütundakı
  alqoritm bu layihənin əvvəlki versiyasında real işləyən və sonradan düzəldilən koddur.
- **Üçdilli İnterfeys (AZ / RU / EN):** Bütün interfeys və audit mühərrikinin verdiyi hər
  cümlə — anomaliya izahları, mühakimə addımları, sətir qeydləri, SKU uyğunluq səbəbləri —
  idarə panelindəki açarla dərhal dilini dəyişir. Zavodun mühasibi rusca, münsiflər isə
  ingiliscə eyni auditə baxır. **Eksport sənədi və audit jurnalı həmişə Azərbaycan
  dilində qalır**: bir sənədin yazılı əsaslandırması baxanın seçdiyi dildən asılı ola bilməz.
- **Telefonda da işləyir:** 390 px enində, hər üç dildə, beş modulun hamısında üfüqi
  sürüşmə yoxdur; geniş cədvəllər öz konteynerində sürüşür, sıxılmır.
- **Regres Test Örtüyü:** `npm test` — **75 deterministik test** (demo rəqəmləri, semantik SKU
  uyğunlaşdırma, vahid çevrilməsi, ƏDV hesabı, valyuta çevrilməsi, triaj bütövlüyü, audit
  jurnalı, ROI modeli və OCR müqayisəsi).
- **İşıqfor Qərar Sistemi və Avtonom Hərəkət:**
  - **YAŞIL (Avto-Təsdiq):** 100% uyğun → Bir-kliklə **1C:Mühasibatlıq 8.3 XML**, **Excel/Logo CSV (UTF-8 BOM)** və **SAP S/4HANA JSON API** eksportu.
  - **SARI (Yoxlama):** Naməlum SKU və ya aşağı əminlik → Mühasib üçün cədvəldə birbaşa redaktə (*Human-in-the-Loop*).
  - **QIRMIZI (Ödəniş Bloklandı):** Qiymət aşımı və ya anbar kəsiri → Ödənişi bloklayır və təchizatçıya **AZ / RU / EN** dillərində rəsmi **E-poçt və WhatsApp Etiraz Məktubu** yaradır.

---

## Quraşdırma və İşə Salma

```bash
# 1. Asılılıqları quraşdırın
npm install

# 2. (İstəyə bağlı) Canlı Vision AI üçün API açarı əlavə edin
cp .env.example .env.local
# .env.local daxilində GEMINI_API_KEY və ya OPENAI_API_KEY təyin edin.
# Qeyd: API açarı olmasa belə, "Demo Sürətli Rejim" 100% işləkdir!

# 3. İnkişaf serverini başladın
npm run dev

# 4. Regres testlərini işə salın (75 test)
npm test
```

Brauzerdə `http://localhost:3000` ünvanını açın.

---

## 3-Dəqiqəlik Səhnə Təqdimatı (Pitch) Ssenarisi

1. **ERP Baza Şəffaflığı (20 san):** Sol menyudan **ERP Baza** bölməsini açıb münsiflərə zavodun aktiv müqavilələrini (`PO-2026-101`, `PO-2026-104`) və anbardar Rəşad Hüseynovun imzaladığı `GRN-2026-409` aktındakı `1,800 ədəd` faktiki qəbul qeydini göstərin.
2. **Nümunə 1 — Təmiz Faktura (30 san):** **Faktura Emalı** bölməsində *"Təmiz zavod fakturası"* düyməsinə klikləyin → 5-mərhələli AI Düşüncə İzi tamamlanır → **YAŞIL: Avto-Təsdiq** → **ERP eksportu**nu açıb faylı endirin: bu, uydurma deyil, 1C-nin
   idxal etdiyi **CommerceML 2.08** sənədidir. **1C OData göndərişi** tabında sistem canlı
   bazanın qoşulub-qoşulmadığını özü yazır — qoşulmayıbsa saxta `200 OK` göstərmir.
3. **Nümunə 2 — Tələ Faktura (90 san):** *"Tələ: qiymət şişirtməsi və anbar kəsiri"* üzərinə klikləyin:
   - AI rusca yazılmış `"Масло гидравл. 20л канистр — 5 шт"` sətrini avtomatik `SKU-2041 | 100 litr` olaraq həll edir.
   - `SKF 6205` rulmanında **+1,250.00 AZN** qiymət şişirtməsini və `M12x40` boltlarda **200 ədəd (+240.00 AZN)** anbar kəsirini tutur → Cəmi **1,490.00 AZN** (ƏDV ilə **1,758.20 AZN**) sızmanı bloklayır (**QIRMIZI**).
   - **"Təchizatçıya Etiraz Məktubu Yarat"** düyməsinə basın: məktub təchizatçının yazışma dilində (AvroTexnika üçün **rusca**) açılır və ünvan, telefon, əlaqəli şəxs qeydiyyatdan avtomatik doldurulur — mühasibin əlavə heç nə yazmasına ehtiyac qalmır.
   - Cədvəldə *"PO & Anbara Uyğunlaşdır"* düyməsinə klikləyərək deterministik mühərrikin canlı olaraq statusu **YAŞIL**-a çevirdiyini göstərin!
4. **"Niyə OCR deyil?" (30 san):** Sol menyudan **Niyə OCR deyil?** bölməsini açıb
   *"Qablaşdırma tələsi"* düyməsinə klikləyin: eyni sətirdə klassik OCR alqoritmi
   **200,000 ədəd**, FakturaGuard isə **2,000 ədəd** qaytarır. *"Yanlış nomenklatura"*
   nümunəsində OCR qaykanı bolt kimi (`SKU-4092`) uçota alır, mühərrik isə `SKU-4115`
   seçir və balını göstərir. Münsiflər mətn sahəsinə **öz sətrini yaza bilər** — hər iki
   alqoritm elə həmin anda brauzerdə işləyir.
5. **CFO Analitika və ROI (30 san):** **CFO Analitika** panelinə keçin. Yuxarıdakı 4 KPI
   aşağıdakı cədvəldəki real sətirlərdən sayılır. **"Faktiki STP-ni tətbiq et"** düyməsinə
   basın, sonra *"Aylıq faktura sayı"* sürgüsünü münsiflərin öz zavodunun rəqəmlərinə
   çəkin — xalis illik fayda və özünüödəmə müddəti dərhal yenilənir, istifadə olunan
   düsturlar aşağıda açıq yazılıb.
