// Hàm THUẦN: đọc bảng "15 hạng mục" trong TEST_CHECKLIST.md → danh sách hạng mục + tóm tắt trạng thái.
// Không phụ thuộc Nest / fs để unit test (checklist-parser.spec.ts).

export type ChecklistStatus = 'ok' | 'warn' | 'skip' | 'unknown';

export interface ChecklistItem {
  no: number;
  name: string;
  status: ChecklistStatus;
}

export interface ChecklistSummary {
  categories: number;
  ok: number;
  warn: number;
  skip: number;
  unknown: number;
  /** Dòng "**Tổng: …**" trong file, ví dụ "296 test / bước tự động". */
  total: string | null;
}

const ITEMS_HEADING = /^##\s+15 hạng mục\s*$/;

/** Tách ô của một dòng bảng Markdown (bỏ qua `\|` đã escape). */
function cells(line: string): string[] {
  return line
    .trim()
    .replace(/^\||\|$/g, '')
    .split(/(?<!\\)\|/)
    .map((c) => c.trim());
}

function status(cell: string): ChecklistStatus {
  if (cell.includes('✅')) return 'ok';
  if (cell.includes('⚠')) return 'warn';
  if (cell.includes('➖')) return 'skip';
  return 'unknown';
}

export function parseChecklist(markdown: string): { items: ChecklistItem[]; summary: ChecklistSummary } {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const start = lines.findIndex((l) => ITEMS_HEADING.test(l));
  const items: ChecklistItem[] = [];

  if (start >= 0) {
    for (const line of lines.slice(start + 1)) {
      if (/^#{1,3}\s/.test(line)) break; // hết mục
      if (!/^\|\s*\d+\s*\|/.test(line)) continue; // bỏ dòng tiêu đề / phân cách / chữ thường
      const [no = '', name = '', state = ''] = cells(line);
      items.push({ no: Number(no), name, status: status(state) });
    }
  }

  const count = (s: ChecklistStatus) => items.filter((i) => i.status === s).length;
  const total = /\*\*Tổng:\s*([^*]+?)\*\*/.exec(markdown)?.[1]?.trim() ?? null;
  return {
    items,
    summary: { categories: items.length, ok: count('ok'), warn: count('warn'), skip: count('skip'), unknown: count('unknown'), total },
  };
}
