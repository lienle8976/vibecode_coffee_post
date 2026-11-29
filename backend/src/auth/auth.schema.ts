import { z } from 'zod';

export const loginSchema = z.object({
  username: z
    .string({ error: 'Vui lòng nhập tên đăng nhập' })
    .trim()
    .min(1, 'Vui lòng nhập tên đăng nhập')
    .max(50, 'Tên đăng nhập tối đa 50 ký tự'),
  password: z.string({ error: 'Vui lòng nhập mật khẩu' }).min(1, 'Vui lòng nhập mật khẩu').max(100, 'Mật khẩu quá dài'),
});
export type LoginInput = z.infer<typeof loginSchema>;
