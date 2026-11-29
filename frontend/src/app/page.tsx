"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { api } from "@/lib/api";
import { homeFor } from "@/lib/format";
import type { SessionUser } from "@/lib/types";
import { Loading } from "@/components/ui";

/** Trang gốc: đã đăng nhập → màn chính theo vai trò; chưa → /login (api() tự chuyển khi 401). */
export default function Home() {
  const router = useRouter();
  useEffect(() => {
    api<{ user: SessionUser }>("/auth/me")
      .then(({ user }) => router.replace(homeFor(user.role)))
      .catch(() => router.replace("/login"));
  }, [router]);
  return <Loading />;
}
