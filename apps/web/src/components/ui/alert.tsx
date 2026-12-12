import type { ReactNode } from "react";

type AlertProps = {
  tone?: "error" | "info" | "success";
  children: ReactNode;
};

const toneClasses = {
  error: "bg-rose-50 text-rose-800 ring-rose-200",
  info: "bg-indigo-50 text-indigo-800 ring-indigo-200",
  success: "bg-emerald-50 text-emerald-800 ring-emerald-200"
} as const;

export function Alert({ tone = "error", children }: AlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : undefined}
      className={`rounded-lg px-4 py-3 text-sm ring-1 ring-inset ${toneClasses[tone]}`}
    >
      {children}
    </div>
  );
}
