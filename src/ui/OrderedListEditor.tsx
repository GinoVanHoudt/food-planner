import { GripVertical, X } from "lucide-react";
import { Reorder, useDragControls } from "motion/react";
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { addNamed, moveItem, type NamedItem } from "../lib/list";
import { AddNameForm, MAX_LIST_NAME_LENGTH } from "./AddNameForm";
import { IconButton } from "./Button";
import s from "./OrderedListEditor.module.css";

interface OrderedListEditorProps {
  /** The saved list; changes from the other device show up unless a drag is in progress. */
  items: NamedItem[];
  onSave: (items: NamedItem[]) => void;
  /** What an item is called in labels, e.g. "section". */
  noun: string;
  placeholder: string;
}

/** A list of names to add, rename, delete and drag into order. New names are added at the end. */
export function OrderedListEditor({
  items: saved,
  onSave,
  noun,
  placeholder,
}: OrderedListEditorProps) {
  const [items, setItems] = useState(saved);
  const [syncedWith, setSyncedWith] = useState(saved);
  const [dragging, setDragging] = useState(false);
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  });

  // Follow changes from the other device, except while a drag is in progress.
  if (saved !== syncedWith && !dragging) {
    setSyncedWith(saved);
    setItems(saved);
  }

  const commit = (next: NamedItem[]) => {
    setItems(next);
    onSave(next);
  };

  const move = (index: number, offset: number) => {
    const next = moveItem(items, index, offset);
    if (next !== items) commit(next);
  };

  const add = (name: string) => {
    const next = addNamed(items, name).items;
    if (next !== items) commit(next);
  };

  return (
    <div className={s.editor}>
      <Reorder.Group axis="y" values={items} onReorder={setItems} className={s.list}>
        {items.map((item, index) => (
          <ItemRow
            key={item.id}
            item={item}
            noun={noun}
            onDragStart={() => setDragging(true)}
            onDragEnd={() => {
              setDragging(false);
              // The dragged order wins over any remote change that arrived mid-drag.
              setSyncedWith(saved);
              onSave(itemsRef.current);
            }}
            onMove={(offset) => move(index, offset)}
            onRename={(name) =>
              commit(items.map((other) => (other.id === item.id ? { ...other, name } : other)))
            }
            onDelete={() => commit(items.filter((other) => other.id !== item.id))}
          />
        ))}
      </Reorder.Group>
      <AddNameForm noun={noun} placeholder={placeholder} onAdd={add} />
    </div>
  );
}

interface ItemRowProps {
  item: NamedItem;
  noun: string;
  onDragStart: () => void;
  onDragEnd: () => void;
  onMove: (offset: number) => void;
  onRename: (name: string) => void;
  onDelete: () => void;
}

function ItemRow({ item, noun, onDragStart, onDragEnd, onMove, onRename, onDelete }: ItemRowProps) {
  const dragControls = useDragControls();

  const onHandleKeyDown = (event: KeyboardEvent) => {
    if (event.key === "ArrowUp" || event.key === "ArrowDown") {
      event.preventDefault();
      onMove(event.key === "ArrowUp" ? -1 : 1);
    }
  };

  return (
    <Reorder.Item
      value={item}
      dragListener={false}
      dragControls={dragControls}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      whileDrag={{ scale: 1.03 }}
      className={s.row}
    >
      <button
        type="button"
        className={s.handle}
        aria-label={`Move ${item.name} (use arrow keys)`}
        onPointerDown={(event) => dragControls.start(event)}
        onKeyDown={onHandleKeyDown}
      >
        <GripVertical />
      </button>
      <input
        key={item.name}
        className={s.name}
        defaultValue={item.name}
        maxLength={MAX_LIST_NAME_LENGTH}
        aria-label={`Name of ${noun} ${item.name}`}
        onBlur={(event) => {
          const name = event.target.value.trim();
          if (name && name !== item.name) onRename(name);
          else event.target.value = item.name;
        }}
        onKeyDown={(event) => event.key === "Enter" && event.currentTarget.blur()}
      />
      <IconButton label={`Delete ${item.name}`} onClick={onDelete}>
        <X />
      </IconButton>
    </Reorder.Item>
  );
}
