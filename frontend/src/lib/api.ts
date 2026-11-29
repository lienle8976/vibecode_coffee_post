// Gọi backend qua /api/* (Next.js chuyển tiếp, xem next.config.ts). Cookie phiên httpOnly tự đi kèm.

export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
  }
}

type ApiInit = Omit<RequestInit, "body"> & { json?: unknown };

export async function api<T>(path: string, { json, headers, ...init }: ApiInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      credentials: "same-origin",
      cache: "no-store",
      headers: { ...(json !== undefined && { "Content-Type": "application/json" }), ...headers },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch {
    throw new ApiError(0, "Không kết nối được máy chủ, vui lòng thử lại");
  }

  if (res.status === 204) return undefined as T;
  const data: unknown = await res.json().catch(() => null);
  if (!res.ok) {
    const message =
      data && typeof data === "object" && "error" in data && typeof data.error === "string"
        ? data.error
        : "Có lỗi xảy ra, vui lòng thử lại";
    // Hết phiên ở bất kỳ màn nào (trừ chính màn đăng nhập) → về trang đăng nhập.
    // Cố ý tải lại cả trang (không dùng router) để xóa sạch trạng thái của phiên cũ.
    if (res.status === 401 && path !== "/auth/login" && typeof window !== "undefined") {
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      window.location.href = "/login";
    }
    throw new ApiError(res.status, message);
  }
  return data as T;
}

export const errorMessage = (e: unknown) => (e instanceof Error ? e.message : "Có lỗi xảy ra, vui lòng thử lại");
