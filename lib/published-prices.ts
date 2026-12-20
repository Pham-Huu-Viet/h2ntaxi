import "server-only";

import { BlobPreconditionFailedError, get, put } from "@vercel/blob";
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
  if (blob.statusCode !== 200 || !blob.blob.etag) {
    throw new Error("Missing published pricing data or ETag.");
  }

  const prices: unknown = await new Response(blob.stream).json();
  if (!isPricingOverrides(prices))
    throw new Error("Invalid published pricing data.");
  return { prices, etag: blob.blob.etag };
}

export async function readPublishedPrices(): Promise<PricingOverrides> {
  if (!isPriceStorageConfigured()) return {};
  return (await readPriceBlob())?.prices ?? {};
}

export async function writePublishedPrices(changes: PricingOverrides) {
  let current = await readPriceBlob();

  for (let attempt = 0; ; attempt++) {
    const prices = { ...current?.prices, ...changes };
    try {
      await put(PRICE_PATH, JSON.stringify(prices), {
        access: "private",
        contentType: "application/json",
        addRandomSuffix: false,
        allowOverwrite: current !== null,
        ifMatch: current?.etag,
        abortSignal: AbortSignal.timeout(7_000),
      });
      return prices;
    } catch (error) {
      if (
        attempt === 2 ||
        (current && !(error instanceof BlobPreconditionFailedError))
      ) {
        throw error;
      }

      // A concurrent request may have created the blob on the first write.
      current = await readPriceBlob();
      if (!current) throw error;
    }
  }
}
