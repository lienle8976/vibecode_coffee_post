"use client";

import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Alert, btnPrimary, input } from "@/components/ui";
import { api, errorMessage } from "@/lib/api";
import { homeFor } from "@/lib/format";
import type { SessionUser } from "@/lib/types";

/** UC01 Đăng nhập — wireframe màn 01. */
export default function LoginPage() {
  const router = useRouter();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function submit(e: FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    try {
      const { user } = await api<{ user: SessionUser }>("/auth/login", { method: "POST", json: { username, password } });
      router.replace(homeFor(user.role));
    } catch (err) {
      setError(errorMessage(err));
      setSubmitting(false);
    }
  }

  return (
    <>
      <header className="flex h-14 items-center bg-coffee-900 px-5 text-lg font-bold text-white">☕ CoffeePOS</header>
      <main className="flex flex-1 items-center justify-center p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-4 rounded-xl border border-stone-200 bg-white p-8 shadow-sm">
          <div>
            <h1 className="text-2xl font-bold">Đăng nhập</h1>
            <p className="text-sm italic text-stone-600">Phần mềm bán hàng quán cà phê</p>
          </div>
          <label className="block space-y-1">
            <span className="text-sm">Tên đăng nhập</span>
            <input className={input} value={username} onChange={(e) => setUsername(e.target.value)} autoComplete="username" autoFocus required />
          </label>
          <label className="block space-y-1">
            <span className="text-sm">Mật khẩu</span>
            <input
              className={input}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              required
            />
          </label>
          <button type="submit" className={`${btnPrimary} w-full`} disabled={submitting}>
            {submitting ? "Đang đăng nhập…" : "Đăng nhập"}
          </button>
          {error && <Alert>{error}</Alert>}
        </form>
      </main>
    </>
  );
}
