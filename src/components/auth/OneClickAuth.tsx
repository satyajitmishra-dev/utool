"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useAuth } from "@/hooks/use-auth";
import { safeRedirect } from "@/utils/safe-redirect";
import { toast } from "sonner";
import { mapFirebaseError } from "@/utils/firebase-error-map";

type AuthMode = "choose" | "in" | "up" | "forgot";

interface OneClickAuthProps {
  initialMode?: AuthMode;
}

function GoogleIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 48 48" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.8 6.1C12.3 13.5 17.6 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"
      />
      <path
        fill="#FBBC05"
        d="M10.4 28.7A14.5 14.5 0 0 1 9.5 24c0-1.6.3-3.2.9-4.7l-7.8-6.1A24 24 0 0 0 0 24c0 3.9.9 7.5 2.6 10.8l7.8-6.1z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.9 2.3-8.4 2.3-6.4 0-11.7-4-13.6-9.8l-7.8 6C6.5 42.6 14.6 48 24 48z"
      />
    </svg>
  );
}

function getPasswordStrength(v: string): { score: number; color: string } {
  let n = 0;
  if (v.length >= 8) n++;
  if (/[A-Z]/.test(v) && /[a-z]/.test(v)) n++;
  if (/\d/.test(v)) n++;
  if (/[^\w]/.test(v) || v.length >= 14) n++;
  const colors = ["#d33", "#d33", "#e8a100", "#7bb500", "#0f8a5f"];
  return { score: n, color: colors[n] };
}

export function OneClickAuth({ initialMode = "choose" }: OneClickAuthProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectTo = safeRedirect(searchParams?.get("redirect"));
  const { user, login, signUp, loginWithGoogle, resetPassword, logout } = useAuth();

  const [mode, setMode] = useState<AuthMode>(initialMode);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [resetSent, setResetSent] = useState(false);

  const [errors, setErrors] = useState<{
    name?: string;
    email?: string;
    password?: string;
    form?: string;
  }>({});

  const clearErrors = () => setErrors({});

  const switchMode = (next: AuthMode) => {
    clearErrors();
    setResetSent(false);
    setMode(next);
  };

  const handleGoogle = async () => {
    clearErrors();
    setSubmitting(true);
    try {
      await loginWithGoogle();
      toast.success("Signed in with Google!");
      router.push(redirectTo);
    } catch (err: any) {
      const msg = mapFirebaseError(err?.code || err?.message);
      setErrors({ form: msg });
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();

    const em = email.trim();
    const nm = name.trim();
    const nextErrors: typeof errors = {};

    if (mode === "up" && !nm) {
      nextErrors.name = "Please tell us your name";
    }
    if (!/^\S+@\S+\.\S+$/.test(em)) {
      nextErrors.email = "Please enter a valid email, like name@example.com";
    }
    if (!password) {
      nextErrors.password = "Please enter your password";
    } else if (mode === "up" && password.length < 8) {
      nextErrors.password = "Use at least 8 characters";
    }

    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      return;
    }

    setSubmitting(true);
    try {
      if (mode === "up") {
        await signUp(em, password, nm);
        toast.success("Account created. Welcome!");
      } else {
        await login(em, password);
        toast.success("Welcome back!");
      }
      router.push(redirectTo);
    } catch (err: any) {
      const msg = mapFirebaseError(err?.code || err?.message);
      setErrors({ form: msg });
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearErrors();
    const em = email.trim();
    if (!/^\S+@\S+\.\S+$/.test(em)) {
      setErrors({ email: "Please enter a valid email, like name@example.com" });
      return;
    }

    setSubmitting(true);
    try {
      await resetPassword(em);
      setResetSent(true);
      toast.success("Password reset link sent!");
    } catch (err: any) {
      const msg = mapFirebaseError(err?.code || err?.message);
      setErrors({ form: msg });
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleLogout = async () => {
    await logout();
    toast.success("Logged out");
    router.push("/");
  };

  const isUp = mode === "up";
  const strength = getPasswordStrength(password);

  return (
    <div className="min-h-screen bg-background px-5 pt-8 pb-16 text-foreground">
      <div className="mx-auto max-w-[960px]">
        <Link
          href="/"
          className="mb-5 inline-flex items-center gap-1.5 rounded-[12px] border border-border bg-card px-4 py-2.5 text-[15px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
        >
          ← Back to tools
        </Link>

        <div className="grid grid-cols-1 overflow-hidden rounded-[28px] bg-card shadow-[0_24px_60px_-28px_rgba(40,20,120,0.55)] md:grid-cols-2">
          {/* Left Violet Aside */}
          <div className="flex flex-col justify-center gap-5 bg-[#5a36f0] px-6 py-7 text-white md:px-9 md:py-11">
            <h2
              className="text-[26px] md:text-[34px] font-bold leading-[1.08]"
              style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
            >
              Save your time.
              <br />
              Skip the setup.
            </h2>
            <ul className="hidden md:grid gap-4 list-none p-0 m-0">
              <li className="flex items-start gap-3 text-[17px]">
                <b className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-white text-[14px] text-[#5a36f0]">
                  ✓
                </b>
                <span>Your recent tools are always at the top</span>
              </li>
              <li className="flex items-start gap-3 text-[17px]">
                <b className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-white text-[14px] text-[#5a36f0]">
                  ✓
                </b>
                <span>Same settings on your phone and laptop</span>
              </li>
              <li className="flex items-start gap-3 text-[17px]">
                <b className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-white text-[14px] text-[#5a36f0]">
                  ✓
                </b>
                <span>Core tools stay free and local to your browser.</span>
              </li>
            </ul>
            <div className="hidden md:block rounded-[16px] bg-white/15 p-4 text-[15px]">
              <b>Guest mode has every core tool.</b> An account adds saved history &amp; synced quotas.
            </div>
          </div>

          {/* Right Form Panel */}
          <div className="px-6 py-7 md:px-9 md:py-11">
            {user ? (
              <div>
                <h1
                  className="text-[30px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  You&apos;re logged in
                </h1>
                <p className="mt-1.5 mb-6 text-[16px] text-muted-foreground">
                  Signed in as <b className="text-foreground">{user.email}</b>
                </p>
                <div className="flex flex-wrap gap-3">
                  <Link
                    href="/dashboard"
                    className="rounded-[16px] bg-[#5a36f0] px-7 py-4 text-[17px] font-bold text-white transition-colors hover:bg-[#4325c9]"
                  >
                    Open Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="cursor-pointer rounded-[16px] bg-muted px-7 py-4 text-[17px] font-bold text-[#5a36f0] transition-colors hover:bg-[#ddd5ff]"
                  >
                    Log out
                  </button>
                </div>
              </div>
            ) : mode === "forgot" ? (
              <div>
                <h1
                  className="text-[30px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  Reset your password
                </h1>
                <p className="mt-1.5 mb-5 text-[16px] text-muted-foreground">
                  Enter your email and we&apos;ll send you a link.
                </p>

                {resetSent ? (
                  <div>
                    <div className="rounded-[14px] bg-[#e3f8ee] px-4 py-3.5 text-[15px] font-medium text-[#075a3d]">
                      If an account exists for <b>{email.trim()}</b>, a reset link is on its way.
                    </div>
                    <div className="mt-5">
                      <button
                        type="button"
                        onClick={() => switchMode("in")}
                        className="cursor-pointer rounded-[16px] bg-muted px-6 py-3.5 text-[16px] font-bold text-[#5a36f0]"
                      >
                        Back to log in
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleReset} noValidate>
                    {errors.form && (
                      <div className="mb-4 rounded-[14px] bg-[#ffe6e6] px-4 py-3 text-[14px] font-medium text-[#8a1111]">
                        {errors.form}
                      </div>
                    )}
                    <div className="mb-4">
                      <label htmlFor="auth-email" className="mb-1.5 block text-[15px] font-bold">
                        Email
                      </label>
                      <input
                        id="auth-email"
                        type="email"
                        autoComplete="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="you@example.com"
                        className={`h-[54px] w-full rounded-[16px] border-2 bg-card px-3.5 text-[16px] outline-none ${
                          errors.email ? "border-[#d33]" : "border-border focus:border-[#5a36f0]"
                        }`}
                      />
                      {errors.email && (
                        <p className="mt-1 text-[14px] text-[#a11]">{errors.email}</p>
                      )}
                    </div>
                    <button
                      type="submit"
                      disabled={submitting}
                      className="w-full cursor-pointer rounded-[16px] bg-[#5a36f0] py-4 text-[18px] font-bold text-white transition-colors hover:bg-[#4325c9] disabled:opacity-50"
                    >
                      {submitting ? "Sending..." : "Send reset link"}
                    </button>
                    <p className="mt-5 border-t border-border pt-4 text-center text-[15px] text-muted-foreground">
                      <button
                        type="button"
                        onClick={() => switchMode("in")}
                        className="cursor-pointer font-bold text-[#5a36f0] hover:underline"
                      >
                        ← Back to log in
                      </button>
                    </p>
                  </form>
                )}
              </div>
            ) : mode === "choose" ? (
              <div>
                <h1
                  className="text-[30px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  How would you like to start?
                </h1>
                <p className="mt-1.5 mb-5 text-[16px] text-muted-foreground">
                  Pick one. You can always change later.
                </p>

                <span className="mb-3 inline-block rounded-[8px] bg-[#e3f8ee] px-2.5 py-1 text-[13px] font-bold text-[#075a3d]">
                  ★ Easiest · most people choose this
                </span>

                <Link
                  href="/"
                  className="flex w-full items-center gap-4 rounded-[20px] bg-[#1c1640] p-5 text-left text-white shadow-[0_14px_30px_-14px_rgba(28,22,64,0.7)] transition-colors hover:bg-[#2c2260]"
                >
                  <div className="grid h-[56px] w-[56px] shrink-0 place-items-center rounded-[16px] bg-[#5a36f0] text-[28px]">
                    ⚡
                  </div>
                  <div>
                    <strong
                      className="block text-[22px] font-extrabold leading-[1.15]"
                      style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                    >
                      Use tools now
                    </strong>
                    <span className="text-[15px] text-[#cfc8f5]">
                      Guest mode · no login, no email, free
                    </span>
                  </div>
                  <div className="ml-auto text-[26px]">→</div>
                </Link>

                <div className="my-5 flex items-center gap-3 text-[14px] text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  <span>or, to save your recent tools</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <button
                    type="button"
                    onClick={() => switchMode("in")}
                    className="cursor-pointer rounded-[16px] border-2 border-border bg-card px-3 py-4 text-center text-[17px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
                  >
                    I have an account
                    <small className="mt-0.5 block text-[13px] font-normal text-muted-foreground">
                      Log in
                    </small>
                  </button>
                  <button
                    type="button"
                    onClick={() => switchMode("up")}
                    className="cursor-pointer rounded-[16px] border-2 border-border bg-card px-3 py-4 text-center text-[17px] font-bold text-foreground transition-colors hover:border-[#5a36f0] hover:text-[#5a36f0]"
                  >
                    Create account
                    <small className="mt-0.5 block text-[13px] font-normal text-muted-foreground">
                      Free · 20 seconds
                    </small>
                  </button>
                </div>
              </div>
            ) : (
              <div>
                <div className="mb-5 flex items-center justify-between gap-2.5 rounded-[14px] bg-[#f1edff] px-3.5 py-2.5 text-[14px] text-muted-foreground">
                  <span>No need to sign in to use tools.</span>
                  <Link href="/" className="whitespace-nowrap font-bold text-[#5a36f0] hover:underline">
                    Use as guest →
                  </Link>
                </div>

                {/* Segmented Toggle */}
                <div className="mb-6 grid grid-cols-2 rounded-[14px] bg-muted p-1" role="tablist">
                  <button
                    type="button"
                    role="tab"
                    aria-selected={!isUp}
                    onClick={() => switchMode("in")}
                    className={`cursor-pointer rounded-[11px] py-3 text-[15px] font-bold transition-all ${
                      !isUp
                        ? "bg-card text-foreground shadow-[0_2px_8px_rgba(40,20,120,0.15)]"
                        : "text-muted-foreground"
                    }`}
                  >
                    Log in
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={isUp}
                    onClick={() => switchMode("up")}
                    className={`cursor-pointer rounded-[11px] py-3 text-[15px] font-bold transition-all ${
                      isUp
                        ? "bg-card text-foreground shadow-[0_2px_8px_rgba(40,20,120,0.15)]"
                        : "text-muted-foreground"
                    }`}
                  >
                    Create account
                  </button>
                </div>

                <h1
                  className="text-[30px] font-bold text-foreground"
                  style={{ fontFamily: "var(--font-bricolage), var(--font-sans)" }}
                >
                  {isUp ? "Create your free account" : "Welcome back"}
                </h1>
                <p className="mt-1.5 mb-5 text-[16px] text-muted-foreground">
                  {isUp ? "Takes about 20 seconds." : "Log in to see your recent tools."}
                </p>

                <button
                  type="button"
                  onClick={handleGoogle}
                  disabled={submitting}
                  className="flex w-full cursor-pointer items-center justify-center gap-3 rounded-[16px] border-2 border-border bg-card py-3.5 text-[17px] font-bold text-foreground transition-colors hover:border-[#5a36f0] disabled:opacity-50"
                >
                  <GoogleIcon />
                  <span>Continue with Google</span>
                </button>

                <div className="my-4 flex items-center gap-3 text-[14px] text-muted-foreground">
                  <span className="h-px flex-1 bg-border" />
                  <span>or use your email</span>
                  <span className="h-px flex-1 bg-border" />
                </div>

                {errors.form && (
                  <div className="mb-4 rounded-[14px] bg-[#ffe6e6] px-4 py-3 text-[14px] font-medium text-[#8a1111]">
                    {errors.form}
                  </div>
                )}

                <form onSubmit={handleSubmit} noValidate>
                  {isUp && (
                    <div className="mb-4">
                      <label htmlFor="auth-name" className="mb-1.5 block text-[15px] font-bold">
                        Your name
                      </label>
                      <input
                        id="auth-name"
                        autoComplete="name"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Your name"
                        className={`h-[54px] w-full rounded-[16px] border-2 bg-card px-3.5 text-[16px] outline-none ${
                          errors.name ? "border-[#d33]" : "border-border focus:border-[#5a36f0]"
                        }`}
                      />
                      {errors.name && (
                        <p className="mt-1 text-[14px] text-[#a11]">{errors.name}</p>
                      )}
                    </div>
                  )}

                  <div className="mb-4">
                    <label htmlFor="auth-email" className="mb-1.5 block text-[15px] font-bold">
                      Email
                    </label>
                    <input
                      id="auth-email"
                      type="email"
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="you@example.com"
                      className={`h-[54px] w-full rounded-[16px] border-2 bg-card px-3.5 text-[16px] outline-none ${
                        errors.email ? "border-[#d33]" : "border-border focus:border-[#5a36f0]"
                      }`}
                    />
                    {errors.email && (
                      <p className="mt-1 text-[14px] text-[#a11]">{errors.email}</p>
                    )}
                  </div>

                  <div className="relative mb-4">
                    <label htmlFor="auth-password" className="mb-1.5 block text-[15px] font-bold">
                      Password
                    </label>
                    <input
                      id="auth-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={isUp ? "new-password" : "current-password"}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={isUp ? "At least 8 characters" : "Your password"}
                      className={`h-[54px] w-full rounded-[16px] border-2 bg-card pl-3.5 pr-[72px] text-[16px] outline-none ${
                        errors.password ? "border-[#d33]" : "border-border focus:border-[#5a36f0]"
                      }`}
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      className="absolute right-2 top-[34px] cursor-pointer rounded-[10px] px-2.5 py-2 text-[14px] font-bold text-[#5a36f0] hover:bg-muted"
                    >
                      {showPassword ? "Hide" : "Show"}
                    </button>
                    {errors.password && (
                      <p className="mt-1 text-[14px] text-[#a11]">{errors.password}</p>
                    )}
                    {isUp && (
                      <div className="mt-2 h-[6px] overflow-hidden rounded-[4px] bg-border">
                        <i
                          className="block h-full transition-all duration-200"
                          style={{
                            width: password ? `${strength.score * 25}%` : "0%",
                            backgroundColor: strength.color,
                          }}
                        />
                      </div>
                    )}
                  </div>

                  {!isUp && (
                    <div className="-mt-1.5 mb-4 text-right">
                      <button
                        type="button"
                        onClick={() => switchMode("forgot")}
                        className="cursor-pointer text-[14px] font-bold text-[#5a36f0] hover:underline"
                      >
                        Forgot password?
                      </button>
                    </div>
                  )}

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full cursor-pointer rounded-[16px] bg-[#5a36f0] py-4 text-[18px] font-bold text-white transition-colors hover:bg-[#4325c9] disabled:opacity-50"
                  >
                    {submitting
                      ? "Please wait..."
                      : isUp
                      ? "Create account"
                      : "Log in"}
                  </button>
                </form>

                <div className="mt-5 border-t border-border pt-4 text-center text-[15px] text-muted-foreground">
                  <button
                    type="button"
                    onClick={() => switchMode("choose")}
                    className="cursor-pointer font-bold text-[#5a36f0] hover:underline"
                  >
                    ← Back to options
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
