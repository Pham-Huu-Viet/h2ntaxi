"use client";

import { useEffect, useState } from "react";
import { ButtonUI } from "@/components/ui/ButtonUI";
import { usePricing } from "@/context/PricingContext";
import { useLanguage } from "@/context/LanguageContext";
import {
  airportSectionTitle,
  categories,
  orderedTableRows,
  priceGroups,
  pricingFields,
  type PriceCategory,
} from "@/lib/price-catalog";
import {
  isPricingOverrides,
  isValidTableText,
  isValidPrice,
  MAX_TABLE_TEXT_LENGTH,
  type PricingOverrides,
} from "@/lib/price-values";
import {
  tableField,
  tableFieldValue,
  type PriceLanguage,
  type TableEntry,
} from "@/lib/pricing";
import { publishPriceChanges } from "./actions";

const LEGACY_PRICE_KEY = "h2n_price_overrides";

const copy = {
  vi: {
    airport: "Taxi sân bay",
    contract: "Xe hợp đồng",
    distance: "Taxi đường dài",
    sectionTitle: "Tiêu đề phần bảng giá",
    tableTitle: "Tiêu đề bảng",
    column: "Tiêu đề cột",
    row: "Dòng",
    description:
      "Bạn có thể sửa từng ô. Nhập giá bằng VND. Dùng nút VI hoặc EN ở đầu trang để chỉnh nội dung theo ngôn ngữ.",
    save: "Lưu thay đổi",
    saving: "Đang lưu…",
    saved: "Đã cập nhật bảng giá trên website.",
    import: "Nạp giá đã lưu trên trình duyệt",
    imported:
      "Đã nạp giá vào bản nháp. Bấm Lưu thay đổi để áp dụng cho tất cả khách.",
    invalid: "Nhập số nguyên từ 0 trở lên cho ô được đánh dấu.",
    invalidText: `Nhập nội dung từ 1 đến ${MAX_TABLE_TEXT_LENGTH} ký tự cho ô được đánh dấu.`,
    unauthorized: "Phiên đã hết hạn. Tải lại trang và đăng nhập để tiếp tục.",
    unconfigured: "Chưa kết nối Vercel Blob để lưu bảng giá.",
    failed: "Không thể lưu bảng giá. Vui lòng thử lại.",
  },
  en: {
    airport: "Airport transfers",
    contract: "Contract rentals",
    distance: "Long-distance taxi",
    sectionTitle: "Pricing section heading",
    tableTitle: "Table title",
    column: "Column heading",
    row: "Row",
    description:
      "You can edit each cell. Enter prices in Vietnamese đồng (VND). Use VI or EN at the top to edit localized content.",
    save: "Save changes",
    saving: "Saving…",
    saved: "The website pricing has been updated.",
    import: "Load prices saved in this browser",
    imported:
      "Prices loaded into the draft. Save changes to apply them to all visitors.",
    invalid: "Enter a whole number of 0 or more in the marked field.",
    invalidText: `Enter 1 to ${MAX_TABLE_TEXT_LENGTH} characters in the marked field.`,
    unauthorized: "Your session has expired. Reload and sign in to continue.",
    unconfigured: "Connect Vercel Blob to publish prices.",
    failed: "Prices could not be saved. Please try again.",
  },
};

export default function PriceEditor({
  language,
  canPublish,
}: {
  language: PriceLanguage;
  canPublish: boolean;
}) {
  const text = copy[language];
  const { changeLanguage } = useLanguage();
  const { prices, setPublishedPrices } = usePricing();
  const [category, setCategory] = useState<PriceCategory>(categories[0]);
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [legacyDraft, setLegacyDraft] = useState<Record<string, string> | null>(
    null,
  );
  const [imported, setImported] = useState(false);
  const [pending, setPending] = useState(false);
  const [invalidField, setInvalidField] = useState<string | null>(null);
  const [status, setStatus] = useState<
    | Awaited<ReturnType<typeof publishPriceChanges>>["status"]
    | "invalidText"
    | "imported"
    | null
  >(null);

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LEGACY_PRICE_KEY);
      if (!stored) return;
      const prices: unknown = JSON.parse(stored);
      if (!isPricingOverrides(prices)) return;
      const entries = Object.entries(prices)
        .filter(
          ([id, value]) =>
            pricingFields.get(id)?.numeric && isValidPrice(value),
        )
        .map(([id, price]) => [id, String(price)]);
      if (entries.length) setLegacyDraft(Object.fromEntries(entries));
    } catch {
      // Legacy browser storage may be unavailable.
    }
  }, []);

  function importLegacyPrices() {
    if (!legacyDraft) return;
    setDraft((previous) => ({ ...legacyDraft, ...previous }));
    setImported(true);
    setStatus("imported");
  }

  async function handleSave() {
    if (pending || !canPublish || Object.keys(draft).length === 0) return;

    const changes: PricingOverrides = {};

    for (const [id, input] of Object.entries(draft)) {
      const field = pricingFields.get(id);
      if (!field) continue;
      const value = field.numeric ? Number(input) : input.trim();
      const valid = field.numeric
        ? /^\d+$/.test(input) && isValidPrice(value)
        : isValidTableText(value);
      if (!valid) {
        setCategory(field.category);
        if (field.language && field.language !== language)
          changeLanguage(field.language);
        setInvalidField(id);
        setStatus(field.numeric ? "invalid" : "invalidText");
        return;
      }
      changes[id] = value;
    }

    setPending(true);
    try {
      const result = await publishPriceChanges(changes);
      setStatus(result.status);
      if (result.status !== "saved") return;

      setPublishedPrices(result.prices);
      setDraft({});
      setInvalidField(null);
      if (imported) {
        setImported(false);
        setLegacyDraft(null);
        try {
          window.localStorage.removeItem(LEGACY_PRICE_KEY);
        } catch {
          // The published prices have already been saved.
        }
      }
    } catch {
      setStatus("failed");
    } finally {
      setPending(false);
    }
  }

  function input(entry: TableEntry, label: string, compact = false) {
    const field = tableField(entry, language);
    const numeric = typeof field.value === "number";
    return (
      <input
        className={`focus:border-primary rounded-md border border-gray-300 bg-white py-1.5 text-sm tabular-nums focus:outline-none aria-invalid:border-red-600 ${compact ? "w-10 px-1 text-center" : "w-full min-w-16 px-2"}`}
        inputMode={numeric ? "numeric" : undefined}
        maxLength={numeric ? undefined : MAX_TABLE_TEXT_LENGTH}
        disabled={pending}
        aria-label={label}
        aria-invalid={invalidField === field.id}
        aria-describedby={
          invalidField === field.id ? "price-status" : undefined
        }
        value={draft[field.id] ?? tableFieldValue(field, prices)}
        onChange={(event) => {
          const value = event.target.value;
          setDraft((previous) => ({ ...previous, [field.id]: value }));
          if (invalidField === field.id) setInvalidField(null);
          setStatus(null);
        }}
      />
    );
  }

  return (
    <div>
      <p className="mb-5 text-sm text-gray-600">{text.description}</p>
      {!canPublish && (
        <p role="status" className="mb-5 text-sm text-red-700">
          {text.unconfigured}
        </p>
      )}
      {legacyDraft && !imported && (
        <ButtonUI
          type="button"
          size="sm"
          variant="outline"
          className="mb-5"
          onClick={importLegacyPrices}
          disabled={pending}
        >
          {text.import}
        </ButtonUI>
      )}
      <div className="mb-5 flex flex-wrap gap-2">
        {categories.map((key) => (
          <ButtonUI
            key={key}
            type="button"
            size="sm"
            variant={category === key ? "primary" : "outline"}
            aria-pressed={category === key}
            onClick={() => setCategory(key)}
          >
            {text[key]}
          </ButtonUI>
        ))}
      </div>

      <div className="grid gap-4">
        {category === "airport" && (
          <label className="grid max-w-lg gap-1 text-sm font-medium text-gray-800">
            {text.sectionTitle}
            {input(airportSectionTitle, text.sectionTitle)}
          </label>
        )}
        {priceGroups[category].map((table) => {
          const { title, columns, hasRowNumbers } = table;
          const tableName = tableFieldValue(
            tableField(title, language),
            prices,
          );
          const columnNames = columns.map((column) =>
            tableFieldValue(tableField(column, language), prices),
          );
          return (
            <section
              key={title.id}
              className="min-w-0 overflow-hidden rounded-xl border border-gray-200 bg-white"
            >
              <h2 className="px-4 pt-4 text-base font-semibold text-gray-900">
                {tableName}
              </h2>
              <label className="grid max-w-lg gap-1 px-4 py-3 text-sm font-medium text-gray-800">
                {text.tableTitle}
                {input(title, `${text.tableTitle} · ${tableName}`)}
              </label>
              <div className="overflow-x-auto">
                <table
                  className="w-full text-sm"
                  aria-label={String(tableName)}
                >
                  <thead className="bg-gray-50">
                    <tr>
                      {columns.map((column, index) => (
                        <th
                          key={column.id}
                          scope="col"
                          className={`px-2 py-2 ${hasRowNumbers && index === 0 ? "w-px" : "min-w-28"}`}
                        >
                          {input(
                            column,
                            `${tableName} · ${text.column} · ${columnNames[index]}`,
                            hasRowNumbers && index === 0,
                          )}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {orderedTableRows(table, prices).map(
                      ({ id, cells }, rowIndex) => (
                        <tr key={id}>
                          {cells.map(
                            (entry, index) =>
                              entry && (
                                <td
                                  key={entry.id}
                                  rowSpan={
                                    "rowSpan" in entry
                                      ? entry.rowSpan
                                      : undefined
                                  }
                                  className="px-2 py-2"
                                >
                                  {input(
                                    entry,
                                    `${tableName} · ${text.row} ${rowIndex + 1} · ${columnNames[index]}`,
                                    hasRowNumbers && index === 0,
                                  )}
                                </td>
                              ),
                          )}
                        </tr>
                      ),
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          );
        })}
      </div>

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <ButtonUI
          type="button"
          onClick={handleSave}
          disabled={pending || !canPublish || Object.keys(draft).length === 0}
        >
          {pending ? text.saving : text.save}
        </ButtonUI>
        <p
          id="price-status"
          role="status"
          className={
            status === "saved" || status === "imported"
              ? "text-sm text-green-700"
              : "text-sm text-red-700"
          }
        >
          {status && text[status]}
        </p>
      </div>
    </div>
  );
}
