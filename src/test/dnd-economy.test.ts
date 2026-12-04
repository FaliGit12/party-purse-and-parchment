import { describe, expect, it } from "vitest";

import {
  copperToPouch,
  pouchToCopper,
  previewTransactionBalance,
  sumPouches,
} from "@/lib/dnd";

describe("D&D coin conversion and transaction rules", () => {
  it("converts gold, silver, and copper using 1 PO = 10 PP = 100 PC", () => {
    expect(pouchToCopper({ gold: 3, silver: 4, copper: 5 })).toBe(345);
    expect(copperToPouch(345)).toEqual({ gold: 3, silver: 4, copper: 5 });
  });

  it("sums party treasury and character pouches accurately", () => {
    expect(
      sumPouches([
        { gold: 100, silver: 5, copper: 0 },
        { gold: 25, silver: 8, copper: 12 },
      ]),
    ).toEqual({ gold: 125, silver: 13, copper: 12 });
  });

  it("adds coins for recompensas and ventas", () => {
    expect(
      previewTransactionBalance(
        { gold: 10, silver: 2, copper: 5 },
        "recompensa",
        { gold: 5, silver: 3, copper: 0 },
      ),
    ).toEqual({ gold: 15, silver: 5, copper: 5 });
  });

  it("automatically makes change from gold when spending silver or copper", () => {
    expect(
      previewTransactionBalance(
        { gold: 2, silver: 0, copper: 0 },
        "compra",
        { gold: 0, silver: 5, copper: 0 },
      ),
    ).toEqual({ gold: 1, silver: 5, copper: 0 });
  });

  it("rejects compras and gastos when total funds are insufficient", () => {
    expect(
      previewTransactionBalance(
        { gold: 1, silver: 0, copper: 0 },
        "gasto",
        { gold: 1, silver: 0, copper: 1 },
      ),
    ).toBeNull();
  });
});