export type PricingOverrides = Record<string, number | string>;
export const MAX_TABLE_TEXT_LENGTH = 200;

export function isValidPrice(value: unknown): value is number {
  return typeof value === "number" && Number.isSafeInteger(value) && value >= 0;
}

export function isValidTableText(value: unknown): value is string {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.length <= MAX_TABLE_TEXT_LENGTH
  );
}

export function isPricingOverrides(value: unknown): value is PricingOverrides {
  return (
    value !== null &&
    typeof value === "object" &&
    !Array.isArray(value) &&
    Object.values(value).every(
      (entry) => isValidPrice(entry) || isValidTableText(entry),
    )
  );
}
