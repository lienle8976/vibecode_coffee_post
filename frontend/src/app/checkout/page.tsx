"use client";

import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/app-shell";
import { Alert, btnOutline, btnPrimary, btnSuccess, input, Loading, Modal } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { money, SOURCE_LABEL } from "@/lib/format";
import type { Order, OrderSource, Product, ProductsResponse, Size } from "@/lib/types";

const SIZES: Size[] = ["S", "M", "L"];
const MAX_QTY = 50; // L2 — server kiểm tra lại
const SOURCES: OrderSource[] = ["COUNTER", "GRABFOOD", "SHOPEEFOOD"];

interface CartLine {
  product: Product;
  size: Size;
  qty: number;
}

/** UC02 Thanh toán (tạo đơn), UC03, UC07, UC09 — wireframe màn 02, 03, 04, 06. */
export default function CheckoutPage() {
  return <AppShell roles={["CASHIER", "MANAGER", "ADMIN"]}>{() => <Checkout />}</AppShell>;
}

function Checkout() {
  const router = useRouter();
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [loadError, setLoadError] = useState("");
  const [category, setCategory] = useState("Tất cả");
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartLine[]>([]);
  const [picking, setPicking] = useState<Product | null>(null);
  const [source, setSource] = useState<OrderSource>("COUNTER");
  const [externalCode, setExternalCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    api<ProductsResponse>("/products").then(setData, (e) => setLoadError(errorMessage(e)));
  }, []);

  const surcharge = data?.sizeSurcharge ?? { S: 0, M: 0, L: 0 };
  const categories = useMemo(() => ["Tất cả", ...new Set(data?.products.map((p) => p.category))], [data]);
  const visible = (data?.products ?? []).filter(
    (p) => (category === "Tất cả" || p.category === category) && p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const unit = (l: CartLine) => l.product.price + surcharge[l.size];
  const subtotal = cart.reduce((s, l) => s + unit(l) * l.qty, 0);
  const qtyValid = (q: number) => Number.isInteger(q) && q >= 1 && q <= MAX_QTY;

  function addToCart(product: Product, size: Size, qty: number) {
    setCart((c) => {
      const i = c.findIndex((l) => l.product.id === product.id && l.size === size);
      if (i < 0) return [...c, { product, size, qty }];
      return c.map((l, j) => (j === i ? { ...l, qty: Math.min(MAX_QTY, l.qty + qty) } : l));
    });
    setPicking(null);
    setError("");
  }
  const setQty = (i: number, qty: number) => setCart((c) => c.map((l, j) => (j === i ? { ...l, qty } : l)));
  const remove = (i: number) => setCart((c) => c.filter((_, j) => j !== i));

  async function pay() {
    setSubmitting(true); // khóa nút: bấm liên tiếp không tạo 2 đơn
    setError("");
    try {
      const order = await api<Order>("/orders", {
        method: "POST",
        // Chỉ gửi productId, size, qty — KHÔNG gửi giá / tổng tiền (L1)
        json: {
          items: cart.map((l) => ({ productId: l.product.id, size: l.size, qty: l.qty })),
          source,
          ...(source !== "COUNTER" && externalCode.trim() && { externalCode: externalCode.trim() }),
        },
      });
      router.push(`/receipt/${order.code}`);
    } catch (e) {
      setError(errorMessage(e));
      setSubmitting(false);
    }
  }

  if (loadError) return <div className="p-6"><Alert>{loadError}</Alert></div>;
  if (!data) return <Loading />;

  return (
    <div className="grid gap-5 p-5 lg:grid-cols-[1fr_400px]">
      {/* Lưới món */}
      <section>
        <div className="mb-4 flex flex-wrap items-center gap-2">
          {categories.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCategory(c)}
              className={`min-h-10 rounded-full px-4 text-sm ${c === category ? "bg-coffee-600 font-semibold text-white" : "border border-stone-300 bg-white"}`}
            >
              {c}
            </button>
          ))}
          <input className={`${input} ml-auto max-w-56`} placeholder="🔍 Tìm món…" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm món" />
        </div>
        {visible.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-300 p-8 text-center text-stone-600">Không có món phù hợp.</p>
        ) : (
          <div className="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {visible.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setPicking(p)}
                className="flex min-h-28 flex-col rounded-xl border border-stone-200 bg-white p-3 text-left shadow-sm transition hover:border-coffee-600"
              >
                <span className="font-semibold">{p.name}</span>
                <span className="text-xs text-stone-600">{p.category}</span>
                <span className="mt-auto text-lg font-bold text-coffee-600">{money(p.price)}</span>
              </button>
            ))}
          </div>
        )}
        <p className="mt-3 text-xs italic text-stone-600">Giá trên thẻ là giá size S / M; size L +{money(surcharge.L)}.</p>
      </section>

      {/* Đơn hiện tại */}
      <aside className="flex flex-col gap-3 self-start rounded-xl border border-stone-200 bg-stone-50 p-4 lg:sticky lg:top-4">
        <h2 className="text-lg font-bold">Đơn hiện tại</h2>
        <div>
          <p className="mb-1 text-xs text-stone-600">Nguồn đơn</p>
          <div className="grid grid-cols-3 gap-2">
            {SOURCES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => setSource(s)}
                className={`min-h-10 rounded-full text-sm ${s === source ? `font-semibold text-white ${s === "COUNTER" ? "bg-coffee-600" : s === "GRABFOOD" ? "bg-grab" : "bg-shopee"}` : "border border-stone-300 bg-white"}`}
              >
                {SOURCE_LABEL[s]}
              </button>
            ))}
          </div>
        </div>
        {source !== "COUNTER" && (
          <label className="block space-y-1">
            <span className="text-xs text-stone-600">Mã đơn trên app (tùy chọn)</span>
            <input className={input} value={externalCode} maxLength={50} onChange={(e) => setExternalCode(e.target.value)} />
          </label>
        )}

        {cart.length === 0 ? (
          <p className="rounded-lg border border-dashed border-stone-300 bg-white p-6 text-center text-sm text-stone-600">
            Chưa có món nào.
            <br />
            Chạm vào món bên trái để thêm.
          </p>
        ) : (
          <ul className="space-y-2">
            {cart.map((l, i) => (
              <li key={`${l.product.id}-${l.size}`} className="rounded-lg border border-stone-200 bg-white p-3">
                <div className="flex justify-between gap-2">
                  <span className="font-semibold">
                    {l.product.name} · {l.size}
                  </span>
                  <span className="font-semibold">{qtyValid(l.qty) ? money(unit(l) * l.qty) : "—"}</span>
                </div>
                <p className="text-xs text-stone-600">
                  Size {l.size}
                  {surcharge[l.size] > 0 && ` (+${money(surcharge[l.size])})`} · {money(unit(l))}/ly
                </p>
                <div className="mt-2 flex items-center gap-1">
                  <button type="button" aria-label="Bớt 1 ly" className="h-8 w-8 rounded border border-stone-300 bg-stone-100" disabled={l.qty <= 1} onClick={() => setQty(i, l.qty - 1)}>
                    −
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={MAX_QTY}
                    step={1}
                    aria-label={`Số lượng ${l.product.name}`}
                    value={Number.isNaN(l.qty) ? "" : l.qty}
                    onChange={(e) => setQty(i, e.target.valueAsNumber)}
                    className={`h-8 w-14 rounded border text-center ${qtyValid(l.qty) ? "border-stone-300" : "border-2 border-red-600 text-red-700"}`}
                  />
                  <button type="button" aria-label="Thêm 1 ly" className="h-8 w-8 rounded border border-stone-300 bg-stone-100" disabled={l.qty >= MAX_QTY} onClick={() => setQty(i, l.qty + 1)}>
                    +
                  </button>
                  <span className="text-xs text-stone-600">ly (1–{MAX_QTY})</span>
                  <button type="button" className="ml-auto text-sm text-red-600" onClick={() => remove(i)}>
                    Xóa
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}

        {error && (
          <Alert>
            <b>Không tạo được đơn:</b> {error}
          </Alert>
        )}

        <div className="border-t border-stone-200 pt-3">
          <div className="flex items-baseline justify-between">
            <span>Tạm tính</span>
            <span className="text-xl font-bold">{money(subtotal)}</span>
          </div>
          <p className="text-xs italic text-stone-600">Chỉ để tham khảo — tổng chính thức do máy chủ tính</p>
        </div>
        <button type="button" className={`${btnSuccess} min-h-14 text-lg`} disabled={cart.length === 0 || submitting} onClick={pay}>
          {submitting ? "⟳ Đang thanh toán…" : "THANH TOÁN"}
        </button>
        {cart.length > 0 && (
          <button type="button" className={btnOutline} disabled={submitting} onClick={() => setCart([])}>
            Hủy đơn
          </button>
        )}
      </aside>

      {picking && <SizeDialog product={picking} surcharge={surcharge} onClose={() => setPicking(null)} onAdd={addToCart} />}
    </div>
  );
}

/** Hộp thoại chọn size + số lượng — wireframe màn 03. */
function SizeDialog({
  product,
  surcharge,
  onClose,
  onAdd,
}: {
  product: Product;
  surcharge: Record<Size, number>;
  onClose: () => void;
  onAdd: (p: Product, size: Size, qty: number) => void;
}) {
  const [size, setSize] = useState<Size>("M");
  const [qty, setQty] = useState(1);
  const price = product.price + surcharge[size];

  return (
    <Modal title={product.name} onClose={onClose}>
      <p className="-mt-3 mb-4 text-sm text-stone-600">Giá size S / M: {money(product.price)}</p>
      <p className="mb-2 font-semibold">Chọn size</p>
      <div className="mb-4 grid grid-cols-3 gap-2">
        {SIZES.map((s) => (
          <button
            key={s}
            type="button"
            onClick={() => setSize(s)}
            className={`min-h-16 rounded-lg ${s === size ? "bg-coffee-600 font-semibold text-white" : "border border-stone-300 bg-white"}`}
          >
            {s}
            <br />
            <span className="text-sm">+{money(surcharge[s])}</span>
          </button>
        ))}
      </div>
      <p className="mb-2 font-semibold">
        Số lượng <span className="font-normal text-stone-600">(1–{MAX_QTY} ly)</span>
      </p>
      <div className="mb-4 flex items-center gap-2">
        <button type="button" aria-label="Bớt 1 ly" className={`${btnOutline} w-12 text-xl`} disabled={qty <= 1} onClick={() => setQty(qty - 1)}>
          −
        </button>
        <span className="w-16 text-center text-2xl font-bold">{qty}</span>
        <button type="button" aria-label="Thêm 1 ly" className={`${btnOutline} w-12 text-xl`} disabled={qty >= MAX_QTY} onClick={() => setQty(qty + 1)}>
          +
        </button>
      </div>
      <div className="mb-5 flex items-baseline justify-between border-t border-stone-200 pt-3">
        <span>Thành tiền tạm tính</span>
        <span className="text-xl font-bold">{money(price * qty)}</span>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <button type="button" className={btnOutline} onClick={onClose}>
          Hủy
        </button>
        <button type="button" className={btnPrimary} onClick={() => onAdd(product, size, qty)}>
          Thêm vào đơn
        </button>
      </div>
    </Modal>
  );
}
