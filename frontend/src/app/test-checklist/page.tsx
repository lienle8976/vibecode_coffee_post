"use client";

import { useCallback, useEffect, useState, type ReactNode } from "react";
import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { AppShell } from "@/components/app-shell";
import { Alert, btnOutline, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { dateTime, slug } from "@/lib/format";
import type { ChecklistStatus, TestChecklist } from "@/lib/types";

/** UC12 Xem checklist kiểm thử tự động (TEST_CHECKLIST.md) — chỉ chủ quán; backend kiểm lại (403). */
export default function TestChecklistPage() {
  return <AppShell roles={["ADMIN"]}>{() => <Checklist />}</AppShell>;
}

const STATUS: Record<ChecklistStatus, { label: string; icon: string; badge: string }> = {
  ok: { label: "Đạt", icon: "✅", badge: "border-green-200 bg-green-50 text-green-800" },
  warn: { label: "Còn hạn chế", icon: "⚠️", badge: "border-amber-200 bg-amber-50 text-amber-900" },
  skip: { label: "Không làm", icon: "➖", badge: "border-stone-300 bg-stone-50 text-stone-700" },
  unknown: { label: "Chưa rõ", icon: "?", badge: "border-stone-300 bg-white text-stone-700" },
};

const textOf = (node: ReactNode): string =>
  typeof node === "string" || typeof node === "number"
    ? String(node)
    : Array.isArray(node)
      ? node.map(textOf).join("")
      : node && typeof node === "object" && "props" in node
        ? textOf((node.props as { children?: ReactNode }).children)
        : "";

/** Kiểu cho từng thẻ Markdown (không dùng plugin typography; không cho HTML thô). */
const MD: Components = {
  h1: () => null, // tiêu đề trang đã có ở trên
  h2: ({ children }) => (
    <h2 id={slug(textOf(children))} className="mt-8 scroll-mt-4 border-b border-stone-200 pb-1 text-xl font-bold">
      {children}
    </h2>
  ),
  h3: ({ children }) => <h3 className="mt-5 text-lg font-semibold">{children}</h3>,
  p: ({ children }) => <p className="my-2 leading-relaxed">{children}</p>,
  ul: ({ children }) => <ul className="my-2 list-disc space-y-1 pl-6">{children}</ul>,
  ol: ({ children }) => <ol className="my-2 list-decimal space-y-1 pl-6">{children}</ol>,
  code: ({ children }) => <code className="rounded bg-stone-100 px-1 py-0.5 font-mono text-[0.85em] text-stone-800">{children}</code>,
  // Khung cuộn ngang phải nhận focus để người dùng bàn phím cuộn được (axe: scrollable-region-focusable)
  table: ({ children }) => (
    <div
      tabIndex={0}
      role="region"
      aria-label="Bảng (cuộn ngang nếu thiếu chỗ)"
      className="my-3 overflow-x-auto rounded-lg border border-stone-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-coffee-600"
    >
      <table className="w-full min-w-[640px] text-sm">{children}</table>
    </div>
  ),
  thead: ({ children }) => <thead className="bg-stone-100 text-left">{children}</thead>,
  th: ({ children }) => <th className="px-3 py-2 align-top font-semibold">{children}</th>,
  td: ({ children }) => <td className="border-t border-stone-100 px-3 py-2 align-top">{children}</td>,
  // Link tới file trong repo không mở được trên web → hiện như chữ; link http mở tab mới
  a: ({ href, children }) =>
    href?.startsWith("http") ? (
      <a href={href} target="_blank" rel="noopener noreferrer" className="text-blue-700 underline">
        {children}
      </a>
    ) : (
      <span>{children}</span>
    ),
};

function Checklist() {
  const [data, setData] = useState<TestChecklist | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await api<TestChecklist>("/test-checklist"));
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  if (!data) return error ? <div className="p-6"><Alert>{error}</Alert></div> : <Loading />;

  const { summary, items } = data;
  const sections = [...data.markdown.matchAll(/^## (.+)$/gm)].map((m) => m[1] ?? "");
  const cards: { label: string; value: number | string; tone: string }[] = [
    { label: "Hạng mục", value: summary.categories, tone: "text-stone-900" },
    { label: "✅ Đạt", value: summary.ok, tone: "text-green-800" },
    { label: "⚠️ Còn hạn chế", value: summary.warn, tone: "text-amber-900" },
    { label: "➖ Không làm", value: summary.skip, tone: "text-stone-700" },
  ];

  return (
    <div className="mx-auto max-w-6xl p-5">
      <div className="mb-4 flex flex-wrap items-baseline gap-3">
        <h1 className="text-2xl font-bold">Kiểm thử tự động</h1>
        <p className="text-sm text-stone-600">TEST_CHECKLIST.md · cập nhật {dateTime(data.updatedAt)}</p>
        <button type="button" className={`${btnOutline} ml-auto`} onClick={load} disabled={loading}>
          {loading ? "Đang tải…" : "⟳ Tải lại"}
        </button>
      </div>
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <section aria-label="Tóm tắt" className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="rounded-xl border border-stone-200 bg-white p-4 shadow-sm">
            <p className="text-sm text-stone-600">{c.label}</p>
            <p className={`text-3xl font-bold ${c.tone}`}>{c.value}</p>
          </div>
        ))}
      </section>
      {summary.total && <Alert kind="info">Tổng: {summary.total}</Alert>}

      <section aria-labelledby="hang-muc" className="mt-6">
        <h2 id="hang-muc" className="mb-3 text-xl font-bold">Tình trạng từng hạng mục</h2>
        <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((i) => {
            const s = STATUS[i.status];
            return (
              <li key={i.no} className="flex items-center gap-3 rounded-lg border border-stone-200 bg-white p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-coffee-600 text-sm font-bold text-white">{i.no}</span>
                <span className="flex-1 font-medium">{i.name}</span>
                <span className={`rounded-full border px-2 py-0.5 text-xs font-semibold ${s.badge}`}>
                  {s.icon} {s.label}
                </span>
              </li>
            );
          })}
        </ol>
      </section>

      <div className="mt-6 grid gap-6 lg:grid-cols-[220px_1fr]">
        <nav aria-label="Mục lục" className="self-start rounded-xl border border-stone-200 bg-white p-4 text-sm lg:sticky lg:top-4">
          <p className="mb-2 font-semibold">Mục lục</p>
          <ul className="space-y-1">
            {sections.map((s) => (
              <li key={s}>
                <a href={`#${slug(s)}`} className="text-blue-700 hover:underline">
                  {s}
                </a>
              </li>
            ))}
          </ul>
        </nav>
        <article className="min-w-0 rounded-xl border border-stone-200 bg-white p-5 shadow-sm">
          <Markdown remarkPlugins={[remarkGfm]} components={MD}>
            {data.markdown}
          </Markdown>
        </article>
      </div>
    </div>
  );
}
