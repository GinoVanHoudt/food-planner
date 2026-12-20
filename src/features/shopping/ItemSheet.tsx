import { House, Trash } from "lucide-react";
import { useId, useState } from "react";
import { cx } from "../../lib/cx";
import { capitalize } from "../../lib/units";
import { Button } from "../../ui/Button";
import { Input } from "../../ui/Field";
import { Sheet } from "../../ui/Sheet";
import { setAlwaysAtHome } from "../ingredients/catalog";
import type { Section } from "../settings/sections";
import {
  draftFor,
  formatItemAmounts,
  saveAmount,
  typeAmount,
  type AmountDraft,
} from "./amountEdit";
import s from "./ItemSheet.module.css";
import { SectionPicker } from "./SectionPicker";
import { deleteItems, moveToSection, setAmounts, type ShoppingItem } from "./shopping";

interface ItemSheetProps {
  item: ShoppingItem | null;
  sections: Section[];
  /** Just added and its ingredient has no section yet: ask for one, without "Remove from list". */
  isNew?: boolean;
  onClose: () => void;
}

export function ItemSheet({ item, sections, isNew = false, onClose }: ItemSheetProps) {
  const amount = useAmountDraft(item);
  const amountId = useId();
  const amountHintId = useId();
  // Every way of closing saves the typed amount, except removing the item. Text that is not an
  // amount keeps the sheet open with the error, instead of being dropped unseen.
  const close = () => {
    if (amount.save()) onClose();
  };

  return (
    <Sheet open={item !== null} onClose={close} title={capitalize(item?.name ?? "")}>
      {item && (
        <div className={s.content}>
          {item.sources.length > 0 && (
            <p className={s.details}>For {item.sources.map(capitalize).join(", ")}</p>
          )}
          <div className={s.group}>
            <label className={s.heading} htmlFor={amountId}>
              Amount
            </label>
            <Input
              id={amountId}
              value={amount.text}
              onChange={(event) => amount.change(event.target.value)}
              onBlur={amount.save}
              onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
              placeholder="e.g. 120 g"
              autoCapitalize="off"
              enterKeyHint="done"
              aria-invalid={amount.invalid}
              aria-describedby={amountHintId}
            />
            <p id={amountHintId} className={cx(s.hint, amount.invalid && s.error)}>
              {amount.invalid
                ? "Not an amount: try 120 g, 1.5 kg or 2 pcs."
                : "Like 120 g, 1.5 kg or 2 pcs."}
            </p>
          </div>
          <div className={s.group}>
            <h3 className={s.heading}>{isNew ? "Which store section?" : "Store section"}</h3>
            <p className={s.hint}>Remembered for this ingredient in future lists.</p>
            <SectionPicker
              sections={sections}
              selectedId={item.sectionId}
              onPick={(sectionId) => {
                moveToSection(item, sectionId);
                close();
              }}
            />
          </div>
          <div className={s.group}>
            <Button
              icon={<House />}
              onClick={() => {
                setAlwaysAtHome(item.name, true);
                deleteItems([item]);
                onClose();
              }}
            >
              We always have this
            </Button>
            <p className={s.hint}>Like salt or olive oil: it won't be put on the list again.</p>
          </div>
          {!isNew && (
            <Button
              variant="danger"
              icon={<Trash />}
              onClick={() => {
                deleteItems([item]);
                onClose();
              }}
            >
              Remove from list
            </Button>
          )}
        </div>
      )}
    </Sheet>
  );
}

/**
 * The item's amount as an editable text (rules in `amountEdit.ts`). `save()` returns false for text
 * that is not an amount, so the sheet stays open to show the error.
 */
function useAmountDraft(item: ShoppingItem | null) {
  const [draft, setDraft] = useState<AmountDraft | null>(null);
  const current = draftFor(draft, item?.id);
  if (draft !== null && current === null) setDraft(null);

  const change = (text: string) => {
    if (item) setDraft(typeAmount(current, item, text));
  };

  const save = (): boolean => {
    if (!item || !current) return true;
    const result = saveAmount(current);
    if (result.write) setAmounts(item.id, result.write);
    // The saved text stays until the sheet closes, so it does not flash back to the old amount.
    setDraft(result.draft);
    return result.ok;
  };

  const text = current?.text ?? formatItemAmounts(item?.amounts ?? []);
  return { text, invalid: current?.invalid ?? false, change, save };
}
