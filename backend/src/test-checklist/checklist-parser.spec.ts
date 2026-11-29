// Unit test parser TEST_CHECKLIST.md + service đọc file (file tạm, không CSDL).
import { NotFoundException } from '@nestjs/common';
import { mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { parseChecklist } from './checklist-parser.js';
import { TestChecklistService } from './test-checklist.service.js';

const SAMPLE = [
  '# TEST CHECKLIST',
  '## 15 hạng mục',
  '| # | Hạng mục | Trạng thái | Công cụ |',
  '|---|---|---|---|',
  '| 1 | Static Code Analysis | ✅ | tsc |',
  '| 2 | Unit Testing | ✅ | `a \\| b` |',
  '| 3 | Load | ⚠️ | autocannon |',
  '| 4 | Visual | ➖ | — |',
  '| 5 | Lạ | ? | — |',
  '',
  '**Tổng: 296 test / bước tự động** (chi tiết)',
  '### Bảng khác',
  '| 9 | Không thuộc mục 15 hạng mục | ✅ | x |',
].join('\r\n');

describe('parseChecklist', () => {
  it('đọc đúng các dòng của bảng "15 hạng mục" (bỏ dòng tiêu đề, dừng ở mục sau)', () => {
    const { items } = parseChecklist(SAMPLE);
    expect(items).toEqual([
      { no: 1, name: 'Static Code Analysis', status: 'ok' },
      { no: 2, name: 'Unit Testing', status: 'ok' },
      { no: 3, name: 'Load', status: 'warn' },
      { no: 4, name: 'Visual', status: 'skip' },
      { no: 5, name: 'Lạ', status: 'unknown' },
    ]);
  });

  it('tóm tắt số hạng mục theo trạng thái + dòng Tổng', () => {
    expect(parseChecklist(SAMPLE).summary).toEqual({ categories: 5, ok: 2, warn: 1, skip: 1, unknown: 1, total: '296 test / bước tự động' });
  });

  it('file không có bảng → danh sách rỗng, total null', () => {
    expect(parseChecklist('# Trống')).toEqual({
      items: [],
      summary: { categories: 0, ok: 0, warn: 0, skip: 0, unknown: 0, total: null },
    });
  });

  it('TEST_CHECKLIST.md thật của dự án có đủ 15 hạng mục, số thứ tự 1–15', () => {
    const { items } = parseChecklist(readFileSync(join(import.meta.dirname, '..', '..', '..', 'TEST_CHECKLIST.md'), 'utf8'));
    expect(items.map((i) => i.no)).toEqual(Array.from({ length: 15 }, (_, i) => i + 1));
    expect(items.every((i) => i.status !== 'unknown')).toBe(true);
  });
});

describe('TestChecklistService', () => {
  it('trả markdown, giờ sửa file và kết quả parse', async () => {
    const file = join(mkdtempSync(join(tmpdir(), 'checklist-')), 'TEST_CHECKLIST.md');
    writeFileSync(file, SAMPLE);
    const res = await new TestChecklistService(file).get();
    expect(res.markdown).toBe(SAMPLE);
    expect(res.summary.categories).toBe(5);
    expect(new Date(res.updatedAt).getTime()).toBeGreaterThan(Date.now() - 60_000);
  });

  it('không có file → 404 câu tiếng Việt', async () => {
    await expect(new TestChecklistService(join(tmpdir(), 'khong-co', 'X.md')).get()).rejects.toThrow(
      new NotFoundException('Chưa có TEST_CHECKLIST.md trên máy chủ'),
    );
  });
});
