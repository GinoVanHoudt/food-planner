import { Plus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { IconButton } from "./Button";
import { Input } from "./Field";
import s from "./AddNameForm.module.css";

/** The longest name of an entry in a user-edited list, like a store section. */
export const MAX_LIST_NAME_LENGTH = 50;

interface AddNameFormProps {
  /** What is added, in labels, e.g. "section". */
  noun: string;
  placeholder: string;
  /** Called with the trimmed name. */
  onAdd: (name: string) => void;
}

/** A field with a plus button to add a name to a list. */
export function AddNameForm({ noun, placeholder, onAdd }: AddNameFormProps) {
  const [name, setName] = useState("");

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!name.trim()) return;
    onAdd(name.trim());
    setName("");
  };

  return (
    <form className={s.form} onSubmit={submit}>
      <Input
        value={name}
        onChange={(event) => setName(event.target.value)}
        placeholder={placeholder}
        maxLength={MAX_LIST_NAME_LENGTH}
        aria-label={`New ${noun} name`}
        enterKeyHint="done"
      />
      <IconButton type="submit" label={`Add ${noun}`} disabled={!name.trim()}>
        <Plus />
      </IconButton>
    </form>
  );
}
