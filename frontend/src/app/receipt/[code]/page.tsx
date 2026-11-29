"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Alert, btnOutline, btnPrimary, Loading } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { dateTime, money, SOURCE_LABEL } from "@/lib/format";
import type { Order } from "@/lib/types";

/** UC08 In hóa đơn mã CP-… — wireframe màn 05. Mọi con số lấy từ máy chủ, không tính lại ở đây. */
export default function ReceiptPage() {
  // Route động: mã hóa đơn chỉ biết lúc chạy → bọc Suspense (bắt buộc khi bật cacheComponents)
  return (
    <Suspense fallback={<Loading />}>
      <AppShell roles={["CASHIER", "MANAGER", "ADMIN", "BARISTA"]}>{() => <Receipt />}</AppShell>
    </Suspense>
  );
}

function Receipt() {
  const { code } = useParams<{ code: string }>();
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    api<Order>(`/orders/${encodeURIComponent(code)}`).then(setOrder, (e) => setError(errorMessage(e)));
  }, [code]);

  if (error) return <div className="p-6"><Alert>{error}</Alert></div>;
  if (!order) return <Loading />;

  return (
    <div className="flex flex-wrap justify-center gap-6 p-6">
      <article className="w-[340px] bg-white p-5 font-mono text-sm shadow print:w-full print:shadow-none">
        <h1 className="text-center text-lg font-bold">COFFEEPOS</h1>
        <p className="text-center text-xs text-stone-600">Địa chỉ quán · Số điện thoại</p>
        <hr className="my-3 border-dashed border-stone-400" />
        <h2 className="text-center font-bold">HÓA ĐƠN BÁN HÀNG</h2>
        <p className="text-center font-bold">Mã: {order.code}</p>
        <div className="mt-3 space-y-0.5 text-xs">
          <p>Thời gian: {dateTime(order.createdAt)}</p>
          <p>Thu ngân: {order.createdBy.fullName}</p>
          <p>
            Nguồn: {SOURCE_LABEL[order.source]}
            {order.externalCode && ` (${order.externalCode})`}
          </p>
        </div>
        <hr className="my-3 border-dashed border-stone-400" />
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left">
              <th className="font-bold">Món</th>
              <th className="text-center font-bold">SL</th>
              <th className="text-right font-bold">Đ.giá</th>
              <th className="text-right font-bold">T.tiền</th>
            </tr>
          </thead>
          <tbody>
            {order.items.map((i) => (
              <tr key={i.id}>
                <td className="py-0.5">
                  {i.productName} ({i.size})
                </td>
                <td className="text-center">{i.qty}</td>
                <td className="text-right">{i.unitPrice.toLocaleString("vi-VN")}</td>
                <td className="text-right">{i.lineTotal.toLocaleString("vi-VN")}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <hr className="my-3 border-dashed border-stone-400" />
        <div className="flex items-baseline justify-between">
          <span className="font-bold">TỔNG CỘNG</span>
          <span className="text-lg font-bold">{money(order.total)}</span>
        </div>
        <hr className="my-3 border-dashed border-stone-400" />
        <p className="text-center italic">Cảm ơn quý khách!</p>
      </article>
      <div className="no-print flex w-48 flex-col gap-3">
        <button type="button" className={btnPrimary} onClick={() => window.print()}>
          🖨 In hóa đơn
        </button>
        <Link href="/checkout" className={btnOutline}>
          Đơn mới
        </Link>
      </div>
    </div>
  );
}
