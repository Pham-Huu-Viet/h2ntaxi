import { readPublishedPrices } from "@/lib/published-prices";

export const dynamic = "force-dynamic";

const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    return Response.json(await readPublishedPrices(), { headers });
  } catch (error) {
    console.error(
      "Could not read published prices.",
      error instanceof Error ? error.message : "",
    );
    return Response.json(
      { error: "Published prices are temporarily unavailable." },
      { status: 503, headers },
    );
  }
}
