"use client";

import { useTransition } from "react";

export function StatusSelect({
  current,
  options,
  onChange,
}: {
  current: string;
  options: string[];
  onChange: (value: string) => Promise<void>;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <select
      defaultValue={current}
      disabled={isPending}
      onChange={(e) => startTransition(() => onChange(e.target.value))}
      className="rounded-md border border-neutral-300 bg-transparent px-2 py-1 text-xs capitalize outline-none disabled:opacity-50 dark:border-neutral-700"
    >
      {options.map((o) => (
        <option key={o} value={o} className="capitalize">
          {o.replace(/_/g, " ")}
        </option>
      ))}
    </select>
  );
}
