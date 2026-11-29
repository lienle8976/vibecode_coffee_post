import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { readFile, stat } from 'node:fs/promises';
import { parseChecklist } from './checklist-parser.js';

/** Token DI cho đường dẫn file (để test truyền file tạm). Giá trị thật: config.testChecklistPath. */
export const TEST_CHECKLIST_PATH = Symbol('TEST_CHECKLIST_PATH');

@Injectable()
export class TestChecklistService {
  constructor(@Inject(TEST_CHECKLIST_PATH) private readonly path: string) {}

  /** UC12: đọc TEST_CHECKLIST.md mỗi lần gọi (file mount read-only, sửa xong thấy ngay không cần build lại). */
  async get() {
    let markdown: string;
    let updatedAt: Date;
    try {
      [markdown, { mtime: updatedAt }] = await Promise.all([readFile(this.path, 'utf8'), stat(this.path)]);
    } catch {
      throw new NotFoundException('Chưa có TEST_CHECKLIST.md trên máy chủ');
    }
    return { updatedAt: updatedAt.toISOString(), ...parseChecklist(markdown), markdown };
  }
}
