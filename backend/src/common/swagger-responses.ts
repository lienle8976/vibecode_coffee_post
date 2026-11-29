import { applyDecorators } from '@nestjs/common';
import { ApiCookieAuth, ApiResponse, type SchemaObject } from '@nestjs/swagger';
import { SESSION_COOKIE } from '../config.js';

/** Dạng lỗi chung của API (ApiExceptionFilter). */
export const ERROR_SCHEMA: SchemaObject = {
  type: 'object',
  required: ['error'],
  properties: {
    error: { type: 'string', example: 'Số lượng mỗi món phải là số nguyên từ 1 đến 50' },
    details: {
      type: 'array',
      items: { type: 'object', properties: { field: { type: 'string', example: 'items.0.qty' }, message: { type: 'string' } } },
    },
  },
};

export const ApiError = (status: number, description: string) => ApiResponse({ status, description, schema: ERROR_SCHEMA });

/** Route cần đăng nhập: khóa cookie phiên + 401; có danh sách vai trò thì thêm 403. */
export function ApiSession(roles?: string[]) {
  return applyDecorators(
    ApiCookieAuth(SESSION_COOKIE),
    ApiError(401, 'Chưa đăng nhập hoặc phiên đã hết'),
    ...(roles ? [ApiError(403, `Chỉ ${roles.join(', ')} được gọi`)] : []),
  );
}
