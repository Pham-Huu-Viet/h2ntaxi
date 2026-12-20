"use client";

import { usePrices, useTableValues } from "@/context/PricingContext";
import { formatPrice, type PriceEntry, type TableText } from "@/lib/pricing";

export function BlogTableText({ entry }: { entry: TableText }) {
  const tableValue = useTableValues("vi");
  return tableValue(entry);
}

export function BlogPrice({ entry }: { entry: PriceEntry }) {
  const getPrice = usePrices();
  return formatPrice(getPrice(entry));
}

export function BlogPriceSummary({
  entries,
  mode = "range",
}: {
  entries: PriceEntry[];
  mode?: "range" | "average";
}) {
  const getPrice = usePrices();
  const amounts = entries.map(getPrice);

  if (mode === "average") {
    const average =
      amounts.reduce((total, amount) => total + amount, 0) / amounts.length;
    return formatPrice(Math.round(average));
  }

  const min = Math.min(...amounts);
  const max = Math.max(...amounts);
  return min === max
    ? formatPrice(min)
    : `${formatPrice(min)} – ${formatPrice(max)}`;
}
