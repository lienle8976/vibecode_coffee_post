import type { INestApplication } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { SESSION_COOKIE } from './config.js';

export const SWAGGER_PATH = 'api/docs';
export const SWAGGER_JSON_PATH = 'api/docs-json';

/**
 * Swagger UI tại /api/docs, tài liệu OpenAPI (JSON) tại /api/docs-json.
 * Đặt dưới /api để mở được cả qua frontend (Next.js chuyển tiếp /api/*) lẫn gọi thẳng backend.
 * Body / query / param khai báo bằng zod (`@Body({ schema })`) được chuyển sang JSON Schema tự động.
 */
export function setupSwagger(app: INestApplication) {
  const config = new DocumentBuilder()
    .setTitle('CoffeePOS API')
    .setDescription(
      [
        'API bán hàng quán cà phê. Tiền là số nguyên VND; lỗi luôn dạng `{ "error": "...", "details"?: [...] }`.',
        '',
        '**Thử API ngay trên trang này:** gọi `POST /api/auth/login` (vd. `thungan1` / `123456`) — trình duyệt tự lưu cookie phiên',
        `\`${SESSION_COOKIE}\` (httpOnly) và gửi kèm cho các lệnh sau. Đăng nhập tài khoản khác để thử phân quyền.`,
      ].join('\n'),
    )
    .setVersion('0.1.0')
    // Tham số thứ 3 là TÊN cơ chế xác thực: phải trùng tên dùng trong @ApiCookieAuth(SESSION_COOKIE)
    .addCookieAuth(SESSION_COOKIE, { type: 'apiKey', in: 'cookie', name: SESSION_COOKIE, description: 'Đặt bởi POST /api/auth/login' }, SESSION_COOKIE)
    .build();

  const documentFactory = () => {
    const document = SwaggerModule.createDocument(app, config);
    // setup() phục vụ tài liệu ngoài router của Nest nên không tự liệt kê chính nó
    document.paths[`/${SWAGGER_JSON_PATH}`] = {
      get: { tags: ['Hệ thống'], summary: 'Tài liệu OpenAPI này (JSON)', responses: { '200': { description: 'Tài liệu OpenAPI 3' } } },
    };
    return document;
  };

  SwaggerModule.setup(SWAGGER_PATH, app, documentFactory, {
    jsonDocumentUrl: SWAGGER_JSON_PATH,
    customSiteTitle: 'CoffeePOS API',
    swaggerOptions: { withCredentials: true, persistAuthorization: true, docExpansion: 'list', tagsSorter: 'alpha' },
  });
}
