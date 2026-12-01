"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { Brand } from "./brand";
import { ThemeToggle } from "./theme-toggle";
import { createClient } from "@/lib/supabase/client";

export function AuthForm({ mode }: { mode: "login" | "signup" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("username@company.com");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isLogin = mode === "login";

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setError("");

    if (!isLogin && password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (!isLogin && password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    const supabase = createClient();
    if (!supabase) {
      router.push("/dashboard");
      return;
    }

    setLoading(true);
    try {
      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({ email, password });
        if (error) throw error;
      } else {
        const { error } = await supabase.auth.signUp({ email, password });
        if (error) throw error;
      }
      router.push(searchParams.get("next") ?? "/dashboard");
      router.refresh();
    } catch (authError) {
      setError(authError instanceof Error ? authError.message : "Authentication failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <header className="flex h-20 items-center justify-between px-5 sm:px-8">
        <Brand />
        <ThemeToggle />
      </header>

      <main className="flex flex-1 items-center justify-center px-4 pb-16 pt-6">
        <div className="w-full max-w-[440px]">
          <div className="card p-7 sm:p-9">
            <h1 className="text-[28px] font-extrabold tracking-[-0.035em]">
              {isLogin ? "Sign in to AMLA" : "Create your AMLA account"}
            </h1>
            <p className="mt-2 text-sm leading-6 text-muted">
              {isLogin
                ? "Access your autonomous ML workspace and trained models."
                : "Start building transparent machine learning models from your datasets."}
            </p>

            <form onSubmit={submit} className="mt-7 space-y-5">
              <div>
                <label className="label" htmlFor="email">
                  Company email
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    id="email"
                    type="email"
                    required
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="username@company.com"
                    className="input pl-10"
                  />
                </div>
                <p className="mt-2 text-xs text-muted">Use your workspace email, for example username@company.com.</p>
              </div>

              <div>
                <label className="label" htmlFor="password">
                  Password
                </label>
                <div className="relative">
                  <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                  <input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    required
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder={isLogin ? "Enter your password" : "Minimum 8 characters"}
                    className="input pl-10 pr-11"
                  />
                  <button
                    type="button"
                    aria-label="Show password"
                    onClick={() => setShowPassword((value) => !value)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-muted hover:text-brand"
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
              </div>

              {!isLogin && (
                <div>
                  <label className="label" htmlFor="confirm">
                    Confirm password
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
                    <input
                      id="confirm"
                      type={showPassword ? "text" : "password"}
                      required
                      value={confirm}
                      onChange={(event) => setConfirm(event.target.value)}
                      placeholder="Re-enter your password"
                      className="input pl-10"
                    />
                  </div>
                </div>
              )}

              {error && <p className="text-sm font-medium text-red-500">{error}</p>}

              <button type="submit" disabled={loading} className="btn-primary w-full !py-3">
                {loading && <Loader2 className="size-4 animate-spin" />}
                {isLogin ? "Sign In" : "Create Account"}
              </button>
            </form>

            <div className="my-6 h-px bg-line" />
            <p className="text-center text-sm text-muted">
              {isLogin ? "New to AMLA?" : "Already have an account?"}{" "}
              <Link href={isLogin ? "/signup" : "/login"} className="font-bold text-brand hover:underline">
                {isLogin ? "Create an account" : "Sign in"}
              </Link>
            </p>
          </div>

          <p className="mt-4 text-center text-xs text-muted">
            Demo mode is active until Supabase environment variables are configured.
          </p>
        </div>
      </main>
    </div>
  );
}
