import { Controller, Get, ServiceUnavailableException } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { Public } from './auth/roles.js';
import { ApiError } from './common/swagger-responses.js';
import { PrismaService } from './prisma/prisma.service.js';

@ApiTags('Hệ thống')
@Controller('health')
export class HealthController {
  constructor(private readonly prisma: PrismaService) {}

  /** Docker healthcheck + kiểm tra sau deploy: server sống VÀ kết nối được CSDL. */
  @Public()
  @Get()
  @ApiOperation({ summary: 'Kiểm tra server và kết nối CSDL' })
  @ApiOkResponse({ schema: { example: { status: 'ok', db: 'ok' } } })
  @ApiError(503, 'Không kết nối được cơ sở dữ liệu')
  async check() {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch {
      throw new ServiceUnavailableException('Không kết nối được cơ sở dữ liệu');
    }
    return { status: 'ok', db: 'ok' };
  }
}
