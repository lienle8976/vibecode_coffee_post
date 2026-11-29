// Unit test ApiExceptionFilter: mọi lỗi → { error, details? } tiếng Việt, không lộ chi tiết nội bộ.
import { BadRequestException, ForbiddenException, Logger, NotFoundException, type ArgumentsHost } from '@nestjs/common';
import { Prisma } from '../generated/prisma/client.js';
import { ApiExceptionFilter } from './api-exception.filter.js';

function run(exception: unknown) {
  const json = vi.fn();
  const status = vi.fn().mockReturnValue({ json });
  const host = { switchToHttp: () => ({ getResponse: () => ({ status }) }) } as unknown as ArgumentsHost;
  new ApiExceptionFilter().catch(exception, host);
  return { status: status.mock.calls[0]?.[0] as number, body: json.mock.calls[0]?.[0] as Record<string, unknown> };
}

const prismaError = (code: string) => new Prisma.PrismaClientKnownRequestError('chi tiết nội bộ', { code, clientVersion: '7' });

afterEach(() => vi.restoreAllMocks());

describe('ApiExceptionFilter', () => {
  it('HttpException có câu thông báo → { error }', () => {
    expect(run(new ForbiddenException('Bạn không có quyền thực hiện thao tác này'))).toEqual({
      status: 403,
      body: { error: 'Bạn không có quyền thực hiện thao tác này' },
    });
  });

  it('lỗi kiểm tra dữ liệu giữ nguyên details', () => {
    const body = { error: 'Đơn phải có ít nhất một món', details: [{ field: 'items', message: 'Đơn phải có ít nhất một món' }] };
    expect(run(new BadRequestException(body))).toEqual({ status: 400, body });
  });

  it('message dạng mảng → lấy câu đầu tiên', () => {
    expect(run(new BadRequestException({ message: ['câu 1', 'câu 2'] })).body).toEqual({ error: 'câu 1' });
  });

  it('404 đường dẫn không có ("Cannot GET …") → câu tiếng Việt', () => {
    expect(run(new NotFoundException('Cannot GET /api/khong-co')).body).toEqual({ error: 'Không tìm thấy đường dẫn' });
  });

  it('Prisma P2002 (trùng unique) → 409', () => {
    expect(run(prismaError('P2002'))).toEqual({ status: 409, body: { error: 'Dữ liệu bị trùng (tên đã tồn tại)' } });
  });

  it('Prisma P2025 (không có bản ghi) → 404', () => {
    expect(run(prismaError('P2025'))).toEqual({ status: 404, body: { error: 'Không tìm thấy dữ liệu' } });
  });

  it('lỗi không lường trước → 500 câu chung, KHÔNG lộ SQL / stack, có ghi log server', () => {
    const log = vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    const res = run(new Error('relation "users" ... password_hash'));
    expect(res).toEqual({ status: 500, body: { error: 'Có lỗi xảy ra, vui lòng thử lại' } });
    expect(JSON.stringify(res.body)).not.toMatch(/users|password|Error/);
    expect(log).toHaveBeenCalledTimes(1);
  });

  it('Prisma lỗi mã khác (P2003) → 500 câu chung', () => {
    vi.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
    expect(run(prismaError('P2003')).status).toBe(500);
  });
});
