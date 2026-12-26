import { Product } from "../models/product.model";

/** A calendar day as YYYY-MM-DD in the user's own time zone. */
export function toDay(date: Date = new Date()): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

/** The last day of a product's period after opening, or null if not known. */
export function useByDay({ openedAt, paoMonths }: Product): string | null {
  if (!openedAt || !paoMonths || !(paoMonths > 0)) return null;
  const [year, month, day] = openedAt.slice(0, 10).split("-").map(Number);
  // Day 0 of the following month is the last day of the target month, so
  // 31 January plus one month ends on 28 or 29 February.
  const lastDay = new Date(year, month + paoMonths, 0).getDate();
  const useBy = new Date(year, month - 1 + paoMonths, Math.min(day, lastDay));
  return Number.isNaN(useBy.getTime()) ? null : toDay(useBy);
}

export function isPastUseBy(product: Product, now: Date = new Date()): boolean {
  const useBy = useByDay(product);
  return useBy !== null && useBy < toDay(now);
}

/** For example "26 Dec 2026". */
export function formatDay(day: string): string {
  return new Date(`${day.slice(0, 10)}T00:00`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}
