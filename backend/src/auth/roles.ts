import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';

// Trùng với enum Role trong prisma/schema.prisma (khai báo lại để code thuần / test không phụ thuộc Prisma Client)
export const ROLES = ['ADMIN', 'MANAGER', 'CASHIER', 'BARISTA'] as const;
export type Role = (typeof ROLES)[number];

/** Người dùng đã đăng nhập, gắn vào request bởi AuthGuard (lấy từ JWT trong cookie). */
export interface SessionUser {
  id: number;
  username: string;
  fullName: string;
  role: Role;
}

export const IS_PUBLIC = 'isPublic';
export const ROLES_KEY = 'roles';

/** Route không cần đăng nhập (đăng nhập, health). Mặc định MỌI route đều cần đăng nhập. */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Chỉ các vai trò này được gọi route. Không gắn = mọi người đã đăng nhập. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

export const CurrentUser = createParamDecorator(
  (_: unknown, ctx: ExecutionContext): SessionUser => ctx.switchToHttp().getRequest<{ user: SessionUser }>().user,
);

/** Vai trò được tạo đơn (L4 + bảng quyền trong .claude/docs/api/README.md). */
export const SELLER_ROLES: Role[] = ['CASHIER', 'MANAGER', 'ADMIN'];
/** Vai trò xem / xử lý hàng đợi quầy pha. */
export const BAR_ROLES: Role[] = ['BARISTA', 'MANAGER', 'ADMIN'];
