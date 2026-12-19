"use client";

import React, { Suspense } from "react";
import { OneClickAuth } from "@/components/auth/OneClickAuth";

export function ForgotPasswordForm() {
  return (
    <Suspense fallback={null}>
      <OneClickAuth initialMode="forgot" />
    </Suspense>
  );
}
