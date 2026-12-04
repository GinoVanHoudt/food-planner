import { House, Trash } from "lucide-react";
import { capitalize, formatAmounts } from "../../lib/units";
import { Button } from "../../ui/Button";
import { Sheet } from "../../ui/Sheet";
import { setAlwaysAtHome } from "../ingredients/catalog";
import type { Section } from "../settings/sections";
import s from "./ItemSheet.module.css";
import { SectionPicker } from "./SectionPicker";
import { deleteItems, moveToSection, type ShoppingItem } from "./shopping";

interface ItemSheetProps {
  item: ShoppingItem | null;
  sections: Section[];
  /** Just added and its ingredient has no section yet: ask for one, without "Remove from list". */
  isNew?: boolean;
  onClose: () => void;
}

export function ItemSheet({ item, sections, isNew = false, onClose }: ItemSheetProps) {
  return (
    <Sheet open={item !== null} onClose={onClose} title={capitalize(item?.name ?? "")}>
      {item && (
        <div className={s.content}>
          {(item.amounts.length > 0 || item.sources.length > 0) && (
            <p className={s.details}>
              {formatAmounts(item.amounts)}
              {item.sources.length > 0 && (
                <span> · for {item.sources.map(capitalize).join(", ")}</span>
              )}
            </p>
          )}
          <div className={s.group}>
            <h3 className={s.heading}>{isNew ? "Which store section?" : "Store section"}</h3>
            <p className={s.hint}>Remembered for this ingredient in future lists.</p>
            <SectionPicker
              sections={sections}
              selectedId={item.sectionId}
              onPick={(sectionId) => {
                moveToSection(item, sectionId);
                onClose();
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
