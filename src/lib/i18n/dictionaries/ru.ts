import type { Dictionary } from "../index";

/**
 * Russian.
 *
 * Accounting terms follow 1C:Бухгалтерия usage, because the people reading this
 * screen in Russian are the ones who will open the posted document in 1C:
 * ƏDV → НДС, VÖEN → ИНН, PO → заказ на закупку, GRN → акт приёмки.
 */
export const ru: Dictionary = {
  locale: {
    switchLabel: "Язык",
    current: "Текущий язык",
  },

  common: {
    close: "Закрыть",
    copy: "Копировать текст",
    copied: "Скопировано",
    reset: "Сбросить",
    supplier: "Поставщик",
    price: "Цена",
    unitPrice: "Цена за единицу",
    quantity: "Количество",
    unit: "Единица измерения",
    unitShort: "Ед. изм.",
    lineTotal: "Сумма строки",
    total: "Итого",
    subtotal: "Итого (без НДС)",
    vat: "НДС",
    vatLabel: "НДС",
    taxIdLabel: "ИНН",
    amountAzn: "Сумма (AZN)",
    pieces: "шт",
    notSet: "Не задано",
    notFound: "не найдено",
    none: "Нет",
    document: "Документ",
    poShort: "Заказ на закупку (PO)",
    grnShort: "Акт приёмки на склад (GRN)",
    minutesPerInvoice: "мин/счёт",
  },

  status: {
    GREEN: "ЗЕЛЁНЫЙ (Одобрено)",
    YELLOW: "ЖЁЛТЫЙ (Проверка)",
    RED: "КРАСНЫЙ (Блок)",
    decision: "Решение",
  },

  header: {
    companySystems: "1С:Бухгалтерия 8.3 · SAP S/4HANA · Logo Tiger",
    modeGroup: "Режим обработки",
    liveAi: "Живой ИИ",
    demo: "Демо",
    noApiKey: "Нет API-ключа — сработает демо-движок",
    demoEngine: "Детерминированный демо-движок",
    demoEngineName: "Детерминированный демо-движок",
  },

  nav: {
    modules: "Модули",
    auditLabel: "Обработка счетов",
    auditSubtitle: "Трёхсторонняя сверка и аудит",
    composeLabel: "Конструктор документа",
    composeSubtitle: "Предотвратить ошибку заранее",
    analyticsLabel: "Аналитика CFO",
    analyticsSubtitle: "ROI, экономия и показатели STP",
    proofLabel: "Почему не OCR?",
    proofSubtitle: "Два алгоритма, одна строка, вживую",
    erpLabel: "База ERP",
    erpSubtitle: "Заказы, акты приёмки, номенклатура",
    badgeNew: "Новое",
    badgeProof: "Доказательство",
    badgeSku: "16 SKU",
  },

  sidebar: {
    tagline: "Автономный аудит закупок",
    activePlant: "Активное предприятие",
    blockedFunds: "Заблокированные средства",
    docsCount: "документов: {count}",
    idleHint:
      "Утечек пока не обнаружено. Начните аудит в разделе «Обработка счетов».",
    activeHint:
      "Завышение цены, недостача по складу и дубликаты исключены из оплаты.",
    shieldOn: "Математический щит активен",
    engine: "движок {version}",
  },

  substitution: {
    title: "Внимание: этот результат НЕ относится к загруженному документу",
    liveFailed:
      "Живое ИИ-распознавание не удалось — на экране результат образца {invoice}, а не вашего документа.",
    demoCache:
      "Сработал демо-кэш — на экране образец счёта {invoice}. Чтобы прочитать ваш документ, выберите режим «Живой ИИ».",
  },

  upload: {
    heroTitle:
      "Положите счёт поставщика — агент сам рассчитает сумму к оплате и вынесет решение.",
    heroSubtitle:
      "Документ распознаётся, товары связываются с номенклатурой завода, все суммы пересчитываются с нуля, а результат сверяется с заказом, актом приёмки и историей оплат.",
    capMath: "Математика",
    capMathDetail: "Чистый TypeScript, без LLM",
    dropTitle: "Выберите файл счёта или перетащите сюда",
    dropHint: "Перетащите файл сюда или нажмите для выбора",
    dropActive: "Отпустите — аудит начнётся сразу",
    samplesTitle: "Готовые документы",
    samplesHint: "Каждый ведёт к своему решению",
    startAudit: "Запустить аудит",
    downloadHint: "Файл можно скачать и перетащить в область выше",
    capReading: "Распознавание",
    capReadingDetail: "PDF, э-накладная, кривой скан, фото с телефона",
    capLanguages: "Языки",
    capLanguagesDetail: "Азербайджанский, русский, английский",
    capMatching: "Сверка",
    capMatchingDetail: "Заказ + акт приёмки + история оплат",
  },

  samples: {
    cleanBadge: "Ожидается одобрение",
    cleanTitle: "Чистый заводской счёт",
    cleanSubtitle:
      "Все шесть строк совпадают с PO-2026-101 и актом приёмки. Агент должен выгрузить документ в 1С без вмешательства человека.",
    trapBadge: "Ожидается блокировка",
    trapTitle: "Ловушка: завышение цены и недостача по складу",
    trapSubtitle:
      "Строка на русском, единица «канистра», подшипник на 25 AZN дороже договора и 200 болтов, не дошедших до склада. Утечка: 1 490 AZN.",
    yellowBadge: "Ожидается проверка бухгалтером",
    yellowTitle: "Товар вне номенклатуры",
    yellowSubtitle:
      "Скан с рукописной пометкой. Одна строка не найдена в номенклатуре — агент не угадывает, а передаёт бухгалтеру.",
    duplicateBadge: "Ожидается блокировка",
    duplicateTitle: "Попытка повторной оплаты",
    duplicateSubtitle:
      "Счёт INV-2026-0833 уже оплачен 20 ноября. Сверка с реестром оплаченных счетов останавливает вторую оплату.",
  },

  trace: {
    title: "Этапы аудита",
    running: "Конвейер аудита выполняется",
    done: "Конвейер аудита завершён",
    progress: "этап {current} из {total}",
    elapsed: "{seconds} с · этапов: {total}",
    phaseRead: "Распознавание",
    phaseReadDetail: "Документ читается мультимодально",
    phaseSku: "SKU и единицы",
    phaseSkuDetail: "Названия AZ/RU/EN связываются с номенклатурой",
    phaseMath: "Математика",
    phaseMathDetail: "Все суммы пересчитываются заново",
    phaseMatch: "Трёхсторонняя сверка",
    phaseMatchDetail: "Сопоставляются заказ и акт приёмки",
    phaseDecision: "Решение",
    phaseDecisionDetail: "Оплата одобряется или блокируется",
  },

  alerts: {
    allClear: "Отклонений по цене, количеству и расчётам не обнаружено!",
    allClearDetail:
      "Все строки на 100% совпадают с заказом на закупку (PO), актом приёмки (GRN) и правилами НДС 18%.",
    foundIssues: "Выявленные расхождения ({count})",
    lineRef: "Строка №{line}",
    expectedLabel: "Утверждено (норма)",
    actualLabel: "Указано в счёте",
    riskLabel: "Риск утечки (без НДС)",
    clickHint: "Нажмите на строку, чтобы увидеть её место в документе",
    critical: "КРИТИЧНО",
    warning: "ПРЕДУПРЕЖДЕНИЕ",
    info: "ИНФОРМАЦИЯ",
  },

  reviewer: {
    originalDoc: "Оригинал документа поставщика (э-накладная / инвойс)",
    uploadedDoc: "Загруженный документ счёта",
    imageTab: "Изображение",
    eInvoiceNote: "Азербайджанская Республика • Электронная накладная-счёт",
    supplierSeller: "Поставщик (Продавец)",
    buyerAndDocs: "Покупатель и документы-основания",
    linesTitle: "Строки, готовые к выгрузке в ERP (правка с участием человека)",
    interactive: "Интерактивно",
    liveTable: "Живая интерактивная таблица",
    editHint:
      "При изменении любой ячейки (SKU, количество, цена) детерминированный аудит пересчитывается мгновенно",
    colOriginalName: "Наименование товара (оригинал)",
    colMapping: "Запись поставщика → SKU в ERP",
    colOriginalQty: "Исходное количество",
    colNormalized: "Нормализовано",
    colCheck: "Проверка по заказу / складу",
    unknownSku: "-- Неизвестный SKU --",
    matchScore: "Балл соответствия: {score}/100",
    a11ySku: "Строка {line}: SKU в ERP",
    a11yQty: "Строка {line}: количество",
    a11yPrice: "Строка {line}: цена за единицу",
    shieldTitle: "Детерминированный математический щит (расчёт на TypeScript)",
    exactSubtotal: "Точная сумма (без НДС)",
    mathOk: "✓ НДС 18% и итоги рассчитаны верно",
    mathError: "Обнаружено расхождение в расчётах!",
    deviation: "✕ Отклонение",
    fullMatch: "✓ 100% соответствие",
    subtotalLabel: "Сумма без НДС:",
    grandTotalLabel: "ИТОГОВАЯ СУММА СЧЁТА:",
    payableLabel: "Фактическая сумма к оплате",
    blockedLabel: "Заблокированная переплата (без НДС)",
    approvedLabel: "Одобренная оплата (с НДС)",
    zeroLeakage: "Нулевая финансовая утечка • 100% соответствие",
    verdictApproved: "ОДОБРЕНО ДЛЯ ERP",
    verdictReview: "ОЖИДАЕТ ПРОВЕРКИ",
    verdictBlocked: "ОПЛАТА ЗАБЛОКИРОВАНА",
    approveAsAccountant: "Одобрить как бухгалтер (в один клик)",
    confirmReading: "Подтвердить распознавание",
    confirmReadingBlocked:
      "Подтвердить распознавание (в {count} строках нужно выбрать SKU)",
    confirmReadingHint: "Подтверждает распознавания с низкой уверенностью",
    matchToPo: "Привести к заказу и складу (симуляция)",
    matchToPoHint:
      "Приводит цену и количество к договору PO и акту приёмки, затем перепроверяет",
    createDispute: "Сформировать претензию поставщику",
    resetInvoice: "Вернуть исходный счёт",
    newInvoice: "Выбрать новый счёт",
    unmappedWarning: "В {count} строках не выбран SKU — выберите в таблице",
    exportButton: "Выгрузка в 1С / SAP / Excel",
    sourceLabel: "Источник",
    dateLabel: "Дата",
    currencyLabel: "Валюта",
    vatWithRate: "НДС ({rate}%):",
    withVatLabel: "с НДС 18%",
    badgeOvercharge: "ЗАВЫШЕНИЕ ЦЕНЫ",
    badgeShortage: "НЕДОСТАЧА СКЛАДА",
    badgeConverted: "ПЕРЕСЧЁТ ИИ",
    badgeFullMatch: "Полное соответствие",
    exactVat: "Точный НДС ({rate}%)",
    grossTotal: "Итог по счёту (с НДС)",
    colGlAccount: "Счёт учёта",
    convertedBy: "пересчёт ×{factor}",
    poNorm: "Норма PO",
    needsReview: "! Проверка",
  },

  cfo: {
    title: "Аналитика и ROI для финансового директора (CFO)",
    liveUpdate: "Обновляется в реальном времени",
    auditedInvoices: "Проверенные счета",
    blockedLeakage: "Заблокированная финансовая утечка",
    protectedFunds: "Защищённые средства",
    savedTime: "Сэкономленное время бухгалтера",
    stpRate: "Доля автопроведения (STP)",
    structureTitle: "Структура предотвращённых финансовых потерь",
    structureHint:
      "Сумма строк таблицы (без НДС: цена + склад + дубликаты)",
    catPrice: "Завышение договорной цены (расхождение с PO)",
    catQty: "Недостача по приёмке (расхождение с GRN)",
    catDuplicate: "Повторные (дублирующие) оплаты счетов",
    catMathVat: "Ошибки НДС и умножения в строках",
    modelTitle: "Модель экономического эффекта — все параметры изменяемы",
    formulasTitle: "Используемые формулы (скрытых констант нет)",
    historyTitle: "Последние проверенные счета-фактуры (живая история)",
    sliderInvoices: "Счетов в месяц",
    sliderSpend: "Объём закупок в месяц",
    sliderAvgValue: "Средняя сумма счёта",
    sliderManualMinutes: "Время ручной обработки",
    sliderHourlyCost: "Стоимость часа бухгалтера",
    sliderErrorShare: "Доля счетов с ошибками",
    sliderErrorSize: "Переплата в одном ошибочном счёте",
    sliderDetection: "Уровень обнаружения агентом",
    sliderPlatform: "Стоимость платформы",
    outErroneous: "Количество ошибочных счетов",
    outTheoretical: "Теоретический объём утечки",
    outCaught: "Утечка, пойманная агентом",
    outLabour: "Экономия труда",
    outResidual: "Остаточный ручной труд",
    outSavedTime: "Сэкономленное время",
    outGross: "Общая выгода",
    outPlatformCost: "Платформа + стоимость inference",
    outNet: "Чистая выгода в месяц",
    outRoi: "Коэффициент ROI",
    outPayback: "Срок окупаемости",
    unitsPerMonth: "{value} шт/мес",
    stpAuto: "Доля автопроведения (STP)",
    jumpToAudit: "Перейти к обработке счетов",
    subtitle:
      "Защита кредиторской задолженности (AP) и операционная эффективность по AzərSənaye İstehsalat MMC",
    recordCount: "живых аудитов: {live} + демо-записей в архиве: {demo}",
    newInvoice: "Проверить новый счёт",
    auditedThisSession: "+{count} счетов проверено в этой сессии",
    stpDetail: "{green}/{total} счетов выгружено в 1С без участия человека",
    savedTimeDetail: "{count} счетов × ({manual} мин − {blended} мин)",
    hours: "ч",
    applyObservedStp: "Применить фактический STP ({pct}%)",
    netYearly: "Чистая годовая выгода",
    days: "дн.",
    structureBasis:
      "Рассчитано из сумм, возвращённых движком аудита — проценты не фиксированы, всего {total} AZN.",
    residualNote:
      "Остаточный ручной труд принят как {auto} мин на автопроведённый счёт (контроль записи в 1С) и {reviewed} мин на счёт, ушедший на проверку бухгалтеру (распознавание и трёхсторонняя сверка уже готовы, поэтому это быстрее ввода с нуля).",
    colPoNumber: "Заказ №",
    perHour: "AZN/ч",
    perMonthAzn: "AZN/мес",
    hoursPerMonth: "{value} ч/мес",
    aznPerMonth: "{value} AZN/мес",
    minusAznPerMonth: "− {value} AZN/мес",
  },

  composer: {
    title: "Конструктор документа",
    docNumber: "Документ №",
    catalogSource: "Источник номенклатуры",
    catalogMock: "Внутренняя номенклатура ERP (демо-база завода)",
    linesTitle: "Строки документа",
    addLine: "Добавить строку",
    searchPlaceholder: "Поиск товара — название AZ или RU, код SKU…",
    fillFromContract: "Заполнить из договора",
    change: "изменить",
    computedNote: "Рассчитывается — вручную не вводится",
    cleanDoc: "Документ чист — можно выпускать",
    noIssues: "Расхождений не обнаружено.",
    blockingCount: "блокировок: {count} — документ создать нельзя",
    warningCount: "предупреждений: {count} — рекомендуется проверить",
    runAudit: "Проверить движком аудита",
    preventedLabel: "Предотвращённая переплата",
    a11ySearch: "Поиск товара для строки {index}",
    a11yQty: "Количество в строке {index}",
    a11yUnit: "Единица измерения в строке {index}",
    a11yPrice: "Цена за единицу в строке {index}",
    a11yRemove: "Удалить строку {index}",
    intro:
      "Бухгалтер не печатает счёт — он выбирает товар из номенклатуры, цена подставляется из договора, все суммы считаются сами. Ошибка не ловится потом, она просто не возникает.",
    dateLabel: "Дата",
    emptyLines:
      "Строк нет. Кнопка «Заполнить из договора» подтянет все позиции активного заказа.",
    preventedNote:
      "Если бы эти строки прошли, переплата составила бы {amount} AZN.",
    grandTotal: "Итого",
    sameEngineNote:
      "Тот же движок: runDeterministicAudit, который проверяет счёт поставщика, здесь проверяет наш собственный документ.",
    verdictAmounts: "Одобрено {approved} AZN · заблокировано {blocked} AZN",
    autoSuggests: "Движок аудита предлагает",
    unitPlaceholder: "ед.",
    evidenceContract: "договор",
    evidenceOrder: "заказ",
    evidenceWarehouse: "склад",
  },

  guard: {
    SKU_UNRESOLVED:
      "Товар не выбран из номенклатуры — документ с этой строкой создать нельзя.",
    QTY_INVALID: "Количество должно быть больше нуля.",
    EMPTY_DOCUMENT: "В документе нет ни одной строки.",
    UNIT_CONVERTED: "Единица пересчитана: {raw} → {normalized} {unit} ({rule}).",
    PRICE_ABOVE_CONTRACT:
      "Выше договорной цены: {actual} ↔ по договору {expected}.",
    PRICE_ABOVE_CATALOG:
      "Выше цены номенклатуры: {actual} ↔ в номенклатуре {expected}.",
    QTY_ABOVE_PO: "Больше заказа: {actual} ↔ в заказе {expected}.",
    QTY_ABOVE_GRN: "Больше приёмки: {actual} ↔ принято {expected}.",
    OFF_CONTRACT:
      "Этого товара нет в активном заказе — закупка вне договора.",
    fixApplyContractPrice: "Применить договорную цену",
    fixApplyCatalogPrice: "Применить цену номенклатуры",
    fixLowerToPo: "Снизить до количества в заказе",
    fixLowerToGrn: "Привести к количеству приёмки",
  },

  engine: {
    lineMathTitle: "Строка №{line}: ошибка умножения у поставщика",
    lineMathDesc:
      "По «{desc}»: {qty} × {price} = {expected} {currency}, а в счёте указано {actual} {currency}.",
    priceOverchargeTitle: "Обнаружено завышение цены ({sku})",
    priceOverchargeDesc:
      "По договору {po} для «{item}» утверждена цена {expected} AZN/{unit}, а поставщик выставил {actual} AZN/{unit} ({qty} {unit}).",
    qtyShortageTitle: "Недостача по складу ({sku})",
    qtyShortageDesc:
      "В счёте указано {billed} {unit} ({rawQty} {rawUnit}), но по акту приёмки ({grn}) на склад фактически поступило {received} {unit}. Не хватает {shortage} {unit}!",
    offContractTitle: "Товар вне договора ({sku})",
    offContractDesc:
      "«{item}» отсутствует в составе заказа на закупку {po}. Договорной цены нет, поэтому ценовая проверка невозможна — требуется утверждение отдела закупок.",
    offContractDescNoGrn:
      "«{item}» отсутствует в составе заказа на закупку {po} и не зарегистрирован по акту приёмки. Договорной цены нет, поэтому ценовая проверка невозможна — требуется утверждение отдела закупок.",
    invalidQtyTitle: "Неверное количество (строка №{line})",
    invalidQtyDesc:
      "В строке «{desc}» указано количество {qty}. Строка с нулевым или отрицательным количеством не может быть выгружена в ERP.",
    unmappedSkuTitle: "Неизвестный код товара (строка №{line})",
    unmappedSkuDesc:
      "«{desc}» не найдено автоматически в номенклатуре ERP завода. Выберите подходящий SKU в таблице.",
    lowConfidenceTitle: "Низкая уверенность распознавания ({confidence}%)",
    lowConfidenceDesc:
      "По строке №{line} («{desc}») уверенность распознавания символов ниже 95%.",
    vatErrorTitle: "Расхождение в расчёте НДС {rate}%",
    vatErrorDesc:
      "По детерминированному математическому щиту НДС {rate}% от суммы {subtotal} {currency} должен составлять {expected} {currency} (в счёте: {actual} {currency}).",
    grandTotalErrorTitle: "Ошибка в итоговой сумме",
    grandTotalErrorDesc:
      "Точная сумма строк и НДС составляет {expected} {currency}, а в счёте указано {actual} {currency}.",
    subtotalErrorTitle: "Расхождение в сумме без НДС",
    subtotalErrorDesc:
      "Точная сумма строк составляет {expected} {currency}, а в счёте сумма без НДС указана как {actual} {currency}.",
    duplicateTitle: "Обнаружен повторный (дублирующий) счёт!",
    duplicateDesc:
      "Счёт №{invoice} ({supplier}) уже оплачен {paidDate} (документ ERP №: {erpDoc}). Повторная оплата немедленно заблокирована!",

    stepVisionTitle:
      "Документ распознан (мультимодальный Vision) — извлечено 14 полей и строк товаров: {lines}",
    stepVisionDetail:
      "Счёт № {invoice} ({supplier}, ИНН: {voen}) преобразован в структурированную JSON-схему.",
    stepSkuTitleConverted:
      "Выполнено семантическое сопоставление SKU и пересчёт единиц ({example})",
    stepSkuTitlePlain:
      "Семантическое сопоставление SKU — строк сверено с номенклатурой завода: {lines}",
    stepSkuDetailConverted:
      "В {count} строках многоязычные наименования и единицы упаковки пересчитаны в базовую единицу ERP завода.",
    stepSkuDetailPlain:
      "Все наименования поставщика связаны с кодами SKU в номенклатуре AzərSənaye (счета 205/207).",
    stepMathTitle:
      "Детерминированный математический щит — проверены НДС {rate}% и суммы строк",
    stepMathDetailError:
      "Обнаружено расхождение в расчётах! Точный итог: {total} {currency}.",
    stepMathDetailOk:
      "Ноль галлюцинаций: сумма без НДС {subtotal} {currency} + НДС {vat} {currency} = {total} {currency} (точность 100%).",
    stepMatchTitle: "Трёхсторонняя сверка — сопоставлено с {po} и {grn}",
    stepMatchTitleNoGrn:
      "Трёхсторонняя сверка — сопоставлено с {po} и реестром склада",
    stepMatchDetailDuplicate:
      "ВНИМАНИЕ: счёт совпадает с уже оплаченным документом ({erpDoc}) в истории!",
    stepMatchDetailCritical:
      "Выявлены отклонения по договорным ценам и фактическому акту приёмки.",
    stepMatchDetailOk:
      "Полное соответствие подтверждено по договорным ценам, подтверждению кладовщика и базе повторных оплат.",
    stepDecisionTitleRed:
      "Решение: оплата ЗАБЛОКИРОВАНА — выявлен риск переплаты {amount} AZN",
    stepDecisionTitleYellow:
      "Решение: ПРОВЕРКА ЧЕЛОВЕКОМ — ожидается подтверждение бухгалтера",
    stepDecisionTitleGreen:
      "Решение: АВТОПРОВЕДЕНИЕ — готово к оплате и выгрузке в 1С/SAP",
    stepDecisionDetailRed:
      "Официальная претензия поставщику (AZ/RU/EN) и требование исправления сформированы автоматически.",
    stepDecisionDetailYellow:
      "Уточните и подтвердите строки, отмеченные жёлтым, в таблице.",
    stepDecisionDetailGreen: "Одобренная сумма: {amount} AZN (с НДС).",

    verdictLabelGreen: "ЗЕЛЁНЫЙ: готово к выгрузке в ERP (автопроведение)",
    verdictSubtitleGreen:
      "Все цены, складские количества и НДС 18% совпадают на 100%. Полностью готово к выгрузке в 1С / SAP.",
    verdictLabelRed: "КРАСНЫЙ: оплата заблокирована (финансовая утечка)",
    verdictSubtitleRed:
      "В ходе трёхсторонней сверки выявлен и заблокирован риск переплаты {net} AZN (с НДС {gross} AZN).",
    verdictLabelYellow: "ЖЁЛТЫЙ: требуется проверка бухгалтером",
    verdictSubtitleYellow:
      "Ошибок в расчётах нет, но в отдельных строках неизвестный SKU или низкая уверенность распознавания.",

    notePriceOvercharge: "Превышение цены PO: +{amount} AZN",
    noteShortage: "Недостача по складу: -{shortage} {unit} ({amount} AZN)",
    noteOffContract: "Товар вне договора — требуется утверждение закупок",
    noteInvalidQty: "Количество нулевое или отрицательное — требуется проверка",
    noteUnmappedSku: "SKU в ERP не найден — требуется подтверждение бухгалтера",
    noteLowConfidence:
      "Низкая уверенность ИИ ({confidence}%) — рекомендуется проверка",
    noteFullMatch: "Полностью совпадает с заказом и складом",

    matchExactCode: "Код SKU совпал напрямую ({sku})",
    matchFullName: "Полное совпадение наименования в ERP",
    matchAlias: "многоязычный синоним: «{alias}»",
    matchPartNumber: "каталожный номер: {parts}",
    matchPartialWords: "частичное совпадение слов",

    ocrFirstHit:
      "Первое совпадение по порядку каталога: найдена подстрока «{hit}». Баллы не считаются, альтернативы не проверяются.",
    ocrNoHit:
      "Совпадений по подстроке нет — шаблонный OCR либо оставляет строку пустой, либо записывает её на номенклатуру, выбранную оператором вручную.",
    ocrBlobNoSku: "Номенклатура не найдена, пересчёт не выполняется.",
    ocrBlobHit:
      "Ключевое слово «{hit}» найдено где угодно в тексте → применено ×{factor} (проверка на то, что единица уже базовая, не выполняется).",
    ocrBlobNoKeyword:
      "Ключевое слово упаковки не найдено — количество берётся как есть.",
  },

  anomaly: {
    PRICE_OVERCHARGE: "Выше договорной цены",
    QTY_SHORTAGE: "Недостача по приёмке",
    MATH_ERROR: "Ошибка умножения в строке",
    VAT_ERROR: "Ошибка расчёта НДС",
    DUPLICATE_INVOICE: "Повторный (дублирующий) счёт",
    UNMAPPED_SKU: "Номенклатура не распознана",
    LOW_CONFIDENCE: "Низкая уверенность распознавания",
    UNIT_CONVERTED: "Единица измерения пересчитана",
    OFF_CONTRACT_ITEM: "Товар вне договора",
    INVALID_QUANTITY: "Неверное количество",
  },

  erpDb: {
    title: "Собственная база завода — всё, что сверяет агент, открыто",
    searchPlaceholder: "Код SKU или название AZ/RU/EN",
    tabCatalog: "Номенклатура",
    tabPo: "Заказы на закупку",
    tabGrn: "Акты приёмки на склад",
    tabPaid: "Оплаченные счета",
    colErpName: "Наименование номенклатуры в ERP",
    colGl: "Счёт учёта",
    colContractPrice: "Договорная цена",
    colAliases: "Многоязычные синонимы (AZ/RU/EN)",
    colConversions: "Правила пересчёта",
    colPaidAmount: "Оплаченная сумма",
    colPaidDate: "Дата оплаты",
    colErpDoc: "Документ 1С №",
    colBasePo: "Основание (PO)",
    order: "Заказ",
    approvedBy: "Утвердил:",
    cbarRates: "Курс Центрального банка",
    intro:
      "Каждое решение опирается на четыре источника: активные заказы на закупку, подписанные кладовщиком акты приёмки, отраслевая номенклатура и реестр уже оплаченных счетов.",
    tabSkus: "Каталог SKU",
    searchAria: "Поиск по номенклатуре",
    currencyLabel: "Валюта",
    colSku: "Код SKU",
    colItem: "Номенклатура",
    colBaseUnit: "Базовая единица",
    colInvoiceNo: "Счёт №",
    received: "Принято",
    basedOn: "Основание",
    standardConversion: "1:1 стандарт",
  },

  erpExport: {
    title: "Центр универсальной интеграции и выгрузки в ERP",
    oneCTitle: "1С:Бухгалтерия 8.3 — CommerceML 2.08",
    oneCBadge: "ERP-стандарт №1 в Азербайджане",
    oneCStructure: "1С:Бухгалтерия 8.3 (CommerceML 2.08 / OData)",
    fileSection: "Прямое скачивание файлов (XML для 1С и CSV для Excel)",
    downloadXml: "Скачать XML для 1С (.xml)",
    downloadCsv: "Скачать файл Excel / CSV (.csv)",
    csvNote: "UTF-8 BOM • поддержка азербайджанских шрифтов",
    pushLive: "Отправить в базу 1С (OData)",
    pushSimulated: "Проверить отправку в 1С (симуляция)",
    pushSection: "Отправка в 1С по OData и JSON-нагрузка",
    liveConnected: "Подключена живая база 1С",
    simulationNotice: "Режим симуляции — живая база 1С не подключена",
    jsonNote: "JSON-нагрузка того же аудита для SAP S/4HANA и Odoo",
    auditTrail: "журнал аудита",
    unposted: "не проведён",
    noResponse: "Ответ не получен.",
    networkError: "Сетевая ошибка — /api/export-erp не ответил.",
    blockedRed: "Отправка заблокирована, так как статус КРАСНЫЙ.",
    subtitle:
      "1С CommerceML 2.08 (XML), Excel / Logo Tiger (UTF-8 CSV) и отправка в 1С по OData",
    trailNotice:
      "Во всех трёх форматах содержится полный журнал аудита: все применённые правила, балл соответствия SKU по каждой строке и версия движка",
    trailNoticeTail:
      ". Аудитор, открывший документ через год, увидит, почему оплата была одобрена или заблокирована, ничего не запуская заново.",
    oneCDetailLead: "С собственными именами элементов стандарта:",
    oneCDetailMid: ", коды единиц ОКЕИ (796/166/112/006), ИНН в поле",
    oneCDetailField: ". Журнал аудита внутри",
    oneCDetailTail:
      " — 1С показывает его в разделе «Дополнительные реквизиты» документа.",
    csvTitle: "Excel и Logo Tiger ERP (CSV)",
    csvDetail:
      "Таблица, которая открывается в Microsoft Excel без искажения букв «ə, ı, ö, ü, ç, ş, ğ» и отражает все статусы трёхсторонней сверки.",
    targetLabel: "Цель",
    liveDetailMid: ". Документ создаётся как",
    liveDetailTail: ", непроведённым (Posted=false) — последнее слово за бухгалтером.",
    simDetailTail:
      "при их задании эта кнопка отправляет настоящий OData-запрос. Сейчас же только готовится файл CommerceML — выдуманное «200 OK» не показывается.",
    postingLine:
      "Проводка: Дебет 205/206/207, Дебет 241 (НДС) → Кредит 531.01 · Журнал аудита сохранён в ЗначенияРеквизитов.",
    copyJson: "Копировать JSON",
  },

  dispute: {
    title: "Претензионное письмо поставщику",
    generating: "Формируется текст претензии…",
    letterLanguage: "Язык письма",
    supplierLanguage: "Язык переписки с этим поставщиком",
    channel: "Канал отправки",
    subject: "Тема",
    openEmail: "Открыть в почте",
    openWhatsapp: "Открыть в WhatsApp",
    email: "Эл. почта",
    langAz: "Азербайджанский",
    langRu: "Русский",
    langEn: "Английский",
    blockedSummary: "заблокировано {amount} AZN без НДС",
    noContact:
      "Контакт по этому ИНН не зарегистрирован — письмо готово, адрес нужно вписать вручную.",
    referenceLabel: "Основание",
    noGrn: "GRN отсутствует",
    subjectPrefix: "Тема",
  },

  ocr: {
    title: "Почему это не просто OCR?",
    labTitle: "Живая лаборатория — одна строка счёта, два алгоритма",
    yourLine: "Ваша строка",
    supplierWrote: "Наименование товара, написанное поставщиком",
    selectedSku: "Выбранная номенклатура",
    printedTotal: "Сумма, указанная в счёте",
    legacyEngine: "Классический OCR + сопоставление по шаблону",
    legacyShort: "Классический OCR / шаблон",
    ourEngine: "Детерминированный движок FakturaGuard",
    ourShort: "FakturaGuard AI",
    erpQty: "Количество, записанное в ERP",
    erpLineTotal: "Сумма строки, записанная в ERP",
    recalculated: "Пересчитанная сумма строки",
    result: "Результат",
    agree: "На этой строке оба алгоритма дают одинаковый результат.",
    disagree: "На этой строке алгоритмы расходятся:",
    notFound: "НЕ НАЙДЕНО",
    refuses: "ОТКАЗ — на проверку бухгалтеру",
    comparisonTitle: "Функциональное сравнение",
    rowReading: "Чтение документа",
    rowReadingLegacy:
      "Жёсткий шаблон — отдельная настройка зон под каждого поставщика",
    rowReadingOurs:
      "Мультимодальный Vision — без шаблона, включая мятое фото и э-накладную",
    rowNames: "Названия товаров AZ / RU / EN",
    rowNamesLegacy:
      "Буквальное сравнение подстрок, теряется при расхождении диакритики",
    rowNamesOurs:
      "Нормализация диакритики + многоязычная номенклатура синонимов",
    rowUnits: "Единица измерения",
    rowUnitsLegacy:
      "Берёт написанную единицу как есть или слепо ищет ключевое слово",
    rowUnitsOurs:
      "Пересчёт со строгим приоритетом: базовая единица → единица → описание",
    rowMath: "Математика",
    rowMathLegacy: "Переносит цифры из счёта в ERP",
    rowMathOurs: "Каждая сумма пересчитывается на чистом TypeScript (без LLM)",
    rowMatch: "Сверка с договором и складом",
    rowMatchLegacy: "Нет — это работа человека",
    rowMatchOurs:
      "Автоматическая трёхсторонняя: PO + акт приёмки + история оплат",
    rowUnsure: "Поведение при неуверенности",
    rowUnsureLegacy: "Всегда даёт ответ — даже неверный",
    rowUnsureOurs:
      "При балле ниже порога или ничьей отказывается → передаёт бухгалтеру",
    rowTrace: "Прослеживаемость",
    rowTraceLegacy: "Процент достоверности распознавания (если есть)",
    rowTraceOurs:
      "Полный журнал аудита внутри документа выгрузки: каждое правило, каждый результат",
    presetPackaging: "Ловушка упаковки",
    presetPackagingNote:
      "Слово об упаковке встречается в свободном тексте, но поставщик уже выставил счёт в базовых единицах.",
    presetWrongSku: "Неверная номенклатура",
    presetWrongSkuNote:
      "В описании встречаются и гайка, и болт. Поиск по подстроке выбирает первое совпадение в номенклатуре.",
    presetNoise: "Шум OCR и диакритика",
    presetNoiseNote:
      "При сканировании буква «ğ» распозналась как «g». Система буквального совпадения теряет строку.",
    presetMath: "Ошибка умножения у поставщика",
    presetMathNote:
      "Сумма строки должна быть 5 × 130 = 650, в счёте указано 680. OCR переносит написанное.",
    rowOutcome: "Результат",
    rowOutcomeLegacy: "Ввод ускоряется, контроль остаётся за человеком",
    rowOutcomeOurs:
      "Принимается решение об оплате: автоодобрение, проверка или блок + претензия",
    dimensionCol: "Критерий",
    noMatchNote:
      "Балл соответствия ниже порога либо две позиции набрали поровну. Система не угадывает.",
    alreadyBaseNote:
      "Поставщик уже выставил счёт в базовой единице ERP — пересчёт не применяется.",
    intro:
      "OCR превращает документ в текст. FakturaGuard превращает документ в решение об оплате. Лаборатория ниже — не утверждение: оба алгоритма работают прямо сейчас, на этой странице, на одной и той же строке. Левая колонка — алгоритм, который работал в прежней версии этого проекта и был позже исправлен; ровно та логика, которой шаблонные OCR-инструменты пользуются и сегодня.",
    unitLabel: "Единица",
    qtyLabel: "Количество",
    priceLabel: "Цена",
    matchRow: "Сверка с договором / складом",
    notPerformed: "Не выполняется",
    threeWay: "Заказ + акт приёмки + история оплат",
    ocrTotalNote: "Что написано в счёте, то и переносится — без проверки.",
    discrepancyNote:
      "В счёте указано {printed} AZN — обнаружена разница {diff} AZN.",
    matchesNote: "{qty} × {price} = совпадает с суммой в счёте.",
    diffSku: "Номенклатура",
    diffQty: "Количество",
    diffTotalOcr: "Сумма строки: OCR переносит {printed} AZN из счёта",
    diffTotalOurs: "FakturaGuard считает {calculated} AZN",
    refusedShort: "отказ (проверка человеком)",
    notFoundShort: "не найдено",
    agreeBody:
      "На простых, чистых и правильно оформленных строках OCR тоже справляется — разница появляется в сложных случаях, то есть там, где теряются деньги. Выберите один из примеров выше.",
  },
};
