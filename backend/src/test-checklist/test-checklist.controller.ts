import { Controller, Get } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Roles } from '../auth/roles.js';
import { ApiError, ApiSession } from '../common/swagger-responses.js';
import { TestChecklistService } from './test-checklist.service.js';

const EXAMPLE = {
  updatedAt: '2026-11-29T06:30:00.000Z',
  items: [
    { no: 1, name: 'Static Code Analysis', status: 'ok' },
    { no: 15, name: 'CI/CD Automated Testing', status: 'warn' },
  ],
  summary: { categories: 15, ok: 14, warn: 1, skip: 0, unknown: 0, total: '296 test / bước tự động' },
  markdown: '# TEST CHECKLIST — CoffeePOS\n…',
};

@ApiTags('Kiểm thử')
@Controller('test-checklist')
export class TestChecklistController {
  constructor(private readonly checklist: TestChecklistService) {}

  @Get()
  @Roles('ADMIN')
  @ApiOperation({
    summary: 'UC12 Xem checklist kiểm thử tự động',
    description: 'Nội dung TEST_CHECKLIST.md (Markdown) + 15 hạng mục và tóm tắt trạng thái. Chỉ chủ quán: có danh sách rủi ro bảo mật.',
  })
  @ApiOkResponse({ schema: { example: EXAMPLE } })
  @ApiError(404, 'Máy chủ chưa có file TEST_CHECKLIST.md')
  @ApiSession(['ADMIN'])
  get() {
    return this.checklist.get();
  }
}
