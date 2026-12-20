import { addAmounts, formatAmounts, parseAmounts, type Amount } from "../../lib/units";

/** Shopping amounts show every gram ("1.203 kg"), so an edited amount shows as it was typed. */
export function formatItemAmounts(amounts: Amount[]): string {
  return formatAmounts(amounts, 3);
}

export interface AmountEdit {
  amounts: Amount[];
  /** How the typed amount was read, e.g. "500 g + 1 kg" → "1.5 kg". */
  text: string;
  /** False for the same amounts as before (e.g. "1000 g" for 1 kg), so nothing needs saving. */
  changed: boolean;
}

/** Same units in the same order, with quantities equal up to floating point noise. */
function sameAmounts(a: Amount[], b: Amount[]): boolean {
  return (
    a.length === b.length &&
    a.every(({ quantity, unit }, index) => {
      const other = b[index];
      if (unit !== other.unit) return false;
      if (quantity === null || other.quantity === null) return quantity === other.quantity;
      return Math.abs(quantity - other.quantity) < 1e-6;
    })
  );
}

/** Reads the amount typed for an item that had the amounts `before`; null if it is not an amount. */
export function readAmountEdit(typed: string, before: Amount[]): AmountEdit | null {
  const amounts = parseAmounts(typed);
  if (!amounts) return null;
  return {
    amounts,
    text: formatItemAmounts(amounts),
    changed: !sameAmounts(amounts, addAmounts(before)),
  };
}

/** The amount being typed in a shopping item's sheet. */
export interface AmountDraft {
  itemId: string;
  text: string;
  /** The item's amounts when typing started, or as last saved. */
  before: Amount[];
  /** Typed since the last save: only typed text is saved, never the text a save showed. */
  dirty: boolean;
  /** The last save found that the text is not an amount. */
  invalid: boolean;
}

/** The draft of the item `itemId`; a draft of another item (or of a closed sheet) is not used. */
export function draftFor(
  draft: AmountDraft | null,
  itemId: string | undefined,
): AmountDraft | null {
  return draft !== null && draft.itemId === itemId ? draft : null;
}

/** The draft after typing `text` for the item, keeping the amounts it had when typing started. */
export function typeAmount(
  draft: AmountDraft | null,
  item: { id: string; amounts: Amount[] },
  text: string,
): AmountDraft {
  const before = draftFor(draft, item.id)?.before ?? item.amounts;
  return { itemId: item.id, text, before, dirty: true, invalid: false };
}

export interface AmountSave {
  /** The draft afterwards: showing how the amount was read, or marked invalid. */
  draft: AmountDraft;
  /** The amounts to save, or null when nothing changed. */
  write: Amount[] | null;
  /** False when the text is not an amount, so the sheet stays open to show the error. */
  ok: boolean;
}

/** Saving a draft: only typed, valid and changed amounts are written. */
export function saveAmount(draft: AmountDraft): AmountSave {
  if (!draft.dirty) return { draft, write: null, ok: true };
  const edit = readAmountEdit(draft.text, draft.before);
  if (!edit) return { draft: { ...draft, invalid: true }, write: null, ok: false };
  return {
    draft: { ...draft, text: edit.text, before: edit.amounts, dirty: false, invalid: false },
    write: edit.changed ? edit.amounts : null,
    ok: true,
  };
}
