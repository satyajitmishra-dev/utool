"use client";

import React, { useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { useQuota } from "@/lib/quota/quota-hooks";
import { useAuth } from "@/hooks/use-auth";
import { usePathname, useRouter } from "next/navigation";
import { Sparkles, ShieldAlert, X, CheckCircle2, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getAnonymousId } from "@/utils/anonymous-id";
import { toast } from "sonner";

export function QuotaModal() {
  const { 
    showLimitModal, 
    setShowLimitModal, 
    limitModalToolSlug, 
    setLimitModalToolSlug,
    refresh 
  } = useQuota();
  const { loginWithGoogle, user } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [googleLoading, setGoogleLoading] = useState(false);

  if (!showLimitModal) return null;

  const isGuest = !user;
  const toolName = limitModalToolSlug 
    ? limitModalToolSlug.replace(/-/g, " ").replace(/\b\w/g, c => c.toUpperCase()) 
    : "Tool";

  // Google Login & Merge
  const handleGoogleLogin = async () => {
    setGoogleLoading(true);
    const toastId = toast.loading("Signing in with Google...");
    try {
      const credential = await loginWithGoogle();
      const guestId = getAnonymousId();
      if (guestId && credential?.user?.uid) {
        await fetch("/api/auth/merge", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ guestId, userId: credential.user.uid }),
        });
      }
      toast.success("Welcome back! Quota updated.", { id: toastId });
      await refresh();
      setShowLimitModal(false);
      setLimitModalToolSlug(null);
    } catch (err: any) {
      console.error("[Quota Modal] Google Login error:", err);
      toast.error(err.message || "Google sign-in failed.", { id: toastId });
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleClose = () => {
    setShowLimitModal(false);
    setLimitModalToolSlug(null);
  };

  const handleUpgradeRedirect = () => {
    handleClose();
    router.push(`/pricing?redirect=${encodeURIComponent(pathname)}`);
  };

  const handleSignupRedirect = () => {
    handleClose();
    router.push(`/signup?redirect=${encodeURIComponent(pathname)}`);
  };

  return (
    <AnimatePresence>
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-neutral-950/80 backdrop-blur-md p-4">
        {/* Background Click Shield */}
        <div className="absolute inset-0" onClick={handleClose} />

        <motion.div
          initial={{ opacity: 0, scale: 0.95, y: 15 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.95, y: 15 }}
          transition={{ duration: 0.3, ease: "easeOut" }}
          className="w-full max-w-lg rounded-3xl border border-neutral-800 bg-neutral-900/90 p-8 shadow-2xl backdrop-blur-xl relative overflow-hidden z-10"
        >
          {/* Close button */}
          <button
            onClick={handleClose}
            className="absolute top-5 right-5 p-1.5 rounded-full border border-neutral-800 bg-neutral-950 text-neutral-400 hover:text-white transition-colors"
          >
            <X className="h-4 w-4" />
          </button>

          {/* Background Ambient Glow */}
          <div className="absolute -top-40 -right-40 h-80 w-80 rounded-full bg-violet-600/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-40 -left-40 h-80 w-80 rounded-full bg-indigo-600/10 blur-3xl pointer-events-none" />

          <div className="flex flex-col items-center text-center space-y-6">
            {/* Header Icon */}
            <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-red-500/10 border border-red-500/20 text-red-400">
              <ShieldAlert className="h-8 w-8" />
            </div>

            <div className="space-y-2">
              <h3 className="text-2xl font-bold tracking-tight text-white">
                Daily Limit Reached
              </h3>
              <p className="text-sm text-neutral-400 max-w-sm">
                {isGuest
                  ? `You've used all of your daily guest actions. Create a free account to unlock 5 daily uses, or upgrade to Pro for unlimited actions.`
                  : `You've reached your free daily limit. Upgrade to Pro for unlimited access to ${toolName} and all other UTool utilities.`}
              </p>
            </div>

            {/* Premium Features List for Free Users */}
            {!isGuest && (
              <div className="w-full border border-neutral-800 bg-neutral-950/40 rounded-2xl p-4 text-left space-y-3">
                <p className="text-xs font-bold text-neutral-500 uppercase tracking-widest pl-1">
                  Pro Premium Benefits:
                </p>
                <div className="grid grid-cols-2 gap-3">
                  {[
                    "Unlimited Tool Access",
                    "Priority Processing",
                    "Premium AI Credits",
                    "No Daily Quota Resets",
                    "Team Collaboration",
                    "24/7 Priority Support",
                  ].map((benefit, idx) => (
                    <div key={idx} className="flex items-center gap-2 text-xs text-neutral-300">
                      <CheckCircle2 className="h-4 w-4 text-violet-400 shrink-0" />
                      <span>{benefit}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* CTAs */}
            {isGuest ? (
              <div className="w-full space-y-3 pt-2">
                <Button
                  onClick={handleGoogleLogin}
                  disabled={googleLoading}
                  className="w-full bg-white text-black hover:bg-neutral-200 h-12 rounded-xl font-semibold flex items-center justify-center gap-2.5 transition-all shadow-md"
                >
                  <svg className="w-5 h-5" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                  Continue with Google
                </Button>

                <Button
                  onClick={handleSignupRedirect}
                  className="w-full bg-neutral-800 border border-neutral-700 text-white hover:bg-neutral-700 h-12 rounded-xl font-semibold transition-all"
                >
                  Create Account with Email
                </Button>

                <div className="flex items-center justify-between text-xs text-neutral-400 px-1 pt-2">
                  <button onClick={handleUpgradeRedirect} className="hover:text-white underline transition-colors">
                    Upgrade directly to Pro
                  </button>
                  <button onClick={handleClose} className="hover:text-white transition-colors">
                    Come back tomorrow
                  </button>
                </div>
              </div>
            ) : (
              <div className="w-full space-y-3 pt-2">
                <Button
                  onClick={handleUpgradeRedirect}
                  className="w-full bg-gradient-to-r from-violet-600 to-indigo-600 text-white hover:opacity-95 h-12 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all shadow-[0_0_20px_rgba(99,102,241,0.3)] border-0"
                >
                  <Sparkles className="h-5 w-5 fill-white/10" />
                  <span>Upgrade to Pro</span>
                  <ArrowRight className="h-4 w-4" />
                </Button>

                <div className="flex justify-center gap-6 text-xs text-neutral-400 pt-2">
                  <button onClick={handleClose} className="hover:text-white transition-colors">
                    Come Back Tomorrow
                  </button>
                  <span>•</span>
                  <button onClick={handleUpgradeRedirect} className="hover:text-white underline transition-colors">
                    View Pricing Plans
                  </button>
                </div>
              </div>
            )}
          </div>
        </motion.div>
      </div>
    </AnimatePresence>
  );
}
