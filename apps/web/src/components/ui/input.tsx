import type { ComponentProps } from "react";

type InputProps = ComponentProps<"input"> & { invalid?: boolean };

export function Input({ className = "", invalid = false, ...props }: InputProps) {
  const ring = invalid ? "ring-rose-400 focus:ring-rose-500" : "ring-slate-300 focus:ring-indigo-600";
  return (
    <input
      className={`block w-full rounded-lg border-0 bg-white px-3 py-2.5 text-sm text-slate-900 shadow-sm ring-1 ring-inset ${ring} placeholder:text-slate-400 focus:ring-2 focus:ring-inset disabled:opacity-60 ${className}`}
      {...props}
    />
  );
}
