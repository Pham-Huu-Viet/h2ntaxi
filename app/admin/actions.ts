"use server";

import {
  endAdminSession,
  hasAdminSession,
  startAdminSession,
} from "@/lib/admin-auth";
import { pricingFields } from "@/lib/price-catalog";
import { isPricingOverrides } from "@/lib/price-values";
import {
  isPriceStorageConfigured,
  writePublishedPrices,
} from "@/lib/published-prices";

export async function signIn(username: string, password: string) {
  if (typeof username !== "string" || typeof password !== "string")
    return false;
  return startAdminSession(username, password);
}

export async function signOut() {
  await endAdminSession();
}

export async function publishPriceChanges(changes: unknown) {
  if (!(await hasAdminSession())) return { status: "unauthorized" } as const;
  if (!isPriceStorageConfigured()) return { status: "unconfigured" } as const;
  if (!isPricingOverrides(changes)) return { status: "invalid" } as const;

  const fields = Object.entries(changes);
  if (
    !fields.length ||
    fields.some(
      ([id, value]) =>
        pricingFields.get(id)?.numeric !== (typeof value === "number"),
    )
  ) {
    return { status: "invalid" } as const;
  }

  try {
    const prices = await writePublishedPrices(changes);
    return { status: "saved", prices } as const;
  } catch (error) {
    console.error(
      "Could not save published prices.",
      error instanceof Error ? error.message : "",
    );
    return { status: "failed" } as const;
  }
}
