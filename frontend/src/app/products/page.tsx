"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { AppShell } from "@/components/app-shell";
import { Alert, btnOutline, btnPrimary, input, Loading, Modal } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { money } from "@/lib/format";
import type { Product, ProductsResponse } from "@/lib/types";

/** UC11 Quản lý sản phẩm (thêm món, sửa giá) — wireframe màn 08, 09. Chỉ chủ quán; backend kiểm tra lại (403). */
export default function ProductsPage() {
  return <AppShell roles={["ADMIN"]}>{() => <Products />}</AppShell>;
}

function Products() {
  const [data, setData] = useState<ProductsResponse | null>(null);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  const load = useCallback(async () => {
    try {
      setData(await api<ProductsResponse>("/products?includeInactive=true"));
    } catch (e) {
      setError(errorMessage(e));
    }
  }, []);
  useEffect(() => {
    const t = setTimeout(load, 0);
    return () => clearTimeout(t);
  }, [load]);

  async function toggle(p: Product) {
    try {
      await api(`/products/${p.id}`, { method: "PATCH", json: { isActive: !p.isActive } });
      await load();
    } catch (e) {
      setError(errorMessage(e));
    }
  }

  if (!data) return error ? <div className="p-6"><Alert>{error}</Alert></div> : <Loading />;
  const rows = data.products.filter((p) => p.name.toLowerCase().includes(search.trim().toLowerCase()));
  const categories = [...new Set(data.products.map((p) => p.category))];

  return (
    <div className="p-5">
      <div className="mb-4 flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-bold">Sản phẩm</h1>
        <button type="button" className={`${btnPrimary} ml-auto`} onClick={() => setEditing("new")}>
          + Thêm món
        </button>
      </div>
      <div className="mb-4 flex flex-wrap gap-3">
        <input className={`${input} max-w-xs`} placeholder="🔍 Tìm theo tên món" value={search} onChange={(e) => setSearch(e.target.value)} aria-label="Tìm theo tên món" />
        <Alert kind="info">Phụ thu size L: +{money(data.sizeSurcharge.L)} cho mọi món (L5)</Alert>
      </div>
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}
      <div className="overflow-x-auto rounded-xl border border-stone-200 bg-white">
        <table className="w-full text-sm">
          <thead className="bg-stone-100 text-left">
            <tr>
              <th className="p-3">#</th>
              <th className="p-3">Tên món</th>
              <th className="p-3">Danh mục</th>
              <th className="p-3 text-right">Giá size S / M</th>
              <th className="p-3 text-right">Giá size L</th>
              <th className="p-3 text-center">Trạng thái</th>
              <th className="p-3 text-center">Thao tác</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((p) => (
              <tr key={p.id} className="border-t border-stone-100">
                <td className="p-3">{p.id}</td>
                <td className="p-3 font-medium">{p.name}</td>
                <td className="p-3">{p.category}</td>
                <td className="p-3 text-right">{money(p.price)}</td>
                <td className="p-3 text-right">{money(p.price + data.sizeSurcharge.L)}</td>
                <td className={`p-3 text-center font-semibold ${p.isActive ? "text-green-700" : "text-stone-500"}`}>{p.isActive ? "Đang bán" : "Ngừng bán"}</td>
                <td className="space-x-3 p-3 text-center">
                  <button type="button" className="text-blue-600 hover:underline" onClick={() => setEditing(p)}>
                    Sửa
                  </button>
                  <button type="button" className="text-blue-600 hover:underline" onClick={() => toggle(p)}>
                    {p.isActive ? "Ngừng bán" : "Bán lại"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs italic text-stone-600">
        Giá size L do hệ thống tự tính. Đổi giá chỉ áp dụng cho đơn mới; hóa đơn cũ giữ đơn giá đã lưu.
      </p>
      {editing && (
        <ProductForm
          product={editing === "new" ? null : editing}
          categories={categories}
          surchargeL={data.sizeSurcharge.L}
          onClose={() => setEditing(null)}
          onSaved={async () => {
            setEditing(null);
            await load();
          }}
        />
      )}
    </div>
  );
}

function ProductForm({
  product,
  categories,
  surchargeL,
  onClose,
  onSaved,
}: {
  product: Product | null;
  categories: string[];
  surchargeL: number;
  onClose: () => void;
  onSaved: () => Promise<void>;
}) {
  const [name, setName] = useState(product?.name ?? "");
  const [category, setCategory] = useState(product?.category ?? categories[0] ?? "");
  const [price, setPrice] = useState(product ? String(product.price) : "");
  const [isActive, setIsActive] = useState(product?.isActive ?? true);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const priceNumber = Number(price);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const json = { name, category, price: priceNumber, isActive };
      if (product) await api(`/products/${product.id}`, { method: "PATCH", json });
      else await api("/products", { method: "POST", json });
      await onSaved();
    } catch (err) {
      setError(errorMessage(err));
      setSaving(false);
    }
  }

  return (
    <Modal title={product ? `Sửa món #${product.id}` : "Thêm món"} onClose={onClose}>
      <form onSubmit={submit} className="space-y-3">
        <label className="block space-y-1">
          <span className="text-sm">Tên món</span>
          <input className={input} value={name} onChange={(e) => setName(e.target.value)} maxLength={100} required />
        </label>
        <label className="block space-y-1">
          <span className="text-sm">Danh mục</span>
          <input className={input} list="danh-muc" value={category} onChange={(e) => setCategory(e.target.value)} maxLength={50} required />
          <datalist id="danh-muc">
            {categories.map((c) => (
              <option key={c} value={c} />
            ))}
          </datalist>
        </label>
        <label className="block space-y-1">
          <span className="text-sm">Giá bán size S / M (đ)</span>
          <input className={input} type="number" inputMode="numeric" min={0} step={1000} value={price} onChange={(e) => setPrice(e.target.value)} required />
          {price !== "" && Number.isInteger(priceNumber) && priceNumber >= 0 && (
            <span className="text-xs italic text-stone-600">
              Size L tự động = {money(priceNumber + surchargeL)} (+{money(surchargeL)})
            </span>
          )}
        </label>
        <label className="flex items-center gap-2">
          <input type="checkbox" className="h-5 w-5" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span>Đang bán</span>
        </label>
        {product && <Alert kind="warning">Giá mới chỉ áp dụng cho đơn tạo sau khi lưu.</Alert>}
        {error && <Alert>{error}</Alert>}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button type="button" className={btnOutline} onClick={onClose}>
            Hủy
          </button>
          <button type="submit" className={btnPrimary} disabled={saving}>
            {saving ? "Đang lưu…" : "Lưu"}
          </button>
        </div>
      </form>
    </Modal>
  );
}
