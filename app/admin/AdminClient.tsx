"use client";

import { useState, type FormEvent } from "react";
import { LogOut } from "lucide-react";
import { ButtonUI } from "@/components/ui/ButtonUI";
import { InputUI } from "@/components/ui/InputUI";
import { useLanguage } from "@/context/LanguageContext";
import { signIn, signOut } from "./actions";
import PriceEditor from "./PriceEditor";

const copy = {
  vi: {
    title: "Quản trị bảng giá",
    login: "Đăng nhập",
    logout: "Đăng xuất",
    username: "Tên đăng nhập",
    password: "Mật khẩu",
    signingIn: "Đang đăng nhập…",
    invalid: "Tên đăng nhập hoặc mật khẩu chưa đúng.",
    unavailable: "Chưa cấu hình tài khoản quản trị.",
    failed: "Không thể cập nhật phiên đăng nhập. Vui lòng thử lại.",
  },
  en: {
    title: "Pricing administration",
    login: "Sign in",
    logout: "Sign out",
    username: "Username",
    password: "Password",
    signingIn: "Signing in…",
    invalid: "The username or password is incorrect.",
    unavailable: "The administrator account has not been configured.",
    failed: "The session could not be updated. Please try again.",
  },
};

export default function AdminClient({
  isConfigured,
  isAuthenticated,
  canPublish,
}: {
  isConfigured: boolean;
  isAuthenticated: boolean;
  canPublish: boolean;
}) {
  const { language } = useLanguage();
  const text = copy[language];
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<"invalid" | "failed" | null>(null);

  async function handleLogin(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending) return;

    const fields = new FormData(event.currentTarget);
    setPending(true);
    setError(null);

    try {
      const signedIn = await signIn(
        String(fields.get("username") ?? ""),
        String(fields.get("password") ?? ""),
      );
      if (!signedIn) setError("invalid");
    } catch {
      setError("failed");
    } finally {
      setPending(false);
    }
  }

  async function handleLogout() {
    setError(null);
    setPending(true);
    try {
      await signOut();
    } catch {
      setError("failed");
    } finally {
      setPending(false);
    }
  }

  if (isAuthenticated) {
    return (
      <main className="min-h-[75vh] bg-gray-50">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
            <h1 className="text-3xl font-bold text-gray-900 sm:text-4xl">
              {text.title}
            </h1>
            <ButtonUI
              type="button"
              variant="outline"
              onClick={handleLogout}
              disabled={pending}
            >
              <LogOut aria-hidden="true" size={17} />
              {text.logout}
            </ButtonUI>
          </div>
          {error && (
            <p role="alert" className="mb-4 text-sm text-red-700">
              {text[error]}
            </p>
          )}
          <PriceEditor language={language} canPublish={canPublish} />
        </div>
      </main>
    );
  }

  return (
    <main className="flex min-h-[65vh] items-center justify-center bg-gray-50 px-4 py-12">
      <section className="w-full max-w-sm rounded-2xl border border-gray-200 bg-white p-6 shadow-sm sm:p-8">
        <h1 className="mb-5 text-center text-2xl font-bold text-gray-900">
          Admin
        </h1>
        {isConfigured ? (
          <form method="post" onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="mb-1.5 block text-sm font-medium"
              >
                {text.username}
              </label>
              <InputUI
                id="admin-username"
                name="username"
                autoComplete="username"
                required
              />
            </div>
            <div>
              <label
                htmlFor="admin-password"
                className="mb-1.5 block text-sm font-medium"
              >
                {text.password}
              </label>
              <InputUI
                id="admin-password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </div>
            {error && (
              <p role="alert" className="text-sm text-red-700">
                {text[error]}
              </p>
            )}
            <ButtonUI className="w-full" type="submit" disabled={pending}>
              {pending ? text.signingIn : text.login}
            </ButtonUI>
          </form>
        ) : (
          <p role="status" className="text-sm text-gray-600">
            {text.unavailable}
          </p>
        )}
      </section>
    </main>
  );
}
