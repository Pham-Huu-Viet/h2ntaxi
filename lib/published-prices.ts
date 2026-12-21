import "server-only";

import {
  BlobNotFoundError,
  BlobPreconditionFailedError,
  get,
  head,
  put,
} from "@vercel/blob";
import { isPricingOverrides, type PricingOverrides } from "@/lib/price-values";

const PRICE_PATH = "h2ntaxi/prices.json";

export function isPriceStorageConfigured() {
  return Boolean(
    process.env.BLOB_STORE_ID || process.env.BLOB_READ_WRITE_TOKEN,
  );
}

async function readPriceBlob() {
  const blob = await get(PRICE_PATH, {
    access: "private",
    useCache: false,
    abortSignal: AbortSignal.timeout(5_000),
  });
  if (!blob) return null;
  if (blob.statusCode !== 200) {
    throw new Error("Missing published pricing data.");
  }

  const prices: unknown = await new Response(blob.stream).json();
  if (!isPricingOverrides(prices))
    throw new Error("Invalid published pricing data.");
  return prices;
}

async function readPriceVersion() {
  try {
    const { etag } = await head(PRICE_PATH, {
      abortSignal: AbortSignal.timeout(8_000),
    });
    if (!etag) throw new Error("Missing pricing ETag in Blob metadata.");
    return etag;
  } catch (error) {
    if (error instanceof BlobNotFoundError) return null;
    throw error;
  }
}

export async function readPublishedPrices(): Promise<PricingOverrides> {
  if (!isPriceStorageConfigured()) return {};
  return (await readPriceBlob()) ?? {};
}

export async function writePublishedPrices(changes: PricingOverrides) {
  for (let attempt = 0; ; attempt++) {
    // Read the metadata version before the content so a concurrent save
    // cannot replace newer data using an older snapshot.
    const etag = await readPriceVersion();
    const current = etag ? await readPriceBlob() : null;
    if (etag && !current) {
      if (attempt === 2) throw new Error("The pricing blob changed while being read.");
      continue;
    }

    const prices = { ...current, ...changes };
    try {
      await put(PRICE_PATH, JSON.stringify(prices), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: etag !== null,
        ifMatch: etag ?? undefined,
        abortSignal: AbortSignal.timeout(15_000),
      });
      return prices;
    } catch (error) {
      if (attempt === 2) throw error;
      if (error instanceof BlobPreconditionFailedError) continue;
      // The first write may have raced with another request creating the file.
      if (etag || !(await readPriceVersion())) throw error;
    }
  }
}
