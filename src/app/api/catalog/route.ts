import { NextResponse } from "next/server";
import { MOCK_CATALOG_PAYLOAD } from "@/lib/catalogSource";
import type { CatalogPayload } from "@/lib/catalogSource";
import { describeOneCTarget, fetchOneCCatalog, isOneCConfigured } from "@/lib/onecClient";

/**
 * Serves the composer's catalogue from whichever source is wired up.
 *
 * Falls back to the demo ERP rather than failing: a read error on a live base
 * must not leave an accountant staring at an empty product list, but the UI is
 * told which source it got and why, so it can say so instead of implying a
 * live read that did not happen.
 */
export async function GET() {
  if (!isOneCConfigured()) {
    return NextResponse.json(MOCK_CATALOG_PAYLOAD satisfies CatalogPayload);
  }

  const { items, error } = await fetchOneCCatalog();

  if (error || items.length === 0) {
    return NextResponse.json({
      ...MOCK_CATALOG_PAYLOAD,
      warningAz:
        error ??
        "1C nomenklaturası boş qayıtdı — daxili demo kataloqu istifadə olunur.",
    } satisfies CatalogPayload);
  }

  return NextResponse.json({
    source: "1c-odata",
    labelAz: `Canlı 1C nomenklaturası (${describeOneCTarget()})`,
    items,
  } satisfies CatalogPayload);
}
