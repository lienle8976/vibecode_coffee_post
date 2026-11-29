import { BadRequestException, StandardSchemaValidationPipe } from '@nestjs/common';
import type { StandardSchemaV1 } from '@standard-schema/spec';

export interface ValidationDetail {
  field: string;
  message: string;
}

/** Đổi lỗi của zod thành `{ error, details }`: `error` là câu đầu tiên để hiện cho người dùng. */
export function toValidationDetails(issues: readonly StandardSchemaV1.Issue[]): ValidationDetail[] {
  return issues.map((issue) => ({
    field: (issue.path ?? []).map((p) => (typeof p === 'object' ? String(p.key) : String(p))).join('.'),
    message: issue.message,
  }));
}

export function createValidationPipe() {
  return new StandardSchemaValidationPipe({
    exceptionFactory: (issues) => {
      const details = toValidationDetails(issues);
      return new BadRequestException({ error: details[0]?.message ?? 'Dữ liệu không hợp lệ', details });
    },
  });
}
