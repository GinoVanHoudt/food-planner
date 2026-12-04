import { AddNameForm } from "../../ui/AddNameForm";
import { Chip, ChipRow } from "../../ui/Chip";
import { addSection, NEW_SECTION_PLACEHOLDER, type Section } from "../settings/sections";

interface SectionPickerProps {
  sections: Section[];
  selectedId: string | null;
  /** Called with the tapped section, or with a section that was just created. */
  onPick: (sectionId: string) => void;
}

/** The store sections as chips to pick with one tap, and a field to create a new one. */
export function SectionPicker({ sections, selectedId, onPick }: SectionPickerProps) {
  return (
    <>
      {sections.length > 0 && (
        <ChipRow>
          {sections.map((section) => (
            <Chip
              key={section.id}
              selected={section.id === selectedId}
              onClick={() => onPick(section.id)}
            >
              {section.name}
            </Chip>
          ))}
        </ChipRow>
      )}
      <AddNameForm
        noun="section"
        placeholder={NEW_SECTION_PLACEHOLDER}
        onAdd={(name) => onPick(addSection(sections, name))}
      />
    </>
  );
}
