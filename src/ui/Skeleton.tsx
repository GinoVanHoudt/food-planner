import type { ReactNode } from "react";
import { cx } from "../lib/cx";
import s from "./Skeleton.module.css";

interface SkeletonProps {
  /** What is loading, for screen readers. */
  label: string;
  className?: string;
  children: ReactNode;
}

/**
 * Wraps the grey placeholders shown while data loads. They fade in after a moment, so a fast load
 * from the offline cache shows no placeholder at all.
 */
export function Skeleton({ label, className, children }: SkeletonProps) {
  return (
    <div role="status" aria-label={label} className={cx(s.skeleton, className)}>
      {children}
    </div>
  );
}

/** A grey bar standing in for a line of text; size it with `className`. */
export function SkeletonBar({ className }: { className?: string }) {
  return <span className={cx(s.bar, className)} />;
}

/** Placeholder rows: plain rows with dividers, or `boxed` like the rows of `OrderedListEditor`. */
export function SkeletonRows({ count, boxed = false }: { count: number; boxed?: boolean }) {
  return (
    <div className={cx(s.rows, boxed && s.boxed)}>
      {Array.from({ length: count }, (_, index) => (
        <div key={index} className={s.row}>
          <span className={s.dot} />
          <SkeletonBar />
        </div>
      ))}
    </div>
  );
}
