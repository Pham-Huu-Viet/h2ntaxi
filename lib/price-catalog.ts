import { airportText } from "@/config/text.config";
import { airportData } from "@/data/airport-taxi";
import { contractRentalData } from "@/data/contract-rental";
import { longDistanceData, type LongDistanceRoute } from "@/data/long-distance";
import {
  airportPrice,
  contractPrice,
  longDistancePrice,
  tableField,
  tableFieldValue,
  type AirportDirection,
  type PriceLanguage,
  type RentalPeriod,
  type TableEntry,
  type TableText,
  type Vehicle,
} from "./pricing";
import type { PricingOverrides } from "./price-values";

interface PricingTable {
  title: TableText;
  columns: readonly TableText[];
  hasRowNumbers?: boolean;
  rows: {
    id: string;
    cells: readonly (TableEntry | null)[];
    highlight?: boolean;
  }[];
}

export function airportSeatLabel(
  direction: AirportDirection,
  seat: "seats5" | "seats7",
): TableText {
  return {
    id: `airport:${direction}:column:${seat}`,
    text:
      seat === "seats5"
        ? { vi: "Xe 5 chỗ", en: "5-Seater" }
        : { vi: "Xe 7 chỗ", en: "7-Seater" },
  };
}

export const airportSectionTitle: TableText = {
  id: "airport:section-title",
  text: airportText.table.title,
};

export function airportDistrict(
  direction: AirportDirection,
  district: string,
): TableText {
  return { id: `airport:${direction}:${district}:name`, text: district };
}

function airportTable(direction: AirportDirection): PricingTable {
  return {
    hasRowNumbers: true,
    title: {
      id: `airport:${direction}:title`,
      text:
        direction === "toAirport"
          ? { vi: "Chiều đi: Hà Nội → Nội Bài", en: "Route: Hanoi → Noi Bai" }
          : { vi: "Chiều về: Nội Bài → Hà Nội", en: "Route: Noi Bai → Hanoi" },
    },
    columns: [
      {
        id: `airport:${direction}:column:number`,
        text: airportText.table.colNo,
      },
      {
        id: `airport:${direction}:column:district`,
        text: airportText.table.colDistrict,
      },
      airportSeatLabel(direction, "seats5"),
      airportSeatLabel(direction, "seats7"),
    ],
    rows: airportData[direction].map((location, index) => {
      const label = airportDistrict(direction, location.district);
      return {
        id: label.id,
        cells: [
          {
            id: `airport:${direction}:${location.district}:number`,
            text: String(index + 1),
          },
          label,
          airportPrice(direction, location, "seats5"),
          airportPrice(direction, location, "seats7"),
        ],
      };
    }),
  };
}

const contractHeaders = contractRentalData.commonHeaders;

export function contractPeriod(
  vehicle: Vehicle,
  id: RentalPeriod,
  text: TableText["text"],
): TableText {
  return { id: `contract:${vehicle}:column:${id}`, text };
}

function contractTable(vehicle: Vehicle): PricingTable {
  const table = contractRentalData[vehicle];
  return {
    hasRowNumbers: true,
    title: { id: `contract:${vehicle}:title`, text: table.title },
    columns: [
      { id: `contract:${vehicle}:column:number`, text: contractHeaders.stt },
      {
        id: `contract:${vehicle}:column:description`,
        text: contractHeaders.description,
      },
      ...contractHeaders.columns.map(({ id, label }) =>
        contractPeriod(vehicle, id, label),
      ),
    ],
    rows: table.rows.map((row) => {
      const id = `contract:${vehicle}:${row.stt}`;
      return {
        id,
        highlight: row.stt === 3,
        cells: [
          { id: `${id}:number`, text: String(row.stt) },
          { id: `${id}:description`, text: row.content },
          ...contractHeaders.columns.map(({ id: period }) =>
            row[period].endsWith("đ")
              ? contractPrice(vehicle, row, period)
              : { id: `${id}:${period}`, text: row[period] },
          ),
        ],
      };
    }),
  };
}

function routeName(route: LongDistanceRoute, language: PriceLanguage) {
  const from = route.from[language];
  const to = route.to[language];
  if (from === to) return from;
  if (from === "Liên tỉnh" || from === "Interprovincial")
    return `${from} ${to.toLowerCase()}`;
  return `${from} — ${to}`;
}

export function longDistanceLabel(
  vehicle: Vehicle,
  route: LongDistanceRoute,
): TableText {
  return {
    id: `long-distance:${vehicle}:${route.from.vi}:${route.to.vi}:name`,
    text: { vi: routeName(route, "vi"), en: routeName(route, "en") },
  };
}

export function longDistanceLimit(
  vehicle: Vehicle,
  route: LongDistanceRoute,
): TableText {
  return {
    id: `${longDistancePrice(vehicle, route).id}:limit`,
    text: route.limit,
  };
}

function longDistanceTable(vehicle: Vehicle): PricingTable {
  const { title, routes } = longDistanceData[vehicle];
  const labels = routes.map((route) => longDistanceLabel(vehicle, route));

  return {
    title: { id: `long-distance:${vehicle}:title`, text: title },
    columns: [
      {
        id: `long-distance:${vehicle}:column:route`,
        text: { vi: "Quãng đường", en: "Route" },
      },
      {
        id: `long-distance:${vehicle}:column:price`,
        text: { vi: "Đơn giá", en: "Price" },
      },
      {
        id: `long-distance:${vehicle}:column:limit`,
        text: { vi: "Số Km/Giờ", en: "Limit" },
      },
    ],
    rows: routes.map((route, index) => {
      const label = labels[index];
      let rowSpan = 1;
      while (labels[index + rowSpan]?.id === label.id) rowSpan++;
      const price = longDistancePrice(vehicle, route);
      return {
        id: price.id,
        cells: [
          label.id === labels[index - 1]?.id ? null : { ...label, rowSpan },
          price,
          longDistanceLimit(vehicle, route),
        ],
      };
    }),
  };
}

export const airportTables = {
  toAirport: airportTable("toAirport"),
  fromAirport: airportTable("fromAirport"),
};
export const contractTables = {
  car5: contractTable("car5"),
  car7: contractTable("car7"),
};
export const longDistanceTables = {
  car5: longDistanceTable("car5"),
  car7: longDistanceTable("car7"),
};

export function orderedTableRows(
  table: PricingTable,
  prices: PricingOverrides,
) {
  if (!table.hasRowNumbers) return table.rows;

  return table.rows
    .map((row, index) => {
      const entry = row.cells[0];
      const value = entry
        ? tableFieldValue(tableField(entry, "vi"), prices)
        : "";
      const number =
        typeof value === "string" && /^\d+$/.test(value)
          ? Number(value)
          : Number.NaN;
      return {
        row,
        position: Number.isSafeInteger(number) ? number : index + 1,
      };
    })
    .sort((a, b) => a.position - b.position)
    .map(({ row }) => row);
}

export const priceGroups = {
  airport: Object.values(airportTables),
  contract: Object.values(contractTables),
  distance: Object.values(longDistanceTables),
};

export const categories = ["contract", "airport", "distance"] as const;
export type PriceCategory = (typeof categories)[number];

export const pricingFields = new Map<
  string,
  {
    category: PriceCategory;
    numeric: boolean;
    language?: PriceLanguage;
  }
>();
for (const category of categories) {
  const entries = priceGroups[category].flatMap(({ title, columns, rows }) => [
    title,
    ...columns,
    ...rows.flatMap(({ cells }) => cells),
  ]);
  if (category === "airport") entries.push(airportSectionTitle);
  for (const entry of entries) {
    if (!entry) continue;
    for (const language of ["vi", "en"] as const) {
      const { id, value } = tableField(entry, language);
      pricingFields.set(id, {
        category,
        numeric: typeof value === "number",
        language:
          "text" in entry && typeof entry.text !== "string"
            ? language
            : undefined,
      });
    }
  }
}
