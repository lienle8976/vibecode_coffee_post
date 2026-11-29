"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Alert, btnOutline, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { clock, SOURCE_COLOR, SOURCE_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";

const REFRESH_MS = 5000;
const LATE_MINUTES = 10;

/** UC10 Nhận đơn ở màn quầy pha — wireframe màn 07. */
export default function BarPage() {
  return <AppShell roles={["BARISTA", "MANAGER", "ADMIN"]}>{() => <Bar />}</AppShell>;
}

function Bar() {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [updatedAt, setUpdatedAt] = useState(() => Date.now());
  const [error, setError] = useState("");
  const [busy, setBusy] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setOrders(await api<Order[]>("/orders?status=pending"));
      setUpdatedAt(Date.now());
      setError("");
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);

  useEffect(() => {
    const first = setTimeout(load, 0);
    const timer = setInterval(load, REFRESH_MS);
    return () => {
      clearTimeout(first);
      clearInterval(timer);
    };
  }, [load]);

  async function done(code: string) {
    setBusy(code);
    try {
      await api(`/orders/${code}/done`, { method: "PATCH" });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    } finally {
      setBusy(null);
    }
  }

  if (!orders) return error ? <div className="p-6"><Alert>{error}</Alert></div> : <Loading />;

  return (
    <div className="p-5">
      <div className="mb-4 flex items-baseline justify-between">
        <h1 className="text-2xl font-bold">Đơn chờ pha ({orders.length})</h1>
        <p className="text-sm text-stone-600">
          Tự làm mới mỗi {REFRESH_MS / 1000} giây · cập nhật lúc {new Date(updatedAt).toLocaleTimeString("vi-VN")}
        </p>
      </div>
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}
      {orders.length === 0 ? (
        <p className="rounded-xl border border-dashed border-stone-300 bg-white p-12 text-center text-lg text-stone-600">Chưa có đơn nào chờ pha.</p>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {orders.map((o) => {
            const wait = Math.max(0, Math.floor((updatedAt - new Date(o.createdAt).getTime()) / 60000));
            const late = wait >= LATE_MINUTES;
            return (
              <article key={o.id} className={`flex flex-col rounded-xl bg-white p-4 shadow-sm ${late ? "border-[3px] border-red-600" : "border border-stone-200"}`}>
                <div className="flex items-center justify-between">
                  <h2 className="text-xl font-bold">{o.code}</h2>
                  <span className={`rounded-full px-3 py-0.5 text-xs font-semibold text-white ${SOURCE_COLOR[o.source]}`}>{SOURCE_LABEL[o.source]}</span>
                </div>
                <p className={`text-sm ${late ? "font-semibold text-red-600" : "text-stone-600"}`}>
                  {clock(o.createdAt)} · chờ {wait} phút
                </p>
                <ul className="my-3 flex-1 space-y-2 border-t border-stone-200 pt-3 text-lg">
                  {o.items.map((i) => (
                    <li key={i.id}>
                      <b>{i.qty} ×</b> {i.productName} — {i.size}
                    </li>
                  ))}
                </ul>
                <button type="button" className={btnOutline} disabled={busy === o.code} onClick={() => done(o.code)}>
                  {busy === o.code ? "Đang cập nhật…" : "Đã pha xong"}
                </button>
              </article>
            );
          })}
        </div>
      )}
      <p className="mt-4 text-xs italic text-stone-600">Viền đỏ: chờ từ {LATE_MINUTES} phút · Nhãn màu: nguồn đơn</p>
    </div>
  );
}
