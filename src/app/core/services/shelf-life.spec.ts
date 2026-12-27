import { Product } from "../models/product.model";
import {
  formatDay,
  isPastUseBy,
  toDay,
  useByDay,
  useByStatus,
} from "./shelf-life";

function opened(openedAt: string | null, paoMonths: number | null): Product {
  return { openedAt, paoMonths } as Product;
}

describe("shelf life", () => {
  it("adds the period after opening and handles shorter months", () => {
    expect(useByDay(opened("2026-12-26", 12))).toBe("2027-12-26");
    expect(useByDay(opened("2026-08-31", 6))).toBe("2027-02-28");
    expect(useByDay(opened("2027-08-31", 6))).toBe("2028-02-29");
    expect(useByDay(opened("2026-12-31", 24))).toBe("2028-12-31");
  });

  it("gives no date without an opened date or period", () => {
    expect(useByDay(opened(null, 12))).toBeNull();
    expect(useByDay(opened("2026-12-26", null))).toBeNull();
    expect(useByDay(opened("not a date", 12))).toBeNull();
  });

  it("counts a product as expired only after its last day", () => {
    const product = opened("2025-12-26", 12);
    expect(isPastUseBy(product, new Date(2026, 11, 26, 23, 59))).toBe(false);
    expect(isPastUseBy(product, new Date(2026, 11, 27, 0, 1))).toBe(true);
  });

  it("tells how close the use-by day is", () => {
    const now = new Date(2026, 11, 27, 12);
    expect(useByStatus("2026-12-26", now)).toBe("past");
    expect(useByStatus("2026-12-27", now)).toBe("soon");
    expect(useByStatus("2027-03-26", now)).toBe("soon");
    expect(useByStatus("2027-03-27", now)).toBe("ok");
  });

  it("uses the local calendar day", () => {
    expect(toDay(new Date(2026, 0, 5, 0, 30))).toBe("2026-01-05");
    expect(formatDay("2026-12-26")).toBe("26 Dec 2026");
  });
});
