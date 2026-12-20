"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import {
  formatPrice,
  tableField,
  tableFieldValue,
  type PriceEntry,
  type PriceLanguage,
  type TableEntry,
} from "@/lib/pricing";
import { isPricingOverrides, type PricingOverrides } from "@/lib/price-values";

const PricingContext = createContext<{
  prices: PricingOverrides;
  setPublishedPrices: (prices: PricingOverrides) => void;
} | null>(null);

export function PricingProvider({
  initialPrices,
  children,
}: {
  initialPrices: PricingOverrides;
  children: ReactNode;
}) {
  const [prices, setPrices] = useState(initialPrices);
  const pathname = usePathname();
  const previousPath = useRef(pathname);
  const requestId = useRef(0);

  const setPublishedPrices = useCallback((published: PricingOverrides) => {
    requestId.current += 1;
    setPrices(published);
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function refreshPrices() {
      const id = ++requestId.current;
      try {
        const response = await fetch("/api/prices", {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) return;
        const updated: unknown = await response.json();
        if (
          id === requestId.current &&
          !controller.signal.aborted &&
          isPricingOverrides(updated)
        ) {
          setPrices(updated);
        }
      } catch {
        // Keep the last available prices if the refresh fails.
      }
    }

    if (previousPath.current !== pathname) {
      previousPath.current = pathname;
      void refreshPrices();
    }

    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) void refreshPrices();
    }
    window.addEventListener("pageshow", onPageShow);
    return () => {
      controller.abort();
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [pathname]);

  return (
    <PricingContext.Provider value={{ prices, setPublishedPrices }}>
      {children}
    </PricingContext.Provider>
  );
}

export function usePricing() {
  const context = useContext(PricingContext);
  if (!context) throw new Error("PricingProvider is required.");
  return context;
}

export function usePrices() {
  const { prices } = usePricing();
  return (entry: PriceEntry) => {
    const amount = prices[entry.id];
    return typeof amount === "number" ? amount : entry.amount;
  };
}

export function useTableValues(language: PriceLanguage) {
  const { prices } = usePricing();
  return (entry: TableEntry) => {
    const value = tableFieldValue(tableField(entry, language), prices);
    return typeof value === "number" ? formatPrice(value) : value;
  };
}
