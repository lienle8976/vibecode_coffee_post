// Tính tiền: HÀM THUẦN (không CSDL, không request) để unit test được.
// Trả lời câu hỏi của chủ quán "sửa giá xong làm sao biết không tính sai?": xem pricing.spec.ts.

export const SIZES = ['S', 'M', 'L'] as const;
export type Size = (typeof SIZES)[number];

/** Phụ thu theo size, VND mỗi ly (L5: size L cộng 6.000đ). Đổi luật thì sửa DUY NHẤT ở đây. */
export const SIZE_SURCHARGE: Readonly<Record<Size, number>> = Object.freeze({ S: 0, M: 0, L: 6000 });

/** L2: mỗi món 1–50 ly mỗi đơn. */
export const MIN_QTY = 1;
export const MAX_QTY = 50;

export interface CartLine {
  productId: number;
  size: Size;
  qty: number;
}

export interface PricedProduct {
  name: string;
  /** Giá size S / M trong bảng products (L1: nguồn giá duy nhất) */
  price: number;
}

export interface PricedLine extends CartLine {
  productName: string;
  unitPrice: number;
  lineTotal: number;
}

/** Đơn giá 1 ly = giá gốc + phụ thu size. */
export function unitPrice(basePrice: number, size: Size): number {
  return basePrice + SIZE_SURCHARGE[size];
}

/**
 * Tính từng dòng và tổng đơn từ bảng giá đọc trong CSDL.
 * Mọi `price` / `total` trình duyệt gửi lên đều đã bị bỏ trước khi tới đây (schema zod).
 */
export function priceOrder(lines: CartLine[], products: ReadonlyMap<number, PricedProduct>): { lines: PricedLine[]; total: number } {
  const priced = lines.map((line) => {
    const product = products.get(line.productId);
    if (!product) throw new Error(`Thiếu giá của món #${line.productId}`); // service đã kiểm tra trước, đây là chốt chặn
    const price = unitPrice(product.price, line.size);
    return { ...line, productName: product.name, unitPrice: price, lineTotal: price * line.qty };
  });
  return { lines: priced, total: priced.reduce((sum, l) => sum + l.lineTotal, 0) };
}

/** Mã hóa đơn từ id: 123 → "CP-000123". */
export function orderCode(id: number): string {
  return `CP-${String(id).padStart(6, '0')}`;
}
