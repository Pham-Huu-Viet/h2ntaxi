import type { AirportLocation, PriceConfig } from "@/data/airport-taxi";
import type { PriceRow } from "@/data/contract-rental";
import type { LongDistanceRoute } from "@/data/long-distance";
import type { PricingOverrides } from "./price-values";

export type AirportDirection = "toAirport" | "fromAirport";
export type Vehicle = "car5" | "car7";
export type RentalPeriod = "d24" | "d26" | "d30";

export interface PriceEntry {
  id: string;
  amount: number;
}

export type PriceLanguage = "vi" | "en";
export interface TableText {
  id: string;
  text: string | Record<PriceLanguage, string>;
  rowSpan?: number;
}
export type TableEntry = PriceEntry | TableText;

export function tableField(entry: TableEntry, language: PriceLanguage) {
  if ("amount" in entry) return { id: entry.id, value: entry.amount };
  if (typeof entry.text === "string")
    return { id: entry.id, value: entry.text };
  return { id: `${entry.id}:${language}`, value: entry.text[language] };
}

export function tableFieldValue(
  field: ReturnType<typeof tableField>,
  overrides: PricingOverrides,
) {
  const value = overrides[field.id];
  return typeof value === typeof field.value ? value : field.value;
}

export function airportPrice(
  direction: AirportDirection,
  location: AirportLocation,
  vehicle: keyof PriceConfig,
): PriceEntry {
  return {
    id: `airport:${direction}:${location.district}:${vehicle}`,
    amount: location.price[vehicle],
  };
}

export function contractPrice(
  vehicle: Vehicle,
  row: PriceRow,
  period: RentalPeriod,
): PriceEntry {
  return {
    id: `contract:${vehicle}:${row.stt}:${period}`,
    amount: Number(row[period].replace(/[.đ]/g, "")),
  };
}

export function longDistancePrice(
  vehicle: Vehicle,
  route: LongDistanceRoute,
): PriceEntry {
  return {
    id: `long-distance:${vehicle}:${route.from.vi}:${route.to.vi}:${route.limit}`,
    amount: route.price,
  };
}

const vnd = new Intl.NumberFormat("vi-VN");

export function formatPrice(amount: number) {
  return `${vnd.format(amount)}đ`;
}
