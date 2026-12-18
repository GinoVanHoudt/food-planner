import { motion } from "motion/react";
import type { ReactNode } from "react";
import s from "./ListGroup.module.css";
import { SkeletonBar, SkeletonRows } from "./Skeleton";

interface ListGroupProps {
  title: string;
  count: number;
  /** The `<li>` rows. */
  children: ReactNode;
}

/** A titled card of list rows, like a store section. */
export function ListGroup({ title, count, children }: ListGroupProps) {
  return (
    <motion.section
      layout
      className={s.group}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
    >
      <h2 className={s.title}>
        {title}
        <span className={s.count}>{count}</span>
      </h2>
      <ul>{children}</ul>
    </motion.section>
  );
}

/** A placeholder in the shape of a ListGroup, for inside a `Skeleton`. */
export function ListGroupSkeleton({ rows }: { rows: number }) {
  return (
    <div className={s.group}>
      <div className={s.title}>
        <SkeletonBar className={s.titleBar} />
      </div>
      <SkeletonRows count={rows} />
    </div>
  );
}
