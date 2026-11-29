import { ArgumentsHost, Catch, ExceptionFilter, HttpException, HttpStatus, Logger } from '@nestjs/common';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

/**
 * Mọi lỗi trả về cùng một dạng JSON: `{ "error": "câu tiếng Việt", "details"?: [...] }`.
 * Không lộ stack trace / câu SQL; lỗi không lường trước ghi log ở server.
 */
@Catch()
export class ApiExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(ApiExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost) {
    const res = host.switchToHttp().getResponse<Response>();
    const { status, body } = this.toResponse(exception);
    res.status(status).json(body);
  }

  private toResponse(exception: unknown): { status: number; body: Record<string, unknown> } {
    if (exception instanceof HttpException) {
      const status = exception.getStatus();
      const r = exception.getResponse();
      if (typeof r === 'object' && r !== null && 'error' in r && typeof r.error === 'string' && 'details' in r) {
        return { status, body: r as Record<string, unknown> }; // lỗi kiểm tra dữ liệu (validation.ts)
      }
      const message = typeof r === 'string' ? r : (r as { message?: unknown }).message;
      const first: unknown = Array.isArray(message) ? message[0] : message;
      const text = typeof first === 'string' ? first : exception.message;
      return { status, body: { error: status === HttpStatus.NOT_FOUND && text.startsWith('Cannot ') ? 'Không tìm thấy đường dẫn' : text } };
    }
    if (exception instanceof Prisma.PrismaClientKnownRequestError) {
      if (exception.code === 'P2002') return { status: 409, body: { error: 'Dữ liệu bị trùng (tên đã tồn tại)' } };
      if (exception.code === 'P2025') return { status: 404, body: { error: 'Không tìm thấy dữ liệu' } };
    }
    this.logger.error(exception instanceof Error ? exception.stack : String(exception));
    return { status: 500, body: { error: 'Có lỗi xảy ra, vui lòng thử lại' } };
  }
}
