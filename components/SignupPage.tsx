"use client";

import { FormEvent, useEffect, useState } from "react";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signupUser } from "@/store/authSlice";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ThemeToggle } from "@/components/ThemeToggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function SignupPage() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { token, status, error } = useAppSelector((state) => state.auth);
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    if (token) {
      router.replace("/dashboard");
    }
  }, [router, token]);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void dispatch(signupUser({ name, username, password }));
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10 text-foreground dark:bg-[#0b1120]">
      <div className="absolute right-4 top-4 sm:right-6 sm:top-6">
        <ThemeToggle />
      </div>
      <section className="grid w-full max-w-5xl overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm dark:border-cyan-900/60 dark:bg-[#111c2f] dark:shadow-cyan-950/30 md:grid-cols-[0.9fr_1.1fr]">
        <div className="bg-[#0f766e] px-8 py-10 text-white dark:bg-[#124e56] md:px-10">
          <p className="text-sm font-semibold uppercase tracking-[0.18em] text-teal-100 dark:text-cyan-100">TaskFlow</p>
          <h1 className="mt-8 text-4xl font-semibold tracking-normal md:text-5xl">
            Start with a clean board.
          </h1>
          <p className="mt-5 max-w-sm text-base leading-7 text-teal-50 dark:text-cyan-50">
            Create your account, organize your tasks, and keep your priorities easy to scan.
          </p>
        </div>

        <div className="px-6 py-8 dark:bg-[#111827] sm:px-10">
          <div className="mx-auto max-w-md">
            <h2 className="text-2xl font-semibold">Create account</h2>
            <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
              Already have an account?{" "}
              <Link className="font-semibold text-teal-700 hover:text-teal-800 dark:text-cyan-300 dark:hover:text-cyan-100" href="/login">
                Sign in
              </Link>
            </p>

            <form className="mt-8 space-y-5" onSubmit={handleSubmit}>
              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Name</span>
                <Input
                  className="mt-2"
                  name="name"
                  onChange={(event) => setName(event.target.value)}
                  required
                  value={name}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Username</span>
                <Input
                  className="mt-2"
                  name="username"
                  onChange={(event) => setUsername(event.target.value)}
                  required
                  value={username}
                />
              </label>

              <label className="block">
                <span className="text-sm font-medium text-slate-700 dark:text-slate-200">Password</span>
                <div className="relative mt-2">
                  <Input
                    className="pr-11"
                    minLength={6}
                    name="password"
                    onChange={(event) => setPassword(event.target.value)}
                    required
                    type={showPassword ? "text" : "password"}
                    value={password}
                  />
                  <Button
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2 top-1/2 -translate-y-1/2"
                    onClick={() => setShowPassword((current) => !current)}
                    size="icon"
                    variant="ghost"
                  >
                    {showPassword ? (
                      <EyeOff aria-hidden="true" className="h-5 w-5" />
                    ) : (
                      <Eye aria-hidden="true" className="h-5 w-5" />
                    )}
                  </Button>
                </div>
              </label>

              {error ? (
                <div className="rounded-md border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700 dark:border-rose-700 dark:bg-rose-950/50 dark:text-rose-100">
                  {error}
                </div>
              ) : null}

              <Button
                className="w-full"
                disabled={status === "loading"}
                type="submit"
              >
                {status === "loading" ? "Creating account..." : "Create account"}
              </Button>
            </form>
          </div>
        </div>
      </section>
    </main>
  );
}
