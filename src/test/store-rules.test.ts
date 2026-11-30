import { describe, it, expect } from "vitest";
import {
  calculate,
  estimateOf,
  unitPriceOf,
  validateFile,
  MAX_FILE_SIZE,
  canCollect,
} from "@/lib/store/model";

describe("Schizo store rules", () => {
  const shirt = { price: 85000, priceGrosir: 65000, grosirMin: 12, minimum: 1 };
  const mug = { price: 25000, priceGrosir: 15000, grosirMin: 12, minimum: 1 };

  it("uses satuan price below grosir threshold", () => expect(unitPriceOf(shirt, 5)).toBe(85000));
  it("uses grosir price at threshold", () => expect(unitPriceOf(shirt, 12)).toBe(65000));
  it("computes subtotal with tier price", () => {
    const r = calculate(shirt, 12, 0);
    expect(r.unit).toBe(65000);
    expect(r.subtotal).toBe(780000);
  });
  it("adds variant extras per pcs", () => {
    const r = calculate(shirt, 12, 20000);
    expect(r.extras).toBe(240000);
    expect(r.total).toBe(1020000);
  });
  it("enforces minimum order", () =>
    expect(() => calculate({ ...shirt, minimum: 12 }, 11, 0)).toThrow("Minimum order 12 pcs"));
  it("charges mug satuan + box", () => {
    const r = calculate(mug, 1, 5000);
    expect(r.unit).toBe(25000);
    expect(r.total).toBe(30000);
  });
  it("does not invent prices for unpriced products", () =>
    expect(() => calculate({ ...shirt, price: null }, 1, 0)).toThrow());
  it("estimates duration by quantity", () => {
    expect(estimateOf(1)).toBe("2–3 hari");
    expect(estimateOf(3)).toBe("4–5 hari");
    expect(estimateOf(8)).toBe("5–6 hari");
    expect(estimateOf(12)).toBe("7 hari");
  });
  it("accepts JPG, PNG and PDF", () => {
    for (const type of ["image/jpeg", "image/png", "application/pdf"])
      expect(() => validateFile({ type, size: 100 })).not.toThrow();
  });
  it("enforces 50 MB maximum", () => {
    expect(MAX_FILE_SIZE).toBe(52428800);
    expect(() => validateFile({ type: "image/png", size: 52428800 })).not.toThrow();
    expect(() => validateFile({ type: "image/png", size: 52428801 })).toThrow();
  });
  it("rejects other file formats", () =>
    expect(() => validateFile({ type: "image/svg+xml", size: 100 })).toThrow());

  const paid = {
    paymentStatus: "LUNAS" as const,
    delivery: "pickup" as const,
    pickupReady: true,
    pickedUpAt: null,
    pickupToken: "unique-code",
  };
  it("allows matching ready paid workshop pickup", () =>
    expect(canCollect(paid, "unique-code")).toBe(true));
  it("blocks unpaid pickup", () =>
    expect(canCollect({ ...paid, paymentStatus: "BELUM_LUNAS" }, "unique-code")).toBe(false));
  it("blocks expedition pickup", () =>
    expect(canCollect({ ...paid, delivery: "shipping" }, "unique-code")).toBe(false));
  it("blocks pickup before ready", () =>
    expect(canCollect({ ...paid, pickupReady: false }, "unique-code")).toBe(false));
  it("blocks reused pickup", () =>
    expect(canCollect({ ...paid, pickedUpAt: new Date(), pickupToken: null }, "unique-code")).toBe(
      false,
    ));
  it("rejects mismatched QR", () => expect(canCollect(paid, "wrong-code")).toBe(false));
});
