import { describe, expect, it } from "vite-plus/test";
import type { Amount } from "../../lib/units";
import {
  draftFor,
  formatItemAmounts,
  readAmountEdit,
  saveAmount,
  typeAmount,
  type AmountDraft,
} from "./amountEdit";

const grams = (quantity: number): Amount[] => [{ quantity, unit: "g" }];
const flour = { id: "flour", amounts: grams(120) };

describe("formatItemAmounts", () => {
  it("shows every gram of a kg amount", () => {
    expect(formatItemAmounts([...grams(1203), { quantity: 2, unit: "pcs" }])).toBe(
      "1.203 kg + 2 pcs",
    );
  });
});

describe("draftFor", () => {
  const draft = typeAmount(null, flour, "150 g");

  it("gives the draft of the item", () => {
    expect(draftFor(draft, "flour")).toBe(draft);
  });

  it("does not give a draft of another item or of a closed sheet", () => {
    expect(draftFor(draft, "sugar")).toBeNull();
    expect(draftFor(draft, undefined)).toBeNull();
    expect(draftFor(null, "flour")).toBeNull();
  });
});

describe("typeAmount", () => {
  it("starts a draft from the item's amounts", () => {
    expect(typeAmount(null, flour, "1")).toEqual({
      itemId: "flour",
      text: "1",
      before: grams(120),
      dirty: true,
      invalid: false,
    });
  });

  it("keeps the amounts from when typing started", () => {
    const started = typeAmount(null, flour, "1");
    // The item changed in the meantime (e.g. the other person edited it).
    const typed = typeAmount(started, { ...flour, amounts: grams(200) }, "15");
    expect(typed.before).toEqual(grams(120));
    expect(typed.text).toBe("15");
  });

  it("starts afresh for another item", () => {
    const other = typeAmount(null, { id: "sugar", amounts: grams(500) }, "1");
    expect(typeAmount(other, flour, "2").before).toEqual(grams(120));
  });

  it("clears the error once typing again", () => {
    const { draft } = saveAmount(typeAmount(null, flour, "-5 g"));
    expect(typeAmount(draft, flour, "-5").invalid).toBe(false);
  });
});

describe("saveAmount", () => {
  it("writes a typed, changed amount and shows how it was read", () => {
    expect(saveAmount(typeAmount(null, flour, "500 g + 1 kg"))).toEqual({
      draft: { itemId: "flour", text: "1.5 kg", before: grams(1500), dirty: false, invalid: false },
      write: grams(1500),
      ok: true,
    });
  });

  it("writes nothing for the same amount typed another way", () => {
    const result = saveAmount(typeAmount(null, flour, "0.12 kg"));
    expect(result.write).toBeNull();
    expect(result.ok).toBe(true);
    expect(result.draft.text).toBe("120 g");
  });

  it("does not save the shown text again, even when it was rounded", () => {
    const first = saveAmount(typeAmount(null, flour, "1/3 kg"));
    expect(first.write?.[0].quantity).toBeCloseTo(333.333);
    expect(first.draft.text).toBe("333.33 g");
    expect(saveAmount(first.draft)).toEqual({ draft: first.draft, write: null, ok: true });
  });

  it("marks text that is not an amount and keeps it", () => {
    const result = saveAmount(typeAmount(null, flour, "-5 g"));
    expect(result).toEqual({
      draft: expect.objectContaining({ text: "-5 g", dirty: true, invalid: true }),
      write: null,
      ok: false,
    });
    // Closing again still finds it is not an amount.
    expect(saveAmount(result.draft).ok).toBe(false);
  });

  it("saves the next typed change against the saved amounts", () => {
    const first = saveAmount(typeAmount(null, flour, "150 g"));
    const second = saveAmount(typeAmount(first.draft, flour, "120 g"));
    expect(second.write).toEqual(grams(120));
  });

  it("does nothing for a draft that was not typed in", () => {
    const draft: AmountDraft = {
      itemId: "flour",
      text: "120 g",
      before: grams(200),
      dirty: false,
      invalid: false,
    };
    expect(saveAmount(draft)).toEqual({ draft, write: null, ok: true });
  });
});

describe("readAmountEdit", () => {
  it("reads a changed amount", () => {
    expect(readAmountEdit("150 g", grams(120))).toEqual({
      amounts: grams(150),
      text: "150 g",
      changed: true,
    });
  });

  it("gives an item without an amount one", () => {
    expect(readAmountEdit("2 l", [])).toEqual({
      amounts: [{ quantity: 2000, unit: "ml" }],
      text: "2 l",
      changed: true,
    });
  });

  it("clears the amount for empty text", () => {
    expect(readAmountEdit("  ", grams(120))).toEqual({ amounts: [], text: "", changed: true });
  });

  it("shows how the amount was read", () => {
    expect(readAmountEdit("500 g + 1 kg", grams(120))?.text).toBe("1.5 kg");
  });

  it("sees a change of a few grams on a kg amount", () => {
    expect(readAmountEdit("1203 g", grams(1200))).toMatchObject({
      text: "1.203 kg",
      changed: true,
    });
  });

  it.each<[string, Amount[]]>([
    ["1000 g", grams(1000)],
    ["1 kg", [{ quantity: 1, unit: "kg" }]],
    ["1.15 kg", grams(1150)],
    ["2 pcs + 400 gr", [{ quantity: 2, unit: "pcs" }, ...grams(400)]],
    ["pinch", [{ quantity: null, unit: "pinch" }]],
    ["", []],
  ])("sees %j as the same as %j", (typed, before) => {
    expect(readAmountEdit(typed, before)?.changed).toBe(false);
  });

  it.each<[string, Amount[]]>([
    ["2 pcs", [{ quantity: 2, unit: "" }]],
    ["pinch", [{ quantity: 1, unit: "pinch" }]],
    ["400 g + 2 pcs", [{ quantity: 2, unit: "pcs" }, ...grams(400)]],
  ])("sees %j as a change from %j", (typed, before) => {
    expect(readAmountEdit(typed, before)?.changed).toBe(true);
  });

  it("returns null for text that is not an amount", () => {
    expect(readAmountEdit("-5 g", grams(120))).toBeNull();
  });
});
