import { orderCode, priceOrder, SIZE_SURCHARGE, unitPrice, type PricedProduct } from './pricing.js';

// Bảng giá do test tự đặt (không phụ thuộc giá mẫu có thể đổi). Kỳ vọng tiền là SỐ TÍNH TAY.
const products = new Map<number, PricedProduct>([
  [1, { name: 'Bạc xỉu', price: 35000 }],
  [2, { name: 'Cà phê đen', price: 29000 }],
]);

describe('unitPrice — đơn giá theo size', () => {
  it('size S và M giữ nguyên giá gốc', () => {
    expect(unitPrice(35000, 'S')).toBe(35000);
    expect(unitPrice(35000, 'M')).toBe(35000);
  });

  it('L5: size L cộng 6.000đ mỗi ly', () => {
    expect(unitPrice(35000, 'L')).toBe(41000);
    expect(SIZE_SURCHARGE.L).toBe(6000);
  });

  it('bảng phụ thu không sửa được lúc chạy', () => {
    expect(Object.isFrozen(SIZE_SURCHARGE)).toBe(true);
  });
});

describe('priceOrder — tính tổng đơn', () => {
  it('ví dụ hóa đơn CP-000123: 2 Bạc xỉu L + 1 Cà phê đen M = 111.000đ', () => {
    const { lines, total } = priceOrder(
      [
        { productId: 1, size: 'L', qty: 2 },
        { productId: 2, size: 'M', qty: 1 },
      ],
      products,
    );
    expect(total).toBe(2 * (35000 + 6000) + 29000);
    expect(lines).toEqual([
      { productId: 1, size: 'L', qty: 2, productName: 'Bạc xỉu', unitPrice: 41000, lineTotal: 82000 },
      { productId: 2, size: 'M', qty: 1, productName: 'Cà phê đen', unitPrice: 29000, lineTotal: 29000 },
    ]);
  });

  it('L1 — sửa giá xong: tổng tính theo giá mới trong bảng giá', () => {
    const newPrices = new Map(products).set(1, { name: 'Bạc xỉu', price: 36000 });
    expect(priceOrder([{ productId: 1, size: 'M', qty: 3 }], newPrices).total).toBe(3 * 36000);
  });

  it('cùng một món hai size là hai dòng riêng', () => {
    const { total } = priceOrder(
      [
        { productId: 1, size: 'M', qty: 1 },
        { productId: 1, size: 'L', qty: 1 },
      ],
      products,
    );
    expect(total).toBe(35000 + 41000);
  });

  it('biên L2: 50 ly size L', () => {
    expect(priceOrder([{ productId: 2, size: 'L', qty: 50 }], products).total).toBe(50 * 35000);
  });

  it('thiếu giá của món thì báo lỗi, không tính bừa', () => {
    expect(() => priceOrder([{ productId: 99, size: 'M', qty: 1 }], products)).toThrow('#99');
  });
});

describe('orderCode — mã hóa đơn', () => {
  it('đệm số 0 đủ 6 chữ số', () => {
    expect(orderCode(123)).toBe('CP-000123');
    expect(orderCode(1234567)).toBe('CP-1234567');
  });
});
