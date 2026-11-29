// Lớp Tailwind và component nhỏ dùng chung để các màn hình đồng nhất.
import type { ReactNode } from "react";

export const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 font-medium transition disabled:cursor-not-allowed disabled:opacity-50";
export const btnPrimary = `${btn} bg-blue-600 text-white hover:bg-blue-700`;
export const btnSuccess = `${btn} bg-green-700 text-white hover:bg-green-800`;
export const btnOutline = `${btn} border border-stone-300 bg-white text-stone-700 hover:bg-stone-50`;
export const btnCoffee = `${btn} bg-coffee-600 text-white hover:bg-coffee-700`;
export const input =
  "min-h-11 w-full rounded-lg border border-stone-300 bg-white px-3 outline-none focus:border-coffee-600 focus:ring-2 focus:ring-coffee-100";

export function Alert({ kind = "error", children }: { kind?: "error" | "warning" | "info"; children: ReactNode }) {
  const style = {
    error: "border-red-200 bg-red-50 text-red-800",
    warning: "border-amber-200 bg-amber-50 text-amber-900",
    info: "border-cyan-200 bg-cyan-50 text-cyan-900",
  }[kind];
  return (
    <div role={kind === "error" ? "alert" : "status"} className={`rounded-lg border px-3 py-2 text-sm ${style}`}>
      {children}
    </div>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-label={title}
        className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-start justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button type="button" aria-label="Đóng" onClick={onClose} className="text-2xl leading-none text-stone-500 hover:text-stone-700">
            ×
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function Loading({ text = "Đang tải…" }: { text?: string }) {
  return <p className="p-8 text-center text-stone-600">{text}</p>;
}
