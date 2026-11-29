"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { api } from "@/lib/api";
import { homeFor, NAV, ROLE_LABEL } from "@/lib/format";
import type { Role, SessionUser } from "@/lib/types";
import { Loading } from "./ui";

/**
 * Khung chung của các màn sau đăng nhập: thanh trên cùng (menu theo vai trò, đăng xuất) + kiểm tra phiên.
 * Đây chỉ là trải nghiệm người dùng; quyền thật do backend kiểm tra ở mọi API.
 */
export function AppShell({ roles, children }: { roles: Role[]; children: (user: SessionUser) => ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<SessionUser | null>(null);
  const rolesKey = roles.join(",");

  useEffect(() => {
    let alive = true;
    api<{ user: SessionUser }>("/auth/me")
      .then(({ user }) => {
        if (!alive) return;
        if (!rolesKey.split(",").includes(user.role)) router.replace(homeFor(user.role));
        else setUser(user);
      })
      .catch(() => {
        /* 401 → api() đã chuyển về /login */
      });
    return () => {
      alive = false;
    };
  }, [rolesKey, router]);

  async function logout() {
    await api("/auth/logout", { method: "POST" }).catch(() => undefined);
    router.replace("/login");
  }

  return (
    <>
      <header className="no-print flex h-14 items-center gap-4 bg-coffee-900 px-5 text-white">
        <span className="text-lg font-bold">☕ CoffeePOS</span>
        <nav className="flex gap-1">
          {user &&
            NAV.filter((n) => n.roles.includes(user.role)).map((n) => (
              <Link
                key={n.href}
                href={n.href}
                className={`rounded-full px-4 py-1.5 text-sm ${pathname.startsWith(n.href) ? "bg-coffee-600 font-semibold" : "text-stone-300 hover:text-white"}`}
              >
                {n.label}
              </Link>
            ))}
        </nav>
        {user && (
          <div className="ml-auto flex items-center gap-3 text-sm">
            <span>
              {user.fullName} ({ROLE_LABEL[user.role]})
            </span>
            <button type="button" onClick={logout} className="rounded-full border border-stone-400 px-3 py-1 hover:bg-coffee-700">
              Đăng xuất
            </button>
          </div>
        )}
      </header>
      <main className="flex-1">{user ? children(user) : <Loading />}</main>
    </>
  );
}
